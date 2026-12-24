import type { StateCreator } from 'zustand';
import 'zustand/middleware';
import type { BackupSlice } from './slices/backupSlice';
import type { BoardSlice } from './slices/boardSlice';
import type { KnowledgeSlice } from './slices/knowledgeSlice';
import type { RosterSlice } from './slices/rosterSlice';
import type { SequencesSlice } from './slices/sequencesSlice';
import type { UiSlice } from './slices/uiSlice';

export type CuervosState = UiSlice &
  BoardSlice &
  SequencesSlice &
  RosterSlice &
  KnowledgeSlice &
  BackupSlice;

export type CuervosSliceCreator<TSlice> = StateCreator<
  CuervosState,
  [['zustand/persist', unknown]],
  [],
  TSlice
>;
