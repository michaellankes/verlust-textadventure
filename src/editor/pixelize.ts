// Umrechner für Bilder im groben Pixel-Look: zuschneiden, verkleinern (Flächenmittel),
// Helligkeit/Kontrast/Sättigung anpassen, auf wenige Farben reduzieren, aufräumen.
// Alles läuft im Browser; Farben werden in OKLab verglichen, damit die Auswahl
// der nächsten Palettenfarbe dem Auge entspricht.

export type RGB = [number, number, number];

export interface PixelSettings {
  width: number;
  height: number;
  /** 1 = grösstmöglicher Ausschnitt, grösser = enger zugeschnitten */
  zoom: number;
  /** Lage des Ausschnitts, 0 bis 1 (0.5 = Mitte) */
  offsetX: number;
  offsetY: number;
  /** -100 bis 100, 0 = unverändert */
  brightness: number;
  /** Prozent, 100 = unverändert */
  contrast: number;
  /** Prozent, 100 = unverändert */
  saturation: number;
  paletteMode: "auto" | "fixed";
  /** Anzahl Farben der automatischen Palette */
  colors: number;
  /** Einzelne Pixel ohne gleichfarbigen Nachbarn entfernen */
  cleanup: boolean;
  /** Einpixelige Lücken in waagrechten Strichen schliessen */
  strokes: boolean;
}

export const DEFAULT_SETTINGS: PixelSettings = {
  width: 128,
  height: 72,
  zoom: 1,
  offsetX: 0.5,
  offsetY: 0.5,
  brightness: 0,
  contrast: 100,
  saturation: 80,
  paletteMode: "auto",
  colors: 24,
  cleanup: true,
  strokes: false,
};

export const SIZE_PRESETS: [number, number][] = [
  [96, 54],
  [128, 72],
  [160, 90],
];

// ------------------------------------------------------------------ Farbräume

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** Lineares RGB (0..1) nach OKLab. */
function linearToLab(r: number, g: number, b: number): RGB {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function labToRgb(L: number, a: number, b: number): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return lin.map((c) => Math.round(Math.min(1, Math.max(0, toSrgb(Math.min(1, Math.max(0, c))))) * 255)) as RGB;
}

export function rgbToLab([r, g, b]: RGB): RGB {
  return linearToLab(toLinear(r / 255), toLinear(g / 255), toLinear(b / 255));
}

// ------------------------------------------------------------------ Zuschnitt und Verkleinerung

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/** Grösster Ausschnitt im Seitenverhältnis des Ziels, verkleinert um `zoom`, verschoben per offset. */
export function cropRect(srcW: number, srcH: number, s: PixelSettings): CropRect {
  const aspect = s.width / s.height;
  let sw = srcW;
  let sh = srcW / aspect;
  if (sh > srcH) {
    sh = srcH;
    sw = srcH * aspect;
  }
  const zoom = Math.max(1, s.zoom);
  sw /= zoom;
  sh /= zoom;
  return {
    sx: (srcW - sw) * Math.min(1, Math.max(0, s.offsetX)),
    sy: (srcH - sh) * Math.min(1, Math.max(0, s.offsetY)),
    sw,
    sh,
  };
}

/**
 * Schneidet zu und verkleinert auf width × height. Jeder Zielpixel ist der Mittelwert
 * (in linearem Licht) eines k × k-Blocks; Ergebnis in OKLab, 3 Werte pro Pixel.
 */
