import { useState } from "react";
import type { Story, Vars } from "../types";
import { parseValue } from "./fields";

/** Variablen anlegen und Startwerte setzen. `returns` ist reserviert. */
export function VariablesForm({
  story,
  onChange,
}: {
  story: Story;
  onChange: (variables: Vars) => void;
}) {
  const [newName, setNewName] = useState("");
  const [newValue, setNewValue] = useState("");
  const entries = Object.entries(story.variables);

  function addVariable() {
    const name = newName.trim();
    if (!name || !/^\w+$/.test(name) || name in story.variables || name === "returns") return;
    onChange({ ...story.variables, [name]: parseValue(newValue) });
    setNewName("");
    setNewValue("");
  }

  return (
    <div className="variables-form">
      <p className="ed-hint">
        Zahlen werden durch Effekte addiert, Texte gesetzt. Der Startwert bestimmt den Typ.
        Die Variable <code>returns</code> ist reserviert und zählt die Rückkehren zum Checkpoint.
      </p>
      {entries.map(([name, value]) => (
        <div key={name} className="ed-row">
          <span className="ed-var-name">{name}</span>
          <span className="ed-hint">{typeof value === "number" ? "Zahl" : "Text"}</span>
          <input
            className="ed-input ed-value"
            value={String(value)}
            disabled={name === "returns"}
            onChange={(e) =>
              onChange({
                ...story.variables,
                [name]: typeof value === "number" ? Number(e.target.value) || 0 : e.target.value,
              })
            }
          />
          {name !== "returns" && (
            <button
              className="ed-mini"
              onClick={() => {
                if (!window.confirm(`Variable "${name}" löschen?`)) return;
                const next = { ...story.variables };
                delete next[name];
                onChange(next);
              }}
            >
              ✕
            </button>
          )}
        </div>
      ))}
      <div className="ed-row">
        <input
          className="ed-input"
          placeholder="neuer Name (Buchstaben, Ziffern, _)"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <input
          className="ed-input ed-value"
          placeholder="Startwert"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
        />
        <button className="ed-mini ed-add" onClick={addVariable}>
          + Variable
        </button>
      </div>
    </div>
  );
}
