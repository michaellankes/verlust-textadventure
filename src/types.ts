// Typen für das verbindliche story.json-Format (siehe CLAUDE.md).

export type VarValue = number | string;
export type Vars = Record<string, VarValue>;

/** Bedingung: Variable → Wert, oder für Zahlen { gte } / { lte }. Mehrere Einträge = UND. */
export type Condition = Record<
  string,
  string | number | { gte?: number; lte?: number }
>;

export interface Overlay {
  file: string;
  /** Anteil der Bildbreite (0..1), Ankerpunkt unten Mitte. */
  x: number;
  /** Anteil der Bildhöhe (0..1), Ankerpunkt unten Mitte. */
  y: number;
  scale?: number;
}

export interface TextBlock {
  say?: string;
  /** Variablenname, der aus `options` gesetzt wird (anklickbare Wörter im Satz). */
  choose?: string;
  options?: string[];
  /** Variablenname für ein Eingabefeld im Satz. */
  input?: string;
  placeholder?: string;
  if?: Condition;
  /** Bildwechsel, sobald dieser Baustein sichtbar wird. */
  image?: string;
  overlay?: Overlay | null;
}

export interface NextRule {
  if?: Condition;
  goto: string;
}

/** Szenen-ID, "END", oder Liste von if/goto-Regeln (erste passende gilt). */
export type NextTarget = string | NextRule[];

export interface Choice {
  label: string;
  effects?: Record<string, VarValue>;
  /** Speichert die Beschriftung in der Variable, aber nur wenn sie noch leer ist. */
  remember?: string;
  next: NextTarget;
}

export interface Scene {
  id: string;
  title?: string;
  image?: string;
  overlay?: Overlay | null;
  checkpoint?: boolean;
  promptAfter?: boolean;
  survey?: string;
  text: TextBlock[];
  choices: Choice[];
}

export interface Survey {
  scale: number;
  items: string[];
}

export interface UiLabels {
  continue: string;
  noCheckpoint: string;
  returnTo: string;
  start: string;
  [key: string]: string;
}

export interface Meta {
  title: string;
  startScene: string;
  versionWeights: Record<string, number>;
  checkpointLabel: string;
  checkpointIntro: string;
  checkpointMessage: string;
  prompt: string;
  promptBack: string;
  promptContinue: string;
  consentText: string;
  debriefText: string;
  questionnaireUrl: string;
  /** Variablen, deren Werte nie geloggt werden (z. B. ein eingegebener Name). */
  doNotLog?: string[];
  surveys: Record<string, Survey>;
  ui: UiLabels;
}

export interface Story {
  meta: Meta;
  variables: Vars;
  scenes: Scene[];
}

export type Version = "A" | "B" | "C";
