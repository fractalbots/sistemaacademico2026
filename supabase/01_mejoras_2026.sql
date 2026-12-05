-- =====================================================================
--  SISTEMA ACADÉMICO CHARLES BABBAGE — MEJORAS DICIEMBRE 2026
--  Pegar TODO este archivo en Supabase > SQL Editor > New query > Run.
--  Se puede ejecutar más de una vez sin romper nada (es idempotente).
--  NO borra datos. Las notas actuales quedan marcadas como año 2025-2026.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 0. Función auxiliar: ¿el usuario conectado es administrador?
-- ---------------------------------------------------------------------
create or replace function public.cb_es_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles
                 where user_id = auth.uid() and rol = 'admin');
$$;
grant execute on function public.cb_es_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 1. CONFIGURACIÓN GENERAL (año lectivo actual, sello del colegio)
-- ---------------------------------------------------------------------
create table if not exists public.configuracion (
  clave       text primary key,
  valor       text,
  updated_at  timestamptz not null default now()
);
insert into public.configuracion (clave, valor) values
  ('periodo_actual', '2025-2026'),
  ('sello_url', null),
  ('nombre_colegio', 'COLEGIO PARTICULAR MIXTO "CHARLES BABBAGE"')
on conflict (clave) do nothing;

alter table public.configuracion enable row level security;
drop policy if exists cb_config_lectura  on public.configuracion;
drop policy if exists cb_config_admin    on public.configuracion;
create policy cb_config_lectura on public.configuracion
  for select to anon, authenticated using (true);
create policy cb_config_admin on public.configuracion
  for all to authenticated using (public.cb_es_admin()) with check (public.cb_es_admin());
grant select on public.configuracion to anon, authenticated;
grant insert, update, delete on public.configuracion to authenticated;

create or replace function public.cb_periodo_actual()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select valor from public.configuracion where clave = 'periodo_actual'), '2025-2026');
$$;
grant execute on function public.cb_periodo_actual() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. NOTICIAS: el login (sin sesión) debe poder leerlas y el admin editarlas
--    (antes los permisos impedían leer/editar y el login mostraba
--     noticias fijas escritas en el código)
-- ---------------------------------------------------------------------
alter table public.noticias enable row level security;
do $$
declare p record;
begin
  for p in select policyname from pg_policies
           where schemaname = 'public' and tablename = 'noticias' loop
    execute format('drop policy %I on public.noticias', p.policyname);
  end loop;
end $$;
create policy cb_noticias_lectura on public.noticias
  for select to anon, authenticated
  using ((activa = true and visibilidad = 'publica') or public.cb_es_admin());
create policy cb_noticias_admin_insert on public.noticias
  for insert to authenticated with check (public.cb_es_admin());
create policy cb_noticias_admin_update on public.noticias
  for update to authenticated using (public.cb_es_admin()) with check (public.cb_es_admin());
create policy cb_noticias_admin_delete on public.noticias
  for delete to authenticated using (public.cb_es_admin());
grant select on public.noticias to anon, authenticated;
grant insert, update, delete on public.noticias to authenticated;

-- ---------------------------------------------------------------------
-- 3. AÑO LECTIVO en calificaciones y supletorios
--    Las notas existentes quedan como 2025-2026. Las nuevas toman el
--    periodo actual automáticamente.
-- ---------------------------------------------------------------------
alter table public.calificaciones add column if not exists periodo text;
update public.calificaciones set periodo = '2025-2026' where periodo is null;
alter table public.calificaciones alter column periodo set not null;

alter table public.supletorios add column if not exists periodo text;
update public.supletorios set periodo = '2025-2026' where periodo is null;
alter table public.supletorios alter column periodo set not null;

create or replace function public.cb_set_periodo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.periodo is null or new.periodo = '' then
    new.periodo := public.cb_periodo_actual();
  end if;
  return new;
end $$;

drop trigger if exists cb_calif_periodo on public.calificaciones;
create trigger cb_calif_periodo before insert on public.calificaciones
  for each row execute function public.cb_set_periodo();
