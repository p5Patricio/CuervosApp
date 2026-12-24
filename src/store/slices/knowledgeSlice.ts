import {
  INITIAL_MATCH_LOGS,
  INITIAL_SCOUTING,
  INITIAL_TACTICAL_CARDS,
} from '../../data/seedData';
import type { MatchRecord, RivalScoutingCard, TacticalCard } from '../../types';
import type { CuervosSliceCreator } from '../storeTypes';

export interface KnowledgeSlice {
  tacticalCards: TacticalCard[];
  matchLogs: MatchRecord[];
  scoutingCards: RivalScoutingCard[];
  addTacticalCard: (card: Omit<TacticalCard, 'id'>) => void;
  updateTacticalCard: (id: string, updates: Partial<TacticalCard>) => void;
  deleteTacticalCard: (id: string) => void;
  addMatchLog: (log: Omit<MatchRecord, 'id'>) => void;
  updateMatchLog: (id: string, updates: Partial<MatchRecord>) => void;
  deleteMatchLog: (id: string) => void;
  addScoutingCard: (card: Omit<RivalScoutingCard, 'id'>) => void;
  updateScoutingCard: (id: string, updates: Partial<RivalScoutingCard>) => void;
  deleteScoutingCard: (id: string) => void;
}

export const createKnowledgeSlice: CuervosSliceCreator<KnowledgeSlice> = (set) => ({
  tacticalCards: INITIAL_TACTICAL_CARDS,
  matchLogs: INITIAL_MATCH_LOGS,
  scoutingCards: INITIAL_SCOUTING,

  addTacticalCard: (card) =>
    set((state) => ({
      tacticalCards: [...state.tacticalCards, { ...card, id: `card-${Date.now()}` }],
    })),

  updateTacticalCard: (id, updates) =>
    set((state) => ({
      tacticalCards: state.tacticalCards.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    })),

  deleteTacticalCard: (id) =>
    set((state) => ({
      tacticalCards: state.tacticalCards.filter((c) => c.id !== id),
    })),

  addMatchLog: (log) =>
    set((state) => ({
      matchLogs: [{ ...log, id: `match-${Date.now()}` }, ...state.matchLogs],
    })),

  updateMatchLog: (id, updates) =>
    set((state) => ({
      matchLogs: state.matchLogs.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    })),

  deleteMatchLog: (id) =>
    set((state) => ({
      matchLogs: state.matchLogs.filter((m) => m.id !== id),
    })),

  addScoutingCard: (card) =>
    set((state) => ({
      scoutingCards: [...state.scoutingCards, { ...card, id: `scout-${Date.now()}` }],
    })),

  updateScoutingCard: (id, updates) =>
    set((state) => ({
      scoutingCards: state.scoutingCards.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    })),

  deleteScoutingCard: (id) =>
    set((state) => ({
      scoutingCards: state.scoutingCards.filter((s) => s.id !== id),
    })),
});
