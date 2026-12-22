import { useEffect, useMemo, useRef, useState } from "react";
import type { Scene, Story } from "../types";

/** Grösse der Bildfläche im Player. */
export interface Frame {
  /** CSS-Pixel */
  width: number;
  height: number;
  /** Ganzzahliger Faktor in Geräte-Pixeln, oder null, wenn das Bild nicht einmal 1:1 passt. */
  scale: number | null;
  /** Schmales Fenster (Handy): Bild ohne Seitenrand, Text über die ganze Breite. */
  narrow: boolean;
  /** Höhe von Bild plus längster Szene (CSS-Pixel), falls gemessen: der Spielbereich bleibt so hoch,
   *  damit das Bild in der Röhre nicht von Szene zu Szene springt. */
  blockHeight?: number;
}

/** Unter dieser Fensterbreite (CSS-Pixel) gilt das Layout für schmale Bildschirme (siehe styles.css). */
export const NARROW_BELOW = 600;

/** Höchstens so breit wird das Bild (CSS-Pixel). */
export const MAX_IMAGE_WIDTH = 960;
/** Anteil der Fensterhöhe, den das Bild höchstens einnimmt. */
export const IMAGE_HEIGHT_SHARE = 0.62;
/** Passt selbst das kleinste Bild nicht zur längsten Szene, bekommt das Bild höchstens diesen Anteil. */
const FALLBACK_HEIGHT_SHARE = 0.4;
/** Seitenränder des Players links und rechts zusammen (CSS-Pixel). */
const GUTTER = 32;
/** Abstand des Players oben und unten zusammen (CSS-Pixel, .player in styles.css). */
const VERTICAL_PADDING = 24;

export interface Viewport {
  w: number;
  h: number;
  dpr: number;
  /** Schmales Fenster; nach der Fensterbreite, nicht nach der Fläche im Röhrenrahmen. */
  narrow?: boolean;
}

/**
 * Wählt den grössten ganzzahligen Vergrösserungsfaktor, bei dem
 * - das Bild in die verfügbare Breite und in den Höhenanteil passt und
 * - Bild plus die längste Szene der Geschichte (Text und Knöpfe) auf einen Bildschirm passen.
 * Gerechnet wird in Geräte-Pixeln: bei 125 % oder 150 % Windows-Skalierung landet jeder
 * Bildpixel trotzdem auf gleich vielen Bildschirmpunkten. Der Faktor hängt nur vom Fenster
 * und von der Geschichte ab, die Bildgrösse springt also nicht von Szene zu Szene.
 */
export function frameSize(
  nativeW: number,
  nativeH: number,
  vp: Viewport,
  tallestBody?: (imageWidth: number) => number,
): Frame {
  const narrow = vp.narrow ?? vp.w < NARROW_BELOW;
  const availW = Math.max(1, Math.min(MAX_IMAGE_WIDTH, vp.w - (narrow ? 0 : GUTTER)));
  const availH = Math.max(1, vp.h * IMAGE_HEIGHT_SHARE);
  const kMax = Math.floor(Math.min((availW * vp.dpr) / nativeW, (availH * vp.dpr) / nativeH));
  if (kMax < 1) {
    // Sehr grosses Bild oder sehr kleines Fenster: fliessend verkleinern statt abschneiden.
    const width = Math.min(availW, (availH * nativeW) / nativeH);
    return { width, height: (width * nativeH) / nativeW, scale: null, narrow };
  }
  const at = (k: number): Frame => ({
    width: (k * nativeW) / vp.dpr,
    height: (k * nativeH) / vp.dpr,
    scale: k,
    narrow,
  });
  if (!tallestBody) return at(kMax);
  for (let k = kMax; k >= 1; k--) {
    const f = at(k);
    const block = f.height + tallestBody(f.width) + VERTICAL_PADDING;
    if (block <= vp.h) return { ...f, blockHeight: block };
  }
  const kFallback = Math.floor((vp.h * FALLBACK_HEIGHT_SHARE * vp.dpr) / nativeH);
  return at(Math.max(1, Math.min(kMax, kFallback)));
}

