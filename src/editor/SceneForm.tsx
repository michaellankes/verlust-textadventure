import { useEffect, useState } from "react";
import type { Choice, NextRule, Scene, Story, TextBlock } from "../types";
import { SceneImage } from "../components/SceneImage";
import { ConditionEditor, EffectsEditor, ImagePicker, VarSelect } from "./fields";

/** Formular für die gewählte Szene: Felder, Textbausteine, Entscheidungen, JSON. */
export function SceneForm({
  story,
  scene,
  images,
  onChange,
  onRenameId,
}: {
  story: Story;
  scene: Scene;
  images: string[];
  onChange: (scene: Scene) => void;
  onRenameId: (oldId: string, newId: string) => void;
}) {
  const [showJson, setShowJson] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);
  // ID wird erst beim Verlassen des Felds übernommen (Umbenennen zieht Verweise nach).
  const [idDraft, setIdDraft] = useState(scene.id);
  useEffect(() => setIdDraft(scene.id), [scene.id]);

  const variables = story.variables;
  const sceneIds = story.scenes.map((s) => s.id);
  const surveyNames = Object.keys(story.meta.surveys ?? {});

  const set = (patch: Partial<Scene>) => onChange({ ...scene, ...patch });

  function commitId() {
    const newId = idDraft.trim();
    if (newId === scene.id) return;
    if (!newId || sceneIds.includes(newId)) {
      setIdDraft(scene.id); // leer oder doppelt: zurücksetzen
      return;
    }
    onRenameId(scene.id, newId);
  }

  function applyJson() {
    try {
      const parsed = JSON.parse(jsonText) as Scene;
      if (!parsed || typeof parsed.id !== "string" || !parsed.id) {
        throw new Error("Die Szene braucht eine id.");
      }
      if (parsed.id !== scene.id && sceneIds.includes(parsed.id)) {
        throw new Error(`Die ID "${parsed.id}" ist schon vergeben.`);
      }
      parsed.text = Array.isArray(parsed.text) ? parsed.text : [];
      parsed.choices = Array.isArray(parsed.choices) ? parsed.choices : [];
      setJsonError(null);
      if (parsed.id !== scene.id) {
        onRenameId(scene.id, parsed.id);
        onChange({ ...parsed, id: parsed.id });
      } else {
        onChange(parsed);
      }
      setShowJson(false);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : String(err));
    }
  }

  // --- Textbausteine ---
  const blocks = scene.text;
  const setBlocks = (text: TextBlock[]) => set({ text });
  const updateBlock = (i: number, patch: Partial<TextBlock>) =>
    setBlocks(blocks.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const moveBlock = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    setBlocks(next);
  };

  // --- Entscheidungen ---
  const choices = scene.choices;
  const setChoices = (next: Choice[]) => set({ choices: next });
  const updateChoice = (i: number, patch: Partial<Choice>) =>
    setChoices(choices.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const moveChoice = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= choices.length) return;
    const next = [...choices];
    [next[i], next[j]] = [next[j], next[i]];
    setChoices(next);
  };

  return (
    <div className="scene-form">
      <div className="ed-row">
        <label className="ed-label">
          ID
          <input
            className="ed-input"
            value={idDraft}
            onChange={(e) => setIdDraft(e.target.value)}
            onBlur={commitId}
          />
        </label>
        <label className="ed-label ed-grow">
          Titel
          <input
            className="ed-input"
            value={scene.title ?? ""}
            onChange={(e) => set({ title: e.target.value })}
          />
        </label>
        <button className="ed-mini" onClick={() => {
          setJsonText(JSON.stringify(scene, null, 2));
          setJsonError(null);
          setShowJson(!showJson);
        }}>
          {showJson ? "JSON schliessen" : "JSON anzeigen/bearbeiten"}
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
        <label className="ed-label">
          Bild
          <ImagePicker
            value={scene.image}
            images={images}
            onChange={(image) => {
              const next = { ...scene };
              if (image === undefined) delete next.image;
              else next.image = image;
              onChange(next);
            }}
          />
        </label>
      </div>

      <div className="ed-row">
        <label className="ed-check">
          <input
            type="checkbox"
            checked={Boolean(scene.overlay)}
            onChange={(e) => {
              const next = { ...scene };
              if (e.target.checked) {
                next.overlay = { file: images[0] ?? "", x: 0.5, y: 0.9, scale: 1 };
              } else {
                delete next.overlay;
              }
              onChange(next);
            }}
          />
          Overlay (Figur über dem Hintergrund)
        </label>
        <label className="ed-check">
          <input
            type="checkbox"
            checked={Boolean(scene.checkpoint)}
            onChange={(e) => {
              const next = { ...scene };
              if (e.target.checked) next.checkpoint = true;
              else delete next.checkpoint;
              onChange(next);
            }}
          />
          Checkpoint
        </label>
        <label className="ed-check">
          <input
            type="checkbox"
            checked={Boolean(scene.promptAfter)}
            onChange={(e) => {
              const next = { ...scene };
              if (e.target.checked) next.promptAfter = true;
              else delete next.promptAfter;
              onChange(next);
            }}
          />
          Prompt danach
        </label>
        <label className="ed-label">
          Survey
          <select
            className="ed-select"
            value={scene.survey ?? ""}
            onChange={(e) => {
              const next = { ...scene };
              if (e.target.value) next.survey = e.target.value;
              else delete next.survey;
              onChange(next);
            }}
          >
            <option value="">–</option>
            {surveyNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {scene.overlay && (
        <div className="overlay-editor">
          <div className="ed-row">
            <label className="ed-label">
              Overlay-Datei
              <ImagePicker
                value={scene.overlay.file || undefined}
                images={images}
                onChange={(file) =>
                  set({ overlay: { ...scene.overlay!, file: file ?? "" } })
                }
              />
            </label>
            <label className="ed-label">
              Grösse
              <input
                className="ed-input ed-value"
                type="number"
                step={0.25}
                min={0.25}
                value={scene.overlay.scale ?? 1}
                onChange={(e) =>
                  set({ overlay: { ...scene.overlay!, scale: Number(e.target.value) || 1 } })
                }
              />
            </label>
            <span className="ed-hint">
              x {scene.overlay.x.toFixed(2)} · y {scene.overlay.y.toFixed(2)} — Klick in die
              Vorschau setzt die Position (Ankerpunkt unten Mitte)
            </span>
          </div>
          <div className="overlay-preview">
            <SceneImage
              src={scene.image ?? null}
              overlay={scene.overlay.file ? scene.overlay : null}
              onClickPosition={(x, y) => set({ overlay: { ...scene.overlay!, x, y } })}
            />
          </div>
        </div>
      )}

      <h3 className="ed-heading">Textbausteine</h3>
      <div className="block-list">
        {blocks.map((block, i) => {
          const type = block.choose ? "choose" : block.input ? "input" : "say";
          return (
            <div key={i} className="ed-item">
              <div className="ed-item-head">
                <span className="ed-badge">
                  {type === "say" ? "Text" : type === "choose" ? "Auswahl im Satz" : "Eingabe im Satz"}
                </span>
                <span className="ed-spacer" />
                <button className="ed-mini" disabled={i === 0} onClick={() => moveBlock(i, -1)}>↑</button>
                <button className="ed-mini" disabled={i === blocks.length - 1} onClick={() => moveBlock(i, 1)}>↓</button>
                <button className="ed-mini" onClick={() => setBlocks(blocks.filter((_, j) => j !== i))}>✕</button>
              </div>

              {type === "say" && (
                <textarea
                  className="ed-textarea"
                  rows={2}
                  value={block.say ?? ""}
                  onChange={(e) => updateBlock(i, { say: e.target.value })}
                  placeholder="Text ({variable} wird ersetzt)"
                />
              )}
              {type === "choose" && (
                <div className="ed-row">
                  <label className="ed-label">
                    Variable
                    <VarSelect
                      value={block.choose ?? ""}
                      variables={variables}
                      onChange={(name) => updateBlock(i, { choose: name })}
                    />
                  </label>
                  <label className="ed-label ed-grow">
                    Optionen (eine pro Zeile)
                    <textarea
                      className="ed-textarea"
                      rows={3}
                      value={(block.options ?? []).join("\n")}
                      onChange={(e) =>
                        updateBlock(i, {
                          options: e.target.value.split("\n").filter((o) => o !== ""),
                        })
                      }
                    />
                  </label>
                </div>
              )}
              {type === "input" && (
                <div className="ed-row">
                  <label className="ed-label">
                    Variable
                    <VarSelect
                      value={block.input ?? ""}
                      variables={variables}
                      onChange={(name) => updateBlock(i, { input: name })}
                    />
                  </label>
                  <label className="ed-label ed-grow">
                    Platzhaltertext
                    <input
                      className="ed-input"
                      value={block.placeholder ?? ""}
                      onChange={(e) => updateBlock(i, { placeholder: e.target.value })}
                    />
                  </label>
                </div>
              )}

              <div className="ed-row ed-sub">
                <label className="ed-label">
                  Bildwechsel
                  <ImagePicker
                    value={block.image}
                    images={images}
                    onChange={(image) => {
                      const next = { ...block };
                      if (image === undefined) delete next.image;
                      else next.image = image;
                      setBlocks(blocks.map((b, j) => (j === i ? next : b)));
                    }}
                    emptyLabel="(kein Wechsel)"
                  />
                </label>
                <div className="ed-label">
                  Nur zeigen wenn
                  <ConditionEditor
                    cond={block.if}
                    variables={variables}
                    onChange={(cond) => {
                      const next = { ...block };
                      if (cond) next.if = cond;
                      else delete next.if;
                      setBlocks(blocks.map((b, j) => (j === i ? next : b)));
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
        <div className="ed-row">
          <button className="ed-mini ed-add" onClick={() => setBlocks([...blocks, { say: "" }])}>
            + Text
          </button>
          <button
            className="ed-mini ed-add"
            onClick={() =>
              setBlocks([
                ...blocks,
                { choose: Object.keys(variables)[0] ?? "", options: [] },
              ])
            }
          >
            + Auswahl im Satz
          </button>
          <button
            className="ed-mini ed-add"
            onClick={() =>
              setBlocks([...blocks, { input: Object.keys(variables)[0] ?? "", placeholder: "" }])
            }
          >
            + Eingabe im Satz
          </button>
        </div>
      </div>

      <h3 className="ed-heading">Entscheidungen</h3>
      <div className="choice-list">
        {choices.map((choice, i) => (
          <div key={i} className="ed-item">
            <div className="ed-item-head">
              <span className="ed-badge">Entscheidung {i + 1}</span>
              <span className="ed-spacer" />
              <button className="ed-mini" disabled={i === 0} onClick={() => moveChoice(i, -1)}>↑</button>
              <button className="ed-mini" disabled={i === choices.length - 1} onClick={() => moveChoice(i, 1)}>↓</button>
              <button className="ed-mini" onClick={() => setChoices(choices.filter((_, j) => j !== i))}>✕</button>
            </div>
            <div className="ed-row">
              <label className="ed-label ed-grow">
                Beschriftung
                <input
                  className="ed-input"
                  value={choice.label}
                  onChange={(e) => updateChoice(i, { label: e.target.value })}
                />
              </label>
              <label className="ed-label">
                Erste Wahl merken in
                <VarSelect
                  value={choice.remember ?? ""}
                  variables={variables}
                  allowEmpty
                  onChange={(name) => {
                    const next = { ...choice };
                    if (name) next.remember = name;
                    else delete next.remember;
                    setChoices(choices.map((c, j) => (j === i ? next : c)));
                  }}
                />
              </label>
            </div>
            <div className="ed-row ed-sub">
              <div className="ed-label">
                Effekte
                <EffectsEditor
                  effects={choice.effects}
                  variables={variables}
                  onChange={(effects) => updateChoice(i, { effects })}
                />
              </div>
            </div>
            <NextEditor
              next={choice.next}
              sceneIds={sceneIds}
              story={story}
              onChange={(next) => updateChoice(i, { next })}
            />
          </div>
        ))}
        <button
          className="ed-mini ed-add"
          onClick={() =>
            setChoices([...choices, { label: "", effects: {}, next: "END" }])
          }
        >
          + Entscheidung
        </button>
      </div>
    </div>
  );
}

/** Ziel einer Entscheidung: einfache Szenen-ID/END oder if/goto-Regeln. */
function NextEditor({
  next,
  sceneIds,
  story,
  onChange,
}: {
  next: Choice["next"];
  sceneIds: string[];
  story: Story;
  onChange: (next: Choice["next"]) => void;
}) {
  const isRules = typeof next !== "string";

  const targetSelect = (value: string, set: (v: string) => void) => (
    <select className="ed-select" value={value} onChange={(e) => set(e.target.value)}>
      {sceneIds.map((id) => (
        <option key={id} value={id}>
          {id}
        </option>
      ))}
      <option value="END">END</option>
      {!sceneIds.includes(value) && value !== "END" && <option value={value}>{value}</option>}
    </select>
  );

  return (
    <div className="next-editor ed-sub">
      <div className="ed-row">
        <span className="ed-hint">Ziel:</span>
        <label className="ed-check">
          <input
            type="radio"
            checked={!isRules}
            onChange={() => onChange(typeof next === "string" ? next : next[0]?.goto ?? "END")}
          />
          eine Szene
        </label>
        <label className="ed-check">
          <input
            type="radio"
            checked={isRules}
            onChange={() =>
              onChange(typeof next === "string" ? [{ goto: next }] : next)
            }
          />
          Regeln (erste passende gilt)
        </label>
        {!isRules && targetSelect(next as string, (v) => onChange(v))}
      </div>
      {isRules && (
        <div className="rule-list">
          {(next as NextRule[]).map((rule, i) => (
            <div key={i} className="ed-row ed-rule">
              <span className="ed-hint">{i + 1}.</span>
              <div className="ed-label">
                wenn
                <ConditionEditor
                  cond={rule.if}
                  variables={story.variables}
                  onChange={(cond) => {
                    const rules = (next as NextRule[]).map((r, j) => {
                      if (j !== i) return r;
                      const nr: NextRule = { goto: r.goto };
                      if (cond) nr.if = cond;
                      return nr;
                    });
                    onChange(rules);
                  }}
                />
              </div>
              <label className="ed-label">
                dann nach
                {targetSelect(rule.goto, (goto) =>
                  onChange((next as NextRule[]).map((r, j) => (j === i ? { ...r, goto } : r))),
                )}
              </label>
              <button
                className="ed-mini"
                disabled={i === 0}
                onClick={() => {
                  const rules = [...(next as NextRule[])];
                  [rules[i - 1], rules[i]] = [rules[i], rules[i - 1]];
                  onChange(rules);
                }}
              >
                ↑
              </button>
              <button
                className="ed-mini"
                onClick={() => onChange((next as NextRule[]).filter((_, j) => j !== i))}
              >
                ✕
              </button>
            </div>
          ))}
          <button
            className="ed-mini ed-add"
            onClick={() => onChange([...(next as NextRule[]), { goto: "END" }])}
          >
            + Regel
          </button>
        </div>
      )}
    </div>
  );
}
