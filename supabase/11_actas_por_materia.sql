-- =====================================================================
--  SISTEMA ACADÉMICO CHARLES BABBAGE — ACTA DE COMPROMISO POR MATERIA
--  El acta se imprime y el representante la firma con esfero. La tabla
--  ya no guarda firmas: solo registra qué actas firmadas recibió el colegio.
--  Se puede ejecutar más de una vez. NO borra datos.
-- =====================================================================
begin;

alter table public.actas_compromiso
  add column if not exists materia_id bigint references public.materias(id);
alter table public.actas_compromiso alter column representante drop not null;
alter table public.actas_compromiso alter column cedula_rep    drop not null;

-- antes: una por trimestre; ahora: una por materia y trimestre
alter table public.actas_compromiso
  drop constraint if exists actas_compromiso_estudiante_id_periodo_trimestre_key;
create unique index if not exists actas_por_materia
  on public.actas_compromiso (estudiante_id, periodo, trimestre, materia_id);
create index if not exists actas_materia on public.actas_compromiso (materia_id);

-- ya no se envía desde el portal: solo el admin registra el acta recibida
drop policy if exists cb_actas_propio_crear on public.actas_compromiso;

commit;
