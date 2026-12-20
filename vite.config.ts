import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";

const IMG_EXT = /\.(png|jpe?g|gif|webp)$/i;

function listImages(): string[] {
  try {
    return readdirSync(resolve(process.cwd(), "public/img"))
      .filter((name) => IMG_EXT.test(name))
      .sort();
  } catch {
    return [];
  }
}

/**
 * Stellt die Dateiliste aus public/img unter img/images.json bereit,
 * damit der Editor die Bilder als Auswahl mit Vorschau zeigen kann:
 * im Dev-Server live, im Build als erzeugte Datei.
 */
function imageListPlugin(): Plugin {
  return {
    name: "image-list",
    configureServer(server) {
      server.middlewares.use("/img/images.json", (_req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(listImages()));
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "img/images.json",
        source: JSON.stringify(listImages()),
      });
    },
  };
}

// Relative Pfade, damit der Build auch auf itch.io (Unterordner) funktioniert.
// Für GitHub Pages setzt der Workflow PAGES_BASE auf den Repository-Namen ("/verlust-textadventure/").
export default defineConfig({
  plugins: [react(), imageListPlugin()],
  base: process.env.PAGES_BASE || "./",
});
