import { quickSin } from "../maths";
import { sketchpad } from "../solids";

const WHITE = "#e8e8f4";
const YELLOW = "#ffb400";
const GREEN = "#18e060";
const PINK = "#ff2f7a";

function sizes({ width, height }) {
  const across = Math.min(width * 0.74, height * 0.82);
  return { width: across, height: Math.min(height * 0.95 * (1 - across * 0.00028), across * 1.22) };
}

export function dots(box, most) {
  const { width, height } = sizes(box);
  const spacing = Math.max(4.2, width / 54, Math.sqrt((width * height) / most));
  const across = Math.round(width / spacing);
  const down = Math.round(height / spacing);
  const pen = sketchpad(across, down);
  write(pen, across);

  const pixels = pen.getImageData(0, 0, across, down).data;
  const light = (value) => (value / 255) ** 1.5;
  const dots = [];
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < across; i++) {
      const at = (j * across + i) * 4;
      const color =
        pixels[at + 3] > 90
          ? { r: light(pixels[at]), g: light(pixels[at + 1]), b: light(pixels[at + 2]), size: 0.98 }
          : { r: 0.3, g: 0.34, b: 0.62, size: 0.34 };
      dots.push({ x: (i - across / 2 + 0.5) * spacing, y: (j - down / 2 + 0.5) * spacing, ...color, glow: 1 });
    }
  }
  return { dots, spacing };
}

// A tiny drawing of a Markdown note, one pixel per dot: a # heading, some text,
// two things that are done and one that isn't, and a marked line.
function write(pen, across) {
  const left = 3;
  const line = across - left * 2;
  const bar = (color, x, y, width, height) => {
    pen.fillStyle = color;
    pen.fillRect(x, y, width, height);
  };

  for (const x of [1, 4]) bar(YELLOW, left + x, 4, 1, 8);
  for (const y of [6, 9]) bar(YELLOW, left, y, 6, 1);
  for (const y of [5, 8]) bar(YELLOW, left + 9, y, Math.round(line * 0.52), 2);

  let y = 17;
  for (const share of [0.94, 0.86, 0.58]) {
    for (let x = 0; x < line * share; ) {
      const word = 2 + Math.round(Math.random() * 6);
      bar(WHITE, left + x, y, Math.min(word, line * share - x), 1);
      x += word + 1;
    }
    y += 3;
  }
  y += 3;
  for (const [share, done] of [[0.6, true], [0.72, true], [0.5, false]]) {
    bar(done ? GREEN : "#8c8cab", left, y, 4, 4);
    if (!done) pen.clearRect(left + 1, y + 1, 2, 2);
    bar(done ? "#6c6c88" : WHITE, left + 7, y + 1, Math.round(line * share), 2);
    y += 7;
  }
  y += 1;
  bar(PINK, left, y, Math.round(line * 0.82), 3);
  bar(WHITE, left, y + 6, Math.round(line * 0.9), 1);
  bar(WHITE, left, y + 9, Math.round(line * 0.4), 1);
}

export function moves(box, { x, y, z }) {
  const { width } = sizes(box);
  return {
    move: (t) => [{ yaw: -0.3 + Math.sin(t * 0.8) * 0.32, pitch: 0.1 + Math.sin(t * 0.47) * 0.08 }],
    // paper in a draught
    live: (t) => {
      for (let i = 0; i < x.length; i++) {
        const u = x[i] / width;
        const v = y[i] / width;
        z[i] =
          quickSin(u * 6.2 + v * 3 + t * 2.2) * width * 0.055 +
          quickSin(u * 2.6 - v * 5.2 + t * 1.4 + 60) * width * 0.035;
      }
    },
  };
}
