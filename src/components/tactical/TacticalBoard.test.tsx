import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useCuervosStore } from '../../store/useCuervosStore';
import { TacticalBoard } from './TacticalBoard';

function mockBoardBoundingRect(width = 400, height = 400) {
  const rect: DOMRect = {
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  };
  return vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect);
}

function createControlledRaf() {
  let now = 1000;
  let nextId = 1;
  const callbacks = new Map<number, FrameRequestCallback>();

  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
    const id = nextId++;
    callbacks.set(id, cb);
    return id;
  });
  vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation((id: number) => {
    callbacks.delete(id);
  });

  return {
    step(deltaMs: number) {
      now += deltaMs;
      const pending = Array.from(callbacks.entries());
      callbacks.clear();
      for (const [, cb] of pending) {
        cb(now);
      }
    },
    get pendingCount() {
      return callbacks.size;
    },
  };
}

describe('TacticalBoard dragging', () => {
  it('moves a token by finger delta without snapping, clamps to court bounds, ignores other pointerIds, and blocks dragging in draw mode', async () => {
    const user = userEvent.setup();
    mockBoardBoundingRect(400, 400);
    const raf = createControlledRaf();

    render(<TacticalBoard />);

    // Initial c-1 (Drigo) is at x=50, y=64 -> center px = (200, 256) on a 400x400 board.
    const drigoToken = screen.getByTitle('DRIG — Ancla Central');

    // Press off-center (+20px X, +10px Y from token center) to verify no center-snap.
    fireEvent.pointerDown(drigoToken, { clientX: 220, clientY: 266, pointerId: 1 });

    // Move by (+40px, -40px) => (+10%, -10%) -> expected (60, 54), not (65, 56.5).
    fireEvent.pointerMove(window, { clientX: 260, clientY: 226, pointerId: 1 });
    act(() => {
      raf.step(16);
    });

    let c1 = useCuervosStore.getState().tokens.find((t) => t.id === 'c-1');
    expect(c1?.x).toBeCloseTo(60, 5);
    expect(c1?.y).toBeCloseTo(54, 5);

    // Secondary pointer movement must be ignored.
    fireEvent.pointerMove(window, { clientX: 360, clientY: 360, pointerId: 2 });
    act(() => {
      raf.step(16);
    });
    c1 = useCuervosStore.getState().tokens.find((t) => t.id === 'c-1');
    expect(c1?.x).toBeCloseTo(60, 5);
    expect(c1?.y).toBeCloseTo(54, 5);

    // Clamp to minimum court boundaries [5, 6].
    fireEvent.pointerMove(window, { clientX: -100, clientY: -100, pointerId: 1 });
    act(() => {
      raf.step(16);
    });
    c1 = useCuervosStore.getState().tokens.find((t) => t.id === 'c-1');
    expect(c1?.x).toBe(5);
    expect(c1?.y).toBe(6);

    // Clamp to maximum court boundaries [95, 93].
    fireEvent.pointerMove(window, { clientX: 900, clientY: 900, pointerId: 1 });
    act(() => {
      raf.step(16);
    });
    c1 = useCuervosStore.getState().tokens.find((t) => t.id === 'c-1');
    expect(c1?.x).toBe(95);
    expect(c1?.y).toBe(93);

    fireEvent.pointerUp(window, { clientX: 900, clientY: 900, pointerId: 1 });

    // Switch to draw mode: attempting to drag a token must not move it.
    await user.click(screen.getByRole('button', { name: 'Dibujar trazos' }));
    expect(useCuervosStore.getState().drawingMode).toBe('draw');

    fireEvent.pointerDown(drigoToken, { clientX: 380, clientY: 372, pointerId: 3 });
    fireEvent.pointerMove(window, { clientX: 200, clientY: 200, pointerId: 3 });
    act(() => {
      raf.step(16);
    });
    fireEvent.pointerUp(window, { clientX: 200, clientY: 200, pointerId: 3 });

    c1 = useCuervosStore.getState().tokens.find((t) => t.id === 'c-1');
    expect(c1?.x).toBe(95);
    expect(c1?.y).toBe(93);
  });
});

