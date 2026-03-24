import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { GameScenario, ScenarioOption } from '../data/gameScenarios';
import {
  Difficulty, DIFFICULTY_CONFIG, RandomEvent,
  selectScenario, processChoice, getRandomEvent, calculateGameScore, getGameXPReward,
} from '../utils/gameEngine';

export interface GameChoice {
  day: number;
  scenarioId: string;
  optionText: string;
  cost: number;
  isSmartChoice: boolean;
  xpEarned: number;
}

export interface GameSession {
  difficulty: Difficulty;
  startBalance: number;
  currentBalance: number;
  currentDay: number;
  currentScenario: GameScenario | null;
  pendingEvent: RandomEvent | null;
  choices: GameChoice[];
  usedScenarioIds: string[];
  usedEventIds: string[];
  timesNoToPeerPressure: number;
  smartChoices: number;
  totalChoices: number;
  totalXP: number;
  isOver: boolean;
  survived: boolean;
  showingConsequence: boolean;
  lastConsequence: string;
  lastXP: number;
}

interface GameState {
  session: GameSession | null;
  history: any[];
  loading: boolean;

  startGame: (difficulty: Difficulty) => void;
  makeChoice: (choice: ScenarioOption) => void;
  nextDay: () => void;
  dismissEvent: (accepted: boolean) => void;
  endGame: (userId?: string) => Promise<void>;
  loadHistory: (userId: string) => Promise<void>;
  resetGame: () => void;
}

function freshSession(difficulty: Difficulty): GameSession {
  const config = DIFFICULTY_CONFIG[difficulty];
  const firstScenario = selectScenario(1, new Set());
  return {
    difficulty,
    startBalance: config.startBalance,
    currentBalance: config.startBalance,
    currentDay: 1,
    currentScenario: firstScenario,
    pendingEvent: null,
    choices: [],
    usedScenarioIds: [firstScenario.id],
    usedEventIds: [],
    timesNoToPeerPressure: 0,
    smartChoices: 0,
    totalChoices: 0,
    totalXP: 0,
    isOver: false,
    survived: false,
    showingConsequence: false,
    lastConsequence: '',
    lastXP: 0,
  };
}

export const useGameStore = create<GameState>((set, get) => ({
  session: null,
  history: [],
  loading: false,

  startGame: (difficulty) => {
    set({ session: freshSession(difficulty) });
  },

  makeChoice: (choice) => {
    const { session } = get();
    if (!session || session.showingConsequence) return;

    const { newBalance, consequence, xpEarned, gameOver } = processChoice(
      choice, session.currentBalance, session.currentDay
    );

    // Count "no to peer pressure"
    const noPeerPressure =
      (session.currentScenario?.category === 'peer_pressure' && choice.cost === 0) ||
      (session.currentScenario?.category === 'social' && choice.cost === 0)
        ? 1 : 0;

    const newChoices: GameChoice[] = [
      ...session.choices,
      {
        day: session.currentDay,
        scenarioId: session.currentScenario?.id || '',
        optionText: choice.text,
        cost: choice.cost,
        isSmartChoice: choice.isSmartChoice,
        xpEarned,
      },
    ];

    set({
      session: {
        ...session,
        currentBalance: newBalance,
        showingConsequence: true,
        lastConsequence: consequence,
        lastXP: xpEarned,
        smartChoices: session.smartChoices + (choice.isSmartChoice ? 1 : 0),
        totalChoices: session.totalChoices + 1,
        totalXP: session.totalXP + xpEarned,
        timesNoToPeerPressure: session.timesNoToPeerPressure + noPeerPressure,
        choices: newChoices,
        isOver: gameOver,
        survived: false,
      },
    });
  },

  nextDay: () => {
    const { session } = get();
    if (!session) return;

    // If game is over (balance hit 0)
    if (session.isOver) return;

    const nextDay = session.currentDay + 1;

    // Won!
    if (nextDay > 30) {
      set({
        session: {
          ...session,
          showingConsequence: false,
          isOver: true,
          survived: true,
          currentDay: 30,
        },
      });
      return;
    }

    // Check for random event
    const usedEventIds = new Set(session.usedEventIds);
    const event = getRandomEvent(nextDay, usedEventIds);

    // Next scenario
    const usedScenarioIds = new Set(session.usedScenarioIds);
    const nextScenario = selectScenario(nextDay, usedScenarioIds);

    set({
      session: {
        ...session,
        currentDay: nextDay,
        currentScenario: nextScenario,
        pendingEvent: event,
        showingConsequence: false,
        lastConsequence: '',
        lastXP: 0,
        usedScenarioIds: [...session.usedScenarioIds, nextScenario.id],
        usedEventIds: event ? [...session.usedEventIds, event.id] : session.usedEventIds,
      },
    });
  },

  dismissEvent: (accepted) => {
    const { session } = get();
    if (!session?.pendingEvent) return;

    const balanceChange = accepted ? session.pendingEvent.amount : 0;
    const newBalance = Math.max(0, session.currentBalance + balanceChange);

    set({
      session: {
        ...session,
        currentBalance: newBalance,
        pendingEvent: null,
        isOver: newBalance <= 0,
      },
    });
  },

  endGame: async (userId) => {
    const { session } = get();
    if (!session || !userId) return;

    const score = calculateGameScore({
      dayssurvived: session.currentDay,
      finalBalance: session.currentBalance,
      timesNoToPeerPressure: session.timesNoToPeerPressure,
      smartChoices: session.smartChoices,
      totalChoices: session.totalChoices,
      totalXP: session.totalXP,
      survived: session.survived,
    });

    try {
      await supabase.from('game_sessions').insert([{
        user_id: userId,
        difficulty: session.difficulty,
        starting_amount: session.startBalance,
        ending_amount: session.currentBalance,
        days_survived: session.currentDay,
        score: score.grade,
        badges_earned: [],
        times_said_no: session.timesNoToPeerPressure,
        smart_choices: session.smartChoices,
        total_choices: session.totalChoices,
        choices: session.choices,
        played_at: new Date().toISOString(),
      }]);
    } catch (e) {
      console.warn('[gameStore] endGame save error:', e);
    }
  },

  loadHistory: async (userId) => {
    set({ loading: true });
    try {
      const { data } = await supabase
        .from('game_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('played_at', { ascending: false })
        .limit(10);
      set({ history: data || [], loading: false });
    } catch {
      set({ loading: false });
    }
  },

  resetGame: () => set({ session: null }),
}));
