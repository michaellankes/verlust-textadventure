import type { TextBlock, Vars } from "../types";
import { INPUT_MAX_LENGTH, checkCondition, interpolate, sanitizeName } from "../engine";

/**
 * Rendert die Textbausteine einer Szene als Fliesstext:
 * `say` als Text, `choose` als anklickbare Wörter im Satz, `input` als Eingabefeld im Satz.
 * Bausteine mit `if` erscheinen nur, wenn die Bedingung stimmt.
 */
export function TextBlocks({
  blocks,
  vars,
  onSetVariable,
  onCommitInput,
  shout = false,
}: {
  blocks: TextBlock[];
  vars: Vars;
  /** Szene mit `shout: true`: eingesetzte Variablen in Grossbuchstaben. */
  shout?: boolean;
  onSetVariable: (name: string, value: string, source?: "choose") => void;
  /** Eingabefeld verlassen: der Wert gilt als abgegeben (wird geloggt). */
  onCommitInput: (name: string) => void;
}) {
  return (
    <p className="scene-text">
      {blocks.map((block, i) => {
        if (!checkCondition(block.if, vars)) return null;

        if (block.choose && block.options) {
          const varName = block.choose;
          const selected = vars[varName];
          return (
            <span key={i} className="inline-choose">
              {block.options.map((option, j) => (
                <span key={j}>
                  {j > 0 && <span className="choose-separator"> / </span>}
                  <button
                    className={
                      "choose-option" + (selected === option ? " choose-selected" : "")
                    }
                    onClick={() => onSetVariable(varName, option, "choose")}
                  >
                    {interpolate(option, vars, shout)}
                  </button>
                </span>
              ))}
            </span>
          );
        }

        if (block.input) {
          const varName = block.input;
          const value = String(vars[varName] ?? "");
          return (
            <input
              key={i}
              // Leeres Pflichtfeld (nur Leerzeichen zählen als leer) wird hervorgehoben.
              className={"inline-input" + (value.trim() === "" ? " inline-input-empty" : "")}
              type="text"
              value={value}
              placeholder={block.placeholder ?? ""}
              maxLength={INPUT_MAX_LENGTH * 2}
              autoComplete="off"
              spellCheck={false}
              // Nur Buchstaben, Leerzeichen, Bindestrich, Apostroph; höchstens 20 Zeichen (engine.ts).
              onChange={(e) => onSetVariable(varName, sanitizeName(e.target.value))}
              onBlur={() => onCommitInput(varName)}
            />
          );
        }

        if (block.say !== undefined) {
          return <span key={i}>{interpolate(block.say, vars, shout)}</span>;
        }

        return null;
      })}
    </p>
  );
}
