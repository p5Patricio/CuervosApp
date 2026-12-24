import { mergeTokenPositions } from '../../domain/courtTokens';
import { INITIAL_SEQUENCES } from '../../domain/initialSequences';
import type { BoardToken, PlayFrame, PlaySequence } from '../../types';
import type { CuervosSliceCreator } from '../storeTypes';

export interface SequencesSlice {
  sequences: PlaySequence[];
  activeSequenceId: string | null;
  activeSequenceFrameIndex: number;
  isPlayingSequence: boolean;
  simulationSpeed: number;
  setSimulationSpeed: (speed: number) => void;
  createSequence: (name: string, tipo: 'defensiva' | 'ofensiva') => string;
  addCurrentFrameToSequence: (sequenceId: string, frameName: string) => void;
  updateCurrentSequenceFrame: (sequenceId: string, frameIndex: number, frameName?: string) => void;
  deleteSequenceFrame: (sequenceId: string, frameIndex: number) => void;
  loadSequenceFrame: (sequenceId: string, frameIndex: number) => void;
  deleteSequence: (id: string) => void;
  setIsPlayingSequence: (playing: boolean) => void;
}

export const createSequencesSlice: CuervosSliceCreator<SequencesSlice> = (set, get) => ({
  sequences: INITIAL_SEQUENCES,
  activeSequenceId: 'play-pick-and-roll',
  activeSequenceFrameIndex: 0,
  isPlayingSequence: false,
  simulationSpeed: 1,
  setSimulationSpeed: (simulationSpeed) => set({ simulationSpeed }),

  createSequence: (name, tipo) => {
    const id = `seq-${Date.now()}`;
    const newSeq: PlaySequence = {
      id,
      nombre: name,
      descripcion: 'Secuencia táctica personalizada de Cuervos',
      tipo,
      createdAt: new Date().toISOString(),
      frames: [
        {
          id: `frame-${Date.now()}-1`,
          nombre: 'Paso 1: Inicio',
          tokens: JSON.parse(JSON.stringify(get().tokens)),
          duracionMs: 1500,
        },
      ],
    };
    set((state) => ({
      sequences: [...state.sequences, newSeq],
      activeSequenceId: id,
      activeSequenceFrameIndex: 0,
    }));
    return id;
  },

  addCurrentFrameToSequence: (sequenceId, frameName) => {
    const currentTokens = JSON.parse(JSON.stringify(get().tokens));
    set((state) => ({
      sequences: state.sequences.map((seq) => {
        if (seq.id === sequenceId) {
          const newFrame: PlayFrame = {
            id: `frame-${Date.now()}`,
            nombre: frameName || `Paso ${seq.frames.length + 1}`,
            tokens: currentTokens,
            duracionMs: 1500,
          };
          return { ...seq, frames: [...seq.frames, newFrame] };
        }
        return seq;
      }),
    }));
  },

  updateCurrentSequenceFrame: (sequenceId, frameIndex, frameName) => {
    const currentTokens = JSON.parse(JSON.stringify(get().tokens)) as BoardToken[];
    set((state) => ({
      sequences: state.sequences.map((seq) => {
        if (seq.id !== sequenceId || frameIndex < 0 || frameIndex >= seq.frames.length) {
          return seq;
        }
        return {
          ...seq,
          frames: seq.frames.map((frame, idx) =>
            idx === frameIndex
              ? {
                  ...frame,
                  tokens: currentTokens,
                  ...(frameName && frameName.trim() ? { nombre: frameName.trim() } : {}),
                }
              : frame
          ),
        };
      }),
    }));
  },

  deleteSequenceFrame: (sequenceId, frameIndex) => {
    const { sequences, activeSequenceId, activeSequenceFrameIndex, tokens } = get();
    const seq = sequences.find((s) => s.id === sequenceId);
    if (!seq || seq.frames.length <= 1) return;
    if (frameIndex < 0 || frameIndex >= seq.frames.length) return;

    const newFrames = seq.frames.filter((_, idx) => idx !== frameIndex);
    const clampedIndex = Math.max(0, Math.min(activeSequenceFrameIndex, newFrames.length - 1));
    const isActiveSequence = activeSequenceId === sequenceId;

    set({
      sequences: sequences.map((s) =>
        s.id === sequenceId ? { ...s, frames: newFrames } : s
      ),
      ...(isActiveSequence
        ? {
            activeSequenceFrameIndex: clampedIndex,
            tokens: mergeTokenPositions(tokens, newFrames[clampedIndex].tokens),
          }
        : {}),
    });
  },

  loadSequenceFrame: (sequenceId, frameIndex) => {
    const { sequences, tokens } = get();
    const seq = sequences.find((s) => s.id === sequenceId);
    if (!seq || !seq.frames[frameIndex]) return;
    set({
      tokens: mergeTokenPositions(tokens, seq.frames[frameIndex].tokens),
      activeSequenceId: sequenceId,
      activeSequenceFrameIndex: frameIndex,
    });
  },

  deleteSequence: (id) =>
    set((state) => ({
      sequences: state.sequences.filter((s) => s.id !== id),
      activeSequenceId: state.activeSequenceId === id ? null : state.activeSequenceId,
    })),

  setIsPlayingSequence: (isPlayingSequence) => set({ isPlayingSequence }),
});
