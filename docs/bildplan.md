# Bildplan für „South“

Welche Bilder die Geschichte braucht, an welcher Stelle sie stehen und was sie zeigen. Grundlage ist der
Stand von `public/story.json` mit 100 Szenen und 13 vorhandenen Bildern.

Ein Bild bleibt im Spiel stehen, bis eine Szene oder ein Textbaustein ein neues setzt. Die Frage ist also
nicht, welche Szene ein Bild braucht, sondern wo das stehende Bild nicht mehr zum Text passt oder wo ein
neues Bild beim Hineinversetzen hilft.

## Aktueller Stand: leere Hintergründe plus feste Figur und fester Hund

Wenn die KI Figur und Hund in jedem Bild neu zeichnet, sehen sie jedes Mal anders aus (Fellfarbe,
Proportionen, Grössenverhältnis), und weil jeder Prompt „seen from behind“ verlangte, wandte sich die Figur
oft vom Hund ab. Deshalb entstehen die Bilder jetzt in zwei Teilen:

1. **Leere Hintergründe** (ohne Menschen und Tiere) aus Retro Diffusion: RD Pro, Stil „Default“, 160 × 90,
   Seed 867258166, Palette aus `06_market.png`, derselbe Stilblock am Ende jedes Prompts. Sie liegen in
   [`tools/bilder/hintergruende/`](../tools/bilder/hintergruende/). Zusammengehörige Szenen teilen sich einen
   Hintergrund: die ganze Wegserie (`bg_way.png`), Bus mit und ohne Hund, Haus am Ende, Ofen.
   `bg_river.png` ist der retuschierte leere Fluss.
2. **Figur und Hund** gibt es als Einzelsprites aus Retro Diffusion in
   [`tools/bilder/figuren/`](../tools/bilder/figuren/): Figur nach Entwurf 4, Hund nach Entwurf 2, viele
   Posen, vier Grössen (fern, mittel, gross, nah), jede in ihrer Pixelhöhe erzeugt und nie skaliert.
   Welche Pose in welcher Grösse vorliegt, steht im [README](../tools/bilder/figuren/README.md). Diese
   Sprites setzen die Forschenden selbst in die Szenen. Die früheren, von Hand gezeichneten Sprites in
   `sprites.mjs` sind verworfen. Bis dahin stehen in `public/img/` die leeren Hintergründe (Kopien aus
   `tools/bilder/hintergruende/`, Zuordnung wie in `scenes.mjs`); Szenenpaare mit und ohne Hund zeigen
   deshalb vorerst dasselbe Bild.
3. **Zusammensetzen:** [`tools/bilder/scenes.mjs`](../tools/bilder/scenes.mjs) legt pro Szene fest, welcher
   Hintergrund, welche Posen, wo und in welche Richtung. In dunklen Szenen bekommen die Umrisse eine
   hellere Kante (`glow`), damit Figur und Hund nicht verschwinden. Ein Aufruf erzeugt alle Bilder neu:

   ```
   node tools/bilder/scenes.mjs              (alle)
   node tools/bilder/scenes.mjs 07_way_3     (nur diese Szene)
   ```

   Die Ergebnisse landen direkt in `public/img/`, unter den Namen, die `story.json` schon verwendet.

Ohne Figur und Hund und deshalb unverändert: `02_bowl.png`, `08_wall.png`, `10_river_empty.png`.

**Etwas ändern:** Position oder Richtung in `scenes.mjs` anpassen (x und y sind die linke untere Ecke des
Sprites in Bildpixeln, `flip: true` spiegelt) und das Skript laufen lassen. Eine Pose ändern: die Zeilen in
`sprites.mjs` bearbeiten; ein Zeichen ist ein Pixel, die Buchstaben stehen oben in `COLORS`. Einen
Hintergrund ersetzen: neues 160 × 90-Bild ohne Menschen und Tiere unter demselben Namen nach
`tools/bilder/hintergruende/` legen.

Die Prompts der KI-Bilder davor stehen in [`bild_prompts.json`](bild_prompts.json) und weiter unten. Die
Abschnitte unten (Regeln, Begründungen, welches Bild an welche Szene) gelten weiter.

## Regeln für alle Bilder

