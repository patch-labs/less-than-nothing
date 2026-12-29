// The page: reads the slider, shows the two numbers.
import { compare, DIE, STOPS } from "./opening.mjs";

const byId = (id) => document.getElementById(id);
const slider = byId("gap");
const number = new Intl.NumberFormat("en", { maximumSignificantDigits: 3 });
const percent = new Intl.NumberFormat("en", { style: "percent", maximumSignificantDigits: 2 });
const chance = new Intl.NumberFormat("en", { style: "percent", minimumFractionDigits: 3 });
const total = (die) => die.reduce((sum, weight) => sum + weight, 0);
const setText = (element, text) => {
  if (element.textContent !== text) element.textContent = text;
};

const rows = DIE.map((weight, i) => {
  const row = byId("faces").insertRow();
  const face = document.createElement("th");
  face.scope = "row";
  face.textContent = i + 1;
  row.append(face);
  row.insertCell().textContent = chance.format(weight / total(DIE));
  return row.insertCell();
});

function show() {
  const { gap, copy, usual, careful } = compare(Number(slider.value));
  const label = percent.format(gap);
  slider.setAttribute("aria-valuetext", label);
  setText(byId("gap-value"), label);
  setText(byId("usual"), number.format(usual * 1e9).replace("-", "\u2212"));
  setText(byId("careful"), number.format(careful * 1e9));
  byId("usual").classList.toggle("below", usual < 0);
  setText(byId("verdict"), usual < 0 ? "Less than nothing. Impossible, and yet." : "Still a respectable number. Keep going.");
  rows.forEach((cell, i) => setText(cell, chance.format(copy[i] / total(copy))));
}

slider.max = STOPS;
slider.addEventListener("input", show);
show();
byId("demo").hidden = false;
