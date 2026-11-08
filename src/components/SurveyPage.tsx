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
          <div className="survey-scale">
            {scale.map((n) => (
              <button
                key={n}
                className={"scale-button" + (values[i] === n ? " scale-selected" : "")}
                onClick={() => setValue(i, n)}
              >
                {n}
              </button>
            ))}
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
