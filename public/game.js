// The same rules as guessnum.py. If you change a level or a hint, change it in both.
const LEVELS = {
  easy: { name: "Easy", highest: 50, limit: 10, tickStep: 1 },
  classic: { name: "Classic", highest: 100, limit: null, tickStep: 1 },
  hard: { name: "Hard", highest: 500, limit: 10, tickStep: 5 },
};
const MAX_HINTS = 2;

const $ = (id) => document.getElementById(id);
const plural = (count) => `${count} ${count === 1 ? "attempt" : "attempts"}`;

let levelKey = "classic";
let round;

function newRound() {
  const { highest } = LEVELS[levelKey];
  round = {
    secret: Math.floor(Math.random() * (highest + 1)),
    low: 0,
    high: highest,
    attempts: 0,
    guesses: [],
    hints: [],
    over: false,
  };
  drawScale();
  setError("");
  $("guess").value = "";
  say("I'm thinking of a number", rangeText());
  render();
}

function rangeText() {
  const { limit } = LEVELS[levelKey];
  const left = limit === null ? "" : ` You have ${plural(limit - round.attempts)} left.`;
  const range = round.low === round.high
    ? `It can only be ${round.low}.`
    : `It is somewhere from ${round.low} to ${round.high}.`;
  return range + left;
}

function submitGuess(event) {
  event.preventDefault();
  if (round.over) return;

  const { highest, limit } = LEVELS[levelKey];
  const text = $("guess").value.trim();
  const number = Number(text);

  if (!/^[+-]?\d+$/.test(text)) return setError("Type a whole number.");
  if (number < 0 || number > highest) return setError(`Pick a number from 0 to ${highest}.`);
  if (round.guesses.includes(number)) return setError(`You already tried ${number}.`);

  setError("");
  $("guess").value = "";
  round.attempts += 1;
  round.guesses.push(number);

  if (number === round.secret) {
    const isBest = saveBest(round.attempts);
    finish("You Win!", `You guessed it in ${plural(round.attempts)}.${isBest ? " That's a new best score!" : ""}`);
    return;
  }

  if (number < round.secret) round.low = Math.max(round.low, number + 1);
  else round.high = Math.min(round.high, number - 1);

  if (limit !== null && round.attempts >= limit) {
    finish("Out of attempts!", `The number was ${round.secret}.`);
    return;
  }

  say(`Too ${number < round.secret ? "low" : "high"}! Try again!!!`, rangeText());
  render();
  $("guess").focus();
}

function finish(message, detail) {
  round.over = true;
  say(message, detail);
  render();
  $("again").focus();
}

function hintsLeft() {
  const { limit } = LEVELS[levelKey];
  const lastAttempt = limit !== null && limit - round.attempts === 1;
  return lastAttempt ? 0 : MAX_HINTS - round.hints.length;
}

function useHint() {
  if (round.over || hintsLeft() <= 0) return;
  const { secret, hints } = round;
  const hint = hints.length === 0
    ? `The number is ${secret % 2 === 0 ? "even" : "odd"}.`
    : `The number ${secret % 3 === 0 ? "can" : "can't"} be divided by 3.`;
  hints.push(hint);
  round.attempts += 1;
  setError("");
  say(hint, rangeText());
  render();
  $("guess").focus();
}

function say(message, detail) {
  $("message").textContent = message;
  $("message").classList.toggle("wide", message.length < 24);
  $("detail").textContent = detail;
}

function setError(text) {
  $("error").textContent = text;
  if (text) {
    $("guess").setAttribute("aria-invalid", "true");
    $("guess").select();
  } else {
    $("guess").removeAttribute("aria-invalid");
  }
}

// Best scores stay in this browser. Storage can be blocked, so the game works without it.
function readBest() {
  try {
    return Number(localStorage.getItem(`best-${levelKey}`)) || null;
  } catch {
    return null;
  }
}

