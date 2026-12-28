create table if not exists reports (
  id text primary key,
  region text not null,
  created_at timestamptz not null default now(),
  synthesis_mode text not null,
  payload jsonb not null
);

create index if not exists reports_region_created_idx
  on reports (region, created_at desc);