1. **Nur zeigen, was der Text schon gesagt hat.** Kein Hund, bevor er im Text auftaucht. Kein Ergebnis einer
   Entscheidung, bevor sie gefallen ist. Kein Gegenstand, der erst in der nächsten Szene erwähnt wird.
2. **Das Bild muss für jeden Weg stimmen.** Wo Spielende etwas wählen, passt das Bild zu allen Möglichkeiten:
   - In `s03_bus_2` wählt man, ob der Hund knurrt, nur schaut oder einmal mit dem Schwanz wedelt
     (`dogNature`). Der Hund liegt deshalb neutral da, Kopf gehoben, ohne erkennbare Stimmung.
   - Nach dem Supermarkt hat der Hund nur einen Verband, wenn das Tuch für ihn war (`clothFor`), und er
     hinkt nur, wenn die Pfote nicht ausgewaschen wurde (`washedPaw`). Die Vorderpfoten sind deshalb ab
     `s06_market_4` nicht deutlich zu sehen, etwa weil er liegt, sitzt oder halb verdeckt ist.
   - Ob man das Essen geteilt hat, den Handschuh geworfen hat oder den Hund getragen hat, zeigt kein Bild.
3. **Tageszeit und Wetter folgen dem Text.** Die Geschichte erzählt die Zeit genau (siehe Spalte „Licht und
   Wetter“). Der Schnee kommt erst in `s01_road_6` und wird danach Tag für Tag tiefer.
4. **Die Figur von hinten oder von weitem, ohne Gesicht.** So wie in den bisherigen Bildern. Alle Spielenden
   sollen sich darin wiederfinden können.
5. **Der Hund sieht überall gleich aus.** Das ist bei KI-Bildern am schwierigsten und für die Bindung an den
   Hund am wichtigsten. Dafür die festen Bausteine unten wörtlich in jeden Prompt übernehmen.
6. **Keine lesbare Schrift im Bild.** Zettel, Zeitung, Wandzeichnung und Schild bleiben unleserlich. Der Text
   sagt ausdrücklich, dass man sie nicht liest oder nicht lesen kann.
7. **Einheitlich machen:** jedes Bild im Editor unter „Bilder umrechnen“ auf 160 × 90 bringen, mit derselben
   festen Palette. So passen auch Bilder aus verschiedenen KI-Durchläufen zusammen.

## Feste Bausteine für die Prompts

Die ersten 12 Bilder sind mit Retro Diffusion und Prompts nach demselben Muster entstanden. Damit alles
zusammenpasst, kehren diese Sätze in jedem Prompt wörtlich wieder:

| Baustein | Wortlaut |
| --- | --- |
| Figur | `One small lone figure seen from behind ..., long dark coat, hood up.` |
| Hund | `a thin brown dog` |
| Schluss | `Wide empty space, few objects, large flat shapes, quiet and lonely.` |

Dazu jedes Mal dieselben Einstellungen in Retro Diffusion wie bei den ersten 12 Bildern (Modell, Stil,
Grösse 160 × 90, Palette). Wenn eine Seed-Zahl einstellbar ist, für die Wegserie (Abschnitt 5) immer dieselbe
nehmen, das hält den Bildaufbau gleich.

## Benennung, damit nichts durcheinanderkommt

- **Endgültige Namen** stehen unten bei jedem Bild und in der Checkliste am Ende. Kleinbuchstaben, keine
  Leerzeichen. Die Zahl vorne ist das Kapitel und entspricht dem Anfang der Szenen-ID (`s03_bus_2` →
  `03_...`). So sortiert der Ordner die Bilder in der Reihenfolge der Geschichte.
- **Entwürfe** liegen nicht im Repo, sondern in einem eigenen Ordner, etwa `Desktop/south_entwuerfe/`. Sie
  heissen wie das Ziel plus Nummer: `03_bus_seat__v1.png`, `03_bus_seat__v2.png` und so weiter. Gleich nach
  dem Herunterladen umbenennen, nicht erst später.
- **Nur der gewählte Entwurf** kommt nach `public/img/`, umbenannt auf den endgültigen Namen ohne `__v…`.
- **Ein vorhandenes Bild ersetzen:** neue Datei mit demselben Namen nach `public/img/` legen. Die Geschichte
  muss dann nicht geändert werden.

## Die neuen Bilder

Fett sind die Bilder, die am meisten bewirken. „Optional“ heisst: hilft, ist aber nicht nötig.

### 1. Die Strasse am Morgen

