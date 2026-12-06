import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { createQueryClient } from './queryClient';

// An invalid bundled catalog (standalone mode: no API configured in tests).
vi.mock('@shared/catalog.json', () => ({ default: { schemaVersion: 1, products: 'invalid' } }));

describe('App with an invalid bundled catalog', () => {
  it('shows a generic error state instead of a blank page', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<App queryClient={createQueryClient()} />);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'The product catalog could not be loaded. Please refresh the page.',
    );
    // No validation details reach the page.
    expect(alert).not.toHaveTextContent(/schema|invalid|zod/i);
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    consoleError.mockRestore();
  });
});
