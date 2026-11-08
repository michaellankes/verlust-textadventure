// Wiederverwendbare Formular-Bausteine des Editors.

import type { Condition, Vars, VarValue } from "../types";

/** Zahl, wenn die Variable eine Zahl ist oder der Text wie eine Zahl aussieht; sonst Text. */
export function parseValue(raw: string, reference?: VarValue): VarValue {
  if (typeof reference === "number") {
    const num = Number(raw);
    return Number.isNaN(num) ? 0 : num;
  }
  if (raw.trim() !== "" && !Number.isNaN(Number(raw))) return Number(raw);
  return raw;
}

/** Dropdown über alle angelegten Variablen (inklusive der reservierten `returns`). */
export function VarSelect({
  value,
  variables,
  onChange,
  allowEmpty = false,
}: {
  value: string;
  variables: Vars;
  onChange: (name: string) => void;
  allowEmpty?: boolean;
}) {
  const names = Object.keys(variables);
  if (!names.includes("returns")) names.push("returns");
  return (
    <select
      className="ed-select"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {allowEmpty && <option value="">–</option>}
      {names.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
      {value && !names.includes(value) && <option value={value}>{value}</option>}
    </select>
  );
}

/** Bildauswahl mit Vorschau aus dem img/-Ordner. */
export function ImagePicker({
  value,
  images,
  onChange,
  emptyLabel = "(kein Bild)",
}: {
  value: string | undefined;
  images: string[];
  onChange: (value: string | undefined) => void;
  emptyLabel?: string;
}) {
  const known = value !== undefined && images.includes(value);
  return (
    <span className="image-picker">
      <select
        className="ed-select"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? undefined : e.target.value)}
      >
        <option value="">{emptyLabel}</option>
        {images.map((file) => (
          <option key={file} value={file}>
            {file.replace(/^img\//, "")}
          </option>
        ))}
        {value !== undefined && !known && <option value={value}>{value}</option>}
      </select>
      {value && <img className="image-picker-preview" src={value} alt="" />}
    </span>
  );
}

// --- Bedingungen ---------------------------------------------------------

interface CondEntry {
  variable: string;
  op: "eq" | "gte" | "lte";
  value: string;
}

export function conditionToEntries(cond: Condition | undefined): CondEntry[] {
  if (!cond) return [];
  const entries: CondEntry[] = [];
  for (const [variable, value] of Object.entries(cond)) {
    if (typeof value === "object" && value !== null) {
      if (value.gte !== undefined) entries.push({ variable, op: "gte", value: String(value.gte) });
      if (value.lte !== undefined) entries.push({ variable, op: "lte", value: String(value.lte) });
    } else {
      entries.push({ variable, op: "eq", value: String(value) });
    }
  }
  return entries;
}

export function entriesToCondition(
  entries: CondEntry[],
  variables: Vars,
): Condition | undefined {
  const cond: Condition = {};
  for (const entry of entries) {
    if (!entry.variable) continue;
    if (entry.op === "eq") {
      cond[entry.variable] = parseValue(entry.value, variables[entry.variable]);
    } else {
      const prev = cond[entry.variable];
      const obj: { gte?: number; lte?: number } =
        typeof prev === "object" && prev !== null ? prev : {};
      const num = Number(entry.value);
      obj[entry.op] = Number.isNaN(num) ? 0 : num;
      cond[entry.variable] = obj;
    }
  }
  return Object.keys(cond).length > 0 ? cond : undefined;
}

const OP_LABELS: Record<CondEntry["op"], string> = { eq: "=", gte: "≥", lte: "≤" };

/** Bedingung (UND-verknüpft) als Zeilen: Variable, Vergleich, Wert. */
export function ConditionEditor({
  cond,
  variables,
  onChange,
}: {
  cond: Condition | undefined;
  variables: Vars;
  onChange: (cond: Condition | undefined) => void;
}) {
  const entries = conditionToEntries(cond);
  const apply = (next: CondEntry[]) => onChange(entriesToCondition(next, variables));
  const firstVar = Object.keys(variables)[0] ?? "returns";

  return (
    <div className="cond-editor">
      {entries.map((entry, i) => (
        <div key={i} className="ed-row">
          <VarSelect
            value={entry.variable}
            variables={variables}
            onChange={(variable) =>
              apply(entries.map((e, j) => (j === i ? { ...e, variable } : e)))
            }
          />
          <select
            className="ed-select ed-op"
            value={entry.op}
            onChange={(e) =>
              apply(
                entries.map((en, j) =>
                  j === i ? { ...en, op: e.target.value as CondEntry["op"] } : en,
                ),
              )
            }
          >
            {(Object.keys(OP_LABELS) as CondEntry["op"][]).map((op) => (
              <option key={op} value={op}>
                {OP_LABELS[op]}
              </option>
            ))}
          </select>
          <input
            className="ed-input ed-value"
            value={entry.value}
            onChange={(e) =>
              apply(entries.map((en, j) => (j === i ? { ...en, value: e.target.value } : en)))
            }
          />
          <button
            className="ed-mini"
            title="Bedingung entfernen"
            onClick={() => apply(entries.filter((_, j) => j !== i))}
          >
            ✕
          </button>
        </div>
      ))}
      <button
        className="ed-mini ed-add"
        onClick={() => apply([...entries, { variable: firstVar, op: "eq", value: "" }])}
      >
        + Bedingung
      </button>
    </div>
  );
}

// --- Effekte --------------------------------------------------------------

/** Effekte: Zahlen addieren, Texte setzen. Zeilen aus Variable und Wert. */
export function EffectsEditor({
  effects,
  variables,
  onChange,
}: {
  effects: Record<string, VarValue> | undefined;
  variables: Vars;
  onChange: (effects: Record<string, VarValue>) => void;
}) {
  const entries = Object.entries(effects ?? {});
  const firstVar = Object.keys(variables)[0] ?? "returns";

  const apply = (next: [string, VarValue][]) => {
    const out: Record<string, VarValue> = {};
    for (const [name, value] of next) {
      if (name) out[name] = value;
    }
    onChange(out);
  };

  return (
    <div className="effects-editor">
      {entries.map(([name, value], i) => (
        <div key={i} className="ed-row">
          <VarSelect
            value={name}
            variables={variables}
            onChange={(variable) =>
              apply(entries.map((e, j) => (j === i ? [variable, e[1]] : e)))
            }
          />
          <span className="ed-hint">{typeof variables[name] === "number" ? "+" : "="}</span>
          <input
            className="ed-input ed-value"
            value={String(value)}
            onChange={(e) =>
              apply(
                entries.map((en, j) =>
                  j === i ? [en[0], parseValue(e.target.value, variables[en[0]])] : en,
                ),
              )
            }
          />
          <button
            className="ed-mini"
            title="Effekt entfernen"
            onClick={() => apply(entries.filter((_, j) => j !== i))}
          >
            ✕
          </button>
        </div>
      ))}
      <button
        className="ed-mini ed-add"
        onClick={() => apply([...entries, [firstVar, typeof variables[firstVar] === "number" ? 1 : ""]])}
      >
        + Effekt
      </button>
    </div>
  );
}
