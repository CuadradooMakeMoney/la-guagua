-- LA GUAGUA · base de datos, permisos e invitaciones.
-- Se ejecuta UNA vez, entero, en Supabase > SQL Editor. El último resultado es tu invitación de administrador.
begin;

create table public.members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null check (length(name) between 1 and 16),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  away int[] not null default '{}',
  is_admin boolean not null default false,
  active boolean not null default true,
  position int not null,
  avatar text check (avatar is null or avatar like id::text || '/%'),
  invite_hash text unique,
  invite_until timestamptz
);
create table public.drivers (
  year int not null, month int not null check (month between 1 and 12),
  member_id uuid not null references public.members(id), primary key (year, month)
);
create table public.ideas (
  id uuid primary key, by uuid not null references public.members(id),
  title text not null check (length(title) between 1 and 70), note text not null default '' check (length(note) <= 300),
  muni text not null default '', link text not null default '' check (link = '' or link ~* '^https?://'), season text not null default '',
  created_at timestamptz not null default now()
);
create table public.plans (
  id uuid primary key, created_by uuid not null references public.members(id), idea_id uuid references public.ideas(id) on delete set null,
  title text not null check (length(title) between 1 and 60),
  kind text not null check (kind in ('mensual','grande','espontaneo')),
  state text not null check (state in ('borrador','propuesto','sin-fecha','planificando','confirmado','realizado','aplazado','cancelado')),
  date date, time text not null default '', muni text not null, place text not null default '',
  org uuid[] not null, min int not null default 4 check (min between 1 and 10),
  descr text not null default '', cost text not null default '', meet text not null default '', bring text not null default '',
  plan_b text not null default '', permit text not null default '', link text not null default '' check (link = '' or link ~* '^https?://'),
  steps jsonb not null default '[]', art text not null default 'monte', cover_path text,
  created_at timestamptz not null default now()
);
create table public.date_options (plan_id uuid references public.plans(id) on delete cascade, date date, primary key (plan_id, date));
create table public.votes (
  plan_id uuid, date date, member_id uuid references public.members(id), primary key (plan_id, date, member_id),
  foreign key (plan_id, date) references public.date_options(plan_id, date) on delete cascade
);
create table public.rsvps (
  plan_id uuid references public.plans(id) on delete cascade, member_id uuid references public.members(id),
  answer text not null check (answer in ('si','quiza','no')), primary key (plan_id, member_id)
);
create table public.photos (
  id uuid primary key, plan_id uuid not null references public.plans(id) on delete cascade,
  by uuid not null references public.members(id), path text not null unique, created_at timestamptz not null default now()
);
create table public.photo_favs (photo_id uuid references public.photos(id) on delete cascade, member_id uuid references public.members(id), primary key (photo_id, member_id));
create table public.quotes (
  id uuid primary key, plan_id uuid not null references public.plans(id) on delete cascade,
  by uuid not null references public.members(id), said uuid not null references public.members(id),
  text text not null check (length(text) between 1 and 200), ctx text not null default '' check (length(ctx) <= 140), created_at timestamptz not null default now()
);
create table public.idea_likes (idea_id uuid references public.ideas(id) on delete cascade, member_id uuid references public.members(id), primary key (idea_id, member_id));
-- Comentarios de ideas y fotos, y «lo mejor del día» de cada plan
create table public.comments (
  id uuid primary key, by uuid not null references public.members(id), text text not null check (length(text) between 1 and 280),
  plan_id uuid references public.plans(id) on delete cascade, photo_id uuid references public.photos(id) on delete cascade, idea_id uuid references public.ideas(id) on delete cascade,
  created_at timestamptz not null default now(), check (num_nonnulls(plan_id, photo_id, idea_id) = 1)
);