/**
 * Höhe des längsten Szenentexts samt Knöpfen bei gegebener Bildbreite, gemessen mit
 * denselben CSS-Klassen wie im Spiel. Bedingte Bausteine: nur der längste einer Szene
 * zählt mit (meist schliessen sie sich gegenseitig aus). Variablen zählen als 8 Zeichen.
 * In der Checkpoint-Szene zählt die Meldung meta.checkpointMessage mit (steht dort über dem Text).
 */
export function measureTallestScene(
  scenes: Scene[],
  width: number,
  narrow = false,
  checkpointNote?: string,
): number {
  // Hülle wie im Spiel, damit die Regeln für schmale Bildschirme (Abstände, Knopfhöhe) greifen.
  const wrap = document.createElement("div");
  wrap.className = "crt-type" + (narrow ? " player-narrow" : "");
  Object.assign(wrap.style, {
    position: "absolute",
    visibility: "hidden",
    pointerEvents: "none",
    left: "0",
    top: "0",
    width: `${width}px`,
  });
  const body = document.createElement("div");
  body.className = "scene-body";
  wrap.append(body);
  const note = document.createElement("p");
  note.className = "checkpoint-note";
  note.textContent = checkpointNote ?? "";
  const text = document.createElement("p");
  text.className = "scene-text";
  const choices = document.createElement("div");
  choices.className = "choices";
  body.append(note, text, choices);
  document.body.append(wrap);
  let tallest = 0;
  for (const scene of scenes) {
    const conditional = scene.text
      .filter((b) => b.if && b.say)
      .sort((a, b) => (b.say?.length ?? 0) - (a.say?.length ?? 0))[0];
    note.style.display = scene.checkpoint && checkpointNote ? "" : "none";
    text.replaceChildren();
    for (const block of scene.text) {
      if (block.if && block !== conditional) continue;
      if (block.say) text.append(block.say.replace(/\{[^}]+\}/g, "XXXXXXXX"));
      if (block.choose) text.append(block.options?.join(" / ") ?? "");
      if (block.input !== undefined) {
        const input = document.createElement("input");
        input.className = "inline-input";
        text.append(input);
      }
    }
    choices.replaceChildren(
      ...scene.choices.map((choice, i) => {
        const button = document.createElement("button");
        button.className = "choice-button";
        const key = document.createElement("span");
        key.className = "choice-key";
        key.textContent = String(i + 1);
        button.append(key, choice.label.replace(/\{[^}]+\}/g, "XXXXXXXX"));
        return button;
      }),
    );
    tallest = Math.max(tallest, body.getBoundingClientRect().height);
  }
  wrap.remove();
  return tallest;
}

/**
 * Röhrenfernseher-Rahmen (styles.css, .crt und .crt-screen): Gehäuse plus Innenabstand des
 * Bildschirms, je Seite in CSS-Pixeln. Muss zu --crt-bezel + --crt-pad passen.
 */
export const CRT_INSET = 36;
export const CRT_INSET_NARROW = 10;

function readViewport(): Viewport {
  const w = window.innerWidth;
  const inset = w < NARROW_BELOW ? CRT_INSET_NARROW : CRT_INSET;
  return {
    w: Math.max(1, w - 2 * inset),
    h: Math.max(1, window.innerHeight - 2 * inset),
    dpr: window.devicePixelRatio || 1,
    narrow: w < NARROW_BELOW,
  };
}

/**
 * Browser-Zoom: Die Schrift wächst mit dem Zoom (CSS-Pixel bleiben gleich, werden aber grösser).
 * Damit das Bild mitwächst, wird die Grösse so gewählt, als stünde der Zoom noch wie beim Laden
 * der Seite (`baseDpr`): die Bildbreite in CSS-Pixeln bleibt dann beim Zoomen gleich. Der Faktor
 * wird danach wieder auf ganze Geräte-Pixel gerundet, damit die Pixel scharf bleiben. Breiter als
 * das Fenster wird das Bild nicht; ist es mit Text höher als das Fenster, wird gescrollt.
 */
