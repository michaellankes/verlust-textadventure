// Prüfung beim Speichern/Exportieren: Fehler als Liste, kein Absturz.

import type { Condition, NextTarget, Questionnaire, Story, Version } from "../types";
import { VERSION_NOTE_PLACEHOLDER } from "../completionCode";

export function collectNextTargets(next: NextTarget): string[] {
  if (typeof next === "string") return [next];
  return next.map((rule) => rule.goto);
}

const VAR_PATTERN = /\{(\w+)\}/g;

export function validateStory(story: Story): string[] {
  const errors: string[] = [];
  const sceneIds = new Set(story.scenes.map((s) => s.id));
  const varNames = new Set(Object.keys(story.variables));
  varNames.add("returns"); // reserviert, zählt die Hülle

  const seen = new Set<string>();
  for (const scene of story.scenes) {
    if (seen.has(scene.id)) errors.push(`Szenen-ID "${scene.id}" ist doppelt vergeben.`);
    seen.add(scene.id);
  }

  if (!sceneIds.has(story.meta.startScene)) {
    errors.push(`Die Startszene "${story.meta.startScene}" existiert nicht.`);
  }

  const checkRef = (target: string, where: string) => {
    if (target !== "END" && !sceneIds.has(target)) {
      errors.push(`${where}: Ziel-Szene "${target}" existiert nicht.`);
    }
  };
  const checkVar = (name: string, where: string) => {
    if (!varNames.has(name)) {
      errors.push(`${where}: Variable "${name}" ist nicht angelegt.`);
    }
  };
  const checkText = (text: string | undefined, where: string) => {
    if (!text) return;
    for (const match of text.matchAll(VAR_PATTERN)) checkVar(match[1], where);
  };
  const checkCond = (cond: Condition | undefined, where: string) => {
    if (!cond) return;
    for (const name of Object.keys(cond)) checkVar(name, where);
  };

  for (const name of story.meta.doNotLog ?? []) {
    checkVar(name, "Einstellung „nicht loggen“");
  }

  for (const scene of story.scenes) {
    const w = `Szene "${scene.id}"`;
    scene.text.forEach((block, i) => {
      const bw = `${w}, Baustein ${i + 1}`;
      checkText(block.say, bw);
      checkCond(block.if, bw);
      if (block.choose) checkVar(block.choose, bw);
      if (block.input) checkVar(block.input, bw);
    });
    scene.choices.forEach((choice, i) => {
      const cw = `${w}, Entscheidung ${i + 1}`;
      checkText(choice.label, cw);
      if (choice.remember) checkVar(choice.remember, cw);
      for (const name of Object.keys(choice.effects ?? {})) checkVar(name, cw);
      if (typeof choice.next === "string") {
        checkRef(choice.next, cw);
      } else {
        choice.next.forEach((rule, j) => {
          checkCond(rule.if, `${cw}, Regel ${j + 1}`);
          checkRef(rule.goto, `${cw}, Regel ${j + 1}`);
        });
      }
    });
    if (scene.survey && !story.meta.surveys[scene.survey]) {
      errors.push(`${w}: Survey "${scene.survey}" ist in den Einstellungen nicht angelegt.`);
    }
  }

  // Erreichbarkeit vom Start aus
  const byId = new Map(story.scenes.map((s) => [s.id, s]));
  const reachable = new Set<string>();
  const queue = [story.meta.startScene];
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (reachable.has(id)) continue;
    reachable.add(id);
    const scene = byId.get(id);
    if (!scene) continue;
    for (const choice of scene.choices) {
      for (const target of collectNextTargets(choice.next)) {
        if (target !== "END" && !reachable.has(target)) queue.push(target);
      }
    }
  }
  for (const scene of story.scenes) {
    if (!reachable.has(scene.id)) {
      errors.push(`Szene "${scene.id}" ist vom Start aus nicht erreichbar.`);
    }
  }

  const checkpoints = story.scenes.filter((s) => s.checkpoint).map((s) => s.id);
  if (checkpoints.length > 1) {
    errors.push(`Höchstens eine Szene darf Checkpoint sein, gefunden: ${checkpoints.join(", ")}.`);
  }
  const prompts = story.scenes.filter((s) => s.promptAfter).map((s) => s.id);
  if (prompts.length > 1) {
    errors.push(`Höchstens eine Szene darf "Prompt danach" haben, gefunden: ${prompts.join(", ")}.`);
  }

  // Letzte Seite: {versionNote} braucht für jede Version einen Satz.
  const notes = story.meta.debriefVersionNote ?? {};
  for (const v of Object.keys(notes)) {
    if (!VERSIONS.includes(v)) {
      errors.push(`Einstellung debriefVersionNote: nur A, B oder C sind möglich, nicht "${v}".`);
    }
  }
  if (story.meta.debriefText?.includes(VERSION_NOTE_PLACEHOLDER)) {
    for (const v of VERSIONS) {
      if (!notes[v as Version]) {
        errors.push(`Debrief-Text: {versionNote} kommt vor, aber für Version ${v} fehlt der Satz.`);
      }
    }
  }

  if (story.meta.questionnaire) errors.push(...validateQuestionnaire(story.meta.questionnaire, varNames));

  return errors;
}

