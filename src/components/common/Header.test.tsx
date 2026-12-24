import { Profiler, type ProfilerOnRenderCallback } from 'react';
import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useCuervosStore } from '../../store/useCuervosStore';
import { Header } from './Header';

describe('Header render isolation', () => {
  it('does not re-render when a token moves or a foul is added, and re-renders when activeTab changes', () => {
    let renderCount = 0;
    const handleRender: ProfilerOnRenderCallback = () => {
      renderCount += 1;
    };

    render(
      <Profiler id="Header" onRender={handleRender}>
        <Header />
      </Profiler>
    );

    expect(renderCount).toBe(1);

    act(() => {
      useCuervosStore.getState().updateTokenPosition('c-1', 65, 50);
    });
    expect(renderCount).toBe(1);

    act(() => {
      useCuervosStore.getState().incrementFouls('player-1');
    });
    expect(renderCount).toBe(1);

    act(() => {
      useCuervosStore.getState().setActiveTab('plantilla');
    });
    expect(renderCount).toBe(2);
  });
});
