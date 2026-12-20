import { useState } from "react";
import type { Survey } from "../types";

/**
 * Zeigt die Items eines Surveys mit einer Skala von 1 bis N.
 * Weiter geht es erst, wenn alle Items beantwortet sind.
 */
export function SurveyPage({
  survey,
  continueLabel,
  onSubmit,
}: {
  survey: Survey;
  continueLabel: string;
  onSubmit: (values: number[]) => void;
}) {
  const [values, setValues] = useState<(number | null)[]>(
    () => survey.items.map(() => null),
  );
  const scale = Array.from({ length: Math.max(2, survey.scale) }, (_, i) => i + 1);
  const complete = values.every((v) => v !== null);

  function setValue(itemIndex: number, value: number) {
    setValues((prev) => prev.map((v, i) => (i === itemIndex ? value : v)));
  }

  return (
    <div className="page survey-page">
      {survey.items.map((item, i) => (
        <div key={i} className="survey-item">
          <p className="survey-item-text">{item}</p>
          {/* Gleiche Darstellung wie die Skalen im Fragebogen nach dem Spiel. */}
          <div className="q-scale">
            <div className="q-scale-buttons" role="radiogroup">
              {scale.map((n) => (
                <button
                  key={n}
                  role="radio"
                  aria-checked={values[i] === n}
                  aria-label={
                    n === 1 && survey.minLabel
                      ? `${n} (${survey.minLabel})`
                      : n === scale.length && survey.maxLabel
                        ? `${n} (${survey.maxLabel})`
                        : String(n)
                  }
                  className={"scale-button" + (values[i] === n ? " scale-selected" : "")}
                  onClick={() => setValue(i, n)}
                >
                  {n}
                </button>
              ))}
            </div>
            {(survey.minLabel || survey.maxLabel) && (
              <div className="q-scale-labels">
                <span>{survey.minLabel}</span>
                <span>{survey.maxLabel}</span>
              </div>
            )}
          </div>
        </div>
      ))}
      <button
        className="choice-button"
        disabled={!complete}
        onClick={() => onSubmit(values as number[])}
      >
        {continueLabel}
      </button>
    </div>
  );
}
