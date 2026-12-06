import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { VariantSelector, type VariantOption } from './VariantSelector';

const OPTIONS: VariantOption[] = [
  { id: 'white', label: 'White' },
  { id: 'grey', label: 'Grey' },
  { id: 'black', label: 'Black' },
];

function Harness({ onChange }: { onChange: (id: string) => void }) {
  const [value, setValue] = useState('white');
  return (
    <VariantSelector
      label="Wyze Cam v4 colour"
      options={OPTIONS}
      value={value}
      onChange={(id) => {
        setValue(id);
        onChange(id);
      }}
    />
  );
}

describe('VariantSelector', () => {
  it('is a radio group with a single tab stop on the checked chip', () => {
    render(<Harness onChange={vi.fn()} />);
    expect(screen.getByRole('radiogroup', { name: 'Wyze Cam v4 colour' })).toBeVisible();
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    expect(screen.getByRole('radio', { name: 'White' })).toBeChecked();
  });

  it('selects with click and arrow / Home / End keys, wrapping around', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);

    await user.click(screen.getByRole('radio', { name: 'Grey' }));
    expect(screen.getByRole('radio', { name: 'Grey' })).toBeChecked();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Black' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'White' })).toBeChecked();
    await user.keyboard('{End}');
    expect(screen.getByRole('radio', { name: 'Black' })).toBeChecked();
    await user.keyboard('{Home}{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Black' })).toHaveFocus();
    expect(onChange.mock.calls.map(([id]) => id as string)).toEqual([
      'grey',
      'black',
      'white',
      'black',
      'white',
      'black',
    ]);
  });
});
