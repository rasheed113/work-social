import { useEffect, useMemo, useState } from 'react';
import {
  absoluteTrackCell,
  createLudoGame,
  FINISHED_PROGRESS,
  legalTokenIds,
  moveToken,
  rollDice,
  type LudoState,
  type LudoColor,
} from '../engine/powerLudoEngine';
import { chooseBotMove } from '../engine/powerLudoBot';

const TRACK: Array<[number, number]> = [
  [6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
  [0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],
  [6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],
  [10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],
  [10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[7,1],
];
const COLORS: Record<LudoColor, string> = { green:'#16A34A', blue:'#2563EB', red:'#DC2626', yellow:'#EAB308' };
const HOME: Record<LudoColor, [number,number]> = { green:[2.5,2.5], blue:[11.5,2.5], red:[11.5,11.5], yellow:[2.5,11.5] };
const START: Record<LudoColor, number> = { green:0, blue:13, red:26, yellow:39 };
const xy = (cell:number):[number,number] => [40 + TRACK[cell][0]*37.14,40 + TRACK[cell][1]*37.14];

function tokenPosition(color:LudoColor, progress:number, tokenId:number):[number,number] {
  const [hx,hy]=HOME[color];
  if(progress < 0) return [40+hx*37.14+(tokenId%2?17:-17),40+hy*37.14+(tokenId>1?17:-17)];
  if(progress === FINISHED_PROGRESS) return [300+(tokenId%2?8:-8),300+(tokenId>1?8:-8)];
  if(progress < 52) return xy((START[color]+progress)%52);
  const lane=progress-52;
  const lanes:Record<LudoColor,Array<[number,number]>>={
    green:[[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
    blue:[[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
    red:[[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
    yellow:[[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
  };
  const [x,y]=lanes[color][lane];
  return [40+x*37.14,40+y*37.14];
}

export function PowerLudoPractice({ onExit }: { onExit:()=>void }) {
  const [game,setGame]=useState<LudoState>(()=>createLudoGame('two-player',['You','Bot']));
  const [message,setMessage]=useState('Your turn. Roll the dice.');
  const [busy,setBusy]=useState(false);
  const current=game.players[game.currentPlayer];
  const humanTurn=current.id==='You';
  const legal=useMemo(()=>game.phase==='move'&&game.dice!==null?legalTokenIds(game,game.dice):[],[game]);
  const allTokens=game.players.flatMap(player=>player.tokens.map(token=>({player,token})));

  useEffect(()=>{
    if(humanTurn||game.phase==='finished') return;
    setBusy(true);
    const timer=window.setTimeout(()=>{
      try {
        const rolled=rollDice(game);
        if(rolled.phase==='move'&&rolled.dice!==null){
          const choice=chooseBotMove(rolled);
          if(choice){
            const moved=moveToken(rolled,choice.tokenId);
            setGame(moved.state);
            setMessage('Bot rolled '+rolled.dice+' and chose '+choice.reason+'.');
          } else { setGame(rolled); setMessage('Bot rolled '+rolled.dice+'.'); }
        } else { setGame(rolled); setMessage(rolled.lastAction); }
      } catch { setMessage('Bot turn could not be completed.'); }
      setBusy(false);
    },850);
    return ()=>window.clearTimeout(timer);
  },[game,humanTurn]);

  const roll=()=>{
    if(!humanTurn||game.phase!=='roll'||busy) return;
    try {
      const next=rollDice(game);
      setGame(next);
      setMessage(next.phase==='move'?'You rolled '+next.dice+'. Select one of the highlighted tokens.':next.lastAction);
    } catch { setMessage('Dice roll unavailable.'); }
  };
  const selectToken=(tokenId:number)=>{
    if(!humanTurn||!legal.includes(tokenId)) return;
    try {
      const result=moveToken(game,tokenId);
      setGame(result.state);
      setMessage(result.captured.length?'You captured an opponent token!':result.extraTurn?'Extra turn — roll again.':result.state.phase==='finished'?'You won the match!':'Token moved.');
    } catch { setMessage('That token cannot move.'); }
  };

  return <section style={{marginTop:18,padding:14,border:'1px solid #DBEAFE',borderRadius:16,background:'#F8FAFF'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginBottom:10}}>
      <div><strong style={{fontSize:16}}>Power Ludo · Practice</strong><p style={{margin:'3px 0 0',fontSize:11,color:'#64748B'}}>You vs Bot · No coins used</p></div>
      <button type="button" onClick={onExit} style={{border:'1px solid #D1D5DB',borderRadius:8,padding:'8px 11px',background:'#fff',fontWeight:700}}>Exit</button>
    </div>
    <div style={{display:'flex',justifyContent:'space-between',gap:8,marginBottom:10}}>
      {game.players.map(p=><div key={p.id} style={{display:'flex',alignItems:'center',gap:6,fontSize:12,fontWeight:800,color:COLORS[p.color]}}><span style={{width:9,height:9,borderRadius:99,background:COLORS[p.color]}}/>{p.id}{game.currentPlayer===game.players.indexOf(p)?' · Turn':''}</div>)}
    </div>
    <svg viewBox="0 0 600 600" role="img" aria-label="Power Ludo board with green and red player tokens" style={{display:'block',width:'100%',maxWidth:560,margin:'0 auto',borderRadius:12,background:'#F1F5F9',border:'1px solid #CBD5E1'}}>
      <rect x="20" y="20" width="224" height="224" rx="20" fill="#DCFCE7"/><rect x="356" y="20" width="224" height="224" rx="20" fill="#DBEAFE"/>
      <rect x="356" y="356" width="224" height="224" rx="20" fill="#FEE2E2"/><rect x="20" y="356" width="224" height="224" rx="20" fill="#FEF9C3"/>
      {TRACK.map(([gx,gy],i)=>{const [x,y]=xy(i);const safe=[0,8,13,21,26,34,39,47].includes(i);return <rect key={i} x={x-16} y={y-16} width="32" height="32" rx="5" fill={safe?'#E0E7FF':'#FFFFFF'} stroke="#CBD5E1" strokeWidth="1.5"/>;})}
      <path d="M244 244 L356 244 L356 356 L244 356 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2"/>
      <path d="M244 244 L300 300 L244 356 Z" fill="#16A34A"/><path d="M244 244 L356 244 L300 300 Z" fill="#DC2626"/>
      <path d="M356 244 L356 356 L300 300 Z" fill="#2563EB"/><path d="M244 356 L356 356 L300 300 Z" fill="#EAB308"/>
      {game.players.map(p=>{const [hx,hy]=HOME[p.color];return <g key={p.id}><rect x={40+hx*37.14-55} y={40+hy*37.14-55} width="110" height="110" rx="16" fill="#FFFFFF" stroke={COLORS[p.color]} strokeWidth="4"/><text x={40+hx*37.14} y={40+hy*37.14-68} textAnchor="middle" fontSize="12" fontWeight="800" fill={COLORS[p.color]}>{p.id}</text></g>;})}
      {allTokens.map(({player,token})=>{const [x,y]=tokenPosition(player.color,token.progress,token.id);const selectable=humanTurn&&player.id==='You'&&legal.includes(token.id);return <g key={player.id+'-'+token.id} onClick={()=>selectToken(token.id)} style={{cursor:selectable?'pointer':'default'}}><circle cx={x} cy={y} r={selectable?14:11} fill={COLORS[player.color]} stroke={selectable?'#111827':'#FFFFFF'} strokeWidth={selectable?4:2}/><text x={x} y={y+4} textAnchor="middle" fontSize="10" fontWeight="900" fill={player.color==='yellow'?'#422006':'#FFFFFF'}>{token.id+1}</text></g>;})}
    </svg>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,marginTop:12}}>
      <div style={{fontSize:12,color:'#334155',fontWeight:700}} aria-live="polite">{message}</div>
      <button type="button" onClick={roll} disabled={!humanTurn||game.phase!=='roll'||busy||game.phase==='finished'} style={{minWidth:104,minHeight:46,border:0,borderRadius:10,background:!humanTurn||game.phase!=='roll'||busy?'#94A3B8':'#2563EB',color:'#fff',fontSize:15,fontWeight:900,cursor:!humanTurn||game.phase!=='roll'||busy?'not-allowed':'pointer'}}>{busy?'Bot…':game.phase==='finished'?'Finished':'🎲 Roll'}</button>
    </div>
    {game.phase==='move'&&humanTurn&&<p style={{margin:'9px 0 0',fontSize:11,color:'#1D4ED8'}}>Choose a highlighted token on the board to move it.</p>}
    <p style={{margin:'10px 0 0',fontSize:10,lineHeight:1.5,color:'#64748B'}}>Practice mode is local to this device. Online matchmaking, server-authoritative dice, multiplayer sync and coin settlement are not enabled yet.</p>
  </section>;
}
