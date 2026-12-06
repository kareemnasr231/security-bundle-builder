import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '@/features/bundle-builder/persistence/savedConfiguration';
import { App } from './App';
import { createQueryClient } from './queryClient';

async function renderApp() {
  const user = userEvent.setup();
  const view = render(<App queryClient={createQueryClient()} />);
  await screen.findByRole('heading', { level: 1, name: 'Let’s get started!' });
  return { user, ...view };
}

const card = (name: string) => screen.getByRole('article', { name });
const review = () => screen.getByRole('region', { name: 'Your security system' });
const cardQuantity = (name: string) => within(card(name)).getByRole('status').textContent;
const reviewLine = (itemLabel: string) =>
  within(review()).queryByRole('group', { name: `Quantity of ${itemLabel}` });
const requiredReviewLine = (itemLabel: string) =>
  within(review()).getByRole('group', { name: `Quantity of ${itemLabel}` });
const reviewQuantity = (itemLabel: string) => {
  const line = reviewLine(itemLabel);
  return line ? within(line).getByRole('status').textContent : null;
};
const stepHeader = (step: number) =>
  screen.getByRole('button', { name: new RegExp(`^Step ${String(step)} of 4`) });
const checkoutBar = () => screen.getByRole('complementary', { name: 'Order total' });
/** The total's visually hidden label is a child of the element holding the amount. */
const total = () =>
  within(review())
    .getByText(/^Total due today:/)
    .parentElement?.textContent.replace(/^Total due today:\s*/, '');

