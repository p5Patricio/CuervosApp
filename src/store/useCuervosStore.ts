import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { STORAGE_KEY } from '../lib/storageKey';
import { migrateCuervosState, partializeCuervosState } from './persistence';
import { createBackupSlice } from './slices/backupSlice';
import { createBoardSlice } from './slices/boardSlice';
import { createKnowledgeSlice } from './slices/knowledgeSlice';
import { createRosterSlice } from './slices/rosterSlice';
import { createSequencesSlice } from './slices/sequencesSlice';
import { createUiSlice } from './slices/uiSlice';
import type { CuervosState } from './storeTypes';

export { INITIAL_SEQUENCES } from '../domain/initialSequences';
export {
  interpolateFrameTokens,
  mergeTokenPositions,
  resolveCourtTokens,
} from '../domain/courtTokens';

export const useCuervosStore = create<CuervosState>()(
  persist(
    (...a) => ({
      ...createUiSlice(...a),
      ...createBoardSlice(...a),
      ...createSequencesSlice(...a),
      ...createRosterSlice(...a),
      ...createKnowledgeSlice(...a),
      ...createBackupSlice(...a),
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      partialize: partializeCuervosState,
      migrate: migrateCuervosState,
      storage: createJSONStorage(() => localStorage),
    }
  )
);
