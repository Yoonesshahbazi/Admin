const CAP_LABEL = {
  1: '۱',
  2: '۲',
  3: '۳',
};

export function inStockCapacities(game) {
  const raw = game?.inStockCapacities ?? game?.in_stock_capacities ?? [];
  return [...new Set(raw.map((n) => Number(n)).filter((n) => n > 0))].sort(
    (a, b) => a - b,
  );
}

export function isGameInStock(game) {
  if (typeof game?.inStock === 'boolean') return game.inStock;
  if (typeof game?.in_stock === 'boolean') return game.in_stock;
  return inStockCapacities(game).length > 0;
}

/** Short cell copy: ناموجود, or موجود + ظرفیت values. */
export function formatGameStock(game) {
  const hasFlag =
    typeof game?.inStock === 'boolean' || typeof game?.in_stock === 'boolean';
  const raw = game?.inStockCapacities ?? game?.in_stock_capacities;
  const caps = inStockCapacities(game);
  if (!hasFlag && raw == null) {
    return { inStock: false, label: '—', capacities: [] };
  }
  if (!isGameInStock(game) || !caps.length) {
    return { inStock: false, label: 'ناموجود', capacities: [] };
  }
  return {
    inStock: true,
    label: 'موجود',
    capacities: caps,
    capacityLabel: `ظرفیت ${caps.map((c) => CAP_LABEL[c] || String(c)).join('، ')}`,
  };
}
