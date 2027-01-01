// Fragebogen nach dem Spiel: reine Logik ohne UI.

import type { QuestionItem, QuestionPage, QuestionType, Questionnaire, Vars, Version } from "./types";
import { checkCondition } from "./engine";

export const TEXT_MAX = 1000;

/** Beschriftungen der Hülle, falls meta.ui sie nicht überschreibt. */
export const UI_DEFAULTS = {
  progress: "Page {current} of {total}",
  required: "Please answer the marked questions.",
  range: "Please enter a number between {min} and {max}.",
  agree: "OK",
  begin: "Begin your journey",
  back: "Back",
};

/** Roh-Eingaben pro Frage: Zahl bei "scale", sonst der eingegebene oder gewählte Text. */
export type Draft = Record<string, string | number>;

export interface Answer {
  item: string;
  value: number | string;
}

function forVersion(x: { versions?: Version[] }, version: Version): boolean {
  return !x.versions || x.versions.length === 0 || x.versions.includes(version);
}

/**
 * Seiten für diese Person, jede nur mit ihren sichtbaren Fragen (`versions` an Seite und Frage,
 * `showIf` gegen den Variablenstand am Spielende). Seiten ohne sichtbare Frage fallen weg.
 */
export function visiblePages(q: Questionnaire, version: Version, endVars: Vars): QuestionPage[] {
  return q.pages
    .filter((p) => forVersion(p, version))
    .map((p) => ({
      ...p,
      items: p.items.filter((i) => forVersion(i, version) && checkCondition(i.showIf, endVars)),
    }))
    .filter((p) => p.items.length > 0);
}

/** Nur die Variablen, die in einem `showIf` vorkommen: mehr muss für ein Neuladen nicht gemerkt werden. */
export function showIfVars(q: Questionnaire, vars: Vars): Vars {
  const names = new Set(q.pages.flatMap((p) => p.items.flatMap((i) => Object.keys(i.showIf ?? {}))));
  return Object.fromEntries(Object.entries(vars).filter(([name]) => names.has(name)));
}

export function itemType(page: QuestionPage, item: QuestionItem): QuestionType {
  return item.type ?? page.type;
}

export function itemText(item: QuestionItem, version: Version): string {
  return item.textByVersion?.[version] ?? item.text;
}

/** Stufenzahl und Beschriftungen: die Frage gewinnt vor der Seite. */
export function scaleOf(page: QuestionPage, item: QuestionItem) {
  return {
    scale: item.scale ?? page.scale ?? 0,
    minLabel: item.minLabel ?? page.minLabel ?? "",
    maxLabel: item.maxLabel ?? page.maxLabel ?? "",
  };
}

/** "text" und `optional: true` dürfen leer bleiben, alles andere ist Pflicht. */
export function isRequired(page: QuestionPage, item: QuestionItem): boolean {
  return !item.optional && itemType(page, item) !== "text";
}

/**
 * Prüft eine Eingabe. `value` fehlt, wenn nichts (Gültiges) eingegeben ist;
 * `invalid` heisst: es wurde etwas eingegeben, das nicht passt (z. B. Zahl ausserhalb min/max).
 */
export function evaluate(
  page: QuestionPage,
  item: QuestionItem,
  raw: string | number | undefined,
): { value?: number | string; invalid: boolean } {
  const type = itemType(page, item);
  if (raw === undefined || raw === "") return { invalid: false };
  switch (type) {
    case "scale": {
      const n = Number(raw);
      const { scale } = scaleOf(page, item);
      return Number.isInteger(n) && n >= 1 && n <= scale ? { value: n, invalid: false } : { invalid: true };
    }
    case "choice":
      return (item.options ?? []).includes(String(raw)) ? { value: String(raw), invalid: false } : { invalid: true };
    case "text": {
      const text = String(raw).trim().slice(0, TEXT_MAX);
      return text ? { value: text, invalid: false } : { invalid: false };
    }
    case "number": {
      const n = Number(String(raw).replace(",", "."));
      if (!Number.isInteger(n)) return { invalid: true };
      if (item.min !== undefined && n < item.min) return { invalid: true };
      if (item.max !== undefined && n > item.max) return { invalid: true };
      return { value: n, invalid: false };
    }
  }
}

