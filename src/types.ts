// Typen für das verbindliche story.json-Format (siehe CLAUDE.md).

export type VarValue = number | string;
export type Vars = Record<string, VarValue>;

/** Bedingung: Variable → Wert, oder für Zahlen { gte } / { lte }. Mehrere Einträge = UND. */
export type Condition = Record<
  string,
  string | number | { gte?: number; lte?: number }
>;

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
  /** Bild statt `image`, wenn die Person schon zum Checkpoint zurückgekehrt ist (returns >= 1). */
  imageReturn?: string;
  /** Gerufene Szene: eingesetzte Variablen im Text erscheinen in Grossbuchstaben. */
  shout?: boolean;
  checkpoint?: boolean;
  promptAfter?: boolean;
  /** In dieser Szene fehlt der Checkpoint-Knopf ganz (B und C), auch nicht grau. */
  hideReturn?: boolean;
  survey?: string;
  text: TextBlock[];
  choices: Choice[];
}

export interface Survey {
  scale: number;
  /** Beschriftung unter dem linken bzw. rechten Ende der Skala (optional). */
  minLabel?: string;
  maxLabel?: string;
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
  /** Titelbild nach der Einwilligung, vor der ersten Szene. Fehlt es, gibt es keinen Titelbildschirm. */
  titleImage?: string;
  startScene: string;
  versionWeights: Record<string, number>;
  checkpointLabel: string;
  checkpointIntro: string;
  checkpointMessage: string;
  /** Version B: Hinweis in der Szene mit `promptAfter`, sobald dort der Checkpoint-Knopf steht. */
  returnAvailableMessage?: string;
  prompt: string;
  promptBack: string;
  promptContinue: string;
  consentText: string;
  /** Letzte Seite. {completionCode} = persönlicher Code, {versionNote} = Satz aus debriefVersionNote. */
  debriefText: string;
  /** Satz zur gespielten Version, ersetzt {versionNote} in debriefText. */
  debriefVersionNote?: Partial<Record<Version, string>>;
  questionnaireUrl: string;
  /** Variablen, deren Werte nie geloggt werden (z. B. ein eingegebener Name). */
  doNotLog?: string[];
  surveys: Record<string, Survey>;
  /** Fragebogen nach dem Spiel. Wenn vorhanden, wird questionnaireUrl ignoriert. */
  questionnaire?: Questionnaire;
  ui: UiLabels;
}

export type QuestionType = "scale" | "choice" | "text" | "number";

/** Felder, die an der Seite oder an der Frage stehen dürfen (die Frage gewinnt). */
export interface ScaleFields {
  scale?: number;
  minLabel?: string;
  maxLabel?: string;
}

export interface QuestionItem extends ScaleFields {
  /** Eindeutig im ganzen Fragebogen; landet als `item` in der Tabelle answers. */
  id: string;
  text: string;
  /** Überschreibt den Typ der Seite. */
  type?: QuestionType;
  textByVersion?: Partial<Record<Version, string>>;
  /** Frage nur in diesen Versionen zeigen; fehlt das Feld, in allen. */
  versions?: Version[];
  /** Frage nur zeigen, wenn die Bedingung beim Variablenstand am Spielende stimmt. */
  showIf?: Condition;
  /** Bild über der Frage (z. B. "img/..."), scharf vergrössert wie im Spiel. */
  image?: string;
  optional?: boolean;
  options?: string[];
  min?: number;
  max?: number;
}

export interface QuestionPage extends ScaleFields {
  id: string;
  instruction: string;
  type: QuestionType;
  items: QuestionItem[];
  /** Seite nur in diesen Versionen zeigen; fehlt das Feld, in allen. */
  versions?: Version[];
  /** Reihenfolge der Fragen pro Person zufällig. */
  shuffle?: boolean;
}

export interface Questionnaire {
  intro: string;
  pages: QuestionPage[];
}

export interface Story {
  meta: Meta;
  variables: Vars;
  scenes: Scene[];
}

export type Version = "A" | "B" | "C";