function saveBest(attempts) {
  const best = readBest();
  if (best !== null && attempts >= best) return false;
  try {
    localStorage.setItem(`best-${levelKey}`, attempts);
    return true;
  } catch {
    return false;
  }
}

function render() {
  const { highest, limit } = LEVELS[levelKey];
  const best = readBest();

  $("attempts").textContent = limit === null ? round.attempts : `${round.attempts} of ${limit}`;
  $("best").textContent = best === null ? "None yet" : plural(best);

  $("guess-form").hidden = round.over;
  $("again").hidden = !round.over;
  $("tape").classList.toggle("done", round.over);
  $("hint").disabled = hintsLeft() <= 0;
  $("hint").textContent = hintsLeft() > 0 ? "Use a hint (costs 1 attempt)" : "No hints available";

  $("hints").replaceChildren(...round.hints.map((hint) => element("li", hint)));
  $("no-guesses").hidden = round.guesses.length > 0;
  $("guesses").replaceChildren(...round.guesses.map((number) => {
    const item = element("li");
    const verdict = number === round.secret ? "right" : number < round.secret ? "too low" : "too high";
    item.append(element("b", number), ` ${verdict}`);
    return item;
  }));

  cover($("ruled-low"), round.low > 0 ? (round.low - 0.5) / highest : null);
  cover($("ruled-high"), round.high < highest ? (highest - round.high - 0.5) / highest : null);

  const marks = round.guesses.filter((number) => number !== round.secret).slice(-1).map((number) => mark(number));
  if (round.over) marks.push(mark(round.secret, "secret"));
  $("marks").replaceChildren(...marks);
}

// The shading also covers the blank tape outside the scale, so its width includes both ends.
function cover(shade, fraction) {
  const edge = parseFloat(getComputedStyle($("tape")).paddingLeft);
  const width = $("scale").clientWidth;
  const scale = fraction === null ? 0 : (edge + fraction * width) / (width + edge * 2);
  shade.style.transform = `scaleX(${scale})`;
}

function mark(number, className = "") {
  const line = element("div");
  line.className = `mark ${className}`;
  line.style.left = `${(number / LEVELS[levelKey].highest) * 100}%`;
  line.append(element("b", number));
  return line;
}

function drawScale() {
  const { highest, tickStep } = LEVELS[levelKey];
  const ticks = [];
  const labels = [];
  $("ticks").setAttribute("viewBox", `0 0 ${highest} 10`);

  for (let value = 0; value <= highest; value += tickStep) {
    const isLabel = value % (highest / 10) === 0;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", value);
    line.setAttribute("x2", value);
    line.setAttribute("y1", 0);
    line.setAttribute("y2", isLabel ? 9 : value % (tickStep * 5) === 0 ? 6.5 : 4);
    ticks.push(line);

    if (isLabel) {
      const label = element("span", value);
      label.style.left = `${(value / highest) * 100}%`;
      labels.push(label);
    }
  }
  $("ticks").replaceChildren(...ticks);
  $("labels").replaceChildren(...labels);
}

function pickFromTape(event) {
  if (round.over) return;
  const { left, width } = $("scale").getBoundingClientRect();
  const { highest } = LEVELS[levelKey];
  const number = Math.round(((event.clientX - left) / width) * highest);
  setError("");
  $("guess").value = Math.min(highest, Math.max(0, number));
}

function element(tag, text = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

$("guess-form").addEventListener("submit", submitGuess);
$("hint").addEventListener("click", useHint);
$("tape").addEventListener("click", pickFromTape);
$("again").addEventListener("click", () => {
  newRound();
  $("guess").focus();
});
for (const input of document.querySelectorAll('input[name="level"]')) {
  input.addEventListener("change", () => {
    levelKey = input.value;
    newRound();
  });
}
window.addEventListener("resize", render);

// Firefox can restore the last chosen level after a reload.
levelKey = document.querySelector('input[name="level"]:checked').value;
newRound();
