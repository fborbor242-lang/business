import Decimal from 'decimal.js';

// Configure Decimal.js for financial calculations
Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export { Decimal };

export function toDecimal(value: unknown): Decimal {
  if (value === null || value === undefined) return new Decimal(0);
  return new Decimal(String(value));
}

export function formatLRD(amount: Decimal | string | number): string {
  const d = new Decimal(String(amount));
  return `L$ ${d.toFixed(2)}`;
}

export function formatUSD(amount: Decimal | string | number): string {
  const d = new Decimal(String(amount));
  return `$ ${d.toFixed(2)}`;
}

export function roundMoney(value: Decimal): Decimal {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export function calculateWeightedAverage(
  existingQty: Decimal,
  existingCost: Decimal,
  newQty: Decimal,
  newCost: Decimal,
): Decimal {
  const totalQty = existingQty.plus(newQty);
  if (totalQty.isZero()) return new Decimal(0);
  const totalCost = existingQty.times(existingCost).plus(newQty.times(newCost));
  return totalCost.div(totalQty);
}
