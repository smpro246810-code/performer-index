-- Apply this to an existing Custom Options table to let only the configured
-- Viewer and Editor accounts read dropdown values.
alter table public."Custom Options" enable row level security;
revoke all on table public."Custom Options" from anon, authenticated;
grant select on table public."Custom Options" to authenticated;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname from pg_catalog.pg_policies
    where schemaname = 'public' and tablename = 'Custom Options'
  loop
    execute format('drop policy %I on public.%I', existing_policy.policyname, 'Custom Options');
  end loop;
end $$;

create policy "Custom Options_read_allowed_users"
  on public."Custom Options"
  for select to authenticated
  using ((select auth.uid()) in (
    '9fa0357c-3d94-41a7-8ee4-cc37aeda10e0'::uuid,
    '50c2375a-dc35-423c-94d8-951d0318b443'::uuid
  ));
