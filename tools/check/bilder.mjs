// Prüft story.json gegen den Bildordner public/img/:
// jedes "image" (Szene und Textbaustein) und "imageReturn" (Szene) existiert, jede Datei im Ordner kommt vor,
// und das Titelbild (meta.titleImage) existiert.
// Aufruf: npm run check:bilder
import { existsSync, readFileSync, readdirSync } from "node:fs";

const story = JSON.parse(readFileSync("public/story.json", "utf8"));
const used = new Set();
for (const scene of story.scenes) {
  if (scene.image) used.add(scene.image);
  if (scene.imageReturn) used.add(scene.imageReturn);
  for (const block of scene.text ?? []) if (block.image) used.add(block.image);
}
const files = new Set(readdirSync("public/img").map((f) => "img/" + f));

const missing = [...used].filter((f) => !files.has(f)).sort();
const unused = [...files].filter((f) => !used.has(f)).sort();

console.log(`story.json nennt ${used.size} Bilder, im Ordner liegen ${files.size} Dateien.`);
if (missing.length) console.log("FEHLT im Ordner:\n  " + missing.join("\n  "));
if (unused.length) console.log("NICHT in story.json:\n  " + unused.join("\n  "));
let titleMissing = false;
if (story.meta.titleImage) {
  titleMissing = !existsSync("public/" + story.meta.titleImage);
  console.log(`Titelbild ${story.meta.titleImage}: ${titleMissing ? "FEHLT" : "vorhanden"}.`);
}
if (missing.length || unused.length || titleMissing) process.exit(1);
console.log("OK: alles passt.");
