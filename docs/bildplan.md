# Bildplan für „South“

Welche Bilder die Geschichte braucht, an welcher Stelle sie stehen und was sie zeigen. Grundlage ist der
Stand von `public/story.json` mit 100 Szenen und 13 vorhandenen Bildern.

Ein Bild bleibt im Spiel stehen, bis eine Szene oder ein Textbaustein ein neues setzt. Die Frage ist also
nicht, welche Szene ein Bild braucht, sondern wo das stehende Bild nicht mehr zum Text passt oder wo ein
neues Bild beim Hineinversetzen hilft.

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
   Hund am wichtigsten. Dafür die feste Beschreibung unten wörtlich in jede Anweisung übernehmen.
6. **Keine lesbare Schrift im Bild.** Zettel, Zeitung, Wandzeichnung und Schild bleiben unleserlich. Der Text
   sagt ausdrücklich, dass man sie nicht liest oder nicht lesen kann.
7. **Einheitlich machen:** jedes Bild im Editor unter „Bilder umrechnen“ auf 160 × 90 bringen, mit derselben
   festen Palette. So passen auch Bilder aus verschiedenen KI-Durchläufen zusammen.

## Feste Beschreibungen für die KI-Anweisungen

In jede Anweisung wörtlich übernehmen, damit Figur und Hund gleich bleiben. Englisch, weil die meisten
Bildmodelle damit verlässlicher arbeiten.

**Stil**

> Low-resolution pixel art landscape, 16:9, muted desaturated palette of grey-blue, olive and dusty rose,
> no pure black, no pure white, soft winter light, painterly horizontal clusters of pixels, no outlines,
> no text, no lettering.

**Figur**

> A lone small figure in a long dark hooded coat with a shoulder bag, seen from behind or from the side,
> face never visible, about one fifth of the image height.

**Hund**

> A thin medium-sized dog with a short plain brown coat, no collar, about half the height of the figure.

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

## Einbau

1. Die Dateien mit genau diesen Namen nach `public/img/` legen. Danach stehen sie im Editor in der Bildauswahl.
2. Im Editor bei der genannten Szene unter „Bild“ die Datei wählen. `01_road.png` und `05_estate.png`
   wandern dabei an ihre neue Szene.
3. Vor dem Bearbeiten im Editor `story.json` neu laden, sonst arbeitet der Editor mit einem älteren Entwurf.

Oder die Dateien ablegen und Claude bitten, sie nach diesem Plan einzutragen.