| | |
| --- | --- |
| Datei | **`01_road_frost.png`** |
| Szene | `s01_road_1` (ersetzt dort `01_road.png`), bleibt bis `s01_road_5` |
| Text | „The road runs straight between bare trees.“ / „It is cold enough for snow, but there is none yet.“ |
| Zeigt | wie `01_road.png`, aber ohne Schnee: kahle Bäume, die zwei Autos mit offenen Türen, Reif am Boden, grauer Himmel |
| Licht und Wetter | Morgen, kein Schnee, kein Schneefall |
| Warum | `01_road.png` zeigt schon Schnee, der Text sagt das Gegenteil |

`01_road.png` wandert an `s01_road_6`: „The first snow comes. It falls slowly.“

### 2. Das Schild (optional)

| | |
| --- | --- |
| Datei | `01_sign.png` |
| Szene | `s01_road_5` |
| Text | „Someone has taped a sheet of paper over it. The rain has washed out the writing.“ |
| Zeigt | Strassenschild an einem Feldweg, ein verwaschenes Blatt darüber geklebt, nur ein Pfeil erkennbar, in der Ferne Dächer eines Dorfes |
| Licht und Wetter | Morgen, kein Schnee |
| Warum | erster Hinweis darauf, was passiert ist |

### 3. Im Laden der Tankstelle

| | |
| --- | --- |
| Datei | `02_shop.png` |
| Szene | `s02_station_2`, bleibt bis `s02_station_4` |
| Text | „A newspaper lies on the counter.“ / „Inside, the shelves have been pushed over.“ |
| Zeigt | umgestossene Regale, Theke mit Zeitung, Kühlschranktür mit Zettel; durch die offene Tür Schneefall draussen |
| Licht und Wetter | vor Mittag, graues Licht von der Tür, draussen erster Schnee |
| Nicht zeigen | die Hundeschüssel, die kommt erst in `s02_station_4` |

**Optional dazu `02_bowl.png`** an `s02_station_4`: die leere Hundeschüssel auf dem Boden neben der Tür,
dahinter die Strasse. Kündigt den Hund an, bevor man ihn trifft.

### 4. Der Hund auf dem Fahrersitz

| | |
| --- | --- |
| Datei | **`03_bus_seat.png`** |
| Szene | `s03_bus_2`, bleibt bis `s03_bus_7` |
| Text | „There is a dog on the driver's seat. He is brown and thin. He lies next to a rucksack that cannot be his.“ |
| Zeigt | Blick in den Bus von der Tür aus: der Hund liegt auf dem Fahrersitz, Kopf leicht gehoben, daneben ein Rucksack; etwas Schnee auf der ersten Stufe |
| Licht und Wetter | Mittag, kaltes Licht durch die Busfenster |
| Nicht zeigen | eine Stimmung des Hundes (knurren, wedeln), die Dose, das Foto |
| Warum | die erste Begegnung, hier entsteht die Bindung |

`03_bus_dog.png` bleibt an `s03_bus_8a`. Auf dem Weg `s03_bus_8b` (der Hund folgt später) bleibt bis zur
Strasse `03_bus_seat.png` stehen.

### 5. Wegserie: der Hund kommt näher

Vier Bilder mit **demselben Bildaufbau**: eine leere Strasse nach Süden, Figur von hinten, links und rechts
Felder. Nur Abstand und Haltung des Hundes ändern sich, dazu Licht und Schnee. Wer die Bilder nacheinander
sieht, soll merken, dass es dieselbe Strasse ist und der Hund näher kommt.

| Datei | Szene | Text | Zeigt | Licht und Wetter |
| --- | --- | --- | --- | --- |
| **`03_way_1.png`** | `s03_road_1` | „He stays a few steps behind you.“ | Hund deutlich hinter der Figur, Kopf gesenkt | Nachmittag, dünner Schnee, Licht geht |
| **`05_way_2.png`** | `s05_road_1` | „He walks on the side away from the wind, close to you.“ | Hund dicht neben der Figur, auf der windabgewandten Seite | Tag, offenes Land, harter Wind, Schnee treibt |
| **`07_way_3.png`** | `s07_road_1` | „He sits down in front of you and watches the bottle.“ | Figur steht und trinkt, Hund sitzt vor ihr und schaut hoch | vor Mittag, tiefer Schnee, ruhig |
| **`08_way_4.png`** | `s08_road_1` | „When your hand hangs down, his head is under it.“ | beide gehen nebeneinander, die Hand der Figur auf dem Kopf des Hundes | Nachmittag, Schneefall hat aufgehört |

