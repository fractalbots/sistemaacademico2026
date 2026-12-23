-- =====================================================================
--  SISTEMA ACADÉMICO CHARLES BABBAGE — ACTIVIDADES DENTRO DE LOS INSUMOS
--  Cada docente abre en cada insumo las actividades que quiera (título,
--  fecha y nota por estudiante). La nota del insumo es el promedio de
--  las actividades calificadas y se calcula sola.
--  Se puede ejecutar más de una vez. NO borra ni cambia notas existentes:
--  un insumo sin actividades sigue funcionando igual que siempre.
-- =====================================================================
begin;

create table if not exists public.actividades (
  id          bigint generated always as identity primary key,
  docente_id  uuid     not null default auth.uid() references public.profiles(id),
  materia_id  bigint   not null references public.materias(id) on delete cascade,
  curso_id    bigint   not null references public.cursos(id) on delete cascade,
  trimestre   int      not null check (trimestre in (1, 2, 3)),
  periodo     text     not null,
  insumo      smallint not null check (insumo between 1 and 4),
  titulo      text     not null check (length(titulo) between 1 and 120),
  fecha       date     not null default (now() at time zone 'America/Guayaquil')::date,
  created_at  timestamptz not null default now()
);
create index if not exists actividades_cuadro
  on public.actividades (materia_id, curso_id, periodo, trimestre, insumo);

create table if not exists public.actividad_notas (
  actividad_id  bigint not null references public.actividades(id) on delete cascade,
  estudiante_id bigint not null references public.estudiantes(id) on delete cascade,
  nota          numeric not null check (nota between 0 and 10),
  updated_at    timestamptz not null default now(),
  primary key (actividad_id, estudiante_id)
);
create index if not exists actividad_notas_est on public.actividad_notas (estudiante_id);

-- ---------------------------------------------------------------------
-- Quién puede ver qué
-- ---------------------------------------------------------------------
create or replace function public.cb_docente_asignado(p_materia bigint, p_curso bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.docente_materia_curso
                 where docente_id = auth.uid() and materia_id = p_materia
                   and curso_id = p_curso and coalesce(activo, true));
$$;

-- El estudiante (y su representante, que usa la misma cuenta) ve las actividades
-- de su curso en el año actual y todas aquellas en las que tiene nota.
create or replace function public.cb_ve_actividad(p_actividad bigint, p_curso bigint, p_periodo text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.estudiantes e
                 where e.user_id = auth.uid()
                   and ((e.curso_id = p_curso and coalesce(e.activo, true)
                         and p_periodo = public.cb_periodo_actual())
                        or exists (select 1 from public.actividad_notas n
                                   where n.actividad_id = p_actividad and n.estudiante_id = e.id)));
$$;

create or replace function public.cb_docente_de_actividad(p_actividad bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.actividades a
                 where a.id = p_actividad
                   and (a.docente_id = auth.uid() or public.cb_docente_asignado(a.materia_id, a.curso_id)));
$$;

alter table public.actividades     enable row level security;
alter table public.actividad_notas enable row level security;

drop policy if exists cb_act_leer on public.actividades;
create policy cb_act_leer on public.actividades for select to authenticated
  using (public.cb_es_admin() or docente_id = auth.uid()
         or public.cb_docente_asignado(materia_id, curso_id)
         or public.cb_ve_actividad(id, curso_id, periodo));

drop policy if exists cb_actn_leer on public.actividad_notas;
create policy cb_actn_leer on public.actividad_notas for select to authenticated
  using (estudiante_id in (select id from public.estudiantes where user_id = auth.uid())
         or public.cb_es_admin()
         or public.cb_docente_de_actividad(actividad_id));

-- Solo lectura directa: todo cambio pasa por las funciones de abajo.
revoke all on public.actividades, public.actividad_notas from anon, authenticated;
grant select on public.actividades, public.actividad_notas to authenticated;

-- ---------------------------------------------------------------------
-- La nota del insumo sale de las actividades.
-- Corre antes que calcular_notas (orden alfabético), así los totales
-- usan ya el promedio. Sin actividades, el insumo no se toca.
-- ---------------------------------------------------------------------
create or replace function public.cb_insumos_de_actividades()
returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in
    select a.insumo, round(avg(n.nota), 2) as prom
      from public.actividades a
      left join public.actividad_notas n
        on n.actividad_id = a.id and n.estudiante_id = new.estudiante_id
     where a.materia_id = new.materia_id and a.curso_id = new.curso_id
       and a.trimestre = new.trimestre and a.periodo = new.periodo
     group by a.insumo
  loop
    case r.insumo
      when 1 then new.insumo1 := r.prom;
      when 2 then new.insumo2 := r.prom;
      when 3 then new.insumo3 := r.prom;
      when 4 then new.insumo4 := r.prom;
    end case;
  end loop;
  return new;
end $$;
drop trigger if exists cb_insumos_act on public.calificaciones;
create trigger cb_insumos_act before insert or update on public.calificaciones
  for each row execute function public.cb_insumos_de_actividades();

