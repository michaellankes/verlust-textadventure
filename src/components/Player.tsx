import { useMemo, useState } from "react";
import type { Choice, Scene, Story, Vars, Version } from "../types";
import { applyEffects, checkCondition, interpolate, resolveNext } from "../engine";
import { SceneImage } from "./SceneImage";
import { TextBlocks } from "./TextBlocks";

// Schritt 1: nur Version A. Die Zufallsziehung nach meta.versionWeights folgt in Schritt 2.
const VERSION: Version = "A";

type Phase = "consent" | "scene" | "end";

export function Player({ story }: { story: Story }) {
  const [phase, setPhase] = useState<Phase>("consent");
  const [sceneId, setSceneId] = useState(story.meta.startScene);
  const [vars, setVars] = useState<Vars>(() => ({ ...story.variables, returns: 0 }));
  // Das zuletzt gezeigte Bild bleibt stehen, wenn eine Szene keines hat.
  const [image, setImage] = useState<string | null>(null);

  const scenesById = useMemo(() => {
    const map = new Map<string, Scene>();
    for (const scene of story.scenes) map.set(scene.id, scene);
    return map;
  }, [story]);

  const scene = scenesById.get(sceneId);

  // Wirksames Bild: das Szenenbild, überschrieben vom letzten sichtbaren Textbaustein mit Bild.
  const effectiveImage = useMemo(() => {
    if (phase !== "scene" || !scene) return image;
    let result = scene.image ?? image;
    for (const block of scene.text) {
      if (block.image && checkCondition(block.if, vars)) result = block.image;
    }
    return result;
  }, [phase, scene, vars, image]);

  function setVariable(name: string, value: string) {
    setVars((prev) => ({ ...prev, [name]: value }));
  }

  function handleChoice(choice: Choice) {
    if (!scene) return;
    let nextVars = vars;
    if (choice.remember && !nextVars[choice.remember]) {
      nextVars = { ...nextVars, [choice.remember]: choice.label };
    }
    nextVars = applyEffects(choice.effects, nextVars);
    const target = resolveNext(choice.next, nextVars);
    setVars(nextVars);
    setImage(effectiveImage);
    if (target === "END") {
      setPhase("end");
    } else if (scenesById.has(target)) {
      setSceneId(target);
    } else {
      // Verweis auf unbekannte Szene: sichtbar beenden statt hängenbleiben.
      console.error(`Unbekannte Szene: ${target}`);
      setPhase("end");
    }
  }

  if (phase === "consent") {
    return (
      <ConsentPage
        story={story}
        version={VERSION}
        onStart={() => setPhase("scene")}
      />
    );
  }

  if (phase === "end" || !scene) {
    return <EndPage story={story} version={VERSION} />;
  }

  return (
    <div className="player">
      <SceneImage src={effectiveImage} />
      <div className="scene-body">
        <TextBlocks blocks={scene.text} vars={vars} onSetVariable={setVariable} />
        <div className="choices">
          {scene.choices.map((choice, i) => (
            <button key={i} className="choice-button" onClick={() => handleChoice(choice)}>
              {interpolate(choice.label, vars)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ConsentPage({
  story,
  version,
  onStart,
}: {
  story: Story;
  version: Version;
  onStart: () => void;
}) {
  const [agreed, setAgreed] = useState(false);
  const { meta } = story;
  return (
    <div className="page">
      <p className="page-text">{meta.consentText}</p>
      {version !== "A" && <p className="page-text">{meta.checkpointIntro}</p>}
      <label className="consent-check">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        <span>OK</span>
      </label>
      <button className="choice-button" disabled={!agreed} onClick={onStart}>
        {meta.ui.start}
      </button>
    </div>
  );
}

function EndPage({ story, version }: { story: Story; version: Version }) {
  const { meta } = story;
  const url = `${meta.questionnaireUrl}?pid=${getParticipantId()}&v=${version}`;
  return (
    <div className="page">
      <p className="page-text">{meta.debriefText}</p>
      <a className="choice-button questionnaire-link" href={url} target="_blank" rel="noreferrer">
        {meta.questionnaireUrl}
      </a>
    </div>
  );
}

/** Zufällige Teilnehmer-ID, einmal erzeugt und in localStorage gehalten. */
export function getParticipantId(): string {
  const key = "participant_id";
  try {
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(key, id);
    return id;
  } catch {
    return "no-storage";
  }
}