Bei `03_way_1.png` steht der Hund hinter der Figur. Das passt zu beiden Wegen davor (er kam mit oder folgte
später). Bei `07_way_3.png` sitzt der Hund, damit die Pfote (Verband oder nicht) nicht auffällt.

### 6. Das Haus am Abend, innen

| | |
| --- | --- |
| Datei | **`04_kitchen.png`** |
| Szene | `s04_house_2`, bleibt bis `s04_house_7b` (8 Szenen) |
| Text | „Inside it is cold but dry.“ / „On the kitchen wall hangs a calendar.“ |
| Zeigt | Küche: kalter Ofen, daneben ein Schrank, Kalender an der Wand, durch das Fenster Schneefall in der Dämmerung; der Hund geht durch den Raum |
| Licht und Wetter | später Nachmittag bis Abend, wenig Licht, dichter Schneefall draussen |
| Nicht zeigen | die Kinderzeichnung (erst `s04_house_2b`), ein Feuer im Ofen (erst `s04_house_4`), die Dosen |

### 7. Der Hund rennt im Schnee

| | |
| --- | --- |
| Datei | **`05_snow_run.png`** |
| Szene | `s05_estate_1` (ersetzt dort `05_estate.png`), bleibt bis `s05_estate_2b` |
| Text | „He runs. You have not seen him run before. He runs in a wide circle, falls over his own front legs, gets up and runs the other way.“ |
| Zeigt | alles weiss, der Hund mitten im Lauf in einem Bogen durch den frischen Schnee, die Figur klein in einer offenen Haustür |
| Licht und Wetter | Morgen, Schnee hat aufgehört, helles Licht |
| Warum | der einzige ganz unbeschwerte Moment der Geschichte: die Freude, die man später verliert |

`05_estate.png` wandert an `s05_estate_3`: „The road leads through an estate of terraced houses.“

### 8. In der Scheune

| | |
| --- | --- |
| Datei | `07_barn_inside.png` |
| Szene | `s07_barn_2` |
| Text | „The barn is full of hay.“ / „Chains hang at the feeding trough, with nothing on them. A radio hangs from a nail.“ |
| Zeigt | Inneres der Scheune: Heu, Futtertrog mit leeren Ketten, Radio an einem Nagel, durch das Tor die Dämmerung |
| Licht und Wetter | Dämmerung |
| Nicht zeigen | die Mulden im Heu (erst `s07_barn_3`) |

| | |
| --- | --- |
| Datei | **`07_hollows.png`** |
| Szene | `s07_barn_3`, bleibt bis `s07_barn_8` |
| Text | „Next to it there is another hollow, already pressed into the hay. It is small.“ |
| Zeigt | zwei Mulden im Heu nebeneinander, in der grossen liegt der Hund eingerollt, die andere ist klein und leer |
| Licht und Wetter | Nacht, sehr wenig Licht |
| Nicht zeigen | die Pfote des Hundes |

### 9. Die Wand in der Unterführung

| | |
| --- | --- |
| Datei | **`08_wall.png`** |
| Szene | `s08_under_3`, bleibt bis `s08_under_3b` |
| Text | „Someone has drawn on the wall with a burnt stick: an arrow, and next to it a bridge.“ / „On the ground there is a ring of stones with cold ash in it, and next to it a child's shoe.“ |
| Zeigt | Betonwand mit Kohlezeichnung (Pfeil, Brücke mit Lücke), davor ein Steinkreis mit Asche und ein kleiner Schuh |
| Licht und Wetter | Mittag, Halbdunkel unter der Brücke |
| Nicht zeigen | das Wort unter der Brücke (unleserlich lassen) |
| Warum | kündigt den Fluss und die kaputte Brücke an |

### 10. Der leere Fluss

