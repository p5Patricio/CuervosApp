import type {
  Attributes,
  FunctionComponent,
  NamedExoticComponent,
  ProfilerOnRenderCallback,
  ReactNode,
} from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TacticalBoard } from './TacticalBoard';

type ProfilableComponent<P extends object> =
  | ((props: P) => ReactNode)
  | NamedExoticComponent<P>;

type MemoRuntime<P extends object> = {
  readonly $$typeof: symbol;
  type: FunctionComponent<P>;
  compare?: ((prevProps: Readonly<P>, nextProps: Readonly<P>) => boolean) | null;
};

const { renderSpies, wrapWithProfiler } = vi.hoisted(() => {
  const spies = {
    fibaCourt: vi.fn<ProfilerOnRenderCallback>(),
    drawingCanvas: vi.fn<ProfilerOnRenderCallback>(),
    simulationBar: vi.fn<ProfilerOnRenderCallback>(),
    token: vi.fn<ProfilerOnRenderCallback>(),
  };

  function isMemoRuntime<P extends object>(comp: unknown): comp is MemoRuntime<P> {
    return (
      typeof comp === 'object' &&
      comp !== null &&
      '$$typeof' in comp &&
      Reflect.get(comp, '$$typeof') === Symbol.for('react.memo') &&
      'type' in comp &&
      typeof Reflect.get(comp, 'type') === 'function'
    );
  }

  function wrap<P extends object>(
    reactModule: typeof import('react'),
    realComp: ProfilableComponent<P>,
    getId: (props: P) => string,
    onRender: ProfilerOnRenderCallback
  ): FunctionComponent<P> | NamedExoticComponent<P> {
    if (isMemoRuntime<P>(realComp)) {
      const Inner = realComp.type;
      const Tracked: FunctionComponent<P> = (props) =>
        reactModule.createElement(
          reactModule.Profiler,
          { id: getId(props), onRender },
          reactModule.createElement(Inner, props as Attributes & P)
        );
      return reactModule.memo<P>(Tracked, realComp.compare ?? undefined);
    }

    const Tracked: FunctionComponent<P> = (props) =>
      reactModule.createElement(
        reactModule.Profiler,
        { id: getId(props), onRender },
        reactModule.createElement(realComp, props as Attributes & P)
      );
    return Tracked;
  }

  return { renderSpies: spies, wrapWithProfiler: wrap };
});

vi.mock('./FibaCourtSvg', async () => {
  const reactModule = await import('react');
  const actual = await vi.importActual<typeof import('./FibaCourtSvg')>('./FibaCourtSvg');
  return {
    FibaCourtSvg: wrapWithProfiler(
      reactModule,
      actual.FibaCourtSvg,
      () => 'FibaCourtSvg',
      renderSpies.fibaCourt
    ),
  };
});

vi.mock('./DrawingCanvas', async () => {
  const reactModule = await import('react');
  const actual = await vi.importActual<typeof import('./DrawingCanvas')>('./DrawingCanvas');
  return {
    DrawingCanvas: wrapWithProfiler(
      reactModule,
      actual.DrawingCanvas,
      () => 'DrawingCanvas',
      renderSpies.drawingCanvas
    ),
  };
});

vi.mock('./PlaySimulationBar', async () => {
  const reactModule = await import('react');
  const actual = await vi.importActual<typeof import('./PlaySimulationBar')>('./PlaySimulationBar');
  return {
    PlaySimulationBar: wrapWithProfiler(
      reactModule,
      actual.PlaySimulationBar,
      () => 'PlaySimulationBar',
      renderSpies.simulationBar
    ),
  };
});

vi.mock('./BoardTokenItem', async () => {
  const reactModule = await import('react');
  const actual = await vi.importActual<typeof import('./BoardTokenItem')>('./BoardTokenItem');
  return {
    BoardTokenItem: wrapWithProfiler(
      reactModule,
      actual.BoardTokenItem,
      (props) => `BoardTokenItem:${props.token.id}`,
      renderSpies.token
    ),
  };
});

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
  };
}

