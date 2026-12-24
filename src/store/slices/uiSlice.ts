import type { ActiveTab } from '../../types';
import type { CuervosSliceCreator } from '../storeTypes';

export interface UiSlice {
  activeTab: ActiveTab;
  isFullScreen: boolean;
  setActiveTab: (tab: ActiveTab) => void;
  toggleFullScreen: () => void;
}

export const createUiSlice: CuervosSliceCreator<UiSlice> = (set) => ({
  activeTab: 'pizarra',
  isFullScreen: false,
  setActiveTab: (tab) => set({ activeTab: tab }),
  toggleFullScreen: () => set((state) => ({ isFullScreen: !state.isFullScreen })),
});
