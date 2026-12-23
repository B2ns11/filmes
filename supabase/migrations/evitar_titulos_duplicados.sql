-- Remove duplicidades existentes com backup e impede novas inserções repetidas.
-- Execute uma vez no projeto Supabase usado pelo app, depois das migrações anteriores.
-- O registro preservado é o mais completo; títulos assistidos têm preferência.
-- As cópias removidas ficam em public.filmes_duplicados_backup.

begin;

create or replace function public.normalizar_titulo_filme(valor text)
returns text
language sql
immutable
strict
parallel safe
as $$
  select regexp_replace(
    translate(
      lower(btrim(valor)),
      'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
      'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'
    ),
    '[^a-z0-9]+',
    '',
    'g'
  );
$$;

create table if not exists public.filmes_duplicados_backup
  (like public.filmes including defaults);

alter table public.filmes_duplicados_backup
  add column if not exists removido_em timestamptz not null default now();

alter table public.filmes_duplicados_backup enable row level security;

create temporary table filmes_dedup_map on commit drop as
with ranqueados as (
  select
    f.id,
    row_number() over (
      partition by
        coalesce(f.projeto_id, '00000000-0000-0000-0000-000000000000'::uuid),
        public.normalizar_titulo_filme(f.titulo)
      order by
        (f.status = 'assistido') desc,
        (
          (f.nota_brunno is not null)::integer +
          (f.nota_paloma is not null)::integer +
          (f.banner_url is not null)::integer +
          (f.sinopse is not null)::integer +
          (f.ano is not null)::integer
        ) desc,
        f.atualizado_em desc,
        f.criado_em asc,
        f.id asc
    ) as posicao,
    first_value(f.id) over (
      partition by
        coalesce(f.projeto_id, '00000000-0000-0000-0000-000000000000'::uuid),
        public.normalizar_titulo_filme(f.titulo)
      order by
        (f.status = 'assistido') desc,
        (
          (f.nota_brunno is not null)::integer +
          (f.nota_paloma is not null)::integer +
          (f.banner_url is not null)::integer +
          (f.sinopse is not null)::integer +
          (f.ano is not null)::integer
        ) desc,
        f.atualizado_em desc,
        f.criado_em asc,
        f.id asc
    ) as manter_id
  from public.filmes as f
)
select id as remover_id, manter_id
from ranqueados
where posicao > 1;

insert into public.filmes_duplicados_backup
select f.*, now()
from public.filmes as f
join filmes_dedup_map as m on m.remover_id = f.id;

delete from public.filmes as f
using filmes_dedup_map as m
where f.id = m.remover_id;

create unique index filmes_titulo_unico_por_projeto
  on public.filmes (
    coalesce(projeto_id, '00000000-0000-0000-0000-000000000000'::uuid),
    public.normalizar_titulo_filme(titulo)
  );

commit;
