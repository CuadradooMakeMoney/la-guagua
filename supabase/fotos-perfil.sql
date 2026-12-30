-- Fotos de perfil. Se ejecuta una vez en Supabase > SQL Editor. No borra ni cambia nada de lo que hay.
alter table public.members add column if not exists avatar text check (avatar is null or avatar like id::text || '/%');
grant select (avatar), update (avatar) on public.members to authenticated;
notify pgrst, 'reload schema';