-- ---------------------------------------------------------------------
-- Funciones internas
-- ---------------------------------------------------------------------
create or replace function public.cb_exigir_carga(p_materia bigint, p_curso bigint, p_trimestre int, p_periodo text)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.cb_docente_asignado(p_materia, p_curso) then
    raise exception 'No tienes asignada esta materia en este curso';
  end if;
  if p_periodo <> public.cb_periodo_actual() or not public.puede_cargar_notas(p_trimestre, p_curso) then
    raise exception 'El período de notas de este trimestre está cerrado';
  end if;
end $$;

-- Pasa el promedio a calificaciones para los estudiantes indicados.
-- Si la fila era de un docente que ya no da la materia, o de otro curso
-- (estudiante cambiado de curso), pasa al docente y curso actuales.
create or replace function public.cb_pasar_a_calificaciones(p_act public.actividades, p_estudiantes bigint[])
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.calificaciones c
     set updated_at = now(),
         curso_id = p_act.curso_id,
         docente_id = case when exists (select 1 from public.docente_materia_curso d
                                        where d.docente_id = c.docente_id and d.materia_id = c.materia_id
                                          and d.curso_id = p_act.curso_id and coalesce(d.activo, true))
                           then c.docente_id else auth.uid() end
   where c.estudiante_id = any(p_estudiantes) and c.materia_id = p_act.materia_id
     and c.trimestre = p_act.trimestre and c.periodo = p_act.periodo
     -- si ya pasó a otro curso, el docente anterior no le devuelve la fila
     and (c.curso_id = p_act.curso_id
          or exists (select 1 from public.estudiantes e
                     where e.id = c.estudiante_id and e.curso_id = p_act.curso_id));

  insert into public.calificaciones (estudiante_id, materia_id, curso_id, docente_id, trimestre, periodo)
  select n.estudiante_id, p_act.materia_id, p_act.curso_id, auth.uid(), p_act.trimestre, p_act.periodo
    from public.actividad_notas n
   where n.actividad_id = p_act.id and n.estudiante_id = any(p_estudiantes)
  on conflict (estudiante_id, materia_id, trimestre, periodo) do nothing;
end $$;

