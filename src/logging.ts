// Logging an Supabase (Tabellen `events` und `answers`).
//
// - Jedes Ereignis wird sofort geschickt. Schlägt das fehl (offline, Supabase
//   nicht erreichbar), bleibt es in einem lokal gepufferten Queue (localStorage)
//   und wird bei nächster Gelegenheit nachgeschickt: beim nächsten Ereignis,
//   wenn der Browser wieder online ist, und alle 30 Sekunden.
// - Ohne VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in der .env läuft das Spiel
//   normal weiter; Ereignisse erscheinen dann nur in der Konsole.

import type { Vars, Version } from "./types";

export type EventName =
  | "start"
  | "title_begin"
  | "scene"
  | "choice"
  | "choose"
  | "input"
  | "checkpoint_set"
  | "checkpoint_return"
  | "return_hint_shown"
  | "prompt_shown"
  | "prompt_answer"
  | "survey_shown"
  | "end"
  | "questionnaire_opened"
  | "questionnaire_start"
  | "questionnaire_back"
  | "questionnaire_complete";

interface QueueItem {
  table: "events" | "answers" | "completion_codes";
  row: Record<string, unknown>;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const BUFFER_KEY = "log_buffer";

const enabled = Boolean(SUPABASE_URL && ANON_KEY);
let loggingActive = true;
let participantId = "";
let version: Version = "A";
let queue: QueueItem[] = loadQueue();
let flushing = false;
// Variablen aus meta.doNotLog: ihre Werte verlassen nie den Browser.
let hidden = new Set<string>();

/**
 * Einmal beim Start aufrufen. `active: false` schaltet das Logging ab (Editor-Vorschau).
 * `doNotLog` nennt Variablen, deren Werte nie geloggt werden (z. B. ein eingegebener Name).
 */
export function initLogging(
  pid: string,
  v: Version,
  active = true,
  doNotLog: string[] = [],
): void {
  participantId = pid;
  version = v;
  loggingActive = active;
  hidden = new Set(doNotLog);
  if (!loggingActive) return;
  window.addEventListener("online", () => void flush());
  window.setInterval(() => void flush(), 30_000);
  void flush();
}

export function logEvent(
  event: EventName,
  sceneId: string | null,
  detail: Record<string, unknown> & { vars?: Vars },
): void {
  if (!loggingActive) return;
  const row = {
    participant_id: participantId,
    version,
    t: new Date().toISOString(),
    event,
    scene_id: sceneId,
    detail: redact(detail),
  };
  if (!enabled) {
    console.debug("[event]", event, sceneId, row.detail);
    return;
  }
  queue.push({ table: "events", row });
  saveQueue();
  void flush();
}

/**
 * Entfernt die Werte der doNotLog-Variablen: aus dem Variablenstand und, bei
 * choose/input-Ereignissen zu so einer Variable, die eingegebene oder gewählte
 * Antwort. Das Ereignis selbst bleibt, mit `redacted: true` markiert.
 */
function redact(detail: Record<string, unknown> & { vars?: Vars }): Record<string, unknown> {
  if (hidden.size === 0) return detail;
  const out: Record<string, unknown> = { ...detail };
  if (detail.vars) {
    const vars: Vars = {};
    for (const [name, value] of Object.entries(detail.vars)) {
      if (!hidden.has(name)) vars[name] = value;
    }
    out.vars = vars;
  }
  if (typeof detail.variable === "string" && hidden.has(detail.variable)) {
    delete out.value;
    delete out.option;
    out.redacted = true;
  }
  return out;
}

/** Eine Zeile pro Survey-Item, Items 1-basiert nummeriert. */
export function logAnswers(survey: string, values: number[]): void {
  if (!loggingActive) return;
  const t = new Date().toISOString();
  if (!enabled) {
    console.debug("[answers]", survey, values);
    return;
  }
  values.forEach((value, i) => {
    queue.push({
      table: "answers",
      row: { participant_id: participantId, version, t, survey, item: i + 1, value },
    });
  });
  saveQueue();
  void flush();
}

/**
 * Antworten des Fragebogens nach dem Spiel: eine Zeile pro Antwort, survey = "post",
 * item = id der Frage. Zahlen (scale, number) gehen nach `value`, Texte (choice, text)
 * nach `value_text` (Spalten siehe supabase/schema.sql).
 */
export function logPostAnswers(answers: { item: string; value: number | string }[]): void {
  if (!loggingActive || answers.length === 0) return;
  const t = new Date().toISOString();
  if (!enabled) {
    console.debug("[answers]", "post", answers);
    return;
  }
  for (const { item, value } of answers) {
    queue.push({
      table: "answers",
      row: {
        participant_id: participantId,
        version,
        t,
        survey: "post",
        item,
        value: typeof value === "number" ? value : null,
        value_text: typeof value === "string" ? value : null,
      },
    });
  }
  saveQueue();
  void flush();
}

/**
 * Persönlicher Code: geht allein in die Tabelle completion_codes, ohne Teilnehmer-ID,
 * Version und Uhrzeit, damit er sich keinen Antworten zuordnen lässt.
 */
export function logCompletionCode(code: string): void {
  if (!loggingActive) return;
  if (!enabled) {
    console.debug("[completion_code]", code);
    return;
  }
  queue.push({ table: "completion_codes", row: { code } });
  saveQueue();
  void flush();
}

/**
 * Schickt den Puffer ab. Zeilen werden nach Tabelle und Spalten gruppiert (ein Insert
 * braucht gleiche Spalten); innerhalb einer Gruppe bleibt die Reihenfolge erhalten.
 * Lehnt der Server eine Gruppe ab, bleibt sie im Puffer, die anderen gehen trotzdem raus.
 */
async function flush(): Promise<void> {
  if (!enabled || !loggingActive || flushing || queue.length === 0) return;
  flushing = true;
  const snapshot = new Set(queue);
  try {
    const groups = new Map<string, QueueItem[]>();
    for (const item of snapshot) {
      const key = `${item.table}|${Object.keys(item.row).sort().join(",")}`;
      const group = groups.get(key);
      if (group) group.push(item);
      else groups.set(key, [item]);
    }
    const sent = new Set<QueueItem>();
    for (const items of groups.values()) {
      for (let i = 0; i < items.length; i += 50) {
        const chunk = items.slice(i, i + 50);
        if (!(await send(chunk[0].table, chunk.map((c) => c.row)))) break;
        chunk.forEach((c) => sent.add(c));
      }
    }
    if (sent.size > 0) {
      queue = queue.filter((item) => !sent.has(item));
      saveQueue();
    }
  } finally {
    flushing = false;
  }
  // Während des Sendens neu dazugekommene Zeilen gleich hinterherschicken.
  if (queue.some((item) => !snapshot.has(item))) void flush();
}

async function send(table: string, rows: Record<string, unknown>[]): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: "POST",
      headers: {
        apikey: ANON_KEY!,
        Authorization: `Bearer ${ANON_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(rows),
      keepalive: true,
    });
    // Ein Code, den es schon gibt (409), ist angekommen; nochmals schicken hilft nicht.
    if (table === "completion_codes" && res.status === 409) return true;
    if (!res.ok) console.warn(`Logging: ${table} HTTP ${res.status}`);
    return res.ok;
  } catch {
    return false;
  }
}

function loadQueue(): QueueItem[] {
  try {
    const raw = localStorage.getItem(BUFFER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueueItem[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(): void {
  try {
    localStorage.setItem(BUFFER_KEY, JSON.stringify(queue));
  } catch {
    // Ohne localStorage (z. B. private Fenster) bleibt der Puffer nur im Speicher.
  }
}
