import { useEffect, useState } from "react";

export type PromptAnswer = "back" | "continue";

/** So lange (Millisekunden) sind beide Antworten nach dem Erscheinen der Seite gesperrt. */
export const PROMPT_LOCK_MS = 2000;

const ORDER_KEY = "prompt_order";

/**
 * Reihenfolge der zwei Antworten: einmal pro Person per Zufall gezogen und wie die Version in
 * localStorage gehalten, damit sie bei einer zweiten Frage und nach einem Neuladen gleich bleibt.
 * Die Editor-Vorschau zieht jedes Mal neu und merkt sich nichts.
 */
export function getPromptOrder(preview: boolean): PromptAnswer[] {
  const drawn: PromptAnswer[] = Math.random() < 0.5 ? ["back", "continue"] : ["continue", "back"];
  if (preview) return drawn;
  try {
    const stored = localStorage.getItem(ORDER_KEY);
    if (stored === "back,continue" || stored === "continue,back") return stored.split(",") as PromptAnswer[];
    localStorage.setItem(ORDER_KEY, drawn.join(","));
  } catch {
    // Ohne localStorage gilt die gezogene Reihenfolge bis zum Neuladen.
  }
  return drawn;
}

/**
 * Prompt-Seite (nur Version C): die Frage und zwei Antworten. Beide sind erst nach PROMPT_LOCK_MS
 * anklickbar und reagieren nur auf Maus oder Finger, nicht auf Tasten.
 */
export function PromptPage({
  text,
  order,
  labels,
  onAnswer,
}: {
  text: string;
  order: PromptAnswer[];
  labels: Record<PromptAnswer, string>;
  onAnswer: (answer: PromptAnswer) => void;
}) {
  const [locked, setLocked] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLocked(false), PROMPT_LOCK_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="page">
      <p className="page-text">{text}</p>
      <div className="choices">
        {order.map((answer) => (
          <button
            key={answer}
            className="choice-button"
            disabled={locked}
            onClick={(e) => {
              // detail 0: mit Eingabe- oder Leertaste ausgelöst, nicht mit Maus oder Finger.
              if (e.detail > 0) onAnswer(answer);
            }}
          >
            {labels[answer]}
          </button>
        ))}
      </div>
    </div>
  );
}
