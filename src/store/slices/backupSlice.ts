import {
  DEFAULT_BOARD_TOKENS,
  INITIAL_DEFENSES,
  INITIAL_MATCH_LOGS,
  INITIAL_PLAYERS,
  INITIAL_SCOUTING,
  INITIAL_TACTICAL_CARDS,
} from '../../data/seedData';
import { resolveCourtTokens } from '../../domain/courtTokens';
import { INITIAL_SEQUENCES } from '../../domain/initialSequences';
import { parseBackup } from '../../lib/backupValidation';
import type { CuervosSliceCreator } from '../storeTypes';

export interface BackupSlice {
  clearDemoRosterAndLogs: () => void;
  exportDatabaseJson: () => string;
  importDatabaseJson: (jsonString: string) => boolean;
  resetToSeedData: () => void;
}

export const createBackupSlice: CuervosSliceCreator<BackupSlice> = (set, get) => ({
  clearDemoRosterAndLogs: () => {
    set({
      matchLogs: [],
      scoutingCards: [],
      players: [],
      tokens: DEFAULT_BOARD_TOKENS.map((t) => ({ ...t, playerId: undefined, fouls: 0 })),
      drawings: [],
    });
  },

  exportDatabaseJson: () => {
    const state = get();
    const exportData = {
      app: 'CuervosApp',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      data: {
        players: state.players,
        tokens: state.tokens,
        drawings: state.drawings,
        sequences: state.sequences,
        tacticalCards: state.tacticalCards,
        matchLogs: state.matchLogs,
        scoutingCards: state.scoutingCards,
      },
    };
    return JSON.stringify(exportData, null, 2);
  },

  importDatabaseJson: (jsonString) => {
    const data = parseBackup(jsonString);
    if (!data) {
      return false;
    }

    const current = get();
    const nextSequences = data.sequences ?? current.sequences;
    const hasActiveSequence =
      current.activeSequenceId !== null &&
      nextSequences.some((seq) => seq.id === current.activeSequenceId);
    const nextActiveSequenceId = hasActiveSequence
      ? current.activeSequenceId
      : (nextSequences[0]?.id ?? null);

    set({
      players: data.players,
      tokens: data.tokens,
      drawings: data.drawings ?? [],
      sequences: nextSequences,
      tacticalCards: data.tacticalCards ?? current.tacticalCards,
      matchLogs: data.matchLogs ?? current.matchLogs,
      scoutingCards: data.scoutingCards ?? current.scoutingCards,
      isPlayingSequence: false,
      selectedPlayerId: null,
      activeSequenceId: nextActiveSequenceId,
      activeSequenceFrameIndex: 0,
    });
    return true;
  },

  resetToSeedData: () => {
    set({
      players: INITIAL_PLAYERS,
      tokens: resolveCourtTokens(DEFAULT_BOARD_TOKENS, INITIAL_PLAYERS),
      drawings: [],
      formations: INITIAL_DEFENSES,
      activeFormationId: '2-1-2',
      currentStepIndex: 0,
      sequences: INITIAL_SEQUENCES,
      activeSequenceId: 'play-pick-and-roll',
      activeSequenceFrameIndex: 0,
      isPlayingSequence: false,
      simulationSpeed: 1,
      tacticalCards: INITIAL_TACTICAL_CARDS,
      matchLogs: INITIAL_MATCH_LOGS,
      scoutingCards: INITIAL_SCOUTING,
    });
  },
});
