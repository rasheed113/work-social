import { useMemo, useState } from 'react';
import {
  OVERVIEW_CARD_DEFINITIONS,
  readExpenseManagerPreferences,
  updateExpenseManagerPreferences,
} from '../data/expenseManagerPreferences';

interface ExpenseManagerSettingsPageProps { onNavigate: (path: string) => void; }

const COLORS = [
  ['White', '#ffffff'],
  ['Black', '#111827'],
  ['Green', '#047857'],
  ['Blue', '#2563eb'],
  ['Indigo', '#4f46e5'],
  ['Teal', '#0f766e'],
  ['Slate', '#475569'],
  ['Rose', '#be123c'],
  ['Amber', '#b45309'],
  ['Violet', '#7c3aed'],
] as const;

export function ExpenseManagerSettingsPage({ onNavigate }: ExpenseManagerSettingsPageProps) {
  const [preferences, setPreferences] = useState(readExpenseManagerPreferences);
  const cardCount = useMemo(() => Object.values(preferences.visibleCards).filter(Boolean).length, [preferences.visibleCards]);

  const update = (patch: Parameters<typeof updateExpenseManagerPreferences>[0]) => {
    setPreferences(updateExpenseManagerPreferences(patch));
  };

  const handleImage = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 2_500_000) {
      window.alert('Please choose an image smaller than 2.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => update({ actionBarImage: typeof reader.result === 'string' ? reader.result : '' });
    reader.readAsDataURL(file);
  };

  return <section className="expense-manager-settings" aria-label="Overview personalization settings">
    <style>{`
      .expense-manager-settings{width:min(860px,100%);margin:0 auto;padding:0 2px 110px;font-family:'Poppins',sans-serif;color:#111827}
      .expense-manager-settings__back{display:inline-flex;align-items:center;gap:6px;margin:0 0 10px;padding:7px 9px;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF;color:#4B5563;font:inherit;font-size:11px;font-weight:750;cursor:pointer;box-shadow:0 1px 3px rgba(17,24,39,.04)}
      .expense-manager-settings__back:hover{border-color:#BFDBFE;background:#EFF6FF;color:#1D4ED8}
      .expense-manager-settings__back:focus-visible,.expense-manager-settings__swatch:focus-visible,.expense-manager-settings__clear:focus-visible,.expense-manager-settings__toggle:focus-visible{outline:2px solid rgba(37,99,235,.3);outline-offset:2px}
      .expense-manager-settings__hero{position:relative;margin-bottom:14px;padding:15px 16px;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 2px 8px rgba(17,24,39,.04);overflow:hidden}
      .expense-manager-settings__hero::after{content:none}
      .expense-manager-settings__eyebrow{position:relative;z-index:1;color:#2563EB;font-size:10px;font-weight:800;letter-spacing:.11em;text-transform:uppercase}
      .expense-manager-settings__hero-copy{position:relative;z-index:1;margin:4px 0 0;color:#4B5563;font-size:12px;font-weight:500;line-height:1.5}
      .expense-manager-settings__section{margin-top:12px;padding:15px;border:1px solid #E5E7EB;border-radius:12px;background:#FFFFFF;box-shadow:0 2px 8px rgba(17,24,39,.04)}
      .expense-manager-settings__section-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}
      .expense-manager-settings__section-head h2{margin:0;color:#111827;font-size:14px;font-weight:800}
      .expense-manager-settings__section-head p{margin:3px 0 0;color:#6B7280;font-size:11px;font-weight:500;line-height:1.45}
      .expense-manager-settings__count{padding:5px 8px;border:1px solid #BFDBFE;border-radius:999px;background:#EFF6FF;color:#1D4ED8;font-size:10px;font-weight:800;white-space:nowrap}
      .expense-manager-settings__swatches{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
      .expense-manager-settings__swatch{position:relative;display:flex;align-items:center;gap:8px;min-width:0;min-height:40px;padding:7px 9px;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF;color:#374151;font:inherit;font-size:11px;font-weight:750;text-align:left;cursor:pointer;box-shadow:0 1px 3px rgba(17,24,39,.035);transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease,background .16s ease}
      .expense-manager-settings__swatch:hover{transform:translateY(-1px);border-color:#93C5FD;background:#F8F9FA;box-shadow:0 3px 8px rgba(17,24,39,.06)}
      .expense-manager-settings__swatch:active{transform:translateY(0);box-shadow:0 1px 2px rgba(17,24,39,.05)}
      .expense-manager-settings__swatch[data-active=true]{border-color:#2563EB;background:#EFF6FF;color:#1D4ED8;box-shadow:0 0 0 1px rgba(37,99,235,.12)}
      .expense-manager-settings__swatch-dot{width:22px;height:22px;flex:0 0 22px;border-radius:7px;border:1px solid rgba(17,24,39,.14);box-shadow:inset 0 1px 1px rgba(255,255,255,.45)}
      .expense-manager-settings__swatch-check{display:none;margin-left:auto;width:17px;height:17px;align-items:center;justify-content:center;border-radius:50%;background:#2563EB;color:#FFFFFF;font-size:9px;font-weight:850}
      .expense-manager-settings__swatch[data-active=true] .expense-manager-settings__swatch-check{display:inline-flex}
      .expense-manager-settings__custom{display:flex;align-items:center;gap:8px;margin-top:10px}
      .expense-manager-settings__custom input{width:42px;height:32px;padding:2px;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF}
      .expense-manager-settings__custom label{color:#374151;font-size:11px;font-weight:650}
      .expense-manager-settings__image{display:grid;gap:9px}
      .expense-manager-settings__upload{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px;border:1px dashed #BFDBFE;border-radius:8px;background:#F8F9FA}
      .expense-manager-settings__upload label{color:#111827;font-size:12px;font-weight:750}
      .expense-manager-settings__upload input{max-width:190px;font-size:11px;color:#374151}
      .expense-manager-settings__clear{justify-self:start;border:0;background:transparent;color:#B91C1C;font:inherit;font-size:11px;font-weight:750;cursor:pointer}
      .expense-manager-settings__clear:hover{color:#991B1B;text-decoration:underline}
      .expense-manager-settings__preview{height:72px;border-radius:8px;border:1px solid #E5E7EB;background-position:center;background-size:cover}
      .expense-manager-settings__cards{display:grid;gap:7px}
      .expense-manager-settings__card{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 11px;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF}
      .expense-manager-settings__card-name{color:#111827;font-size:10px;font-weight:750}
      .expense-manager-settings__toggle{position:relative;width:40px;height:22px;flex:0 0 40px;border:0;border-radius:999px;background:#D1D5DB;cursor:pointer;transition:background .16s ease}
      .expense-manager-settings__toggle::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#FFFFFF;box-shadow:0 1px 2px rgba(17,24,39,.16);transition:transform .16s ease}
      .expense-manager-settings__toggle[data-on=true]{background:#2563EB}
      .expense-manager-settings__toggle[data-on=true]::after{transform:translateX(18px)}
      .expense-manager-settings__toggle:focus-visible{outline:2px solid rgba(37,99,235,.3);outline-offset:2px}
      @media(max-width:560px){.expense-manager-settings__swatches{grid-template-columns:repeat(2,minmax(0,1fr))}.expense-manager-settings__upload{align-items:flex-start;flex-direction:column}.expense-manager-settings__upload input{max-width:100%}}
      @media(prefers-reduced-motion:reduce){.expense-manager-settings *,.expense-manager-settings *::before,.expense-manager-settings *::after{scroll-behavior:auto!important;transition-duration:.01ms!important;animation-duration:.01ms!important;animation-iteration-count:1!important}}
    `}</style>
    <button type="button" className="expense-manager-settings__back" onClick={() => onNavigate('/expense-manager')}>‹ Overview</button>
    <header className="expense-manager-settings__hero"><span className="expense-manager-settings__eyebrow">Dashboard personalization</span><p className="expense-manager-settings__hero-copy">Personalize the Expense Manager workspace. Changes are saved on this device and apply to the Overview immediately.</p></header>

    <section className="expense-manager-settings__section">
      <div className="expense-manager-settings__section-head"><div><h2>Background color</h2><p>Choose the page surface behind your dashboard.</p></div></div>
      <div className="expense-manager-settings__swatches">{COLORS.map(([name, value]) => <button type="button" className="expense-manager-settings__swatch" data-active={preferences.backgroundColor === value} key={value} onClick={() => update({ backgroundColor: value })}><span className="expense-manager-settings__swatch-dot" style={{ background: value }} /><span>{name}</span><span className="expense-manager-settings__swatch-check" aria-hidden="true">✓</span></button>)}</div>
      <div className="expense-manager-settings__custom"><label htmlFor="expense-bg-color">Custom color</label><input id="expense-bg-color" type="color" value={preferences.backgroundColor} onChange={(event) => update({ backgroundColor: event.target.value })} /></div>
    </section>

    <section className="expense-manager-settings__section">
      <div className="expense-manager-settings__section-head"><div><h2>Action bar color</h2><p>Style the Expense Manager navigation bar.</p></div></div>
      <div className="expense-manager-settings__swatches">{COLORS.map(([name, value]) => <button type="button" className="expense-manager-settings__swatch" data-active={!preferences.actionBarImage && preferences.actionBarColor === value} key={`action-${value}`} onClick={() => update({ actionBarColor: value, actionBarImage: '' })}><span className="expense-manager-settings__swatch-dot" style={{ background: value }} /><span>{name}</span><span className="expense-manager-settings__swatch-check" aria-hidden="true">✓</span></button>)}</div>
      <div className="expense-manager-settings__custom"><label htmlFor="expense-action-color">Custom color</label><input id="expense-action-color" type="color" value={preferences.actionBarColor} onChange={(event) => update({ actionBarColor: event.target.value, actionBarImage: '' })} /></div>
      <div className="expense-manager-settings__image"><div className="expense-manager-settings__upload"><label htmlFor="expense-action-image">Gallery image</label><input id="expense-action-image" type="file" accept="image/*" onChange={(event) => handleImage(event.target.files?.[0])} /></div>{preferences.actionBarImage && <><div className="expense-manager-settings__preview" style={{ backgroundImage: `url(${preferences.actionBarImage})` }} /><button type="button" className="expense-manager-settings__clear" onClick={() => update({ actionBarImage: '' })}>Remove gallery image</button></>}</div>
    </section>

    <section className="expense-manager-settings__section">
      <div className="expense-manager-settings__section-head"><div><h2>Dashboard cards</h2><p>Show or hide every Overview card individually.</p></div><span className="expense-manager-settings__count">{cardCount}/{OVERVIEW_CARD_DEFINITIONS.length} visible</span></div>
      <div className="expense-manager-settings__cards">{OVERVIEW_CARD_DEFINITIONS.map(([key, label]) => { const visible = preferences.visibleCards[key] !== false; return <div className="expense-manager-settings__card" key={key}><span className="expense-manager-settings__card-name">{label}</span><button type="button" className="expense-manager-settings__toggle" data-on={visible} aria-pressed={visible} aria-label={`${visible ? 'Hide' : 'Show'} ${label}`} onClick={() => update({ visibleCards: { [key]: !visible } })} /></div>; })}</div>
    </section>
  </section>;
}
