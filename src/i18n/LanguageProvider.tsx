import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabase/client';
import { messages, translate, type MessageKey, type MessageParams } from './messages';
import { DEFAULT_LANGUAGE, getLocaleDefinition, normalizeLanguage, type Language } from './types';

type LanguageStatus = 'loading' | 'idle' | 'saving' | 'saved' | 'load-error' | 'save-error';

interface LanguageContextValue {
  language: Language;
  setLanguage: (nextLanguage: Language) => Promise<boolean>;
  status: LanguageStatus;
  t: (key: MessageKey, params?: MessageParams) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

interface LanguageProviderProps {
  userId: string;
  children: ReactNode;
}

export function LanguageProvider({ userId, children }: LanguageProviderProps) {
  const [language, setLanguageState] = useState<Language>(DEFAULT_LANGUAGE);
  const [status, setStatus] = useState<LanguageStatus>('loading');

  useEffect(() => {
    let active = true;
    setLanguageState(DEFAULT_LANGUAGE);
    setStatus('loading');

    const loadPreference = async () => {
      try {
        const { data, error } = await supabase
          .from('user_settings')
          .select('preferred_language')
          .eq('profile_id', userId)
          .maybeSingle();

        if (!active) return;
        if (error) {
          setLanguageState(DEFAULT_LANGUAGE);
          setStatus('load-error');
          return;
        }

        setLanguageState(normalizeLanguage(data?.preferred_language));
        setStatus('idle');
      } catch {
        if (!active) return;
        setLanguageState(DEFAULT_LANGUAGE);
        setStatus('load-error');
      }
    };

    if (userId) void loadPreference();
    else setStatus('idle');

    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = getLocaleDefinition(language).direction;
    root.dataset.language = language;

    return () => {
      root.lang = 'en';
      root.dir = 'ltr';
      delete root.dataset.language;
    };
  }, [language]);

  const setLanguage = useCallback(async (nextLanguage: Language) => {
    if (!userId || status === 'loading' || status === 'saving') return false;
    if (nextLanguage === language) return true;

    setStatus('saving');
    try {
      const { error } = await supabase
        .from('user_settings')
        .upsert(
          { profile_id: userId, preferred_language: nextLanguage },
          { onConflict: 'profile_id' },
        );

      if (error) {
        setStatus('save-error');
        return false;
      }

      setLanguageState(nextLanguage);
      setStatus('saved');
      return true;
    } catch {
      setStatus('save-error');
      return false;
    }
  }, [language, status, userId]);

  const t = useCallback((key: MessageKey, params?: MessageParams) => translate(language, key, params), [language]);
  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    status,
    t,
  }), [language, setLanguage, status, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider.');
  return value;
}

export { messages };