-- ---------------------------------------------------------------------
-- Lo que usa la pantalla del docente
-- ---------------------------------------------------------------------
-- Abre una actividad. Título y fecha son opcionales ("Actividad N" y hoy).
-- Si el insumo ya tenía notas puestas a mano, se conservan como la
-- actividad "Nota anterior" y entran en el promedio.
create or replace function public.cb_crear_actividad(
  p_materia bigint, p_curso bigint, p_trimestre int, p_insumo int,
  p_titulo text default null, p_fecha date default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_periodo text := public.cb_periodo_actual();
  v_previa bigint; v_id bigint; v_n int; v_num int;
begin
  perform public.cb_exigir_carga(p_materia, p_curso, p_trimestre, v_periodo);
  if p_insumo is null or p_insumo not between 1 and 4 then raise exception 'Insumo no válido'; end if;
  perform pg_advisory_xact_lock(hashtextextended(
    concat_ws('-', 'act', p_materia, p_curso, p_trimestre, p_insumo, v_periodo), 0));

  select count(*), count(*) filter (where titulo <> 'Nota anterior') into v_n, v_num from public.actividades
   where materia_id = p_materia and curso_id = p_curso and trimestre = p_trimestre
     and periodo = v_periodo and insumo = p_insumo;

  if v_n = 0 and exists (
    select 1 from public.calificaciones c
     where c.materia_id = p_materia and c.curso_id = p_curso and c.trimestre = p_trimestre and c.periodo = v_periodo
       and (array[c.insumo1, c.insumo2, c.insumo3, c.insumo4])[p_insumo] is not null)
  then
    insert into public.actividades (docente_id, materia_id, curso_id, trimestre, periodo, insumo, titulo, fecha)
    select auth.uid(), p_materia, p_curso, p_trimestre, v_periodo, p_insumo, 'Nota anterior',
           (coalesce(min(c.created_at), now()) at time zone 'America/Guayaquil')::date
      from public.calificaciones c
     where c.materia_id = p_materia and c.curso_id = p_curso and c.trimestre = p_trimestre and c.periodo = v_periodo
    returning id into v_previa;
    insert into public.actividad_notas (actividad_id, estudiante_id, nota)
    select v_previa, c.estudiante_id, (array[c.insumo1, c.insumo2, c.insumo3, c.insumo4])[p_insumo]
      from public.calificaciones c
     where c.materia_id = p_materia and c.curso_id = p_curso and c.trimestre = p_trimestre and c.periodo = v_periodo
       and (array[c.insumo1, c.insumo2, c.insumo3, c.insumo4])[p_insumo] is not null;
  end if;

  insert into public.actividades (docente_id, materia_id, curso_id, trimestre, periodo, insumo, titulo, fecha)
  values (auth.uid(), p_materia, p_curso, p_trimestre, v_periodo, p_insumo,
          coalesce(nullif(left(trim(p_titulo), 120), ''), 'Actividad ' || (v_num + 1)),
          coalesce(p_fecha, (now() at time zone 'America/Guayaquil')::date))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.cb_editar_actividad(p_id bigint, p_titulo text, p_fecha date)
returns void language plpgsql security definer set search_path = public as $$
declare a public.actividades;
begin
  select * into a from public.actividades where id = p_id;
  if not found then raise exception 'La actividad ya no existe'; end if;
  perform public.cb_exigir_carga(a.materia_id, a.curso_id, a.trimestre, a.periodo);
  update public.actividades
     set titulo = coalesce(nullif(left(trim(p_titulo), 120), ''), titulo), fecha = coalesce(p_fecha, fecha)
   where id = p_id;
end $$;

-- p_notas: [{"e": id del estudiante, "n": nota o null para dejarla vacía}, ...]
create or replace function public.cb_guardar_notas_actividad(p_id bigint, p_notas jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare a public.actividades; v_est bigint[];
begin
  select * into a from public.actividades where id = p_id;
  if not found then raise exception 'La actividad ya no existe'; end if;
  perform public.cb_exigir_carga(a.materia_id, a.curso_id, a.trimestre, a.periodo);

  select array_agg(e.id) into v_est
    from jsonb_to_recordset(p_notas) as x(e bigint, n numeric)
    join public.estudiantes e on e.id = x.e and e.curso_id = a.curso_id and coalesce(e.activo, true);
  if v_est is null or cardinality(v_est) <> jsonb_array_length(p_notas) then
    raise exception 'Hay estudiantes que no pertenecen a este curso';
  end if;
  if exists (select 1 from jsonb_to_recordset(p_notas) as x(e bigint, n numeric) where x.n not between 0 and 10) then
    raise exception 'Las notas deben estar entre 0 y 10';
  end if;

  delete from public.actividad_notas n
   using jsonb_to_recordset(p_notas) as x(e bigint, n numeric)
   where n.actividad_id = p_id and n.estudiante_id = x.e and x.n is null;
  insert into public.actividad_notas (actividad_id, estudiante_id, nota)
  select p_id, x.e, round(x.n, 2) from jsonb_to_recordset(p_notas) as x(e bigint, n numeric) where x.n is not null
  on conflict (actividad_id, estudiante_id) do update set nota = excluded.nota, updated_at = now();

  perform public.cb_pasar_a_calificaciones(a, v_est);
end $$;

create or replace function public.cb_eliminar_actividad(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
declare a public.actividades; v_est bigint[];
begin
  select * into a from public.actividades where id = p_id;
  if not found then return; end if;
  perform public.cb_exigir_carga(a.materia_id, a.curso_id, a.trimestre, a.periodo);
  select coalesce(array_agg(estudiante_id), '{}') into v_est from public.actividad_notas where actividad_id = p_id;
  delete from public.actividades where id = p_id;

  -- era la última actividad del insumo: la nota que salía de ella también se va
  if not exists (select 1 from public.actividades
                  where materia_id = a.materia_id and curso_id = a.curso_id and trimestre = a.trimestre
                    and periodo = a.periodo and insumo = a.insumo) then
    update public.calificaciones c
       set insumo1 = case when a.insumo = 1 then null else c.insumo1 end,
           insumo2 = case when a.insumo = 2 then null else c.insumo2 end,
           insumo3 = case when a.insumo = 3 then null else c.insumo3 end,
           insumo4 = case when a.insumo = 4 then null else c.insumo4 end
     where c.estudiante_id = any(v_est) and c.materia_id = a.materia_id and c.curso_id = a.curso_id
       and c.trimestre = a.trimestre and c.periodo = a.periodo;
  else
    perform public.cb_pasar_a_calificaciones(a, v_est);
  end if;
end $$;

revoke all on function
  public.cb_docente_asignado(bigint, bigint),
  public.cb_ve_actividad(bigint, bigint, text),
  public.cb_docente_de_actividad(bigint),
  public.cb_insumos_de_actividades(),
  public.cb_exigir_carga(bigint, bigint, int, text),
  public.cb_pasar_a_calificaciones(public.actividades, bigint[]),
  public.cb_crear_actividad(bigint, bigint, int, int, text, date),
  public.cb_editar_actividad(bigint, text, date),
  public.cb_guardar_notas_actividad(bigint, jsonb),
  public.cb_eliminar_actividad(bigint)
from public, anon, authenticated;
grant execute on function
  public.cb_docente_asignado(bigint, bigint),
  public.cb_ve_actividad(bigint, bigint, text),
  public.cb_docente_de_actividad(bigint),
  public.cb_crear_actividad(bigint, bigint, int, int, text, date),
  public.cb_editar_actividad(bigint, text, date),
  public.cb_guardar_notas_actividad(bigint, jsonb),
  public.cb_eliminar_actividad(bigint)
to authenticated;

commit;

select to_regclass('public.actividades') is not null as tabla_actividades;
