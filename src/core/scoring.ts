import type { BigNum } from '../data/schemas';

export function big(value: number, exponent = 0): BigNum {
  if (!Number.isFinite(value) || value < 0 || !Number.isSafeInteger(exponent)) throw new RangeError('Invalid score');
  if (!value) return { mantissa: 0, exponent: 0 };
  const [coefficient, power] = value.toExponential().split('e');
  const next = exponent + Number(power);
  if (!Number.isSafeInteger(next)) throw new RangeError('Score exponent outside representable range');
  return { mantissa: Number(coefficient), exponent: next };
}

export function multiply(a: BigNum, b: BigNum): BigNum {
  return big(a.mantissa * b.mantissa, a.exponent + b.exponent);
}

export function compare(a: BigNum, b: BigNum): number {
  if (!a.mantissa || !b.mantissa) return Math.sign(a.mantissa - b.mantissa);
  return Math.sign(a.exponent - b.exponent || a.mantissa - b.mantissa);
}

export function add(a: BigNum, b: BigNum): BigNum {
  if (!a.mantissa) return { ...b };
  if (!b.mantissa) return { ...a };
  const exponent = Math.max(a.exponent, b.exponent);
  return big(a.mantissa * 10 ** (a.exponent - exponent) + b.mantissa * 10 ** (b.exponent - exponent), exponent);
}

export function formatScore(input: BigNum | number) {
  const { mantissa, exponent } = typeof input === 'number' ? big(input) : input;
  if (exponent < 6) return Math.floor(Number((mantissa * 10 ** exponent).toPrecision(14))).toLocaleString('en-US');
  const rounded = big(Number(mantissa.toPrecision(3)), exponent);
  if (rounded.exponent >= 15) return rounded.mantissa + 'e' + rounded.exponent;
  return Number((rounded.mantissa * 10 ** (rounded.exponent % 3)).toPrecision(3)) + ['', 'K', 'M', 'B', 'T'][Math.floor(rounded.exponent / 3)];
}