drop trigger if exists cb_supl_periodo on public.supletorios;
create trigger cb_supl_periodo before insert on public.supletorios
  for each row execute function public.cb_set_periodo();

-- Quitar las restricciones "únicas" viejas (sin año) y crear las nuevas (con año)
do $$
declare r record; cols text[];
begin
  -- restricciones UNIQUE
  for r in
    select c.conname, c.conrelid::regclass::text as tbl,
           array(select a.attname::text from unnest(c.conkey) k
                 join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k
                 order by a.attname) as cols
    from pg_constraint c
    where c.contype = 'u'
      and c.conrelid in ('public.calificaciones'::regclass, 'public.supletorios'::regclass)
  loop
    if (r.tbl in ('calificaciones','public.calificaciones') and r.cols = array['estudiante_id','materia_id','trimestre'])
       or (r.tbl in ('supletorios','public.supletorios') and r.cols = array['estudiante_id','materia_id']) then
      execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    end if;
  end loop;
  -- índices UNIQUE sueltos
  for r in
    select i.indexrelid::regclass::text as idx, i.indrelid::regclass::text as tbl,
           array(select a.attname::text from unnest(i.indkey) k
                 join pg_attribute a on a.attrelid = i.indrelid and a.attnum = k
                 order by a.attname) as cols
    from pg_index i
    where i.indisunique and not i.indisprimary
      and i.indrelid in ('public.calificaciones'::regclass, 'public.supletorios'::regclass)
      and not exists (select 1 from pg_constraint c where c.conindid = i.indexrelid)
  loop
    if (r.tbl in ('calificaciones','public.calificaciones') and r.cols = array['estudiante_id','materia_id','trimestre'])
       or (r.tbl in ('supletorios','public.supletorios') and r.cols = array['estudiante_id','materia_id']) then
      execute format('drop index %s', r.idx);
    end if;
  end loop;
end $$;

create unique index if not exists cb_calif_unq
  on public.calificaciones (estudiante_id, materia_id, trimestre, periodo);
create unique index if not exists cb_supl_unq
  on public.supletorios (estudiante_id, materia_id, periodo);
create index if not exists cb_calif_curso_periodo on public.calificaciones (curso_id, periodo);

-- ---------------------------------------------------------------------
-- 4. NOTA INCOMPLETA = SIN TOTAL
--    Si falta un insumo o la prueba, total_parcial queda vacío (antes se
--    contaba como 0 y salía una nota falsa).
-- ---------------------------------------------------------------------
do $$
declare generada text;
begin
  select attgenerated into generada from pg_attribute
   where attrelid = 'public.calificaciones'::regclass and attname = 'total_parcial';
  if coalesce(generada, '') = '' then
    create or replace function public.cb_total_parcial()
    returns trigger language plpgsql as $f$
    begin
      if new.insumo1 is null or new.insumo2 is null or new.insumo3 is null
         or new.insumo4 is null or new.prueba is null then
        new.total_parcial := null;
      else
        new.total_parcial := round(((new.insumo1 + new.insumo2 + new.insumo3 + new.insumo4) / 4.0) * 0.8
                                   + new.prueba * 0.2, 2);
      end if;
      return new;
    end $f$;
    -- "zz" para que corra DESPUÉS de cualquier trigger existente
    drop trigger if exists zz_cb_total_parcial on public.calificaciones;
    create trigger zz_cb_total_parcial before insert or update on public.calificaciones
      for each row execute function public.cb_total_parcial();
    -- corregir registros viejos que tenían total con insumos vacíos
    update public.calificaciones set total_parcial = null
     where total_parcial is not null
       and (insumo1 is null or insumo2 is null or insumo3 is null or insumo4 is null or prueba is null);
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 5. DAR DE BAJA ESTUDIANTES
-- ---------------------------------------------------------------------
alter table public.estudiantes add column if not exists estado text;
alter table public.estudiantes add column if not exists fecha_baja date;
alter table public.estudiantes add column if not exists motivo_baja text;
update public.estudiantes
   set estado = case when activo is false then 'retirado' else 'activo' end
 where estado is null;
