import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { useCuervosStore } from './store/useCuervosStore';

describe('App bottom navigation', () => {
  it('switches between Pizarra, Plantilla, and Wiki sections', async () => {
    const user = userEvent.setup();
    render(<App />);

    const navs = screen.getAllByRole('navigation', { name: 'Secciones' });
    const bottomNav = navs.find((nav) => !nav.closest('header'));
    if (!bottomNav) {
      throw new Error('Expected mobile bottom navigation outside header');
    }

    const nav = within(bottomNav);
    expect(nav.getByRole('button', { name: 'Pizarra' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Reproducir simulación' })).toBeInTheDocument();

    await user.click(nav.getByRole('button', { name: 'Plantilla' }));
    expect(nav.getByRole('button', { name: 'Plantilla' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { name: 'Plantilla' })).toBeInTheDocument();
    expect(useCuervosStore.getState().activeTab).toBe('plantilla');

    await user.click(nav.getByRole('button', { name: 'Wiki' }));
    expect(nav.getByRole('button', { name: 'Wiki' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { name: 'Manual Táctico' })).toBeInTheDocument();
    expect(useCuervosStore.getState().activeTab).toBe('conocimiento');

    await user.click(nav.getByRole('button', { name: 'Pizarra' }));
    expect(nav.getByRole('button', { name: 'Pizarra' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Reproducir simulación' })).toBeInTheDocument();
    expect(useCuervosStore.getState().activeTab).toBe('pizarra');
  });
});
