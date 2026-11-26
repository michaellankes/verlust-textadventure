// Setzt Figur und Hund in leere Hintergründe. Nur Palettenfarben.
import { readPng, writePng } from "./png.mjs"; import { SPRITES, COLORS } from "./sprites.mjs";
const PAL = "000000 001418 002024 002c38 143444 443444 583c48 6c4c44 806058 6c706c 888078 a49484 c4ac9c d8b0a8 ecd4d0 fcfcfc".split(" ");
const lum = (h) => { const n = parseInt(h, 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
const BY_LUM = [...PAL].sort((a, b) => lum(a) - lum(b));
const darker = (c, steps) => { const k = BY_LUM.indexOf(c); return k < 0 ? c : BY_LUM[Math.max(1, k - steps)]; };
const RIM = "583c48";
export function compose(bgPath, outPath, { place = [], wind = false, track = null, dusk = 0 } = {}) {
  const { w, h, data, bpp } = readPng(bgPath); const rgb = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i++) data.copy(rgb, i * 3, i * bpp, i * bpp + 3);
  const get = (x, y) => rgb.subarray((y * w + x) * 3, (y * w + x) * 3 + 3).toString("hex");
  const put = (x, y, hx) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const n = parseInt(hx, 16); const i = (y * w + x) * 3; rgb[i] = n >> 16; rgb[i + 1] = (n >> 8) & 255; rgb[i + 2] = n & 255; };
  if (dusk) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, darker(get(x, y), dusk));
  if (track) { const { cx, cy, rx, ry } = track; for (let a = 0; a < 360; a += 4) { const x = Math.round(cx + rx * Math.cos(a * Math.PI / 180)), y = Math.round(cy + ry * Math.sin(a * Math.PI / 180)); put(x, y, darker(get(x, y), 1)); } }
  for (const p of place) {
    const s = SPRITES[p.s]; const sw = Math.max(...s.map(r => r.length)), sh = s.length; const x0 = p.x, y0 = p.y - sh + 1;
    const cell = (rx, ry) => { if (ry < 0 || ry >= sh || rx < 0 || rx >= sw) return "."; return (s[ry][rx] ?? "."); };
    if (!p.noShadow) { const cy = p.y + 1; for (let x = x0 - 1; x <= x0 + sw; x++) for (const yy of [cy - 1, cy]) { if (x < 0 || yy < 0 || x >= w || yy >= h) continue; if (yy === cy && (x === x0 - 1 || x === x0 + sw)) continue; put(x, yy, darker(get(x, yy), 2)); } }
    for (let ry = 0; ry < sh; ry++) for (let rx = 0; rx < sw; rx++) { const ch = cell(rx, ry); if (ch === ".") continue;
      const xx = x0 + (p.flip ? sw - 1 - rx : rx), yy = y0 + ry; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      let col = COLORS[ch];
      if (ch === "K") { const edge = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => cell(rx + dx, ry + dy) === "."); if (edge && lum(get(xx, yy)) < 45) col = RIM; }
      if (p.glow && ch !== "K" && ch !== "G" && cell(rx, ry - 1) === "K" && cell(rx, ry - 2) === ".") col = ("Bbh".includes(ch) ? "a49484" : "6c706c");
      put(xx, yy, col); }
  }
  if (wind) { let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648; for (let n = 0; n < 40; n++) { const x = Math.floor(rnd() * w), y = Math.floor(rnd() * h * 0.9), len = 4 + Math.floor(rnd() * 6); for (let i = 0; i < len; i++) { const xx = x + i, yy = y + Math.floor(i / 3); if (xx < w && yy < h) put(xx, yy, lum(get(xx, yy)) > 215 ? "c4ac9c" : "fcfcfc"); } } }
  writePng(outPath, w, h, rgb);
}
