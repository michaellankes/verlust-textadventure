import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative Pfade, damit der Build auch auf itch.io (Unterordner) funktioniert.
export default defineConfig({
  plugins: [react()],
  base: "./",
});
