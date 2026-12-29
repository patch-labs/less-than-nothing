// The page: two dice as bars, the slider, and the two numbers.
import { compare, DIE, snap, STOPS, WEIGHTS } from "./opening.mjs";

const byId = (id) => document.getElementById(id);
const make = (tag, className, parent) => {
  const element = document.createElement(tag);
  element.className = className;
  parent.append(element);
  return element;
};
const setText = (element, text) => {
  if (element.textContent !== text) element.textContent = text;
};

const number = new Intl.NumberFormat("en", { maximumSignificantDigits: 3 });
const percent = new Intl.NumberFormat("en", { style: "percent", maximumSignificantDigits: 2 });
const chance = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 0 });
const billionths = (value) => number.format(value * 1e9).replace("-", "\u2212");

/** The tallest a bar can be: the heaviest face, plus the twin's 5%. */
const TALLEST = WEIGHTS.max * 1.05;
const height = (weight) => `${(100 * weight) / TALLEST}%`;
/** Where the pips go on each face, as column and row from 0 to 2. */
const PIPS = ["11", "0022", "001122", "00022022", "0002112022", "000102202122"];

const slider = byId("gap");
let die = [...DIE];

function setFace(i, weight) {
  if (die[i] === weight) return;
  die[i] = weight;
  show();
}

function drawPips(face, parent) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (let i = 0; i < PIPS[face].length; i += 2) {
    const pip = document.createElementNS(svg.namespaceURI, "circle");
    pip.setAttribute("cx", 6 + 6 * Number(PIPS[face][i]));
    pip.setAttribute("cy", 6 + 6 * Number(PIPS[face][i + 1]));
    pip.setAttribute("r", 2);
    svg.append(pip);
  }
  parent.append(svg);
}

const faces = DIE.map((_, i) => {
  const face = make("div", "face", byId("faces"));
  const odds = make("span", "odds", face);
  odds.setAttribute("aria-hidden", "true");
  const well = make("div", "well", face);
  // The keyboard and screen readers use the real slider. Fingers and mice drag anywhere in the column.
  const input = make("input", "", well);
  const mine = make("div", "bar mine", well);
  const twin = make("div", "bar twin", well);
  drawPips(i, face);

  Object.assign(input, { type: "range", ...WEIGHTS, value: die[i] });
  input.setAttribute("aria-label", `Face ${i + 1}`);
  input.addEventListener("input", () => setFace(i, Number(input.value)));

  const drag = (event) => {
    const { bottom, height: tall } = well.getBoundingClientRect();
    setFace(i, snap(((bottom - event.clientY) / tall) * TALLEST));
  };
  well.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    well.setPointerCapture(event.pointerId);
    input.focus({ preventScroll: true });
    drag(event);
  });
  well.addEventListener("pointermove", (event) => {
    if (well.hasPointerCapture(event.pointerId)) drag(event);
  });
  return { odds, input, mine, twin };
});

/** A squeezed line, from about -1,500 billionths to 1.6 million. Zero is at 35.8%. */
const place = (value) => `${Math.min(98, Math.max(2, (100 * (Math.asinh(value * 1e9) + 8.4)) / 23.5))}%`;

function verdict(usual) {
  if (usual < 0) return "Less than nothing. Impossible, and yet.";
  if (usual === 0) return "Exactly zero: it swears they're identical. They aren't.";
  return "Still more than nothing. Keep going.";
}

function show() {
  const { gap, copy, usual, careful } = compare(die, Number(slider.value));
  const total = die.reduce((sum, weight) => sum + weight, 0);
  faces.forEach(({ odds, input, mine, twin }, i) => {
    const share = chance.format(die[i] / total);
    input.value = die[i];
    input.setAttribute("aria-valuetext", `weight ${die[i]}, comes up ${share} of the time`);
    setText(odds, share);
    mine.style.height = height(die[i]);
    twin.style.height = height(copy[i]);
  });
  slider.setAttribute("aria-valuetext", percent.format(gap));
  setText(byId("gap-value"), percent.format(gap));
  setText(byId("usual"), billionths(usual));
  setText(byId("careful"), billionths(careful));
  byId("usual-mark").style.left = place(usual);
  byId("careful-mark").style.left = place(careful);
  byId("result").classList.toggle("below", usual < 0);
  setText(byId("verdict"), verdict(usual));
}

slider.max = STOPS;
slider.addEventListener("input", show);
byId("reset").addEventListener("click", () => {
  die = [...DIE];
  slider.value = 0;
  show();
});
show();
byId("demo").hidden = false;
