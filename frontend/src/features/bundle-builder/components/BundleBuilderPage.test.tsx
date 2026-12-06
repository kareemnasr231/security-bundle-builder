import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { bundledCatalog } from '@/test/catalog';
import type { BundleActions } from '../actions';
import { BundleStoreProvider } from '../state/BundleStoreProvider';
import { BundleBuilderPage } from './BundleBuilderPage';

function renderPage() {
  const actions: BundleActions = {
    increment: vi.fn(),
    decrement: vi.fn(),
    setActiveVariant: vi.fn(),
    checkout: vi.fn(),
    saveForLater: vi.fn(),
  };
  render(
    <BundleStoreProvider
      catalog={bundledCatalog}
      initialConfiguration={bundledCatalog.defaultConfiguration}
    >
      <BundleBuilderPage catalog={bundledCatalog} actions={actions} />
    </BundleStoreProvider>,
  );
  return { actions, user: userEvent.setup() };
}

function groupAt(groups: HTMLElement[], index: number): HTMLElement {
  const group = groups[index];
  if (!group) throw new Error(`missing review group ${String(index)}`);
  return group;
}

const stepHeader = (name: RegExp) => screen.getByRole('button', { name });
const openStepPanels = () => screen.queryAllByRole('region', { name: /^Step \d of 4/ });

describe('BundleBuilderPage accordion', () => {
  it('opens step 1 only, with its count, on load', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Let’s get started!' })).toBeVisible();
    expect(stepHeader(/Step 1 of 4.*Choose your cameras/)).toHaveAttribute('aria-expanded', 'true');
    for (const name of [/Step 2 of 4/, /Step 3 of 4/, /Step 4 of 4/]) {
      expect(stepHeader(name)).toHaveAttribute('aria-expanded', 'false');
    }
    const region = screen.getByRole('region', { name: /Choose your cameras/ });
    expect(within(region).getAllByRole('article')).toHaveLength(5);
    expect(stepHeader(/Step 1 of 4/)).toHaveTextContent('2 selected');
  });

  it('keeps at most one step open and lets the open step collapse', async () => {
    const { user } = renderPage();
    await user.click(stepHeader(/Step 3 of 4/));
    expect(stepHeader(/Step 3 of 4/)).toHaveAttribute('aria-expanded', 'true');
    expect(stepHeader(/Step 1 of 4/)).toHaveAttribute('aria-expanded', 'false');
    expect(openStepPanels()).toHaveLength(1);

    await user.click(stepHeader(/Step 3 of 4/));
    expect(openStepPanels()).toHaveLength(0);
  });

  it('"Next" opens and focuses the following step, and the last step focuses the review', async () => {
    const { user } = renderPage();
    await user.click(screen.getByRole('button', { name: 'Next: Choose your plan' }));
    expect(stepHeader(/Step 2 of 4/)).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => {
      expect(stepHeader(/Step 2 of 4/)).toHaveFocus();
    });

    await user.click(stepHeader(/Step 4 of 4/));
    await user.click(screen.getByRole('button', { name: 'Next: Review' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Your security system' })).toHaveFocus();
  });

  it('reports card intents through the actions interface', async () => {
    const { actions, user } = renderPage();
    const pan = screen.getByRole('article', { name: 'Wyze Cam Pan v3' });
    await user.click(within(pan).getByRole('button', { name: /Increase/ }));
    await user.click(within(pan).getByRole('radio', { name: 'Black' }));
    expect(actions.increment).toHaveBeenCalledWith('wyze-cam-pan-v3:white');
    expect(actions.setActiveVariant).toHaveBeenCalledWith('wyze-cam-pan-v3', 'black');
  });
});

describe('BundleBuilderPage review panel', () => {
  it('groups the default configuration in review order with variant names', () => {
    renderPage();
    const review = screen.getByRole('region', { name: 'Your security system' });
    const groups = within(review).getAllByRole('region');
    expect(groups.map((g) => g.getAttribute('aria-label'))).toEqual([
      'Cameras',
      'Sensors',
      'Accessories',
      'Plan',
    ]);
    const cameras = within(groupAt(groups, 0)).getAllByRole('listitem');
    expect(cameras.map((li) => li.textContent)).toEqual([
      expect.stringContaining('Wyze Cam v4White'),
      expect.stringContaining('Wyze Cam Pan v3White'),
    ]);
    // The plan line has its own stepper, limited to one.
    const planStepper = within(groupAt(groups, 3)).getByRole('group', {
      name: 'Quantity of Cam Unlimited',
    });
    expect(within(planStepper).getByRole('button', { name: /Increase/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(within(groupAt(groups, 3)).getByText('$9.99/mo')).toBeVisible();
  });

  it('shows the approved totals, savings, financing label and actions', async () => {
    const { actions, user } = renderPage();
    const review = screen.getByRole('region', { name: 'Your security system' });
    expect(within(review).getByText('$209.87')).toBeVisible();
    expect(within(review).getByText('$260.79')).toBeVisible();
    expect(
      within(review).getByText('Congrats! You’re saving $50.92 on your security bundle!'),
    ).toBeVisible();
    expect(within(review).getByText('Financing available')).toBeVisible();
    expect(within(review).getByText('Fast Shipping')).toBeVisible();

    await user.click(within(review).getByRole('button', { name: 'Checkout' }));
    await user.click(within(review).getByRole('button', { name: 'Save my system for later' }));
    expect(actions.checkout).toHaveBeenCalledOnce();
    expect(actions.saveForLater).toHaveBeenCalledOnce();
  });
});
