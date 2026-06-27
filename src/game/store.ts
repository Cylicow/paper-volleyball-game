import { create } from 'zustand';
import { GamePhase, Score } from '../types';

export interface CharacterConfig {
  id: string;
  name: string;
  skinColor: string;
  hairColor: string;
  jerseyColor: string;
  shortsColor: string;
  shoeColor: string;
  speedMultiplier: number;
  description: string;
}

export const CHARACTERS: CharacterConfig[] = [
  {
    id: 'coral_striker',
    name: 'Coral Striker',
    skinColor: '#f5cbb0',
    hairColor: '#3d2618',
    jerseyColor: '#f05d5e',
    shortsColor: '#1f3b4d',
    shoeColor: '#0f172a',
    speedMultiplier: 0.95,
    description: 'Balanced classroom legend. Excellent control and classic style.'
  },
  {
    id: 'mint_speedster',
    name: 'Mint Breeze',
    skinColor: '#ecd3c1',
    hairColor: '#fbbf24',
    jerseyColor: '#10b981',
    shortsColor: '#1e293b',
    shoeColor: '#dc2626',
    speedMultiplier: 1.05,
    description: 'Quick-stepping defensive expert. Moves slightly swifter.'
  },
  {
    id: 'cyber_heavy',
    name: 'Cyber Juggler',
    skinColor: '#ebd1bd',
    hairColor: '#4f46e5',
    jerseyColor: '#6366f1',
    shortsColor: '#475569',
    shoeColor: '#eab308',
    speedMultiplier: 0.82,
    description: 'Slower, heavy presence. Smashes feel highly powerful!'
  }
];

interface MatchStore {
  phase: GamePhase;
  score: Score;
  serveTurn: 'player' | 'ai';
  possession: 'player' | 'ai' | null;
  tossChoice: 'heads' | 'tails' | null;
  tossResult: 'heads' | 'tails' | null;
  tossWinner: 'player' | 'ai' | null;
  bestScore: number;
  matchesWon: number;
  lastPointWinner: 'player' | 'ai' | null;
  pointReason: string;
  showHowToPlay: boolean;
  swappedSides: boolean;

  // Character Select
  selectedCharacterId: string;

  // Timing Bar State
  timingBarActive: boolean;
  timingProgress: number; // 0 to 100
  timingFeedback: 'perfect' | 'good' | 'early' | 'late' | null;
  timingFeedbackTimer: number;

  setPhase: (phase: GamePhase) => void;
  setShowHowToPlay: (show: boolean) => void;
  chooseToss: (choice: 'heads' | 'tails') => void;
  awardPoint: (winner: 'player' | 'ai', reason: string) => void;
  startMatch: () => void;
  resetMatch: () => void;
  setServeTurn: (turn: 'player' | 'ai') => void;
  setPossession: (possession: 'player' | 'ai' | null) => void;

  setSelectedCharacterId: (id: string) => void;

  setTimingBarActive: (active: boolean) => void;
  setTimingProgress: (progress: number) => void;
  setTimingFeedback: (feedback: 'perfect' | 'good' | 'early' | 'late' | null) => void;
  setTimingFeedbackTimer: (timer: number) => void;
}

// Helper to get local storage safe
const getLocal = (key: string, def: number): number => {
  if (typeof window === 'undefined') return def;
  const val = localStorage.getItem(key);
  return val ? parseInt(val, 10) : def;
};

const setLocal = (key: string, val: number) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(key, val.toString());
  }
};

export const useMatchStore = create<MatchStore>((set, get) => ({
  phase: 'menu',
  score: { player: 0, ai: 0 },
  serveTurn: 'player',
  possession: null,
  tossChoice: null,
  tossResult: null,
  tossWinner: null,
  bestScore: getLocal('pv:best', 0),
  matchesWon: getLocal('pv:wins', 0),
  lastPointWinner: null,
  pointReason: '',
  showHowToPlay: false,
  swappedSides: false,

  // Initial Character Select
  selectedCharacterId: 'coral_striker',

  // Initial Timing Bar state
  timingBarActive: false,
  timingProgress: 0,
  timingFeedback: null,
  timingFeedbackTimer: 0,

  setPhase: (phase) => set({ phase }),
  setShowHowToPlay: (showHowToPlay) => set({ showHowToPlay }),

  chooseToss: (choice) => {
    const result = Math.random() > 0.5 ? 'heads' : 'tails';
    const winner = choice === result ? 'player' : 'ai';
    set({
      tossChoice: choice,
      tossResult: result,
      tossWinner: winner,
      serveTurn: winner,
    });
  },

  awardPoint: (winner, reason) => {
    const currentScore = get().score;
    const newScore = {
      ...currentScore,
      [winner]: currentScore[winner] + 1,
    };

    // Swap sides check: when either party reaches 6 points, swappedSides becomes true!
    const eitherReaches6 = newScore.player >= 6 || newScore.ai >= 6;
    const shouldBeSwapped = eitherReaches6;
    const wasAlreadySwapped = get().swappedSides;
    const justSwapped = shouldBeSwapped && !wasAlreadySwapped;

    let finalReason = reason;
    if (justSwapped) {
      finalReason = `${reason} (Teams have reached 6 points! SWITCHING SIDES!)`;
    }

    set({
      score: newScore,
      lastPointWinner: winner,
      pointReason: finalReason,
      possession: null,
      swappedSides: shouldBeSwapped,
    });

    if (newScore[winner] >= 11) {
      // Game over
      const isPlayerWinner = winner === 'player';
      if (isPlayerWinner) {
        const currentWins = get().matchesWon + 1;
        setLocal('pv:wins', currentWins);
        set({ matchesWon: currentWins });
      }

      const diff = newScore.player - newScore.ai;
      const currentBest = get().bestScore;
      if (isPlayerWinner && diff > currentBest) {
        setLocal('pv:best', diff);
        set({ bestScore: diff });
      }

      set({ phase: 'over' });
    } else {
      // Set who serves next (usually the team that won the point serves next in volleyball!)
      set({
        serveTurn: winner,
        phase: 'serve',
      });
    }
  },

  startMatch: () => {
    set({
      score: { player: 0, ai: 0 },
      phase: 'toss',
      tossChoice: null,
      tossResult: null,
      tossWinner: null,
      lastPointWinner: null,
      pointReason: '',
      swappedSides: false,
      timingBarActive: false,
      timingProgress: 0,
      timingFeedback: null,
      timingFeedbackTimer: 0,
    });
  },

  resetMatch: () => {
    set({
      score: { player: 0, ai: 0 },
      phase: 'menu',
      tossChoice: null,
      tossResult: null,
      tossWinner: null,
      lastPointWinner: null,
      pointReason: '',
      swappedSides: false,
      timingBarActive: false,
      timingProgress: 0,
      timingFeedback: null,
      timingFeedbackTimer: 0,
    });
  },

  setServeTurn: (serveTurn) => set({ serveTurn }),
  setPossession: (possession) => set({ possession }),

  setSelectedCharacterId: (selectedCharacterId) => set({ selectedCharacterId }),

  setTimingBarActive: (timingBarActive) => set({ timingBarActive }),
  setTimingProgress: (timingProgress) => set({ timingProgress }),
  setTimingFeedback: (timingFeedback) => set({ timingFeedback }),
  setTimingFeedbackTimer: (timingFeedbackTimer) => set({ timingFeedbackTimer }),
}));