| | |
| --- | --- |
| Datei | **`10_river_empty.png`** |
| Szene | `s10_mast_death` und `s10_ford_death`, bleibt bis `s10_bank_2b` |
| Text | „You stand on the other side. Nothing moves on the water.“ |
| Zeigt | dieselbe Ansicht wie `10_river.png` (Brücke mit Lücke, Mast, Fluss), aber ohne Figur und ohne Hund |
| Licht und Wetter | wie `10_river.png` |
| Warum | `10_river.png` zeigt den Hund am Ufer, auch während der Text von seinem Tod erzählt. Ohne dieses Bild widerspricht das Spiel sich im wichtigsten Moment |

Am besten erzeugt ihr es als Abwandlung von `10_river.png` (Figur und Hund entfernen), nicht neu. So bleibt
die Ansicht gleich.

### 11. Allein auf der Strasse

| | |
| --- | --- |
| Datei | **`10_way_alone.png`** |
| Szene | `s10_bank_3` (nur auf dem Weg, auf dem der Hund stirbt) |
| Text | „At the top of the bank you put your hands in your coat pockets. The glove is there. The road goes on south.“ |
| Zeigt | genau der Bildaufbau der Wegserie, die Figur allein von hinten, Hände in den Taschen |
| Licht und Wetter | Tag, tiefer Schnee, ruhig |
| Warum | schliesst die Wegserie: dieselbe Strasse, nur ohne ihn |

**Achtung, Manipulation:** Beim ersten Durchgang stirbt der Hund immer; überleben kann er nur nach einer
Rückkehr zum Checkpoint. `s10_bank_3` hat `promptAfter: true`. Dieses Bild steht also genau dann da, wenn
in Version C die Prompt-Seite kommt und in Version B der Checkpoint-Knopf naheliegt. Es ist in allen
Versionen dasselbe, verstärkt aber den Verlust im Moment der Entscheidung. Das solltet ihr bewusst so
wollen und in der Methode erwähnen.

### 12. Das Haus am Ende, innen (optional, dann für beide Enden)

| Datei | Szene | Text | Zeigt |
| --- | --- | --- | --- |
| `11_stove_without.png` | `s11_without_3`, bleibt bis `s11_without_4` | „You light the stove. The glove is in your pocket. You leave it there.“ | Figur allein am brennenden Ofen, Fenster mit Blick auf die weisse Strasse |
| `11_stove_with.png` | `s11_with_3`, bleibt bis `s11_with_4` | „You take the glove out of your pocket and throw it across the room, once. He brings it back.“ | dieselbe Stube, der Hund kommt mit dem Handschuh im Maul zurück |

Beide Bilder sollten denselben Raum zeigen. Die letzten Bilder vor dem Fragebogen wirken am stärksten nach;
deshalb entweder beide Enden mit Innenbild oder keines.

## Prompts zum Kopieren

Im selben Muster wie die ersten 12 Prompts. Ein Block pro Bild; der Name darüber ist der endgültige
Dateiname.

### `01_road_frost.png`

Am besten als Abwandlung von `01_road.png` erzeugen (Bild-zu-Bild, falls Retro Diffusion das anbietet), damit
es dieselbe Strasse bleibt.

```text
A straight empty country road between two rows of bare winter trees. Two
abandoned cars stand at the roadside with open doors. One small lone figure
seen from behind walks down the middle of the road, long dark coat, hood up.
White frost on the grass and on the road, no snow on the ground, no
snowflakes in the air. Low heavy grey sky, cold flat dull morning light.
Wide empty space, few objects, large flat shapes, quiet and lonely.
```

### `01_sign.png`

```text
A road sign on a metal post where a narrow field path leaves an empty
country road. A rain-soaked sheet of paper is taped over the sign, the
writing washed out and unreadable, only a dark arrow is visible. Bare frosty
fields, far away the small roofs of a village. One small lone figure seen
from behind stands in front of the sign, long dark coat, hood up. Low grey
sky, no snow, flat dull morning light. Wide empty space, few objects, large
flat shapes, quiet and lonely.
```

### `02_shop.png`

```text
Inside a small dim petrol station shop. The shelves have been pushed over,
empty packaging lies on the floor. A counter with a folded newspaper on it,
a fridge with a small paper note on its door. Through the open shop door
grey daylight and a few snowflakes outside. One small lone figure seen from
behind stands among the fallen shelves, long dark coat, hood up. No animals,
no dog bowl. Cold grey light, deep shadows. Few objects, large flat shapes,
quiet and lonely.
```

### `02_bowl.png` (optional)