/* ---------- quién soy ---------- */
create function public.me() returns uuid language sql stable security definer set search_path = '' as
$$ select id from public.members where user_id = (select auth.uid()) and active $$;
create function public.am_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.members where user_id = (select auth.uid()) and active and is_admin) $$;
create function public.can_edit(p uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select public.am_admin() or exists (select 1 from public.plans where id = p and (created_by = public.me() or public.me() = any(org))) $$;
create function public.can_see(p uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select public.me() is not null and exists (select 1 from public.plans where id = p and (state <> 'borrador' or public.can_edit(p))) $$;

/* ---------- el plan se confirma solo al llegar al mínimo ---------- */
create function public.settle_plan() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.date is not null and new.state in ('propuesto','sin-fecha','planificando')
     and (select count(*) from public.rsvps where plan_id = new.id and answer = 'si') >= new.min then new.state := 'confirmado'; end if;
  return new;
end $$;
create trigger settle before insert or update on public.plans for each row execute function public.settle_plan();
create function public.settle_rsvp() returns trigger language plpgsql security definer set search_path = '' as $$
begin update public.plans set state = state where id = new.plan_id and state in ('propuesto','sin-fecha','planificando'); return null; end $$;
create trigger settle after insert or update on public.rsvps for each row execute function public.settle_rsvp();

-- Nadie puede cambiar quién creó algo
create function public.keep_author() returns trigger language plpgsql set search_path = '' as $$
begin new.created_by := old.created_by; new.created_at := old.created_at; return new; end $$;
create trigger author before update on public.plans for each row execute function public.keep_author();

/* ---------- invitaciones ---------- */
create function public.create_invite(member uuid) returns text language plpgsql security definer set search_path = '' as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); old uuid;
begin
  if not public.am_admin() then raise exception 'Solo administradores'; end if;
  if member = public.me() then raise exception 'No puedes invitarte a ti'; end if;
  select user_id into old from public.members where id = member;
  if not found then raise exception 'No existe'; end if;
  update public.members set invite_hash = encode(sha256(convert_to(t, 'UTF8')), 'hex'), invite_until = now() + interval '14 days', active = true, user_id = null where id = member;
  -- Quien ya tenía cuenta entra con una nueva: así se recupera una contraseña olvidada
  if old is not null then delete from auth.users where id = old; end if;
  return t;
end $$;
create function public.check_invite(token text) returns text language sql stable security definer set search_path = '' as
$$ select name from public.members where invite_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex') and invite_until > now() and user_id is null $$;
-- Cierra el registro público: sin invitación válida no se crea ninguna cuenta
create function public.claim_invite() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.members set user_id = new.id, invite_hash = null, invite_until = null
   where invite_hash = encode(sha256(convert_to(coalesce(new.raw_user_meta_data ->> 'invite', ''), 'UTF8')), 'hex') and invite_until > now() and user_id is null;
  if not found then raise exception 'Invitación no válida'; end if;
  return null;
end $$;
create trigger la_guagua_invite after insert on auth.users for each row execute function public.claim_invite();

create function public.set_access(member uuid, allowed boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.am_admin() or member = public.me() then raise exception 'No permitido'; end if;
  update public.members set active = allowed, invite_hash = null, invite_until = null where id = member;
end $$;
create function public.set_admin(member uuid, admin boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.am_admin() or member = public.me() then raise exception 'No permitido'; end if;
  update public.members set is_admin = admin where id = member;
end $$;

/* ---------- permisos ---------- */
do $$ declare t text; begin
  foreach t in array array['members','drivers','ideas','plans','date_options','votes','rsvps','photos','photo_favs','quotes','idea_likes','comments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    if t <> 'members' then execute format('grant select, insert, update, delete on public.%I to authenticated', t); end if;
  end loop;
end $$;
-- invite_hash no se puede leer, y nadie se hace administrador editando su ficha
grant select (id, user_id, name, color, away, is_admin, active, position, avatar) on public.members to authenticated;
grant update (name, away, avatar) on public.members to authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.me(), public.am_admin(), public.can_edit(uuid), public.can_see(uuid), public.create_invite(uuid), public.set_access(uuid, boolean), public.set_admin(uuid, boolean) to authenticated;
grant execute on function public.check_invite(text) to anon, authenticated;

create policy ver on public.members for select to authenticated using ((select public.me()) is not null);
create policy editar on public.members for update to authenticated using (id = (select public.me()) or (select public.am_admin())) with check (id = (select public.me()) or (select public.am_admin()));

create policy ver on public.drivers for select to authenticated using ((select public.me()) is not null);
create policy admin on public.drivers for all to authenticated using ((select public.am_admin())) with check ((select public.am_admin()));

create policy ver on public.ideas for select to authenticated using ((select public.me()) is not null);
create policy crear on public.ideas for insert to authenticated with check (by = (select public.me()));
create policy editar on public.ideas for update to authenticated using (by = (select public.me())) with check (by = (select public.me()));
create policy borrar on public.ideas for delete to authenticated using (by = (select public.me()) or (select public.am_admin()));

create policy ver on public.plans for select to authenticated using ((select public.me()) is not null and (state <> 'borrador' or created_by = (select public.me()) or (select public.me()) = any(org) or (select public.am_admin())));
create policy crear on public.plans for insert to authenticated with check (created_by = (select public.me()));
create policy editar on public.plans for update to authenticated using (created_by = (select public.me()) or (select public.me()) = any(org) or (select public.am_admin())) with check ((select public.me()) is not null);
create policy borrar on public.plans for delete to authenticated using (created_by = (select public.me()) or (select public.am_admin()));

create policy ver on public.date_options for select to authenticated using (public.can_see(plan_id));
create policy organiza on public.date_options for all to authenticated using (public.can_edit(plan_id)) with check (public.can_edit(plan_id));

create policy ver on public.votes for select to authenticated using (public.can_see(plan_id));
create policy votar on public.votes for insert to authenticated with check (member_id = (select public.me()) and public.can_see(plan_id));
create policy quitar on public.votes for delete to authenticated using (member_id = (select public.me()));

-- Cada uno responde por sí; quien organiza puede corregir quién estuvo
create policy ver on public.rsvps for select to authenticated using (public.can_see(plan_id));
create policy responder on public.rsvps for insert to authenticated with check ((member_id = (select public.me()) and public.can_see(plan_id)) or public.can_edit(plan_id));
create policy cambiar on public.rsvps for update to authenticated using (member_id = (select public.me()) or public.can_edit(plan_id)) with check ((member_id = (select public.me()) and public.can_see(plan_id)) or public.can_edit(plan_id));
create policy quitar on public.rsvps for delete to authenticated using (member_id = (select public.me()) or public.can_edit(plan_id));

create policy ver on public.photos for select to authenticated using (public.can_see(plan_id));
create policy subir on public.photos for insert to authenticated with check (by = (select public.me()) and public.can_see(plan_id) and path like (select public.me())::text || '/%');
create policy borrar on public.photos for delete to authenticated using (by = (select public.me()) or (select public.am_admin()));

create policy ver on public.photo_favs for select to authenticated using ((select public.me()) is not null);
create policy marcar on public.photo_favs for insert to authenticated with check (member_id = (select public.me()));
create policy quitar on public.photo_favs for delete to authenticated using (member_id = (select public.me()));

create policy ver on public.quotes for select to authenticated using (public.can_see(plan_id));
create policy crear on public.quotes for insert to authenticated with check (by = (select public.me()) and public.can_see(plan_id));
-- También puede quitarla la persona citada
create policy borrar on public.quotes for delete to authenticated using ((select public.me()) in (by, said) or (select public.am_admin()));

create policy ver on public.idea_likes for select to authenticated using ((select public.me()) is not null);
create policy marcar on public.idea_likes for insert to authenticated with check (member_id = (select public.me()));
create policy quitar on public.idea_likes for delete to authenticated using (member_id = (select public.me()));

create policy ver on public.comments for select to authenticated using ((select public.me()) is not null and (plan_id is null or public.can_see(plan_id)));
create policy crear on public.comments for insert to authenticated with check (by = (select public.me()) and (plan_id is null or public.can_see(plan_id)));
create policy borrar on public.comments for delete to authenticated using (by = (select public.me()) or (select public.am_admin()));

/* ---------- fotos: carpeta privada, una subcarpeta por persona ---------- */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('fotos', 'fotos', false, 5242880, array['image/jpeg']);
create policy guagua_ver on storage.objects for select to authenticated using (bucket_id = 'fotos' and (select public.me()) is not null);
create policy guagua_subir on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select public.me())::text);
create policy guagua_borrar on storage.objects for delete to authenticated using (bucket_id = 'fotos' and ((storage.foldername(name))[1] = (select public.me())::text or (select public.am_admin())));

/* ---------- avisar a los demás móviles cuando algo cambia ---------- */
alter publication supabase_realtime add table public.members, public.drivers, public.ideas, public.plans, public.date_options, public.votes, public.rsvps, public.photos, public.photo_favs, public.quotes, public.idea_likes, public.comments;

/* ---------- las diez plazas ---------- */
insert into public.members (name, color, position, is_admin)
select case when i = 1 then 'Admin' else 'Amigo ' || i end, (array['#d81e6b','#0f7a5c','#1b6f94','#c2571a','#6b4a9c','#9a7410','#2e5fb3','#a83d52','#4a7a2c','#5a5f66'])[i], i, i = 1 from generate_series(1, 10) i;

create temp table invitacion on commit preserve rows as select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') as codigo;
update public.members set invite_hash = encode(sha256(convert_to((select codigo from invitacion), 'UTF8')), 'hex'), invite_until = now() + interval '14 days' where is_admin;
commit;
select codigo as "TU CÓDIGO DE INVITACIÓN (cópialo)" from invitacion;
