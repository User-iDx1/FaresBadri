import { useRef, useState } from "react";
import { useGameStore } from "./store/gameStore";
import GameCanvas from "./game/GameCanvas";
import HUD from "./components/HUD";
import Missions from "./components/Missions";
import MobileControls from "./components/MobileControls";

export default function App() {
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [mobileMove, setMobileMove] = useState({ x: 0, y: 0 });
  const [hasExplored, setHasExplored] = useState(false);
  const startPosition = useRef<{ x: number; z: number } | null>(null);
  const reset = useGameStore((state) => state.reset);
  const recordExplore = useGameStore((state) => state.recordExplore);
  const performActivity = useGameStore((state) => state.performActivity);
  const rest = useGameStore((state) => state.rest);
  const energy = useGameStore((state) => state.stats.energy);

  const handlePosition = (x: number, z: number) => {
    if (!startPosition.current) startPosition.current = { x, z };
    const start = startPosition.current;
    if (!hasExplored && Math.hypot(x - start.x, z - start.z) >= 12) {
      setHasExplored(true);
      recordExplore();
    }
  };

  return (
    <main className="game-shell">
      <GameCanvas mobileMove={mobileMove} onPosition={handlePosition} />
      <HUD onMissions={() => setMissionsOpen(true)} onReset={() => {
        if (window.confirm("Reset your local save and start a new game?")) {
          startPosition.current = null;
          setHasExplored(false);
          reset();
        }
      }} />
      <div className="crosshair"><i /><i /></div>
      <div className="world-label"><span>01</span> CITY CENTER <small>AMMAN / JORDAN</small></div>
      <MobileControls onMove={setMobileMove} />
      <button className="interact-button" onClick={energy < 15 ? rest : performActivity}>
        {energy < 15 ? "REST +35 ENERGY" : "CREATE CONTENT"}
      </button>
      {missionsOpen && <Missions onClose={() => setMissionsOpen(false)} />}
      <div className="build-tag">EARLY ACCESS <b>V0.2.0</b></div>
    </main>
  );
}
