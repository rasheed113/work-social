import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase/client';

type WalletState = { status: 'loading' | 'ready' | 'error'; balance: number; message?: string };

export function GamesPage() {
  const [wallet, setWallet] = useState<WalletState>({ status: 'loading', balance: 0 });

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

  return <main style={{ width: '100%', maxWidth: 760, margin: '0 auto', padding: '18px 14px 32px', boxSizing: 'border-box', color: '#111827' }}>
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
      <div><p style={{ margin: 0, color: '#2563EB', fontSize: 11, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase' }}>Work Social · Games</p><h1 style={{ margin: '5px 0 0', fontSize: 25, lineHeight: 1.2 }}>Games</h1></div>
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
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
        <span style={{ padding: '7px 10px', borderRadius: 999, background: '#EFF6FF', color: '#1D4ED8', fontSize: 11, fontWeight: 750 }}>2 Players</span>
        <span style={{ padding: '7px 10px', borderRadius: 999, background: '#EFF6FF', color: '#1D4ED8', fontSize: 11, fontWeight: 750 }}>4 Players · 2V2</span>
        <span style={{ padding: '7px 10px', borderRadius: 999, background: '#F3F4F6', color: '#4B5563', fontSize: 11, fontWeight: 750 }}>Power Mode</span>
      </div>
      <p style={{ margin: '16px 0 0', color: '#6B7280', fontSize: 12 }}>Game board and live matchmaking are the next implementation phase; no match or entry fee is available yet.</p>
    </section>
  </main>;
}
