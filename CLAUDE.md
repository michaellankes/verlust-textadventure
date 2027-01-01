# CLAUDE.md: Hülle für ein Text Adventure mit Bildern (Studienwerkzeug)

## Worum es geht

Wir bauen ein Werkzeug, mit dem Forschende ein kurzes Text Adventure mit Standbildern schreiben und als
Online-Experiment laufen lassen können. Die Geschichte ist NICHT Teil dieses Auftrags. Sie wird später von den
Forschenden in einem Editor eingetragen oder als Datei importiert. Du baust die Hülle, und die muss mit jeder
Geschichte funktionieren, die sich im Format unten ausdrücken lässt.

Drei Teile, in dieser Reihenfolge:

1. **Player**: das, was die Teilnehmenden im Browser spielen.
2. **Editor**: eine Maske, in der die Forschenden Szenen, Texte, Bilder und Entscheidungen eintragen, ohne Code.
3. **Logging**: jeder Klick wird mit Zeitstempel in Supabase gespeichert.

Player und Editor lesen und schreiben dieselbe Datei: `story.json`. Das Format steht unten und ist verbindlich.
Die Forschenden werden Inhalte auch ausserhalb des Editors erzeugen und per Import einspielen; der Import muss
deshalb genauso gut funktionieren wie die Maske.

## Was NICHT gebaut wird

- Keine Geschichte, keine Beispieltexte mit Inhalt. Die Platzhalterszenen unten reichen zum Testen.
- Kein Login, keine Accounts, keine Namen oder E-Mail-Adressen.
- Keine Grafik-Engine, keine Animationen. Standbilder, Text, Knöpfe.
- Keine Spielmechanik, die nicht in `story.json` beschrieben ist. Die Geschichte entscheidet, was passiert; der Player führt nur aus.
- Kein KI-Text. Jeder Text kommt aus `story.json`.

## Technik

- Single-Page-Webanwendung: Vite + React + TypeScript.
- Läuft als statische Dateien (itch.io oder ein einfacher Webserver). Keine Serverlogik für das Spiel selbst.
- Logging an Supabase (Tabellen `events` und `answers`, siehe unten). Wenn Supabase nicht erreichbar ist, werden
  Einträge lokal gepuffert und später nachgeschickt; das Spiel läuft trotzdem weiter.
- Sprache der Spieltexte: kommt aus `story.json`, die Hülle hat keine eigenen Texte ausser Beschriftungen, die
  ebenfalls in `story.json` unter `meta.ui` überschreibbar sind.
- Muss auf einem Laptop im Labor und im Browser zu Hause laufen, Chrome und Firefox, Desktop reicht, Handy ist nice-to-have.
- Supabase-URL und Anon-Key kommen aus einer `.env`-Datei, nie in den Code.

## Aussehen des Players: Standbild plus Text

Das Spiel ist ein Text Adventure mit Bildern, wie es viele klassische Vertreter gemacht haben: oben ein
Standbild, das die Szene zeigt, darunter der Text und die Entscheidungen. Eine Szene passt auf einen Bildschirm,
kein Scrollen über mehrere Bildschirme.

- Oben: ein Bild im Format 16:9, volle Breite des Spielbereichs. Wenn eine Szene kein Bild hat, bleibt das
  letzte Bild stehen. Wenn es noch keines gab, eine ruhige einfarbige Fläche, kein Platzhalter-Symbol.
- Darunter: der Text in gut lesbarer Schrift, dann die Entscheidungen als Knöpfe. Textbausteine mit
  `choose` und `input` stehen im Fliesstext (anklickbare Wörter beziehungsweise ein Eingabefeld im Satz).
- Bildwechsel innerhalb einer Szene sind möglich: ein Textbaustein kann `"image": "img/..."` tragen; dann
  wechselt das Bild, sobald dieser Baustein sichtbar wird (weiches Überblenden, etwa eine halbe Sekunde).
- Der Checkpoint-Knopf (nur in den Versionen B und C) liegt oben rechts über dem Bild, halbtransparent, immer lesbar.
- Bilder liegen in `img/`. Der Editor zeigt die Dateien aus diesem Ordner als Auswahl mit Vorschau; neue
  Bilder werden in den Ordner gelegt, der Editor muss sie nicht hochladen.
- Stil der Bilder ist Sache der Forschenden. Geplant ist Pixelart in sehr niedriger Auflösung (Hintergründe
  160 x 90, also 16:9 bei derselben Pixelgrösse wie ein 160 x 120-Bild; Figuren etwa 20 Pixel hoch, Tiere 10 bis 12;
  kleine Palette). Der Player skaliert Bilder ganzzahlig und ohne Glättung hoch (`image-rendering:
  pixelated`), damit die Pixel scharf bleiben. Das Bild selbst bleibt unverändert; Pixelgitter und
  Pixelschatten des Game-Boy-Displays (siehe unten) liegen darüber bzw. darunter.
- Röhrenfernseher-Look (Ende der 80er): Der Player läuft in einem alten Fernseher. Dunkles Gehäuse als Rand,
  Bildröhre mit gerundeten Ecken, zum Rand hin dunkler (Wölbung), schwacher Lichtreflex oben links und ein
  leichtes Nachleuchten der Schrift. Keine Scanlines (seit 20.12.2026).
