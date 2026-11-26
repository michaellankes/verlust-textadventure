import { compose } from "./compose.mjs";
import { fileURLToPath } from "node:url"; import { dirname, resolve } from "node:path";
const HERE = dirname(fileURLToPath(import.meta.url));
// Aufruf: node tools/bilder/scenes.mjs [nur,diese,szenen]  (schreibt nach public/img)
const BG = resolve(HERE, "hintergruende"), OUT = resolve(HERE, "../../public/img"); const only = process.argv[2];
const b = (n) => `${BG}/bg_${n}.png`;
export const SCENES = {
  "01_road_frost": [b("road_frost"), { place: [{ s: "FIG_WALK_BACK", x: 76, y: 84 }] }],
  "01_sign":       [b("sign"),       { place: [{ s: "FIG_STAND", x: 90, y: 72 }] }],
  "01_road":       [b("road_snow"),  { place: [{ s: "FIG_WALK_BACK", x: 76, y: 84 }] }],
  "02_station":    [b("station"),    { place: [{ s: "FIG_STAND", x: 44, y: 73 }] }],
  
  "02_shop": [b("shop"), { place: [{ s: "FIG_STAND_L", x: 56, y: 86 }] }],
  
  "03_bus": [b("bus"), { place: [{ s: "FIG_STAND", x: 30, y: 76 }] }],
  
  "03_bus_seat": [b("bus_interior"), { place: [{ s: "DOG_LIE_L", x: 25, y: 63, noShadow: true }] }],
  
  
  "03_bus_dog": [b("bus"), { place: [{ s: "FIG_STAND", x: 30, y: 76 }, { s: "DOG_WALK", x: 116, y: 66 }] }],
  "03_way_1":      [b("way"),        { dusk: 1, place: [{ s: "FIG_WALK_BACK", x: 76, y: 74 }, { s: "DOG_WALK", x: 82, y: 87 }] }],
  "04_house":      [b("house_dusk"), { place: [{ s: "FIG_WALK_BACK", x: 64, y: 84 }, { s: "DOG_SIT_UP", x: 111, y: 69 }] }],
  
  "04_kitchen": [b("kitchen"), { place: [{ s: "FIG_STAND_L", x: 139, y: 72, flip: true, glow: true }, { s: "DOG_WALK_L", x: 66, y: 84, flip: true, glow: true }] }],
  "05_snow_run":   [b("village"),    { track: { cx: 52, cy: 72, rx: 26, ry: 7 }, place: [{ s: "FIG_STAND", x: 106, y: 58, flip: true }, { s: "DOG_RUN", x: 30, y: 74 }] }],
  "05_estate":     [b("estate"),     { place: [{ s: "DOG_WALK", x: 92, y: 80 }, { s: "FIG_STAND", x: 116, y: 85, flip: true }] }],
  "05_way_2":      [b("way"),        { wind: true, place: [{ s: "FIG_WALK_BACK", x: 74, y: 80 }, { s: "DOG_WALK", x: 84, y: 80, flip: true }] }],
  "06_market":     [b("market"),     { place: [{ s: "DOG_WALK", x: 118, y: 56 }, { s: "FIG_STAND", x: 70, y: 78 }] }],
  "07_barn":       [b("barn_ext"),   { place: [{ s: "DOG_PAW", x: 94, y: 63 }, { s: "FIG_WALK_BACK", x: 70, y: 82 }] }],
  
  "07_barn_inside": [b("barn"), { place: [{ s: "FIG_STAND_L", x: 40, y: 82 }, { s: "DOG_SNIFF_L", x: 96, y: 70, glow: true }] }],
  
  "07_hollows": [b("hollows"), { place: [{ s: "DOG_CURL_L", x: 84, y: 59, noShadow: true, glow: true }] }],
  "07_way_3":      [b("way"),        { place: [{ s: "FIG_DRINK", x: 68, y: 80 }, { s: "DOG_SIT_UP", x: 82, y: 81 }] }],
  "08_underpass":  [b("underpass"),  { place: [{ s: "FIG_STAND", x: 70, y: 80 }, { s: "DOG_WALK", x: 82, y: 80 }] }],
  "08_way_4":      [b("way"),        { place: [{ s: "FIG_HAND", x: 70, y: 80 }, { s: "DOG_WALK", x: 80, y: 80 }] }],
  
  "09_warehouse": [b("warehouse"), { place: [{ s: "FIG_SIT_L", x: 88, y: 88, glow: true }, { s: "DOG_LIE_L", x: 103, y: 89, glow: true }] }],
  "10_river":      [b("river"),      { place: [{ s: "FIG_STAND", x: 26, y: 84 }, { s: "DOG_WALK", x: 38, y: 85, flip: true }] }],
  "10_way_alone":  [b("way"),        { place: [{ s: "FIG_WALK_BACK", x: 77, y: 70 }] }],
  
  "11_house_without": [b("house_end"), { place: [{ s: "FIG_WALK_BACK", x: 77, y: 77 }] }],
  
  "11_house_with": [b("house_end"), { place: [{ s: "FIG_WALK_BACK", x: 77, y: 77 }, { s: "DOG_SIT_UP", x: 88, y: 78 }] }],
  "11_stove_without": [b("stove"),   { place: [{ s: "FIG_SIT_L", x: 88, y: 83 }] }],
  "11_stove_with": [b("stove"),      { place: [{ s: "FIG_SIT_L", x: 88, y: 83 }, { s: "DOG_TROT_GLOVE_L", x: 52, y: 85, flip: true }] }],
};
import { existsSync } from "node:fs";
for (const [name, [bg, opt]] of Object.entries(SCENES)) { if (only && !only.split(",").includes(name)) continue; if (!existsSync(bg)) { console.log("fehlt:", name, bg); continue; } if (opt.place.some(p => p.x === 0 && p.y === 0)) { console.log("noch ohne Position:", name); continue; } compose(bg, `${OUT}/${name}.png`, opt); }
console.log("fertig");
