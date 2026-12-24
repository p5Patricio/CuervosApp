import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useCuervosStore } from '../../store/useCuervosStore';
import { MatchLogsView } from './MatchLogsView';

function getMatchCard(rivalName: string): HTMLElement {
  const rivalLabel = screen.getByText(rivalName);
  const card = rivalLabel.closest('article');
  if (!card) {
    throw new Error(`Expected article card for match against "${rivalName}"`);
  }
  return card;
}

describe('MatchLogsView', () => {
  it('displays Empate for a stored tied match even when its stored resultado is Victoria', () => {
    useCuervosStore.setState({
      matchLogs: [
        {
          id: 'match-stale-tie',
          fecha: '22 Oct 2026',
          equipoRival: 'Rivales Empate',
          q1: { cuervos: 15, rival: 15 },
          q2: { cuervos: 15, rival: 15 },
          q3: { cuervos: 15, rival: 15 },
          q4: { cuervos: 15, rival: 15 },
          defensaMasEfectiva: 'Zona 2-1-2 Compacta',
          nivelEnergiaQ4: 'Media (Aguantamos)',
          resultado: 'Victoria',
          notasTacticas: 'Partido igualado.',
        },
      ],
    });

    render(<MatchLogsView />);

    const card = getMatchCard('Rivales Empate');
    expect(within(card).getByText('Empate')).toBeInTheDocument();
    expect(within(card).queryByText('Victoria')).not.toBeInTheDocument();
  });

  it('stores Empate when creating a tied match through the form', async () => {
    const user = userEvent.setup();
    render(<MatchLogsView />);

    await user.click(screen.getByRole('button', { name: 'Partido' }));
    await user.type(screen.getByPlaceholderText(/Búfalos del Norte/i), 'Empate Club');

    // Default quarters sum to 67-57; changing Q4 Cuervos from 20 to 10 ties the score at 57-57.
    fireEvent.change(screen.getByLabelText('Q4 Cuervos'), { target: { value: '10' } });

    await user.click(screen.getByRole('button', { name: 'Guardar partido' }));

    const created = useCuervosStore
      .getState()
      .matchLogs.find((m) => m.equipoRival === 'Empate Club');
    expect(created).toBeDefined();
    expect(created?.resultado).toBe('Empate');

    const card = getMatchCard('Empate Club');
    expect(within(card).getByText('Empate')).toBeInTheDocument();
  });

  it('asks for confirmation before deleting a match record (cancel keeps, accept removes)', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    render(<MatchLogsView />);

    const card = getMatchCard('Titanes del Sur');

    confirmSpy.mockReturnValueOnce(false);
    await user.click(within(card).getByRole('button', { name: 'Eliminar registro' }));

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Titanes del Sur')).toBeInTheDocument();
    expect(
      useCuervosStore.getState().matchLogs.some((m) => m.equipoRival === 'Titanes del Sur')
    ).toBe(true);

    confirmSpy.mockReturnValueOnce(true);
    await user.click(within(card).getByRole('button', { name: 'Eliminar registro' }));

    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('Titanes del Sur')).not.toBeInTheDocument();
    expect(
      useCuervosStore.getState().matchLogs.some((m) => m.equipoRival === 'Titanes del Sur')
    ).toBe(false);
  });
});