alter table public.estudiantes alter column estado set default 'activo';
alter table public.estudiantes drop constraint if exists cb_estado_chk;
alter table public.estudiantes add constraint cb_estado_chk
  check (estado in ('activo','retirado','graduado'));

-- ---------------------------------------------------------------------
-- 6. HISTORIAL DE MATRÍCULAS (qué curso tuvo cada estudiante cada año)
-- ---------------------------------------------------------------------
do $$
declare t_est text; t_cur text;
begin
  select format_type(atttypid, atttypmod) into t_est from pg_attribute
   where attrelid = 'public.estudiantes'::regclass and attname = 'id';
  select format_type(atttypid, atttypmod) into t_cur from pg_attribute
   where attrelid = 'public.cursos'::regclass and attname = 'id';
  execute format($sql$
    create table if not exists public.historial_matriculas (
      id            bigserial primary key,
      estudiante_id %s not null references public.estudiantes(id) on delete cascade,
      periodo       text not null,
      curso_id      %s references public.cursos(id),
      resultado     text not null,   -- promovido | repite | graduado | retirado
      creado_por    uuid default auth.uid(),
      created_at    timestamptz not null default now(),
      unique (estudiante_id, periodo)
    )$sql$, t_est, t_cur);
end $$;
alter table public.historial_matriculas enable row level security;
drop policy if exists cb_hist_admin on public.historial_matriculas;
drop policy if exists cb_hist_propio on public.historial_matriculas;
create policy cb_hist_admin on public.historial_matriculas
  for all to authenticated using (public.cb_es_admin()) with check (public.cb_es_admin());
create policy cb_hist_propio on public.historial_matriculas
  for select to authenticated
  using (estudiante_id in (select id from public.estudiantes where user_id = auth.uid()));
grant select, insert, update, delete on public.historial_matriculas to authenticated;
grant usage on sequence public.historial_matriculas_id_seq to authenticated;

-- ---------------------------------------------------------------------
-- 7. CAMBIO DE AÑO LECTIVO (solo administrador)
--    p_repiten: ids de estudiantes que se quedan en el mismo curso
--    p_retirar: ids de estudiantes que se dan de baja al cerrar el año
--    El resto sube al curso siguiente (según cursos.orden).
--    Los de último curso quedan como "graduado".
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
       where orden > e.orden order by orden limit 1;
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

-- ---------------------------------------------------------------------
-- 8. FOTOS DE PERFIL Y SELLO DEL COLEGIO (Supabase Storage)
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists foto_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('institucion', 'institucion', true, 2097152, array['image/png','image/jpeg','image/webp']),
       ('fotos',       'fotos',       true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = true,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists cb_inst_select on storage.objects;
drop policy if exists cb_inst_insert on storage.objects;
drop policy if exists cb_inst_update on storage.objects;
drop policy if exists cb_inst_delete on storage.objects;
drop policy if exists cb_fotos_select on storage.objects;
drop policy if exists cb_fotos_insert on storage.objects;
drop policy if exists cb_fotos_update on storage.objects;
drop policy if exists cb_fotos_delete on storage.objects;

create policy cb_inst_select on storage.objects for select to authenticated
  using (bucket_id = 'institucion');
create policy cb_inst_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'institucion' and public.cb_es_admin());
create policy cb_inst_update on storage.objects for update to authenticated
  using (bucket_id = 'institucion' and public.cb_es_admin());
create policy cb_inst_delete on storage.objects for delete to authenticated
  using (bucket_id = 'institucion' and public.cb_es_admin());

-- cada usuario solo puede escribir en su carpeta: fotos/<su id>/...
create policy cb_fotos_select on storage.objects for select to authenticated
  using (bucket_id = 'fotos');
