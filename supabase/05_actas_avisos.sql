-- =====================================================================
--  SISTEMA ACADÉMICO CHARLES BABBAGE — ACTAS DE COMPROMISO + AVISOS DE PAGO
--  Se puede ejecutar más de una vez. NO borra datos.
--  (Ya aplicado en Supabase el 16 de diciembre de 2026.)
-- =====================================================================
begin;

-- Acta de compromiso que llena y firma el representante en el portal
-- del estudiante cuando hay una nota menor a 7 en un trimestre.
create table if not exists public.actas_compromiso (
  id                 bigint generated always as identity primary key,
  estudiante_id      bigint not null references public.estudiantes(id) on delete cascade,
  periodo            text   not null,
  trimestre          smallint not null check (trimestre between 1 and 3),
  materias           text,
  representante      text   not null,
  cedula_rep         text   not null check (cedula_rep ~ '^\d{10}$'),
  parentesco         text,
  estudiante_nombre  text,
  estudiante_cedula  text,
  curso              text,
  lugar_fecha        text,
  firma              text   check (firma is null or length(firma) < 400000),
  estado             text   not null default 'recibida' check (estado in ('recibida', 'revisada')),
  enviado_por        uuid   default auth.uid(),
  created_at         timestamptz not null default now(),
  unique (estudiante_id, periodo, trimestre)
);
create index if not exists actas_estado on public.actas_compromiso (estado, created_at desc);

alter table public.actas_compromiso enable row level security;
drop policy if exists cb_actas_admin        on public.actas_compromiso;
drop policy if exists cb_actas_propio_leer  on public.actas_compromiso;
drop policy if exists cb_actas_propio_crear on public.actas_compromiso;
create policy cb_actas_admin on public.actas_compromiso
  for all to authenticated
  using (public.cb_es_admin()) with check (public.cb_es_admin());
create policy cb_actas_propio_leer on public.actas_compromiso
  for select to authenticated
  using (exists (select 1 from public.estudiantes e
                 where e.id = actas_compromiso.estudiante_id and e.user_id = auth.uid()));
-- el representante (cuenta del estudiante) solo puede CREAR su acta, no cambiarla
create policy cb_actas_propio_crear on public.actas_compromiso
  for insert to authenticated
  with check (estado = 'recibida'
              and exists (select 1 from public.estudiantes e
                          where e.id = actas_compromiso.estudiante_id and e.user_id = auth.uid()));
grant select, insert, update, delete on public.actas_compromiso to authenticated;

-- Interruptor de avisos de pago (lo cambia el admin en Tesorería)
insert into public.configuracion (clave, valor) values ('avisos_pago', 'no')
on conflict (clave) do nothing;

commit;

select to_regclass('public.actas_compromiso') is not null as tabla_actas,
       (select valor from public.configuracion where clave = 'avisos_pago') as avisos_pago;
