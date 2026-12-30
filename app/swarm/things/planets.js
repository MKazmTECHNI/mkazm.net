import { random, TAU } from "../maths";
import { ball, fill } from "../solids";

// how far out, how big, how fast, which colour
const PLANETS = [
  { orbit: 0.41, radius: 0.078, speed: 1.3, color: [1, 0.3, 0.12] },
  { orbit: 0.66, radius: 0.125, speed: 0.78, color: [0.12, 0.42, 1] },
  { orbit: 0.92, radius: 0.1, speed: 0.43, color: [0.25, 1, 0.55] },
];
const RINGS = [0.152, 0.176, 0.2]; // around the last planet
const SUN = 0.23;

const sizeOf = ({ width, height, phone }) => Math.min(width * 0.87, height * (phone ? 1.3 : 1.08)) / 2;

// `late` and `far` say where a dot is while all of this is still dust: how much
// further back on its orbit, and how much further out.
export function dots(box, most) {
  const unit = sizeOf(box);

  return fill(Math.max(3.6, unit / 44), most, (apart) => {
    const sky = ball(unit * SUN, apart).map((dot) => ({
      ...dot,
      r: 1,
      g: 0.62,
      b: 0.06,
      glow: 1,
      far: random(0, 1.1),
      late: random(-0.8, 0.8),
    }));

    PLANETS.forEach(({ orbit, radius, color: [r, g, b] }, i) => {
      for (const dot of ball(unit * radius, apart * 0.84)) {
        const dust = { far: random(0, 1.6), late: 0.5 - 4.6 * Math.random() ** 1.25 };
        sky.push({ ...dot, r, g, b, size: 0.9, part: i + 1, ...dust });
      }
      // the orbit turns with its planet and glows behind it
      const count = Math.round((TAU * orbit * unit) / (apart * 2));
      for (let j = 0; j < count; j++) {
        const angle = (j / count) * TAU;
        const behind = (((i * 2 - angle) % TAU) + TAU) % TAU;
        const trail = Math.exp(-behind * 1.15);
        sky.push({
          x: Math.cos(angle) * orbit * unit,
          z: Math.sin(angle) * orbit * unit,
          r: 0.4 + (r - 0.4) * trail,
          g: 0.45 + (g - 0.45) * trail,
          b: 0.7 + (b - 0.7) * trail,
          size: 0.32 + 0.5 * trail,
          glow: 1,
          part: i + 4,
        });
      }
    });

    for (const ring of RINGS) {
      const count = Math.round((TAU * ring * unit) / apart);
      for (let j = 0; j < count; j++) {
        const x = Math.cos((j / count) * TAU) * ring * unit;
        const across = Math.sin((j / count) * TAU) * ring * unit;
        sky.push({ x, y: across * 0.34, z: across * 0.94, r: 0.9, g: 0.8, b: 0.9, size: 0.5, glow: 1, part: 3 });
      }
    }
    return sky;
  });
}

export function moves(box) {
  const unit = sizeOf(box);
  return {
    tilt: 0.46,
    sunlit: true,
    solid: [SUN, ...PLANETS.map(({ radius }) => radius)].map((radius) => radius * unit),
    young: 2,
    pull: 6,
    swirl: 1.2,
    wind: 0.3,
    sync: 12.2,
    move: (t) => [
      { yaw: -t * 0.25, roll: 0.1, orbit: t * 0.9 },
      ...PLANETS.map(({ orbit, speed }, i) => ({
        x: Math.cos(t * speed + i * 2) * orbit * unit,
        z: Math.sin(t * speed + i * 2) * orbit * unit,
        yaw: -t,
        orbit: t * speed,
      })),
      ...PLANETS.map(({ speed }) => ({ yaw: -t * speed, orbit: t * speed })),
    ],
  };
}