describe('TacticalBoard simulation', () => {
  it('interpolates tokens between frames, commits the next frame index, and stops on pause', async () => {
    const user = userEvent.setup();
    const raf = createControlledRaf();

    render(<TacticalBoard />);

    // Default sequence is play-pick-and-roll (1800ms per frame):
    // Frame 0: c-1 at (50, 52); Frame 1: c-1 at (46, 27).
    await user.click(screen.getByRole('button', { name: 'Reproducir simulación' }));
    expect(useCuervosStore.getState().isPlayingSequence).toBe(true);
    expect(raf.pendingCount).toBe(1);

    // Halfway through frame 0 -> frame 1 (t=0.5, ease=0.5): c-1 moves to (48, 39.5).
    act(() => {
      raf.step(900);
    });
    const drigoToken = screen.getByTitle('DRIG — Ancla Central');
    expect(drigoToken).toHaveStyle({ left: '48%', top: '39.5%' });
    expect(useCuervosStore.getState().activeSequenceFrameIndex).toBe(0);

    // Complete transition (t=1): commits frame index 1 to the store.
    act(() => {
      raf.step(900);
    });
    expect(useCuervosStore.getState().activeSequenceFrameIndex).toBe(1);
    expect(screen.getByRole('button', { name: 'Paso 2' })).toHaveAttribute('aria-current', 'step');
    const committedC1 = useCuervosStore.getState().tokens.find((t) => t.id === 'c-1');
    expect(committedC1?.x).toBe(46);
    expect(committedC1?.y).toBe(27);

    // Pausing cancels pending animation frames and prevents further movement.
    await user.click(screen.getByRole('button', { name: 'Pausar simulación' }));
    expect(useCuervosStore.getState().isPlayingSequence).toBe(false);
    expect(raf.pendingCount).toBe(0);

    act(() => {
      raf.step(2000);
    });
    expect(useCuervosStore.getState().activeSequenceFrameIndex).toBe(1);
    expect(screen.getByTitle('DRIG — Ancla Central')).toHaveStyle({ left: '46%', top: '27%' });
  });

  it('keeps substituted player identity (FEDE, not DRIG) visible mid-animation', async () => {
    const user = userEvent.setup();
    const raf = createControlledRaf();

    useCuervosStore.getState().substitutePlayerOnBoard('c-1', 'player-6');

    render(<TacticalBoard />);

    await user.click(screen.getByRole('button', { name: 'Reproducir simulación' }));

    act(() => {
      raf.step(900);
    });

    expect(screen.getByText('FEDE')).toBeInTheDocument();
    expect(screen.queryByText('DRIG')).not.toBeInTheDocument();
    expect(screen.getByTitle('FEDE — Ancla Central')).toHaveStyle({ left: '48%', top: '39.5%' });
  });
});

describe('PlaySimulationBar delete confirmation through TacticalBoard', () => {
  it('asks for confirmation before deleting a custom play sequence (cancel keeps, accept removes)', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    render(<TacticalBoard />);

    // Open play details and create a custom sequence so delete controls are available.
    await user.click(screen.getByRole('button', { name: 'Detalles de la jugada' }));
    await user.click(screen.getByRole('button', { name: 'Nueva jugada' }));
    await user.type(screen.getByLabelText('Nombre de la jugada'), 'Salida Cuervos');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(
      useCuervosStore.getState().sequences.some((s) => s.nombre === 'Salida Cuervos')
    ).toBe(true);

    confirmSpy.mockReturnValueOnce(false);
    await user.click(screen.getByRole('button', { name: 'Eliminar jugada' }));

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(
      useCuervosStore.getState().sequences.some((s) => s.nombre === 'Salida Cuervos')
    ).toBe(true);

    confirmSpy.mockReturnValueOnce(true);
    await user.click(screen.getByRole('button', { name: 'Eliminar jugada' }));

    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(
      useCuervosStore.getState().sequences.some((s) => s.nombre === 'Salida Cuervos')
    ).toBe(false);
  });
});
