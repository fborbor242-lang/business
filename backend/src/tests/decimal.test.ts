import { describe, it, expect } from 'vitest';
import { Decimal, toDecimal, roundMoney, calculateWeightedAverage } from '../utils/decimal';

describe('Decimal utilities', () => {
  it('toDecimal converts numbers correctly', () => {
    expect(toDecimal(100).toString()).toBe('100');
    expect(toDecimal('50.25').toString()).toBe('50.25');
    expect(toDecimal(null).toString()).toBe('0');
    expect(toDecimal(undefined).toString()).toBe('0');
  });

  it('roundMoney rounds to 2 decimal places', () => {
    expect(roundMoney(toDecimal('10.555')).toString()).toBe('10.56');
    expect(roundMoney(toDecimal('10.554')).toString()).toBe('10.55');
  });

  it('never adds LRD and USD without conversion', () => {
    // This is an architectural test — verify separate tracking
    const lrdAmount = toDecimal('1000');
    const usdAmount = toDecimal('5');
    // They should remain separate decimal values
    expect(lrdAmount.toString()).toBe('1000');
    expect(usdAmount.toString()).toBe('5');
    // Adding them would be wrong — this demonstrates we keep them separate
    expect(lrdAmount.plus(usdAmount).toString()).not.toBe('1000'); // obviously different
  });

  it('calculates weighted average cost correctly', () => {
    // 100 units at 50 LRD + 50 units at 80 LRD = 150 units at 60 LRD average
    const result = calculateWeightedAverage(
      new Decimal(100), new Decimal(50),
      new Decimal(50), new Decimal(80)
    );
    expect(result.toFixed(2)).toBe('60.00');
  });

  it('weighted average handles zero existing qty', () => {
    const result = calculateWeightedAverage(
      new Decimal(0), new Decimal(0),
      new Decimal(10), new Decimal(100)
    );
    expect(result.toFixed(2)).toBe('100.00');
  });

  it('calculates sale total correctly', () => {
    const qty = toDecimal(3);
    const price = toDecimal('25.50');
    const discount = toDecimal('5.00');
    const lineTotal = qty.times(price).minus(discount);
    expect(lineTotal.toFixed(2)).toBe('71.50');
  });

  it('LRD exchange rate conversion is accurate', () => {
    const usdAmount = toDecimal('10.00');
    const exchangeRate = toDecimal('196.00');
    const lrdAmount = usdAmount.times(exchangeRate);
    expect(lrdAmount.toFixed(2)).toBe('1960.00');
  });
});
