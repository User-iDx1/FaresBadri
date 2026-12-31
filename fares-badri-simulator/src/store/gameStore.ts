import { create } from "zustand";
import type { GameStats, Mission } from "../types";

const initialStats: GameStats = { cash: 250, followers: 12, reputation: 5, energy: 100, level: 1, xp: 0, day: 1 };
const initialMissions: Mission[] = [
  { id: "explore", title: "Explore the city", description: "Walk at least 12 metres from your starting point.", reward: 100, xp: 25, done: false },
  { id: "creator", title: "Start your creator journey", description: "Reach 25 followers by creating content.", reward: 150, xp: 40, done: false },
  { id: "upgrade", title: "Build your future", description: "Earn 500 coins before claiming this reward.", reward: 200, xp: 50, done: false }
];
const SAVE_KEY = "fares-sim-save-v2";

type SaveData = { stats: GameStats; missions: Mission[] };
type GameStore = {
  stats: GameStats;
  missions: Mission[];
  notice: string;
  addCash: (n: number) => void;
  addFollowers: (n: number) => void;
  addXP: (n: number) => void;
  spendEnergy: (n: number) => void;
  completeMission: (id: string) => void;
  recordExplore: () => void;
  performActivity: () => void;
  rest: () => void;
  setNotice: (s: string) => void;
  reset: () => void;
};

function loadSave(): SaveData {
  if (typeof window === "undefined") return { stats: initialStats, missions: initialMissions };
  try {
    const raw = window.localStorage.getItem(SAVE_KEY) || window.localStorage.getItem("fares-sim-save-v1");
    if (!raw) return { stats: initialStats, missions: initialMissions };
    const parsed = JSON.parse(raw) as Partial<SaveData> & Partial<GameStats>;
    const stats = parsed.stats ? { ...initialStats, ...parsed.stats } : { ...initialStats, ...parsed };
    const missions = Array.isArray(parsed.missions)
      ? initialMissions.map((mission) => ({ ...mission, done: parsed.missions!.some((saved) => saved.id === mission.id && saved.done) }))
      : initialMissions;
    return { stats, missions };
  } catch {
    return { stats: initialStats, missions: initialMissions };
  }
}
function addExperience(stats: GameStats, amount: number): GameStats {
  const total = stats.xp + amount;
  const levels = Math.floor(total / 100);
  return { ...stats, xp: total % 100, level: stats.level + levels };
}
function save(state: Pick<GameStore, "stats" | "missions">) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify({ stats: state.stats, missions: state.missions })); } catch { /* private mode or storage quota */ }
}
const loaded = loadSave();

export const useGameStore = create<GameStore>((set, get) => ({
  ...loaded,
  notice: "Welcome to Amman. Walk around, explore, and build your future.",
  addCash: (amount) => set((state) => ({ stats: { ...state.stats, cash: Math.max(0, state.stats.cash + amount) } })),
  addFollowers: (amount) => set((state) => ({ stats: { ...state.stats, followers: Math.max(0, state.stats.followers + amount) } })),
  addXP: (amount) => set((state) => ({ stats: addExperience(state.stats, amount) })),
  spendEnergy: (amount) => set((state) => ({ stats: { ...state.stats, energy: Math.max(0, state.stats.energy - amount) } })),
  completeMission: (id) => {
    const state = get();
    const mission = state.missions.find((item) => item.id === id);
    if (!mission || mission.done) return;
    const eligible =
      (id === "explore" && false) ||
      (id === "creator" && state.stats.followers >= 25) ||
      (id === "upgrade" && state.stats.cash >= 500);
    if (!eligible) {
      set({ notice: id === "creator" ? "Create content until you reach 25 followers." : id === "upgrade" ? "You need at least 500 coins first." : "Keep exploring the city to complete this mission." });
      return;
    }
    set((current) => ({
      missions: current.missions.map((item) => item.id === id ? { ...item, done: true } : item),
      stats: addExperience({ ...current.stats, cash: current.stats.cash + mission.reward }, mission.xp),
      notice: `Mission complete: ${mission.title}. Rewards added!`
    }));
  },
  recordExplore: () => {
    const mission = get().missions.find((item) => item.id === "explore");
    if (!mission || mission.done) return;
    set((state) => ({
      missions: state.missions.map((item) => item.id === "explore" ? { ...item, done: true } : item),
      stats: addExperience({ ...state.stats, cash: state.stats.cash + mission.reward }, mission.xp),
      notice: "Exploration mission complete! You discovered Amman and earned 100 coins."
    }));
  },
  performActivity: () => {
    const { stats } = get();
    if (stats.energy < 15) {
      set({ notice: "You are exhausted. Tap REST to recover your energy." });
      return;
    }
    set((state) => ({
      stats: addExperience({ ...state.stats, cash: state.stats.cash + 75, followers: state.stats.followers + 4, reputation: Math.min(100, state.stats.reputation + 1), energy: state.stats.energy - 15 }, 20),
      notice: "Content created! +75 coins, +4 followers, +1 reputation and +20 XP."
    }));
  },
  rest: () => set((state) => ({
    stats: { ...state.stats, energy: Math.min(100, state.stats.energy + 35), day: state.stats.day + 1 },
    notice: "You rested and started a new day. Energy restored."
  })),
  setNotice: (notice) => set({ notice }),
  reset: () => {
    if (typeof window !== "undefined") {
      try { window.localStorage.removeItem(SAVE_KEY); window.localStorage.removeItem("fares-sim-save-v1"); } catch { /* storage unavailable */ }
    }
    set({ stats: initialStats, missions: initialMissions, notice: "A new life in Amman begins." });
  }
}));

useGameStore.subscribe((state) => save(state));