export function downscale(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  s: PixelSettings,
): Float32Array {
  const { sx, sy, sw, sh } = cropRect(srcW, srcH, s);
  const w = s.width;
  const h = s.height;
  const k = Math.max(1, Math.min(8, Math.floor(Math.min(sw / w, sh / h))));
  const canvas = document.createElement("canvas");
  canvas.width = w * k;
  canvas.height = h * k;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

  const lut = new Float32Array(256);
  for (let i = 0; i < 256; i++) lut[i] = toLinear(i / 255);

  const out = new Float32Array(w * h * 3);
  const n = k * k;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let dy = 0; dy < k; dy++) {
        let i = ((y * k + dy) * canvas.width + x * k) * 4;
        for (let dx = 0; dx < k; dx++, i += 4) {
          r += lut[data[i]];
          g += lut[data[i + 1]];
          b += lut[data[i + 2]];
        }
      }
      const lab = linearToLab(r / n, g / n, b / n);
      out.set(lab, (y * w + x) * 3);
    }
  }
  return out;
}

/** Helligkeit, Kontrast (um mittleres Grau) und Sättigung, in OKLab. */
export function adjust(lab: Float32Array, s: PixelSettings): Float32Array {
  const out = new Float32Array(lab.length);
  const c = s.contrast / 100;
  const shift = (s.brightness / 100) * 0.3;
  const sat = s.saturation / 100;
  for (let i = 0; i < lab.length; i += 3) {
    out[i] = Math.min(1, Math.max(0, (lab[i] - 0.5) * c + 0.5 + shift));
    out[i + 1] = lab[i + 1] * sat;
    out[i + 2] = lab[i + 2] * sat;
  }
  return out;
}

// ------------------------------------------------------------------ Palette

function dist2(a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number): number {
  const d0 = a[i] - b[j];
  const d1 = a[i + 1] - b[j + 1];
  const d2 = a[i + 2] - b[j + 2];
  return d0 * d0 + d1 * d1 + d2 * d2;
}

/** Fester Zufall, damit dasselbe Bild immer dieselbe Palette ergibt. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** k-means (k-means++ Start) über alle Pixel in OKLab; Ergebnis nach Helligkeit sortiert. */
export function autoPalette(lab: Float32Array, count: number): RGB[] {
  const n = lab.length / 3;
  const k = Math.max(2, Math.min(count, n));
  const rand = seeded(1);
  const centers = new Float32Array(k * 3);
  const first = Math.floor(rand() * n) * 3;
  centers.set(lab.subarray(first, first + 3), 0);
  const nearest = new Float32Array(n).fill(Infinity);
  for (let c = 1; c < k; c++) {
    let sum = 0;
    for (let p = 0; p < n; p++) {
      const d = dist2(lab, p * 3, centers, (c - 1) * 3);
      if (d < nearest[p]) nearest[p] = d;
      sum += nearest[p];
    }
    let target = rand() * sum;
    let pick = n - 1;
    for (let p = 0; p < n; p++) {
      target -= nearest[p];
      if (target <= 0) {
        pick = p;
        break;
      }
    }
    centers.set(lab.subarray(pick * 3, pick * 3 + 3), c * 3);
  }

  const assign = new Int32Array(n);
  for (let iter = 0; iter < 15; iter++) {
    const sums = new Float64Array(k * 3);
    const counts = new Int32Array(k);
    let moved = false;
    for (let p = 0; p < n; p++) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = dist2(lab, p * 3, centers, c * 3);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      if (assign[p] !== best) moved = true;
      assign[p] = best;
      counts[best]++;
      sums[best * 3] += lab[p * 3];
      sums[best * 3 + 1] += lab[p * 3 + 1];
      sums[best * 3 + 2] += lab[p * 3 + 2];
    }
    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centers[c * 3] = sums[c * 3] / counts[c];
        centers[c * 3 + 1] = sums[c * 3 + 1] / counts[c];
        centers[c * 3 + 2] = sums[c * 3 + 2] / counts[c];
      }
    }
    if (!moved && iter > 0) break;
  }

  const palette: RGB[] = [];
  const seen = new Set<string>();
  const order = Array.from({ length: k }, (_, c) => c).sort((a, b) => centers[a * 3] - centers[b * 3]);
  for (const c of order) {
    const rgb = labToRgb(centers[c * 3], centers[c * 3 + 1], centers[c * 3 + 2]);
    const key = rgb.join(",");
    if (!seen.has(key)) {
      seen.add(key);
      palette.push(rgb);
    }
  }
  return palette;
}

