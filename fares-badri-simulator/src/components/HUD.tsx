import { useGameStore } from "../store/gameStore";
import { Coins,Users,Star,Zap,Trophy,Compass,RotateCcw } from "lucide-react";
const money=(n:number)=>new Intl.NumberFormat("en-US").format(n);
export default function HUD({onMissions,onReset}:{onMissions:()=>void;onReset:()=>void}) {
 const stats=useGameStore(s=>s.stats),notice=useGameStore(s=>s.notice);
 return <><header className="topbar"><div className="brand"><span className="brand-mark">FB</span><div><strong>FARES BADRI</strong><small>3D LIFE SIMULATOR</small></div></div><div className="top-stats">
 <div className="stat"><Coins size={16}/><b>{money(stats.cash)}</b><small>COINS</small></div><div className="stat"><Users size={16}/><b>{money(stats.followers)}</b><small>FOLLOWERS</small></div><div className="stat"><Star size={16}/><b>{stats.reputation}</b><small>REP</small></div></div><button className="icon-button" onClick={onReset} title="Reset save"><RotateCcw size={17}/></button></header>
 <div className="left-panel"><div className="location"><Compass size={15}/> AMMAN DISTRICT <span>• LIVE</span></div><div className="level-line"><b>LVL {stats.level}</b><span>{stats.xp}/100 XP</span></div><div className="progress"><i style={{width:`${stats.xp}%`}}/></div><div className="energy"><Zap size={14}/> ENERGY <b>{stats.energy}%</b></div><div className="progress energy-bar"><i style={{width:`${stats.energy}%`}}/></div></div>
 <div className="notice"><span className="notice-dot"/>{notice}</div><button className="mission-button" onClick={onMissions}><Trophy size={17}/> MISSIONS</button><div className="controls-hint"><b>WASD</b> / ARROWS <span>MOVE</span><br/><b>DRAG</b> <span>ROTATE CAMERA</span></div></>;
}