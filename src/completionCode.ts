/** Zeichen des persönlichen Codes: ohne 0, O, 1 und I (leicht zu verwechseln); 32 Zeichen. */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Platzhalter in meta.debriefText, an dessen Stelle der Code steht. */
export const CODE_PLACEHOLDER = "{completionCode}";

/** Platzhalter in meta.debriefText für den Satz aus meta.debriefVersionNote. */
export const VERSION_NOTE_PLACEHOLDER = "{versionNote}";

/**
 * Zufälliger persönlicher Code, z. B. SOUTH-K7QZ2MWD: vorne der Titel der Geschichte
 * (nur A bis Z, in Grossbuchstaben), dann 8 Zeichen aus crypto.getRandomValues.
 * 32 Zeichen = 5 Bit je Byte, also gleich verteilt.
 */
export function makeCompletionCode(title: string): string {
  const prefix = title.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 20) || "CODE";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `${prefix}-${Array.from(bytes, (b) => ALPHABET[b & 31]).join("")}`;
}
