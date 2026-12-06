import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bundledCatalog } from '@/services/catalog/bundledCatalog';
import type { Product } from '@/services/catalog/schema';
import { ProductCard } from './ProductCard';

const product = (id: string): Product => {
  const found = bundledCatalog.products.find((p) => p.id === id);
  if (!found) throw new Error(`missing product ${id}`);
  return found;
};

const handlers = { onIncrement: vi.fn(), onDecrement: vi.fn(), onVariantChange: vi.fn() };

describe('ProductCard', () => {
  it('renders catalog content: badge, prices, variants and the active variant', () => {
    const cam = product('wyze-cam-v4');
    render(
      <ProductCard
        product={cam}
        activeVariant={cam.variants?.[0]}
        quantity={1}
        selected
        {...handlers}
      />,
    );
    const card = screen.getByRole('article', { name: 'Wyze Cam v4' });
    expect(card).toHaveAttribute('data-selected', 'true');
    expect(within(card).getByText('Save 22%')).toBeVisible();
    expect(within(card).getByText('$35.98')).toBeVisible();
    expect(within(card).getByText('$27.98')).toBeVisible();
    expect(within(card).getByText('Learn More').closest('a, button')).toBeNull();
    expect(within(card).getByRole('radio', { name: 'White' })).toBeChecked();
    expect(within(card).getByRole('status')).toHaveTextContent('1');
  });

  it('omits the variant selector and badge when the product has none', () => {
    render(
      <ProductCard
        product={product('wyze-duo-cam-doorbell')}
        activeVariant={undefined}
        quantity={0}
        selected={false}
        {...handlers}
      />,
    );
    const card = screen.getByRole('article', { name: 'Wyze Duo Cam Doorbell' });
    expect(card).toHaveAttribute('data-selected', 'false');
    expect(within(card).queryByRole('radiogroup')).toBeNull();
    expect(within(card).queryByText(/^Save /)).toBeNull();
    expect(
      within(card).getByRole('button', { name: 'Decrease quantity of Wyze Duo Cam Doorbell' }),
    ).toHaveAttribute('aria-disabled', 'true');
  });
});