- Game-Boy-Display auf dem Bild (seit 20.12.2026, nur die Darstellung, nicht die Farben): Pixelgitter mit hellen
  Fugen, jede Zelle genau ein Bildpixel, Fugen einen Geräte-Pixel breit (`.scene-image::after`); dazu ein
  Schatten der Pixel wie auf der Rückwand eines LCD: unter jedem Bild liegt eine blasse, graue, um gut einen
  halben Bildpixel nach rechts unten versetzte Kopie, mit der das Bild multipliziert wird (`.lcd-shadow`,
  `.lcd-pixels` in `SceneImage`). Die Grössen kommen vom Player (`--lcd-pixel`, `--lcd-gap`, `--lcd-grid`);
  unter 3 Geräte-Pixeln je Bildpixel bleibt das Gitter aus. Der Text unter dem Bild hat kein Gitter.
- Nur CSS, keine Animation, kein Flimmern, keine echte Verzerrung (die würde Pixel und Schrift
  verschmieren). Gilt für alle Seiten des Players, nicht für den Editor. Der Inhalt steht mittig in der
  Röhre; der Spielbereich ist immer so hoch wie Bild plus längste Szene, damit das Bild nicht springt.
- So wird die Vergrösserung gewählt: der grösste ganzzahlige Faktor (in Geräte-Pixeln, damit es auch bei
  125 % oder 150 % Windows-Skalierung scharf bleibt), bei dem das Bild höchstens 960 px breit ist, höchstens
  62 % der Bildschirmhöhe einnimmt und Bild plus die längste Szene der Geschichte (Text und Knöpfe;
  bedingte Bausteine zählen so zusammen, wie sie zusammen sichtbar sein können, `visibleBlockSets`) ohne
  Scrollen auf den Bildschirm passen. Bildschirm heisst hier die Fläche in der Röhre: Fenster minus Gehäuse und
  Innenabstand (je Seite 36 px, in Fenstern unter 700 px Höhe 20 px, unter 600 px Breite 10 px; `CRT_INSET`,
  `CRT_INSET_LOW` und `CRT_INSET_NARROW` in `pixelFrame.ts` und `--crt-bezel` + `--crt-pad` in `styles.css` müssen übereinstimmen).
  Der Faktor hängt nur von Fenster, Bildgrösse und Geschichte ab und springt nicht von Szene zu Szene. Die
  Rechnung geht vom Browser-Zoom beim Laden der Seite aus: Zoomt man danach (Strg +/-), wird das Bild wie
  die Schrift grösser bzw. kleiner (gleiche CSS-Breite, auf ganze Geräte-Pixel gerundet, nie breiter als das
  Fenster; passt es mit dem Text nicht mehr, wird gescrollt; seit 22.12.2026, `zoomedFrame`). Die
  Textspalte ist höchstens 40em breit. Bilder der möglichen nächsten Szenen werden im Hintergrund vorgeladen.
- Niedrige Bildschirme (Laptops, Windows-Skalierung 125 % und 150 %; seit 22.12.2026): Die Textspalte ist
  mindestens 800 px breit (`TEXT_WIDTH`), auch wenn das Bild schmaler ist; das Bild steht dann mittig darüber.
  Bliebe das Bild trotzdem niedriger als 35 % der Röhre, wird die Schrift der Szenen kleiner (25, 22, 20 px;
  `FONT_SIZES`), für alle Szenen gleich. Passt eine Seite dennoch nicht (Einwilligung, Fragebogen,
  Browser-Zoom), zeigt ein Pfeil am unteren Rand der Röhre, dass es weitergeht; ein Klick darauf blättert
  weiter. Jede neue Szene oder Seite beginnt oben.
- Schriften liegen im Projekt (npm-Pakete `@fontsource/...`, kein Aufruf an Google Fonts): Im Fernseher alles
  in VT323 (Terminalschrift der 80er), Fliesstext 25 px (auf niedrigen
  Bildschirmen 22 oder 20 px, siehe oben), unter 600 px Breite 22 oder 20 px. Der Editor nutzt weiter
  Systemschrift; Literata und Pixelify Sans sind noch eingebunden, im Player aber nicht mehr in Gebrauch.
  Ligaturen sind überall abgeschaltet (`font-variant-ligatures: none`, auch in Eingabefeldern): "ff", "fi",
  "fl" bleiben einzelne Zeichen.
- Tastatur: die Tasten 1 bis 9 wählen die Entscheidungen einer Szene, wie ein Klick (nicht, solange ein
  Eingabefeld den Fokus hat). Die Nummern stehen klein vor den Knöpfen und fehlen auf Touch-Geräten. Der
  Checkpoint-Knopf und die Prompt-Seite (seit 22.12.2026) haben bewusst keine Tasten.
- Unsichtbare Mindestzeit (seit 23.12.2026, in A, B und C): Eine Auswahl (Knopf, Taste oder Auswahlwort im
  Text) wird erst 400 ms nach dem Erscheinen einer Szene angenommen (`CHOICE_LOCK_MS` in `Player.tsx`). In
  `s11_without_5` und `s11_without_6` sind es 2 Sekunden, und dort gilt das auch für den Checkpoint-Knopf
  (`SCENE_LOCK_MS`, feste Szenen-IDs im Code: beim Umbenennen dieser Szenen mitändern). Am Bildschirm ist
  davon nichts zu sehen: nichts wird grau, die Ziffern bleiben; zu frühe Klicks und Tasten verfallen.
- Einwilligung, Fragebogen und letzte Seite tragen oben `meta.title` in der Pixelschrift; der Fragebogen
  zeigt zusätzlich einen schmalen Fortschrittsbalken neben dem Text aus `meta.ui.progress`.
