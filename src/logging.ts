// Platzhalter für das Logging. Schritt 4 verbindet diese Funktionen mit Supabase
// (Tabellen `events` und `answers`) inklusive lokaler Pufferung.

export function logAnswers(survey: string, values: number[]): void {
  console.debug("[answers]", survey, values);
}
