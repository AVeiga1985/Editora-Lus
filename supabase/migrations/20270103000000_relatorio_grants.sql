-- Grant SELECT on app.avisos_atraso_vistos_admin for security_invoker view app.relatorio_mensal
-- Restricted by RLS to active admins only.
alter table app.avisos_atraso_vistos_admin enable row level security;

drop policy if exists "avisos_atraso_vistos_admin: admin lê" on app.avisos_atraso_vistos_admin;
create policy "avisos_atraso_vistos_admin: admin lê"
  on app.avisos_atraso_vistos_admin
  for select
  to authenticated
  using (app.e_admin());

grant select on app.avisos_atraso_vistos_admin to authenticated;
