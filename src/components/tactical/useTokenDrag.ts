import { useCallback, useEffect, useRef, useState } from 'react';
import type { MutableRefObject, RefObject } from 'react';
import { useCuervosStore } from '../../store/useCuervosStore';
import type { BoardToken } from '../../types';

interface UseTokenDragParams {
  drawingMode: 'move' | 'draw';
  updateTokenPosition: (id: string, x: number, y: number) => void;
  displayedTokensRef: MutableRefObject<BoardToken[]>;
}

export interface UseTokenDragResult {
  boardContainerRef: RefObject<HTMLDivElement>;
  draggingTokenId: string | null;
  dragPos: { id: string; x: number; y: number } | null;
  handleDragStart: (id: string, clientX: number, clientY: number, pointerId: number) => void;
}

export function useTokenDrag({
  drawingMode,
  updateTokenPosition,
  displayedTokensRef,
}: UseTokenDragParams): UseTokenDragResult {
  const boardContainerRef = useRef<HTMLDivElement | null>(null);
  const boardRectRef = useRef<DOMRect | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const activePointerIdRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const pendingCoordsRef = useRef<{ id: string; x: number; y: number } | null>(null);
  const lastDragPosRef = useRef<{ id: string; x: number; y: number } | null>(null);

  const [draggingTokenId, setDraggingTokenId] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ id: string; x: number; y: number } | null>(null);

  // Dragging logic via high-performance Pointer Events Pipeline
  const handleDragStart = useCallback(
    (id: string, clientX: number, clientY: number, pointerId: number) => {
      if (useCuervosStore.getState().drawingMode === 'draw') return;
      // Multi-touch isolation: lock against secondary touch hijacking during active drag
      if (activePointerIdRef.current !== null && activePointerIdRef.current !== pointerId) return;

      pendingCoordsRef.current = null;
      lastDragPosRef.current = null;
      setDraggingTokenId(id);
      activePointerIdRef.current = pointerId;

      if (boardContainerRef.current) {
        const rect = boardContainerRef.current.getBoundingClientRect();
        boardRectRef.current = rect;

        const token =
          displayedTokensRef.current.find((t) => t.id === id) ??
          useCuervosStore.getState().tokens.find((t) => t.id === id);
        if (token) {
          // Calculate exact token center in pixels on screen
          const tokenCenterPxX = rect.left + (token.x / 100) * rect.width;
          const tokenCenterPxY = rect.top + (token.y / 100) * rect.height;
          // Grab offset between user contact point and token center (prevents center-snapping)
          dragOffsetRef.current = {
            x: clientX - tokenCenterPxX,
            y: clientY - tokenCenterPxY,
          };
        } else {
          dragOffsetRef.current = { x: 0, y: 0 };
        }
      }
    },
    [displayedTokensRef]
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!draggingTokenId || drawingMode === 'draw') return;
      // Filter by pointerId to prevent multi-finger coordinate hijacking
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
        return;
      }
      e.preventDefault();

      let rect = boardRectRef.current;
      if (!rect && boardContainerRef.current) {
        rect = boardContainerRef.current.getBoundingClientRect();
        boardRectRef.current = rect;
      }
      if (!rect) return;

      // Adjust for grab offset so token never teleports to touch coordinate
      const targetCenterX = e.clientX - dragOffsetRef.current.x;
      const targetCenterY = e.clientY - dragOffsetRef.current.y;

      const normX = ((targetCenterX - rect.left) / rect.width) * 100;
      const normY = ((targetCenterY - rect.top) / rect.height) * 100;

      // Boundary clamping inside court borders [5, 95] and [6, 93]
      const clampedX = Math.max(5, Math.min(95, normX));
      const clampedY = Math.max(6, Math.min(93, normY));

      const nextPos = { id: draggingTokenId, x: clampedX, y: clampedY };
      pendingCoordsRef.current = nextPos;
      lastDragPosRef.current = nextPos;

      // Throttle updates using requestAnimationFrame (60/120fps display refresh coalescing)
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(() => {
          if (pendingCoordsRef.current) {
            setDragPos(pendingCoordsRef.current);
            pendingCoordsRef.current = null;
          }
          rafIdRef.current = null;
        });
      }
    },
    [draggingTokenId, drawingMode]
  );

  const handlePointerUp = useCallback(
    (e?: PointerEvent) => {
      // Multi-touch isolation: ignore pointerup from secondary finger touching elsewhere
      if (e && activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
        return;
      }

      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      const finalPos = pendingCoordsRef.current ?? lastDragPosRef.current;
      pendingCoordsRef.current = null;
      lastDragPosRef.current = null;

      if (finalPos) {
        const storeToken = useCuervosStore.getState().tokens.find((t) => t.id === finalPos.id);
        if (!storeToken || storeToken.x !== finalPos.x || storeToken.y !== finalPos.y) {
          updateTokenPosition(finalPos.id, finalPos.x, finalPos.y);
        }
      }
      setDragPos(null);
      setDraggingTokenId(null);
      activePointerIdRef.current = null;
      boardRectRef.current = null;
    },
    [updateTokenPosition]
  );

  useEffect(() => {
    if (draggingTokenId) {
      const handleResizeOrScroll = () => {
        if (boardContainerRef.current) {
          boardRectRef.current = boardContainerRef.current.getBoundingClientRect();
        }
      };

      window.addEventListener('pointermove', handlePointerMove, { passive: false });
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
      window.addEventListener('resize', handleResizeOrScroll);
      window.addEventListener('scroll', handleResizeOrScroll, { passive: true });

      return () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
        window.removeEventListener('resize', handleResizeOrScroll);
        window.removeEventListener('scroll', handleResizeOrScroll);
      };
    }
  }, [draggingTokenId, handlePointerMove, handlePointerUp]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      const pending = pendingCoordsRef.current ?? lastDragPosRef.current;
      if (pending) {
        pendingCoordsRef.current = null;
        lastDragPosRef.current = null;
        const store = useCuervosStore.getState();
        const storeToken = store.tokens.find((t) => t.id === pending.id);
        if (!storeToken || storeToken.x !== pending.x || storeToken.y !== pending.y) {
          store.updateTokenPosition(pending.id, pending.x, pending.y);
        }
      }
    };
  }, []);

  return {
    boardContainerRef,
    draggingTokenId,
    dragPos,
    handleDragStart,
  };
}
