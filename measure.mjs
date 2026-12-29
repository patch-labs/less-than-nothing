// Measures how often the usual formula goes wrong on random pairs of dice: node measure.mjs
import { carefulKl, randomPair, seeded, usualKl } from "./kl.mjs";
import { compare, DIE, STOPS, WEIGHTS } from "./opening.mjs";

const PAIRS = 20_000;

export function measure(gap, pairs = PAIRS, seed = 2026) {
  const random = seeded(seed);
  let sum = 0;
  let below = 0;
  let off = 0;
  for (let i = 0; i < pairs; i += 1) {
    const [die, copy] = randomPair(random, gap);
    const truth = carefulKl(die, copy);
    const usual = usualKl(die, copy);
    sum += truth;
    if (usual < 0) below += 1;
    if (Math.abs(usual - truth) >= 0.01 * truth) off += 1;
  }
  return { average: sum / pairs, below: below / pairs, off: off / pairs };
}

/** The share of dice people could set on the page that go below zero at one stop of the slider or more. */
export function measurePage(dice = PAIRS, seed = 2026) {
  const random = seeded(seed);
  const choices = (WEIGHTS.max - WEIGHTS.min) / WEIGHTS.step + 1;
  let below = 0;
  for (let i = 0; i < dice; i += 1) {
    const die = DIE.map(() => WEIGHTS.min + WEIGHTS.step * Math.floor(random() * choices));
    let stop = 0;
    while (stop <= STOPS && compare(die, stop).usual >= 0) stop += 1;
    if (stop <= STOPS) below += 1;
  }
  return below / dice;
}

if (process.argv[1]?.endsWith("measure.mjs")) {
  const percent = (share) => `${(100 * share).toFixed(1)}%`;
  console.log(`${PAIRS} random pairs of six-faced dice per line\n`);
  console.log("| Gap | Average true KL | Below zero | At least 1% off |\n| --- | --- | --- | --- |");
  for (const gap of [1e-1, 1e-2, 1e-3, 1e-4, 1e-5]) {
    const { average, below, off } = measure(gap);
    console.log(`| ${gap} | ${average.toExponential(1)} | ${percent(below)} | ${percent(off)} |`);
  }
  console.log(`\nOf ${PAIRS} random dice people could set on the page, ${percent(measurePage())} go below zero somewhere on the slider.`);
}
