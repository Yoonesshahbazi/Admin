/** @vitest-environment node */
import { describe, expect, it } from 'vitest';
import { formatGameStock, inStockCapacities, isGameInStock } from './gameStock';

describe('formatGameStock', () => {
  it('shows ناموجود when there are no in-stock offers', () => {
    expect(formatGameStock({ inStock: false, inStockCapacities: [] })).toEqual({
      inStock: false,
      label: 'ناموجود',
      capacities: [],
    });
  });

  it('shows a dash when the API has not sent stock fields yet', () => {
    expect(formatGameStock({ id: 'ps-old-api' })).toEqual({
      inStock: false,
      label: '—',
      capacities: [],
    });
  });

  it('lists in-stock capacity values', () => {
    const stock = formatGameStock({
      inStock: true,
      inStockCapacities: [3, 1, 1],
    });
    expect(isGameInStock({ inStock: true, inStockCapacities: [3, 1] })).toBe(true);
    expect(inStockCapacities({ inStockCapacities: [3, 1, 1] })).toEqual([1, 3]);
    expect(stock).toEqual({
      inStock: true,
      label: 'موجود',
      capacities: [1, 3],
      capacityLabel: 'ظرفیت ۱، ۳',
    });
  });
});
