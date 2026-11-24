import { useRef, useState } from "react";
import type { Scene, Story } from "../types";

interface ImportPreview {
  imported: Story;
  newScenes: string[];
  replaced: string[];
  untouched: string[];
}

/** Import (Datei oder eingefügtes JSON) mit Vorschau, und Export der ganzen Datei. */
export function ImportExport({
  story,
  onImport,
  onExport,
}: {
  story: Story;
  onImport: (next: Story) => void;
  onExport: () => void;
}) {
  const [pasted, setPasted] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [replaceAll, setReplaceAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function buildPreview(text: string) {
    setDone(null);
    try {
      const imported = JSON.parse(text) as Story;
      if (!Array.isArray(imported.scenes)) {
        throw new Error("Die Datei enthält keine Szenenliste (scenes).");
      }
      const currentIds = new Set(story.scenes.map((s) => s.id));
      const importedIds = new Set(imported.scenes.map((s) => s.id));
      setPreview({
        imported,
        newScenes: imported.scenes.filter((s) => !currentIds.has(s.id)).map((s) => s.id),
        replaced: imported.scenes.filter((s) => currentIds.has(s.id)).map((s) => s.id),
        untouched: story.scenes.filter((s) => !importedIds.has(s.id)).map((s) => s.id),
      });
      setError(null);
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function applyImport() {
    if (!preview) return;
    const { imported } = preview;
    if (replaceAll) {
      if (!imported.meta || !imported.variables) {
        setError('Für "Alles ersetzen" braucht die Datei meta, variables und scenes.');
        return;
      }
      onImport(imported);
    } else {
      // Szene für Szene anhand der id ersetzen; fehlende Szenen bleiben erhalten.
      // Ein Bild, das in der importierten Szene fehlt, aber gesetzt war, wird übernommen.
      const importedById = new Map(imported.scenes.map((s) => [s.id, s]));
      const mergedScenes: Scene[] = story.scenes.map((scene) => {
        const imp = importedById.get(scene.id);
        if (!imp) return scene;
        return { ...imp, ...(imp.image === undefined && scene.image !== undefined ? { image: scene.image } : {}) };
      });
      const currentIds = new Set(story.scenes.map((s) => s.id));
      for (const imp of imported.scenes) {
        if (!currentIds.has(imp.id)) mergedScenes.push(imp);
      }
      onImport({
        // Einstellungen bleiben, aber ein mitgelieferter Fragebogen wird übernommen.
        meta: imported.meta?.questionnaire
          ? { ...story.meta, questionnaire: imported.meta.questionnaire }
          : story.meta,
        // Neue Variablen kommen dazu; bestehende Startwerte bleiben.
        variables: { ...(imported.variables ?? {}), ...story.variables },
        scenes: mergedScenes,
      });
    }
    setPreview(null);
    setPasted("");
    setReplaceAll(false);
    if (fileInput.current) fileInput.current.value = "";
    setDone("Import übernommen.");
  }

  return (
    <div className="import-export">
      <h3 className="ed-heading">Export</h3>
      <p className="ed-hint">
        Lädt die ganze story.json herunter. Die Datei gehört in den Ordner <code>public/</code>{" "}
        des Projekts (ersetzt die bestehende story.json).
      </p>
      <button className="ed-button" onClick={onExport}>
        story.json herunterladen
      </button>

      <h3 className="ed-heading">Import</h3>
      <div className="ed-row">
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            file.text().then(buildPreview, (err) => setError(String(err)));
          }}
        />
      </div>
      <label className="ed-label ed-grow">
        … oder JSON hier einfügen
        <textarea
          className="ed-textarea ed-json"
          rows={8}
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          spellCheck={false}
        />
      </label>
      <div className="ed-row">
        <button
          className="ed-button"
          disabled={pasted.trim() === ""}
          onClick={() => buildPreview(pasted)}
        >
          Eingefügtes JSON prüfen
        </button>
      </div>

      {error && <div className="ed-error">{error}</div>}
      {done && <div className="ed-done">{done}</div>}

      {preview && (
        <div className="import-preview">
          <h4 className="ed-heading">Vorschau des Imports</h4>
          <DiffList label="Neue Szenen" ids={preview.newScenes} />
          <DiffList label="Werden ersetzt" ids={preview.replaced} />
          <DiffList label="Bleiben unberührt" ids={preview.untouched} />
          <p className="ed-diff">
            <strong>Fragebogen:</strong>{" "}
            {preview.imported.meta?.questionnaire
              ? `wird übernommen (${preview.imported.meta.questionnaire.pages?.length ?? 0} Seiten)`
              : "keiner in der Datei, der bisherige bleibt"}
          </p>
          <label className="ed-check">
            <input
              type="checkbox"
              checked={replaceAll}
              onChange={(e) => setReplaceAll(e.target.checked)}
            />
            Alles ersetzen (auch Einstellungen und Variablen)
          </label>
          <div className="ed-row">
            <button className="ed-button" onClick={applyImport}>
              Import übernehmen
            </button>
            <button className="ed-mini" onClick={() => setPreview(null)}>
              Abbrechen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function DiffList({ label, ids }: { label: string; ids: string[] }) {
  return (
    <p className="ed-diff">
      <strong>{label}:</strong> {ids.length > 0 ? ids.join(", ") : "keine"}
    </p>
  );
}
