import { X,CheckCircle2,Circle,Coins } from "lucide-react";
import { useGameStore } from "../store/gameStore";
export default function Missions({onClose}:{onClose:()=>void}) {
 const missions=useGameStore(s=>s.missions),complete=useGameStore(s=>s.completeMission);
 return <div className="modal-backdrop" onClick={onClose}><section className="missions-modal" onClick={e=>e.stopPropagation()}>
 <div className="modal-head"><div><small>YOUR PROGRESS</small><h2>MISSION BOARD</h2></div><button className="icon-button" onClick={onClose}><X/></button></div>
 {missions.map(m=><article className={`mission ${m.done?"completed":""}`} key={m.id}><div className="mission-icon">{m.done?<CheckCircle2/>:<Circle/>}</div><div className="mission-copy"><b>{m.title}</b><p>{m.description}</p><small><Coins size={12}/> {m.reward} COINS · {m.xp} XP</small></div><button disabled={m.done} className="claim-button" onClick={()=>complete(m.id)}>{m.done?"DONE":"CLAIM"}</button></article>)}
 <p className="modal-foot">Missions are prototype objectives. More gameplay systems will be added in future builds.</p></section></div>;
}