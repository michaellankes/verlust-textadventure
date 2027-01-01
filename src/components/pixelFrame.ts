import { useEffect, useMemo, useRef, useState } from "react";
import type { Condition, Scene, Story, Vars } from "../types";
import { checkCondition } from "../engine";

/** Grösse der Bildfläche im Player. */
export interface Frame {
  /** CSS-Pixel */
  width: number;
  height: number;
  /** Ganzzahliger Faktor in Geräte-Pixeln, oder null, wenn das Bild nicht einmal 1:1 passt. */
  scale: number | null;
  /** Schmales Fenster (Handy): Bild ohne Seitenrand, Text über die ganze Breite. */
  narrow: boolean;
  /** Breite von Bild und Text zusammen (CSS-Pixel): der Text ist breiter als ein kleines Bild. */
  columnWidth: number;
  /** Schriftgrösse der Szene (CSS-Pixel). */
  fontSize: number;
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
/** So breit wird die Textspalte mindestens, auch wenn das Bild schmaler ist (CSS-Pixel). */
export const TEXT_WIDTH = 800;
/** Schriftgrössen der Szene (CSS-Pixel): die erste ist die normale (.crt-type in styles.css). */
export const FONT_SIZES = [25, 22, 20];
export const FONT_SIZES_NARROW = [22, 20];
/** Kleiner als dieser Anteil der Fensterhöhe soll das Bild nicht werden; vorher wird die Schrift kleiner. */
const GOOD_HEIGHT_SHARE = 0.35;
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
  /** Ganzes Fenster samt Gehäuse (für die Rechnung beim Zoomen). */
  window?: { w: number; h: number };
}

/** Höhe der längsten Szene (Text und Knöpfe) bei dieser Spaltenbreite und Schriftgrösse. */
export type TallestBody = (columnWidth: number, fontSize: number) => number;

/** Breite von Bild und Text: mindestens TEXT_WIDTH (sofern Platz ist), sonst so breit wie das Bild. */
function columnFor(imageWidth: number, vp: Viewport, narrow: boolean): number {
  return narrow ? vp.w : Math.max(imageWidth, Math.min(TEXT_WIDTH, vp.w - GUTTER));
}

/**
 * Wählt den grössten ganzzahligen Vergrösserungsfaktor, bei dem
 * - das Bild in die verfügbare Breite und in den Höhenanteil passt und
 * - Bild plus die längste Szene der Geschichte (Text und Knöpfe) auf einen Bildschirm passen.
 * Bliebe das Bild auf einem niedrigen Bildschirm dabei sehr klein (unter GOOD_HEIGHT_SHARE), wird
 * die Schrift eine Stufe kleiner (FONT_SIZES), damit Bild und Knöpfe zusammen Platz haben.
 * Gerechnet wird in Geräte-Pixeln: bei 125 % oder 150 % Windows-Skalierung landet jeder
 * Bildpixel trotzdem auf gleich vielen Bildschirmpunkten. Der Faktor hängt nur vom Fenster
 * und von der Geschichte ab, die Bildgrösse springt also nicht von Szene zu Szene.
 */