- Schmale Bildschirme (unter 600 px): Bild ohne Seitenrand (weiter ganzzahlig, deshalb nicht immer ganz
  randlos), Text über die ganze Breite, Knöpfe mindestens 48 px hoch.
- Jedes Bild ist eine fertige Szene: Person und Hund sind schon im Bild. Der Player legt nichts darüber
  (die frühere `overlay`-Funktion ist seit 19.12.2026 entfernt). Das Bild wird ganz gezeigt, ohne
  Beschneiden und ohne Verzerren (`object-fit: contain`).

## Die drei Versionen (A, B, C)

Jede Person spielt genau eine Version, nur einmal. Die Version wird beim Start per Zufall gezogen (Gewichte
aus `meta.versionWeights`, Standard A 30 %, B 30 %, C 40 %) und in der Teilnehmer-ID gespeichert. Die
Geschichte ist in allen Versionen identisch. Die Version steuert nur die Hülle:

| Version | Erste Seite | Checkpoint-Knopf | Nach der Szene mit `promptAfter: true` |
| --- | --- | --- | --- |
| A | Nur Einwilligung | Nicht vorhanden, auch nicht grau | Nichts Besonderes, es geht normal weiter |
| B | Einwilligung; nach dem Titelbild eine eigene Seite mit `meta.checkpointIntro` (siehe unten) | Vorhanden, sobald der Checkpoint gesetzt ist, ausser in Szenen mit `hideReturn` (siehe unten) | Nichts Besonderes, es geht normal weiter. In der Szene selbst weist `meta.returnAvailableMessage` auf den Knopf hin (siehe unten). |
| C | Wie B | Wie B, fehlt aber auch in der Szene mit `promptAfter: true` (direkt danach kommt die Frage) | Vor dem Weitergehen erscheint eine eigene Seite mit dem Text aus `meta.prompt` und zwei Knöpfen: `meta.promptBack` (zurück zum Checkpoint) und `meta.promptContinue` (weiter). |

### Prompt-Seite (nur C, seit 22.12.2026 so)

- Beide Antworten sind bei jedem Erscheinen erst nach 2 Sekunden anklickbar (vorher grau;
  `PROMPT_LOCK_MS` in `PromptPage.tsx`).
- Sie reagieren nur auf Maus oder Finger: keine Zahlentasten, keine Nummern, auch nicht Eingabe- oder Leertaste.
- Die Reihenfolge der zwei Antworten wird einmal pro Person gezogen (localStorage `prompt_order`) und bleibt
  bei einer zweiten Frage gleich. `prompt_shown` enthält sie im `detail` als `order`, zum Beispiel
  `["continue", "back"]` (oben zuerst). Die Vorschau zieht jedes Mal neu.

### Checkpoint-Knopf (nur B und C)

- In Version C fehlt er zusätzlich in der Szene mit `promptAfter: true` (seit 22.12.2026), damit niemand
  zurückkehrt, ohne die Frage gesehen zu haben. In B steht er dort.
- Steht oben rechts, mit Text, kein Icon-Menü. Ausnahme: In Szenen mit `hideReturn: true`
  fehlt er ganz; in der nächsten Szene ohne das Feld ist er wieder da.
- Solange kein Checkpoint gesetzt ist, gibt es keinen Knopf (seit 22.12.2026; vorher grau mit
  `meta.ui.noCheckpoint`, das Feld wird nicht mehr gebraucht).
- Sobald eine Szene mit `checkpoint: true` betreten wurde: farbig, Beschriftung `meta.ui.returnTo` mit dem
  Namen aus `meta.checkpointLabel` eingesetzt. Beim Setzen steht die Meldung aus `meta.checkpointMessage`
  in dieser Szene fest unter dem Bild (über dem Text), bis man eine Entscheidung anklickt (seit 22.12.2026;
  vorher kurz eingeblendet). Bei einer Rückkehr zum Checkpoint erscheint sie nicht noch einmal.
- Hinweis auf den Knopf (nur Version B, seit 1.1.2027): In der Szene mit `promptAfter: true` steht
  `meta.returnAvailableMessage` (optional), sobald dort der Knopf sichtbar ist, im selben Stil und an derselben
  Stelle wie die Checkpoint-Meldung, jedes Mal, wenn diese Szene gezeigt wird. Ereignis `return_hint_shown`.
  Nicht in A und C und in keiner anderen Szene (`hasReturnHint` in `Player.tsx`).
- Klick: KEINE Bestätigung, keine Warnung. Ein Klick, und man ist wieder in der Checkpoint-Szene, mit exakt
  dem Variablenstand von damals.
- Der Knopf bleibt bis zum Ende des Spiels aktiv. Rückkehr ist mehrfach möglich. Jede Rückkehr wird geloggt.
- Die Hülle stellt die Variable `returns` (Anzahl Rückkehren, startet bei 0) bereit, damit die Geschichte
  beim zweiten Durchgang anders verlaufen kann. Was dann anders ist, steht in der Geschichte, nicht im Code.

## Dateiformat `story.json`

Das Format ist absichtlich klein. Wenn beim Bauen etwas fehlt, zuerst fragen, nicht stillschweigend erweitern.
Die Texte unten sind Platzhalter ohne Inhalt; sie dienen nur dazu, dass der Player durchklickbar ist.

