import { TAU } from "../maths";

const envelope = (across, power) => Math.max(0, 1 - across * across) ** power;

export function dots({ width: room, height }, most) {
  const width = room * 0.98;
  const spacing = Math.max(4.4, width / 80, Math.sqrt((width * height * 0.62) / most));
  const across = Math.floor(width / spacing);
  const down = Math.floor((height * 0.86) / spacing) | 1; // odd, so that one row is in the middle
  const dots = [];
  for (let i = 0; i < across; i++) {
    const reach = envelope((i / (across - 1) - 0.5) * 2, 1.2) * height * 0.44 + spacing;
    for (let j = 0; j < down; j++) {
      const y = (j - (down - 1) / 2) * spacing;
      if (Math.abs(y) <= reach) dots.push({ x: (i - (across - 1) / 2) * spacing, y, size: 0.94, glow: 1 });
    }
  }
  return { dots, spacing };
}

// Three voices on top of each other, one in each colour. Where all three speak
// up it gets white.
export function moves({ width: room, height }, { x, y, z, r, g, b }, spacing) {
  const width = room * 0.98;
  const rest = y.slice();
  return {
    wind: 0.7,
    sync: (TAU / 1.3) * 2,
    move: (t) => [{ yaw: Math.sin(t * 0.5) * 0.16 }],
    live: (t) => {
      const talk = 0.5 + 0.5 * Math.max(0, Math.sin(t * 1.3)) * (0.65 + 0.35 * Math.sin(t * 7.1));
      for (let i = 0; i < x.length; i++) {
        const at = (x[i] / width) * 2;
        const loud = envelope(at, 1.5) * height * 0.42 * talk;
        const inside = (reach) => Math.min(1, Math.max(0, (reach + 2 - Math.abs(rest[i])) / spacing));
        r[i] = inside(loud * Math.abs(Math.sin(at * 4.2 + t * 2.6)));
        g[i] = inside(loud * Math.abs(Math.sin(at * 3.3 - t * 2.1 + 1)));
        b[i] = inside(loud * Math.abs(Math.sin(at * 5.1 - t * 1.5 + 2.2)));

        const stretch = loud * (0.82 * Math.abs(Math.sin(at * 4.2 + t * 2.3)) + 0.12);
        const drift = Math.sin(at * 2.6 - t * 1.9) * spacing * 0.9 * (1 - at * at);
        y[i] = rest[i] * (0.7 + (0.32 * stretch) / (height * 0.3)) + drift;
        z[i] = Math.sin(at * 3.1 + t * 1.5) * width * 0.035;
      }
    },
  };
}
