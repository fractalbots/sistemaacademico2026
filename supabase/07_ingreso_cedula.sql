-- 07: ingreso siempre con cédula y recuperación por correo (docente o representante)
-- Función interna para las Edge Functions: ¿qué cuenta usa este correo de acceso?
create or replace function public.cb_uid_por_email(p_email text)
returns uuid language sql security definer set search_path = public, auth stable as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1;
$$;
revoke all on function public.cb_uid_por_email(text) from public, anon, authenticated;
grant execute on function public.cb_uid_por_email(text) to service_role;
