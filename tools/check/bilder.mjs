// Prüft story.json gegen den Bildordner public/img/:
// jedes "image" (Szene, Textbaustein, Frage im Fragebogen) und "imageReturn" (Szene) existiert, und das
// Titelbild (meta.titleImage) existiert. Dateien, die nirgends vorkommen, werden nur genannt (kein Fehler).
// Aufruf: npm run check:bilder
import { existsSync, readFileSync, readdirSync } from "node:fs";

const story = JSON.parse(readFileSync("public/story.json", "utf8"));
const used = new Set();
for (const scene of story.scenes) {
  if (scene.image) used.add(scene.image);
  if (scene.imageReturn) used.add(scene.imageReturn);
  for (const block of scene.text ?? []) if (block.image) used.add(block.image);
}
for (const page of story.meta.questionnaire?.pages ?? []) for (const item of page.items) if (item.image) used.add(item.image);
const files = new Set(readdirSync("public/img").map((f) => "img/" + f));

const missing = [...used].filter((f) => !files.has(f)).sort();
const unused = [...files].filter((f) => !used.has(f)).sort();

console.log(`story.json nennt ${used.size} Bilder, im Ordner liegen ${files.size} Dateien.`);
if (missing.length) console.log("FEHLT im Ordner:\n  " + missing.join("\n  "));
if (unused.length) console.log("Hinweis, nicht in story.json verwendet:\n  " + unused.join("\n  "));
let titleMissing = false;
if (story.meta.titleImage) {
  titleMissing = !existsSync("public/" + story.meta.titleImage);
  console.log(`Titelbild ${story.meta.titleImage}: ${titleMissing ? "FEHLT" : "vorhanden"}.`);
}
if (missing.length || titleMissing) process.exit(1);
console.log("OK: alle genannten Bilder sind da.");