describe('App', () => {
  it('loads the catalog and renders the default configuration', async () => {
    await renderApp();
    expect(total()).toBe('$209.87');
    expect(within(review()).getByText('$260.79')).toBeVisible();
    expect(stepHeader(1)).toHaveTextContent('2 selected');
  });

  it('keeps card and review quantities in sync in both directions', async () => {
    const { user } = await renderApp();
    await user.click(within(card('Wyze Cam Pan v3')).getByRole('button', { name: /Increase/ }));
    expect(cardQuantity('Wyze Cam Pan v3')).toBe('3');
    expect(reviewQuantity('Wyze Cam Pan v3, White')).toBe('3');

    const line = requiredReviewLine('Wyze Cam Pan v3, White');
    await user.click(within(line).getByRole('button', { name: /Decrease/ }));
    await user.click(within(line).getByRole('button', { name: /Decrease/ }));
    expect(cardQuantity('Wyze Cam Pan v3')).toBe('1');
    expect(reviewQuantity('Wyze Cam Pan v3, White')).toBe('1');
  });

  it('tracks variants independently and preserves quantities when switching', async () => {
    const { user } = await renderApp();
    const cam = () => card('Wyze Cam v4');
    await user.click(within(cam()).getByRole('radio', { name: 'Black' }));
    expect(cardQuantity('Wyze Cam v4')).toBe('0');
    await user.click(
      within(cam()).getByRole('button', { name: 'Increase quantity of Wyze Cam v4, Black' }),
    );
    await user.click(
      within(cam()).getByRole('button', { name: 'Increase quantity of Wyze Cam v4, Black' }),
    );

    expect(reviewQuantity('Wyze Cam v4, White')).toBe('1');
    expect(reviewQuantity('Wyze Cam v4, Black')).toBe('2');
    // Distinct products, not units or variants.
    expect(stepHeader(1)).toHaveTextContent('2 selected');

    await user.click(within(cam()).getByRole('radio', { name: 'White' }));
    expect(cardQuantity('Wyze Cam v4')).toBe('1');
    expect(reviewQuantity('Wyze Cam v4, Black')).toBe('2');
  });

  it('removes zero-quantity lines and derives selection from all variants', async () => {
    const { user } = await renderApp();
    const line = requiredReviewLine('Wyze Cam v4, White');
    await user.click(within(line).getByRole('button', { name: /Decrease/ }));

    expect(reviewLine('Wyze Cam v4, White')).toBeNull();
    expect(card('Wyze Cam v4')).toHaveAttribute('data-selected', 'false');
    expect(stepHeader(1)).toHaveTextContent('1 selected');
    expect(
      within(card('Wyze Cam v4')).getByRole('button', {
        name: 'Decrease quantity of Wyze Cam v4, White',
      }),
    ).toHaveAttribute('aria-disabled', 'true');

    // Selecting another variant marks the card selected again.
    await user.click(within(card('Wyze Cam v4')).getByRole('radio', { name: 'Grey' }));
    await user.click(within(card('Wyze Cam v4')).getByRole('button', { name: /Increase/ }));
    expect(card('Wyze Cam v4')).toHaveAttribute('data-selected', 'true');
  });

  it('updates totals, compare-at and savings dynamically', async () => {
    const { user } = await renderApp();
    await user.click(
      within(card('Wyze Cam Floodlight v2')).getByRole('button', { name: /Increase/ }),
    );
    expect(total()).toBe('$279.85');
    expect(within(review()).getByText('$350.77')).toBeVisible();
    expect(within(review()).getByText(/You’re saving \$70\.92/)).toBeVisible();
  });

  it('treats Cam Unlimited as a single optional subscription', async () => {
    const { user } = await renderApp();
    await user.click(stepHeader(2));
    const plan = card('Cam Unlimited');
    expect(within(plan).getByRole('button', { name: /Increase/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(within(review()).getByText('$9.99/mo')).toBeVisible();

    await user.click(within(plan).getByRole('button', { name: /Decrease/ }));
    expect(within(review()).queryByRole('region', { name: 'Plan' })).toBeNull();
    expect(total()).toBe('$199.88');
    expect(within(review()).getByText(/You’re saving \$47\.92/)).toBeVisible();

    await user.click(within(plan).getByRole('button', { name: /Increase/ }));
    expect(within(review()).getByRole('region', { name: 'Plan' })).toBeVisible();
    expect(total()).toBe('$209.87');
  });

  it('gives the plan review line a 0–1 stepper kept in sync with the plan card', async () => {
    const { user } = await renderApp();
    await user.click(stepHeader(2));
    const planLine = requiredReviewLine('Cam Unlimited');
    expect(within(planLine).getByRole('status')).toHaveTextContent('1');
    expect(within(planLine).getByRole('button', { name: /Increase/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    // Remove the plan from the review panel: the line and its group go, focus moves to the
    // review heading, the card follows and the first-month charge leaves the total.
    await user.click(within(planLine).getByRole('button', { name: /Decrease/ }));
    expect(reviewLine('Cam Unlimited')).toBeNull();
    expect(within(review()).queryByRole('region', { name: 'Plan' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Your security system' })).toHaveFocus();
    expect(cardQuantity('Cam Unlimited')).toBe('0');
    expect(total()).toBe('$199.88');

    // Re-add it from the card: the review line comes back with its stepper and monthly price.
    await user.click(within(card('Cam Unlimited')).getByRole('button', { name: /Increase/ }));
    expect(reviewQuantity('Cam Unlimited')).toBe('1');
    expect(within(review()).getByText('$9.99/mo')).toBeVisible();
    expect(total()).toBe('$209.87');
  });

  it('shows zero-priced items as FREE on the card and in the review', async () => {
    const { user } = await renderApp();
    await user.click(stepHeader(3));
    expect(within(card('Wyze Sense Hub (Required)')).getByText('FREE')).toBeVisible();
    const sensors = within(review()).getByRole('region', { name: 'Sensors' });
    expect(within(sensors).getAllByText('FREE').length).toBeGreaterThan(0);
  });

  it('saves explicitly and restores quantities and active variants after a reload', async () => {
    const first = await renderApp();
    const { user } = first;
    await user.click(within(card('Wyze Cam v4')).getByRole('radio', { name: 'Black' }));
    await user.click(within(card('Wyze Cam v4')).getByRole('button', { name: /Increase/ }));
    // Nothing is persisted until the user asks.
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Save my system for later' }));
    expect(within(review()).getByRole('status', { name: '' })).toHaveTextContent(
      /Your system is saved/,
    );
    first.unmount();

    await renderApp();
    expect(within(card('Wyze Cam v4')).getByRole('radio', { name: 'Black' })).toBeChecked();
    expect(cardQuantity('Wyze Cam v4')).toBe('1');
    expect(reviewQuantity('Wyze Cam v4, White')).toBe('1');
    expect(total()).toBe('$237.85');
  });

  it('restores a saved empty system and shows the empty review and checkout', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, items: {}, activeVariant: {} }));
    const { user } = await renderApp();
    expect(within(review()).getByText(/No products selected yet/)).toBeVisible();
    expect(stepHeader(1)).toHaveTextContent('0 selected');
    expect(total()).toBe('$0.00');

    await user.click(within(review()).getByRole('button', { name: 'Checkout' }));
    const dialog = screen.getByRole('dialog', { name: 'Your system is empty' });
    await user.click(within(dialog).getByRole('button', { name: 'Back to my system' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('re-inserts the save message on a repeated save and replaces it on any edit', async () => {
    const { user } = await renderApp();
    const status = () => within(review()).getByRole('status', { name: '' });
    const save = () => user.click(screen.getByRole('button', { name: 'Save my system for later' }));
    await save();
    const firstText = status().firstChild;
    await save();
    expect(status()).toHaveTextContent(/Your system is saved/);
    // A new text node is what makes assistive technology announce the live region again.
    expect(status().firstChild).not.toBe(firstText);

    await user.click(within(card('Wyze Cam v4')).getByRole('radio', { name: 'Black' }));
    expect(status()).toHaveTextContent('You have unsaved changes.');
  });

  it('shows unsaved changes only while the system differs from the saved one', async () => {
    const { user } = await renderApp();
    const status = () => within(review()).getByRole('status', { name: '' });
    const increase = () =>
      user.click(within(card('Wyze Cam v4')).getByRole('button', { name: /Increase/ }));
    const decrease = () =>
      user.click(within(card('Wyze Cam v4')).getByRole('button', { name: /Decrease/ }));

    // Nothing saved yet: edits are not flagged.
    await increase();
    expect(status()).toBeEmptyDOMElement();

    await user.click(screen.getByRole('button', { name: 'Save my system for later' }));
    expect(status()).toHaveTextContent(/Your system is saved/);

    await decrease();
    expect(status()).toHaveTextContent('You have unsaved changes.');
    // Reverting to the saved configuration clears the flag.
    await increase();
    expect(status()).toBeEmptyDOMElement();
    // A colour change is a change too, and switching back reverts it.
    await user.click(within(card('Wyze Cam v4')).getByRole('radio', { name: 'Black' }));
    expect(status()).toHaveTextContent('You have unsaved changes.');
    await user.click(within(card('Wyze Cam v4')).getByRole('radio', { name: 'White' }));
    expect(status()).toBeEmptyDOMElement();
  });

  it('compares against a restored saved system, including a saved empty one', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, items: {}, activeVariant: {} }));
    const { user } = await renderApp();
    const status = () => within(review()).getByRole('status', { name: '' });
    expect(status()).toBeEmptyDOMElement();
    await user.click(within(card('Wyze Cam v4')).getByRole('button', { name: /Increase/ }));
    expect(status()).toHaveTextContent('You have unsaved changes.');
    await user.click(within(card('Wyze Cam v4')).getByRole('button', { name: /Decrease/ }));
    expect(status()).toBeEmptyDOMElement();
  });

  it('falls back to the default configuration when saved data is invalid', async () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    await renderApp();
    expect(total()).toBe('$209.87');
  });

  it('reports a storage failure inline', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    const { user } = await renderApp();
    await user.click(screen.getByRole('button', { name: 'Save my system for later' }));
    expect(within(review()).getByText(/couldn’t save your system/)).toBeVisible();
    setItem.mockRestore();
  });

  it('does not treat a failed save as saved', async () => {
    const { user } = await renderApp();
    const status = () => within(review()).getByRole('status', { name: '' });
    const save = () => user.click(screen.getByRole('button', { name: 'Save my system for later' }));
    await save();
    await user.click(within(card('Wyze Cam v4')).getByRole('button', { name: /Increase/ }));

    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    await save();
    expect(status()).toHaveTextContent(/couldn’t save your system/);
    setItem.mockRestore();

    // The change is still unsaved: the next edit shows it again.
    await user.click(within(card('Wyze Cam v4')).getByRole('button', { name: /Increase/ }));
    expect(status()).toHaveTextContent('You have unsaved changes.');
  });

  it('shows a checkout confirmation with the current bundle and total', async () => {
    const { user } = await renderApp();
    await user.click(within(review()).getByRole('button', { name: 'Checkout' }));
    const dialog = screen.getByRole('dialog', { name: 'Your order summary' });
    expect(within(dialog).getByText('Wyze Cam Pan v3')).toBeVisible();
    expect(within(dialog).getByText('$69.96')).toBeVisible();
    expect(within(dialog).getByText('$209.87')).toBeVisible();
    expect(
      within(dialog).getByText(/first month of Cam Unlimited, then \$9\.99\/mo/),
    ).toBeVisible();
    expect(within(dialog).getByText(/doesn’t take payment/)).toBeVisible();

    await user.click(within(dialog).getByRole('button', { name: 'Back to my system' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the checkout bar total live and opens the same checkout dialog', async () => {
    const { user } = await renderApp();
    expect(within(checkoutBar()).getByText('$209.87')).toBeVisible();
    await user.click(
      within(card('Wyze Cam Floodlight v2')).getByRole('button', { name: /Increase/ }),
    );
    expect(within(checkoutBar()).getByText('$279.85')).toBeVisible();
    // Not a live region: the stepper already announces the change.
    expect(within(checkoutBar()).queryByRole('status')).toBeNull();

    await user.click(within(checkoutBar()).getByRole('button', { name: 'Checkout' }));
    const dialog = screen.getByRole('dialog', { name: 'Your order summary' });
    expect(within(dialog).getByText('$279.85')).toBeVisible();
  });

  it('opens checkout from the bar for an empty system', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, items: {}, activeVariant: {} }));
    const { user } = await renderApp();
    expect(within(checkoutBar()).getByText('$0.00')).toBeVisible();
    await user.click(within(checkoutBar()).getByRole('button', { name: 'Checkout' }));
    expect(screen.getByRole('dialog', { name: 'Your system is empty' })).toBeVisible();
  });
});