/** Zahl ausserhalb von `min` und `max`? Nur dann steht der Hinweis `meta.ui.range` unter dem Feld. */
export function outOfRange(item: QuestionItem, raw: string | number | undefined): boolean {
  if (raw === undefined || raw === "" || item.min === undefined || item.max === undefined) return false;
  const n = Number(String(raw).replace(",", "."));
  return n < item.min || n > item.max;
}

/** Fragen, die vor dem Weitergehen markiert werden müssen. */
export function missingItems(page: QuestionPage, items: QuestionItem[], draft: Draft): string[] {
  return items
    .filter((item) => {
      const res = evaluate(page, item, draft[item.id]);
      return res.invalid || (isRequired(page, item) && res.value === undefined);
    })
    .map((item) => item.id);
}

/**
 * Antworten einer Seite zum Abschicken. Leere Fragen ergeben keine Zeile. Ausnahme: Die Frage wurde
 * schon einmal beantwortet abgeschickt (`sent`) und nach dem Zurückgehen geleert. Dann geht ein
 * leerer Text mit, sonst bliebe in der Auswertung (der letzte Eintrag zählt) die alte Antwort stehen.
 */
export function collectAnswers(
  page: QuestionPage,
  items: QuestionItem[],
  draft: Draft,
  sent: string[] = [],
): Answer[] {
  const answers: Answer[] = [];
  for (const item of items) {
    const res = evaluate(page, item, draft[item.id]);
    if (res.value !== undefined) answers.push({ item: item.id, value: res.value });
    else if (sent.includes(item.id)) answers.push({ item: item.id, value: "" });
  }
  return answers;
}

/** Zufällige Reihenfolge pro Person für Seiten mit `shuffle: true`. */
export function shuffleOrders(pages: QuestionPage[]): Record<string, string[]> {
  const orders: Record<string, string[]> = {};
  for (const page of pages) {
    if (!page.shuffle) continue;
    const ids = page.items.map((i) => i.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    orders[page.id] = ids;
  }
  return orders;
}

export function orderedItems(page: QuestionPage, orders: Record<string, string[]>): QuestionItem[] {
  const order = orders[page.id];
  if (!order) return page.items;
  const byId = new Map(page.items.map((i) => [i.id, i]));
  const result = order.map((id) => byId.get(id)).filter((i): i is QuestionItem => Boolean(i));
  // Fragen, die nach dem Ziehen der Reihenfolge dazugekommen sind, hinten anhängen.
  for (const item of page.items) if (!order.includes(item.id)) result.push(item);
  return result;
}

// --- Stand für das Neuladen mitten im Fragebogen -----------------------------

export interface QuestionnaireState {
  pid: string;
  version: Version;
  /** -1 = Einleitungsseite, sonst Index in visiblePages(). */
  page: number;
  orders: Record<string, string[]>;
  /** Variablenstand am Spielende, nur die Variablen aus `showIf` (siehe showIfVars). */
  endVars: Vars;
  /** Eingaben aller Seiten: sie überstehen ein Neuladen und das Vor- und Zurückgehen. */
  draft: Draft;
  /** Fragen, zu denen schon eine Antwort abgeschickt wurde (siehe collectAnswers). */
  sent?: string[];
  /** Fragebogen abgeschlossen: beim Neuladen kommt direkt die letzte Seite. */
  done: boolean;
  /** Persönlicher Code für die letzte Seite; bleibt nach einem Neuladen derselbe. */
  code?: string;
}

const STATE_KEY = "questionnaire_state";

export function loadQuestionnaireState(): QuestionnaireState | null {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    return raw ? (JSON.parse(raw) as QuestionnaireState) : null;
  } catch {
    return null;
  }
}

export function saveQuestionnaireState(state: QuestionnaireState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Ohne localStorage geht ein Neuladen eben nicht weiter; der Fragebogen selbst läuft.
  }
}
