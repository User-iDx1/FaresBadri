import { create } from "zustand";
import type { GameStats, Mission } from "../types";
const initialStats: GameStats = { cash:250, followers:12, reputation:5, energy:100, level:1, xp:0, day:1 };
const initialMissions: Mission[] = [
 {id:"explore",title:"Explore the city",description:"Walk around and discover your new world.",reward:100,xp:25,done:false},
 {id:"creator",title:"Start your creator journey",description:"Reach 25 followers and build your first audience.",reward:150,xp:40,done:false},
 {id:"upgrade",title:"Build your future",description:"Save up 500 coins for your first upgrade.",reward:200,xp:50,done:false}
];
type GameStore = { stats:GameStats; missions:Mission[]; notice:string; addCash:(n:number)=>void; addFollowers:(n:number)=>void; addXP:(n:number)=>void; spendEnergy:(n:number)=>void; completeMission:(id:string)=>void; setNotice:(s:string)=>void; reset:()=>void };
function loadStats():GameStats { try { const raw=localStorage.getItem("fares-sim-save-v1"); return raw?{...initialStats,...JSON.parse(raw) as Partial<GameStats>}:initialStats; } catch { return initialStats; } }
export const useGameStore=create<GameStore>((set,get)=>({
 stats:loadStats(),missions:initialMissions,notice:"Welcome to your new life. Explore Amman.",
 addCash:(n)=>set(s=>({stats:{...s.stats,cash:Math.max(0,s.stats.cash+n)}})),
 addFollowers:(n)=>set(s=>({stats:{...s.stats,followers:s.stats.followers+n}})),
 addXP:(n)=>set(s=>{const xp=s.stats.xp+n;return {stats:{...s.stats,xp:xp%100,level:Math.floor(xp/100)+1}}}),
 spendEnergy:(n)=>set(s=>({stats:{...s.stats,energy:Math.max(0,s.stats.energy-n)}})),
 completeMission:(id)=>{const m=get().missions.find(x=>x.id===id);if(!m||m.done)return;set(s=>({missions:s.missions.map(x=>x.id===id?{...x,done:true}:x),stats:{...s.stats,cash:s.stats.cash+m.reward,xp:(s.stats.xp+m.xp)%100,level:s.stats.level+(s.stats.xp+m.xp>=100?1:0)}}));},
 setNotice:(notice)=>set({notice}),
 reset:()=>{localStorage.removeItem("fares-sim-save-v1");set({stats:initialStats,missions:initialMissions,notice:"New game started."});}
}));
useGameStore.subscribe(s=>{try{localStorage.setItem("fares-sim-save-v1",JSON.stringify(s.stats));}catch{/* storage unavailable */}});