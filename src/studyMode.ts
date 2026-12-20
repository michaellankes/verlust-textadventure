/**
 * Studienfassung (GitHub Pages): wird beim Bauen mit VITE_STUDY_MODE=true eingeschaltet.
 * Dann gibt es keinen Editor und keine Vorschau (?editor und ?preview führen zur normalen
 * Startseite), und die Version kann nicht über ?v=A|B|C gewählt werden, sie wird gezogen.
 * Vite setzt den Wert beim Bauen fest ein; der Editor landet dann gar nicht erst im Bundle.
 */
export const STUDY_MODE = import.meta.env.VITE_STUDY_MODE === "true";
