-- =====================================================================
-- 08 · TESORERÍA CON VALORES
--   - Cada pago guarda el concepto (pensión o piscina) y el VALOR pagado,
--     porque no todos los alumnos pagan lo mismo.
--   - Número de nota de venta correlativo (no se repite).
--   - Reporte de ingresos para la contabilidad del colegio.
-- =====================================================================

alter table public.pagos add column if not exists concepto    text not null default 'pension';
alter table public.pagos add column if not exists valor       numeric(10,2);
alter table public.pagos add column if not exists nota_numero bigint;
alter table public.pagos add column if not exists observacion text;
alter table public.pagos add column if not exists created_at  timestamptz not null default now();

do $$ begin
  alter table public.pagos add constraint pagos_concepto_ok check (concepto in ('pension','piscina'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.pagos add constraint pagos_valor_ok check (valor is null or (valor >= 0 and valor < 100000));
exception when duplicate_object then null; end $$;

-- Un pago por alumno, año, mes y concepto (antes era solo por mes)
alter table public.pagos drop constraint if exists pagos_estudiante_id_periodo_mes_key;
do $$ begin
  alter table public.pagos add constraint pagos_est_periodo_mes_concepto unique (estudiante_id, periodo, mes, concepto);
exception when duplicate_object or duplicate_table then null; end $$;

-- Número de nota de venta: se asigna solo al crear el pago
create sequence if not exists public.pagos_nota_seq;
create or replace function public.cb_pagos_numero() returns trigger
language plpgsql as $$
begin
  if new.nota_numero is null then new.nota_numero := nextval('public.pagos_nota_seq'); end if;
  return new;
end $$;
drop trigger if exists cb_pagos_numero on public.pagos;
create trigger cb_pagos_numero before insert on public.pagos
  for each row execute function public.cb_pagos_numero();
update public.pagos set nota_numero = nextval('public.pagos_nota_seq') where nota_numero is null;
grant usage, select on sequence public.pagos_nota_seq to authenticated;
create index if not exists pagos_fecha on public.pagos (fecha);

-- Lista de un curso para cobrar: pagos del concepto elegido con su valor
create or replace function public.cb_tesoreria_lista2(p_curso bigint, p_periodo text, p_concepto text)
returns table (estudiante_id bigint, apellidos text, nombres text, cedula text, representante text, pagos jsonb)
language plpgsql stable security definer
set search_path = public
as $$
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
    where e.curso_id = p_curso and e.activo = true
    order by p.apellidos, p.nombres;
end;
$$;
grant execute on function public.cb_tesoreria_lista2(bigint, text, text) to authenticated;

-- Ingresos entre dos fechas (contabilidad)
create or replace function public.cb_tesoreria_ingresos(p_desde date, p_hasta date)
returns table (id bigint, fecha date, nota_numero bigint, concepto text, mes smallint, periodo text,
               valor numeric, estudiante text, cedula text, curso text, representante text, observacion text)
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not public.cb_es_tesorero() then
    raise exception 'Solo tesorería';
  end if;
  return query
    select pg.id, pg.fecha, pg.nota_numero, pg.concepto, pg.mes, pg.periodo, coalesce(pg.valor, 0),
           trim(coalesce(p.apellidos, '') || ' ' || coalesce(p.nombres, '')), p.cedula, c.nombre, e.representante, pg.observacion
    from public.pagos pg
    join public.estudiantes e on e.id = pg.estudiante_id
    left join public.profiles p on p.id = e.user_id
    left join public.cursos c on c.id = e.curso_id
    where pg.fecha between p_desde and p_hasta
    order by pg.fecha, pg.nota_numero;
end;
$$;
grant execute on function public.cb_tesoreria_ingresos(date, date) to authenticated;
