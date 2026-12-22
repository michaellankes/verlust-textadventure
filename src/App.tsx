import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react";
import type { Story } from "./types";
import { Player } from "./components/Player";
import { STUDY_MODE } from "./studyMode";

const PREVIEW_KEY = "preview_story";

// In der Studienfassung gibt es keinen Editor (er wird dann auch nicht mitgebaut).
const Editor = STUDY_MODE
  ? null
  : lazy(() => import("./editor/Editor").then((m) => ({ default: m.Editor })));

export default function App() {
  // Studienfassung: ?editor und ?preview werden ignoriert, es läuft immer das normale Spiel.
  const params = STUDY_MODE ? new URLSearchParams() : new URLSearchParams(window.location.search);
  if (Editor && params.has("editor")) {
    return (
      <Suspense fallback={null}>
        <Editor />
      </Suspense>
    );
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

/**
 * Alter Röhrenfernseher: Gehäuse und gewölbter Bildschirm (nur Darstellung, nur CSS).
 * Passt der Inhalt nicht auf den Bildschirm, zeigt ein Pfeil am unteren Rand, dass es weitergeht;
 * ein Klick darauf blättert weiter. Er verschwindet, sobald man unten angekommen ist.
 */
function CrtScreen({ children }: { children: ReactNode }) {
  const screenRef = useRef<HTMLDivElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);

  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const update = () => setMoreBelow(screen.scrollHeight - screen.clientHeight - screen.scrollTop > 16);
    // Der Inhalt wechselt mit jeder Seite: Grösse des Bildschirms und jeder Seite beobachten.
    const sizes = new ResizeObserver(update);
    const observe = () => {
      sizes.disconnect();
      sizes.observe(screen);
      for (const child of screen.children) sizes.observe(child);
      update();
    };
    const pages = new MutationObserver(observe);
    pages.observe(screen, { childList: true });
    screen.addEventListener("scroll", update, { passive: true });
    observe();
    return () => {
      sizes.disconnect();
      pages.disconnect();
      screen.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <div className="crt">
      <div className="crt-screen crt-type" ref={screenRef}>
        {children}
      </div>
      <div className="crt-glass" aria-hidden="true" />
      {moreBelow && (
        <button
          className="crt-more"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => {
            const screen = screenRef.current;
            screen?.scrollBy(0, screen.clientHeight * 0.8);
          }}
        >
          ▼
        </button>
      )}
    </div>
  );
}
