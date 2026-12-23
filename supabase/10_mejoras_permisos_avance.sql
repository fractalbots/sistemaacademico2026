-- =====================================================================
--  SISTEMA ACADÉMICO CHARLES BABBAGE — PERMISOS, AVANCE DE NOTAS,
--  ACCESO DE DOCENTES Y TESORERÍA DE AÑOS ANTERIORES
--  Se puede ejecutar más de una vez. NO borra ni cambia notas, pagos
--  ni estudiantes: solo reglas de acceso y funciones.
--  Necesita: 09_actividades_insumos.sql
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Calificaciones: manda la asignación actual.
--    · Quien recibe una materia ve y continúa las notas ya puestas.
--    · Quien la dejó ya no puede cambiarlas.
--    · Las notas de años anteriores no se tocan aunque el trimestre esté abierto.
-- ---------------------------------------------------------------------
drop policy if exists "docente ve sus calificaciones" on public.calificaciones;
create policy "docente ve sus calificaciones" on public.calificaciones for select to authenticated
  using (docente_id = auth.uid() or public.cb_docente_asignado(materia_id, curso_id));

drop policy if exists "docente inserta notas" on public.calificaciones;
create policy "docente inserta notas" on public.calificaciones for insert to authenticated
  with check (docente_id = auth.uid() and periodo = public.cb_periodo_actual()
              and public.puede_cargar_notas(trimestre, curso_id)
              and public.cb_docente_asignado(materia_id, curso_id));

drop policy if exists "docente actualiza notas" on public.calificaciones;
create policy "docente actualiza notas" on public.calificaciones for update to authenticated
  using (periodo = public.cb_periodo_actual()
         and public.puede_cargar_notas(trimestre, curso_id)
         and public.cb_docente_asignado(materia_id, curso_id))
  with check (docente_id = auth.uid() and periodo = public.cb_periodo_actual()
              and public.puede_cargar_notas(trimestre, curso_id)
              and public.cb_docente_asignado(materia_id, curso_id));

-- ---------------------------------------------------------------------
-- 2. Supletorios: cada docente solo en sus materias y en el año actual.
--    (La lectura sigue igual: política cb_supl_lectura.)
-- ---------------------------------------------------------------------
drop policy if exists "admin y docente gestionan supletorios" on public.supletorios;
drop policy if exists cb_supl_admin on public.supletorios;
create policy cb_supl_admin on public.supletorios for all to authenticated
  using (public.cb_es_admin()) with check (public.cb_es_admin());
drop policy if exists cb_supl_docente on public.supletorios;
create policy cb_supl_docente on public.supletorios for all to authenticated
  using (periodo = public.cb_periodo_actual() and public.cb_docente_asignado(materia_id, curso_id))
  with check (periodo = public.cb_periodo_actual() and public.cb_docente_asignado(materia_id, curso_id));

-- ---------------------------------------------------------------------
-- 3. Nombre del docente de cada materia, para el estudiante y su
--    representante (no pueden leer perfiles ajenos, que tienen la cédula).
-- ---------------------------------------------------------------------
create or replace function public.cb_mis_docentes()
returns table (materia_id bigint, docente text)
language sql stable security definer set search_path = public as $$
  select d.materia_id, string_agg(trim(p.apellidos || ' ' || p.nombres), ' / ' order by p.apellidos)
    from public.estudiantes e
    join public.docente_materia_curso d on d.curso_id = e.curso_id and coalesce(d.activo, true)
    join public.profiles p on p.id = d.docente_id
   where e.user_id = auth.uid() and coalesce(e.activo, true)
   group by d.materia_id;
$$;

-- ---------------------------------------------------------------------
-- 4. Avance de notas del año actual por docente, materia y curso.
--    El administrador ve todo; cada docente, lo suyo.
-- ---------------------------------------------------------------------
create or replace function public.cb_avance_notas(p_trimestre int)
returns table (docente_id uuid, docente text, materia_id bigint, materia text, curso_id bigint, curso text,
               orden int, estudiantes bigint, completos bigint, empezados bigint)
language sql stable security definer set search_path = public as $$
  select d.docente_id, trim(p.apellidos || ' ' || p.nombres), m.id, m.nombre, c.id, c.nombre, c.orden,
         count(e.id), count(q.id) filter (where q.total_parcial is not null),
         count(q.id) filter (where num_nonnulls(q.insumo1, q.insumo2, q.insumo3, q.insumo4, q.prueba) > 0)
    from public.docente_materia_curso d
    join public.profiles p on p.id = d.docente_id
    join public.materias m on m.id = d.materia_id
    join public.cursos c on c.id = d.curso_id and coalesce(c.activo, true)
    left join public.estudiantes e on e.curso_id = c.id and coalesce(e.activo, true)
    left join public.calificaciones q on q.estudiante_id = e.id and q.materia_id = m.id
         and q.trimestre = p_trimestre and q.periodo = public.cb_periodo_actual()
   where coalesce(d.activo, true) and (public.cb_es_admin() or d.docente_id = auth.uid())
   group by d.docente_id, p.apellidos, p.nombres, m.id, m.nombre, c.id, c.nombre, c.orden
   order by 2, c.orden, m.nombre;
$$;

-- ---------------------------------------------------------------------
-- 5. Bloquear o permitir el ingreso de un docente (solo administrador)
-- ---------------------------------------------------------------------
create or replace function public.cb_docentes_bloqueados()
returns setof uuid language sql stable security definer set search_path = public as $$
  select u.id from auth.users u join public.user_roles r on r.user_id = u.id and r.rol = 'docente'
   where public.cb_es_admin() and u.banned_until > now();