```json
{
  "meta": {
    "title": "Placeholder story",
    "startScene": "scene_01",
    "versionWeights": { "A": 30, "B": 30, "C": 40 },
    "checkpointLabel": "CHECKPOINT NAME",
    "checkpointIntro": "INTRO SENTENCE ABOUT CHECKPOINTS (B and C only)",
    "checkpointMessage": "MESSAGE WHEN THE CHECKPOINT IS SET",
    "prompt": "PROMPT TEXT (C only)",
    "promptBack": "BACK BUTTON LABEL",
    "promptContinue": "CONTINUE BUTTON LABEL",
    "consentText": "CONSENT TEXT",
    "debriefText": "DEBRIEF TEXT",
    "questionnaireUrl": "https://example.org/form",
    "surveys": {
      "mid": {
        "scale": 7,
        "minLabel": "LEFT LABEL",
        "maxLabel": "RIGHT LABEL",
        "items": ["ITEM 1", "ITEM 2", "ITEM 3", "ITEM 4"]
      }
    },
    "ui": {
      "continue": "Continue",
      "noCheckpoint": "No checkpoint yet",
      "returnTo": "Return to {checkpointLabel}",
      "start": "Start"
    }
  },
  "variables": {
    "counterA": 0,
    "counterB": 2,
    "flagX": "",
    "nameY": "",
    "returns": 0
  },
  "scenes": [
    {
      "id": "scene_01",
      "title": "Scene 1",
      "image": "img/placeholder_1.jpg",
      "text": [
        { "say": "PLACEHOLDER TEXT with a choice in the sentence: " },
        { "choose": "flagX", "options": ["OPTION 1", "OPTION 2", "OPTION 3"] },
        { "say": ". And a name: " },
        { "input": "nameY", "placeholder": "type a name" },
        { "say": "." }
      ],
      "choices": [
        { "label": "CHOICE 1", "effects": { "counterA": 1 }, "next": "scene_02" },
        { "label": "CHOICE 2", "effects": { "counterB": -1 }, "next": "scene_02" }
      ]
    },
    {
      "id": "scene_02",
      "title": "Scene 2 (checkpoint)",
      "checkpoint": true,
      "survey": "mid",
      "text": [
        { "say": "PLACEHOLDER. Variable in text: {nameY}. " },
        { "if": { "flagX": "OPTION 1" }, "say": "Only shown if OPTION 1 was chosen. " },
        { "if": { "counterA": { "gte": 1 } }, "say": "Only shown if counterA is at least 1. ", "image": "img/placeholder_2.jpg" }
      ],
      "choices": [
        { "label": "CONTINUE", "effects": {}, "next": "scene_03" }
      ]
    },
    {
      "id": "scene_03",
      "title": "Scene 3 (prompt after this one in version C)",
      "promptAfter": true,
      "text": [ { "say": "PLACEHOLDER. Branching example below." } ],
      "choices": [
        {
          "label": "PATH 1",
          "remember": "firstPath",
          "next": [
            { "if": { "returns": 0 }, "goto": "scene_04a" },
            { "if": { "firstPath": "PATH 1" }, "goto": "scene_04a" },
            { "goto": "scene_04b" }
          ]
        },
        {
          "label": "PATH 2",
          "remember": "firstPath",
          "next": [
            { "if": { "returns": 0 }, "goto": "scene_04a" },
            { "if": { "firstPath": "PATH 2" }, "goto": "scene_04a" },
            { "goto": "scene_04b" }
          ]
        }
      ]
    },
    {
      "id": "scene_04a",
      "title": "Scene 4a",
      "text": [ { "say": "PLACEHOLDER ending A." } ],
      "choices": [ { "label": "END", "effects": {}, "next": "END" } ]
    },
    {
      "id": "scene_04b",
      "title": "Scene 4b",
      "text": [ { "say": "PLACEHOLDER ending B." } ],
      "choices": [ { "label": "END", "effects": {}, "next": "END" } ]
    }
  ]
}
```

Regeln zum Format:

- `text` ist eine Liste von Bausteinen. `say` ist Text; `choose` setzt eine Variable aus Optionen direkt im
  Fliesstext (anklickbare Wörter oder kleines Dropdown im Satz); `input` ist ein Textfeld im Satz; `if` zeigt
  den Baustein nur, wenn die Bedingung stimmt. In jedem Text kann `{variablenname}` stehen und wird ersetzt.
- Ein doppelter Zeilenumbruch (`\n\n`) in einem `say`-Baustein wird als Absatz angezeigt.
- Eingabefelder (`input`) sind Pflicht: Die Knöpfe zur nächsten Szene sind erst aktiv, wenn in jedem
  sichtbaren Eingabefeld der Szene etwas steht (nur Leerzeichen zählen nicht). Ein leeres Feld ist farbig
  hinterlegt; ein Klick auf einen grauen Knopf oder seine Zahlentaste setzt den Cursor ins erste leere Feld.
- Eingabefelder sind Namensfelder (seit 22.12.2026): nur Buchstaben (auch Umlaute und Akzente), Leerzeichen,
  Bindestrich und Apostroph, höchstens 20 Zeichen; alles andere wird beim Tippen oder Einfügen weggelassen
  (`sanitizeName` in `engine.ts`). Eingaben und Freitexte werden nirgends als HTML eingesetzt.
- `if` ist ein Objekt aus Variable und Wert. Für Zahlen gibt es `gte` und `lte`. Mehrere Bedingungen in einem
  `if` gelten als UND. Mehr Logik braucht es nicht.
