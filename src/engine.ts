// Reine Spiellogik ohne UI: Bedingungen, Effekte, Textersetzung, Szenenwechsel.

import type { Condition, NextTarget, Vars, VarValue } from "./types";

/**
 * Ersetzt {variablenname} im Text durch den aktuellen Wert.
 * `shout`: eingesetzte Werte in Grossbuchstaben (Szenen mit `shout: true`).
 */
/** Höchstlänge eines Eingabefelds (`input`) in Zeichen. */
export const INPUT_MAX_LENGTH = 20;

/**
 * Eingabefelder sind Namensfelder: erlaubt sind nur Buchstaben (auch Umlaute und Akzente),
 * Leerzeichen, Bindestrich und Apostroph, höchstens INPUT_MAX_LENGTH Zeichen. Alles andere
 * wird beim Tippen oder Einfügen weggelassen.
 */
export function sanitizeName(value: string): string {
  const allowed = value.replace(/[^\p{L}\p{M} '\u2019-]/gu, "");
  return Array.from(allowed).slice(0, INPUT_MAX_LENGTH).join("");
}

export function interpolate(text: string, vars: Vars, shout = false): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) => {
    if (!(name in vars)) return match;
    const value = String(vars[name]);
    return shout ? value.toLocaleUpperCase() : value;
  });
}

/** Szenenbild: `imageReturn` statt `image`, sobald die Person zum Checkpoint zurückgekehrt ist. */
export function sceneImage(
  scene: { image?: string; imageReturn?: string },
  vars: Vars,
): string | undefined {
  if (scene.imageReturn && Number(vars.returns) >= 1) return scene.imageReturn;
  return scene.image;
}

/** Prüft eine Bedingung. Mehrere Einträge gelten als UND. */
export function checkCondition(cond: Condition | undefined, vars: Vars): boolean {
  if (!cond) return true;
  return Object.entries(cond).every(([name, expected]) => {
    const actual = vars[name];
    if (typeof expected === "object" && expected !== null) {
      const num = Number(actual);
      if (Number.isNaN(num)) return false;
      if (expected.gte !== undefined && !(num >= expected.gte)) return false;
      if (expected.lte !== undefined && !(num <= expected.lte)) return false;
      return true;
    }
    return actual === expected;
  });
}

/** Wendet Effekte an: Zahlen werden addiert, Texte gesetzt. Gibt neue Variablen zurück. */
export function applyEffects(
  effects: Record<string, VarValue> | undefined,
  vars: Vars,
): Vars {
  if (!effects) return vars;
  const next: Vars = { ...vars };
  for (const [name, value] of Object.entries(effects)) {
    if (typeof value === "number" && typeof next[name] === "number") {
      next[name] = (next[name] as number) + value;
    } else {
      next[name] = value;
    }
  }
  return next;
}

/** Löst ein `next`-Ziel auf: Szenen-ID oder "END". Erste passende Regel gilt. */
export function resolveNext(next: NextTarget, vars: Vars): string {
  if (typeof next === "string") return next;
  for (const rule of next) {
    if (checkCondition(rule.if, vars)) return rule.goto;
  }
  // Keine Regel passt: defensiv beim letzten Eintrag bleiben wäre willkürlich;
  // END beendet das Spiel sichtbar, statt still hängenzubleiben.
  return "END";
}
