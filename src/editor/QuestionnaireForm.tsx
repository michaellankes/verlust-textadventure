import { useState } from "react";
import type {
  QuestionItem,
  QuestionPage,
  QuestionType,
  Questionnaire,
  ScaleFields,
  Vars,
  Version,
} from "../types";
import { ConditionEditor, ImagePicker } from "./fields";

const TYPES: { value: QuestionType; label: string }[] = [
  { value: "scale", label: "Skala" },
  { value: "choice", label: "Auswahl" },
  { value: "text", label: "Freitext" },
  { value: "number", label: "Zahl" },
];
const VERSIONS: Version[] = ["A", "B", "C"];

/** Verschiebt ein Element in einer Liste um eine Stelle. */
function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/** Setzt ein Feld; ein leerer Wert entfernt es, damit story.json schlank bleibt. */
function withField<T extends object, K extends keyof T>(obj: T, key: K, value: T[K] | undefined): T {
  const next = { ...obj };
  if (value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) delete next[key];
  else next[key] = value;
  return next;
}

/** Häkchen A, B, C für `versions` an einer Seite oder Frage; keines angehakt heisst alle. */
function VersionChecks({
  value,
  onChange,
}: {
  value: Version[] | undefined;
  onChange: (versions: Version[]) => void;
}) {
  return (
    <>
      <span className="ed-hint">Nur in Version:</span>
      {VERSIONS.map((v) => (
        <label key={v} className="ed-check">
          <input
            type="checkbox"
            checked={value?.includes(v) ?? false}
            onChange={(e) =>
              onChange(VERSIONS.filter((x) => (x === v ? e.target.checked : value?.includes(x))))
            }
          />
          {v}
        </label>
      ))}
      <span className="ed-hint">(keine angehakt = alle)</span>
    </>
  );
}

const num = (raw: string): number | undefined => (raw.trim() === "" ? undefined : Number(raw));

/** Fragebogen nach dem Spiel: Seiten und Fragen als Formular, dazu roh als JSON. */
export function QuestionnaireForm({
  questionnaire,
  images,
  variables,
  onChange,
}: {
  questionnaire: Questionnaire | undefined;
  images: string[];
  variables: Vars;
  onChange: (q: Questionnaire | undefined) => void;
}) {
  const [showJson, setShowJson] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  if (!questionnaire) {
    return (
      <div>
        <p className="ed-hint">
          Kein Fragebogen angelegt. Nach dem Spiel kommt dann direkt die letzte Seite mit dem
          Link zum externen Fragebogen.
        </p>
        <button className="ed-mini ed-add" onClick={() => onChange({ intro: "", pages: [] })}>
          + Fragebogen anlegen
        </button>
      </div>
    );
  }

  const q = questionnaire;
  const setPages = (pages: QuestionPage[]) => onChange({ ...q, pages });
  const setPage = (i: number, page: QuestionPage) => setPages(q.pages.map((p, j) => (j === i ? page : p)));

  function applyJson() {
    try {
      const parsed = JSON.parse(jsonText) as Questionnaire;
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.pages)) {
        throw new Error("Der Fragebogen braucht eine Liste pages.");
      }
      onChange({ ...parsed, intro: parsed.intro ?? "" });
      setJsonError(null);
      setShowJson(false);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="questionnaire-form">
      <div className="ed-row">
        <span className="ed-hint">
          Erscheint nach der letzten Szene, vor der letzten Seite. Der externe Fragebogen-Link
          wird dann nicht mehr gezeigt.
        </span>
        <span className="ed-spacer" />
        <button
          className="ed-mini"
          onClick={() => {
            setJsonText(JSON.stringify(q, null, 2));
            setJsonError(null);
            setShowJson(!showJson);
          }}
        >
          {showJson ? "JSON schliessen" : "JSON anzeigen/bearbeiten"}
        </button>
        <button
          className="ed-mini"
          onClick={() => {
            if (window.confirm("Den ganzen Fragebogen entfernen?")) onChange(undefined);
          }}
        >
          ✕ Fragebogen entfernen
        </button>
      </div>

      {showJson && (
        <div className="json-editor">
          <textarea
            className="ed-textarea ed-json"
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            spellCheck={false}
          />
          {jsonError && <div className="ed-error">{jsonError}</div>}
          <button className="ed-button" onClick={applyJson}>
            JSON übernehmen
          </button>
        </div>
      )}

      <div className="ed-row">
        <label className="ed-label ed-grow">
          Einleitung (erste Seite des Fragebogens)
          <textarea
            className="ed-textarea"
            rows={3}
            value={q.intro}
            onChange={(e) => onChange({ ...q, intro: e.target.value })}
          />
        </label>
      </div>

      {q.pages.map((page, i) => (
        <PageForm
          key={i}
          page={page}
          images={images}
          variables={variables}
          index={i}
          count={q.pages.length}
          onChange={(p) => setPage(i, p)}
          onMove={(dir) => setPages(move(q.pages, i, dir))}
          onDelete={() => {
            if (window.confirm(`Seite „${page.id}“ mit allen Fragen löschen?`)) {
              setPages(q.pages.filter((_, j) => j !== i));
            }
          }}
        />
      ))}
      <button
        className="ed-mini ed-add"
        onClick={() =>
          setPages([
            ...q.pages,
            {
              id: `page_${q.pages.length + 1}`,
              type: "scale",
              scale: 7,
              minLabel: "",
              maxLabel: "",
              instruction: "",
              items: [],
            },
          ])
        }
      >
        + Seite
      </button>
    </div>
  );
}

