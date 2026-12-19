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
  type LudoMode,
  type LudoMatchFormat,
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
const HOME: Record<LudoColor, [number,number]> = { green:[2.5,11.5], red:[11.5,2.5], blue:[11.5,11.5], yellow:[2.5,2.5] };
const START: Record<LudoColor, number> = { green:13, blue:26, red:39, yellow:0 };
// Keep the board animation aligned with the engine: every color moves counter-clockwise.
const DIRECTION: Record<LudoColor, number> = { green:-1, blue:-1, red:-1, yellow:-1 };
const xy = (cell:number):[number,number] => [40 + TRACK[cell][0]*37.14,40 + TRACK[cell][1]*37.14];

function tokenPosition(color:LudoColor, progress:number, tokenId:number):[number,number] {
  const [hx,hy]=HOME[color];
  if(progress < 0) return [40+hx*37.14+(tokenId%2?17:-17),40+hy*37.14+(tokenId>1?17:-17)];
  if(progress === FINISHED_PROGRESS) return [300+(tokenId%2?8:-8),300+(tokenId>1?8:-8)];
  if(progress < 52) return xy((START[color]+DIRECTION[color]*progress+52*2)%52);
  const lane=progress-52;
  const lanes:Record<LudoColor,Array<[number,number]>>={
    green:[[4,8],[5,8],[6,8],[7,8],[8,8],[7,7]],
    blue:[[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
    red:[[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
    yellow:[[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
  };
  const [x,y]=lanes[color][lane];
  return [40+x*37.14,40+y*37.14];
}

const DICE_PIPS: Record<number, number[]> = { 1:[5], 2:[1,9], 3:[1,5,9], 4:[1,3,7,9], 5:[1,3,5,7,9], 6:[1,3,4,6,7,9] };

function DiceFace({ value, rolling, disabled, onClick }: { value:number; rolling:boolean; disabled:boolean; onClick:()=>void }) {
  const faces = [value, 7-value, value===6?2:value+1, value===1?5:value-1, value===4?3:4, value===3?4:3];
  const face = (n:number, className:string) => <span className={'ludo-die-face '+className}>{Array.from({length:9},(_,i)=><i key={i} style={{opacity:DICE_PIPS[n]?.includes(i+1)?1:0}} />)}</span>;
  return <button type="button" onClick={onClick} disabled={disabled} aria-label={disabled ? 'Dice result '+value : 'Roll dice'} style={{width:94,height:94,flex:'0 0 94px',display:'grid',placeItems:'center',border:0,borderRadius:18,background:'radial-gradient(ellipse at 50% 78%,rgba(15,23,42,.2),transparent 58%)',cursor:disabled?'default':'pointer',touchAction:'manipulation',WebkitTapHighlightColor:'transparent',perspective:500}}>
    <span className={rolling?'ludo-die-cube ludo-die-tumbling':'ludo-die-cube'} key={rolling?'rolling':'settled'}>
      {face(faces[0],'ludo-die-front')}{face(faces[1],'ludo-die-back')}{face(faces[2],'ludo-die-right')}{face(faces[3],'ludo-die-left')}{face(faces[4],'ludo-die-top')}{face(faces[5],'ludo-die-bottom')}
    </span>
    <style>{`
      .ludo-die-cube{position:relative;width:62px;height:62px;display:block;transform-style:preserve-3d;transform:rotateX(-8deg) rotateY(-12deg);filter:drop-shadow(0 9px 5px rgba(15,23,42,.28))}
      .ludo-die-face{position:absolute;inset:0;box-sizing:border-box;border:1px solid #D1D5DB;border-radius:11px;background:linear-gradient(145deg,#FFFFFF 0%,#F5F6F8 56%,#D9DEE7 100%);box-shadow:inset 2px 2px 4px #FFFFFF,inset -3px -4px 7px rgba(100,116,139,.22);display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:8px;gap:2px;backface-visibility:hidden}
      .ludo-die-face i{width:100%;height:100%;max-width:9px;max-height:9px;place-self:center;border-radius:50%;background:radial-gradient(circle at 32% 28%,#475569 0%,#111827 58%,#020617 100%);box-shadow:inset 0 1px 2px rgba(0,0,0,.8),0 1px 0 rgba(255,255,255,.9)}
      .ludo-die-front{transform:translateZ(31px)}
      .ludo-die-back{transform:rotateY(180deg) translateZ(31px)}
      .ludo-die-right{transform:rotateY(90deg) translateZ(31px)}
      .ludo-die-left{transform:rotateY(-90deg) translateZ(31px)}
      .ludo-die-top{transform:rotateX(90deg) translateZ(31px)}
      .ludo-die-bottom{transform:rotateX(-90deg) translateZ(31px)}
      .ludo-die-tumbling{animation:ludo-die-real-roll .92s cubic-bezier(.18,.72,.22,1) both}
      @keyframes ludo-die-real-roll{
        0%{transform:translate3d(0,0,0) rotateX(-8deg) rotateY(-12deg) rotateZ(0)}
        13%{transform:translate3d(-10px,-18px,12px) rotateX(72deg) rotateY(48deg) rotateZ(-14deg)}
        29%{transform:translate3d(12px,-8px,8px) rotateX(188deg) rotateY(126deg) rotateZ(18deg)}
        46%{transform:translate3d(-7px,-15px,14px) rotateX(286deg) rotateY(238deg) rotateZ(-9deg)}
        63%{transform:translate3d(8px,-4px,5px) rotateX(382deg) rotateY(318deg) rotateZ(12deg)}
        78%{transform:translate3d(-3px,-7px,3px) rotateX(438deg) rotateY(354deg) rotateZ(-5deg)}
        90%{transform:translate3d(1px,2px,0) rotateX(352deg) rotateY(360deg) rotateZ(1deg)}
        100%{transform:translate3d(0,0,0) rotateX(352deg) rotateY(360deg) rotateZ(0)}
      }
      @media(prefers-reduced-motion:reduce){.ludo-die-tumbling{animation-duration:.01ms}}
    `}</style>
  </button>;
}

type Props = { mode:LudoMode; matchFormat:LudoMatchFormat; onExit:()=>void; gameTitle?: string };

export function PowerLudoPractice({ mode, matchFormat, onExit, gameTitle = 'Power Ludo' }: Props) {
  const playerIds = mode === 'two-player' ? ['You','Bot 2'] : ['You','Bot 2','Bot 3','Bot 4'];
  const [game,setGame]=useState<LudoState>(()=>createLudoGame(mode,playerIds,matchFormat));
  const [message,setMessage]=useState('Your turn. Roll the dice.');
  const [busy,setBusy]=useState(false);
  const [diceRolling,setDiceRolling]=useState(false);
  const [pendingBotMove,setPendingBotMove]=useState(false);
  const [shownDice,setShownDice]=useState(1);
  const current=game.players[game.currentPlayer];
  const humanTurn=current.id==='You';
  const legal=useMemo(()=>game.phase==='move'&&game.dice!==null?legalTokenIds(game,game.dice):[],[game]);
  const allTokens=game.players.flatMap(player=>player.tokens.map(token=>({player,token})));
  const modeLabel = matchFormat === 'team-2v2' ? '2V2 Team Practice' : mode === 'two-player' ? '2P Practice' : '4P Free-for-All Practice';

  useEffect(()=>{
    if(humanTurn||game.phase!=='roll') return;
    setBusy(true);
    const timer=window.setTimeout(()=>{
      try {
        const rolled=rollDice(game);
        if(rolled.lastDice!==null){ setShownDice(rolled.lastDice); setDiceRolling(true); }
        if(rolled.phase==='move'&&rolled.dice!==null){
          setGame(rolled);
          setDiceRolling(true);
          setPendingBotMove(true);
          setMessage(current.id+' rolled '+rolled.dice+'…');
        } else { setGame(rolled); setMessage(rolled.lastAction); }
      } catch { setMessage('Bot turn could not be completed.'); }
      setBusy(false);
    },700);
    return ()=>window.clearTimeout(timer);
  },[game,humanTurn,current.id]);

  useEffect(()=>{
    if(!diceRolling) return;
    const timer=window.setTimeout(()=>setDiceRolling(false),850);
    return ()=>window.clearTimeout(timer);
  },[diceRolling,shownDice]);

  useEffect(()=>{
    if(!pendingBotMove||diceRolling||game.phase!=='move'||game.dice===null) return;
    const choice=chooseBotMove(game);
    if(choice){
      const moved=moveToken(game,choice.tokenId);
      setGame(moved.state);
      setMessage(current.id+' rolled '+game.dice+' and chose '+choice.reason+'.');
    } else setMessage(current.id+' rolled '+game.dice+'.');
    setPendingBotMove(false);
    setBusy(false);
  },[pendingBotMove,diceRolling,game,current.id]);

  const roll=()=>{
    if(!humanTurn||game.phase!=='roll'||busy) return;
    try {
      const next=rollDice(game);
      if(next.lastDice!==null){ setShownDice(next.lastDice); setDiceRolling(true); }
      setGame(next);
      setMessage(next.phase==='move'?'You rolled '+next.dice+'. Select one of the highlighted tokens.':next.lastAction);
    } catch { setMessage('Dice roll unavailable.'); }
  };
  const selectToken=(tokenId:number)=>{
    if(!humanTurn||diceRolling||!legal.includes(tokenId)) return;
    try {
      const result=moveToken(game,tokenId);
      setGame(result.state);
      setMessage(result.captured.length?'You captured an opponent token!':result.extraTurn?'Extra turn — roll again.':result.state.phase==='finished'?'You won the match!':result.state.winner?'Your team won!':'Token moved.');
    } catch { setMessage('That token cannot move.'); }
  };

  return <section style={{marginTop:18,padding:14,border:'1px solid #DBEAFE',borderRadius:16,background:'#F8FAFF'}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginBottom:10}}>
      <div><strong style={{fontSize:16}}>{gameTitle} · {modeLabel}</strong><p style={{margin:'3px 0 0',fontSize:11,color:'#64748B'}}>You vs {mode==='two-player'?'1 bot':'3 bots'} · No coins used</p></div>
      <button type="button" onClick={onExit} style={{border:'1px solid #D1D5DB',borderRadius:8,padding:'8px 11px',background:'#fff',fontWeight:700}}>Exit</button>
    </div>
    <div style={{display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:8,marginBottom:10}}>
      {game.players.map((p,index)=><div key={p.id} style={{display:'flex',alignItems:'center',gap:6,fontSize:11,fontWeight:800,color:COLORS[p.color]}}><span style={{width:9,height:9,borderRadius:99,background:COLORS[p.color]}}/>{p.id}{game.currentPlayer===index?' · Turn':''}{matchFormat==='team-2v2'?' · Team '+p.team:''}</div>)}
    </div>
    <svg viewBox="0 0 600 600" role="img" aria-label={modeLabel+' board'} style={{display:'block',width:'100%',maxWidth:560,margin:'0 auto',borderRadius:12,background:'#F1F5F9',border:'1px solid #CBD5E1'}}>
      <rect x="20" y="20" width="224" height="224" rx="20" fill="#FEF9C3"/><rect x="356" y="20" width="224" height="224" rx="20" fill="#FEE2E2"/>
      <rect x="356" y="356" width="224" height="224" rx="20" fill="#DBEAFE"/><rect x="20" y="356" width="224" height="224" rx="20" fill="#DCFCE7"/>
      {TRACK.map((_,i)=>{const [x,y]=xy(i);const safe=[0,8,13,21,26,34,39,47].includes(i);const startColor:Record<number,LudoColor>={0:'yellow',13:'green',26:'blue',39:'red'};const start=startColor[i];return <rect key={i} x={x-16} y={y-16} width="32" height="32" rx="5" fill={start?COLORS[start]:safe?'#E0E7FF':'#FFFFFF'} stroke={start?'#111827':'#CBD5E1'} strokeWidth={start?2.5:1.5}/>;})}
      <path d="M244 244 L356 244 L356 356 L244 356 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2"/>
      <path d="M244 244 L300 300 L244 356 Z" fill="#16A34A"/><path d="M244 244 L356 244 L300 300 Z" fill="#DC2626"/>
      <path d="M356 244 L356 356 L300 300 Z" fill="#2563EB"/><path d="M244 356 L356 356 L300 300 Z" fill="#EAB308"/>
      {game.players.map(p=>{const [hx,hy]=HOME[p.color];return <g key={p.id}><rect x={40+hx*37.14-55} y={40+hy*37.14-55} width="110" height="110" rx="16" fill="#FFFFFF" stroke={COLORS[p.color]} strokeWidth="4"/><text x={40+hx*37.14} y={40+hy*37.14-68} textAnchor="middle" fontSize="12" fontWeight="800" fill={COLORS[p.color]}>{p.id}</text></g>;})}
      {allTokens.map(({player,token})=>{const [x,y]=tokenPosition(player.color,token.progress,token.id);const selectable=humanTurn&&player.id==='You'&&legal.includes(token.id);return <g key={player.id+'-'+token.id} onClick={()=>selectToken(token.id)} style={{cursor:selectable?'pointer':'default'}}><circle cx={x} cy={y} r={selectable?14:11} fill={COLORS[player.color]} stroke={selectable?'#111827':'#FFFFFF'} strokeWidth={selectable?4:2}/><text x={x} y={y+4} textAnchor="middle" fontSize="10" fontWeight="900" fill={player.color==='yellow'?'#422006':'#FFFFFF'}>{token.id+1}</text></g>;})}
    </svg>
    <style>{`@keyframes ludo-dice-roll { 0%{transform:perspective(240px) translateY(0) rotateX(0) rotateY(0) rotateZ(0) scale(1)} 22%{transform:perspective(240px) translateY(-13px) rotateX(150deg) rotateY(95deg) rotateZ(75deg) scale(1.08)} 48%{transform:perspective(240px) translateY(3px) rotateX(310deg) rotateY(205deg) rotateZ(185deg) scale(.96)} 73%{transform:perspective(240px) translateY(-7px) rotateX(475deg) rotateY(320deg) rotateZ(285deg) scale(1.04)} 100%{transform:perspective(240px) translateY(0) rotateX(540deg) rotateY(360deg) rotateZ(360deg) scale(1)} }`}</style>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,marginTop:12}}>
      <div style={{fontSize:12,color:'#334155',fontWeight:700,flex:1}} aria-live="polite">{message}</div>
      <div style={{display:'flex',alignItems:'center',gap:10}}>
        <DiceFace value={game.dice ?? game.lastDice ?? shownDice} rolling={diceRolling} disabled={!humanTurn||game.phase!=='roll'||busy||diceRolling} onClick={roll}/>
        <span style={{fontSize:11,fontWeight:800,color:'#64748B'}}>{diceRolling?'Rolling…':game.dice!==null?'Result: '+game.dice:game.lastDice!==null?'Last roll: '+game.lastDice:busy?'Bot turn':'Your dice'}</span>
      </div>
    </div>
    {game.phase==='move'&&humanTurn&&<p style={{margin:'9px 0 0',fontSize:11,color:'#1D4ED8'}}>Choose a highlighted token on the board to move it.</p>}
    <p style={{margin:'10px 0 0',fontSize:10,lineHeight:1.5,color:'#64748B'}}>Local practice only. Bots run in this browser and this board does not represent online multiplayer. No coins are deducted and no wallet transaction is created. Online matchmaking, server-authoritative dice and secure settlement are not enabled.</p>
  </section>;
}
