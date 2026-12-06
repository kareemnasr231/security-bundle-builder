/**
 * Review lines are rows of one grid shared by the whole review list, passed down with
 * `subgrid`: item, stepper, price. The price column is as wide as the widest price (at least
 * "$999.99" plus the 4px price-cell padding), so every stepper lines up whatever the prices,
 * including the longer monthly plan price.
 */
export const REVIEW_LIST_GRID =
  'grid grid-cols-[minmax(0,1fr)_auto_minmax(52px,auto)] gap-x-12 md:grid-cols-[minmax(0,1fr)_auto_minmax(60px,auto)]';

/** A row (or a group of rows) spanning the review list grid. */
export const REVIEW_ROW = 'col-span-full grid grid-cols-subgrid';
