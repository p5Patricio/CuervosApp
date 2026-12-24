import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useCuervosStore } from '../../store/useCuervosStore';
import { ScoutingView } from './ScoutingView';

describe('ScoutingView', () => {
  it('asks for confirmation before deleting a scouting card (cancel keeps, accept removes)', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    render(<ScoutingView />);

    const heading = screen.getByRole('heading', { name: 'Titanes del Sur' });
    const card = heading.closest('article');
    if (!card) {
      throw new Error('Expected article card for Titanes del Sur');
    }

    confirmSpy.mockReturnValueOnce(false);
    await user.click(within(card).getByRole('button', { name: 'Eliminar ficha de scouting' }));

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Titanes del Sur' })).toBeInTheDocument();
    expect(
      useCuervosStore.getState().scoutingCards.some((s) => s.nombreEquipo === 'Titanes del Sur')
    ).toBe(true);

    confirmSpy.mockReturnValueOnce(true);
    await user.click(within(card).getByRole('button', { name: 'Eliminar ficha de scouting' }));

    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('heading', { name: 'Titanes del Sur' })).not.toBeInTheDocument();
    expect(
      useCuervosStore.getState().scoutingCards.some((s) => s.nombreEquipo === 'Titanes del Sur')
    ).toBe(false);
  });
});