```text
The floor beside the open door of a small petrol station shop, seen from
close up. An empty metal dog bowl stands on the floor. Through the open door
the empty road, grey sky and a few snowflakes. No animals, no people. Cold
grey light. Few objects, large flat shapes, quiet and lonely.
```

### `03_bus_seat.png`

Blick aus den Augen der Figur, deshalb ohne Figur im Bild. Der Hund liegt ruhig da, ohne erkennbare Stimmung,
weil die Spielenden in dieser Szene selbst wählen, wie er reagiert.

```text
Inside an empty city bus, seen from the open front door. A thin brown dog
lies on the driver's seat, calm, head slightly raised, looking toward the
viewer. Next to him lies a worn rucksack. A little snow has blown in over
the first step. Cold grey daylight through the bus windows. Few objects,
large flat shapes, quiet and lonely.
```

### Wegserie: `03_way_1.png`, `05_way_2.png`, `07_way_3.png`, `08_way_4.png`, `10_way_alone.png`

Alle fünf beginnen mit demselben Satz zum Bildaufbau. Nur der zweite Teil ändert sich. Wenn möglich dieselbe
Seed-Zahl verwenden, oder die späteren Bilder als Abwandlung von `03_way_1.png` erzeugen.

`03_way_1.png`

```text
An empty straight country road leads south across flat white fields to a
low horizon, a few bare trees, a wooden fence along the left side, the road
in the middle of the image. One small lone figure seen from behind walks on
the road, long dark coat, hood up. A thin brown dog follows several steps
behind the figure, head low. Late afternoon, a thin layer of snow, the light
is fading, dusky grey-blue sky. Wide empty space, few objects, large flat
shapes, quiet and lonely.
```

`05_way_2.png`

```text
An empty straight country road leads south across flat white fields to a
low horizon, a few bare trees, a wooden fence along the left side, the road
in the middle of the image. One small lone figure seen from behind walks on
the road, long dark coat, hood up. A thin brown dog walks close beside the
figure, on the side away from the wind. Strong wind, snow blowing sideways
across the road, grey sky, flat daylight. Wide empty space, few objects,
large flat shapes, quiet and lonely.
```

`07_way_3.png`

Der Hund sitzt, damit seine Vorderpfote nicht auffällt (je nach Weg hat er einen Verband oder nicht).

```text
An empty straight country road leads south across flat white fields to a
low horizon, a few bare trees, a wooden fence along the left side, the road
in the middle of the image. One small lone figure seen from behind has
stopped on the road and drinks from a bottle, long dark coat, hood up. A
thin brown dog sits on the road in front of the figure and looks up at the
bottle. Before noon, deep snow on the fields, no wind, pale grey sky. Wide
empty space, few objects, large flat shapes, quiet and lonely.
```

`08_way_4.png`

```text
An empty straight country road leads south across flat white fields to a
low horizon, a few bare trees, a wooden fence along the left side, the road
in the middle of the image. One small lone figure seen from behind walks on
the road, long dark coat, hood up. A thin brown dog walks right beside the
figure, the figure's hand rests on the dog's head. Afternoon, the snowfall
has stopped, deep snow, a thin lighter strip in the grey sky. Wide empty
space, few objects, large flat shapes, quiet and lonely.
```

`10_way_alone.png`

```text
An empty straight country road leads south across flat white fields to a
low horizon, a few bare trees, a wooden fence along the left side, the road
in the middle of the image. One small lone figure seen from behind walks on
the road alone, long dark coat, hood up, hands in the coat pockets. No
animals. Deep snow, no wind, pale grey sky, flat daylight. Wide empty space,
few objects, large flat shapes, quiet and lonely.
```

### `04_kitchen.png`

```text
Inside a dark cold farmhouse kitchen in the evening. A cold iron stove with
no fire, a wooden cupboard beside it, a wall calendar, a table with two
chairs. Through the window heavy snowfall in the dusk. One small lone figure
seen from behind stands in the kitchen doorway, long dark coat, hood up. A
thin brown dog walks across the room. No fire, no lamp, dim blue-grey light
from the window. Few objects, large flat shapes, quiet and lonely.
```

### `05_snow_run.png`

Hier bewusst ein anderer Schluss: Das ist der einzige fröhliche Moment der Geschichte.

