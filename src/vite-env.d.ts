/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** "true" in der veröffentlichten Studienfassung (siehe src/studyMode.ts). */
  readonly VITE_STUDY_MODE?: string;
}