$$;

create or replace function public.cb_bloquear_docente(p_docente uuid, p_bloquear boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.cb_es_admin() then raise exception 'Solo el administrador'; end if;
  if not exists (select 1 from public.user_roles where user_id = p_docente and rol = 'docente') then
    raise exception 'Esa cuenta no es de un docente';
  end if;
  if exists (select 1 from public.user_roles where user_id = p_docente and rol = 'admin') then
    raise exception 'No se puede bloquear a un administrador';
  end if;
  update auth.users set banned_until = case when p_bloquear then now() + interval '100 years' end where id = p_docente;
  if p_bloquear then delete from auth.sessions where user_id = p_docente; end if;
end $$;

-- ---------------------------------------------------------------------
-- 6. Eliminar una cuenta creada por error. Con notas, pagos, matrículas,
--    asistencia u otros registros no se elimina: se da de baja o se bloquea.
--    Al eliminarla, la cédula queda libre para registrarla otra vez.
-- ---------------------------------------------------------------------
create or replace function public.cb_eliminar_cuenta(p_usuario uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.cb_es_admin() then raise exception 'Solo el administrador'; end if;
  if p_usuario = auth.uid() or exists (select 1 from public.user_roles
       where user_id = p_usuario and rol::text not in ('docente', 'estudiante')) then
    raise exception 'Esta cuenta no se puede eliminar desde aquí';
  end if;
  if exists (select 1 from public.estudiantes e where e.user_id = p_usuario and (
          exists (select 1 from public.calificaciones x where x.estudiante_id = e.id)
       or exists (select 1 from public.actividad_notas x where x.estudiante_id = e.id)
       or exists (select 1 from public.supletorios x where x.estudiante_id = e.id)
       or exists (select 1 from public.pagos x where x.estudiante_id = e.id)
       or exists (select 1 from public.asistencia x where x.estudiante_id = e.id)
       or exists (select 1 from public.historial_matriculas x where x.estudiante_id = e.id)
       or exists (select 1 from public.actas_compromiso x where x.estudiante_id = e.id)
       or exists (select 1 from public.reuniones x where x.estudiante_id = e.id)
       or exists (select 1 from public.comportamiento x where x.estudiante_id = e.id)
       or exists (select 1 from public.documentos_emitidos x where x.estudiante_id = e.id))) then
    raise exception 'Tiene notas, pagos u otros registros. Usa "Dar de baja" para conservar su historial';
  end if;
  if exists (select 1 from public.calificaciones where docente_id = p_usuario)
     or exists (select 1 from public.actividades where docente_id = p_usuario)
     or exists (select 1 from public.asistencia where docente_id = p_usuario)
     or exists (select 1 from public.reuniones where docente_id = p_usuario)
     or exists (select 1 from public.horarios where docente_id = p_usuario) then
    raise exception 'Este docente ya registró notas u otros datos. Bloquea su acceso y quítale las materias';
  end if;
  delete from auth.users where id = p_usuario;   -- arrastra perfil, rol, ficha y asignaciones
end $$;

-- ---------------------------------------------------------------------
-- 7. Tesorería: también los años anteriores, con el curso de ese año
-- ---------------------------------------------------------------------
create or replace function public.cb_tesoreria_periodos()
returns setof text language sql stable security definer set search_path = public as $$
  select x.per from (
    select public.cb_periodo_actual() as per
    union select h.periodo from public.historial_matriculas h) x
   where public.cb_es_tesorero() order by 1 desc;
$$;

create or replace function public.cb_tesoreria_lista2(p_curso bigint, p_periodo text, p_concepto text)
returns table (estudiante_id bigint, apellidos text, nombres text, cedula text, representante text, pagos jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.cb_es_tesorero() then
    raise exception 'Solo tesorería';
  end if;
  return query
    select e.id, coalesce(p.apellidos, ''), coalesce(p.nombres, ''), p.cedula, e.representante,
           coalesce((select jsonb_agg(jsonb_build_object('id', pg.id, 'mes', pg.mes, 'valor', pg.valor,
                             'fecha', pg.fecha, 'nota', pg.nota_numero, 'obs', pg.observacion) order by pg.mes)
                     from public.pagos pg
                     where pg.estudiante_id = e.id and pg.periodo = p_periodo and pg.concepto = p_concepto), '[]'::jsonb)
    from public.estudiantes e
    left join public.profiles p on p.id = e.user_id
    where case when p_periodo = public.cb_periodo_actual()
               then e.curso_id = p_curso and e.activo = true
               else exists (select 1 from public.historial_matriculas h
                             where h.estudiante_id = e.id and h.periodo = p_periodo and h.curso_id = p_curso) end
    order by p.apellidos, p.nombres;
end $$;

alter function public.cb_web_tocar() set search_path = public;

revoke all on function public.cb_mis_docentes(), public.cb_avance_notas(int), public.cb_docentes_bloqueados(),
  public.cb_bloquear_docente(uuid, boolean), public.cb_eliminar_cuenta(uuid), public.cb_tesoreria_periodos()
from public, anon, authenticated;
grant execute on function public.cb_mis_docentes(), public.cb_avance_notas(int), public.cb_docentes_bloqueados(),
  public.cb_bloquear_docente(uuid, boolean), public.cb_eliminar_cuenta(uuid), public.cb_tesoreria_periodos()
to authenticated;

commit;
