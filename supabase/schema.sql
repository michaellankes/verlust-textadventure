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

-- Eine Zeile pro Antwort.
-- item: Nummer des Items (Surveys im Spiel, als Text '1', '2', ...) oder id der Frage
--       (Fragebogen nach dem Spiel, survey = 'post').
-- value: Antwort als Zahl (Surveys, "scale", "number").
-- value_text: Antwort als Text ("choice": Text der Option, "text": Freitext).
-- Jede Zeile hat genau eins von beiden.
create table if not exists answers (
  id bigint generated always as identity primary key,
  participant_id text not null,
  version text not null,
  t timestamptz not null,
  survey text not null,
  item text not null,
  value integer,
  value_text text,
  constraint answers_one_value check ((value is null) <> (value_text is null)),
  constraint answers_value_text_length check (value_text is null or char_length(value_text) <= 1000)
);

-- Der Anon-Key darf nur einfügen. Keine Leserechte für den Client:
-- RLS ist an, und es gibt ausschliesslich Insert-Policies.
alter table events enable row level security;
alter table answers enable row level security;

create policy "anon darf events einfuegen"
  on events for insert to anon with check (true);

create policy "anon darf answers einfuegen"
  on answers for insert to anon with check (true);

-- Tabellenrechte auf das Nötige beschränken: Supabase gibt anon und authenticated
-- standardmässig alle Rechte (auch SELECT, UPDATE, DELETE, TRUNCATE). RLS fängt Lesen,
-- Ändern und Löschen ohnehin ab, TRUNCATE aber nicht. Deshalb: nur INSERT für anon.
revoke all on table events, answers from anon, authenticated;
grant insert on table events, answers to anon;

-- Plausibilitätsregeln (seit 22.12.2026): nur Versionen A, B, C, begrenzte Längen,
-- detail höchstens 16 000 Byte (eine Zeile ist sonst gut 2 000 Byte gross).
alter table events
  add constraint events_version check (version in ('A','B','C')),
  add constraint events_participant_id_length check (char_length(participant_id) between 1 and 64),
  add constraint events_event_length check (char_length(event) between 1 and 40),
  add constraint events_scene_id_length check (scene_id is null or char_length(scene_id) <= 100),
  add constraint events_detail_size check (detail is null or octet_length(detail::text) <= 16000);

alter table answers
  add constraint answers_version check (version in ('A','B','C')),
  add constraint answers_participant_id_length check (char_length(participant_id) between 1 and 64),
  add constraint answers_survey_length check (char_length(survey) between 1 and 64),
  add constraint answers_item_length check (char_length(item) between 1 and 64);

-- Persönliche Codes ({completionCode} in meta.debriefText): eine einzige Spalte, ohne
-- Teilnehmer-ID und ohne Uhrzeit, damit sich ein Code keinen Antworten zuordnen lässt.
create table completion_codes (
  code text primary key,
  constraint completion_codes_format check (code ~ '^[A-Z]{1,20}-[A-HJ-NP-Z2-9]{8}$')
);
alter table completion_codes enable row level security;
create policy "anon darf completion_codes einfuegen"
  on completion_codes for insert to anon with check (true);
revoke all on table completion_codes from anon, authenticated;
grant insert on table completion_codes to anon;
