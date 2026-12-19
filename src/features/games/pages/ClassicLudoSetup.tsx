import { useState } from 'react';
import { PowerLudoPractice } from './PowerLudoPractice';
import { DEFAULT_LUDO_BET, LUDO_BET_OPTIONS, isValidLudoBet, type LudoMatchFormat, type LudoMode } from '../engine/powerLudoEngine';

const coins = (amount: number) => amount.toLocaleString('en-US');
type Props = { walletBalance: number; onBack: () => void };

export function ClassicLudoSetup({ walletBalance, onBack }: Props) {
  const [mode, setMode] = useState<LudoMode>('four-player');
  const [format, setFormat] = useState<LudoMatchFormat>('team-2v2');
  const [bet, setBet] = useState<number>(DEFAULT_LUDO_BET);
  const [playing, setPlaying] = useState(false);
  const selected = mode === 'two-player' ? '2p' : format === 'team-2v2' ? '2v2' : '4p';

  const choose = (value: '2p' | '4p' | '2v2') => {
    if (value === '2p') {
      setMode('two-player');
      setFormat('free-for-all');
      return;
    }
    setMode('four-player');
    setFormat(value === '2v2' ? 'team-2v2' : 'free-for-all');
  };

  if (playing) {
    return (
      <main style={{ width: '100%', maxWidth: 760, margin: '0 auto', padding: '18px 14px 32px', boxSizing: 'border-box', color: '#111827' }}>
        <button type="button" onClick={() => setPlaying(false)} style={{ minHeight: 40, padding: '0 13px', border: '1px solid #D1D5DB', borderRadius: 10, background: '#FFFFFF', color: '#1F2937', fontWeight: 750, cursor: 'pointer' }}>← Classic Setup</button>
        <PowerLudoPractice mode={mode} matchFormat={format} gameTitle="Classic Ludo" onExit={() => setPlaying(false)} />
      </main>
    );
  }

  return (
    <main style={{ width: '100%', maxWidth: 760, margin: '0 auto', padding: '18px 14px 32px', boxSizing: 'border-box', color: '#111827' }}>
      <button type="button" onClick={onBack} style={{ minHeight: 40, padding: '0 13px', border: '1px solid #D1D5DB', borderRadius: 10, background: '#FFFFFF', color: '#1F2937', fontWeight: 750, cursor: 'pointer' }}>← All Games</button>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, margin: '16px 0' }}>
        <div>
          <p style={{ margin: 0, color: '#2563EB', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>WORK SOCIAL · GAMES</p>
          <h1 style={{ margin: '5px 0 0', fontSize: 25 }}>Classic Ludo</h1>
        </div>
        <div style={{ padding: '9px 12px', border: '1px solid #FDE68A', borderRadius: 14, background: '#FFFBEB', textAlign: 'right' }}>
          <span style={{ display: 'block', fontSize: 10, fontWeight: 800, color: '#92400E' }}>LUDO COINS</span>
          <strong style={{ fontSize: 16, color: '#78350F' }}>{coins(walletBalance)} 🪙</strong>
        </div>
      </header>

      <section style={{ padding: 18, border: '1px solid #E5E7EB', borderRadius: 18, background: '#FFFFFF' }}>
        <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>1. Select game mode</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
          {([{ id: '2p', label: '2P', detail: '1 vs 1' }, { id: '4p', label: '4P', detail: 'Free-for-All' }, { id: '2v2', label: '2V2', detail: 'Team Play' }] as const).map(item => (
            <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => choose(item.id)} style={{ minHeight: 64, border: selected === item.id ? '2px solid #2563EB' : '1px solid #D1D5DB', borderRadius: 10, background: selected === item.id ? '#EFF6FF' : '#FFFFFF', fontWeight: 800, color: '#1F2937', cursor: 'pointer' }}>
              <strong>{item.label}</strong>
              <span style={{ display: 'block', fontSize: 10, color: '#6B7280' }}>{item.detail}</span>
            </button>
          ))}
        </div>

        <h2 style={{ margin: '20px 0 10px', fontSize: 16 }}>2. Select fixed bet</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
          {LUDO_BET_OPTIONS.map(amount => (
            <button key={amount} type="button" aria-pressed={bet === amount} onClick={() => setBet(amount)} style={{ minHeight: 48, border: bet === amount ? '2px solid #2563EB' : '1px solid #D1D5DB', borderRadius: 10, background: bet === amount ? '#EFF6FF' : '#FFFFFF', fontWeight: 800, color: '#1F2937', cursor: 'pointer' }}>
              {coins(amount)} 🪙{amount === DEFAULT_LUDO_BET ? ' · Default' : ''}
            </button>
          ))}
        </div>
        {!isValidLudoBet(bet) && <p role="alert" style={{ color: '#B91C1C' }}>Invalid bet.</p>}

        {format === 'team-2v2' ? (
          <section aria-labelledby="classic-2v2-rules" style={{ margin: '16px 0 0', padding: 14, border: '1px solid #BFDBFE', borderRadius: 12, background: '#EFF6FF', color: '#1E3A8A' }}>
            <h3 id="classic-2v2-rules" style={{ margin: '0 0 10px', fontSize: 14 }}>Classic 2V2 · Team Rules</h3>
            <div style={{ display: 'grid', gap: 7, fontSize: 13, lineHeight: 1.5 }}>
              <p style={{ margin: 0 }}><strong>Team A:</strong> Green + Blue</p>
              <p style={{ margin: 0 }}><strong>Team B:</strong> Red + Yellow</p>
              <p style={{ margin: 0 }}>Seating order: Green → Red (Enemy) → Blue (Teammate) → Yellow (Enemy). Green + Blue and Red + Yellow are opposite teams.</p>
              <p style={{ margin: 0 }}>Opponent captures follow standard Ludo rules. Teammates cannot capture each other.</p>
              <p style={{ margin: 0 }}>No kill bonus and no Free-for-All prize pot apply in 2V2.</p>
              <p style={{ margin: 0 }}><strong>Winner:</strong> each winning player receives +25,000 🪙.</p>
              <p style={{ margin: 0 }}><strong>Loser:</strong> each losing player pays −25,000 🪙.</p>
              <p style={{ margin: 0 }}>All four players must have at least 25,000 🪙 to enter a paid 2V2 match.</p>
            </div>
          </section>
        ) : (
          <section aria-labelledby="classic-ffa-rules" style={{ margin: '16px 0 0', padding: 13, border: '1px solid #BFDBFE', borderRadius: 12, background: '#EFF6FF', fontSize: 13, color: '#1E3A8A', lineHeight: 1.6 }}>
            <strong>Free-for-All rules:</strong> each kill adds 10,000 🪙 to the pot. 1st place receives the accumulated pot, 2nd receives 50,000 🪙, and in 4P 3rd receives 25,000 🪙. 2V2 team payouts are never used here.
          </section>
        )}

        <button type="button" disabled={!isValidLudoBet(bet)} onClick={() => setPlaying(true)} style={{ width: '100%', minHeight: 48, marginTop: 16, border: 0, borderRadius: 10, background: '#2563EB', color: '#FFFFFF', fontWeight: 850, fontSize: 14, cursor: 'pointer' }}>
          Play {selected.toUpperCase()} Practice vs {selected === '2p' ? 'Bot' : 'Bots'}
        </button>

        <p style={{ margin: '12px 0 0', color: '#6B7280', fontSize: 12, lineHeight: 1.55 }}>
          Online matchmaking, server-authoritative dice, multiplayer sync and secure coin settlement are not live yet. Practice mode is local only; it does not deduct coins or create a wallet transaction.
        </p>
      </section>
    </main>
  );
}