```text
A wide village street on a bright winter morning, fresh untouched snow
everywhere. A thin brown dog runs in a wide curve through the snow and
leaves a looping track behind him. One small lone figure seen from behind
stands in the open front door of a house, long dark coat, hood up. The
snowfall has stopped, pale bright sky. Wide empty space, few objects, large
flat shapes, quiet, a brief moment of joy.
```

### `07_barn_inside.png`

```text
Inside an old wooden barn at dusk, full of loose hay. A feeding trough with
empty chains hanging from it. An old radio hangs from a nail on a wooden
post. Through the open barn door the snowy dusk outside. One small lone
figure seen from behind stands in the hay, long dark coat, hood up. A thin
brown dog sniffs at the hay. Dim blue-grey light. Few objects, large flat
shapes, quiet and lonely.
```

### `07_hollows.png`

```text
Inside a dark barn at night. In the hay there are two hollows side by side.
In the larger hollow a thin brown dog lies curled up asleep, nose under his
tail. The second hollow next to it is small and empty. Very little light,
deep blue darkness, a faint pale glow through a gap in the wooden wall. Few
objects, large flat shapes, quiet and lonely.
```

### `08_wall.png`

```text
Under a concrete road bridge. On the grey concrete wall a simple drawing
made with a burnt stick: an arrow, and a bridge with a gap in the middle,
an unreadable scribble below it. On the ground in front of the wall a ring
of stones with cold ash, and next to it one small child's shoe. Outside the
underpass snow blows sideways. No people, no animals, no readable letters.
Dim grey light. Few objects, large flat shapes, quiet and lonely.
```

### `10_river_empty.png`

Am besten nicht neu erzeugen, sondern aus `10_river.png` Figur und Hund entfernen, damit die Ansicht exakt
gleich bleibt. Das geht in jedem Pixelprogramm oder durch Claude. Falls doch neu:

```text
A wide brown river in winter with ice along both banks. A concrete motorway
bridge crosses it, the middle part of the bridge is missing, a fallen metal
sign mast lies across the gap. The snowy near bank is empty. No people, no
animals. Grey morning sky, deep snow. Wide empty space, few objects, large
flat shapes, quiet and lonely.
```

### `11_stove_without.png` und `11_stove_with.png` (optional, dann beide)

Beide zeigen denselben Raum; am besten das zweite als Abwandlung des ersten erzeugen.

`11_stove_without.png`

```text
Inside a small bare room of a farmhouse in the afternoon. An iron stove with
a fire burning, warm orange light on the wooden floor. One small lone figure
seen from behind sits on the floor in front of the stove, long dark coat,
hood up. Through the window the white empty road runs on between snowy
fields. No animals. Warm light inside, pale grey light outside. Few objects,
large flat shapes, quiet and lonely.
```

`11_stove_with.png`

```text
Inside a small bare room of a farmhouse in the afternoon. An iron stove with
a fire burning, warm orange light on the wooden floor. One small lone figure
seen from behind sits on the floor in front of the stove, long dark coat,
hood up. A thin brown dog trots back across the floor with a single glove in
his mouth. Through the window the white empty road runs on between snowy
fields. Warm light inside, pale grey light outside. Few objects, large flat
shapes, quiet and lonely.
```

### Vorhandene Bilder, die nicht ganz zum Text passen

- **`01_road.png`** zeigt Schneeflocken. Das ist in Ordnung, weil es nach diesem Plan an `s01_road_6` wandert
  („The first snow comes“). Vorne steht dann `01_road_frost.png`.
- **`04_house.png`** zeigt warmes Licht in einem Fenster. Der Text sagt aber, dass niemand da ist und der Ofen
  kalt ist („The ash in the stove is cold“); das Feuer macht man erst in `s04_house_4` selbst. Das Licht
  legt nahe, dass jemand zu Hause ist. **Erledigt:** Fenster, offene Tür und der Lichtfleck auf dem Schnee
  davor sind im PNG mit Farben der Palette abgedunkelt; sonst ist das Bild unverändert. Wer es lieber neu
  erzeugt, nimmt den bisherigen Prompt und ersetzt „warm orange firelight glows in one window“ durch „all
  windows are dark“.

## Bewusst ohne eigenes Bild

- **Der Moment, in dem der Hund stirbt** (`s10_mast_death`, `s10_ford_death`): Der Text und der leere Fluss
  reichen. Ein Bild vom Unglück wäre härter, als die Studie es braucht.
