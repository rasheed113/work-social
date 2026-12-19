import { useEffect, useState } from 'react';
import { PowerLudoPractice } from './PowerLudoPractice';
import { ClassicLudoSetup } from './ClassicLudoSetup';
import { supabase } from '../../../lib/supabase/client';
import { DEFAULT_LUDO_BET, KILL_BONUS_COINS, LUDO_BET_OPTIONS, SECOND_PLACE_REWARD, THIRD_PLACE_REWARD, isValidLudoBet, type LudoMatchFormat, type LudoMode } from '../engine/powerLudoEngine';

type WalletState = { status: 'loading' | 'ready' | 'error'; balance: number; message?: string };

const formatCoins = (amount: number) => amount.toLocaleString('en-US');

export function GamesPage() {
  const [wallet, setWallet] = useState<WalletState>({ status: 'loading', balance: 0 });
  const [mode, setMode] = useState<LudoMode>('four-player');
  const [matchFormat, setMatchFormat] = useState<LudoMatchFormat>('free-for-all');
  const [bet, setBet] = useState<number>(DEFAULT_LUDO_BET);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [selectedGameType, setSelectedGameType] = useState<'classic' | 'power' | 'local' | 'computer' | null>(null);

  useEffect(() => {
    let active = true;
    const loadWallet = async () => {
      const { data, error } = await supabase.rpc('get_ludo_game_wallet');
      if (!active) return;
      if (error) {
        setWallet({ status: 'error', balance: 0, message: 'Game wallet could not be loaded. Please retry.' });
        return;
      }
      const row = Array.isArray(data) ? data[0] : data;
      const balance = Number(row?.coin_balance);
      if (!Number.isSafeInteger(balance) || balance < 0) {
        setWallet({ status: 'error', balance: 0, message: 'The game wallet returned an invalid balance.' });
        return;
      }
      setWallet({ status: 'ready', balance });
    };
    void loadWallet();
    return () => { active = false; };
  }, []);

  const chooseMode = (next: '2p' | '4p' | '2v2') => {
    if (next === '2p') {
      setMode('two-player');
      setMatchFormat('free-for-all');
      return;
    }
    setMode('four-player');
    setMatchFormat(next === '2v2' ? 'team-2v2' : 'free-for-all');
  };

  const selectedMode = mode === 'two-player' ? '2p' : matchFormat === 'team-2v2' ? '2v2' : '4p';

  const pageStyle = { width: '100%', maxWidth: 760, margin: '0 auto', padding: '18px 14px 32px', boxSizing: 'border-box' as const, color: '#111827' };
  const backButtonStyle = { minHeight: 40, padding: '0 13px', border: '1px solid #D1D5DB', borderRadius: 10, background: '#FFFFFF', color: '#1F2937', fontWeight: 750, cursor: 'pointer' as const };

  if (selectedGameType === null) {
    const gameTypes = [
      { id: 'classic' as const, title: 'Classic', subtitle: 'Classic Ludo experience', icon: '🎲' },
      { id: 'power' as const, title: 'Power', subtitle: 'Special powers and bonus tiles', icon: '⚡' },
      { id: 'local' as const, title: 'Local', subtitle: 'Play locally on one device', icon: '📱' },
      { id: 'computer' as const, title: 'Computer', subtitle: 'Play against computer players', icon: '🤖' },
    ];
    return <main style={pageStyle}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
        <div><p style={{ margin: 0, color: '#2563EB', fontSize: 11, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase' }}>Work Social · Games</p><h1 style={{ margin: '5px 0 0', fontSize: 25 }}>Choose Game Type</h1></div>
        <div aria-label="Ludo virtual coin balance" style={{ display: 'grid', gap: 3, justifyItems: 'end', padding: '9px 12px', border: '1px solid #FDE68A', borderRadius: 14, background: '#FFFBEB' }}>
          <span style={{ color: '#92400E', fontSize: 10, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>Ludo Coins</span>
          <strong style={{ color: '#78350F', fontSize: 16, fontVariantNumeric: 'tabular-nums' }}>{wallet.status === 'loading' ? 'Loading…' : wallet.status === 'error' ? 'Unavailable' : wallet.balance.toLocaleString('en-US') + ' 🪙'}</strong>
        </div>
      </header>
      {wallet.status === 'error' && <p role="alert" style={{ margin: '0 0 14px', padding: 12, borderRadius: 10, border: '1px solid #FECACA', background: '#FEF2F2', color: '#991B1B', fontSize: 13 }}>{wallet.message}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 12 }}>
        {gameTypes.map(game => <button key={game.id} type="button" onClick={() => setSelectedGameType(game.id)} style={{ minHeight: 150, display: 'grid', alignContent: 'center', justifyItems: 'start', gap: 8, padding: 16, textAlign: 'left', border: '1px solid #E5E7EB', borderRadius: 16, background: '#FFFFFF', boxShadow: '0 5px 18px rgba(15,23,42,.05)', color: '#111827', cursor: 'pointer' }}>
          <span aria-hidden="true" style={{ width: 48, height: 48, display: 'grid', placeItems: 'center', borderRadius: 14, background: '#EFF6FF', fontSize: 27 }}>{game.icon}</span>
          <strong style={{ fontSize: 17 }}>{game.title}</strong>
          <span style={{ color: '#6B7280', fontSize: 12, lineHeight: 1.4 }}>{game.subtitle}</span>
        </button>)}
      </div>
      <p style={{ margin: '16px 2px 0', color: '#6B7280', fontSize: 12, lineHeight: 1.5 }}>Select a game type to open its own setup screen. Rules and settings will be added one game at a time.</p>
    </main>;
  }

  if (selectedGameType === 'classic') return <ClassicLudoSetup walletBalance={wallet.balance} onBack={() => setSelectedGameType(null)} />;

  if (selectedGameType !== 'power') {
    const title = selectedGameType === 'classic' ? 'Classic Ludo' : selectedGameType === 'local' ? 'Local Ludo' : 'Computer Ludo';
    return <main style={pageStyle}>
      <button type="button" onClick={() => setSelectedGameType(null)} style={backButtonStyle}>← All Games</button>
      <section style={{ marginTop: 16, padding: 22, border: '1px solid #E5E7EB', borderRadius: 18, background: '#FFFFFF' }}>
        <div aria-hidden="true" style={{ width: 54, height: 54, display: 'grid', placeItems: 'center', borderRadius: 16, background: '#EFF6FF', fontSize: 30, marginBottom: 12 }}>{selectedGameType === 'classic' ? '🎲' : selectedGameType === 'local' ? '📱' : '🤖'}</div>
        <h1 style={{ margin: 0, fontSize: 23 }}>{title}</h1>
        <p style={{ margin: '9px 0 0', color: '#6B7280', fontSize: 13, lineHeight: 1.6 }}>Setup screen created. We will define this mode's rules and settings together, one step at a time, before implementing its gameplay.</p>
      </section>
    </main>;
  }

  return <main style={{ width: '100%', maxWidth: 760, margin: '0 auto', padding: '18px 14px 32px', boxSizing: 'border-box', color: '#111827' }}>
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
      <div><button type="button" onClick={() => { setPracticeOpen(false); setSelectedGameType(null); }} style={{ ...backButtonStyle, marginBottom: 8 }}>← All Games</button><p style={{ margin: 0, color: '#2563EB', fontSize: 11, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase' }}>Work Social · Games</p><h1 style={{ margin: '5px 0 0', fontSize: 25, lineHeight: 1.2 }}>Power Ludo</h1></div>
      <div aria-label="Ludo virtual coin balance" style={{ display: 'grid', gap: 3, justifyItems: 'end', padding: '9px 12px', border: '1px solid #FDE68A', borderRadius: 14, background: '#FFFBEB' }}>
        <span style={{ color: '#92400E', fontSize: 10, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>Ludo Coins</span>
        <strong style={{ color: '#78350F', fontSize: 17, fontVariantNumeric: 'tabular-nums' }}>{wallet.status === 'loading' ? 'Loading…' : wallet.status === 'error' ? 'Unavailable' : wallet.balance.toLocaleString('en-US') + ' 🪙'}</strong>
      </div>
    </header>
    {wallet.status === 'error' && <p role="alert" style={{ margin: '0 0 14px', padding: 12, borderRadius: 10, border: '1px solid #FECACA', background: '#FEF2F2', color: '#991B1B', fontSize: 13 }}>{wallet.message}</p>}
    <section style={{ padding: 18, border: '1px solid #E5E7EB', borderRadius: 18, background: 'linear-gradient(145deg,#FFFFFF,#F8FAFF)', boxShadow: '0 8px 24px rgba(15,23,42,.05)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div aria-hidden="true" style={{ width: 54, height: 54, display: 'grid', placeItems: 'center', borderRadius: 16, background: '#EFF6FF', fontSize: 30 }}>🎲</div>
        <div><h2 style={{ margin: 0, fontSize: 19 }}>Power Ludo</h2><p style={{ margin: '4px 0 0', color: '#6B7280', fontSize: 12 }}>Power mode · Virtual coins only</p></div>
      </div>
      <p style={{ margin: '16px 0 0', color: '#4B5563', fontSize: 13, lineHeight: 1.6 }}>Your Ludo coins are game-only points. They cannot be deposited, withdrawn, exchanged for cash, or used in Work Social Finance Manager.</p>

      <section aria-labelledby="ludo-players-heading" style={{ marginTop: 20 }}>
        <h3 id="ludo-players-heading" style={{ margin: '0 0 10px', fontSize: 14 }}>1. Select game mode</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
          {([{ id: '2p', label: '2P', detail: '1 vs 1' }, { id: '4p', label: '4P', detail: 'Free-for-All' }, { id: '2v2', label: '2V2', detail: 'Team Play' }] as const).map(option => <button key={option.id} type="button" aria-pressed={selectedMode === option.id} onClick={() => chooseMode(option.id)} style={{ minHeight: 64, display: 'grid', alignContent: 'center', gap: 3, borderRadius: 10, border: selectedMode === option.id ? '2px solid #2563EB' : '1px solid #D1D5DB', background: selectedMode === option.id ? '#EFF6FF' : '#FFFFFF', color: '#1F2937', fontWeight: 800, cursor: 'pointer' }}><span>{option.label}</span><span style={{ fontSize: 10, fontWeight: 650, color: '#6B7280' }}>{option.detail}</span></button>)}
        </div>
      </section>

      <section aria-labelledby="ludo-bet-heading" style={{ marginTop: 18 }}>
        <h3 id="ludo-bet-heading" style={{ margin: '0 0 10px', fontSize: 14 }}>2. Select fixed bet</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
          {LUDO_BET_OPTIONS.map(amount => <button key={amount} type="button" aria-pressed={bet === amount} onClick={() => setBet(amount)} style={{ minHeight: 48, borderRadius: 10, border: bet === amount ? '2px solid #2563EB' : '1px solid #D1D5DB', background: bet === amount ? '#EFF6FF' : '#FFFFFF', color: '#1F2937', fontWeight: 800, cursor: 'pointer' }}>{formatCoins(amount)} 🪙{amount === DEFAULT_LUDO_BET ? ' · Default' : ''}</button>)}
        </div>
        {!isValidLudoBet(bet) && <p role="alert" style={{ color: '#B91C1C', fontSize: 12 }}>Invalid bet selection.</p>}
      </section>

      {selectedMode !== '2v2' && <section aria-labelledby="ludo-rewards-heading" style={{ marginTop: 18, padding: 14, borderRadius: 12, background: '#F8F9FA', border: '1px solid #E5E7EB' }}>
        <h3 id="ludo-rewards-heading" style={{ margin: '0 0 10px', fontSize: 14 }}>Free-for-All rewards</h3>
        <div style={{ display: 'grid', gap: 7, color: '#374151', fontSize: 13 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span>Each kill adds to the pot</span><strong>+{formatCoins(KILL_BONUS_COINS)} 🪙</strong></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span>1st place</span><strong>Total accumulated pot</strong></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span>2nd place</span><strong>{formatCoins(SECOND_PLACE_REWARD)} 🪙</strong></div>
          {mode === 'four-player' && <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span>3rd place</span><strong>{formatCoins(THIRD_PLACE_REWARD)} 🪙</strong></div>}
          {mode === 'four-player' && <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span>4th place</span><strong>0 🪙</strong></div>}
        </div>
        <p style={{ margin: '10px 0 0', color: '#6B7280', fontSize: 11, lineHeight: 1.5 }}>2P and 4P use these same Free-for-All reward rules. 2V2 has its own separate payout setup.</p>
      </section>}

      {selectedMode === '2v2' && <p style={{ margin: '14px 0 0', padding: 12, borderRadius: 10, background: '#FFFBEB', color: '#92400E', fontSize: 12, lineHeight: 1.5 }}>Team Play is kept separate. Its team payout rules will be configured independently; Free-for-All rewards will not be applied to 2V2.</p>}

      <button type="button" onClick={() => setPracticeOpen(true)} style={{ width: '100%', minHeight: 48, marginTop: 18, border: 0, borderRadius: 10, background: '#2563EB', color: '#FFFFFF', fontSize: 14, fontWeight: 850, cursor: 'pointer' }}>{selectedMode === '2p' ? 'Play 2P Practice vs Bot' : selectedMode === '4p' ? 'Play 4P Practice vs Bots' : 'Play 2V2 Practice vs Bots'}</button>
      {practiceOpen && <PowerLudoPractice mode={mode} matchFormat={matchFormat} onExit={() => setPracticeOpen(false)} />}
      <p style={{ margin: '12px 0 0', color: '#6B7280', fontSize: 12 }}>Online matchmaking, server-authoritative dice, multiplayer sync and secure coin settlement are not live yet. Practice mode is local only; it does not deduct coins or create a wallet transaction.</p>
    </section>
  </main>;
}
