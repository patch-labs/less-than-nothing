// The KL divergence between two dice, worked out two ways. Dice are lists of weights, one per face.
// Formulas from section B.16 and equation 3 of https://arxiv.org/abs/2611.30835. The code is Patch's own.

const f32 = Math.fround;

/** The usual formula, sum of p (log p - log q), rounded to 32 bits after every step. */
export function usualKl(x, y, log = Math.log) {
  const add = (sum, value) => f32(sum + value);
  const sumX = x.map(f32).reduce(add, 0);
  const sumY = y.map(f32).reduce(add, 0);
  return x
    .map((weight, i) => {
      const p = f32(f32(weight) / sumX);
      const q = f32(f32(y[i]) / sumY);
      return f32(p * f32(f32(log(p)) - f32(log(q))));
    })
    .reduce(add, 0);
}

/** x - log(1 + x), without subtracting two nearly equal numbers when x is small. */
export function phi(x) {
  if (x < -0.75 || x > 3) return x - Math.log1p(x);
  const s = x / (2 + x);
  const z = s * s;
  let series = 0;
  for (let k = 36; k >= 1; k -= 1) series = series * z + 1 / (2 * k + 1);
  return (x * x) / (2 + x) - 2 * s * z * series;
}

/** The careful formula, in 64 bits. Every term is zero or more, so nothing has to cancel. */
export function carefulKl(x, y) {
  const add = (sum, value) => sum + value;
  const sumX = x.reduce(add, 0);
  const sumY = y.reduce(add, 0);
  return x.map((weight, i) => (weight / sumX) * phi((y[i] * sumX - weight * sumY) / (weight * sumY))).reduce(add, 0);
}

/** The copy: each weight moved by its own share (from -1 to 1) of the gap, stored in 32 bits. */
export const copyDie = (die, nudges, gap) => die.map((weight, i) => f32(weight * (1 + gap * nudges[i])));

/** Random numbers from 0 to 1 that are the same on every run (a 32-bit xorshift). */
export function seeded(seed) {
  let state = seed | 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 2 ** 32;
  };
}

/** A random die with weights from 0.2 to 1.2, and its copy. */
export function randomPair(random, gap) {
  const die = Array.from({ length: 6 }, () => f32(0.2 + random()));
  return [die, copyDie(die, die.map(() => 2 * random() - 1), gap)];
}
