import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { QuantityStepper } from './QuantityStepper';

describe('QuantityStepper', () => {
  it('reports increment and decrement intent with labelled controls', async () => {
    const onIncrement = vi.fn();
    const onDecrement = vi.fn();
    render(
      <QuantityStepper
        appearance="card"
        value={2}
        itemLabel="Wyze Cam v4, White"
        onIncrement={onIncrement}
        onDecrement={onDecrement}
      />,
    );
    expect(screen.getByRole('group', { name: 'Quantity of Wyze Cam v4, White' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('2');
    await userEvent.click(
      screen.getByRole('button', { name: 'Increase quantity of Wyze Cam v4, White' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Decrease quantity of Wyze Cam v4, White' }),
    );
    expect(onIncrement).toHaveBeenCalledOnce();
    expect(onDecrement).toHaveBeenCalledOnce();
  });

  it('disables minus at zero', async () => {
    const onDecrement = vi.fn();
    render(
      <QuantityStepper
        appearance="review"
        value={0}
        itemLabel="Hub"
        onIncrement={vi.fn()}
        onDecrement={onDecrement}
      />,
    );
    const minus = screen.getByRole('button', { name: 'Decrease quantity of Hub' });
    expect(minus).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(minus);
    expect(onDecrement).not.toHaveBeenCalled();
  });

  it('announces changes only from the stepper that has focus', async () => {
    const user = userEvent.setup();
    render(
      <>
        <QuantityStepper
          appearance="card"
          value={1}
          itemLabel="Wyze Cam v4, White"
          onIncrement={vi.fn()}
          onDecrement={vi.fn()}
        />
        <QuantityStepper
          appearance="review"
          value={1}
          itemLabel="Wyze Cam v4, White"
          onIncrement={vi.fn()}
          onDecrement={vi.fn()}
        />
      </>,
    );
    const [cardOutput, reviewOutput] = screen.getAllByRole('status');
    expect(cardOutput).toHaveAttribute('aria-live', 'off');
    expect(reviewOutput).toHaveAttribute('aria-live', 'off');

    const [cardPlus, reviewPlus] = screen.getAllByRole('button', { name: /Increase/ });
    if (!cardPlus || !reviewPlus) throw new Error('missing buttons');
    await user.click(cardPlus);
    expect(cardOutput).toHaveAttribute('aria-live', 'polite');
    expect(reviewOutput).toHaveAttribute('aria-live', 'off');

    await user.click(reviewPlus);
    expect(cardOutput).toHaveAttribute('aria-live', 'off');
    expect(reviewOutput).toHaveAttribute('aria-live', 'polite');
  });
});
