// Prüft story.json gegen den Bildordner public/img/:
// jedes "image" (Szene und Textbaustein) existiert, jede Datei im Ordner kommt vor.
// Aufruf: npm run check:bilder
import { readFileSync, readdirSync } from "node:fs";

const story = JSON.parse(readFileSync("public/story.json", "utf8"));
const used = new Set();
for (const scene of story.scenes) {
  if (scene.image) used.add(scene.image);
  for (const block of scene.text ?? []) if (block.image) used.add(block.image);
}
const files = new Set(readdirSync("public/img").map((f) => "img/" + f));

const missing = [...used].filter((f) => !files.has(f)).sort();
const unused = [...files].filter((f) => !used.has(f)).sort();

console.log(`story.json nennt ${used.size} Bilder, im Ordner liegen ${files.size} Dateien.`);
if (missing.length) console.log("FEHLT im Ordner:\n  " + missing.join("\n  "));
if (unused.length) console.log("NICHT in story.json:\n  " + unused.join("\n  "));
if (missing.length || unused.length) process.exit(1);
console.log("OK: alles passt.");
