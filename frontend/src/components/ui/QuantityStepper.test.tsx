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
});
