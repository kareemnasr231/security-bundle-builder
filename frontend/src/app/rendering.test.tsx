import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as StepperModule from '@/components/ui/QuantityStepper';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { createQueryClient } from './queryClient';

/**
 * Render-scope regression test. Every product card and review line renders exactly one
 * QuantityStepper, so counting stepper renders (keyed by appearance and item) shows which
 * cards and lines re-rendered after an interaction.
 */
const renders = vi.hoisted(() => [] as string[]);

vi.mock('@/components/ui/QuantityStepper', async (importOriginal) => {
  const actual = await importOriginal<typeof StepperModule>();
  return {
    ...actual,
    QuantityStepper: (props: Parameters<typeof actual.QuantityStepper>[0]) => {
      renders.push(`${props.appearance}:${props.itemLabel}`);
      return actual.QuantityStepper(props);
    },
  };
});

async function renderApp() {
  const user = userEvent.setup();
  render(<App queryClient={createQueryClient()} />);
  await screen.findByRole('heading', { level: 1 });
  return user;
}

const card = (name: string) => screen.getByRole('article', { name });

function rendersAfter(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const key of renders) counts[key] = (counts[key] ?? 0) + 1;
  return counts;
}

describe('render scope of a single quantity change', () => {
  beforeEach(() => {
    renders.length = 0;
  });

  it('re-renders only the changed card and its review line', async () => {
    const user = await renderApp();
    renders.length = 0;
    await user.click(within(card('Wyze Cam Pan v3')).getByRole('button', { name: /Increase/ }));
    expect(rendersAfter()).toEqual({
      'card:Wyze Cam Pan v3, White': 1,
      'review:Wyze Cam Pan v3, White': 1,
    });
  });

  it('adding a new product renders that card and the new line, not the others', async () => {
    const user = await renderApp();
    renders.length = 0;
    await user.click(
      within(card('Wyze Cam Floodlight v2')).getByRole('button', { name: /Increase/ }),
    );
    expect(rendersAfter()).toEqual({
      'card:Wyze Cam Floodlight v2, White': 1,
      'review:Wyze Cam Floodlight v2, White': 1,
    });
  });

  it('switching a colour renders only that card', async () => {
    const user = await renderApp();
    renders.length = 0;
    await user.click(within(card('Wyze Cam v4')).getByRole('radio', { name: 'Black' }));
    expect(rendersAfter()).toEqual({ 'card:Wyze Cam v4, Black': 1 });
  });
});
