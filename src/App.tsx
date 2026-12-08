import { useEffect, useState, type ReactNode } from "react";
import type { Story } from "./types";
import { Player } from "./components/Player";
import { Editor } from "./editor/Editor";

const PREVIEW_KEY = "preview_story";

export default function App() {
  const params = new URLSearchParams(window.location.search);
  if (params.has("editor")) {
    return <Editor />;
  }
  return <PlayerLoader preview={params.has("preview")} />;
}

function PlayerLoader({ preview }: { preview: boolean }) {
  const [story, setStory] = useState<Story | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (preview) {
      // Editor-Vorschau: Stand kommt aus localStorage, nicht aus story.json.
      try {
        const raw = localStorage.getItem(PREVIEW_KEY);
        if (raw) {
          setStory(JSON.parse(raw) as Story);
        } else {
          setError("Keine Vorschau-Daten gefunden. Bitte die Vorschau aus dem Editor öffnen.");
        }
      } catch (err) {
        setError(String(err));
      }
      return;
    }
    fetch("story.json")
      .then((res) => {
        if (!res.ok) throw new Error(`story.json: HTTP ${res.status}`);
        return res.json();
      })
      .then((data: Story) => setStory(data))
      .catch((err: Error) => setError(err.message));
  }, [preview]);

  return (
    <CrtScreen>
      {error ? (
        <div className="load-error">Story konnte nicht geladen werden: {error}</div>
      ) : story ? (
        <Player story={story} preview={preview} />
      ) : null}
    </CrtScreen>
  );
}

/** Alter Röhrenfernseher: Gehäuse, gewölbter Bildschirm, Scanlines (nur Darstellung, nur CSS). */
function CrtScreen({ children }: { children: ReactNode }) {
  return (
    <div className="crt">
      <div className="crt-screen crt-type">{children}</div>
      <div className="crt-glass" aria-hidden="true" />
    </div>
  );
}
