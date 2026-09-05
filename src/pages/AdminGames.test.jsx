/** @vitest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { formatGameStock } from '../utils/gameStock';

const src = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), 'AdminGames.jsx'),
  'utf8',
);

describe('AdminGames stock column', () => {
  it('renders موجودی after console, using formatGameStock', () => {
    expect(src).toContain('<th>موجودی</th>');
    expect(src).toContain('<StockCell game={g} />');
    expect(src).toContain("from '../utils/gameStock'");
    expect(src).toContain('لیست بازی‌ها بارگذاری نشد.');
  });

  it('maps API stock fields to cell copy', () => {
    expect(formatGameStock({ inStock: true, inStockCapacities: [2, 3] }).capacityLabel).toBe(
      'ظرفیت ۲، ۳',
    );
    expect(formatGameStock({ inStock: false, inStockCapacities: [] }).label).toBe('ناموجود');
  });
});