- `choices` sind Knöpfe unter dem Text. `effects` addieren auf Zahlen oder setzen Text. `next` ist entweder
  eine Szenen-ID, das Wort `END`, oder eine Liste von `if`/`goto`-Paaren; das erste passende gilt; ein Eintrag
  ohne `if` ist der Standardfall.
- `remember` an einer Entscheidung speichert die Beschriftung in der genannten Variable, aber nur, wenn sie
  noch leer ist (so bleibt die erste Wahl die erste Wahl, auch nach einer Rückkehr zum Checkpoint).
- Höchstens eine Szene hat `checkpoint: true`. Höchstens eine Szene hat `promptAfter: true`. Beide sind
  optional; ohne sie läuft das Spiel in allen Versionen gleich.
- `survey: "<name>"` an einer Szene: Zuerst steht die Szene mit ihrem Text wie jede andere da. Nach dem Klick
  auf eine Entscheidung kommen die Items aus `meta.surveys.<name>` (Skala 1 bis N), die Antworten gehen in
  `answers`, dann geht es zum Ziel der Entscheidung (in Version C bei `promptAfter` erst zur Prompt-Seite).
  Jeder Survey kommt pro Person nur einmal, auch nach einer Rückkehr zum Checkpoint. Beliebig viele Surveys
  sind möglich (seit 20.12.2026; vorher kamen die Items vor dem Text). `minLabel` und `maxLabel` am Survey
  (optional) stehen unter dem linken bzw. rechten Ende jeder Skala, dargestellt wie im Fragebogen nach dem Spiel.
- `image` an der Szene setzt das Bild beim Betreten der Szene; `image` an einem Textbaustein wechselt das
  Bild an dieser Stelle. Beides optional.
- `imageReturn` an der Szene (optional, seit 20.12.2026): wird statt `image` gezeigt, sobald die Person schon
  einmal zum Checkpoint zurückgekehrt ist (`returns` mindestens 1). `image` an Textbausteinen gilt weiter.
- `shout: true` an der Szene (optional, seit 20.12.2026): Variablen, die im Text der Szene eingesetzt werden
  (zum Beispiel `{dogName}`), erscheinen in Grossbuchstaben. Die Knöpfe bleiben, wie sie sind.
- `hideReturn: true` an der Szene (optional, seit 20.12.2026): In dieser Szene wird der Checkpoint-Knopf
  (Versionen B und C) nicht angezeigt, auch nicht grau. Der Checkpoint selbst bleibt gesetzt.
- Auch Beschriftungen von Entscheidungen können `{variablenname}` enthalten; geloggt wird die Beschriftung
  mit Platzhalter (so wie sie in `story.json` steht), und `remember` speichert sie ebenso.
- Variablen werden alle in `variables` angelegt. `returns` ist reserviert und wird von der Hülle gezählt.
- `meta.doNotLog` (optional) ist eine Liste von Variablennamen, deren Werte nie geloggt werden, zum Beispiel
  `["playerName", "dogName"]` für eingegebene Namen (in "South" beide,
  seit 31.12.2026). Sie fehlen im Variablenstand jedes Ereignisses; `choose`- und
  `input`-Ereignisse zu diesen Variablen werden ohne Wert und mit `"redacted": true` geloggt.
