import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useCuervosStore } from '../../store/useCuervosStore';
import { TacticalManualView } from './TacticalManualView';

describe('TacticalManualView', () => {
  it('asks for confirmation before deleting a tactical card (cancel keeps, accept removes)', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    render(<TacticalManualView />);

    const targetTitle = 'Las 3 Reglas de Oro de Cuervos';
    const heading = screen.getByRole('heading', { name: targetTitle });
    const card = heading.closest('article');
    if (!card) {
      throw new Error(`Expected article card for "${targetTitle}"`);
    }

    confirmSpy.mockReturnValueOnce(false);
    await user.click(within(card).getByRole('button', { name: 'Eliminar principio' }));

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: targetTitle })).toBeInTheDocument();
    expect(
      useCuervosStore.getState().tacticalCards.some((c) => c.titulo === targetTitle)
    ).toBe(true);

    confirmSpy.mockReturnValueOnce(true);
    await user.click(within(card).getByRole('button', { name: 'Eliminar principio' }));

    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('heading', { name: targetTitle })).not.toBeInTheDocument();
    expect(
      useCuervosStore.getState().tacticalCards.some((c) => c.titulo === targetTitle)
    ).toBe(false);
  });
});
