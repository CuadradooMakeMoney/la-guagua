-- Invitación nueva para quien administra. Conserva planes, fotos y meses.
begin;
create temp table inv on commit preserve rows as
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') as t,
         (select user_id from public.members where position = 1) as vieja;
update public.members set user_id = null, active = true, is_admin = true, invite_until = now() + interval '14 days',
  invite_hash = encode(sha256(convert_to((select t from inv), 'UTF8')), 'hex') where position = 1;
delete from auth.users where id = (select vieja from inv);
commit;
select 'https://canaryshore.github.io/#/invitacion/' || t as "ABRE ESTE ENLACE" from inv;
