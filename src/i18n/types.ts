export type Language = 'en' | 'ur';

export const DEFAULT_LANGUAGE: Language = 'en';

export function normalizeLanguage(value: unknown): Language {
  return value === 'ur' ? 'ur' : DEFAULT_LANGUAGE;
}
