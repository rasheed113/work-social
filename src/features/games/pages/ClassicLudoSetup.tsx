import { useState } from 'react';
import { PowerLudoPractice } from './PowerLudoPractice';
import { DEFAULT_LUDO_BET, LUDO_BET_OPTIONS, isValidLudoBet, CLASSIC_2V2_PLAYER_FEE, canJoinClassic2v2PaidMatch, type LudoMatchFormat, type LudoMode } from '../engine/powerLudoEngine';

const coins = (amount:number) => amount.toLocaleString('en-US');
type Props = { walletBalance:number; onBack:()=>void };

export function ClassicLudoSetup({ walletBalance, onBack }:Props) {
  const [mode,setMode]=useState<LudoMode>('four-player');
  const [format,setFormat]=useState<LudoMatchFormat>('team-2v2');
  const [bet,setBet]=useState<number>(DEFAULT_LUDO_BET);
  const [playing,setPlaying]=useState(false);
  const selected = mode==='two-player'?'2p':format==='team-2v2'?'2v2':'4p';
  const choose=(value:'2p'|'4p'|'2v2')=>{
    if(value==='2p'){setMode('two-player');setFormat('free-for-all');}
    else {setMode('four-player');setFormat(value==='2v2'?'team-2v2':'free-for-all');}
  };
  if(playing) return <main style={{width:'100%',maxWidth:760,margin:'0 auto',padding:'18px 14px 32px',boxSizing:'border-box',color:'#111827'}}>
    <button type="button" onClick={()=>setPlaying(false)} style={{minHeight:40,padding:'0 13px',border:'1px solid #D1D5DB',borderRadius:10,background:'#FFFFFF',color:'#1F2937',fontWeight:750,cursor:'pointer'}}>← Classic Setup</button>
    <PowerLudoPractice mode={mode} matchFormat={format} gameTitle="Classic Ludo" onExit={()=>setPlaying(false)}/>
  </main>;
  return <main style={{width:'100%',maxWidth:760,margin:'0 auto',padding:'18px 14px 32px',boxSizing:'border-box',color:'#111827'}}>
    <button type="button" onClick={onBack} style={{minHeight:40,padding:'0 13px',border:'1px solid #D1D5DB',borderRadius:10,background:'#FFFFFF',color:'#1F2937',fontWeight:750,cursor:'pointer'}}>← All Games</button>
    <header style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,margin:'16px 0'}}>
      <div><p style={{margin:0,color:'#2563EB',fontSize:11,fontWeight:800,letterSpacing:'.12em'}}>WORK SOCIAL · GAMES</p><h1 style={{margin:'5px 0 0',fontSize:25}}>Classic Ludo</h1></div>
      <div style={{padding:'9px 12px',border:'1px solid #FDE68A',borderRadius:14,background:'#FFFBEB',textAlign:'right'}}><span style={{display:'block',fontSize:10,fontWeight:800,color:'#92400E'}}>LUDO COINS</span><strong style={{fontSize:16,color:'#78350F'}}>{coins(walletBalance)} 🪙</strong></div>
    </header>
    <section style={{padding:18,border:'1px solid #E5E7EB',borderRadius:18,background:'#FFFFFF'}}>
      <h2 style={{margin:'0 0 12px',fontSize:16}}>1. Select game mode</h2>
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8}}>
        {([{id:'2p',label:'2P',detail:'1 vs 1'},{id:'4p',label:'4P',detail:'Free-for-All'},{id:'2v2',label:'2V2',detail:'Team Play'}] as const).map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>choose(item.id)} style={{minHeight:64,border:selected===item.id?'2px solid #2563EB':'1px solid #D1D5DB',borderRadius:10,background:selected===item.id?'#EFF6FF':'#FFFFFF',fontWeight:800,color:'#1F2937'}}><strong>{item.label}</strong><span style={{display:'block',fontSize:10,color:'#6B7280'}}>{item.detail}</span></button>)}
      </div>
      <h2 style={{margin:'20px 0 10px',fontSize:16}}>2. Select fixed bet</h2>
      <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8}}>
        {LUDO_BET_OPTIONS.map(amount=><button key={amount} type="button" aria-pressed={bet===amount} onClick={()=>setBet(amount)} style={{minHeight:48,border:bet===amount?'2px solid #2563EB':'1px solid #D1D5DB',borderRadius:10,background:bet===amount?'#EFF6FF':'#FFFFFF',fontWeight:800,color:'#1F2937'}}>{coins(amount)} 🪙{amount===DEFAULT_LUDO_BET?' · Default':''}</button>)}
      </div>
      {!isValidLudoBet(bet)&&<p role="alert" style={{color:'#B91C1C'}}>Invalid bet.</p>}
      {selected==='2v2'?<div style={{marginTop:16,padding:13,border:'1px solid #BFDBFE',borderRadius:12,background:'#EFF6FF',fontSize:13,color:'#1E3A8A',lineHeight:1.6}}>
        <strong>2V2 team payout rules</strong>
        <div>Winning teammate 1: +25,000 coins</div><div>Winning teammate 2: +25,000 coins</div>
        <div>Losing player 1: −{coins(CLASSIC_2V2_PLAYER_FEE)} coins</div><div>Losing player 2: −{coins(CLASSIC_2V2_PLAYER_FEE)} coins</div>
        <div style={{marginTop:6}}>No kill bonus in 2V2. Minimum paid-match balance: {coins(CLASSIC_2V2_PLAYER_FEE)} coins per player. Your current wallet {canJoinClassic2v2PaidMatch(walletBalance)?'meets':'does not meet'} this minimum; all four players are checked by the server before a paid match.</div>
      </div>:<div style={{marginTop:16,padding:13,border:'1px solid #E5E7EB',borderRadius:12,background:'#F8F9FA',fontSize:13,lineHeight:1.7,color:'#374151'}}>
        <strong>Free-for-All rewards</strong><div>Each kill adds 10,000 coins to the pot.</div><div>1st: accumulated pot · 2nd: 50,000 coins{mode==='four-player'?' · 3rd: 25,000 coins':''}</div>
      </div>}
      <div style={{marginTop:16,padding:12,border:'1px solid #FDE68A',borderRadius:10,background:'#FFFBEB',fontSize:12,color:'#92400E',lineHeight:1.55}}>
        This playable build is local bot practice only. It does not charge the selected bet or execute the 2V2 wallet payout. Paid matches require online matchmaking and server-authoritative settlement; no coins will be moved in practice.
      </div>
      <button type="button" disabled={!isValidLudoBet(bet)} onClick={()=>setPlaying(true)} style={{width:'100%',minHeight:48,marginTop:16,border:0,borderRadius:10,background:'#2563EB',color:'#FFFFFF',fontWeight:850,fontSize:14}}>Play Classic {selected.toUpperCase()} Practice</button>
    </section>
  </main>;
}
