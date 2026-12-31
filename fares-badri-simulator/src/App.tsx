import { useState } from "react";
import { useGameStore } from "./store/gameStore";
import GameCanvas from "./game/GameCanvas";
import HUD from "./components/HUD";
import Missions from "./components/Missions";
import MobileControls from "./components/MobileControls";
export default function App() {
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [mobileMove, setMobileMove] = useState({ x: 0, y: 0 });
  const reset = useGameStore((s) => s.reset);
  const setNotice = useGameStore((s) => s.setNotice);
  return <main className="game-shell">
    <GameCanvas mobileMove={mobileMove}/>
    <HUD onMissions={() => setMissionsOpen(true)} onReset={() => {
      if (window.confirm("Reset your local save and start a new game?")) reset();
    }}/>
    <div className="crosshair"><i/><i/></div>
    <div className="world-label"><span>01</span> CITY CENTER <small>AMMAN / JORDAN</small></div>
    <MobileControls onMove={setMobileMove}/>
    <button className="interact-button" onClick={() => setNotice("Nothing nearby yet. Explore the city to discover new activities.")}>INTERACT</button>
    {missionsOpen && <Missions onClose={() => setMissionsOpen(false)}/>}
    <div className="build-tag">EARLY ACCESS <b>V0.1.0</b></div>
  </main>;
}