import { useState } from 'react';
import { navigate } from '../../../app/Router';
import { supabase } from '../../../lib/supabase/client';
import { setWorkerType } from '../../worker/api/salary';
import { saveAccountMode, setLastAccountMode } from '../accountModePersistence';

export type AccountMode = 'salary_person' | 'contract' | 'contractor';

interface AccountModeSwitchCardProps {
  currentMode: AccountMode;
  profileId: string;
  onWorkerModeChanged?: () => Promise<void> | void;
}

const cardStyle = {
  padding: 10,
  border: '1px solid #E5E7EB',
  borderRadius: 12,
  background: '#FFFFFF',
  boxShadow: '0 2px 8px rgba(17,24,39,.04)',
  fontFamily: "'Poppins', sans-serif",
};

const modes: Array<{ value: AccountMode; title: string; description: string; badge: string }> = [
  { value: 'salary_person', title: 'Salary Person', description: 'Fixed salary cycle with salary, attendance, overtime and allowance records.', badge: 'SALARY' },
  { value: 'contract', title: 'Work per Job / Contract', description: 'Existing contract-based Work House and earnings flow.', badge: 'CONTRACT' },
  { value: 'contractor', title: 'Contractor', description: 'Contractor account setup and future contractor workspace.', badge: 'CONTRACTOR' },
];

export function AccountModeSwitchCard({ currentMode, profileId, onWorkerModeChanged }: AccountModeSwitchCardProps) {
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState('');
  const current = modes.find((mode) => mode.value === currentMode) ?? modes[0];

  const choose = async (value: AccountMode) => {
    if (value === currentMode) { const saved = await saveAccountMode(profileId, value); if (saved.error) { setError(saved.error.message); return; } setLastAccountMode(profileId, value); setOpen(false); return; }
    setError(''); setSwitching(true);
    if (value === 'contractor') {
      const saved = await saveAccountMode(profileId, value);
      if (saved.error) { setSwitching(false); setError(saved.error.message); return; }
      setLastAccountMode(profileId, value);
      const { data, error: accountError } = await supabase
        .from('contractor_accounts')
        .select('profile_id')
        .eq('profile_id', profileId)
        .maybeSingle<{ profile_id: string }>();
      if (accountError) { setSwitching(false); setError(accountError.message); return; }
      setSwitching(false); setOpen(false);
      navigate(data ? '/work/contractor?view=overview' : '/work/contractor?view=setup');
      return;
    }
    const { error: updateError } = await setWorkerType(profileId, value);
    setSwitching(false);
    if (updateError) { setError(updateError.message); return; }
    const saved = await saveAccountMode(profileId, value);
    if (saved.error) { setError(saved.error.message); return; }
    setLastAccountMode(profileId, value);
    setOpen(false);
    await onWorkerModeChanged?.();
    navigate('/work/settings');
  };

  return <>
    <section style={cardStyle} aria-labelledby="account-mode-switch-title">
      <button type="button" onClick={() => { setError(''); setOpen(true); }} disabled={switching} aria-haspopup="dialog" aria-expanded={open} style={{ width: '100%', border: 0, padding: 0, background: 'transparent', textAlign: 'left', cursor: switching ? 'wait' : 'pointer', font: 'inherit' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><div><h2 id="account-mode-switch-title" style={{ margin: 0, fontSize: 14, color: '#111827', letterSpacing: '-.015em' }}>Account / Work Mode</h2><p style={{ margin: '2px 0 0', color: '#4B5563', fontSize: 10.5, lineHeight: 1.35 }}>Switch between your available account settings.</p></div><span style={{ flex: '0 0 auto', padding: '4px 7px', borderRadius: 999, fontSize: 8.5, fontWeight: 950, letterSpacing: '.07em', color: '#2563EB', background: '#EFF6FF', border: '1px solid #DBEAFE' }}>{current.badge}</span></div>
        <div style={{ marginTop: 8, minHeight: 38, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '0 11px', borderRadius: 10, border: '1px solid #E5E7EB', background: '#F8F9FA', boxShadow: 'none' }}><span style={{ color: '#172033', fontSize: 12, fontWeight: 800 }}>{current.title}</span><span aria-hidden="true" style={{ color: '#2563EB', fontSize: 16, fontWeight: 900 }}>⌄</span></div>
      </button>
      {error && <p role="alert" style={{ margin: '6px 0 0', color: '#b91c1c', fontSize: 10.5 }}>{error}</p>}
    </section>
    {open && <div role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target && !switching) setOpen(false); }} style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(17,24,39,.42)' }}>
      <section role="dialog" aria-modal="true" aria-labelledby="account-mode-dialog-title" style={{ width: 'min(100%, 430px)', padding: 16, borderRadius: 22, border: '1px solid #E5E7EB', background: '#FFFFFF', boxShadow: '0 12px 32px rgba(17,24,39,.14)', position: 'relative', overflow: 'hidden', fontFamily: "'Poppins', sans-serif" }}>
<div style={{ position: 'relative' }}><div style={{ color: '#6366f1', fontSize: 10, fontWeight: 900, letterSpacing: '.12em', textTransform: 'uppercase' }}>ACCOUNT / WORK MODE</div><h2 id="account-mode-dialog-title" style={{ margin: '4px 0 0', fontSize: 22, letterSpacing: '-.035em', color: '#111827' }}>Choose your account mode</h2><p style={{ margin: '5px 0 14px', color: '#4B5563', lineHeight: 1.45, fontSize: 11.5 }}>Switch settings surfaces without deleting or converting your existing data.</p>
          <div style={{ display: 'grid', gap: 9 }}>{modes.map((mode) => { const selected = currentMode === mode.value; return <button key={mode.value} type="button" disabled={switching} onClick={() => void choose(mode.value)} style={{ width: '100%', padding: 12, borderRadius: 15, border: selected ? '1.5px solid #2563EB' : '1px solid #E5E7EB', background: selected ? '#EFF6FF' : '#FFFFFF', boxShadow: selected ? '0 0 0 2px rgba(37,99,235,.08)' : 'none', textAlign: 'left', cursor: switching ? 'wait' : 'pointer', font: 'inherit' }}><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}><strong style={{ fontSize: 14, color: '#172033' }}>{mode.title}</strong><span style={{ padding: '4px 7px', borderRadius: 999, fontSize: 8, fontWeight: 950, letterSpacing: '.08em', color: selected ? '#1D4ED8' : '#4B5563', background: selected ? '#EFF6FF' : '#F8F9FA', border: '1px solid #E5E7EB' }}>{selected ? 'CURRENT' : mode.badge}</span></div><span style={{ display: 'block', marginTop: 5, color: '#64748b', fontSize: 11, lineHeight: 1.45 }}>{mode.description}</span><span style={{ display: 'block', marginTop: 8, color: selected ? '#1D4ED8' : '#4B5563', fontSize: 10.5, fontWeight: 900 }}>{selected ? 'Selected ✓' : 'Choose this mode →'}</span></button>; })}</div>
          <button type="button" onClick={() => setOpen(false)} disabled={switching} style={{ width: '100%', marginTop: 11, minHeight: 38, borderRadius: 11, border: '1px solid #E5E7EB', background: '#F8F9FA', color: '#4B5563', fontWeight: 700, fontFamily: "'Poppins', sans-serif", cursor: switching ? 'wait' : 'pointer' }}>Cancel</button>
        </div>
      </section>
    </div>}
  </>;
}