- **Der Flur in der Siedlung** (`s05_estate_6a`): „smells of something you do not want to name“. Das soll
  ungesagt bleiben.
- **Der Sturz in den Keller und das Blut** (`s06_market_3`, `s06_market_4`): Das Supermarkt-Bild genügt.
- **Die erfolgreiche Überquerung** (`s10_mast_live`, `s10_ford_live`): Danach folgt gleich das Haus mit
  Hund.

## Übersicht

| Kapitel | Szenen | Vorhanden | Neu (fett = wichtig) |
| --- | --- | --- | --- |
| Strasse | 9 | `01_road.png` (wandert an `s01_road_6`) | **`01_road_frost.png`**, `01_sign.png` |
| Tankstelle | 4 | `02_station.png` | `02_shop.png`, `02_bowl.png` |
| Bus | 11 | `03_bus.png`, `03_bus_dog.png` | **`03_bus_seat.png`** |
| Strasse Nachmittag | 3 | – | **`03_way_1.png`** |
| Haus am Abend | 9 | `04_house.png` | **`04_kitchen.png`** |
| Siedlung | 9 | `05_estate.png` (wandert an `s05_estate_3`) | **`05_snow_run.png`**, **`05_way_2.png`** |
| Supermarkt | 9 | `06_market.png` | – |
| Bauernhof | 14 | `07_barn.png` | `07_barn_inside.png`, **`07_hollows.png`**, **`07_way_3.png`** |
| Unterführung | 6 | `08_underpass.png` | **`08_wall.png`**, **`08_way_4.png`** |
| Lagerhalle | 6 | `09_warehouse.png` | – |
| Fluss | 12 | `10_river.png` | **`10_river_empty.png`**, **`10_way_alone.png`** |
| Haus am Ende | 8 | `11_house_with.png`, `11_house_without.png` | `11_stove_with.png`, `11_stove_without.png` |

Mit allen Bildern sind es 13 vorhandene und 18 neue, also 31. Nur die fett markierten sind 12 neue,
zusammen 25. Das Bild wechselt dann etwa alle drei bis vier Szenen.

## Checkliste

Abhaken, sobald die Datei mit dem endgültigen Namen in `public/img/` liegt. Fett = wichtig.

Stand: alle 18 erzeugt und in `story.json` eingetragen. Einstellungen in Retro Diffusion: RD Pro, Stil
„Default“, 160 × 90, Palette aus `06_market.png` (die 16 Farben aller Bilder), für alle dieselbe Seed-Zahl.
Referenzbilder nur, wo derselbe Ort gezeigt wird (`03_bus_seat` mit `03_bus`, `01_road_frost` mit `01_road`,
`02_shop` und `02_bowl` mit `02_station`, `11_stove_with` mit `11_stove_without`); sonst übernimmt die KI
das Referenzbild fast unverändert. `10_river_empty.png` ist aus `10_river.png` retuschiert. Zusätzlich zum
Plan zeigt `s03_bus_8b` (man geht ohne den Hund los) wieder `03_bus.png` statt des Hundes auf dem Sitz.

- [x] **`01_road_frost.png`**
- [x] `01_sign.png`
- [x] `02_shop.png`
- [x] `02_bowl.png`
- [x] **`03_bus_seat.png`**
- [x] **`03_way_1.png`**
- [x] **`04_kitchen.png`**
- [x] **`05_snow_run.png`**
- [x] **`05_way_2.png`**
- [x] `07_barn_inside.png`
- [x] **`07_hollows.png`**
- [x] **`07_way_3.png`**
- [x] **`08_wall.png`**
- [x] **`08_way_4.png`**
- [x] **`10_river_empty.png`**
- [x] **`10_way_alone.png`**
- [x] `11_stove_with.png`
- [x] `11_stove_without.png`

## Einbau

1. Die Dateien mit genau diesen Namen nach `public/img/` legen. Danach stehen sie im Editor in der Bildauswahl.
2. Im Editor bei der genannten Szene unter „Bild“ die Datei wählen. `01_road.png` und `05_estate.png`
   wandern dabei an ihre neue Szene.
3. Vor dem Bearbeiten im Editor `story.json` neu laden, sonst arbeitet der Editor mit einem älteren Entwurf.

Oder die Dateien ablegen und Claude bitten, sie nach diesem Plan einzutragen.