- `meta.ui` kann zusätzlich `progress` (Fortschritt im Fragebogen, `{current}` und `{total}` werden ersetzt,
  Standard "Page {current} of {total}"), `required` (Hinweis bei fehlenden Antworten, Standard "Please
  answer the marked questions."), `agree` (Beschriftung des Häkchens der Einwilligung, Standard "OK") und
  `begin` (Knopf auf dem Titelbildschirm, Standard "Begin your journey") sowie `range` (Hinweis unter einem
  Zahlenfeld, `{min}` und `{max}` werden ersetzt, Standard "Please enter a number between {min} and {max}.")
  und `back` (Zurück-Knopf im Fragebogen, Standard "Back") enthalten. Den Vollbild-Knopf
  (`fullscreen`) gibt es seit 20.12.2026 nicht mehr.

## Fragebogen nach dem Spiel (`meta.questionnaire`, optional)

Ablauf, wenn `meta.questionnaire` vorhanden ist:

1. Nach der letzten Szene (Ziel `END`) kommt nicht die letzte Seite, sondern der Fragebogen.
2. Zuerst eine Seite mit `intro` und dem Knopf `meta.ui.continue`. Dann jede Seite aus `pages` einzeln, mit
   Fortschrittsanzeige (Seite x von y, gezählt werden nur die Seiten dieser Version).
3. Zurück-Knopf (`meta.ui.back`, seit 31.12.2026) ab Seite 2, links neben Weiter; er geht auch mit offenen
   Fragen. Alle Eingaben bleiben beim Vor- und Zurückgehen stehen. Jeder Klick wird als `questionnaire_back`
   geloggt. Erst nach der letzten Fragebogenseite kommt die letzte Seite mit `meta.debriefText`. Die Aufklärung
   erscheint nie vor dem Fragebogen, und von der letzten Seite führt nichts zurück.
4. Ab der Einleitungsseite gibt es keinen Checkpoint-Knopf mehr; eine Rückkehr ins Spiel ist nicht möglich.
5. `meta.questionnaireUrl` wird dann ignoriert (kein Link auf der letzten Seite). Ohne Fragebogen bleibt
   alles wie bisher.

Format:

```json
"questionnaire": {
  "intro": "TEXT DER EINLEITUNGSSEITE",
  "pages": [
    {
      "id": "q1", "type": "scale", "scale": 7, "minLabel": "LINKS", "maxLabel": "RECHTS",
      "shuffle": true, "versions": ["B", "C"], "instruction": "ANWEISUNG",
      "items": [
        { "id": "item_a", "text": "FRAGE", "textByVersion": { "A": "FRAGE IN VERSION A" } },
        { "id": "item_b", "type": "choice", "text": "FRAGE", "options": ["JA", "NEIN"] },
        { "id": "item_c", "type": "number", "text": "FRAGE", "min": 18, "max": 99, "optional": true },
        { "id": "item_d", "type": "text", "text": "FRAGE" }
      ]
    }
  ]
}
```

- Jede Seite hat `id`, `instruction`, `items` und den Standardtyp `type`. Optional: `versions` (die Seite
  erscheint nur in diesen Versionen; fehlt das Feld, in allen) und `shuffle: true` (Reihenfolge der Fragen
  pro Person zufällig; die gezogene Reihenfolge bleibt auch nach einem Neuladen gleich).
- Jede Frage hat `id` (eindeutig im ganzen Fragebogen) und `text`. Optional: `type` (überschreibt den Typ der
  Seite), `textByVersion` (anderer Text für einzelne Versionen), `optional: true`, `image` (seit 31.12.2026:
  Bild über der Frage, ganzzahlig und scharf vergrössert mit demselben Raster wie im Spiel, höchstens so breit
  wie die Frage und höchstens 42 % der Fensterhöhe; `QuestionImage.tsx`).
- Fragen je nach Verlauf (seit 1.1.2027): Eine Frage kann `versions` tragen (wie eine Seite) und `showIf`
  (Schreibweise wie `if`, geprüft gegen den Variablenstand am Spielende, zum Beispiel `{ "returns": 0 }` oder
  `{ "returns": { "gte": 1 } }`). Nicht gezeigte Fragen sind keine Pflicht und werden nicht gespeichert. Eine Seite
  ohne sichtbare Frage wird übersprungen und zählt im Fortschritt nicht mit. Für ein Neuladen merkt sich der
  Browser nur die Variablen, die in einem `showIf` vorkommen.
- Typen: `scale` (Stufen 1 bis `scale`, `minLabel` und `maxLabel` an den Enden; die drei Felder stehen an der
  Seite oder an der Frage, die Frage gewinnt; nichts ist vorausgewählt), `choice` (eine Antwort aus `options`,
  Radioknöpfe), `text` (mehrzeilig, höchstens 1000 Zeichen), `number` (ganze Zahl zwischen `min` und `max`).
- Pflicht: `scale`, `choice` und `number` müssen beantwortet sein, bevor es weitergeht; fehlende Fragen werden
  an der Frage markiert. `text` und Fragen mit `optional: true` dürfen leer bleiben. Eine eingegebene Zahl
  ausserhalb von `min`/`max` wird auch bei `optional: true` markiert; unter dem Feld steht dann, sobald man es
  verlässt oder auf Weiter klickt, der Hinweis aus `meta.ui.range`.
- Wird die Seite mitten im Fragebogen neu geladen, geht es auf derselben Fragebogenseite weiter (mit derselben
  Teilnehmer-ID und Version und den schon gegebenen Antworten). Nach dem Abschluss führt ein
  Neuladen direkt zur letzten Seite. Die Editor-Vorschau merkt sich nichts.

## Editor (die Maske)

- Links eine Liste der Szenen (Reihenfolge änderbar, neue Szene, Szene duplizieren, löschen). Rechts die
  gewählte Szene: ID, Titel, Bild (Auswahl mit Vorschau aus `img/`), Bild nach Rückkehr (`imageReturn`),
  Häkchen für Rufen (`shout`), Checkpoint, Prompt danach, Ohne Zurück-Knopf (`hideReturn`) und Survey, Textbausteine als Liste (Baustein hinzufügen, Reihenfolge ändern, löschen; Typ wählbar),
  Entscheidungen als Liste mit Beschriftung, Effekten, `remember` und Ziel.
- Textbausteine werden als Formular bearbeitet, nicht als rohes JSON. Trotzdem gibt es pro Szene einen
  Knopf "JSON anzeigen/bearbeiten" für die, die lieber direkt tippen.
- Ein Bereich "Einstellungen" für alles aus `meta` (Beschriftungen, Prompt-Texte, Einwilligung, Debrief,
  Fragebogen-Link, Gewichte der Versionen, Surveys). Darin ein Bereich "Fragebogen": Seiten und Fragen als
  Formular (hinzufügen, löschen, Reihenfolge ändern), dazu ein Knopf "JSON anzeigen/bearbeiten".
- Variablen werden unter "Variablen" angelegt und sind danach überall als Dropdown wählbar.
- Import von `story.json` auf zwei Wegen: Datei wählen, oder JSON in ein Textfeld einfügen. Beim Import wird
  Szene für Szene anhand der `id` ersetzt; Szenen, die in der importierten Datei fehlen, bleiben erhalten, und
  ein `image`, das in der importierten Szene fehlt, aber im Editor schon gesetzt war, wird übernommen. Vor dem
  Import wird gezeigt, welche Szenen neu sind, welche ersetzt werden und welche unberührt bleiben. Ein Häkchen
  "Alles ersetzen" erlaubt den kompletten Austausch. Enthält die importierte Datei `meta.questionnaire`,
  wird der Fragebogen in beiden Fällen übernommen.
- Export ist immer die ganze Datei.
- "Bilder umrechnen" (Hilfswerkzeug, ändert `story.json` nicht): wandelt ein beliebiges Bild in den groben
  Pixel-Look um. Zuschnitt auf das Zielformat (Vorgaben 96 x 54, 128 x 72, 160 x 90 oder eigene Grösse;
  Ausschnitt per Klick ins Original verschiebbar), Verkleinern als Flächenmittel, Helligkeit, Kontrast,
  Sättigung, Reduktion auf wenige Farben (eigene Palette aus dem Bild oder eine feste Palette für alle
  Bilder), optional Einzelpixel entfernen und waagrechte Striche betonen. Ergebnis als PNG in Originalgrösse
  zum Herunterladen; die Datei wird von Hand in `img/` gelegt. Einstellungen und feste Palette merkt sich
  der Browser.
- "Vorschau": öffnet den Player mit dem aktuellen Stand in einem neuen Tab, Version frei wählbar (A, B, C),
  ohne Logging, mit einem kleinen Fenster, das die aktuellen Variablenwerte zeigt. Nach dem Ende zeigt sie
  den Fragebogen für die gewählte Version.
- Prüfung beim Speichern: jede Szenen-ID, auf die verwiesen wird, muss existieren; jede Variable in `{...}`
  und in Bedingungen muss angelegt sein; jede Szene muss vom Start aus erreichbar sein; höchstens ein
  Checkpoint und ein `promptAfter`. Im Fragebogen: jede Frage hat eine eindeutige `id`; `scale` hat eine
  Stufenzahl und beide Beschriftungen; `choice` hat mindestens zwei Optionen; jede Variable in `showIf` ist angelegt; in `versions` und
  `textByVersion` stehen nur A, B oder C. Fehler als Liste anzeigen, nicht abstürzen.

## Logging

Tabelle `events` in Supabase, eine Zeile pro Ereignis:

| Spalte | Inhalt |
| --- | --- |
| participant_id | Zufällige ID, beim Start erzeugt, in localStorage gehalten |
| version | A, B oder C |
| t | Zeitstempel (ISO, Millisekunden) |
| event | `start`, `title_begin`, `scene`, `choice`, `choose`, `input`, `checkpoint_set`, `checkpoint_return`, `return_hint_shown`, `prompt_shown`, `prompt_answer`, `survey_shown`, `end`, `questionnaire_opened`, `questionnaire_start`, `questionnaire_back`, `questionnaire_complete` |
| scene_id | Szene, in der es passiert ist |
| detail | JSON: Beschriftung der Entscheidung, gewählte Option, Eingabe, Variablenstand nach dem Ereignis |

Tabelle `answers`, eine Zeile pro Survey-Item:

| Spalte | Inhalt |
| --- | --- |
| participant_id, version, t | wie oben |
| survey | Name des Surveys; `post` für den Fragebogen nach dem Spiel |
| item | Nummer des Items (Surveys im Spiel) oder `id` der Frage (Fragebogen) |
| value | gewählter Wert als Zahl (Surveys, `scale`, `number`) |
| value_text | Antwort als Text (`choice`: Text der Option, `text`: eingegebener Text); sonst leer |

- `item` ist Text, `value` und `value_text` dürfen leer sein, aber jede Zeile hat genau eins von beiden
  (so steht es in `supabase/schema.sql`). Projekte, in denen `schema.sql` schon vor dem Fragebogen lief
  (damals `item` und `value` als Zahl), bringt `supabase/post_questionnaire.sql` auf diesen Stand.
- Fragebogen: gespeichert wird nach jeder Seite beim Klick auf Weiter, eine Zeile pro beantworteter Frage
  (leere Freitexte und leer gelassene optionale Fragen ergeben keine Zeile). `questionnaire_start` enthält
  im `detail` die gezeigten Seiten und, für Seiten mit `shuffle`, die gezeigte Reihenfolge der Fragen.
- Wird eine Seite nach dem Zurückgehen erneut abgeschickt, kommen alle ihre Antworten noch einmal in
  `answers` (seit 31.12.2026). In der Auswertung zählt je Person und `item` die Zeile mit dem spätesten `t`.
  Wurde eine schon abgeschickte Antwort dabei geleert (Freitext, optionale Frage), geht eine Zeile mit leerem
  `value_text` mit; das heisst "keine Antwort". `questionnaire_back` enthält im `detail` als `page` die id der
  Seite, auf der geklickt wurde.
- Zeilen, die der Server ablehnt oder die nicht ankommen, bleiben im lokalen Puffer und werden im Hintergrund
  erneut geschickt; das blockiert die anderen Zeilen nicht, und die Person kann trotzdem weiter.

- Senden sofort nach jedem Ereignis. Wenn es fehlschlägt: lokal puffern, bei nächster Gelegenheit nachschicken.
- Am Ende des Spiels, nur wenn es keinen `meta.questionnaire` gibt: Link zu `meta.questionnaireUrl` mit
  `?pid=<participant_id>&v=<version>` angehängt, und das Ereignis `questionnaire_opened`.
- Der Anon-Key darf nur in `events`, `answers` und `completion_codes` einfügen. Keine Leserechte für den
  Client (Row Level Security, Tabellenrechte nur INSERT).
- CHECK-Regeln in der Datenbank (seit 22.12.2026, `supabase/schema.sql`): `version` nur A, B oder C;
  `participant_id` 1 bis 64 Zeichen; `event` höchstens 40, `scene_id` höchstens 100, `survey` und `item`
  höchstens 64, `value_text` höchstens 1000 Zeichen; `detail` höchstens 16 000 Byte.
- Persönlicher Code (seit 22.12.2026): Steht `{completionCode}` in `meta.debriefText`, wird nach dem
  Absenden der letzten Fragebogenseite (ohne Fragebogen: am Ende des Spiels) ein Code erzeugt
  (`crypto.getRandomValues`, Form `<TITEL>-XXXXXXXX`, also `SOUTH-...`, 8 Zeichen ohne 0, O, 1, I) und an
  dieser Stelle gezeigt. Gespeichert wird er nur in der Tabelle `completion_codes` (eine Spalte `code`,
  Primärschlüssel), ohne Teilnehmer-ID, ohne Uhrzeit, ohne Eintrag in `events`. Nach einem Neuladen
  bleibt derselbe Code stehen. Die Vorschau zeigt einen Code, speichert ihn aber nicht.

## Erste Seite und letzte Seite

- Erste Seite: `meta.consentText`, ein Häkchen (Beschriftung `meta.ui.agree`), der Start-Knopf, in allen
  Versionen gleich. Ohne Häkchen geht es nicht weiter. Keinen Vollbild-Knopf (seit 20.12.2026 entfernt).
- Hinweisseite zum Checkpoint (nur B und C, seit 20.12.2026; vorher stand der Satz auf der ersten Seite):
  nach dem Titelbildschirm (ohne Titelbild nach dem Start-Knopf) und vor `meta.startScene` eine eigene
  Seite mit `meta.checkpointIntro` und dem Knopf `meta.ui.continue` (Taste 1). Unter dem Text steht seit 1.1.2027
  ein Muster des Checkpoint-Knopfs: gleiches Aussehen und gleiche Beschriftung wie im Spiel, nicht klickbar. In
  Version A gibt es sie nicht, ebenso wenn `meta.checkpointIntro` leer ist. Kein eigenes Ereignis im Log.
- Titelbildschirm (optional, seit 19.12.2026): Steht in `meta.titleImage` ein Bild (zum Beispiel
  `"title/title_a_strasse_mit_schrift.png"`, Datei unter `public/title/`), kommt nach dem Start-Knopf der
  Einwilligung und vor `meta.startScene` eine Seite nur mit diesem Bild (gleiche Grösse und Darstellung wie die
  Szenenbilder) und einem Knopf `meta.ui.begin` (Taste 1), sonst nichts. In A, B und C gleich, ohne
  Checkpoint-Knopf. Der Klick wird als `title_begin` geloggt (Szene = `startScene`, `detail` leer); `start`
  bleibt beim Klick auf den Start-Knopf. Ohne `meta.titleImage` geht es wie früher direkt zur ersten Szene.
- Letzte Seite: `meta.debriefText` und der Link zum Fragebogen. Mit `meta.questionnaire` kommt sie erst nach
  dem Fragebogen und zeigt nur `meta.debriefText`. `{versionNote}` darin wird durch den Satz der gespielten
  Version aus `meta.debriefVersionNote` (`{ "A": ..., "B": ..., "C": ... }`) ersetzt; der Absatz mit
  `{completionCode}` steht in einem eigenen Kasten, der Code darin gross (seit 31.12.2026).

## Veröffentlichung (GitHub Pages, seit 20.12.2026)

- `.github/workflows/pages.yml` baut bei jedem Push auf `main` (oder von Hand) die Studienfassung und
  veröffentlicht sie unter `https://<user>.github.io/<repository>/`. `PAGES_BASE` setzt dafür `base` in
  `vite.config.ts` auf `/<repository>/`; ohne die Variable bleibt `base` relativ (`./`, für itch.io).
- Supabase-URL und anon key kommen beim Bauen aus den Repository Secrets `VITE_SUPABASE_URL` und
  `VITE_SUPABASE_ANON_KEY`. Fehlt eines, bricht der Workflow ab. Die `.env` gilt nur lokal.
- Studienfassung (`VITE_STUDY_MODE=true`, `src/studyMode.ts`): kein Editor (wird nicht mitgebaut),
  `?editor` und `?preview` führen zur normalen Startseite, kein Variablen-Fenster, `?v=` wirkt nicht; die
  Version wird immer nach `meta.versionWeights` gezogen. Lokal: `npm run dev` und `npm run build` bleiben
  wie bisher mit Editor.
- Die Studienfassung lokal ansehen, ohne in die echte Datenbank zu schreiben: mit Dummy-Werten bauen
  (`VITE_SUPABASE_URL=https://example.invalid`, `VITE_STUDY_MODE=true`, `PAGES_BASE=/verlust-textadventure/`,
  `--outDir dist-study`) und die Launch-Konfiguration `study` starten; die Einträge bleiben im lokalen Puffer.

## Reihenfolge beim Bauen

1. `story.json` mit den Platzhalterszenen einlesen und im Player durchspielbar machen, Version A.
2. Versionen B und C mit Checkpoint-Knopf, Meldung, Prompt und `returns`.
3. Surveys im Spiel.
4. Logging an Supabase inklusive Pufferung, beide Tabellen.
5. Editor mit Import, Export, Vorschau und Prüfungen.

Nach jedem Schritt kurz zeigen, was geht, bevor der nächste beginnt. Wenn das Format nicht reicht, fragen.
