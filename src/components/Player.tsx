import { useEffect, useMemo, useRef, useState } from "react";
import type { Choice, Scene, Story, Vars, Version } from "../types";
import { applyEffects, checkCondition, interpolate, resolveNext } from "../engine";
import { initLogging, logAnswers, logEvent } from "../logging";
import { SceneImage } from "./SceneImage";
import { TextBlocks } from "./TextBlocks";
import { SurveyPage } from "./SurveyPage";

type Phase = "consent" | "scene" | "survey" | "prompt" | "end";

interface CheckpointState {
  sceneId: string;
  /** Variablenstand beim Betreten der Checkpoint-Szene. */
  vars: Vars;
  /** Bild, das beim Betreten stand (damit die Rückkehr auch optisch zurückspringt). */
  image: string | null;
}

export function Player({ story }: { story: Story }) {
  const [version] = useState<Version>(() => getVersion(story));
  const [phase, setPhase] = useState<Phase>("consent");
  const [sceneId, setSceneId] = useState(story.meta.startScene);
  const [vars, setVars] = useState<Vars>(() => ({ ...story.variables, returns: 0 }));
  // Das zuletzt gezeigte Bild bleibt stehen, wenn eine Szene keines hat.
  const [image, setImage] = useState<string | null>(null);
  const [checkpoint, setCheckpoint] = useState<CheckpointState | null>(null);
  const [showCheckpointToast, setShowCheckpointToast] = useState(false);
  // Ziel, das nach der Prompt-Seite (Version C) angesteuert wird.
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  // remember-Variablen überleben die Rückkehr zum Checkpoint:
  // nur so bleibt die erste Wahl die erste Wahl (siehe Formatregeln).
  const remembered = useRef<Vars>({});
  // Survey, der gerade angezeigt wird (vor dem Inhalt der Szene).
  const [activeSurvey, setActiveSurvey] = useState<string | null>(null);
  // Jeder Survey wird pro Person nur einmal beantwortet, auch nach Checkpoint-Rückkehr.
  const completedSurveys = useRef<Set<string>>(new Set());

  // Logging einmal initialisieren (Teilnehmer-ID und Version).
  useEffect(() => {
    initLogging(getParticipantId(), version);
  }, [version]);

  const scenesById = useMemo(() => {
    const map = new Map<string, Scene>();
    for (const scene of story.scenes) map.set(scene.id, scene);
    return map;
  }, [story]);

  const scene = scenesById.get(sceneId);

  // Wirksames Bild: das Szenenbild, überschrieben vom letzten sichtbaren Textbaustein mit Bild.
  const effectiveImage = useMemo(() => {
    if (!scene) return image;
    let result = scene.image ?? image;
    for (const block of scene.text) {
      if (block.image && checkCondition(block.if, vars)) result = block.image;
    }
    return result;
  }, [scene, vars, image]);

  // Checkpoint-Meldung nach etwa 4 Sekunden ausblenden.
  useEffect(() => {
    if (!showCheckpointToast) return;
    const timer = setTimeout(() => setShowCheckpointToast(false), 4000);
    return () => clearTimeout(timer);
  }, [showCheckpointToast]);

  function setVariable(name: string, value: string, source?: "choose") {
    const next = { ...vars, [name]: value };
    setVars(next);
    if (source === "choose") {
      logEvent("choose", sceneId, { variable: name, option: value, vars: next });
    }
  }

  /** Eingabefeld verlassen: der eingetippte Wert gilt als abgegeben. */
  function commitInput(name: string) {
    logEvent("input", sceneId, { variable: name, value: vars[name] ?? "", vars });
  }

  function endGame(finalVars: Vars) {
    setPhase("end");
    logEvent("end", sceneId, { vars: finalVars });
  }

  /** Wechselt zur Zielszene oder beendet das Spiel; setzt beim ersten Betreten den Checkpoint. */
  function goTo(target: string, varsAtEntry: Vars, imageAtEntry: string | null) {
    if (target === "END") {
      endGame(varsAtEntry);
      return;
    }
    const next = scenesById.get(target);
    if (!next) {
      console.error(`Unbekannte Szene: ${target}`);
      endGame(varsAtEntry);
      return;
    }
    setSceneId(target);
    setPhase("scene");
    logEvent("scene", target, { vars: varsAtEntry });
    if (next.checkpoint && !checkpoint && version !== "A") {
      setCheckpoint({ sceneId: target, vars: varsAtEntry, image: imageAtEntry });
      setShowCheckpointToast(true);
      logEvent("checkpoint_set", target, { vars: varsAtEntry });
    }
    if (
      next.survey &&
      story.meta.surveys[next.survey] &&
      !completedSurveys.current.has(next.survey)
    ) {
      setActiveSurvey(next.survey);
      setPhase("survey");
      logEvent("survey_shown", target, { survey: next.survey, vars: varsAtEntry });
    }
  }

  function handleChoice(choice: Choice) {
    if (!scene) return;
    let nextVars = vars;
    if (choice.remember && !nextVars[choice.remember]) {
      nextVars = { ...nextVars, [choice.remember]: choice.label };
      remembered.current[choice.remember] = choice.label;
    }
    nextVars = applyEffects(choice.effects, nextVars);
    const target = resolveNext(choice.next, nextVars);
    setVars(nextVars);
    setImage(effectiveImage);
    logEvent("choice", scene.id, { label: choice.label, vars: nextVars });
    if (version === "C" && scene.promptAfter) {
      setPendingTarget(target);
      setPhase("prompt");
      logEvent("prompt_shown", scene.id, { vars: nextVars });
      return;
    }
    goTo(target, nextVars, effectiveImage);
  }

  /** Ein Klick, keine Bestätigung: zurück zur Checkpoint-Szene mit dem Variablenstand von damals. */
  function returnToCheckpoint() {
    if (!checkpoint) return;
    const nextVars: Vars = {
      ...checkpoint.vars,
      ...remembered.current,
      returns: Number(vars.returns) + 1,
    };
    setVars(nextVars);
    setImage(checkpoint.image);
    setSceneId(checkpoint.sceneId);
    setPendingTarget(null);
    setPhase("scene");
    logEvent("checkpoint_return", checkpoint.sceneId, {
      returns: nextVars.returns,
      vars: nextVars,
    });
  }

  if (phase === "consent") {
    return (
      <ConsentPage
        story={story}
        version={version}
        onStart={() => {
          logEvent("start", story.meta.startScene, { vars });
          goTo(story.meta.startScene, vars, image);
        }}
      />
    );
  }

  if (phase === "survey" && activeSurvey) {
    const survey = story.meta.surveys[activeSurvey];
    const surveyName = activeSurvey;
    return (
      <SurveyPage
        survey={survey}
        continueLabel={story.meta.ui.continue}
        onSubmit={(values) => {
          completedSurveys.current.add(surveyName);
          logAnswers(surveyName, values);
          setActiveSurvey(null);
          setPhase("scene");
        }}
      />
    );
  }

  if (phase === "prompt") {
    const { meta } = story;
    return (
      <div className="page">
        <p className="page-text">{meta.prompt}</p>
        <div className="choices">
          <button
            className="choice-button"
            onClick={() => {
              logEvent("prompt_answer", sceneId, { answer: "back", vars });
              if (checkpoint) {
                returnToCheckpoint();
              } else if (pendingTarget) {
                // Ohne gesetzten Checkpoint gibt es nichts, wohin man zurück könnte.
                goTo(pendingTarget, vars, image);
              }
            }}
          >
            {meta.promptBack}
          </button>
          <button
            className="choice-button"
            onClick={() => {
              logEvent("prompt_answer", sceneId, { answer: "continue", vars });
              if (pendingTarget) goTo(pendingTarget, vars, image);
            }}
          >
            {meta.promptContinue}
          </button>
        </div>
      </div>
    );
  }

  if (phase === "end" || !scene) {
    return <EndPage story={story} version={version} />;
  }

  const { meta } = story;
  return (
    <div className="player">
      <div className="image-wrap">
        <SceneImage src={effectiveImage} />
        {version !== "A" && (
          <button
            className={"checkpoint-button" + (checkpoint ? " checkpoint-active" : "")}
            disabled={!checkpoint}
            onClick={returnToCheckpoint}
          >
            {checkpoint
              ? interpolate(meta.ui.returnTo, { checkpointLabel: meta.checkpointLabel })
              : meta.ui.noCheckpoint}
          </button>
        )}
        {showCheckpointToast && (
          <div className="checkpoint-toast">{meta.checkpointMessage}</div>
        )}
      </div>
      <div className="scene-body">
        <TextBlocks
          blocks={scene.text}
          vars={vars}
          onSetVariable={setVariable}
          onCommitInput={commitInput}
        />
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
      <a
        className="choice-button questionnaire-link"
        href={url}
        target="_blank"
        rel="noreferrer"
        onClick={() => logEvent("questionnaire_opened", null, { url })}
      >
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

/**
 * Version der Person: einmal per Zufall nach meta.versionWeights gezogen und in
 * localStorage gehalten (jede Person spielt genau eine Version). Der URL-Parameter
 * ?v=A|B|C übersteuert das zum Testen und für die Editor-Vorschau, ohne zu speichern.
 */
function getVersion(story: Story): Version {
  const param = new URLSearchParams(window.location.search).get("v");
  if (param === "A" || param === "B" || param === "C") return param;
  try {
    const stored = localStorage.getItem("version");
    if (stored === "A" || stored === "B" || stored === "C") return stored;
    const drawn = drawVersion(story.meta.versionWeights);
    localStorage.setItem("version", drawn);
    return drawn;
  } catch {
    return drawVersion(story.meta.versionWeights);
  }
}

function drawVersion(weights: Record<string, number>): Version {
  const versions: Version[] = ["A", "B", "C"];
  const entries = versions.map((v) => [v, Math.max(0, weights?.[v] ?? 0)] as const);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  if (total <= 0) return "A";
  let roll = Math.random() * total;
  for (const [v, w] of entries) {
    roll -= w;
    if (roll < 0) return v;
  }
  return "A";
}
