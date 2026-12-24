import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useCuervosStore } from '../../store/useCuervosStore';
import { BackupModal } from './BackupModal';

function getFileInput(): HTMLInputElement {
  const dialog = screen.getByRole('dialog', { name: 'Persistencia y respaldo' });
  const input = dialog.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) {
    throw new Error('Expected file input inside BackupModal');
  }
  return input;
}

describe('BackupModal', () => {
  it('leaves store state unchanged when import confirmation is cancelled', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const beforePlayers = useCuervosStore.getState().players;

    const exported = JSON.parse(useCuervosStore.getState().exportDatabaseJson()) as {
      data: { players: typeof beforePlayers };
    };
    exported.data.players = [{ ...beforePlayers[0], nombre: 'Should Not Import' }];
    const file = new File([JSON.stringify(exported)], 'backup.json', { type: 'application/json' });

    render(<BackupModal isOpen={true} onClose={vi.fn()} />);

    await user.upload(getFileInput(), file);

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(useCuervosStore.getState().players).toEqual(beforePlayers);
  });

  it('shows an error message and keeps store state unchanged when importing a corrupt file', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const beforePlayers = useCuervosStore.getState().players;
    const corruptFile = new File(['{corrupt json'], 'corrupt.json', { type: 'application/json' });

    render(<BackupModal isOpen={true} onClose={vi.fn()} />);

    await user.upload(getFileInput(), corruptFile);

    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('Error: El archivo no tiene un formato válido de CuervosApp.');
    expect(useCuervosStore.getState().players).toEqual(beforePlayers);
  });

  it('replaces store data and shows a success message when importing a valid backup file', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const exported = JSON.parse(useCuervosStore.getState().exportDatabaseJson()) as {
      data: { players: ReturnType<typeof useCuervosStore.getState>['players'] };
    };
    exported.data.players = exported.data.players.map((p, idx) =>
      idx === 0 ? { ...p, nombre: 'Jugador Restaurado', dorsal: 99 } : p
    );
    const validFile = new File([JSON.stringify(exported)], 'valid-backup.json', {
      type: 'application/json',
    });

    render(<BackupModal isOpen={true} onClose={vi.fn()} />);

    await user.upload(getFileInput(), validFile);

    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('Base de datos restaurada correctamente.');
    expect(useCuervosStore.getState().players[0].nombre).toBe('Jugador Restaurado');
    expect(useCuervosStore.getState().players[0].dorsal).toBe(99);
  });
});
