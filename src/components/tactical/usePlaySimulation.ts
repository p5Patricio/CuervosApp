import { useCallback, useEffect, useRef, useState } from 'react';
import { interpolateFrameTokens } from '../../domain/courtTokens';
import { useCuervosStore } from '../../store/useCuervosStore';
import type { BoardToken, PlaySequence } from '../../types';

interface UsePlaySimulationParams {
  sequences: PlaySequence[];
  activeSequenceId: string | null;
  activeSequenceFrameIndex: number;
  isPlayingSequence: boolean;
  simulationSpeed: number;
  addCurrentFrameToSequence: (sequenceId: string, frameName: string) => void;
  loadSequenceFrame: (sequenceId: string, frameIndex: number) => void;
  deleteSequence: (id: string) => void;
  setIsPlayingSequence: (playing: boolean) => void;
  showToast: (message: string) => void;
}

export interface UsePlaySimulationResult {
  simTokens: BoardToken[] | null;
  handleTogglePlay: (nextPlaying: boolean) => void;
  handleAddStep: (stepName?: string) => void;
  handleUpdateStep: () => void;
  handleDeleteStep: () => void;
  handleSelectSequence: (id: string) => void;
  handleSelectFrame: (sequenceId: string, frameIndex: number) => void;
  handleResetSimulation: () => void;
  handleDeleteSequence: (id: string) => void;
}