function PageForm({
  page,
  images,
  variables,
  index,
  count,
  onChange,
  onMove,
  onDelete,
}: {
  page: QuestionPage;
  images: string[];
  variables: Vars;
  index: number;
  count: number;
  onChange: (page: QuestionPage) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const set = <K extends keyof QuestionPage>(key: K, value: QuestionPage[K] | undefined) =>
    onChange(withField(page, key, value));
  const setItems = (items: QuestionItem[]) => onChange({ ...page, items });

  return (
    <div className="ed-item q-page-form">
      <div className="ed-item-head">
        <span className="ed-badge">Seite {index + 1}</span>
        <span className="ed-spacer" />
        <button className="ed-mini" disabled={index === 0} onClick={() => onMove(-1)}>↑</button>
        <button className="ed-mini" disabled={index === count - 1} onClick={() => onMove(1)}>↓</button>
        <button className="ed-mini" onClick={onDelete}>✕</button>
      </div>
      <div className="ed-row">
        <label className="ed-label">
          id
          <input className="ed-input" value={page.id} onChange={(e) => onChange({ ...page, id: e.target.value })} />
        </label>
        <label className="ed-label">
          Standardtyp
          <select
            className="ed-select"
            value={page.type}
            onChange={(e) => onChange({ ...page, type: e.target.value as QuestionType })}
          >
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="ed-check">
          <input type="checkbox" checked={Boolean(page.shuffle)} onChange={(e) => set("shuffle", e.target.checked || undefined)} />
          Reihenfolge zufällig
        </label>
        <VersionChecks value={page.versions} onChange={(v) => set("versions", v)} />
      </div>
      <div className="ed-row">
        <label className="ed-label ed-grow">
          Anweisung
          <textarea
            className="ed-textarea"
            rows={2}
            value={page.instruction}
            onChange={(e) => onChange({ ...page, instruction: e.target.value })}
          />
        </label>
      </div>
      {page.type === "scale" && (
        <ScaleFieldsRow value={page} onChange={onChange} />
      )}

      <div className="q-items">
        {page.items.map((item, i) => (
          <ItemForm
            key={i}
            page={page}
            item={item}
            images={images}
            variables={variables}
            index={i}
            count={page.items.length}
            onChange={(it) => setItems(page.items.map((x, j) => (j === i ? it : x)))}
            onMove={(dir) => setItems(move(page.items, i, dir))}
            onDelete={() => setItems(page.items.filter((_, j) => j !== i))}
          />
        ))}
        <button
          className="ed-mini ed-add"
          onClick={() => setItems([...page.items, { id: `${page.id}_${page.items.length + 1}`, text: "" }])}
        >
          + Frage
        </button>
      </div>
    </div>
  );
}

/** Stufenzahl und Beschriftungen; leere Felder fallen beim Speichern weg. */
function ScaleFieldsRow<T extends ScaleFields>({
  value,
  onChange,
  inherited,
}: {
  value: T;
  onChange: (next: T) => void;
  /** Werte der Seite, als Platzhalter bei Fragen. */
  inherited?: ScaleFields;
}) {
  const clean = (key: keyof ScaleFields, v: number | string | undefined) =>
    onChange(withField(value, key, v as never));
  return (
    <div className="ed-row ed-sub">
      <label className="ed-label">
        Stufen
        <input
          className="ed-input ed-value"
          type="number"
          min={2}
          value={value.scale ?? ""}
          placeholder={inherited?.scale !== undefined ? String(inherited.scale) : ""}
          onChange={(e) => clean("scale", num(e.target.value))}
        />
      </label>
      <label className="ed-label ed-grow">
        Beschriftung links (1)
        <input
          className="ed-input"
          value={value.minLabel ?? ""}
          placeholder={inherited?.minLabel ?? ""}
          onChange={(e) => clean("minLabel", e.target.value)}
        />
      </label>
      <label className="ed-label ed-grow">
        Beschriftung rechts (höchste Stufe)
        <input
          className="ed-input"
          value={value.maxLabel ?? ""}
          placeholder={inherited?.maxLabel ?? ""}
          onChange={(e) => clean("maxLabel", e.target.value)}
        />
      </label>
    </div>
  );
}

function ItemForm({
  page,
  item,
  images,
  variables,
  index,
  count,
  onChange,
  onMove,
  onDelete,
}: {
  page: QuestionPage;
  item: QuestionItem;
  images: string[];
  variables: Vars;
  index: number;
  count: number;
  onChange: (item: QuestionItem) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const type = item.type ?? page.type;
  const set = <K extends keyof QuestionItem>(key: K, value: QuestionItem[K] | undefined) =>
    onChange(withField(item, key, value));
  const versionTexts = item.textByVersion ?? {};

  return (
    <div className="q-item-form">
      <div className="ed-row">
        <span className="ed-hint">{index + 1}.</span>
        <label className="ed-label">
          id
          <input className="ed-input" value={item.id} onChange={(e) => onChange({ ...item, id: e.target.value })} />
        </label>
        <label className="ed-label ed-grow">
          Fragetext
          <input className="ed-input" value={item.text} onChange={(e) => onChange({ ...item, text: e.target.value })} />
        </label>
        <label className="ed-label">
          Typ
          <select
            className="ed-select"
            value={item.type ?? ""}
            onChange={(e) => set("type", (e.target.value || undefined) as QuestionType | undefined)}
          >
            <option value="">wie Seite ({TYPES.find((t) => t.value === page.type)?.label})</option>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="ed-check">
          <input type="checkbox" checked={Boolean(item.optional)} onChange={(e) => set("optional", e.target.checked || undefined)} />
          optional
        </label>
        <button className="ed-mini" disabled={index === 0} onClick={() => onMove(-1)}>↑</button>
        <button className="ed-mini" disabled={index === count - 1} onClick={() => onMove(1)}>↓</button>
        <button className="ed-mini" onClick={onDelete}>✕</button>
      </div>

      {type === "scale" &&
        (item.type === "scale" ||
          item.scale !== undefined ||
          item.minLabel !== undefined ||
          item.maxLabel !== undefined) && (
          <ScaleFieldsRow value={item} inherited={page} onChange={onChange} />
        )}
      {type === "choice" && (
        <div className="ed-row ed-sub">
          <label className="ed-label ed-grow">
            Optionen (eine pro Zeile)
            <textarea
              className="ed-textarea"
              rows={Math.max(2, (item.options ?? []).length)}
              value={(item.options ?? []).join("\n")}
              onChange={(e) => set("options", e.target.value.split("\n"))}
              onBlur={(e) => set("options", e.target.value.split("\n").filter((o) => o.trim() !== ""))}
            />
          </label>
        </div>
      )}
      {type === "number" && (
        <div className="ed-row ed-sub">
          <label className="ed-label">
            min
            <input className="ed-input ed-value" type="number" value={item.min ?? ""} onChange={(e) => set("min", num(e.target.value))} />
          </label>
          <label className="ed-label">
            max
            <input className="ed-input ed-value" type="number" value={item.max ?? ""} onChange={(e) => set("max", num(e.target.value))} />
          </label>
        </div>
      )}

      <div className="ed-row ed-sub">
        <span className="ed-hint">Bild über der Frage</span>
        <ImagePicker value={item.image} images={images} onChange={(v) => set("image", v)} />
      </div>

      <div className="ed-row ed-sub">
        <VersionChecks value={item.versions} onChange={(v) => set("versions", v)} />
      </div>
      <div className="ed-sub">
        <span className="ed-hint">Nur zeigen, wenn am Spielende gilt (leer = immer)</span>
        <ConditionEditor cond={item.showIf} variables={variables} onChange={(c) => set("showIf", c)} />
      </div>

      <details className="ed-sub q-version-texts" open={Object.keys(versionTexts).length > 0}>
        <summary className="ed-hint">Anderer Text für einzelne Versionen</summary>
        {VERSIONS.map((v) => (
          <label key={v} className="ed-label ed-grow">
            Version {v} (leer = Fragetext)
            <input
              className="ed-input"
              value={versionTexts[v] ?? ""}
              onChange={(e) => {
                const next = withField(versionTexts, v, e.target.value);
                set("textByVersion", Object.keys(next).length > 0 ? next : undefined);
              }}
            />
          </label>
        ))}
      </details>
    </div>
  );
}
