import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LiveAnnouncerProvider } from './LiveAnnouncer';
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

  it('announces the result of a press once, from the pressed stepper only', async () => {
    const user = userEvent.setup();
    // Two steppers showing the same quantity, like a product card and its review line.
    function SyncedPair() {
      const [value, setValue] = useState(1);
      const props = {
        value,
        itemLabel: 'Wyze Cam v4, White',
        onIncrement: () => {
          setValue((v) => v + 1);
        },
        onDecrement: () => {
          setValue((v) => v - 1);
        },
      };
      return (
        <>
          <QuantityStepper appearance="card" {...props} />
          <QuantityStepper appearance="review" {...props} />
        </>
      );
    }
    render(
      <LiveAnnouncerProvider>
        <SyncedPair />
      </LiveAnnouncerProvider>,
    );
    const announcer = screen.getByTestId('live-announcer');
    // Nothing on first render, and the quantity values themselves are not live regions.
    expect(announcer).toHaveTextContent('');
    for (const output of screen.getAllByRole('status', { name: /quantity$/ })) {
      expect(output).toHaveAttribute('aria-live', 'off');
    }

    const [cardPlus, reviewMinus] = [
      screen.getAllByRole('button', { name: /Increase/ })[0],
      screen.getAllByRole('button', { name: /Decrease/ })[1],
    ];
    if (!cardPlus || !reviewMinus) throw new Error('missing buttons');
    await user.click(cardPlus);
    expect(announcer).toHaveTextContent(/^Wyze Cam v4, White quantity 2$/);
    expect(announcer.children).toHaveLength(1);

    await user.click(reviewMinus);
    expect(announcer).toHaveTextContent(/^Wyze Cam v4, White quantity 1$/);

    // Keyboard activation announces too.
    cardPlus.focus();
    await user.keyboard('{Enter}');
    expect(announcer).toHaveTextContent(/^Wyze Cam v4, White quantity 2$/);
  });
});
