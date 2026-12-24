import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { useCuervosStore } from '../store/useCuervosStore';

beforeEach(() => {
  localStorage.clear();
  useCuervosStore.setState(useCuervosStore.getInitialState(), true);
});

afterEach(() => {
  cleanup();
});
