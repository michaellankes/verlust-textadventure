# verlust-textadventure

Hülle für ein Text Adventure mit Standbildern als Online-Experiment.
Was gebaut wird und das verbindliche Format von `story.json` steht in [CLAUDE.md](CLAUDE.md).

## Entwickeln

```bash
npm install
npm run dev
```

- Player: `http://localhost:5173/` — Version erzwingen mit `?v=A`, `?v=B` oder `?v=C`
- Editor: `http://localhost:5173/?editor`
- Bilder im Pixel-Look erzeugen: im Editor der Reiter „Bilder umrechnen“ (Bild hineinziehen,
  einstellen, PNG herunterladen, nach `public/img/` legen)
- In `public/img/` liegen nur Bilder, die in `story.json` vorkommen. Nicht mehr gebrauchte liegen in
  `bilder_unbenutzt/` (nicht im Spiel, nicht im Editor); zum Wiederverwenden zurück nach `public/img/` legen.

## Bauen (statische Dateien für itch.io oder einen Webserver)

```bash
npm run build
```

Das Ergebnis liegt in `dist/`. Die Geschichte (`public/story.json`) und die Bilder
(`public/img/`) können auch nach dem Export aus dem Editor ausgetauscht werden;
nach neuen Bildern einmal neu bauen, damit die Bildliste des Editors (`img/images.json`)
aktuell ist (im Dev-Server ist sie immer aktuell).

## Logging (Supabase)

1. `supabase/schema.sql` einmal im SQL-Editor des Supabase-Projekts ausführen
   (legt die Tabellen `events` und `answers` an, Anon-Key darf nur einfügen).
   Nur wenn ein älteres `schema.sql` (vor dem Fragebogen) schon lief: zusätzlich
   `supabase/post_questionnaire.sql` ausführen (`item` wird Text, neue Spalte `value_text`).
2. `.env.example` als `.env` kopieren und URL + Anon-Key eintragen.

Ohne `.env` läuft das Spiel normal und loggt nur in die Browser-Konsole.
Wenn Supabase nicht erreichbar ist, puffert die Hülle lokal und schickt nach.