export function formatPalette(palette: RGB[]): string {
  return palette.map((c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("")).join(" ");
}

/** Liest Farben wie "#1a2b3c" oder "1a2b3c", getrennt durch Leerzeichen, Kommas oder Zeilen. */
export function parsePalette(text: string): RGB[] {
  const out: RGB[] = [];
  for (const m of text.matchAll(/#?\b([0-9a-fA-F]{6})\b/g)) {
    const hex = m[1];
    out.push([0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB);
  }
  return out;
}

// ------------------------------------------------------------------ Reduzieren und Aufräumen

/** Index der nächsten Palettenfarbe für jeden Pixel. */
export function quantize(lab: Float32Array, palette: RGB[]): Uint8Array {
  const pal = new Float32Array(palette.length * 3);
  palette.forEach((c, i) => pal.set(rgbToLab(c), i * 3));
  const n = lab.length / 3;
  const out = new Uint8Array(n);
  for (let p = 0; p < n; p++) {
    let best = 0;
    let bestD = Infinity;
    for (let c = 0; c < palette.length; c++) {
      const d = dist2(lab, p * 3, pal, c * 3);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    out[p] = best;
  }
  return out;
}

/** Pixel ohne gleichfarbigen direkten Nachbarn bekommen die häufigste Farbe ihrer 8 Nachbarn. */
export function removeIsolated(idx: Uint8Array, w: number, h: number): Uint8Array {
  const out = idx.slice();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const v = idx[p];
      if (
        (x > 0 && idx[p - 1] === v) ||
        (x < w - 1 && idx[p + 1] === v) ||
        (y > 0 && idx[p - w] === v) ||
        (y < h - 1 && idx[p + w] === v)
      ) {
        continue;
      }
      const counts = new Map<number, number>();
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w && ny < h) {
            const c = idx[ny * w + nx];
            counts.set(c, (counts.get(c) ?? 0) + 1);
          }
        }
      }
      let best = v;
      let bestN = 0;
      for (const [c, n] of counts) {
        if (n > bestN) {
          best = c;
          bestN = n;
        }
      }
      out[p] = best;
    }
  }
  return out;
}

/** Einpixelige Unterbrechungen in waagrechten Strichen schliessen: ergibt längere, gemalte Striche. */
export function horizontalStrokes(idx: Uint8Array, w: number, h: number): Uint8Array {
  const out = idx.slice();
  for (let y = 0; y < h; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (idx[p - 1] === idx[p + 1] && idx[p] !== idx[p - 1]) out[p] = idx[p - 1];
    }
  }
  return out;
}

export function toImageData(idx: Uint8Array, palette: RGB[], w: number, h: number): ImageData {
  const img = new ImageData(w, h);
  for (let p = 0; p < idx.length; p++) {
    const c = palette[idx[p]];
    img.data[p * 4] = c[0];
    img.data[p * 4 + 1] = c[1];
    img.data[p * 4 + 2] = c[2];
    img.data[p * 4 + 3] = 255;
  }
  return img;
}

/** Ganze Kette ausser dem Verkleinern: anpassen, Palette, reduzieren, aufräumen. */
export function render(
  small: Float32Array,
  s: PixelSettings,
  fixedPalette: RGB[],
): { image: ImageData; palette: RGB[]; used: number } {
  const lab = adjust(small, s);
  const palette =
    s.paletteMode === "fixed" && fixedPalette.length >= 2
      ? fixedPalette.slice(0, 256)
      : autoPalette(lab, s.colors);
  let idx = quantize(lab, palette);
  if (s.strokes) idx = horizontalStrokes(idx, s.width, s.height);
  if (s.cleanup) idx = removeIsolated(idx, s.width, s.height);
  const used = new Set(idx).size;
  return { image: toImageData(idx, palette, s.width, s.height), palette, used };
}