export function usePlaySimulation({
  sequences,
  activeSequenceId,
  activeSequenceFrameIndex,
  isPlayingSequence,
  simulationSpeed,
  addCurrentFrameToSequence,
  loadSequenceFrame,
  deleteSequence,
  setIsPlayingSequence,
  showToast,
}: UsePlaySimulationParams): UsePlaySimulationResult {
  const simRafIdRef = useRef<number | null>(null);
  const [simTokens, setSimTokens] = useState<BoardToken[] | null>(null);

  const handleTogglePlay = useCallback(
    (nextPlaying: boolean) => {
      if (nextPlaying) {
        const currentSequence =
          sequences.find((s) => s.id === activeSequenceId) || sequences[0];
        if (!currentSequence || currentSequence.frames.length <= 1) {
          showToast('Mueve las fichas y pulsa "+ Paso" para grabar el movimiento');
          setIsPlayingSequence(false);
          return;
        }
      }
      setIsPlayingSequence(nextPlaying);
    },
    [sequences, activeSequenceId, showToast, setIsPlayingSequence]
  );

  const handleAddStep = useCallback(
    (stepName?: string) => {
      const currentSeq = sequences.find((s) => s.id === activeSequenceId) || sequences[0];
      if (!currentSeq) return;
      const nextIndex = currentSeq.frames.length;
      const label = stepName || `Paso ${nextIndex + 1}`;
      setIsPlayingSequence(false);
      addCurrentFrameToSequence(currentSeq.id, label);
      loadSequenceFrame(currentSeq.id, nextIndex);
    },
    [sequences, activeSequenceId, setIsPlayingSequence, addCurrentFrameToSequence, loadSequenceFrame]
  );

  const handleUpdateStep = useCallback(() => {
    const currentSeq = sequences.find((s) => s.id === activeSequenceId) || sequences[0];
    if (!currentSeq) return;
    setIsPlayingSequence(false);
    const updateCurrentSequenceFrame = (
      useCuervosStore.getState() as {
        updateCurrentSequenceFrame?: (sequenceId: string, frameIndex: number) => void;
      }
    ).updateCurrentSequenceFrame;
    updateCurrentSequenceFrame?.(currentSeq.id, activeSequenceFrameIndex);
    showToast('Posiciones guardadas en el paso actual');
  }, [sequences, activeSequenceId, activeSequenceFrameIndex, setIsPlayingSequence, showToast]);

  const handleDeleteStep = useCallback(() => {
    const currentSeq = sequences.find((s) => s.id === activeSequenceId) || sequences[0];
    if (!currentSeq || currentSeq.frames.length <= 1) return;
    setIsPlayingSequence(false);
    const deleteSequenceFrame = (
      useCuervosStore.getState() as {
        deleteSequenceFrame?: (sequenceId: string, frameIndex: number) => void;
      }
    ).deleteSequenceFrame;
    deleteSequenceFrame?.(currentSeq.id, activeSequenceFrameIndex);
    showToast('Paso eliminado de la jugada');
  }, [sequences, activeSequenceId, activeSequenceFrameIndex, setIsPlayingSequence, showToast]);

  const handleSelectSequence = useCallback(
    (id: string) => {
      setIsPlayingSequence(false);
      loadSequenceFrame(id, 0);
    },
    [setIsPlayingSequence, loadSequenceFrame]
  );

  const handleSelectFrame = useCallback(
    (sequenceId: string, frameIndex: number) => {
      setIsPlayingSequence(false);
      loadSequenceFrame(sequenceId, frameIndex);
    },
    [setIsPlayingSequence, loadSequenceFrame]
  );

  const handleResetSimulation = useCallback(() => {
    setIsPlayingSequence(false);
    const currentSeq = sequences.find((s) => s.id === activeSequenceId) || sequences[0];
    if (currentSeq) {
      loadSequenceFrame(currentSeq.id, 0);
    }
  }, [sequences, activeSequenceId, setIsPlayingSequence, loadSequenceFrame]);

  const handleDeleteSequence = useCallback(
    (id: string) => {
      setIsPlayingSequence(false);
      deleteSequence(id);
      const fallback = sequences.find((s) => s.id !== id);
      if (fallback) {
        loadSequenceFrame(fallback.id, 0);
      }
    },
    [sequences, setIsPlayingSequence, deleteSequence, loadSequenceFrame]
  );

  // Keyboard shortcut: Space toggles play/pause simulation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && (e.target as HTMLElement)?.tagName !== 'INPUT') {
        e.preventDefault();
        handleTogglePlay(!isPlayingSequence);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlayingSequence, handleTogglePlay]);

  // High-Precision 60fps Play Simulation Engine (requestAnimationFrame Interpolation)
  useEffect(() => {
    if (!isPlayingSequence) {
      if (simRafIdRef.current !== null) {
        cancelAnimationFrame(simRafIdRef.current);
        simRafIdRef.current = null;
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset transient interpolated tokens when playback stops
      setSimTokens(null);
      return;
    }

    const currentSequence =
      sequences.find((s) => s.id === activeSequenceId) || sequences[0];
    if (!currentSequence || currentSequence.frames.length <= 1) {
      showToast('Mueve las fichas y pulsa "+ Paso" para grabar el movimiento');
      setSimTokens(null);
      setIsPlayingSequence(false);
      return;
    }

    let currentFrameIdx =
      activeSequenceFrameIndex < currentSequence.frames.length
        ? activeSequenceFrameIndex
        : 0;
    let nextFrameIdx = (currentFrameIdx + 1) % currentSequence.frames.length;
    let startTokens = currentSequence.frames[currentFrameIdx].tokens;
    let endTokens = currentSequence.frames[nextFrameIdx].tokens;
    let baseDuration = currentSequence.frames[currentFrameIdx].duracionMs || 1800;
    let duration = baseDuration / simulationSpeed;
    let stepStartTime = performance.now();

    const animateLoop = (now: number) => {
      const elapsed = now - stepStartTime;
      const t = Math.min(1, elapsed / duration);

      // Smooth cubic ease-in-out curve
      const ease =
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      // Calculate interpolated positions for all 11 tokens without writing to store/localStorage
      const nextTokens = interpolateFrameTokens(
        useCuervosStore.getState().tokens,
        startTokens,
        endTokens,
        ease
      );

      if (t >= 1) {
        // Step finished! Clear transient frames and commit step to store
        setSimTokens(null);
        currentFrameIdx = nextFrameIdx;
        loadSequenceFrame(currentSequence.id, currentFrameIdx);
        nextFrameIdx = (currentFrameIdx + 1) % currentSequence.frames.length;
        startTokens = currentSequence.frames[currentFrameIdx].tokens;
        endTokens = currentSequence.frames[nextFrameIdx].tokens;
        baseDuration = currentSequence.frames[currentFrameIdx].duracionMs || 1800;
        duration = baseDuration / simulationSpeed;
        stepStartTime = performance.now();
      } else {
        setSimTokens(nextTokens);
      }

      simRafIdRef.current = requestAnimationFrame(animateLoop);
    };

    simRafIdRef.current = requestAnimationFrame(animateLoop);

    return () => {
      if (simRafIdRef.current !== null) {
        cancelAnimationFrame(simRafIdRef.current);
        simRafIdRef.current = null;
      }
      setSimTokens(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- activeSequenceFrameIndex is advanced by this effect and adding it would restart the animation at each step
  }, [
    isPlayingSequence,
    activeSequenceId,
    simulationSpeed,
    sequences,
    loadSequenceFrame,
    setIsPlayingSequence,
    showToast,
  ]);

  return {
    simTokens,
    handleTogglePlay,
    handleAddStep,
    handleUpdateStep,
    handleDeleteStep,
    handleSelectSequence,
    handleSelectFrame,
    handleResetSimulation,
    handleDeleteSequence,
  };
}
