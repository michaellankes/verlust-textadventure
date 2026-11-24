// Prüfung beim Speichern/Exportieren: Fehler als Liste, kein Absturz.

import type { Condition, NextTarget, Story } from "../types";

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

  return errors;
}
