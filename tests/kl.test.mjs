import assert from "node:assert/strict";
import { test } from "node:test";
import { carefulKl, phi, randomPair, seeded, usualKl } from "../kl.mjs";
import { measure } from "../measure.mjs";
import { compare, DIE, STOPS } from "../opening.mjs";

// A separate way to get the answer: whole numbers only, with 200 bits after the point.
const ONE = 1n << 200n;
const whole = (weight) => {
  const scaled = weight * 2 ** 40;
  assert.ok(Number.isSafeInteger(scaled), "the weight must convert exactly");
  return BigInt(scaled);
};

/** log(a / b) = 2 (s + s^3 / 3 + s^5 / 5 + ...), with s = (a - b) / (a + b). */
function exactLog(a, b) {
  const s = ((a - b) * ONE) / (a + b);
  let power = s;
  let sum = 0n;
  for (let k = 1n; power !== 0n && power !== -1n; k += 2n) {
    sum += power / k;
    power = (((power * s) / ONE) * s) / ONE;
  }
  return 2n * sum;
}

function exactKl(x, y) {
  const [a, b] = [x.map(whole), y.map(whole)];
  const [sumA, sumB] = [a, b].map((die) => die.reduce((sum, weight) => sum + weight, 0n));
  const sum = a.reduce((total, weight, i) => total + weight * exactLog(weight * sumB, b[i] * sumA), 0n);
  return Number(sum / sumA) / 2 ** 200;
}

const near = (value, truth, share) => Math.abs(value - truth) <= share * Math.abs(truth);

test("the exact sum gets a known answer right", () => {
  // Weights 1:1 against 1:3 give log(2 / sqrt 3).
  assert.ok(near(exactKl([1, 1], [1, 3]), Math.log(2 / Math.sqrt(3)), 1e-14));
});

test("identical dice are exactly 0 apart, the careful way", () => {
  assert.equal(carefulKl(DIE, DIE), 0);
  const random = seeded(3);
  for (let i = 0; i < 500; i += 1) {
    const [die] = randomPair(random, 0);
    assert.equal(carefulKl(die, die), 0);
  }
});

test("the careful way is never negative and matches the exact sum", () => {
  const random = seeded(7);
  for (const gap of [0.9, 1e-1, 1e-2, 1e-3, 1e-4, 1e-5]) {
    for (let i = 0; i < 100; i += 1) {
      const [die, copy] = randomPair(random, gap);
      const careful = carefulKl(die, copy);
      assert.ok(careful >= 0);
      assert.ok(near(careful, exactKl(die, copy), 1e-12), `gap ${gap}: ${careful} and ${exactKl(die, copy)}`);
    }
  }
});

test("phi joins up where it changes method", () => {
  for (const x of [-0.75, 3]) assert.ok(near(phi(x), x - Math.log1p(x), 1e-14));
});

test("the opening pair starts right and goes below zero the usual way", () => {
  const start = compare(0);
  assert.ok(near(start.usual, start.careful, 0.01));
  let below = 0;
  for (let stop = 0; stop <= STOPS; stop += 1) {
    const { copy, usual, careful } = compare(stop);
    assert.ok(careful > 0 && near(careful, exactKl(DIE, copy), 1e-12));
    if (usual < 0) below += 1;
  }
  assert.ok(below >= 10, `only ${below} stops are below zero`);
});

test("a browser with a slightly different log shows the same numbers", () => {
  for (const nudge of [1 - 1e-15, 1 + 1e-15]) {
    for (let stop = 0; stop <= STOPS; stop += 1) assert.equal(compare(stop, (x) => Math.log(x) * nudge).usual, compare(stop).usual);
  }
});

test("random pairs: fine when far apart, wrong when close", () => {
  assert.deepEqual([measure(1e-1, 2000).below, measure(1e-1, 2000).off], [0, 0]);
  const close = measure(1e-4, 2000);
  assert.ok(close.below > 0.4 && close.below < 0.6 && close.off > 0.99);
});
