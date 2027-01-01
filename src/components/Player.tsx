import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Choice, Scene, Story, Vars, Version } from "../types";
import { applyEffects, checkCondition, interpolate, resolveNext, sceneImage } from "../engine";
import { initLogging, logAnswers, logCompletionCode, logEvent, logPostAnswers } from "../logging";
import { CODE_PLACEHOLDER, VERSION_NOTE_PLACEHOLDER, makeCompletionCode } from "../completionCode";
import {
  UI_DEFAULTS,
  loadQuestionnaireState,
  orderedItems,
  saveQuestionnaireState,
  showIfVars,
  shuffleOrders,
  visiblePages,
  type Answer,
  type QuestionnaireState,
} from "../questionnaire";
import { SceneImage } from "./SceneImage";
import { firstImage, preloadImages, usePixelFrame } from "./pixelFrame";
import { TextBlocks } from "./TextBlocks";
import { SurveyPage } from "./SurveyPage";
import { PageTitle } from "./PageTitle";
import { PromptPage, getPromptOrder } from "./PromptPage";
import { STUDY_MODE } from "../studyMode";
import { QuestionnaireIntro, QuestionnairePageView } from "./QuestionnaireView";

/**
 * Unsichtbare Mindestzeit (Millisekunden) nach dem Erscheinen einer Szene: So lange wird keine
 * Auswahl angenommen (Knöpfe, Tasten, Auswahlwörter im Text). Die Knöpfe sehen dabei aus wie immer.
 */
const CHOICE_LOCK_MS = 400;
/** Szenen mit längerer Mindestzeit; hier ist auch der Checkpoint-Knopf so lange ohne Wirkung. */
const SCENE_LOCK_MS: Record<string, number> = { s11_without_5: 2000, s11_without_6: 2000 };

type Phase = "consent" | "title" | "intro" | "scene" | "survey" | "prompt" | "questionnaire" | "end";

/**
 * Wurde die Seite mitten im (oder nach dem) Fragebogen neu geladen? Dann geht es dort
 * weiter, aber nur für dieselbe Teilnehmer-ID und Version. Die Vorschau merkt sich nichts.
 */
function resumeQuestionnaire(story: Story, version: Version, preview: boolean): QuestionnaireState | null {
  if (preview || !story.meta.questionnaire) return null;
  const saved = loadQuestionnaireState();
  if (!saved || saved.pid !== getParticipantId() || saved.version !== version) return null;
  // Stand aus einer älteren Fassung ohne endVars: wie ohne Rückkehr.
  return { ...saved, endVars: saved.endVars ?? { ...story.variables, returns: 0 } };
}

interface CheckpointState {
  sceneId: string;
  /** Variablenstand beim Betreten der Checkpoint-Szene. */
  vars: Vars;
  /** Bild, das beim Betreten stand (die Rückkehr springt auch optisch zurück). */
  image: string | null;
}

