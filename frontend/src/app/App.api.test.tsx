import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import rawCatalog from '@shared/catalog.json';
import { App } from './App';
import { createQueryClient } from './queryClient';

const API = 'http://api.test';

async function renderApp() {
  render(<App queryClient={createQueryClient()} />);
  await screen.findByRole('heading', { level: 1, name: 'Let’s get started!' });
}

const review = () => screen.getByRole('region', { name: 'Your security system' });
/** The total's visually hidden label is a child of the element holding the amount. */
const total = () =>
  within(review())
    .getByText(/^Total due today:/)
    .parentElement?.textContent.replace(/^Total due today:\s*/, '');

describe('App with the optional catalog API', () => {
  let warn: MockInstance<typeof console.warn>;
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    warn.mockRestore();
  });

  it('standalone: renders from the bundled JSON without a request', async () => {
    const fetchSpy = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('VITE_API_BASE_URL', '');
    await renderApp();
    expect(total()).toBe('$209.87');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('API-backed: renders the API catalog and the bundle stays fully functional', async () => {
    const remote = structuredClone(rawCatalog);
    remote.shipping.label = 'Express Shipping';
    const fetchSpy = vi.fn<typeof fetch>().mockResolvedValue(Response.json(remote));
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('VITE_API_BASE_URL', API);

    await renderApp();
    expect(fetchSpy).toHaveBeenCalledWith(`${API}/api/v1/catalog`, expect.any(Object));
    expect(within(review()).getByText('Express Shipping')).toBeVisible();

    const user = userEvent.setup();
    const pan = screen.getByRole('article', { name: 'Wyze Cam Pan v3' });
    await user.click(within(pan).getByRole('button', { name: /Increase/ }));
    expect(
      within(review()).getByRole('group', { name: 'Quantity of Wyze Cam Pan v3, White' }),
    ).toHaveTextContent('3');
    expect(total()).toBe('$244.85');
  });

  it('API-backed: falls back to the bundled catalog when the API fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch')),
    );
    vi.stubEnv('VITE_API_BASE_URL', API);
    await renderApp();
    expect(within(review()).getByText('Fast Shipping')).toBeVisible();
    expect(total()).toBe('$209.87');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('(network)'), expect.anything());
  });
});
