const STEADY = 0;
const TELEVISION = 1;
const WARNING = 2; // the red light on a roof

const STAIRS = [0.4, 0.46, 0.4];
const DARK = [0.05, 0.07, 0.15];
const LIGHTS = [
  { upTo: 0.74, color: [1, 0.6, 0.16] },
  { upTo: 0.86, color: [1, 0.82, 0.52] },
  { upTo: 0.94, color: [0.1, 0.26, 0.95], kind: TELEVISION },
  { upTo: 0.975, color: [1, 0.08, 0.5] },
  { upTo: 1, color: [0.1, 0.9, 0.4] },
];

// The city the dots live in: walls to paint and windows to sit in, between
// `top` and `bottom` and as wide as the screen. It looks the same every time.
export function createCity({ width, top, bottom, phone }) {
  let seed = 77;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const stepX = phone ? 9.6 : 13; // from one window to the next
  const stepY = phone ? 11 : 14.5;
  const size = phone ? 2.25 : 3;
  const tall = bottom - top;
  const walls = [];
  const windows = [];

  const add = (x, y, [r, g, b], scale = size, kind = STEADY) =>
    windows.push({ x, y, r: scale * Math.sqrt(r), g: scale * Math.sqrt(g), b: scale * Math.sqrt(b), kind });

  // the far side of town
  for (let x = -next() * 40; x < width; ) {
    const across = 34 + next() * (phone ? 44 : 90);
    const height = tall * (0.35 + 0.6 * next());
    walls.push({ x, y: bottom - height, width: across, near: false });
    x += across + next() * 26;
  }

  // the houses in front, each with one lit staircase
  for (let x = -next() * 26; x < width + 10; ) {
    const columns = 4 + Math.floor(next() * 6);
    const rows = Math.max(3, Math.floor(((tall - stepY) / stepY) * (0.4 + 0.6 * next())));
    const stairs = 1 + Math.floor(next() * (columns - 2));
    const across = (columns + 0.5) * stepX;
    const roof = bottom - (rows + 0.5) * stepY;
    walls.push({ x, y: roof, width: across, near: true });

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const chance = next();
        const which = next();
        const spot = [x + (column + 0.75) * stepX, roof + (row + 0.75) * stepY];
        const light = LIGHTS.find(({ upTo }) => which < upTo) ?? LIGHTS.at(-1);
        if (column === stairs) add(...spot, chance > 0.9 ? DARK : STAIRS);
        else if (chance > 0.56) add(...spot, DARK);
        else add(...spot, light.color, size, light.kind);
      }
    }

    // tall ones have something on the roof, with a red light on top
    if (rows * stepY > tall * 0.55) {
      walls.push({ x: x + stairs * stepX, y: roof - stepY * 0.6, width: stepX * 1.5, near: true });
      add(x + (stairs + 0.75) * stepX, roof - stepY * 0.95, [1, 0, 0], size * 0.9, WARNING);
    }
    x += across + 5 + next() * 15;
  }

  for (let i = windows.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [windows[i], windows[j]] = [windows[j], windows[i]];
  }
  return { top, walls, windows };
}

// How bright a window is at this moment.
export function flicker({ kind, x, y }, now) {
  if (kind === TELEVISION) return 0.78 + 0.22 * Math.sin(now * 9 + x) * Math.sin(now * 5.3 + y);
  if (kind === WARNING) return Math.sin(now * 2.6 + x) > 0.1 ? 1 : 0.25;
  return 1;
}

// Sends every three home to a window. Only one of them keeps the light on there,
// and not while it's needed elsewhere.
export function assignHomes(dots, { windows }) {
  for (let k = 0; k < dots.threes; k++) dots.home[k] = k % windows.length;
}

export function lightWindows({ threes, home, place, lit }, { windows }) {
  const taken = new Uint8Array(windows.length);
  for (let k = 0; k < threes; k++) {
    lit[k] = place[k] < 0 && !taken[home[k]] ? 1 : 0;
    if (lit[k]) taken[home[k]] = 1;
  }
}
