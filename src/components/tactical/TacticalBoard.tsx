import React, { useRef, useState, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { resolveCourtTokens } from '../../domain/courtTokens';
import { useCuervosStore } from '../../store/useCuervosStore';
import { FibaCourtSvg } from './FibaCourtSvg';
import { BoardTokenItem } from './BoardTokenItem';
import { DrawingCanvas } from './DrawingCanvas';
import { DefensiveFormationsBar } from './DefensiveFormationsBar';
import { PlaySimulationBar } from './PlaySimulationBar';
import { OpponentBadgeModal } from './OpponentBadgeModal';
import { QuickTokenHud } from './QuickTokenHud';
import { usePlaySimulation } from './usePlaySimulation';
import { useTokenDrag } from './useTokenDrag';
import { BoardToken } from '../../types';
import {
  Move,
  PenTool,
  Eraser,
  Undo2,
  RotateCcw,
  Maximize2,
  Minimize2,
  Shield,
  PlayCircle,
  Info,
} from 'lucide-react';

export const TacticalBoard: React.FC = () => {
  const {
    tokens,
    drawingMode,
    drawings,
    drawColor,
    drawWidth,
    activeFormationId,
    currentStepIndex,
    formations,
    isWeakSideFloatActive,
    sequences,
    activeSequenceId,
    activeSequenceFrameIndex,
    isPlayingSequence,
    simulationSpeed,
    isFullScreen,
    updateTokenPosition,
    updateOpponentBadge,
    setDrawingMode,
    setDrawColor,
    addDrawingPath,
    clearDrawings,
    undoLastDrawing,
    resetTokensToDefault,
    loadFormation,
    setFormationStep,
    createSequence,
    addCurrentFrameToSequence,
    loadSequenceFrame,
    deleteSequence,
    setIsPlayingSequence,
    setSimulationSpeed,
    toggleFullScreen,
    players,
    incrementFouls,
    decrementFouls,
    setFatigue,
    substitutePlayerOnBoard,
  } = useCuervosStore(
    useShallow((state) => ({
      tokens: state.tokens,
      drawingMode: state.drawingMode,
      drawings: state.drawings,
      drawColor: state.drawColor,
      drawWidth: state.drawWidth,
      activeFormationId: state.activeFormationId,
      currentStepIndex: state.currentStepIndex,
      formations: state.formations,
      isWeakSideFloatActive: state.isWeakSideFloatActive,
      sequences: state.sequences,
      activeSequenceId: state.activeSequenceId,
      activeSequenceFrameIndex: state.activeSequenceFrameIndex,
      isPlayingSequence: state.isPlayingSequence,
      simulationSpeed: state.simulationSpeed,
      isFullScreen: state.isFullScreen,
      updateTokenPosition: state.updateTokenPosition,
      updateOpponentBadge: state.updateOpponentBadge,
      setDrawingMode: state.setDrawingMode,
      setDrawColor: state.setDrawColor,
      addDrawingPath: state.addDrawingPath,
      clearDrawings: state.clearDrawings,
      undoLastDrawing: state.undoLastDrawing,
      resetTokensToDefault: state.resetTokensToDefault,
      loadFormation: state.loadFormation,
      setFormationStep: state.setFormationStep,
      createSequence: state.createSequence,
      addCurrentFrameToSequence: state.addCurrentFrameToSequence,
      loadSequenceFrame: state.loadSequenceFrame,
      deleteSequence: state.deleteSequence,
      setIsPlayingSequence: state.setIsPlayingSequence,
      setSimulationSpeed: state.setSimulationSpeed,
      toggleFullScreen: state.toggleFullScreen,
      players: state.players,
      incrementFouls: state.incrementFouls,
      decrementFouls: state.decrementFouls,
      setFatigue: state.setFatigue,
      substitutePlayerOnBoard: state.substitutePlayerOnBoard,
    }))
  );

  const displayedTokensRef = useRef<BoardToken[]>([]);
  const toastTimeoutRef = useRef<number | null>(null);

  const [badgeModalTokenId, setBadgeModalTokenId] = useState<string | null>(null);
  const [selectedHudTokenId, setSelectedHudTokenId] = useState<string | null>(null);
  const [activeBottomPanel, setActiveBottomPanel] = useState<'simulacion' | 'defensas' | 'none'>('simulacion');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimeoutRef.current = null;
    }, 3500);
  }, []);

  const {
    boardContainerRef,
    draggingTokenId,
    dragPos,
    handleDragStart,
  } = useTokenDrag({
    drawingMode,
    updateTokenPosition,
    displayedTokensRef,
  });

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) {
        window.clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = null;
      }
    };
  }, []);

  // Sync store fullscreen state when exiting native fullscreen via Escape or browser Back
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isNativeFs = Boolean(document.fullscreenElement);
      if (useCuervosStore.getState().isFullScreen !== isNativeFs) {
        useCuervosStore.setState({ isFullScreen: isNativeFs });
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const {
    simTokens,
    handleTogglePlay,
    handleAddStep,
    handleUpdateStep,
    handleDeleteStep,
    handleSelectSequence,
    handleSelectFrame,
    handleResetSimulation,
    handleDeleteSequence,
  } = usePlaySimulation({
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
  });

  const resolvedTokens = useMemo(
    () => resolveCourtTokens(tokens, players),
    [tokens, players]
  );

  const resolvedSimTokens = useMemo(
    () => (isPlayingSequence && simTokens ? resolveCourtTokens(simTokens, players) : null),
    [isPlayingSequence, simTokens, players]
  );

  const displayedTokens = useMemo(() => {
    if (resolvedSimTokens) return resolvedSimTokens;
    if (!dragPos) return resolvedTokens;
    return resolvedTokens.map((token) =>
      token.id === dragPos.id ? { ...token, x: dragPos.x, y: dragPos.y } : token
    );
  }, [resolvedSimTokens, resolvedTokens, dragPos]);

  useLayoutEffect(() => {
    displayedTokensRef.current = displayedTokens;
  }, [displayedTokens]);

  const selectedHudToken = useMemo(
    () =>
      selectedHudTokenId
        ? displayedTokens.find((t) => t.id === selectedHudTokenId) || null
        : null,
    [selectedHudTokenId, displayedTokens]
  );
  const badgeModalToken = badgeModalTokenId
    ? displayedTokens.find((t) => t.id === badgeModalTokenId) || null
    : null;

  const handleTapToken = useCallback((id: string) => {
    setSelectedHudTokenId(id);
  }, []);

  const handleDoubleTapOpponent = useCallback((oppId: string) => {
    setSelectedHudTokenId(null);
    setBadgeModalTokenId(oppId);
  }, []);

  // Request native fullscreen API when toggle is triggered
  const handleToggleFullscreen = () => {
    const nextFullScreen = !isFullScreen;
    toggleFullScreen();
    if (nextFullScreen) {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      }
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const colors = [
    { name: 'Naranja Cuervos', hex: '#ED4B00' },
    { name: 'Blanco Tiza', hex: '#F8FAFC' },
    { name: 'Gris Pizarra', hex: '#94A3B8' },
    { name: 'Rojo Alerta', hex: '#EF4444' },
  ];

  const ball = displayedTokens.find((t) => t.type === 'ball');
  const isWeakSideFloating = (token: BoardToken) => {
    if (!isWeakSideFloatActive || token.type !== 'cuervos') return false;
    if (!ball) return token.id === 'c-4';
    if (ball.x > 55) return token.x < 45;
    if (ball.x < 45) return token.x > 55;
    return false;
  };

  const togglePanel = (panel: 'simulacion' | 'defensas') =>
    setActiveBottomPanel(activeBottomPanel === panel ? 'none' : panel);

  return (
    <div
      className={`flex flex-col select-none touch-none overscroll-none ${
        isFullScreen
          ? 'fixed inset-0 z-50 bg-cuervos-950 w-screen h-[100dvh] pb-[var(--safe-bottom)]'
          : 'relative w-full board-viewport max-w-7xl mx-auto'
      }`}
    >
      {/* Slim toolbar: icon-only on phones, 40px targets */}
      <div className="flex items-center justify-between gap-1 px-1.5 sm:px-2 h-12 shrink-0 z-30">
        <div className="flex items-center gap-1 min-w-0">
          <div className="flex items-center rounded-xl bg-white/[0.04] p-0.5" role="group" aria-label="Modo de pizarra">
            <button
              onClick={() => setDrawingMode('move')}
              aria-pressed={drawingMode === 'move'}
              className="ctl-icon"
              title="Mover fichas"
              aria-label="Mover fichas"
            >
              <Move className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>
            <button
              onClick={() => setDrawingMode('draw')}
              aria-pressed={drawingMode === 'draw'}
              className="ctl-icon"
              title="Dibujar trazos"
              aria-label="Dibujar trazos"
            >
              <PenTool className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>
          </div>

          {/* Drawing tools (draw mode only) */}
          {drawingMode === 'draw' && (
            <div className="flex items-center gap-0.5 pl-1 ml-0.5 border-l border-white/10">
              {colors.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => setDrawColor(c.hex)}
                  className="w-8 h-10 flex items-center justify-center"
                  title={c.name}
                  aria-label={c.name}
                  aria-pressed={drawColor === c.hex}
                >
                  <span
                    style={{ backgroundColor: c.hex }}
                    className={`block w-5 h-5 rounded-full transition-shadow ${
                      drawColor === c.hex ? 'ring-2 ring-offset-2 ring-offset-cuervos-950 ring-cuervos-chalk' : ''
                    }`}
                  />
                </button>
              ))}
              {drawings.length > 0 && (
                <button
                  type="button"
                  onClick={undoLastDrawing}
                  className="h-10 min-w-[40px] px-2 sm:px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
                  title="Deshacer último trazo"
                  aria-label="Deshacer último trazo"
                >
                  <Undo2 className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Deshacer</span>
                </button>
              )}
              <button
                onClick={clearDrawings}
                disabled={drawings.length === 0}
                className="ctl-icon"
                title="Limpiar todos los trazos"
                aria-label="Limpiar todos los trazos"
              >
                <Eraser className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {drawingMode === 'move' && (
            <>
              <button
                onClick={() => togglePanel('simulacion')}
                aria-pressed={activeBottomPanel === 'simulacion'}
                className="ctl-icon"
                title="Simulación de jugadas 5v5"
                aria-label="Simulación de jugadas"
              >
                <PlayCircle className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </button>
              <button
                onClick={() => togglePanel('defensas')}
                aria-pressed={activeBottomPanel === 'defensas'}
                className="ctl-icon"
                title="Sistemas defensivos"
                aria-label="Sistemas defensivos"
              >
                <Shield className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </button>
              <span className="w-px h-5 bg-white/10 mx-0.5" aria-hidden="true" />
              <button
                onClick={() => {
                  setIsPlayingSequence(false);
                  resetTokensToDefault();
                }}
                className="ctl-icon"
                title="Reiniciar posiciones iniciales"
                aria-label="Reiniciar posiciones iniciales"
              >
                <RotateCcw className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </button>
            </>
          )}
          <button
            onClick={handleToggleFullscreen}
            aria-pressed={isFullScreen}
            className="ctl-icon"
            title={isFullScreen ? 'Salir de pantalla completa' : 'Cancha en pantalla completa'}
            aria-label={isFullScreen ? 'Salir de pantalla completa' : 'Cancha en pantalla completa'}
          >
            {isFullScreen ? (
              <Minimize2 className="w-[18px] h-[18px]" strokeWidth={1.75} />
            ) : (
              <Maximize2 className="w-[18px] h-[18px]" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Court: full-bleed on phones, takes every remaining pixel */}
      <div className="relative flex-1 w-full min-h-0 flex items-center justify-center sm:px-2 overflow-hidden touch-none overscroll-none">
        <div
          ref={boardContainerRef}
          className="relative max-h-full max-w-full aspect-[1000/933] m-auto bg-cuervos-950 sm:rounded-2xl overflow-hidden sm:ring-1 sm:ring-white/10 touch-none-board touch-none overscroll-none"
        >
          {/* FIBA Half-court SVG Base */}
          <FibaCourtSvg isWeakSideFloatActive={isWeakSideFloatActive} />

          {/* Tactical Arrow / Cutting Drawing Canvas Layer */}
          <DrawingCanvas
            drawingMode={drawingMode}
            drawings={drawings}
            drawColor={drawColor}
            drawWidth={drawWidth}
            onAddDrawing={addDrawingPath}
          />

          {/* Interactive Tokens (5 Cuervos, 5 Opponents, 1 Basketball) */}
          {displayedTokens.map((token) => (
            <BoardTokenItem
              key={token.id}
              token={token}
              isDragging={draggingTokenId === token.id}
              isDrawingMode={drawingMode === 'draw'}
              isSimulating={isPlayingSequence}
              onDragStart={handleDragStart}
              onTapToken={handleTapToken}
              onDoubleTapOpponent={handleDoubleTapOpponent}
              isFloating={isWeakSideFloating(token)}
            />
          ))}

          {/* Discreet state chip: only while simulating or drawing */}
          {(isPlayingSequence || drawingMode === 'draw') && (
            <div className="absolute top-2 left-2 z-10 pointer-events-none">
              <div className="h-6 px-2 rounded-md glass text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cuervos-orange" />
                <span>{isPlayingSequence ? `Simulando ${simulationSpeed}x` : 'Modo dibujo'}</span>
              </div>
            </div>
          )}

          {/* Toast feedback */}
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="absolute top-3 left-1/2 -translate-x-1/2 z-50 max-w-[92%] pointer-events-none"
            >
              <div className="glass border-cuervos-orange/40 rounded-xl px-3 py-2 shadow-float flex items-center gap-2 text-xs font-medium text-cuervos-chalk">
                <Info className="w-4 h-4 text-cuervos-orange shrink-0" strokeWidth={2} />
                <span>{toastMessage}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compact dock (simulation / defenses); detail sheets float over the court */}
      {activeBottomPanel !== 'none' && drawingMode === 'move' && (
        <div className="relative z-30 shrink-0 px-1.5 sm:px-2 pt-1.5 pb-1.5">
          {activeBottomPanel === 'simulacion' && (
            <PlaySimulationBar
              sequences={sequences}
              activeSequenceId={activeSequenceId}
              activeSequenceFrameIndex={activeSequenceFrameIndex}
              isPlaying={isPlayingSequence}
              simulationSpeed={simulationSpeed}
              onSelectSequence={handleSelectSequence}
              onSelectFrame={handleSelectFrame}
              onTogglePlay={handleTogglePlay}
              onReset={handleResetSimulation}
              onSetSpeed={setSimulationSpeed}
              onCreateSequence={createSequence}
              onAddStep={handleAddStep}
              onUpdateStep={handleUpdateStep}
              onDeleteStep={handleDeleteStep}
              onDeleteSequence={handleDeleteSequence}
            />
          )}

          {activeBottomPanel === 'defensas' && (
            <DefensiveFormationsBar
              formations={formations}
              activeFormationId={activeFormationId}
              currentStepIndex={currentStepIndex}
              onSelectFormation={loadFormation}
              onSelectStep={setFormationStep}
              isWeakSideFloatActive={isWeakSideFloatActive}
            />
          )}
        </div>
      )}

      {/* Quick HUD for tapped token (Cuervos / Opponent) */}
      <QuickTokenHud
        token={selectedHudToken}
        players={players}
        tokens={displayedTokens}
        onClose={() => setSelectedHudTokenId(null)}
        onIncrementFouls={incrementFouls}
        onDecrementFouls={decrementFouls}
        onSetFatigue={setFatigue}
        onSubstitute={substitutePlayerOnBoard}
        onSelectOpponentBadge={updateOpponentBadge}
      />

      {/* Opponent Badge Assignment Modal */}
      <OpponentBadgeModal
        token={badgeModalToken}
        isOpen={!!badgeModalToken}
        onClose={() => setBadgeModalTokenId(null)}
        onSelectBadge={(badge) => {
          if (badgeModalToken) {
            updateOpponentBadge(badgeModalToken.id, badge);
          }
        }}
      />
    </div>
  );
};
