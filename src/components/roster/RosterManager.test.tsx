import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useCuervosStore } from '../../store/useCuervosStore';
import { RosterManager } from './RosterManager';

function getPlayerCard(name: string): HTMLElement {
  const heading = screen.getByRole('heading', { name });
  const card = heading.closest('article');
  if (!card) {
    throw new Error(`Expected article card for player "${name}"`);
  }
  return card;
}

describe('RosterManager and PlayerCard', () => {
  it('asks for confirmation before deleting a player (cancel keeps, accept removes)', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    render(<RosterManager />);

    const targetName = 'Fede "Pulmón" Carrizo';
    const card = getPlayerCard(targetName);

    confirmSpy.mockReturnValueOnce(false);
    await user.click(within(card).getByRole('button', { name: 'Eliminar jugador' }));

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: targetName })).toBeInTheDocument();
    expect(useCuervosStore.getState().players.some((p) => p.nombre === targetName)).toBe(true);

    confirmSpy.mockReturnValueOnce(true);
    await user.click(within(card).getByRole('button', { name: 'Eliminar jugador' }));

    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('heading', { name: targetName })).not.toBeInTheDocument();
    expect(useCuervosStore.getState().players.some((p) => p.nombre === targetName)).toBe(false);
  });

  it('updates fouls with +/- buttons and disables + at 5 fouls', async () => {
    const user = userEvent.setup();
    render(<RosterManager />);

    const card = getPlayerCard('Drigo "El Muro"');
    const cardQueries = within(card);
    const decrementBtn = cardQueries.getByRole('button', { name: 'Restar falta' });
    const incrementBtn = cardQueries.getByRole('button', { name: 'Sumar falta' });

    expect(cardQueries.getByText('0/5')).toBeInTheDocument();
    expect(decrementBtn).toBeDisabled();
    expect(incrementBtn).toBeEnabled();

    for (let i = 0; i < 5; i++) {
      await user.click(incrementBtn);
    }

    expect(cardQueries.getByText('5/5 · Fuera')).toBeInTheDocument();
    expect(incrementBtn).toBeDisabled();
    expect(decrementBtn).toBeEnabled();
    expect(useCuervosStore.getState().players.find((p) => p.id === 'player-1')?.faltasEnVivo).toBe(5);

    await user.click(decrementBtn);

    expect(cardQueries.getByText('4/5')).toBeInTheDocument();
    expect(incrementBtn).toBeEnabled();
    expect(useCuervosStore.getState().players.find((p) => p.id === 'player-1')?.faltasEnVivo).toBe(4);
  });

  it('adds a new player to the store through the modal form', async () => {
    const user = userEvent.setup();
    render(<RosterManager />);

    await user.click(screen.getByRole('button', { name: 'Jugador' }));
    expect(screen.getByRole('heading', { name: 'Nuevo jugador' })).toBeInTheDocument();

    const nameInput = screen.getByRole('textbox');
    await user.type(nameInput, 'Lucas "Flecha" Ramos');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.queryByRole('heading', { name: 'Nuevo jugador' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lucas "Flecha" Ramos' })).toBeInTheDocument();
    expect(
      useCuervosStore.getState().players.some((p) => p.nombre === 'Lucas "Flecha" Ramos')
    ).toBe(true);
  });

  it('updates a player name when editing through the modal form', async () => {
    const user = userEvent.setup();
    render(<RosterManager />);

    const card = getPlayerCard('Drigo "El Muro"');
    await user.click(within(card).getByRole('button', { name: 'Editar jugador' }));

    expect(screen.getByRole('heading', { name: 'Editar jugador' })).toBeInTheDocument();
    const nameInput = screen.getByRole('textbox');
    expect(nameInput).toHaveValue('Drigo "El Muro"');

    await user.clear(nameInput);
    await user.type(nameInput, 'Rodrigo "La Muralla"');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByRole('heading', { name: 'Rodrigo "La Muralla"' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Drigo "El Muro"' })).not.toBeInTheDocument();
    expect(useCuervosStore.getState().players.find((p) => p.id === 'player-1')?.nombre).toBe(
      'Rodrigo "La Muralla"'
    );
  });

  it('shows a Plan B recommendation after a starter reaches 4 fouls through the UI', async () => {
    const user = userEvent.setup();
    render(<RosterManager />);

    expect(screen.getByText('Plan A en marcha')).toBeInTheDocument();

    const drigoCard = getPlayerCard('Drigo "El Muro"');
    const incrementBtn = within(drigoCard).getByRole('button', { name: 'Sumar falta' });

    for (let i = 0; i < 4; i++) {
      await user.click(incrementBtn);
    }

    expect(screen.queryByText('Plan A en marcha')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Emergencia: Ancla Central fuera' })).toBeInTheDocument();
    expect(screen.getByText('Sale · 4 faltas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aplicar en pizarra' })).toBeInTheDocument();
  });
});
