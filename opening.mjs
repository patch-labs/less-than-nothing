// The pair of dice the page opens with. Chosen on purpose, because it often goes below zero.
import { carefulKl, copyDie, usualKl } from "./kl.mjs";

export const DIE = [3, 1, 1, 2, 1, 2];
export const NUDGES = [0.5, -0.5, 0.5, -0.5, 0.5, -0.5];
/** The slider goes from 0 (a gap of 10%) to 40 (0.001%), ten stops for each power of ten. */
export const STOPS = 40;
export const gapAt = (stop) => 10 ** (-1 - stop / 10);

export function compare(stop, log) {
  const gap = gapAt(stop);
  const copy = copyDie(DIE, NUDGES, gap);
  return { gap, copy, usual: usualKl(DIE, copy, log), careful: carefulKl(DIE, copy) };
}