describe('TacticalBoard memoization and render counts', () => {
  beforeEach(() => {
    renderSpies.fibaCourt.mockClear();
    renderSpies.drawingCanvas.mockClear();
    renderSpies.simulationBar.mockClear();
    renderSpies.token.mockClear();
  });

  it('does not re-render FibaCourtSvg, DrawingCanvas, PlaySimulationBar, or other tokens while dragging a token', () => {
    mockBoardBoundingRect(400, 400);
    const raf = createControlledRaf();

    render(<TacticalBoard />);

    expect(renderSpies.fibaCourt).toHaveBeenCalledTimes(1);
    expect(renderSpies.drawingCanvas).toHaveBeenCalledTimes(1);
    expect(renderSpies.simulationBar).toHaveBeenCalledTimes(1);
    expect(renderSpies.token).toHaveBeenCalledTimes(11);

    renderSpies.fibaCourt.mockClear();
    renderSpies.drawingCanvas.mockClear();
    renderSpies.simulationBar.mockClear();
    renderSpies.token.mockClear();

    const drigoToken = screen.getByTitle('DRIG — Ancla Central');
    fireEvent.pointerDown(drigoToken, { clientX: 200, clientY: 256, pointerId: 1 });

    fireEvent.pointerMove(window, { clientX: 240, clientY: 216, pointerId: 1 });
    act(() => {
      raf.step(16);
    });

    fireEvent.pointerMove(window, { clientX: 280, clientY: 176, pointerId: 1 });
    act(() => {
      raf.step(16);
    });

    fireEvent.pointerMove(window, { clientX: 300, clientY: 156, pointerId: 1 });
    act(() => {
      raf.step(16);
    });

    fireEvent.pointerUp(window, { clientX: 300, clientY: 156, pointerId: 1 });

    expect(renderSpies.fibaCourt).toHaveBeenCalledTimes(0);
    expect(renderSpies.drawingCanvas).toHaveBeenCalledTimes(0);
    expect(renderSpies.simulationBar).toHaveBeenCalledTimes(0);

    const renderedTokenIds = renderSpies.token.mock.calls.map(([id]) => id);
    expect(renderedTokenIds.length).toBeGreaterThanOrEqual(4);
    expect(Array.from(new Set(renderedTokenIds))).toEqual(['BoardTokenItem:c-1']);
  });

  it('does not re-render FibaCourtSvg, DrawingCanvas, or PlaySimulationBar between simulation steps, and updates PlaySimulationBar only on step change', async () => {
    const user = userEvent.setup();
    const raf = createControlledRaf();

    render(<TacticalBoard />);

    await user.click(screen.getByRole('button', { name: 'Reproducir simulación' }));

    renderSpies.fibaCourt.mockClear();
    renderSpies.drawingCanvas.mockClear();
    renderSpies.simulationBar.mockClear();

    // Advance three intermediate animation frames within step 0 -> step 1 (1800ms total).
    act(() => {
      raf.step(300);
    });
    act(() => {
      raf.step(300);
    });
    act(() => {
      raf.step(300);
    });

    expect(renderSpies.fibaCourt).toHaveBeenCalledTimes(0);
    expect(renderSpies.drawingCanvas).toHaveBeenCalledTimes(0);
    expect(renderSpies.simulationBar).toHaveBeenCalledTimes(0);

    // Finish step 0 -> step 1 transition: PlaySimulationBar updates for the new step, court and canvas do not.
    act(() => {
      raf.step(900);
    });

    expect(renderSpies.fibaCourt).toHaveBeenCalledTimes(0);
    expect(renderSpies.drawingCanvas).toHaveBeenCalledTimes(0);
    expect(renderSpies.simulationBar).toHaveBeenCalledTimes(1);
  });
});
