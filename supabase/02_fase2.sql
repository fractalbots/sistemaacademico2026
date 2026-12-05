-- =====================================================================
-- FASE 2 — Asistencia, horarios, calendario y documentos
-- Colegio Charles Babbage · diciembre 2026
--
-- Cómo usar: Supabase → SQL Editor → New query → pegar TODO → Run.
-- No borra ni modifica datos existentes. Se puede ejecutar dos veces.
-- Requiere haber ejecutado antes 01_mejoras_2026.sql.
-- =====================================================================
begin;

-- ¿El usuario conectado es docente asignado a esa materia y curso?
create or replace function public.cb_docente_de(p_materia bigint, p_curso bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.docente_materia_curso
                  where docente_id = auth.uid() and materia_id = p_materia
                    and curso_id = p_curso and coalesce(activo, true));
$$;
revoke all on function public.cb_docente_de(bigint, bigint) from public, anon;
grant execute on function public.cb_docente_de(bigint, bigint) to authenticated;

-- ---------------------------------------------------------------------
-- 1. ASISTENCIA DIARIA (por materia / hora de clase)
--    estado: P = presente, A = atraso, F = falta, J = falta justificada
-- ---------------------------------------------------------------------
create table if not exists public.asistencia (
  id             bigserial primary key,
  estudiante_id  bigint not null references public.estudiantes(id) on delete cascade,
  curso_id       bigint not null references public.cursos(id),
  materia_id     bigint not null references public.materias(id),
  docente_id     uuid default auth.uid(),
  fecha          date not null default current_date,
  estado         text not null default 'P' check (estado in ('P','A','F','J')),
  observacion    text,
  periodo        text not null default public.cb_periodo_actual(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (estudiante_id, materia_id, fecha)
);
create index if not exists cb_asis_curso_fecha on public.asistencia (curso_id, fecha);
create index if not exists cb_asis_est on public.asistencia (estudiante_id, periodo);

alter table public.asistencia enable row level security;
drop policy if exists cb_asis_admin on public.asistencia;
drop policy if exists cb_asis_docente on public.asistencia;
drop policy if exists cb_asis_propia on public.asistencia;
create policy cb_asis_admin on public.asistencia for all to authenticated
  using (public.cb_es_admin()) with check (public.cb_es_admin());
create policy cb_asis_docente on public.asistencia for all to authenticated
  using (public.cb_docente_de(materia_id, curso_id))
  with check (public.cb_docente_de(materia_id, curso_id));
create policy cb_asis_propia on public.asistencia for select to authenticated
  using (estudiante_id in (select id from public.estudiantes where user_id = auth.uid()));
grant select, insert, update, delete on public.asistencia to authenticated;
grant usage on sequence public.asistencia_id_seq to authenticated;

-- ---------------------------------------------------------------------
-- 2. HORARIO DE CLASES (lo arma el admin cada año por curso)
-- ---------------------------------------------------------------------
create table if not exists public.horarios (
  id           bigserial primary key,
  curso_id     bigint not null references public.cursos(id) on delete cascade,
  dia          smallint not null check (dia between 1 and 6),   -- 1 = lunes
  hora_inicio  time not null,
  hora_fin     time not null,
  materia_id   bigint references public.materias(id),
  docente_id   uuid,
  aula         text,
  periodo      text not null default public.cb_periodo_actual(),
  created_at   timestamptz not null default now(),
  check (hora_fin > hora_inicio),
  unique (curso_id, dia, hora_inicio, periodo)
);
create index if not exists cb_hor_docente on public.horarios (docente_id, periodo);

-- Evita que un docente quede en dos cursos a la misma hora
create or replace function public.cb_horario_choque()
returns trigger language plpgsql set search_path = public as $$
declare c text;
begin
  if new.docente_id is not null then
    select cu.nombre into c
      from public.horarios h join public.cursos cu on cu.id = h.curso_id
     where h.docente_id = new.docente_id and h.periodo = new.periodo and h.dia = new.dia
       and h.id is distinct from new.id
       and h.hora_inicio < new.hora_fin and new.hora_inicio < h.hora_fin
     limit 1;
    if c is not null then
      raise exception 'El docente ya tiene clase en % a esa hora', c;
    end if;
  end if;
  select cu.nombre into c
    from public.horarios h join public.cursos cu on cu.id = h.curso_id
   where h.curso_id = new.curso_id and h.periodo = new.periodo and h.dia = new.dia
     and h.id is distinct from new.id
     and h.hora_inicio < new.hora_fin and new.hora_inicio < h.hora_fin
   limit 1;
  if c is not null then
    raise exception 'El curso ya tiene otra clase que se cruza con ese horario';
  end if;
  return new;
end $$;
drop trigger if exists cb_horario_choque on public.horarios;
create trigger cb_horario_choque before insert or update on public.horarios
  for each row execute function public.cb_horario_choque();

alter table public.horarios enable row level security;
drop policy if exists cb_hor_lectura on public.horarios;
drop policy if exists cb_hor_admin on public.horarios;
create policy cb_hor_lectura on public.horarios for select to authenticated using (true);
create policy cb_hor_admin on public.horarios for all to authenticated
  using (public.cb_es_admin()) with check (public.cb_es_admin());
grant select, insert, update, delete on public.horarios to authenticated;
grant usage on sequence public.horarios_id_seq to authenticated;

-- ---------------------------------------------------------------------
-- 3. CALENDARIO ESCOLAR (feriados, exámenes, reuniones, actividades)
-- ---------------------------------------------------------------------
create table if not exists public.calendario (
  id            bigserial primary key,
  titulo        text not null,
  descripcion   text,
  fecha_inicio  date not null,
  fecha_fin     date,
  tipo          text not null default 'actividad'
                check (tipo in ('feriado','examen','reunion','actividad','entrega')),
  dirigido      text not null default 'todos'
                check (dirigido in ('todos','docentes','estudiantes')),
  curso_id      bigint references public.cursos(id) on delete cascade,  -- vacío = todo el colegio
  periodo       text not null default public.cb_periodo_actual(),
  creado_por    uuid default auth.uid(),
  created_at    timestamptz not null default now()
);
create index if not exists cb_cal_fecha on public.calendario (fecha_inicio);

alter table public.calendario enable row level security;
drop policy if exists cb_cal_lectura on public.calendario;
drop policy if exists cb_cal_admin on public.calendario;
create policy cb_cal_lectura on public.calendario for select to authenticated using (
  public.cb_es_admin()
  or dirigido = 'todos'
  or (dirigido = 'docentes' and exists (select 1 from public.user_roles where user_id = auth.uid() and rol = 'docente'))
  or (dirigido = 'estudiantes' and exists (select 1 from public.user_roles where user_id = auth.uid() and rol in ('estudiante','docente')))
);
create policy cb_cal_admin on public.calendario for all to authenticated
  using (public.cb_es_admin()) with check (public.cb_es_admin());
grant select, insert, update, delete on public.calendario to authenticated;
grant usage on sequence public.calendario_id_seq to authenticated;

-- ---------------------------------------------------------------------
-- 4. REGISTRO DE DOCUMENTOS EMITIDOS (certificados con número)
-- ---------------------------------------------------------------------
create table if not exists public.documentos_emitidos (
  id             bigserial primary key,
  tipo           text not null,          -- matricula | promocion | libreta
  estudiante_id  bigint references public.estudiantes(id) on delete set null,
  periodo        text,
  codigo         text not null unique,
  detalle        jsonb,
  emitido_por    uuid default auth.uid(),
  created_at     timestamptz not null default now()
);
alter table public.documentos_emitidos enable row level security;
drop policy if exists cb_doc_admin on public.documentos_emitidos;
create policy cb_doc_admin on public.documentos_emitidos for all to authenticated
  using (public.cb_es_admin()) with check (public.cb_es_admin());
grant select, insert, update, delete on public.documentos_emitidos to authenticated;
grant usage on sequence public.documentos_emitidos_id_seq to authenticated;

-- Configuración extra para los documentos
insert into public.configuracion (clave, valor) values
  ('rector', null), ('secretaria', null), ('ciudad', null), ('amie', null)
on conflict (clave) do nothing;

-- ---------------------------------------------------------------------
-- 5. Cambio de año: los estudiantes pasan solo a cursos ACTIVOS
-- ---------------------------------------------------------------------
create or replace function public.cb_cambiar_anio(
  p_nuevo_periodo text,
  p_repiten bigint[] default '{}',
  p_retirar bigint[] default '{}'
) returns json
language plpgsql security definer set search_path = public
as $$
declare
  v_actual text := public.cb_periodo_actual();
  e record;
  v_sig_id bigint;
  n_prom int := 0; n_rep int := 0; n_grad int := 0; n_ret int := 0;
begin
  if not public.cb_es_admin() then
    raise exception 'Solo el administrador puede cerrar el año lectivo';
  end if;
  if p_nuevo_periodo is null or p_nuevo_periodo !~ '^\d{4}-\d{4}$' then
    raise exception 'Periodo inválido (use el formato 2026-2027)';
  end if;
  if p_nuevo_periodo = v_actual then
    raise exception 'El periodo % ya es el actual', v_actual;
  end if;

  for e in
    select s.id, s.curso_id, c.orden
      from public.estudiantes s
      left join public.cursos c on c.id = s.curso_id
     where coalesce(s.activo, true) = true and coalesce(s.estado, 'activo') = 'activo'
  loop
    if e.id = any(p_retirar) then
      insert into public.historial_matriculas (estudiante_id, periodo, curso_id, resultado)
        values (e.id, v_actual, e.curso_id, 'retirado')
        on conflict (estudiante_id, periodo) do update set resultado = excluded.resultado, curso_id = excluded.curso_id;
      update public.estudiantes set activo = false, estado = 'retirado',
             fecha_baja = current_date, motivo_baja = coalesce(motivo_baja, 'Retirado al cierre del año ' || v_actual)
       where id = e.id;
      n_ret := n_ret + 1;
    elsif e.id = any(p_repiten) then
      insert into public.historial_matriculas (estudiante_id, periodo, curso_id, resultado)
        values (e.id, v_actual, e.curso_id, 'repite')
        on conflict (estudiante_id, periodo) do update set resultado = excluded.resultado, curso_id = excluded.curso_id;
      n_rep := n_rep + 1;
    else
      v_sig_id := null;
      select id into v_sig_id from public.cursos
       where orden > e.orden and coalesce(activo, true) order by orden limit 1;
      if v_sig_id is null then
        insert into public.historial_matriculas (estudiante_id, periodo, curso_id, resultado)
          values (e.id, v_actual, e.curso_id, 'graduado')
          on conflict (estudiante_id, periodo) do update set resultado = excluded.resultado, curso_id = excluded.curso_id;
        update public.estudiantes set activo = false, estado = 'graduado' where id = e.id;
        n_grad := n_grad + 1;
      else
        insert into public.historial_matriculas (estudiante_id, periodo, curso_id, resultado)
          values (e.id, v_actual, e.curso_id, 'promovido')
          on conflict (estudiante_id, periodo) do update set resultado = excluded.resultado, curso_id = excluded.curso_id;
        update public.estudiantes set curso_id = v_sig_id where id = e.id;
        n_prom := n_prom + 1;
      end if;
    end if;
  end loop;

  update public.configuracion set valor = p_nuevo_periodo, updated_at = now()
   where clave = 'periodo_actual';
  update public.control_notas set abierto = false where true;

  return json_build_object('periodo_anterior', v_actual, 'periodo_nuevo', p_nuevo_periodo,
    'promovidos', n_prom, 'repiten', n_rep, 'graduados', n_grad, 'retirados', n_ret);
end $$;
revoke all on function public.cb_cambiar_anio(text, bigint[], bigint[]) from public, anon;
grant execute on function public.cb_cambiar_anio(text, bigint[], bigint[]) to authenticated;

commit;

-- Verificación: debe mostrar las 4 tablas nuevas
select 'asistencia' as tabla, count(*) from public.asistencia
union all select 'horarios', count(*) from public.horarios
union all select 'calendario', count(*) from public.calendario
union all select 'documentos_emitidos', count(*) from public.documentos_emitidos;
