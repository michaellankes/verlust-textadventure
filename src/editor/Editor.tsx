import { useEffect, useMemo, useState } from "react";
import type { Meta, NextRule, Scene, Story, Vars, Version } from "../types";
import { validateStory } from "./validate";
import { SceneForm } from "./SceneForm";
import { SettingsForm } from "./SettingsForm";
import { VariablesForm } from "./VariablesForm";
import { ImportExport } from "./ImportExport";
import { PixelConverter } from "./PixelConverter";

const DRAFT_KEY = "editor_draft";
const PREVIEW_KEY = "preview_story";

type Tab = "scenes" | "settings" | "variables" | "import" | "pixel";

export function Editor() {
  const [story, setStoryState] = useState<Story | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fromDraft, setFromDraft] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>("scenes");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] = useState<Version>("A");
  const [showErrors, setShowErrors] = useState(false);

  // Jede Änderung landet sofort im Entwurf (localStorage), damit nichts verloren geht.
  function setStory(next: Story) {
    setStoryState(next);
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // voller oder gesperrter Speicher: Änderungen bleiben im Editor sichtbar
    }
  }

  useEffect(() => {
    try {
      const draft = localStorage.getItem(DRAFT_KEY);
      if (draft) {
        setStoryState(JSON.parse(draft) as Story);
        setFromDraft(true);
        return;
      }
    } catch {
      // kaputter Entwurf: unten frisch laden
    }
    void loadFromFile();
  }, []);

  useEffect(() => {
    fetch("img/images.json")
      .then((res) => (res.ok ? res.json() : []))
      .then((names: string[]) => setImages(names.map((n) => `img/${n}`)))
      .catch(() => setImages([]));
  }, []);

  async function loadFromFile() {
    try {
      const res = await fetch("story.json");
      if (!res.ok) throw new Error(`story.json: HTTP ${res.status}`);
      const data = (await res.json()) as Story;
      setStoryState(data);
      setFromDraft(false);
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // egal
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err));
    }
  }

  const errors = useMemo(() => (story ? validateStory(story) : []), [story]);

  if (loadError) {
    return <div className="load-error">story.json konnte nicht geladen werden: {loadError}</div>;
  }
  if (!story) return null;

  const selectedScene = story.scenes.find((s) => s.id === selectedId) ?? story.scenes[0] ?? null;

  // --- Szenen-Operationen ---

  function updateScene(updated: Scene) {
    if (!story) return;
    setStory({
      ...story,
      scenes: story.scenes.map((s) => (s.id === updated.id ? updated : s)),
    });
  }

  function renameSceneId(oldId: string, newId: string) {
    if (!story) return;
    const renameTarget = (t: string) => (t === oldId ? newId : t);
    const scenes = story.scenes.map((scene) => {
      const renamed: Scene = scene.id === oldId ? { ...scene, id: newId } : { ...scene };
      renamed.choices = renamed.choices.map((choice) => ({
        ...choice,
        next:
          typeof choice.next === "string"
            ? renameTarget(choice.next)
            : choice.next.map((rule): NextRule => ({ ...rule, goto: renameTarget(rule.goto) })),
      }));
      return renamed;
    });
    const meta = { ...story.meta, startScene: renameTarget(story.meta.startScene) };
    setStory({ ...story, meta, scenes });
    setSelectedId(newId);
  }

  function addScene() {
    if (!story) return;
    let n = story.scenes.length + 1;
    let id = `scene_${String(n).padStart(2, "0")}`;
    while (story.scenes.some((s) => s.id === id)) {
      n += 1;
      id = `scene_${String(n).padStart(2, "0")}`;
    }
    const scene: Scene = { id, title: "", text: [{ say: "" }], choices: [] };
    setStory({ ...story, scenes: [...story.scenes, scene] });
    setSelectedId(id);
  }

  function duplicateScene(id: string) {
    if (!story) return;
    const source = story.scenes.find((s) => s.id === id);
    if (!source) return;
    let copyId = `${id}_kopie`;
    while (story.scenes.some((s) => s.id === copyId)) copyId += "_2";
    const copy = JSON.parse(JSON.stringify(source)) as Scene;
    copy.id = copyId;
    const index = story.scenes.findIndex((s) => s.id === id);
    const scenes = [...story.scenes];
    scenes.splice(index + 1, 0, copy);
    setStory({ ...story, scenes });
    setSelectedId(copyId);
  }

  function deleteScene(id: string) {
    if (!story) return;
    if (!window.confirm(`Szene "${id}" löschen?`)) return;
    setStory({ ...story, scenes: story.scenes.filter((s) => s.id !== id) });
    if (selectedId === id) setSelectedId(null);
  }

  function moveScene(id: string, dir: -1 | 1) {
    if (!story) return;
    const i = story.scenes.findIndex((s) => s.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= story.scenes.length) return;
    const scenes = [...story.scenes];
    [scenes[i], scenes[j]] = [scenes[j], scenes[i]];
    setStory({ ...story, scenes });
  }

  // --- Vorschau und Export ---

  function openPreview() {
    if (!story) return;
    try {
      localStorage.setItem(PREVIEW_KEY, JSON.stringify(story));
    } catch {
      window.alert("Vorschau nicht möglich: localStorage ist nicht verfügbar.");
      return;
    }
    window.open(`${window.location.pathname}?preview&v=${previewVersion}`, "_blank");
  }

  function exportStory() {
    if (!story) return;
    setShowErrors(true);
    const blob = new Blob([JSON.stringify(story, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "story.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="editor">
      <header className="ed-toolbar">
        <strong className="ed-title">Editor</strong>
        <nav className="ed-tabs">
          {(
            [
              ["scenes", "Szenen"],
              ["settings", "Einstellungen"],
              ["variables", "Variablen"],
              ["import", "Import / Export"],
              ["pixel", "Bilder umrechnen"],
            ] as [Tab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              className={"ed-tab" + (tab === key ? " ed-tab-active" : "")}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>
        <span className="ed-spacer" />
        <label className="ed-label-inline">
          Vorschau als
          <select
            className="ed-select"
            value={previewVersion}
            onChange={(e) => setPreviewVersion(e.target.value as Version)}
          >
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
          </select>
        </label>
        <button className="ed-button" onClick={openPreview}>
          Vorschau
        </button>
        <button className="ed-button" onClick={exportStory}>
          Export
        </button>
      </header>

      <div className="ed-statusbar">
        {fromDraft && (
          <span className="ed-hint">
            Entwurf aus dem Browser-Speicher geladen.{" "}
            <button
              className="ed-mini"
              onClick={() => {
                if (window.confirm("Entwurf verwerfen und story.json neu laden?")) {
                  void loadFromFile();
                }
              }}
            >
              story.json neu laden
            </button>
          </span>
        )}
        <span className="ed-spacer" />
        <button
          className={"ed-mini" + (errors.length > 0 ? " ed-mini-warn" : "")}
          onClick={() => setShowErrors(!showErrors)}
        >
          {errors.length === 0 ? "Prüfung: keine Probleme" : `Prüfung: ${errors.length} Problem(e)`}
        </button>
      </div>

      {showErrors && errors.length > 0 && (
        <ul className="ed-errorlist">
          {errors.map((err, i) => (
            <li key={i}>{err}</li>
          ))}
        </ul>
      )}

      {tab === "scenes" && (
        <div className="ed-main">
          <aside className="scene-list">
            {story.scenes.map((scene, i) => (
              <div
                key={scene.id}
                className={
                  "scene-list-item" + (selectedScene?.id === scene.id ? " scene-list-active" : "")
                }
                onClick={() => setSelectedId(scene.id)}
              >
                <div className="scene-list-text">
                  <span className="scene-list-id">
                    {scene.id}
                    {story.meta.startScene === scene.id && " ▶"}
                  </span>
                  <span className="scene-list-title">
                    {scene.title || " "}
                    {scene.checkpoint ? " · Checkpoint" : ""}
                    {scene.promptAfter ? " · Prompt" : ""}
                    {scene.survey ? ` · Survey ${scene.survey}` : ""}
                  </span>
                </div>
                <div className="scene-list-buttons" onClick={(e) => e.stopPropagation()}>
                  <button className="ed-mini" disabled={i === 0} onClick={() => moveScene(scene.id, -1)}>↑</button>
                  <button className="ed-mini" disabled={i === story.scenes.length - 1} onClick={() => moveScene(scene.id, 1)}>↓</button>
                  <button className="ed-mini" title="Duplizieren" onClick={() => duplicateScene(scene.id)}>⧉</button>
                  <button className="ed-mini" title="Löschen" onClick={() => deleteScene(scene.id)}>✕</button>
                </div>
              </div>
            ))}
            <button className="ed-button ed-add-scene" onClick={addScene}>
              + Neue Szene
            </button>
          </aside>
          <section className="ed-panel">
            {selectedScene ? (
              <SceneForm
                story={story}
                scene={selectedScene}
                images={images}
                onChange={updateScene}
                onRenameId={renameSceneId}
              />
            ) : (
              <p className="ed-hint">Keine Szene vorhanden. Links eine neue Szene anlegen.</p>
            )}
          </section>
        </div>
      )}

      {tab === "settings" && (
        <section className="ed-panel">
          <SettingsForm story={story} images={images} onChange={(meta: Meta) => setStory({ ...story, meta })} />
        </section>
      )}

      {tab === "variables" && (
        <section className="ed-panel">
          <VariablesForm
            story={story}
            onChange={(variables: Vars) => {
              // Gelöschte Variablen auch aus doNotLog entfernen.
              const meta = story.meta.doNotLog
                ? { ...story.meta, doNotLog: story.meta.doNotLog.filter((n) => n in variables) }
                : story.meta;
              setStory({ ...story, meta, variables });
            }}
            onChangeDoNotLog={(names) =>
              setStory({ ...story, meta: { ...story.meta, doNotLog: names } })
            }
          />
        </section>
      )}

      {tab === "import" && (
        <section className="ed-panel">
          <ImportExport story={story} onImport={setStory} onExport={exportStory} />
        </section>
      )}

      {tab === "pixel" && (
        <section className="ed-panel">
          <PixelConverter />
        </section>
      )}
    </div>
  );
}
