import { LINES, PAIRS } from "./pen-lines";

// Writes words with dots, threaded like beads on the lines a pen would draw.
// All of these are thousandths of the size of the letters.
const GAP = 88; // from one bead to the next
const LEADING = 1190; // from one line of text to the next
const TRACKING = -20;
const MIDDLE = 345; // half the height of a capital, which is what looks centred
const SPECK = 110; // a full stop or the dot of an i: one bead, a bit bigger
const TICK = 12; // only where the pen touched down, not a line

const SMALLEST = 13;
const LONGEST_WORD = 24;
const LONGEST_TEXT = 420;

const kerning = {};
for (const [units, pairs] of Object.entries(PAIRS)) {
  for (const pair of pairs.split(" ")) kerning[pair] = Number(units);
}

const split = (text) => text.normalize("NFC").split(/\s+/).filter(Boolean);

// Some texts look better in ordinary letters: very long ones, and those with
// characters that have no pen lines, like Japanese.
export const canWrite = (text) =>
  text.length <= LONGEST_TEXT &&
  split(text).every((word) => word.length <= LONGEST_WORD && [...word].every((letter) => LINES[letter]));

const advance = (letter, next) => LINES[letter][0] + TRACKING + (kerning[letter + next] ?? 0);

const widthOf = (word) => {
  let width = 0;
  for (let i = 0; i < word.length; i++) width += advance(word[i], word[i + 1]);
  return width / 1000;
};

