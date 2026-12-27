/** Imita lo que Supabase trae de serie, para ejecutar supabase/schema.sql en local. */
export async function prepare(db) {
  await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage; create publication supabase_realtime;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]); create table storage.objects(bucket_id text,name text); alter table storage.objects enable row level security;
    create function storage.foldername(n text) returns text[] language sql as $$ select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1] $$;
    grant usage on schema auth, storage, public to anon, authenticated; grant select, insert, delete on storage.objects to authenticated; grant execute on all functions in schema auth, storage to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;`)
}
