import { X, CheckCircle2, Circle, Coins } from "lucide-react";
import { useGameStore } from "../store/gameStore";

export default function Missions({ onClose }: { onClose: () => void }) {
  const missions = useGameStore((state) => state.missions);
  const complete = useGameStore((state) => state.completeMission);
  const stats = useGameStore((state) => state.stats);

  const canClaim = (id: string) => {
    if (id === "creator") return stats.followers >= 25;
    if (id === "upgrade") return stats.cash >= 500;
    return false;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="missions-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div><small>YOUR PROGRESS · DAY {stats.day}</small><h2>MISSION BOARD</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close missions"><X /></button>
        </div>
        {missions.map((mission) => (
          <article className={`mission ${mission.done ? "completed" : ""}`} key={mission.id}>
            <div className="mission-icon">{mission.done ? <CheckCircle2 /> : <Circle />}</div>
            <div className="mission-copy">
              <b>{mission.title}</b>
              <p>{mission.description}</p>
              <small><Coins size={12} /> {mission.reward} COINS · {mission.xp} XP</small>
            </div>
            <button disabled={mission.done || !canClaim(mission.id)} className="claim-button" onClick={() => complete(mission.id)}>
              {mission.done ? "DONE" : mission.id === "explore" ? "WALK" : canClaim(mission.id) ? "CLAIM" : "LOCKED"}
            </button>
          </article>
        ))}
        <p className="modal-foot">Explore the district, create content, earn coins and claim rewards. Your progress is saved on this device.</p>
      </section>
    </div>
  );
}