export function Player({
  story,
  preview = false,
}: {
  story: Story;
  /** Editor-Vorschau: ohne Logging, mit Fenster für die Variablenwerte. */
  preview?: boolean;
}) {
  const [version] = useState<Version>(() => getVersion(story));
  const [qState, setQState] = useState<QuestionnaireState | null>(() =>
    resumeQuestionnaire(story, version, preview),
  );
  const [phase, setPhase] = useState<Phase>(() =>
    qState ? (qState.done ? "end" : "questionnaire") : "consent",
  );
  const [sceneId, setSceneId] = useState(story.meta.startScene);
  const [vars, setVars] = useState<Vars>(() => ({ ...story.variables, returns: 0 }));
  // Das zuletzt gezeigte Bild bleibt stehen, wenn eine Szene keines hat.
  const [image, setImage] = useState<string | null>(null);
  const [checkpoint, setCheckpoint] = useState<CheckpointState | null>(null);
  // Meldung meta.checkpointMessage: steht in der Checkpoint-Szene fest unter dem Bild, bis man weiterklickt.
  const [showCheckpointNote, setShowCheckpointNote] = useState(false);
  // Ziel, das nach der Prompt-Seite (Version C) angesteuert wird.
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  // Reihenfolge der zwei Antworten auf der Prompt-Seite: einmal pro Person gezogen.
  const [promptOrder] = useState(() => getPromptOrder(preview));
  // remember-Variablen überleben die Rückkehr zum Checkpoint:
  // nur so bleibt die erste Wahl die erste Wahl (siehe Formatregeln).
  const remembered = useRef<Vars>({});
  // Survey, der gerade angezeigt wird (nach dem Text der Szene, vor dem Weitergehen).
  const [activeSurvey, setActiveSurvey] = useState<string | null>(null);
  // Ziel und Variablenstand der Entscheidung, nach der der Survey kam.
  const afterSurvey = useRef<{ target: string; vars: Vars } | null>(null);
  // Jeder Survey wird pro Person nur einmal beantwortet, auch nach Checkpoint-Rückkehr.
  const completedSurveys = useRef<Set<string>>(new Set());

  // Logging einmal initialisieren (Teilnehmer-ID und Version); Vorschau loggt nicht.
  useEffect(() => {
    initLogging(getParticipantId(), version, !preview, story.meta.doNotLog ?? []);
  }, [version, preview, story]);

  const scenesById = useMemo(() => {
    const map = new Map<string, Scene>();
    for (const scene of story.scenes) map.set(scene.id, scene);
    return map;
  }, [story]);

  const scene = scenesById.get(sceneId);

  // Originalgrösse der Bilder: bestimmt die ganzzahlige Vergrösserung der Bildfläche.
  // Bis das erste Bild geladen ist, gilt 160 x 90 (nur für die Grösse der leeren Fläche).
  const [nativeSize, setNativeSize] = useState({ w: 160, h: 90 });
  const updateNativeSize = (w: number, h: number) =>
    setNativeSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
  const frame = usePixelFrame(nativeSize.w, nativeSize.h, story);
  const playerStyle = {
    width: frame.narrow ? "100%" : frame.columnWidth + 32,
    minHeight: frame.blockHeight,
    fontSize: frame.fontSize,
  };
  // Game-Boy-Display (styles.css): Pixelgitter und Pixelschatten richten sich nach der Grösse eines
  // Bildpixels (--lcd-pixel, CSS-Pixel); die Fugen des Gitters sind einen Geräte-Pixel breit (--lcd-gap).
  // Unter 3 Geräte-Pixeln je Bildpixel bleibt das Gitter aus (--lcd-grid), sonst frässe es das Bild auf.
  const lcdPixel = frame.width / nativeSize.w;
  useEffect(() => {
    const root = document.documentElement;
    const dpr = window.devicePixelRatio || 1;
    root.style.setProperty("--lcd-pixel", `${lcdPixel}px`);
    root.style.setProperty("--lcd-gap", `${1 / dpr}px`);
    root.style.setProperty("--lcd-grid", lcdPixel * dpr >= 3 ? "1" : "0");
    return () => {
      root.style.removeProperty("--lcd-pixel");
      root.style.removeProperty("--lcd-gap");
      root.style.removeProperty("--lcd-grid");
    };
  }, [lcdPixel, frame]);
  useEffect(() => {
    const file = firstImage(story);
    if (!file) return;
    const img = new Image();
    img.onload = () => updateNativeSize(img.naturalWidth, img.naturalHeight);
    img.src = file;
  }, [story]);

  // Bilder der möglichen nächsten Szenen vorladen.
  useEffect(() => {
    if (!scene) return;
    const targets = scene.choices.flatMap((c) =>
      typeof c.next === "string" ? [c.next] : c.next.map((rule) => rule.goto),
    );
    const files: (string | null | undefined)[] = [];
    for (const id of [scene.id, ...targets]) {
      const s = scenesById.get(id);
      if (!s) continue;
      files.push(s.image, s.imageReturn);
      for (const block of s.text) files.push(block.image);
    }
    preloadImages(files);
  }, [scene, scenesById]);

  // Wirksames Bild: das Szenenbild (nach einer Rückkehr ggf. imageReturn),
  // überschrieben vom letzten sichtbaren Textbaustein mit Bild.
  const effectiveImage = useMemo(() => {
    if (!scene) return image;
    let result = sceneImage(scene, vars) ?? image;
    for (const block of scene.text) {
      if (block.image && checkCondition(block.if, vars)) result = block.image;
    }
    return result;
  }, [scene, vars, image]);

  // Zeitpunkt, zu dem die gezeigte Szene oder Fragebogenseite erschienen ist (auch nach einer Rückkehr neu gesetzt).
  const sceneShownAt = useRef(0);
  useLayoutEffect(() => {
    sceneShownAt.current = performance.now();
  }, [phase, sceneId, vars.returns, qState?.page]);
  /** Steht die Szene erst kürzer als so viele Millisekunden da? */
  const shownLessThan = (ms: number) => performance.now() - sceneShownAt.current < ms;

  function setVariable(name: string, value: string, source?: "choose") {
    if (source === "choose" && shownLessThan(CHOICE_LOCK_MS)) return;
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

  // Persönlicher Code, nur wenn meta.debriefText {completionCode} enthält. Mit Fragebogen steht er
  // in qState (überlebt ein Neuladen), sonst nur hier.
  const usesCode = story.meta.debriefText.includes(CODE_PLACEHOLDER);
  const [codeNoQuestionnaire, setCodeNoQuestionnaire] = useState<string | null>(null);
  const completionCode = qState?.code ?? codeNoQuestionnaire;

  /** Erzeugt den Code und schickt ihn allein in completion_codes (ohne ID, ohne Uhrzeit). */
  function newCompletionCode(): string | undefined {
    if (!usesCode) return undefined;
    const code = makeCompletionCode(story.meta.title);
    logCompletionCode(code);
    return code;
  }

  function endGame(finalVars: Vars) {
    logEvent("end", sceneId, { vars: finalVars });
    if (story.meta.questionnaire) {
      startQuestionnaire(finalVars);
    } else {
      setCodeNoQuestionnaire(newCompletionCode() ?? null);
      setPhase("end");
    }
  }

  // --- Fragebogen nach dem Spiel -------------------------------------------

  // Jeder Stand des Fragebogens wird gemerkt, damit ein Neuladen dort weitergeht.
  useEffect(() => {
    if (qState && !preview) saveQuestionnaireState(qState);
  }, [qState, preview]);

  function startQuestionnaire(finalVars: Vars) {
    const endVars = showIfVars(story.meta.questionnaire!, finalVars);
    const pages = visiblePages(story.meta.questionnaire!, version, endVars);
    const orders = shuffleOrders(pages);
    preloadImages(pages.flatMap((p) => p.items.map((i) => i.image)));
    setQState({
      pid: preview ? "preview" : getParticipantId(),
      version,
      page: -1,
      orders,
      endVars,
      draft: {},
      done: false,
    });
    logEvent("questionnaire_start", null, {
      pages: pages.map((p) => p.id),
      ...(Object.keys(orders).length > 0 ? { order: orders } : {}),
    });
    // Ab hier gibt es keinen Checkpoint-Knopf und keine Rückkehr ins Spiel mehr.
    setPhase("questionnaire");
  }

  function goToQuestionnairePage(index: number) {
    if (!qState) return;
    const total = visiblePages(story.meta.questionnaire!, version, qState.endVars).length;
    if (index >= total) {
      logEvent("questionnaire_complete", null, {});
      // Code erst nach dem Absenden der letzten Seite; nach einem Neuladen bleibt er derselbe.
      const code = qState.code ?? newCompletionCode();
      setQState((prev) => prev && { ...prev, page: total, draft: {}, done: true, code });
      setPhase("end");
      return;
    }
    // Die Eingaben bleiben stehen, damit sie beim Zurückgehen wieder da sind.
    setQState((prev) => prev && { ...prev, page: index });
  }

  function submitQuestionnairePage(answers: Answer[]) {
    // Ein Doppelklick soll keine Seite überspringen, die nach dem Zurückgehen schon ausgefüllt ist.
    if (!qState || shownLessThan(CHOICE_LOCK_MS)) return;
    // Auch beim zweiten Abschicken einer Seite wieder alle Antworten: in der Auswertung zählt die letzte.
    logPostAnswers(answers);
    setQState(
      (prev) => prev && { ...prev, sent: [...new Set([...(prev.sent ?? []), ...answers.map((a) => a.item)])] },
    );
    goToQuestionnairePage(qState.page + 1);
  }

  /** Zurück zur vorigen Fragebogenseite. `pageId`: die Seite, auf der geklickt wurde. */
  function backQuestionnairePage(pageId: string) {
    if (!qState || qState.page < 1 || shownLessThan(CHOICE_LOCK_MS)) return;
    logEvent("questionnaire_back", null, { page: pageId });
    goToQuestionnairePage(qState.page - 1);
  }

  /**
   * Steht in dieser Szene der Checkpoint-Knopf? Erst ab gesetztem Checkpoint, nicht bei hideReturn und
   * in Version C nicht in der Szene mit promptAfter, denn gleich danach kommt die Frage.
   */
  function hasReturnButton(s: Scene): boolean {
    return version !== "A" && !!checkpoint && !s.hideReturn && !(version === "C" && !!s.promptAfter);
  }

  /** Version B: In der Szene mit promptAfter weist meta.returnAvailableMessage auf den Knopf hin. */
  function hasReturnHint(s: Scene): boolean {
    return version === "B" && !!s.promptAfter && hasReturnButton(s) && !!story.meta.returnAvailableMessage?.trim();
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
      setCheckpoint({
        sceneId: target,
        vars: varsAtEntry,
        image: imageAtEntry,
      });
      setShowCheckpointNote(true);
      logEvent("checkpoint_set", target, { vars: varsAtEntry });
    }
    if (hasReturnHint(next)) logEvent("return_hint_shown", target, { vars: varsAtEntry });
  }

  function handleChoice(choice: Choice) {
    if (!scene) return;
    if (shownLessThan(SCENE_LOCK_MS[scene.id] ?? CHOICE_LOCK_MS)) return;
    let nextVars = vars;
    if (choice.remember && !nextVars[choice.remember]) {
      nextVars = { ...nextVars, [choice.remember]: choice.label };
      remembered.current[choice.remember] = choice.label;
    }
    nextVars = applyEffects(choice.effects, nextVars);
    const target = resolveNext(choice.next, nextVars);
    setVars(nextVars);
    setImage(effectiveImage);
    setShowCheckpointNote(false);
    logEvent("choice", scene.id, { label: choice.label, vars: nextVars });
    leaveScene(scene, target, nextVars, effectiveImage);
  }

  /**
   * Nach der Entscheidung: erst der Survey der Szene (falls noch nicht beantwortet; der Text
   * der Szene stand davor), dann in Version C die Prompt-Seite, sonst gleich die nächste Szene.
   */
  function leaveScene(from: Scene, target: string, nextVars: Vars, imageNow: string | null) {
    if (
      from.survey &&
      story.meta.surveys[from.survey] &&
      !completedSurveys.current.has(from.survey)
    ) {
      afterSurvey.current = { target, vars: nextVars };
      setActiveSurvey(from.survey);
      setPhase("survey");
      logEvent("survey_shown", from.id, { survey: from.survey, vars: nextVars });
      return;
    }
    if (version === "C" && from.promptAfter) {
      setPendingTarget(target);
      setPhase("prompt");
      logEvent("prompt_shown", from.id, { order: promptOrder, vars: nextVars });
      return;
    }
    goTo(target, nextVars, imageNow);
  }

  // Versionen B und C: vor der ersten Szene eine eigene Seite mit meta.checkpointIntro.
  const showIntro = version !== "A" && !!story.meta.checkpointIntro?.trim();

  /** Nach Einwilligung bzw. Titelbild: in B und C erst die Hinweisseite, sonst gleich die erste Szene. */
  function startStory() {
    if (showIntro) {
      setPhase("intro");
    } else {
      goTo(story.meta.startScene, vars, image);
    }
  }

  /** Knopf auf dem Titelbildschirm: eigenes Ereignis, dann weiter. */
  function beginFromTitle() {
    logEvent("title_begin", story.meta.startScene, {});
    startStory();
  }

  /** Knopf der Hinweisseite (B und C): weiter zur ersten Szene. */
  function continueFromIntro() {
    goTo(story.meta.startScene, vars, image);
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

  function promptBack() {
    logEvent("prompt_answer", sceneId, { answer: "back", vars });
    if (checkpoint) {
      returnToCheckpoint();
    } else if (pendingTarget) {
      // Ohne gesetzten Checkpoint gibt es nichts, wohin man zurück könnte.
      goTo(pendingTarget, vars, image);
    }
  }

  function promptContinue() {
    logEvent("prompt_answer", sceneId, { answer: "continue", vars });
    if (pendingTarget) goTo(pendingTarget, vars, image);
  }

  // Eingabefelder im Text sind Pflicht: weiter erst, wenn etwas eingetippt ist.
  const inputMissing =
    !!scene &&
    scene.text.some(
      (block) =>
        block.input !== undefined &&
        checkCondition(block.if, vars) &&
        String(vars[block.input] ?? "").trim() === "",
    );

  // Wer auf einen grauen Knopf klickt (oder seine Taste drückt), landet im leeren Pflichtfeld.
  const sceneBodyRef = useRef<HTMLDivElement>(null);
  function focusEmptyInput(): boolean {
    const empty = [...(sceneBodyRef.current?.querySelectorAll<HTMLInputElement>(".inline-input") ?? [])].find(
      (input) => input.value.trim() === "",
    );
    empty?.focus();
    return !!empty;
  }

  // Tastatur: 1 bis 9 wählen die Knöpfe einer Szene, wie ein Klick.
  // Der Checkpoint-Knopf und die Prompt-Seite haben bewusst keine Tasten.
  const numberKey = useRef<(index: number) => boolean>(() => false);
  numberKey.current = (index) => {
    if (phase === "title") {
      if (index !== 0) return false;
      beginFromTitle();
      return true;
    }
    if (phase === "intro") {
      if (index !== 0) return false;
      continueFromIntro();
      return true;
    }
    if (phase === "scene" && scene) {
      const choice = scene.choices[index];
      if (!choice) return false;
      if (inputMissing) return focusEmptyInput();
      handleChoice(choice);
      return true;
    }
    return false;
  };
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      if (!/^[1-9]$/.test(e.key)) return;
      if (numberKey.current(Number(e.key) - 1)) e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Neue Seite oder Szene: oben beginnen, falls vorher in der Röhre gescrollt wurde (.crt-screen).
  const questionnairePage = qState?.page;
  useLayoutEffect(() => {
    document.querySelector(".crt-screen")?.scrollTo(0, 0);
  }, [phase, sceneId, questionnairePage]);

  const returnLabel = interpolate(story.meta.ui.returnTo, { checkpointLabel: story.meta.checkpointLabel });

  // Variablen-Fenster nur in der Editor-Vorschau, nie in der Studienfassung.
  const varsPanel = preview && !STUDY_MODE ? <VarsPanel vars={vars} version={version} /> : null;

  if (phase === "consent") {
    return (
      <>
        <ConsentPage
          story={story}
          onStart={() => {
            logEvent("start", story.meta.startScene, { vars });
            if (story.meta.titleImage) {
              preloadImages([story.meta.titleImage, scenesById.get(story.meta.startScene)?.image]);
              setPhase("title");
            } else {
              startStory();
            }
          }}
        />
        {varsPanel}
      </>
    );
  }

  // Titelbildschirm: nur das Titelbild (wie ein Szenenbild) und ein Knopf, in allen Versionen gleich.
  if (phase === "title" && story.meta.titleImage) {
    return (
      <div
        className={"player" + (frame.narrow ? " player-narrow" : "")}
        style={playerStyle}
      >
        <div className="image-wrap">
          <SceneImage src={story.meta.titleImage} frame={frame} onNativeSize={updateNativeSize} />
        </div>
        <div className="scene-body">
          <div className="choices">
            <button className="choice-button" onClick={beginFromTitle}>
              <span className="choice-key">1</span>
              {story.meta.ui.begin ?? UI_DEFAULTS.begin}
            </button>
          </div>
        </div>
        {varsPanel}
      </div>
    );
  }

  // Hinweisseite zum Checkpoint (nur B und C): der Text aus meta.checkpointIntro, darunter ein Muster des
  // Checkpoint-Knopfs (gleiche Schriftgrösse wie im Spiel, nicht klickbar), dann der Weiter-Knopf.
  if (phase === "intro") {
    return (
      <>
        <div className="page">
          <p className="page-text">{story.meta.checkpointIntro}</p>
          <div style={{ fontSize: frame.fontSize }}>
            <span className="checkpoint-button checkpoint-active checkpoint-sample">{returnLabel}</span>
          </div>
          <div className="choices">
            <button className="choice-button" onClick={continueFromIntro}>
              <span className="choice-key">1</span>
              {story.meta.ui.continue}
            </button>
          </div>
        </div>
        {varsPanel}
      </>
    );
  }

  if (phase === "survey" && activeSurvey) {
    const survey = story.meta.surveys[activeSurvey];
    const surveyName = activeSurvey;
    return (
      <>
        <SurveyPage
          survey={survey}
          continueLabel={story.meta.ui.continue}
          onSubmit={(values) => {
            completedSurveys.current.add(surveyName);
            logAnswers(surveyName, values);
            setActiveSurvey(null);
            const after = afterSurvey.current;
            afterSurvey.current = null;
            if (after && scene) {
              leaveScene(scene, after.target, after.vars, image);
            } else {
              setPhase("scene");
            }
          }}
        />
        {varsPanel}
      </>
    );
  }

  if (phase === "prompt") {
    const { meta } = story;
    return (
      <>
        <PromptPage
          text={meta.prompt}
          order={promptOrder}
          labels={{ back: meta.promptBack, continue: meta.promptContinue }}
          onAnswer={(answer) => (answer === "back" ? promptBack() : promptContinue())}
        />
        {varsPanel}
      </>
    );
  }

  if (phase === "questionnaire" && qState && story.meta.questionnaire) {
    const { meta } = story;
    const pages = visiblePages(meta.questionnaire!, version, qState.endVars);
    const continueLabel = meta.ui.continue;
    if (qState.page < 0 || pages.length === 0) {
      return (
        <>
          <QuestionnaireIntro
            title={meta.title}
            text={meta.questionnaire!.intro}
            continueLabel={continueLabel}
            onContinue={() => goToQuestionnairePage(0)}
          />
          {varsPanel}
        </>
      );
    }
    const page = pages[Math.min(qState.page, pages.length - 1)];
    return (
      <>
        <QuestionnairePageView
          key={page.id}
          title={meta.title}
          page={page}
          items={orderedItems(page, qState.orders)}
          version={version}
          pageNumber={qState.page + 1}
          total={pages.length}
          progressLabel={meta.ui.progress ?? UI_DEFAULTS.progress}
          requiredLabel={meta.ui.required ?? UI_DEFAULTS.required}
          rangeLabel={meta.ui.range ?? UI_DEFAULTS.range}
          continueLabel={continueLabel}
          backLabel={meta.ui.back ?? UI_DEFAULTS.back}
          draft={qState.draft}
          sent={qState.sent}
          onDraft={(itemId, value) =>
            setQState((prev) => prev && { ...prev, draft: { ...prev.draft, [itemId]: value } })
          }
          onSubmit={submitQuestionnairePage}
          onBack={qState.page > 0 ? () => backQuestionnairePage(page.id) : undefined}
        />
        {varsPanel}
      </>
    );
  }

  if (phase === "end" || !scene) {
    return (
      <>
        <EndPage story={story} version={version} preview={preview} code={completionCode} />
        {varsPanel}
      </>
    );
  }

  const { meta } = story;
  return (
    <div
      className={"player" + (frame.narrow ? " player-narrow" : "")}
      style={playerStyle}
    >
      <div className="image-wrap">
        <SceneImage
          src={effectiveImage}
          frame={frame}
          onNativeSize={updateNativeSize}
        />
        {hasReturnButton(scene) && (
          <button
            className="checkpoint-button checkpoint-active"
            onClick={() => {
              if (!shownLessThan(SCENE_LOCK_MS[scene.id] ?? 0)) returnToCheckpoint();
            }}
          >
            {returnLabel}
          </button>
        )}
      </div>
      <div className="scene-body" ref={sceneBodyRef}>
        {showCheckpointNote && meta.checkpointMessage && (
          <p className="checkpoint-note">{meta.checkpointMessage}</p>
        )}
        {hasReturnHint(scene) && <p className="checkpoint-note">{meta.returnAvailableMessage}</p>}
        <TextBlocks
          blocks={scene.text}
          vars={vars}
          shout={!!scene.shout}
          onSetVariable={setVariable}
          onCommitInput={commitInput}
        />
        {/* Graue Knöpfe lassen Klicks durch (pointer-events: none), damit hier das leere Feld den Fokus bekommt. */}
        <div className="choices" onClick={() => inputMissing && focusEmptyInput()}>
          {scene.choices.map((choice, i) => (
            <button
              key={i}
              className="choice-button"
              disabled={inputMissing}
              onClick={() => handleChoice(choice)}
            >
              {i < 9 && <span className="choice-key">{i + 1}</span>}
              {interpolate(choice.label, vars)}
            </button>
          ))}
        </div>
      </div>
      {varsPanel}
    </div>
  );
}

/** Kleines Fenster in der Editor-Vorschau: die aktuellen Variablenwerte. */
function VarsPanel({ vars, version }: { vars: Vars; version: Version }) {
  return (
    <div className="vars-panel">
      <div className="vars-panel-title">Vorschau · Version {version}</div>
      {Object.entries(vars).map(([name, value]) => (
        <div key={name} className="vars-panel-row">
          <span className="vars-panel-name">{name}</span>
          <span>{String(value) === "" ? "″″" : String(value)}</span>
        </div>
      ))}
    </div>
  );
}

function ConsentPage({
  story,
  onStart,
}: {
  story: Story;
  onStart: () => void;
}) {
  const [agreed, setAgreed] = useState(false);
  const { meta } = story;
  return (
    <div className="page">
      <PageTitle title={meta.title} />
      <p className="page-text">{meta.consentText}</p>
      <label className="consent-check">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        <span>{meta.ui.agree ?? UI_DEFAULTS.agree}</span>
      </label>
      <div className="page-actions">
        <button className="choice-button" disabled={!agreed} onClick={onStart}>
          {meta.ui.start}
        </button>
      </div>
    </div>
  );
}

function EndPage({
  story,
  version,
  preview,
  code,
}: {
  story: Story;
  version: Version;
  preview: boolean;
  /** Persönlicher Code für {completionCode} in meta.debriefText. */
  code: string | null;
}) {
  const { meta } = story;
  const debrief = (
    <DebriefText
      text={meta.debriefText.split(VERSION_NOTE_PLACEHOLDER).join(meta.debriefVersionNote?.[version] ?? "")}
      code={code}
    />
  );
  // Mit eingebautem Fragebogen gibt es keinen externen Link mehr.
  if (meta.questionnaire) {
    return (
      <div className="page">
        <PageTitle title={meta.title} />
        {debrief}
      </div>
    );
  }
  const pid = preview ? "preview" : getParticipantId();
  const url = `${meta.questionnaireUrl}?pid=${pid}&v=${version}`;
  return (
    <div className="page">
      <PageTitle title={meta.title} />
      {debrief}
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

/**
 * Text der letzten Seite. Der Absatz mit {completionCode} steht in einem eigenen Kasten, der Code
 * darin gross; alles andere ist gewöhnlicher Text.
 */
function DebriefText({ text, code }: { text: string; code: string | null }) {
  const paragraphs = text.split(/\n{2,}/);
  const boxed = code ? paragraphs.findIndex((p) => p.includes(CODE_PLACEHOLDER)) : -1;
  if (!code || boxed < 0) return <p className="page-text">{text}</p>;
  const fill = (part: string[]) => part.join("\n\n").split(CODE_PLACEHOLDER).join(code);
  const before = fill(paragraphs.slice(0, boxed));
  const after = fill(paragraphs.slice(boxed + 1));
  return (
    <>
      {before && <p className="page-text">{before}</p>}
      <p className="page-text code-box">
        {paragraphs[boxed].split(CODE_PLACEHOLDER).map((part, i) => (
          <Fragment key={i}>
            {i > 0 && <strong className="code-value">{code}</strong>}
            {part}
          </Fragment>
        ))}
      </p>
      {after && <p className="page-text">{after}</p>}
    </>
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
 * In der Studienfassung (STUDY_MODE) gilt der Parameter nicht: die Version wird immer gezogen.
 */
function getVersion(story: Story): Version {
  const param = STUDY_MODE ? null : new URLSearchParams(window.location.search).get("v");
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
