import type { ReactElement } from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '../../lib/storageKey';
import { ErrorBoundary } from './ErrorBoundary';

function ThrowingChild(): ReactElement {
  throw new Error('Render crash');
}

describe('ErrorBoundary', () => {
  it('renders children when no error is thrown', () => {
    render(
      <ErrorBoundary>
        <div>Healthy view</div>
      </ErrorBoundary>
    );

    expect(screen.getByText('Healthy view')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows an alert with all three recovery actions when a child throws and saved data exists', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { players: [] }, version: 2 }));
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>
    );

    const alert = screen.getByRole('alert');
    expect(within(alert).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Descargar datos guardados' })).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Restaurar datos iniciales' })).toBeInTheDocument();
    expect(consoleErrorSpy).toHaveBeenCalled();
  });
});