// "M140 0v745" -> [[[140, 0], [140, 745]]], with curves cut into short pieces
function strokes(letter) {
  const lines = [];
  let line;
  let x = 0;
  let y = 0;
  // where the last curve was heading, which is how an "s" curve starts
  let ahead = [0, 0];

  const to = (nextX, nextY) => {
    x = nextX;
    y = nextY;
    line.push([x, y]);
  };

  for (const [, command, list] of LINES[letter][1].matchAll(/([Mlhvcs])([^Mlhvcs]*)/g)) {
    const n = (list.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

    if (command === "M") {
      line = [];
      lines.push(line);
      for (let i = 0; i < n.length; i += 2) to(n[i], n[i + 1]);
    } else if (command === "l") {
      for (let i = 0; i < n.length; i += 2) to(x + n[i], y + n[i + 1]);
    } else if (command === "h") {
      for (const across of n) to(x + across, y);
    } else if (command === "v") {
      for (const up of n) to(x, y + up);
    } else {
      const size = command === "c" ? 6 : 4;
      for (let i = 0; i < n.length; i += size) {
        const piece = n.slice(i, i + size);
        const [ax, ay, bx, by, endX, endY] = command === "c" ? piece : [...ahead, ...piece];
        const [startX, startY] = [x, y];
        for (let step = 1; step <= 14; step++) {
          const t = step / 14;
          const u = 1 - t;
          const a = 3 * u * u * t;
          const b = 3 * u * t * t;
          const c = t * t * t;
          line.push([startX + a * ax + b * bx + c * endX, startY + a * ay + b * by + c * endY]);
        }
        x = startX + endX;
        y = startY + endY;
        ahead = [endX - bx, endY - by];
      }
      continue;
    }
    ahead = [0, 0];
  }
  return lines;
}

const threaded = new Map();

// Where the beads of one letter go: [x, y, size]
function beads(letter, gap) {
  const key = letter + gap;
  if (threaded.has(key)) return threaded.get(key);
  const placed = [];

  for (const line of strokes(letter)) {
    const along = [0];
    for (let i = 1; i < line.length; i++) {
      along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    }
    const length = along.at(-1);
    if (length < TICK) continue;

    const xs = line.map(([x]) => x);
    const ys = line.map(([, y]) => y);
    const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    if (right - left < SPECK && high - low < SPECK) {
      placed.push([(left + right) / 2, (low + high) / 2, 1.26]);
      continue;
    }

    const count = Math.max(1, Math.round(length / gap));
    const ring = Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < 8;
    for (let bead = 0, i = 1; bead <= count - (ring ? 1 : 0); bead++) {
      const at = (length * bead) / count;
      while (i < line.length - 1 && along[i] < at) i++;
      const piece = along[i] - along[i - 1];
      const t = piece ? (at - along[i - 1]) / piece : 0;
      const x = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t;
      const y = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t;
      // where two lines of a letter meet, one bead is enough
      const taken = placed.some((other) => Math.hypot(other[0] - x, other[1] - y) < gap * 0.3);
      if (!taken) placed.push([x, y, 1]);
    }
  }

  threaded.set(key, placed);
  return placed;
}

// The line breaks that leave the lines most alike, for letters of this size.
// A lower cost means more even lines.
function breakLines(words, widths, space, size, width, height) {
  const rows = Math.floor((height * 1000) / (LEADING * size) + 0.001);
  const room = width / size;
  if (rows < 1 || Math.max(...widths) > room) return null;

  const count = words.length;
  const startOf = []; // startOf[row][end]: the first word of the row that ends before word `end`
  let best = null;
  let costs = [0, ...Array(count).fill(Infinity)];

  for (let row = 1; row <= rows; row++) {
    const next = Array(count + 1).fill(Infinity);
    startOf[row] = [];
    for (let first = 0; first < count; first++) {
      if (costs[first] === Infinity) continue;
      let length = -space;
      for (let last = first; last < count; last++) {
        length += space + widths[last];
        if (length > room) break;
        const isEnd = last === count - 1;
        const gap = isEnd ? (length < room * 0.3 ? 0.3 : 0) : (1 - length / room) ** 2;
        if (costs[first] + gap < next[last + 1]) {
          next[last + 1] = costs[first] + gap;
          startOf[row][last + 1] = first;
        }
      }
    }
    costs = next;
    if (costs[count] < Infinity && (!best || costs[count] / row < best.cost)) {
      best = { cost: costs[count] / row, rows: row };
    }
  }
  if (!best) return null;

  const lines = [];
  for (let row = best.rows, end = count; row > 0; row--) {
    const start = startOf[row][end];
    lines.unshift(words.slice(start, end).join(" "));
    end = start;
  }
  return { cost: best.cost, lines };
}

// Sets a text as big as it fits into a box, centred around 0, 0. The dots come
// in the order in which one writes. Very long texts get fewer beads, never holes.
export function write(text, { width, height, largest, most = Infinity }) {
  const words = split(text);
  const widths = words.map(widthOf);
  const space = widthOf(" ");
  let size = SMALLEST;
  let lines = words;

  // a bit smaller and well broken beats bigger with one word left on its own
  let best = 0;
  let biggest = 0;
  for (let s = Math.min(largest, (height * 1000) / LEADING); s > SMALLEST && s > biggest * 0.68; s -= 0.5) {
    const set = breakLines(words, widths, space, s, width, height);
    if (!set) continue;
    biggest ||= s;
    const score = s * (1 - 1.7 * set.cost);
    if (score > best) {
      best = score;
      size = s;
      lines = set.lines;
    }
  }

  const unit = size / 1000;
  for (let gap = GAP; ; gap *= 1.12) {
    const dots = [];
    lines.forEach((line, row) => {
      const base = ((row + 0.5 - lines.length / 2) * LEADING + MIDDLE) * unit;
      let x = -width / 2;
      for (let i = 0; i < line.length; i++) {
        for (const [across, up, bead] of beads(line[i], gap)) {
          dots.push({ x: x + across * unit, y: base - up * unit, size: bead * 1.06, glow: 1 });
        }
        x += advance(line[i], line[i + 1]) * unit;
      }
    });
    if (dots.length <= most || gap > GAP * 2.5) {
      return { dots, spacing: Math.min(gap, GAP * 1.25) * unit };
    }
  }
}
