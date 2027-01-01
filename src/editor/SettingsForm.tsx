import type { Meta, Story, Survey, Version } from "../types";
import { UI_DEFAULTS } from "../questionnaire";
import { QuestionnaireForm } from "./QuestionnaireForm";

/** Einstellungen: alles aus meta. */
export function SettingsForm({
  story,
  images,
  onChange,
}: {
  story: Story;
  /** Dateien aus img/, für die Bildauswahl im Fragebogen. */
  images: string[];
  onChange: (meta: Meta) => void;
}) {
  const meta = story.meta;
  const set = (patch: Partial<Meta>) => onChange({ ...meta, ...patch });
  /** Optionale Beschriftung: leer heisst, die Hülle nimmt ihren Standardtext. */
  const setUi = (key: string, value: string) => {
    const ui: Record<string, string> = { ...meta.ui };
    if (value) ui[key] = value;
    else delete ui[key];
    set({ ui: ui as Meta["ui"] });
  };

  /** Satz zur Version für {versionNote}; leere Felder fallen weg. */
  const setVersionNote = (version: Version, value: string) => {
    const notes = { ...meta.debriefVersionNote };
    if (value) notes[version] = value;
    else delete notes[version];
    const next = { ...meta, debriefVersionNote: notes };
    if (Object.keys(notes).length === 0) delete (next as Meta).debriefVersionNote;
    onChange(next);
  };

  const text = (label: string, key: keyof Meta, long = false) => (
    <label className="ed-label ed-grow">
      {label}
      {long ? (
        <textarea
          className="ed-textarea"
          rows={4}
          value={String(meta[key] ?? "")}
          onChange={(e) => set({ [key]: e.target.value } as Partial<Meta>)}
        />
      ) : (
        <input
          className="ed-input"
          value={String(meta[key] ?? "")}
          onChange={(e) => set({ [key]: e.target.value } as Partial<Meta>)}
        />
      )}
    </label>
  );

  const surveys = Object.entries(meta.surveys ?? {});

  function setSurveys(next: [string, Survey][]) {
    const out: Record<string, Survey> = {};
    for (const [name, survey] of next) {
      if (name) out[name] = survey;
    }
    set({ surveys: out });
  }

  return (
    <div className="settings-form">
      <h3 className="ed-heading">Allgemein</h3>
      <div className="ed-row">{text("Titel", "title")}</div>
      <div className="ed-row">
        <label className="ed-label">
          Startszene
          <select
            className="ed-select"
            value={meta.startScene}
            onChange={(e) => set({ startScene: e.target.value })}
          >
            {story.scenes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id}
              </option>
            ))}
          </select>
        </label>
        <label className="ed-label">
          Gewicht A
          <input
            className="ed-input ed-value"
            type="number"
            min={0}
            value={meta.versionWeights?.A ?? 0}
            onChange={(e) =>
              set({ versionWeights: { ...meta.versionWeights, A: Number(e.target.value) || 0 } })
            }
          />
        </label>
        <label className="ed-label">
          Gewicht B
          <input
            className="ed-input ed-value"
            type="number"
            min={0}
            value={meta.versionWeights?.B ?? 0}
            onChange={(e) =>
              set({ versionWeights: { ...meta.versionWeights, B: Number(e.target.value) || 0 } })
            }
          />
        </label>
        <label className="ed-label">
          Gewicht C
          <input
            className="ed-input ed-value"
            type="number"
            min={0}
            value={meta.versionWeights?.C ?? 0}
            onChange={(e) =>
              set({ versionWeights: { ...meta.versionWeights, C: Number(e.target.value) || 0 } })
            }
          />
        </label>
      </div>

      <h3 className="ed-heading">Erste und letzte Seite</h3>
      <div className="ed-row">{text("Einwilligungstext", "consentText", true)}</div>
      <div className="ed-row">
        {text("Titelbild nach der Einwilligung (z. B. title/titel.png; leer = kein Titelbildschirm)", "titleImage")}
        <label className="ed-label ed-grow">
          Knopf auf dem Titelbildschirm
          <input
            className="ed-input"
            value={meta.ui?.begin ?? ""}
            placeholder={UI_DEFAULTS.begin}
            onChange={(e) => setUi("begin", e.target.value)}
          />
        </label>
      </div>
      <div className="ed-row">
        {text(
          "Debrief-Text ({completionCode} = persönlicher Code, {versionNote} = Satz zur Version, siehe unten)",
          "debriefText",
          true,
        )}
      </div>
      <div className="ed-row">
        {(["A", "B", "C"] as const).map((v) => (
          <label key={v} className="ed-label ed-grow">
            Satz für {"{versionNote}"} in Version {v}
            <input
              className="ed-input"
              value={meta.debriefVersionNote?.[v] ?? ""}
              onChange={(e) => setVersionNote(v, e.target.value)}
            />
          </label>
        ))}
      </div>
      <div className="ed-row">{text("Fragebogen-Link", "questionnaireUrl")}</div>

      <h3 className="ed-heading">Checkpoint (Versionen B und C)</h3>
      <div className="ed-row">{text("Name des Checkpoints", "checkpointLabel")}</div>
      <div className="ed-row">{text("Hinweisseite vor der ersten Szene (darunter steht ein Muster des Knopfs)", "checkpointIntro", true)}</div>
      <div className="ed-row">{text("Meldung beim Setzen", "checkpointMessage")}</div>
      <div className="ed-row">
        {text("Hinweis auf den Knopf in der Szene mit „Prompt danach“ (nur Version B)", "returnAvailableMessage")}
      </div>

      <h3 className="ed-heading">Prompt (Version C)</h3>
      <div className="ed-row">{text("Prompt-Text", "prompt", true)}</div>
      <div className="ed-row">
        {text("Knopf: zurück zum Checkpoint", "promptBack")}
        {text("Knopf: weiter", "promptContinue")}
      </div>

      <h3 className="ed-heading">Beschriftungen der Hülle</h3>
      <div className="ed-row">
        <label className="ed-label ed-grow">
          Weiter (Survey)
          <input
            className="ed-input"
            value={meta.ui?.continue ?? ""}
            onChange={(e) => set({ ui: { ...meta.ui, continue: e.target.value } })}
          />
        </label>
        <label className="ed-label ed-grow">
          Start-Knopf
          <input
            className="ed-input"
            value={meta.ui?.start ?? ""}
            onChange={(e) => set({ ui: { ...meta.ui, start: e.target.value } })}
          />
        </label>
      </div>
      <div className="ed-row">
        <label className="ed-label ed-grow">
          Checkpoint-Knopf ohne Checkpoint
          <input
            className="ed-input"
            value={meta.ui?.noCheckpoint ?? ""}
            onChange={(e) => set({ ui: { ...meta.ui, noCheckpoint: e.target.value } })}
          />
        </label>
        <label className="ed-label ed-grow">
          Checkpoint-Knopf mit Checkpoint ({"{checkpointLabel}"} wird ersetzt)
          <input
            className="ed-input"
            value={meta.ui?.returnTo ?? ""}
            onChange={(e) => set({ ui: { ...meta.ui, returnTo: e.target.value } })}
          />
        </label>
      </div>
      <div className="ed-row">
        <label className="ed-label ed-grow">
          Fragebogen: Fortschritt ({"{current}"} und {"{total}"} werden ersetzt)
          <input
            className="ed-input"
            value={meta.ui?.progress ?? ""}
            placeholder={UI_DEFAULTS.progress}
            onChange={(e) => setUi("progress", e.target.value)}
          />
        </label>
        <label className="ed-label ed-grow">
          Fragebogen: Hinweis bei fehlenden Antworten
          <input
            className="ed-input"
            value={meta.ui?.required ?? ""}
            placeholder={UI_DEFAULTS.required}
            onChange={(e) => setUi("required", e.target.value)}
          />
        </label>
      </div>
      <div className="ed-row">
        <label className="ed-label ed-grow">
          Fragebogen: Hinweis bei Zahl ausserhalb der Grenzen ({"{min}"} und {"{max}"} werden ersetzt)
          <input
            className="ed-input"
            value={meta.ui?.range ?? ""}
            placeholder={UI_DEFAULTS.range}
            onChange={(e) => setUi("range", e.target.value)}
          />
        </label>
        <label className="ed-label ed-grow">
          Fragebogen: Zurück-Knopf (ab Seite 2)
          <input
            className="ed-input"
            value={meta.ui?.back ?? ""}
            placeholder={UI_DEFAULTS.back}
            onChange={(e) => setUi("back", e.target.value)}
          />
        </label>
      </div>
      <div className="ed-row">
        <label className="ed-label ed-grow">
          Häkchen der Einwilligung
          <input
            className="ed-input"
            value={meta.ui?.agree ?? ""}
            placeholder={UI_DEFAULTS.agree}
            onChange={(e) => setUi("agree", e.target.value)}
          />
        </label>
      </div>

      <h3 className="ed-heading">Surveys</h3>
      {surveys.map(([name, survey], i) => (
        <div key={i} className="ed-item">
          <div className="ed-row">
            <label className="ed-label">
              Name
              <input
                className="ed-input"
                value={name}
                onChange={(e) =>
                  setSurveys(surveys.map((s, j) => (j === i ? [e.target.value, s[1]] : s)))
                }
              />
            </label>
            <label className="ed-label">
              Skala 1 bis
              <input
                className="ed-input ed-value"
                type="number"
                min={2}
                value={survey.scale}
                onChange={(e) =>
                  setSurveys(
                    surveys.map((s, j) =>
                      j === i ? [s[0], { ...s[1], scale: Number(e.target.value) || 2 }] : s,
                    ),
                  )
                }
              />
            </label>
            {(["minLabel", "maxLabel"] as const).map((field) => (
              <label key={field} className="ed-label">
                {field === "minLabel" ? "Beschriftung links" : "Beschriftung rechts"}
                <input
                  className="ed-input"
                  value={survey[field] ?? ""}
                  onChange={(e) =>
                    setSurveys(
                      surveys.map((s, j) => {
                        if (j !== i) return s;
                        const next: Survey = { ...s[1] };
                        if (e.target.value) next[field] = e.target.value;
                        else delete next[field];
                        return [s[0], next];
                      }),
                    )
                  }
                />
              </label>
            ))}
            <span className="ed-spacer" />
            <button
              className="ed-mini"
              onClick={() => setSurveys(surveys.filter((_, j) => j !== i))}
            >
              ✕ Survey löschen
            </button>
          </div>
          <label className="ed-label ed-grow">
            Items (eins pro Zeile)
            <textarea
              className="ed-textarea"
              rows={4}
              value={survey.items.join("\n")}
              onChange={(e) =>
                setSurveys(
                  surveys.map((s, j) =>
                    j === i
                      ? [s[0], { ...s[1], items: e.target.value.split("\n").filter((x) => x !== "") }]
                      : s,
                  ),
                )
              }
            />
          </label>
        </div>
      ))}
      <button
        className="ed-mini ed-add"
        onClick={() => setSurveys([...surveys, [`survey_${surveys.length + 1}`, { scale: 7, items: [] }]])}
      >
        + Survey
      </button>

      <h3 className="ed-heading">Fragebogen</h3>
      <QuestionnaireForm
        questionnaire={meta.questionnaire}
        images={images}
        variables={story.variables}
        onChange={(questionnaire) => {
          const next = { ...meta, questionnaire };
          if (!questionnaire) delete next.questionnaire;
          onChange(next);
        }}
      />
    </div>
  );
}
