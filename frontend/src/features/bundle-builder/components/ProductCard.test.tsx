import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
    expect(
      within(card).getByRole('button', { name: 'Learn More about Wyze Cam v4' }),
    ).toHaveAttribute('aria-haspopup', 'dialog');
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

  it('opens product details from Learn More with catalog content only', async () => {
    const user = userEvent.setup();
    const cam = product('wyze-cam-v4');
    render(
      <ProductCard
        product={cam}
        activeVariant={cam.variants?.[1]}
        quantity={0}
        selected={false}
        {...handlers}
      />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Learn More about Wyze Cam v4' }));
    const dialog = screen.getByRole('dialog', { name: 'Wyze Cam v4' });
    if (cam.description) expect(within(dialog).getByText(cam.description)).toBeVisible();
    expect(within(dialog).getByText('$27.98')).toBeVisible();
    const colours = (cam.variants ?? []).map((v) => v.label).join(', ');
    expect(within(dialog).getByText(colours)).toBeVisible();
    const image = within(dialog).getByRole('img');
    expect(image).toHaveAttribute('src', cam.variants?.[1]?.image?.src ?? cam.image.src);

    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows a zero price as FREE', () => {
    const hub = product('wyze-sense-hub');
    render(
      <ProductCard product={hub} activeVariant={undefined} quantity={1} selected {...handlers} />,
    );
    expect(screen.getByText('FREE')).toBeVisible();
  });
});
