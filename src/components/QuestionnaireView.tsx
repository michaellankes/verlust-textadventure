import { useEffect, useRef, useState } from "react";
import type { QuestionItem, QuestionPage, Version } from "../types";
import { interpolate } from "../engine";
import {
  TEXT_MAX,
  collectAnswers,
  itemText,
  itemType,
  missingItems,
  outOfRange,
  scaleOf,
  type Answer,
  type Draft,
} from "../questionnaire";
import { PageTitle } from "./PageTitle";
import { QuestionImage } from "./QuestionImage";

export function QuestionnaireIntro({
  title,
  text,
  continueLabel,
  onContinue,
}: {
  title?: string;
  text: string;
  continueLabel: string;
  onContinue: () => void;
}) {
  return (
    <div className="page">
      <PageTitle title={title} />
      <p className="page-text">{text}</p>
      <button className="choice-button" onClick={onContinue}>
        {continueLabel}
      </button>
    </div>
  );
}

/**
 * Eine Fragebogenseite. Weiter erst, wenn alle Pflichtfragen beantwortet sind; Zurück (ab Seite 2)
 * geht immer, auch mit offenen Fragen. Die Eingaben bleiben dabei stehen.
 */
export function QuestionnairePageView({
  title,
  page,
  items,
  version,
  pageNumber,
  total,
  progressLabel,
  requiredLabel,
  rangeLabel,
  continueLabel,
  backLabel,
  draft,
  sent,
  onDraft,
  onSubmit,
  onBack,
}: {
  title?: string;
  page: QuestionPage;
  items: QuestionItem[];
  version: Version;
  pageNumber: number;
  total: number;
  progressLabel: string;
  requiredLabel: string;
  rangeLabel: string;
  continueLabel: string;
  backLabel: string;
  draft: Draft;
  /** Fragen, zu denen schon eine Antwort abgeschickt wurde. */
  sent?: string[];
  onDraft: (itemId: string, value: string | number) => void;
  onSubmit: (answers: Answer[]) => void;
  /** Zurück zur vorigen Seite; fehlt auf der ersten Seite. */
  onBack?: () => void;
}) {
  // Fragen, die beim Klick auf Weiter gefehlt haben. Die Markierung verschwindet,
  // sobald die Frage gültig beantwortet ist.
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setMarked(new Set());
  }, [page.id]);

  const stillMissing = new Set(missingItems(page, items, draft));
  const showMarker = (id: string) => marked.has(id) && stillMissing.has(id);

  function handleContinue() {
    const missing = missingItems(page, items, draft);
    if (missing.length > 0) {
      setMarked(new Set(missing));
      itemRefs.current[missing[0]]?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    onSubmit(collectAnswers(page, items, draft, sent));
  }

  const anyMarked = items.some((i) => showMarker(i.id));
  const progressText = interpolate(progressLabel, { current: pageNumber, total });

  return (
    <div className="page questionnaire-page">
      <div className="q-head">
        <PageTitle title={title} />
        <div className="q-progress">{progressText}</div>
      </div>
      <div
        className="q-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={pageNumber}
        aria-valuetext={progressText}
      >
        <div className="q-bar-fill" style={{ width: `${(100 * pageNumber) / Math.max(1, total)}%` }} />
      </div>
      <p className="page-text q-instruction">{page.instruction}</p>

      {items.map((item) => (
        <div
          key={item.id}
          ref={(el) => {
            itemRefs.current[item.id] = el;
          }}
          className={"q-item" + (showMarker(item.id) ? " q-missing" : "")}
        >
          {item.image && <QuestionImage src={item.image} />}
          <p className="q-text">{itemText(item, version)}</p>
          <QuestionInput
            page={page}
            item={item}
            value={draft[item.id]}
            rangeLabel={rangeLabel}
            marked={showMarker(item.id)}
            onChange={(v) => onDraft(item.id, v)}
          />
        </div>
      ))}

      {anyMarked && <p className="q-required-hint">{requiredLabel}</p>}
      <div className="q-actions">
        {onBack && (
          <button className="secondary-button" onClick={onBack}>
            {backLabel}
          </button>
        )}
        <button className="choice-button" onClick={handleContinue}>
          {continueLabel}
        </button>
      </div>
    </div>
  );
}

function QuestionInput({
  page,
  item,
  value,
  rangeLabel,
  marked,
  onChange,
}: {
  page: QuestionPage;
  item: QuestionItem;
  value: string | number | undefined;
  rangeLabel: string;
  marked: boolean;
  onChange: (value: string | number) => void;
}) {
  const type = itemType(page, item);
  // Hinweis zur Zahl erst nach dem Verlassen des Felds, sonst stünde er schon beim Tippen der ersten Ziffer da.
  const [left, setLeft] = useState(false);

  if (type === "scale") {
    const { scale, minLabel, maxLabel } = scaleOf(page, item);
    const steps = Array.from({ length: Math.max(0, scale) }, (_, i) => i + 1);
    return (
      <div className="q-scale">
        <div className="q-scale-buttons" role="radiogroup">
          {steps.map((n) => (
            <button
              key={n}
              role="radio"
              aria-checked={value === n}
              aria-label={n === 1 ? `${n} (${minLabel})` : n === scale ? `${n} (${maxLabel})` : String(n)}
              className={"scale-button" + (value === n ? " scale-selected" : "")}
              onClick={() => onChange(n)}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="q-scale-labels">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      </div>
    );
  }

  if (type === "choice") {
    return (
      <div className="q-choice" role="radiogroup">
        {(item.options ?? []).map((option) => (
          <label key={option} className="q-option">
            <input
              type="radio"
              name={item.id}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    );
  }

  if (type === "text") {
    const text = String(value ?? "");
    return (
      <div className="q-textwrap">
        <textarea
          className="q-textarea"
          rows={4}
          maxLength={TEXT_MAX}
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
        <div className="q-counter">
          {text.length} / {TEXT_MAX}
        </div>
      </div>
    );
  }

  const showRange = (left || marked) && outOfRange(item, value);
  return (
    <div className="q-numberwrap">
      <input
        className="q-number"
        type="number"
        inputMode="numeric"
        step={1}
        min={item.min}
        max={item.max}
        value={value === undefined ? "" : String(value)}
        aria-invalid={showRange}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setLeft(true)}
      />
      {showRange && (
        <p className="q-range-hint" role="alert">
          {interpolate(rangeLabel, { min: item.min!, max: item.max! })}
        </p>
      )}
    </div>
  );
}
