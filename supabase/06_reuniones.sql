-- =====================================================================
--  SISTEMA ACADÉMICO CHARLES BABBAGE — REUNIONES CON LOS PADRES
--  El docente cita al representante (urgente o normal); el representante
--  la ve en el portal del estudiante y confirma o pide otra fecha.
--  Se puede ejecutar más de una vez. NO borra datos.
--  (Ya aplicado en Supabase el 16 de diciembre de 2026.)
-- =====================================================================
begin;

create table if not exists public.reuniones (
  id              bigint generated always as identity primary key,
  docente_id      uuid   not null default auth.uid(),
  docente_nombre  text,
  materia         text,
  estudiante_id   bigint not null references public.estudiantes(id) on delete cascade,
  periodo         text   not null,
  fecha           date   not null,
  hora            time   not null,
  modalidad       text   not null default 'Presencial' check (modalidad in ('Presencial', 'Virtual')),
  lugar           text,
  motivo          text   not null check (length(motivo) between 3 and 1000),
  urgente         boolean not null default true,
  estado          text   not null default 'pendiente'
                  check (estado in ('pendiente', 'confirmada', 'otra_fecha', 'realizada', 'cancelada')),
  respuesta       text   check (respuesta is null or length(respuesta) <= 500),
  respondido_at   timestamptz,
  created_at      timestamptz not null default now()
);
create index if not exists reuniones_est   on public.reuniones (estudiante_id, fecha);
create index if not exists reuniones_doc   on public.reuniones (docente_id, fecha);

alter table public.reuniones enable row level security;
drop policy if exists cb_reu_admin        on public.reuniones;
drop policy if exists cb_reu_doc_leer     on public.reuniones;
drop policy if exists cb_reu_doc_crear    on public.reuniones;
drop policy if exists cb_reu_doc_cambiar  on public.reuniones;
drop policy if exists cb_reu_est_leer     on public.reuniones;

create policy cb_reu_admin on public.reuniones
  for all to authenticated
  using (public.cb_es_admin()) with check (public.cb_es_admin());

-- Docente: ve y cambia solo sus reuniones
create policy cb_reu_doc_leer on public.reuniones
  for select to authenticated using (docente_id = auth.uid());
create policy cb_reu_doc_cambiar on public.reuniones
  for update to authenticated using (docente_id = auth.uid()) with check (docente_id = auth.uid());
-- Docente: solo puede citar a representantes de estudiantes de sus cursos
create policy cb_reu_doc_crear on public.reuniones
  for insert to authenticated
  with check (docente_id = auth.uid()
              and estado = 'pendiente'
              and exists (select 1 from public.estudiantes e
                          join public.docente_materia_curso d on d.curso_id = e.curso_id
                          where e.id = reuniones.estudiante_id
                            and d.docente_id = auth.uid() and coalesce(d.activo, true)));

-- Representante (cuenta del estudiante): solo ve las suyas
create policy cb_reu_est_leer on public.reuniones
  for select to authenticated
  using (exists (select 1 from public.estudiantes e
                 where e.id = reuniones.estudiante_id and e.user_id = auth.uid()));

grant select, insert, update, delete on public.reuniones to authenticated;

-- El representante responde: confirma o pide otra fecha (no puede cambiar nada más)
create or replace function public.cb_responder_reunion(p_id bigint, p_estado text, p_respuesta text default null)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if p_estado not in ('confirmada', 'otra_fecha') then
    raise exception 'Respuesta no válida';
  end if;
  update public.reuniones r
     set estado = p_estado,
         respuesta = nullif(left(coalesce(p_respuesta, ''), 500), ''),
         respondido_at = now()
   where r.id = p_id
     and r.estado in ('pendiente', 'confirmada', 'otra_fecha')
     and exists (select 1 from public.estudiantes e
                 where e.id = r.estudiante_id and e.user_id = auth.uid());
  if not found then
    raise exception 'Reunión no encontrada';
  end if;
end;
$$;
revoke all on function public.cb_responder_reunion(bigint, text, text) from public;
grant execute on function public.cb_responder_reunion(bigint, text, text) to authenticated;

commit;

select to_regclass('public.reuniones') is not null as tabla_reuniones;
