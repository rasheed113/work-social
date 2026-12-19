import { useEffect, useState } from 'react';
import { navigate } from '../Router';
import { supabase } from '../../lib/supabase/client';

export function SettingsPage() {
  const [profileId, setProfileId] = useState<string | null>(null);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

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

  return <main style={{ width: '100%', maxWidth: 760, margin: '0 auto', padding: '18px 16px 96px', boxSizing: 'border-box', color: '#111827' }}>
    <h1 style={{ margin: '0 0 18px', fontSize: 28, fontWeight: 900, letterSpacing: '-.035em' }}>Profile Settings</h1>
    <section className="foundation-card" style={{ padding: 18, border: '1px solid #E5E7EB', borderRadius: 16, background: '#FFFFFF' }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 850 }}>Privacy & Safety</h2>
      <p style={{ margin: '0 0 16px', color: '#6B7280', fontSize: 13 }}>Control how people can see your activity and interact with you.</p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, padding: '13px 0', borderTop: '1px solid #E5E7EB', borderBottom: '1px solid #E5E7EB' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <strong style={{ display: 'block', fontSize: 14, fontWeight: 800 }}>Show Online Status</strong>
          <span style={{ display: 'block', marginTop: 4, color: '#6B7280', fontSize: 12, lineHeight: 1.45 }}>
            {showOnlineStatus
              ? 'People can see when you are online and your last seen time.'
              : 'Your status is hidden, and you cannot see other people’s online status or last seen.'}
          </span>
        </div>
        <label style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', flex: '0 0 auto', cursor: loading || saving ? 'default' : 'pointer' }}>
          <input
            type="checkbox"
            checked={showOnlineStatus}
            disabled={loading || saving || !profileId}
            onChange={(event) => void updateVisibility(event.currentTarget.checked)}
            aria-label="Show Online Status"
            style={{ width: 42, height: 24, accentColor: '#2563EB', cursor: 'inherit' }}
          />
        </label>
      </div>
      {loading && <p style={{ margin: '10px 0 0', color: '#6B7280', fontSize: 12 }}>Loading privacy settings…</p>}
      {saving && <p role="status" style={{ margin: '10px 0 0', color: '#6B7280', fontSize: 12 }}>Saving…</p>}
      {saved && <p role="status" style={{ margin: '10px 0 0', color: '#15803D', fontSize: 12 }}>Online visibility updated.</p>}
      {error && <p role="alert" style={{ margin: '10px 0 0', color: '#B91C1C', fontSize: 12 }}>{error}</p>}
      <p style={{ margin: '13px 0 0', color: '#6B7280', fontSize: 12, lineHeight: 1.5 }}>
        When this setting is OFF, your online status and last seen are hidden from everyone. You will also stop seeing everyone else’s status and last seen.
      </p>
    </section>
    <section className="foundation-card" style={{ marginTop: 14, padding: 18, border: '1px solid #E5E7EB', borderRadius: 16, background: '#FFFFFF' }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 850 }}>Account Safety</h2>
      <p style={{ margin: '0 0 12px', color: '#6B7280', fontSize: 13 }}>Manage who can interact with you.</p>
      <button type="button" onClick={() => navigate('/blocked-users')} style={{ minHeight: 42, padding: '9px 14px', border: '1px solid #E5E7EB', borderRadius: 10, background: '#F8F9FA', color: '#111827', fontWeight: 750, cursor: 'pointer' }}>🚫 Blocked Users</button>
    </section>
    <section className="foundation-card" style={{ marginTop: 14, padding: 18, border: '1px solid #DBEAFE', borderRadius: 16, background: '#FFFFFF' }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 850 }}>Install Work Social</h2>
      <p style={{ margin: '0 0 13px', color: '#6B7280', fontSize: 13, lineHeight: 1.5 }}>Add Work Social to your phone’s home screen for quick, app-like access.</p>
      <button type="button" onClick={() => window.dispatchEvent(new Event('work-social:request-install'))} style={{ minHeight: 44, padding: '10px 16px', border: '1px solid #2563EB', borderRadius: 10, background: '#2563EB', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}>Install Work Social</button>
    </section>
  </main>;
}