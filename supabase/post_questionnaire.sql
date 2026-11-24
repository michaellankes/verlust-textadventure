-- VORSCHLAG (noch nicht ausgeführt): Tabelle answers für den Fragebogen nach dem Spiel.
--
-- Problem mit schema.sql: `item` und `value` sind integer. Der Fragebogen speichert
-- als `item` die id der Frage (Text, z. B. "app_moved") und bei "choice" und "text"
-- auch die Antwort als Text.
--
-- Lösung: `item` wird Text (bestehende Nummern 1, 2, ... bleiben als '1', '2', ...),
-- Zahlen bleiben in `value`, Texte kommen in die neue Spalte `value_text`.
-- Jede Zeile hat genau eine der beiden. Rechte (RLS, nur Einfügen) ändern sich nicht.
--
-- Nach schema.sql einmal im SQL-Editor des Supabase-Projekts ausführen.

alter table answers alter column item type text using item::text;
alter table answers alter column value drop not null;
alter table answers add column if not exists value_text text;

alter table answers add constraint answers_one_value
  check ((value is null) <> (value_text is null));

alter table answers add constraint answers_value_text_length
  check (value_text is null or char_length(value_text) <= 1000);