const QUESTION_TYPES = ["scale", "choice", "text", "number"];
const VERSIONS = ["A", "B", "C"];

/** Prüfung des Fragebogens nach dem Spiel. */
export function validateQuestionnaire(q: Questionnaire, varNames: Set<string>): string[] {
  const errors: string[] = [];
  if (!Array.isArray(q.pages)) return ["Fragebogen: Die Liste der Seiten (pages) fehlt."];

  const pageIds = new Set<string>();
  const itemIds = new Map<string, string>();
  q.pages.forEach((page, pi) => {
    const pw = `Fragebogen, Seite ${pi + 1}${page.id ? ` („${page.id}“)` : ""}`;
    if (!page.id) errors.push(`${pw}: Die Seite hat keine id.`);
    else if (pageIds.has(page.id)) errors.push(`${pw}: Die Seiten-id ist doppelt vergeben.`);
    pageIds.add(page.id);
    if (!QUESTION_TYPES.includes(page.type)) errors.push(`${pw}: Unbekannter Typ "${page.type}".`);
    for (const v of page.versions ?? []) {
      if (!VERSIONS.includes(v)) errors.push(`${pw}: In versions darf nur A, B oder C stehen, nicht "${v}".`);
    }
    if (!Array.isArray(page.items) || page.items.length === 0) {
      errors.push(`${pw}: Die Seite hat keine Fragen.`);
      return;
    }
    page.items.forEach((item, ii) => {
      const iw = `${pw}, Frage ${ii + 1}${item.id ? ` („${item.id}“)` : ""}`;
      if (!item.id) {
        errors.push(`${iw}: Die Frage hat keine id.`);
      } else if (itemIds.has(item.id)) {
        errors.push(`${iw}: Die id ist schon vergeben (${itemIds.get(item.id)}).`);
      } else {
        itemIds.set(item.id, `Seite „${page.id}“`);
      }
      const type = item.type ?? page.type;
      if (item.type !== undefined && !QUESTION_TYPES.includes(item.type)) {
        errors.push(`${iw}: Unbekannter Typ "${item.type}".`);
      }
      if (type === "scale") {
        const scale = item.scale ?? page.scale;
        if (!Number.isInteger(scale) || (scale as number) < 2) {
          errors.push(`${iw}: Eine Skala braucht eine Stufenzahl (scale, mindestens 2).`);
        }
        if (!(item.minLabel ?? page.minLabel)) errors.push(`${iw}: Der Skala fehlt die Beschriftung links (minLabel).`);
        if (!(item.maxLabel ?? page.maxLabel)) errors.push(`${iw}: Der Skala fehlt die Beschriftung rechts (maxLabel).`);
      }
      if (type === "choice" && (item.options ?? []).filter((o) => o !== "").length < 2) {
        errors.push(`${iw}: Eine Auswahlfrage braucht mindestens zwei Optionen.`);
      }
      if (type === "number" && item.min !== undefined && item.max !== undefined && item.min > item.max) {
        errors.push(`${iw}: min ist grösser als max.`);
      }
      for (const v of item.versions ?? []) {
        if (!VERSIONS.includes(v)) errors.push(`${iw}: In versions darf nur A, B oder C stehen, nicht "${v}".`);
      }
      for (const name of Object.keys(item.showIf ?? {})) {
        if (!varNames.has(name)) errors.push(`${iw}: Variable "${name}" in showIf ist nicht angelegt.`);
      }
      for (const v of Object.keys(item.textByVersion ?? {})) {
        if (!VERSIONS.includes(v)) errors.push(`${iw}: textByVersion darf nur A, B oder C enthalten, nicht "${v}".`);
      }
    });
  });
  return errors;
}
