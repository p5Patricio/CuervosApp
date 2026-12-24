import { DEFAULT_BOARD_TOKENS, INITIAL_DEFENSES, INITIAL_PLAYERS } from '../../data/seedData';
import { mergeTokenPositions, resolveCourtTokens } from '../../domain/courtTokens';
import type {
  BoardToken,
  DefensiveFormation,
  DrawingPath,
  OpponentBadge,
} from '../../types';
import type { CuervosSliceCreator } from '../storeTypes';

export interface BoardSlice {
  tokens: BoardToken[];
  drawingMode: 'move' | 'draw';
  drawings: DrawingPath[];
  drawColor: string;
  drawWidth: number;
  activeFormationId: '2-1-2' | '1-3-1' | '3-2' | null;
  currentStepIndex: number;
  formations: DefensiveFormation[];
  isWeakSideFloatActive: boolean;
  setTokens: (tokens: BoardToken[]) => void;
  updateTokenPosition: (id: string, x: number, y: number) => void;
  updateOpponentBadge: (id: string, badge: OpponentBadge | null) => void;
  setDrawingMode: (mode: 'move' | 'draw') => void;
  setDrawColor: (color: string) => void;
  setDrawWidth: (width: number) => void;
  addDrawingPath: (path: DrawingPath) => void;
  clearDrawings: () => void;
  undoLastDrawing: () => void;
  resetTokensToDefault: () => void;
  loadFormation: (id: '2-1-2' | '1-3-1' | '3-2', stepIndex?: number) => void;
  setFormationStep: (stepIndex: number) => void;
}

export const createBoardSlice: CuervosSliceCreator<BoardSlice> = (set, get) => ({
  tokens: resolveCourtTokens(DEFAULT_BOARD_TOKENS, INITIAL_PLAYERS),
  drawingMode: 'move',
  drawings: [],
  drawColor: '#ED4B00',
  drawWidth: 3,
  activeFormationId: '2-1-2',
  currentStepIndex: 0,
  formations: INITIAL_DEFENSES,
  isWeakSideFloatActive: false,

  setTokens: (tokens) => set({ tokens }),

  updateTokenPosition: (id, x, y) =>
    set((state) => ({
      tokens: state.tokens.map((t) =>
        t.id === id ? { ...t, x: Math.max(5, Math.min(95, x)), y: Math.max(6, Math.min(93, y)) } : t
      ),
    })),

  updateOpponentBadge: (id, badge) =>
    set((state) => ({
      tokens: state.tokens.map((t) => (t.id === id ? { ...t, badge } : t)),
    })),

  setDrawingMode: (drawingMode) => set({ drawingMode }),
  setDrawColor: (drawColor) => set({ drawColor }),
  setDrawWidth: (drawWidth) => set({ drawWidth }),

  addDrawingPath: (path) =>
    set((state) => ({
      drawings: [...state.drawings, path],
    })),

  clearDrawings: () => set({ drawings: [] }),

  undoLastDrawing: () =>
    set((state) => ({
      drawings: state.drawings.slice(0, -1),
    })),

  resetTokensToDefault: () =>
    set((state) => ({
      tokens: mergeTokenPositions(state.tokens, DEFAULT_BOARD_TOKENS),
      activeFormationId: null,
      currentStepIndex: 0,
      isWeakSideFloatActive: false,
    })),

  loadFormation: (id, stepIndex = 0) => {
    const { formations, tokens, players } = get();
    const formation =
      formations.find((f) => f.id === id) || INITIAL_DEFENSES.find((f) => f.id === id);
    if (!formation) return;
    const step = formation.pasos[stepIndex] || formation.pasos[0];

    // Keep the 5 Cuervos players currently on the board
    const currentCuervosTokens = tokens.filter((t) => t.type === 'cuervos');
    const usedTokenIds = new Set<string>();

    const updatedCuervos: BoardToken[] = step.cuervosCoords.map((coord, idx) => {
      // 1. Find an active token with that assigned role or whose player has that primary role
      let matchedToken = currentCuervosTokens.find((t) => {
        if (usedTokenIds.has(t.id)) return false;
        const linkedPlayer = players.find((p) => p.id === t.playerId);
        return t.role === coord.role || linkedPlayer?.rolPrimario === coord.role;
      });

      // 2. Fallback: after substitutions or Plan B with different roles, pick the next available token
      if (!matchedToken) {
        matchedToken =
          currentCuervosTokens.find((t) => !usedTokenIds.has(t.id)) || DEFAULT_BOARD_TOKENS[idx];
      }

      usedTokenIds.add(matchedToken.id);
      const linkedPlayer = players.find((p) => p.id === matchedToken.playerId);

      return {
        ...matchedToken,
        role: coord.role,
        x: coord.x,
        y: coord.y,
        fouls: linkedPlayer ? linkedPlayer.faltasEnVivo : (matchedToken.fouls ?? 0),
        number: linkedPlayer ? linkedPlayer.dorsal : matchedToken.number,
      };
    });

    const currentOpponents = tokens.filter((t) => t.type === 'opponent');
    const updatedOpponents: BoardToken[] = step.opponentsCoords.map((coord, idx) => {
      const oppToken = currentOpponents[idx] || DEFAULT_BOARD_TOKENS[5 + idx];
      return {
        ...oppToken,
        label: coord.label,
        x: coord.x,
        y: coord.y,
        badge: oppToken.badge ?? coord.badge ?? null,
      };
    });

    set({
      tokens: [
        ...updatedCuervos,
        ...updatedOpponents,
        {
          id: 'ball',
          type: 'ball',
          label: '🏀',
          x: step.ballCoords.x,
          y: step.ballCoords.y,
        },
      ],
      activeFormationId: id,
      currentStepIndex: stepIndex,
      isWeakSideFloatActive: step.weakSideFloatActive,
    });
  },

  setFormationStep: (stepIndex) => {
    const { activeFormationId, loadFormation } = get();
    if (activeFormationId) {
      loadFormation(activeFormationId, stepIndex);
    }
  },
});
