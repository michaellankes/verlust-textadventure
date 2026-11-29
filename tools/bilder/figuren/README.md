# Figur und Hund als Einzelsprites

Figur nach Entwurf 4 (dunkler Wollmantel, Kapuze über Mütze, Deckenrolle auf dem Rücken, Stiefel, helles
Gesicht ohne Augen, Nase und Mund) und Hund nach Entwurf 2 (schlanker Mischling, Stehohren, dunklerer
Sattel, helle Schnauze). Erzeugt mit Retro Diffusion (RD Pro, Stil „Default“, Palette aus `06_market.png`,
Hintergrund entfernt, Entwurf als Referenzbild). Die Farben sind danach an die Entwürfe angeglichen (Farbtausch
innerhalb der Palette, kein Pixel verschoben): Mantel braun, Hund grau-beige mit dunklem Sattel. Der Umriss
ist bei allen Sprites 1 Pixel breit und hat überall dieselbe Farbe (`001418`).

**Jede Datei hat schon ihre endgültige Grösse: 1 Pixel im Sprite = 1 Pixel im 160 × 90-Hintergrund.**
Nicht skalieren. Jede Grösse ist eigens in dieser Pixelhöhe erzeugt worden, nicht verkleinert. Erlaubt ist
nur Spiegeln (alle schauen nach rechts) und Verschieben um ganze Pixel. Alle Pixel sind voll deckend oder
voll durchsichtig, alle Farben stammen aus der 16er-Palette der Hintergründe.

[`uebersicht.png`](uebersicht.png) zeigt alles dreifach vergrössert, von oben nach unten: fern, mittel
(Figur, Hund), gross (Figur, Hund), nah (Figur, Hund).

## Grössen

Figur und Hund aus demselben Ordner passen im Grössenverhältnis zusammen (stehende Figur gut doppelt so
hoch wie der stehende Hund mit Ohren).

| Ordner | Figur stehend | Hund | Wofür |
| --- | --- | --- | --- |
| `1_fern` | 18 px | – | Figur weit hinten, allein |
| `2_mittel` | 22–26 px | 11–12 px | Normalfall draussen |
| `3_gross` | 32–40 px | 13–15 px | etwas näher, Innenräume |
| `4_nah` | 39–44 px | 15–19 px | ganz nah an der Kamera |

Für `1_fern` gibt es keinen Hund: Retro Diffusion erzeugt keinen Hund unter etwa 11 Pixeln (die Leinwand
ist mindestens 12 Pixel hoch), und ein 11-Pixel-Hund wäre neben einer 18-Pixel-Figur viel zu gross.
Wenn beide weit weg sein sollen, `2_mittel` nehmen.

Kleine Abweichungen innerhalb eines Ordners: In `2_mittel` sind `geht_seitlich`, `steht_seitlich` und
`steht_hinten` 22 Pixel hoch, die übrigen stehenden Posen 24 bis 26. In einem Bild nebeneinander nicht
mischen.

In `3_gross` sind Gehen, Stehen und von hinten 39–40 Pixel hoch, die drei Stehvarianten 32–36 (gesenkter
Kopf am kleinsten).

Retro Diffusion füllt die Leinwand fast ganz aus. Wo Ohrspitzen genau am oberen Rand lagen und dort das
Umrisspixel fehlte, ist es von Hand ergänzt (eine Pixelreihe, nur Umrissfarbe).

Eingerollt (schlafend) gibt es nur in `3_gross` und `4_nah`: kleiner als 12 Pixel erzeugt Retro Diffusion
ihn nicht, und in `2_mittel` wäre er dann so hoch wie der stehende Hund.

## Posen

Figur: `geht_weg` (von hinten), `geht_seitlich`, `geht_her` (von vorn), `steht_seitlich`, `steht_hinten`,
`steht_seitlich_haende_taschen`, `steht_seitlich_kopf_gesenkt`, `steht_seitlich_blick_weit` (drei Varianten
seitlich stehend),
`trinkt` (aus der Flasche), `greift_runter` (Hand zum Kopf des Hundes), `hockt`, `sitzt` (Knie hoch),
`sitzt_hinten`.

Hund: `geht`, `trabt`, `rennt`, `steht`, `sitzt`, `sitzt_schaut_hoch`, `liegt`, `liegt_kopf_hoch`,
`vorn`, `hinten`, `schnueffelt`, `eingerollt` (schläft), `mit_handschuh`, `pfote_hoch`.

Nicht jede Pose gibt es in jeder Grösse:

| Pose | fern | mittel | gross | nah |
| --- | --- | --- | --- | --- |
| figur_geht_weg | x | x | | x |
| figur_geht_seitlich | x | x | x | x |
| figur_geht_her | x | x | | x |
| figur_steht_seitlich | | x | x | |
| figur_steht_seitlich_haende_taschen, _kopf_gesenkt, _blick_weit | x | x | x | x |
| figur_steht_hinten | | x | x | x |
| figur_trinkt | | x | | x |
| figur_greift_runter | | x | | x |
| figur_hockt | x | x | | x |
| figur_sitzt | x | x | | x |
| figur_sitzt_hinten | x | x | | x |
| hund_geht, hund_trabt, hund_rennt | | x | x | x |
| hund_steht | | x | | |
| hund_sitzt | | x | x | x |
| hund_sitzt_schaut_hoch | | x | x | x |
| hund_liegt | | x | x | x |
| hund_liegt_kopf_hoch | | | | x |
| hund_vorn, hund_hinten, hund_schnueffelt | | x | x | x |
| hund_eingerollt | | | x (2) | x |
| hund_mit_handschuh | | x | x | x |
| hund_pfote_hoch | | x | x | |

Fehlt eine Pose in einer Grösse, wird sie in Retro Diffusion in dieser Grösse neu erzeugt (Referenzbild
Entwurf 4 bzw. 2, Leinwand etwa dreimal so breit und 4 bis 6 Pixel höher als die Zielhöhe), nicht aus
einer anderen Grösse umgerechnet.

## Einsetzen

Die Fussunterkante des Sprites auf den Boden der Szene setzen. In hellem Schnee genügt das; in dunklen
Szenen (Scheune, Lagerhalle, Nacht) verschwimmen die dunklen Mäntel mit dem Hintergrund, dort hilft ein
heller Rand oder ein Lichtfleck dahinter.

## Welcher Text zu welchem Bild gehört

Bei laufendem Dev-Server (`npm run dev`) zeigt
<http://localhost:5173/tools/bilder/figuren/platzierung.html> für jedes Szenenbild alle Szenen, in denen
es zu sehen ist (mit allen bedingten Textstellen, direkt aus `public/story.json`), dazu einen
Platzierungsvorschlag als Vorschau mit Sprite, Ebenenposition links oben, Fusslinie und Spiegelung.
Die Vorschläge stehen in [`platzierung.json`](platzierung.json) und lassen sich dort ändern; die Seite
zeigt den Stand nach dem Neuladen. Die Mausposition über dem Bild wird in Bildpixeln angezeigt.

Als PDF zum Nachschlagen in Photoshop: [`platzierung.pdf`](platzierung.pdf) (A4 quer, ein Bild pro Seite, mit
Raster alle 10 Pixel). Neu erzeugen, wenn sich Geschichte oder Vorschläge ändern: Seite mit `?druck` öffnen
(<http://localhost:5173/tools/bilder/figuren/platzierung.html?druck>, schaltet das Raster ein) und im
Browser als PDF drucken (A4 quer, ohne Kopf- und Fusszeilen).
