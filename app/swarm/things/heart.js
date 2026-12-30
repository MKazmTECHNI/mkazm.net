import { drawing, fill, puff } from "../solids";

const HEART =
  "M12 21.5C5 15.8 1.5 12.3 1.5 8 1.5 4.7 4 2.5 7 2.5c2 0 3.9 1 5 2.8 1.1-1.8 3-2.8 5-2.8 3 0 5.5 2.2 5.5 5.5 0 4.3-3.5 7.8-10.5 13.5z";
const BEATS = 1.15; // per second

const sizeOf = ({ width, height }) => Math.min(width, height) * 0.84;

export function dots(box, most) {
  const unit = sizeOf(box);
  const spacing = Math.max(4, unit / 62);
  const heart = (scale, apart) => puff(drawing(HEART, scale, scale, 1.5, 2.5), 21 * scale, 19 * scale, apart);
  const big = heart(unit / 21, spacing);
  const small = heart((unit / 21) * 0.17, spacing * 0.8);

  return fill(spacing, most, (apart) => {
    const hearts = big(apart, unit * 0.19).map((dot) => ({ ...dot, r: 1, g: 0.1, b: 0.2 }));
    const little = small(apart * 0.8);
    for (let part = 1; part <= 4; part++) {
      for (const dot of little) hearts.push({ ...dot, r: 1, g: 0.25, b: 0.55, size: 0.8, part });
    }
    return hearts;
  });
}

export function moves(box) {
  const unit = sizeOf(box);
  return {
    mix: 0.7,
    wind: 0.6,
    sync: 6.957 - 0.3,
    // the dots gather in beats as well
    beat: (t) => 0.42 + 1.9 * Math.exp(-((t * BEATS) % 1) * 4.5),
    move: (t) => {
      const q = (t * BEATS) % 1;
      const thump = 0.07 * Math.exp(-q * 9);
      const echo = q > 0.24 ? 0.045 * Math.exp(-(q - 0.24) * 11) : 0;
      return [
        { yaw: Math.sin(t * 0.8) * 0.62, scale: 1 + thump + echo },
        // and little ones rise past it
        ...[0, 1, 2, 3].map((i) => {
          const up = (t * 0.28 + i * 0.25) % 1;
          const side = i % 2 ? 1 : -1;
          return {
            x: unit * (0.43 + 0.045 * Math.sin(i * 2.3 + t * 1.3)) * side,
            y: unit * (0.42 - up * 0.95),
            z: -unit * 0.2,
            scale: Math.sin(up * Math.PI),
            yaw: Math.sin(t * 2 + i) * 0.5,
          };
        }),
      ];
    },
  };
}
