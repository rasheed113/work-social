import { useEffect, useState } from 'react';
import { navigate } from '../Router';
import { supabase } from '../../lib/supabase/client';
import { useLanguage } from '../../i18n/LanguageProvider';

export function SettingsPage() {
  const [profileId, setProfileId] = useState<string | null>(null);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const { language, setLanguage, status: languageStatus, t } = useLanguage();

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (!active) return;
      if (authError || !auth.user) {
        setError(authError?.message ?? 'Sign in to manage privacy settings.');
        setLoading(false);
        return;
      }
      setProfileId(auth.user.id);
      const { data, error: settingsError } = await supabase
        .from('user_settings')
        .select('show_online_status')
        .eq('profile_id', auth.user.id)
        .maybeSingle();
      if (!active) return;
      if (settingsError) setError(settingsError.message);
      else setShowOnlineStatus(data?.show_online_status ?? true);
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, []);

  const updateVisibility = async (nextValue: boolean) => {
    if (!profileId || saving) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    const { error: updateError } = await supabase
      .from('user_settings')
      .upsert({ profile_id: profileId, show_online_status: nextValue }, { onConflict: 'profile_id' });
    if (updateError) {
      setError(updateError.message);
    } else {
      setShowOnlineStatus(nextValue);
      setSaved(true);
    }
    setSaving(false);
  };

  const languageBusy = languageStatus === 'loading' || languageStatus === 'saving';

  return <main style={{ width: '100%', maxWidth: 760, margin: '0 auto', padding: '18px 16px 96px', boxSizing: 'border-box', color: '#111827' }}>
    <h1 style={{ margin: '0 0 18px', fontSize: 28, fontWeight: 900, letterSpacing: '-.035em' }}>{t('profileSettings')}</h1>
    <section className="foundation-card" style={{ padding: 18, border: '1px solid #D8CCFA', borderRadius: 16, background: 'linear-gradient(145deg,#FFFFFF 0%,#F8F5FF 100%)' }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 850 }}>{t('appLanguage')}</h2>
      <p style={{ margin: '0 0 14px', color: '#6B7280', fontSize: 13, lineHeight: 1.5 }}>{t('appLanguageDescription')}</p>
      <div dir="ltr" role="group" aria-label={t('chooseLanguage')} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button type="button" disabled={languageBusy} aria-pressed={language === 'en'} onClick={() => void setLanguage('en')} style={{ minHeight: 46, border: language === 'en' ? '1px solid #8B7AE8' : '1px solid #E5E7EB', borderRadius: 12, background: language === 'en' ? 'linear-gradient(135deg,#EDE9FE,#E0F2FE)' : '#FFFFFF', color: '#312E81', fontSize: 14, fontWeight: 850, cursor: languageBusy ? 'default' : 'pointer' }}>English</button>
        <button type="button" disabled={languageBusy} aria-pressed={language === 'ur'} onClick={() => void setLanguage('ur')} style={{ minHeight: 46, border: language === 'ur' ? '1px solid #8B7AE8' : '1px solid #E5E7EB', borderRadius: 12, background: language === 'ur' ? 'linear-gradient(135deg,#EDE9FE,#E0F2FE)' : '#FFFFFF', color: '#312E81', fontFamily: "'Noto Naskh Arabic','Noto Sans Arabic',Tahoma,sans-serif", fontSize: 16, fontWeight: 850, cursor: languageBusy ? 'default' : 'pointer' }}>اردو</button>
      </div>
      {languageStatus === 'loading' && <p role="status" style={{ margin: '10px 0 0', color: '#6B7280', fontSize: 12 }}>{t('languageLoading')}</p>}
      {languageStatus === 'saving' && <p role="status" style={{ margin: '10px 0 0', color: '#6B7280', fontSize: 12 }}>{t('languageSaving')}</p>}
      {languageStatus === 'saved' && <p role="status" style={{ margin: '10px 0 0', color: '#15803D', fontSize: 12 }}>{t('languageSaved')}</p>}
      {languageStatus === 'load-error' && <p role="alert" style={{ margin: '10px 0 0', color: '#B91C1C', fontSize: 12 }}>{t('languageLoadError')}</p>}
      {languageStatus === 'save-error' && <p role="alert" style={{ margin: '10px 0 0', color: '#B91C1C', fontSize: 12 }}>{t('languageSaveError')}</p>}
    </section>
    <section className="foundation-card" style={{ marginTop: 14, padding: 18, border: '1px solid #E5E7EB', borderRadius: 16, background: '#FFFFFF' }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 850 }}>{t('privacySafety')}</h2>
      <p style={{ margin: '0 0 16px', color: '#6B7280', fontSize: 13 }}>{t('privacyDescription')}</p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, padding: '13px 0', borderTop: '1px solid #E5E7EB', borderBottom: '1px solid #E5E7EB' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <strong style={{ display: 'block', fontSize: 14, fontWeight: 800 }}>{t('showOnlineStatus')}</strong>
          <span style={{ display: 'block', marginTop: 4, color: '#6B7280', fontSize: 12, lineHeight: 1.45 }}>
            {showOnlineStatus ? t('onlineStatusVisible') : t('onlineStatusHidden')}
          </span>
        </div>
        <label style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', flex: '0 0 auto', cursor: loading || saving ? 'default' : 'pointer' }}>
          <input type="checkbox" checked={showOnlineStatus} disabled={loading || saving || !profileId} onChange={(event) => void updateVisibility(event.currentTarget.checked)} aria-label={t('showOnlineStatus')} style={{ width: 42, height: 24, accentColor: '#2563EB', cursor: 'inherit' }} />
        </label>
      </div>
      {loading && <p style={{ margin: '10px 0 0', color: '#6B7280', fontSize: 12 }}>{t('loadingSettings')}</p>}
      {saving && <p role="status" style={{ margin: '10px 0 0', color: '#6B7280', fontSize: 12 }}>{t('saving')}</p>}
      {saved && <p role="status" style={{ margin: '10px 0 0', color: '#15803D', fontSize: 12 }}>{t('onlineVisibilityUpdated')}</p>}
      {error && <p role="alert" style={{ margin: '10px 0 0', color: '#B91C1C', fontSize: 12 }}>{error}</p>}
    </section>
    <section className="foundation-card" style={{ marginTop: 14, padding: 18, border: '1px solid #E5E7EB', borderRadius: 16, background: '#FFFFFF' }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 850 }}>{t('accountSafety')}</h2>
      <p style={{ margin: '0 0 12px', color: '#6B7280', fontSize: 13 }}>{t('accountSafetyDescription')}</p>
      <button type="button" onClick={() => navigate('/blocked-users')} style={{ minHeight: 42, padding: '9px 14px', border: '1px solid #E5E7EB', borderRadius: 10, background: '#F8F9FA', color: '#111827', fontWeight: 750, cursor: 'pointer' }}>🚫 {t('blockedUsers')}</button>
    </section>
  </main>;
}