create policy cb_fotos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and ((storage.foldername(name))[1] = auth.uid()::text or public.cb_es_admin()));
create policy cb_fotos_update on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and ((storage.foldername(name))[1] = auth.uid()::text or public.cb_es_admin()));
create policy cb_fotos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and ((storage.foldername(name))[1] = auth.uid()::text or public.cb_es_admin()));

-- el estudiante guarda la URL de su foto sin necesitar permisos sobre profiles
create or replace function public.cb_set_mi_foto(p_url text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  if p_url is not null and position('/storage/v1/object/public/fotos/' || auth.uid()::text || '/' in p_url) = 0 then
    raise exception 'URL de foto no válida';
  end if;
  update public.profiles set foto_url = p_url where id = auth.uid();
end $$;
revoke all on function public.cb_set_mi_foto(text) from public, anon;
grant execute on function public.cb_set_mi_foto(text) to authenticated;

-- ---------------------------------------------------------------------
-- 9. SEGURIDAD: cada estudiante ve SOLO sus notas
--    (antes la regla "todos leen calificaciones" dejaba ver las de todos)
-- ---------------------------------------------------------------------
drop policy if exists "todos leen calificaciones" on public.calificaciones;
drop policy if exists "lectura supletorios" on public.supletorios;
drop policy if exists cb_supl_lectura on public.supletorios;
create policy cb_supl_lectura on public.supletorios for select to authenticated
  using (public.cb_es_admin()
         or exists (select 1 from public.user_roles where user_id = auth.uid() and rol = 'docente')
         or estudiante_id in (select id from public.estudiantes where user_id = auth.uid()));

-- Totales intermedios: si se borra una nota, el total también se borra
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema='public'
             and table_name='calificaciones' and column_name='total_notas') then
    create or replace function public.calcular_notas()
    returns trigger language plpgsql set search_path = public as $f$
    begin
      if new.insumo1 is not null and new.insumo2 is not null
         and new.insumo3 is not null and new.insumo4 is not null then
        new.total_notas := round(((new.insumo1 + new.insumo2 + new.insumo3 + new.insumo4) / 4.0) * 0.8, 2);
      else
        new.total_notas := null;
      end if;
      new.total_prueba := case when new.prueba is not null then round(new.prueba * 0.2, 2) end;
      new.updated_at := now();
      return new;
    end $f$;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 10. CUENTAS: correo de contacto y cambio de contraseña obligatorio
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists correo text;
alter table public.profiles add column if not exists clave_cambiada boolean not null default false;
-- los administradores no quedan obligados; todos los demás cambian su clave al entrar
update public.profiles set clave_cambiada = true
 where id in (select user_id from public.user_roles where rol = 'admin') and clave_cambiada = false;

create or replace function public.cb_clave_cambiada()
returns void language sql security definer set search_path = public as $$
  update public.profiles set clave_cambiada = true where id = auth.uid();
$$;
revoke all on function public.cb_clave_cambiada() from public, anon;
grant execute on function public.cb_clave_cambiada() to authenticated;

-- Datos que el propio usuario puede actualizar (teléfono y, si es estudiante, su representante)
create or replace function public.cb_guardar_mis_datos(
  p_telefono text default null, p_representante text default null, p_telefono_rep text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  update public.profiles set telefono = nullif(trim(p_telefono), '') where id = auth.uid();
  update public.estudiantes
     set representante = nullif(trim(p_representante), ''), telefono_rep = nullif(trim(p_telefono_rep), '')
   where user_id = auth.uid();
end $$;
revoke all on function public.cb_guardar_mis_datos(text, text, text) from public, anon;
grant execute on function public.cb_guardar_mis_datos(text, text, text) to authenticated;

commit;

-- Verificación rápida (debe mostrar el periodo y las noticias activas):
select (select valor from public.configuracion where clave='periodo_actual') as periodo_actual,
       (select count(*) from public.noticias where activa) as noticias_activas,
       (select count(*) from public.calificaciones where periodo='2025-2026') as notas_2025_2026;
