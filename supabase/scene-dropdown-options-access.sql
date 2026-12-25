-- Allow the configured authenticated Viewer and Editor accounts to read the
-- distributor and distributor-to-studio option tables used by the scene form.
alter table public."Distributor Options" enable row level security;
alter table public."Network Studio Options" enable row level security;

revoke all on table public."Distributor Options", public."Network Studio Options" from anon, authenticated;
grant select on table public."Distributor Options", public."Network Studio Options" to authenticated;

drop policy if exists "Distributor Options_read_allowed_users" on public."Distributor Options";
create policy "Distributor Options_read_allowed_users"
  on public."Distributor Options"
  for select to authenticated
  using ((select auth.uid()) in (
    '9fa0357c-3d94-41a7-8ee4-cc37aeda10e0'::uuid,
    '50c2375a-dc35-423c-94d8-951d0318b443'::uuid
  ));

drop policy if exists "Network Studio Options_read_allowed_users" on public."Network Studio Options";
create policy "Network Studio Options_read_allowed_users"
  on public."Network Studio Options"
  for select to authenticated
  using ((select auth.uid()) in (
    '9fa0357c-3d94-41a7-8ee4-cc37aeda10e0'::uuid,
    '50c2375a-dc35-423c-94d8-951d0318b443'::uuid
  ));