export function zoomedFrame(
  nativeW: number,
  nativeH: number,
  vp: Viewport,
  baseDpr: number,
  tallestBody?: (imageWidth: number) => number,
): Frame {
  const zoom = vp.dpr / baseDpr;
  if (Math.abs(zoom - 1) < 0.01) return frameSize(nativeW, nativeH, vp, tallestBody);
  const narrow = vp.narrow ?? vp.w < NARROW_BELOW;
  // Fenster in den CSS-Pixeln des Zooms beim Laden.
  const base = frameSize(
    nativeW,
    nativeH,
    { w: vp.w * zoom, h: vp.h * zoom, dpr: baseDpr, narrow },
    tallestBody,
  );
  const availW = Math.max(1, vp.w - (narrow ? 0 : GUTTER));
  let f: Frame;
  if (base.scale === null) {
    const width = Math.min(base.width, availW);
    f = { width, height: (width * nativeH) / nativeW, scale: null, narrow };
  } else {
    const kFit = Math.floor((availW * vp.dpr) / nativeW);
    const k = Math.max(1, Math.min(Math.round((base.width * vp.dpr) / nativeW), kFit));
    f = { width: (k * nativeW) / vp.dpr, height: (k * nativeH) / vp.dpr, scale: k, narrow };
  }
  if (tallestBody) f.blockHeight = f.height + tallestBody(f.width) + VERTICAL_PADDING;
  return f;
}

/** Bildfläche passend zu Fenster und Geschichte; rechnet bei Grössen- oder Zoomänderung neu. */
export function usePixelFrame(nativeW: number, nativeH: number, story: Story): Frame {
  const [vp, setVp] = useState<Viewport>(readViewport);
  // Zoom beim Laden der Seite: Bezugsgrösse für zoomedFrame.
  const [baseDpr] = useState(() => window.devicePixelRatio || 1);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    const update = () =>
      setVp((prev) => {
        const next = readViewport();
        return prev.w === next.w && prev.h === next.h && prev.dpr === next.dpr && prev.narrow === next.narrow ? prev : next;
      });
    // resize deckt Fenstergrösse und Browser-Zoom ab; der ResizeObserver zusätzlich Fälle,
    // in denen sich der sichtbare Bereich ohne resize-Ereignis ändert.
    window.addEventListener("resize", update);
    const observer = new ResizeObserver(update);
    observer.observe(document.documentElement);
    void document.fonts?.ready.then(() => setFontsReady(true));
    return () => {
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }, []);

  // Gemessene Höhen je Bildbreite; neu, wenn sich Geschichte oder Schriften ändern.
  const cache = useRef(new Map<number, number>());
  useMemo(() => cache.current.clear(), [story, fontsReady]);

  return useMemo(
    () =>
      zoomedFrame(nativeW, nativeH, vp, baseDpr, (imageWidth) => {
        // Auf schmalen Bildschirmen läuft der Text über die ganze Breite, nicht nur unter dem Bild.
        const narrow = vp.narrow ?? vp.w < NARROW_BELOW;
        const width = narrow ? vp.w : imageWidth;
        const key = Math.round(width) * (narrow ? -1 : 1);
        let h = cache.current.get(key);
        if (h === undefined) {
          h = measureTallestScene(story.scenes, width, narrow, story.meta.checkpointMessage);
          cache.current.set(key, h);
        }
        return h;
      }),
    [nativeW, nativeH, vp, baseDpr, story, fontsReady],
  );
}

/** Erstes Bild der Geschichte, um die Bildgrösse schon vor der ersten Szene zu kennen. */
export function firstImage(story: Story): string | null {
  for (const scene of story.scenes) {
    if (scene.image) return scene.image;
    for (const block of scene.text) if (block.image) return block.image;
  }
  return null;
}

const preloaded = new Set<string>();

/** Lädt Bilder im Hintergrund vor, damit beim Szenenwechsel nichts aufblitzt. */
export function preloadImages(files: (string | null | undefined)[]): void {
  for (const file of files) {
    if (!file || preloaded.has(file)) continue;
    preloaded.add(file);
    const img = new Image();
    img.src = file;
  }
}
