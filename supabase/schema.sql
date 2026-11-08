-- Tabellen und Row Level Security für das Logging.
-- Im Supabase-Projekt unter "SQL Editor" einmal ausführen.

create table if not exists events (
  id bigint generated always as identity primary key,
  participant_id text not null,
  version text not null,
  t timestamptz not null,
  event text not null,
  scene_id text,
  detail jsonb
);

create table if not exists answers (
  id bigint generated always as identity primary key,
  participant_id text not null,
  version text not null,
  t timestamptz not null,
  survey text not null,
  item integer not null,
  value integer not null
);

-- Der Anon-Key darf nur einfügen. Keine Leserechte für den Client:
-- RLS ist an, und es gibt ausschliesslich Insert-Policies.
alter table events enable row level security;
alter table answers enable row level security;

create policy "anon darf events einfuegen"
  on events for insert to anon with check (true);

create policy "anon darf answers einfuegen"
  on answers for insert to anon with check (true);
