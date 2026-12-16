-- =====================================================================
--  SISTEMA ACADÉMICO CHARLES BABBAGE — TESORERÍA + CUADRO FINAL
--  Pegar TODO este archivo en Supabase > SQL Editor > New query > Run.
--  Se puede ejecutar más de una vez. NO borra datos.
--
--  Agrega:
--   1. El rol "tesorero" (entra por el login con su cédula).
--   2. La tabla "pagos": quién pagó la matrícula y cada mes.
--   3. La tabla "comportamiento": la letra (A-E) de cada estudiante
--      que sale en el Cuadro Final de Calificaciones.
--   4. La "jornada" (VESPERTINA) para el encabezado del Cuadro Final.
-- =====================================================================

-- El valor nuevo del rol va fuera de la transacción (regla de Postgres)
alter type public.rol_tipo add value if not exists 'tesorero';

begin;

-- ---------------------------------------------------------------------
-- 1. ¿El usuario conectado es tesorero (o admin)?
-- ---------------------------------------------------------------------
create or replace function public.cb_es_tesorero()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles
                 where user_id = auth.uid() and rol::text in ('tesorero', 'admin'));
$$;
grant execute on function public.cb_es_tesorero() to authenticated;

-- ---------------------------------------------------------------------
-- 2. PAGOS  (una fila = ese mes está pagado; sin fila = no ha pagado)
--    mes: 0 = matrícula, 1 = enero ... 12 = diciembre
-- ---------------------------------------------------------------------
create table if not exists public.pagos (
  id              bigint generated always as identity primary key,
  estudiante_id   bigint not null references public.estudiantes(id) on delete cascade,
  periodo         text   not null,
  mes             smallint not null check (mes between 0 and 12),
  fecha           date   not null default current_date,
  registrado_por  uuid   default auth.uid(),
  updated_at      timestamptz not null default now(),
  unique (estudiante_id, periodo, mes)
);
create index if not exists pagos_periodo_mes on public.pagos (periodo, mes);

alter table public.pagos enable row level security;
drop policy if exists cb_pagos_tesoreria on public.pagos;
drop policy if exists cb_pagos_propio    on public.pagos;
create policy cb_pagos_tesoreria on public.pagos
  for all to authenticated
  using (public.cb_es_tesorero()) with check (public.cb_es_tesorero());
create policy cb_pagos_propio on public.pagos
  for select to authenticated
  using (exists (select 1 from public.estudiantes e
                 where e.id = pagos.estudiante_id and e.user_id = auth.uid()));
grant select, insert, update, delete on public.pagos to authenticated;

-- Lista de un curso para el tesorero (solo nombre, cédula y pagos;
-- el tesorero NO puede ver notas ni otros datos).
create or replace function public.cb_tesoreria_lista(p_curso bigint, p_periodo text)
returns table (estudiante_id bigint, apellidos text, nombres text, cedula text, meses smallint[])
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not public.cb_es_tesorero() then
    raise exception 'Solo tesorería';
  end if;
  return query
    select e.id, coalesce(p.apellidos, ''), coalesce(p.nombres, ''), p.cedula,
           coalesce((select array_agg(pg.mes order by pg.mes) from public.pagos pg
                     where pg.estudiante_id = e.id and pg.periodo = p_periodo), '{}')::smallint[]
    from public.estudiantes e
    left join public.profiles p on p.id = e.user_id
    where e.curso_id = p_curso and e.activo = true
    order by p.apellidos, p.nombres;
end;
$$;
grant execute on function public.cb_tesoreria_lista(bigint, text) to authenticated;

-- Nombre del tesorero (para el saludo) y cursos activos
create or replace function public.cb_tesoreria_cursos()
returns table (id bigint, nombre text, orden integer)
language sql stable security definer
set search_path = public
as $$
  select c.id, c.nombre, c.orden from public.cursos c
  where public.cb_es_tesorero() and coalesce(c.activo, true)
  order by c.orden, c.nombre;
$$;
grant execute on function public.cb_tesoreria_cursos() to authenticated;

-- Lista de tesoreros para el panel del admin
create or replace function public.cb_lista_tesoreros()
returns table (user_id uuid, cedula text, nombres text, apellidos text)
language sql stable security definer
set search_path = public
as $$
  select p.id, p.cedula, p.nombres, p.apellidos
  from public.user_roles r join public.profiles p on p.id = r.user_id
  where r.rol::text = 'tesorero' and public.cb_es_admin()
  order by p.apellidos;
$$;
grant execute on function public.cb_lista_tesoreros() to authenticated;

-- ---------------------------------------------------------------------
-- 3. COMPORTAMIENTO (letra A-E por estudiante y año lectivo)
-- ---------------------------------------------------------------------
create table if not exists public.comportamiento (
  estudiante_id  bigint not null references public.estudiantes(id) on delete cascade,
  periodo        text   not null,
  letra          text   not null check (letra in ('A','B','C','D','E')),
  updated_at     timestamptz not null default now(),
  primary key (estudiante_id, periodo)
);
alter table public.comportamiento enable row level security;
drop policy if exists cb_comp_admin  on public.comportamiento;
drop policy if exists cb_comp_propio on public.comportamiento;
create policy cb_comp_admin on public.comportamiento
  for all to authenticated
  using (public.cb_es_admin()) with check (public.cb_es_admin());
create policy cb_comp_propio on public.comportamiento
  for select to authenticated
  using (exists (select 1 from public.estudiantes e
                 where e.id = comportamiento.estudiante_id and e.user_id = auth.uid()));
grant select, insert, update, delete on public.comportamiento to authenticated;

-- ---------------------------------------------------------------------
-- 4. Jornada para el encabezado del Cuadro Final
-- ---------------------------------------------------------------------
insert into public.configuracion (clave, valor) values ('jornada', 'VESPERTINA')
on conflict (clave) do nothing;

commit;

-- Verificación: debe salir una fila con todo en "true"
select
  exists (select 1 from pg_enum where enumlabel = 'tesorero')                       as rol_tesorero,
  to_regclass('public.pagos') is not null                                           as tabla_pagos,
  to_regclass('public.comportamiento') is not null                                  as tabla_comportamiento,
  exists (select 1 from public.configuracion where clave = 'jornada')               as jornada;