export function frameSize(
  nativeW: number,
  nativeH: number,
  vp: Viewport,
  tallestBody?: TallestBody,
): Frame {
  const narrow = vp.narrow ?? vp.w < NARROW_BELOW;
  const fonts = narrow ? FONT_SIZES_NARROW : FONT_SIZES;
  const availW = Math.max(1, Math.min(MAX_IMAGE_WIDTH, vp.w - (narrow ? 0 : GUTTER)));
  const availH = Math.max(1, vp.h * IMAGE_HEIGHT_SHARE);
  const kMax = Math.floor(Math.min((availW * vp.dpr) / nativeW, (availH * vp.dpr) / nativeH));
  if (kMax < 1) {
    // Sehr grosses Bild oder sehr kleines Fenster: fliessend verkleinern statt abschneiden.
    const width = Math.min(availW, (availH * nativeW) / nativeH);
    const columnWidth = columnFor(width, vp, narrow);
    return { width, height: (width * nativeH) / nativeW, scale: null, narrow, columnWidth, fontSize: fonts[0] };
  }
  const at = (k: number, fontSize: number): Frame => {
    const width = (k * nativeW) / vp.dpr;
    const height = (k * nativeH) / vp.dpr;
    return { width, height, scale: k, narrow, columnWidth: columnFor(width, vp, narrow), fontSize };
  };
  if (!tallestBody) return at(kMax, fonts[0]);
  let best: Frame | null = null;
  for (const fontSize of fonts) {
    for (let k = kMax; k >= 1; k--) {
      const f = at(k, fontSize);
      const blockHeight = f.height + tallestBody(f.columnWidth, fontSize) + VERTICAL_PADDING;
      if (blockHeight > vp.h) continue;
      if (!best || f.height > best.height) best = { ...f, blockHeight };
      break;
    }
    if (best && (best.scale === kMax || best.height >= vp.h * GOOD_HEIGHT_SHARE)) break;
  }
  if (best) return best;
  // Sehr niedriges Fenster: es wird gescrollt (mit Hinweis am unteren Rand, siehe App.tsx).
  const kFallback = Math.floor((vp.h * FALLBACK_HEIGHT_SHARE * vp.dpr) / nativeH);
  return at(Math.max(1, Math.min(kMax, kFallback)), fonts[fonts.length - 1]);
}

/**
 * Welche bedingten Bausteine einer Szene können zusammen sichtbar sein? Probiert für jede Variable
 * aus den Bedingungen alle Werte durch, bei denen sich etwas ändert, und liefert jede mögliche
 * Auswahl einmal (Auswahlen, die ganz in einer anderen stecken, fallen weg: sie sind nie höher).
 */
export function visibleBlockSets(blocks: { if?: Condition }[]): Set<number>[] {
  const values = new Map<string, Set<string | number>>();
  for (const { if: cond } of blocks) {
    for (const [name, expected] of Object.entries(cond ?? {})) {
      // " " steht für "irgendein anderer Wert".
      const set = values.get(name) ?? new Set<string | number>([" "]);
      if (typeof expected === "object") {
        const gte = expected.gte;
        const lte = expected.lte;
        if (gte !== undefined) set.add(gte).add(gte - 1);
        if (lte !== undefined) set.add(lte).add(lte + 1);
      } else {
        set.add(expected);
      }
      values.set(name, set);
    }
  }
  let states: Vars[] = [{}];
  for (const [name, set] of values) {
    states = states.flatMap((s) => [...set].map((v) => ({ ...s, [name]: v })));
    // Zu viele Kombinationen: vorsichtshalber alle Bausteine zusammen zählen.
    if (states.length > 5000) return [new Set(blocks.map((_, i) => i))];
  }
  const sets = new Map<string, Set<number>>();
  for (const vars of states) {
    const shown = blocks.flatMap((b, i) => (checkCondition(b.if, vars) ? [i] : []));
    sets.set(shown.join(), new Set(shown));
  }
  const all = [...sets.values()];
  return all.filter((a) => !all.some((b) => b.size > a.size && [...a].every((i) => b.has(i))));
}

/**
 * Höhe des längsten Szenentexts samt Knöpfen bei gegebener Spaltenbreite und Schrift, gemessen mit
 * denselben CSS-Klassen wie im Spiel. Bedingte Bausteine zählen so zusammen, wie sie zusammen
 * sichtbar sein können (visibleBlockSets). Variablen zählen als 8 Zeichen.
 * In der Checkpoint-Szene zählt die Meldung meta.checkpointMessage mit (steht dort über dem Text), in der
 * Szene mit promptAfter der Hinweis meta.returnAvailableMessage (in allen Versionen gleich gerechnet).
 */
