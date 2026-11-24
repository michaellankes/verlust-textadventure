-- Nur für Projekte, in denen schema.sql schon VOR dem Fragebogen ausgeführt wurde
-- (damals waren `item` und `value` in answers noch integer und not null).
-- Wer schema.sql neu ausführt, braucht diese Datei nicht.
--
-- Bringt answers auf den Stand von schema.sql: `item` wird Text (bestehende
-- Nummern 1, 2, ... bleiben als '1', '2', ...), Zahlen bleiben in `value`, Texte
-- kommen in die neue Spalte `value_text`. Jede Zeile hat genau eine der beiden.
-- Rechte (RLS, nur Einfügen) ändern sich nicht. Mehrfaches Ausführen schadet nicht.

alter table answers alter column item type text using item::text;
alter table answers alter column value drop not null;
alter table answers add column if not exists value_text text;

alter table answers drop constraint if exists answers_one_value;
alter table answers add constraint answers_one_value
  check ((value is null) <> (value_text is null));

alter table answers drop constraint if exists answers_value_text_length;
alter table answers add constraint answers_value_text_length
  check (value_text is null or char_length(value_text) <= 1000);
