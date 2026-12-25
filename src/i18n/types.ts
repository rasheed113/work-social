export const SUPPORTED_LANGUAGES = ['en', 'ur'] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export type TextDirection = 'ltr' | 'rtl';

export interface LocaleDefinition {
  code: Language;
  nativeName: string;
  englishName: string;
  direction: TextDirection;
  intlLocale: string;
}

/**
 * Add future languages here once their complete translation catalog is ready.
 * Urdu and Pashto both use RTL; UI components must read direction from this registry.
 */
export const LOCALES: Record<Language, LocaleDefinition> = {
  en: {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    direction: 'ltr',
    intlLocale: 'en-PK',
  },
  ur: {
    code: 'ur',
    nativeName: 'اردو',
    englishName: 'Urdu',
    direction: 'rtl',
    intlLocale: 'ur-PK',
  },
};

export const DEFAULT_LANGUAGE: Language = 'en';

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}

export function normalizeLanguage(value: unknown): Language {
  return isLanguage(value) ? value : DEFAULT_LANGUAGE;
}

export function getLocaleDefinition(language: Language): LocaleDefinition {
  return LOCALES[language];
}