export function measureTallestScene(
  scenes: Scene[],
  width: number,
  narrow = false,
  checkpointNote?: string,
  returnNote?: string,
  fontSize?: number,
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
    fontSize: fontSize ? `${fontSize}px` : "",
  });
  const body = document.createElement("div");
  body.className = "scene-body";
  wrap.append(body);
  const note = document.createElement("p");
  note.className = "checkpoint-note";
  const text = document.createElement("p");
  text.className = "scene-text";
  const choices = document.createElement("div");
  choices.className = "choices";
  body.append(note, text, choices);
  document.body.append(wrap);
  let tallest = 0;
  for (const scene of scenes) {
    const noteText = (scene.checkpoint && checkpointNote) || (scene.promptAfter && returnNote) || "";
    note.textContent = noteText;
    note.style.display = noteText ? "" : "none";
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
    for (const shown of visibleBlockSets(scene.text)) {
      text.replaceChildren();
      scene.text.forEach((block, i) => {
        if (!shown.has(i)) return;
        if (block.say) text.append(block.say.replace(/\{[^}]+\}/g, "XXXXXXXX"));
        if (block.choose) text.append(block.options?.join(" / ") ?? "");
        if (block.input !== undefined) {
          const input = document.createElement("input");
          input.className = "inline-input";
          text.append(input);
        }
      });
      tallest = Math.max(tallest, body.getBoundingClientRect().height);
    }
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
/** Niedriges Fenster (unter LOW_BELOW CSS-Pixel hoch): schmaleres Gehäuse, damit das Bild grösser bleibt. */
export const CRT_INSET_LOW = 20;
export const LOW_BELOW = 700;

/** Fläche in der Röhre für ein Fenster dieser Grösse (CSS-Pixel). */
export function viewportFor(w: number, h: number, dpr: number): Viewport {
  const narrow = w < NARROW_BELOW;
  const inset = narrow ? CRT_INSET_NARROW : h < LOW_BELOW ? CRT_INSET_LOW : CRT_INSET;
  return {
    w: Math.max(1, w - 2 * inset),
    h: Math.max(1, h - 2 * inset),
    dpr,
    narrow,
    window: { w, h },
  };
}

function readViewport(): Viewport {
  return viewportFor(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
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
  tallestBody?: TallestBody,
): Frame {
  const zoom = vp.dpr / baseDpr;
  if (Math.abs(zoom - 1) < 0.01) return frameSize(nativeW, nativeH, vp, tallestBody);
  const narrow = vp.narrow ?? vp.w < NARROW_BELOW;
  // Fenster in den CSS-Pixeln des Zooms beim Laden, mit dem Gehäuse von damals. Fenstermasse sind auf
  // ganze Pixel gerundet, deshalb 2 px Spielraum: das Bild soll beim Zoomen keine Stufe verlieren.
  const win = vp.window ?? { w: vp.w, h: vp.h };
  const loaded = viewportFor(win.w * zoom, win.h * zoom + 2, baseDpr);
  const base = frameSize(nativeW, nativeH, { ...loaded, narrow }, tallestBody);
  const availW = Math.max(1, vp.w - (narrow ? 0 : GUTTER));
  let width = Math.min(base.width, availW);
  let scale: number | null = null;
  if (base.scale !== null) {
    const kFit = Math.floor((availW * vp.dpr) / nativeW);
    scale = Math.max(1, Math.min(Math.round((base.width * vp.dpr) / nativeW), kFit));
    width = (scale * nativeW) / vp.dpr;
  }
  const f: Frame = {
    width,
    height: (width * nativeH) / nativeW,
    scale,
    narrow,
    columnWidth: columnFor(width, vp, narrow),
    fontSize: base.fontSize,
  };
  if (tallestBody) f.blockHeight = f.height + tallestBody(f.columnWidth, f.fontSize) + VERTICAL_PADDING;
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

  // Gemessene Höhen je Spaltenbreite und Schrift; neu, wenn sich Geschichte oder Schriften ändern.
  const cache = useRef(new Map<string, number>());
  useMemo(() => cache.current.clear(), [story, fontsReady]);

  return useMemo(
    () =>
      zoomedFrame(nativeW, nativeH, vp, baseDpr, (width, fontSize) => {
        const narrow = vp.narrow ?? vp.w < NARROW_BELOW;
        const key = `${Math.round(width)}/${fontSize}/${narrow}`;
        let h = cache.current.get(key);
        if (h === undefined) {
          const { checkpointMessage, returnAvailableMessage } = story.meta;
          h = measureTallestScene(story.scenes, width, narrow, checkpointMessage, returnAvailableMessage, fontSize);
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
