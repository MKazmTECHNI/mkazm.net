import { smooth } from "../maths";
import { drawing, fill, lathe, puff } from "../solids";

const HEAD =
  "M14.2 34C13.6 26.5 20.5 24.5 21.3 18.6 18.5 19.5 16.9 22.3 13.8 23.3 11.6 24 9.4 21.8 10 19.6 10.9 16.4 14.1 13.7 15.6 9.6L16.1 4.3 20.3 8C29.7 8 34 15.3 34 23.4 34 27.5 33 30.5 32.4 34ZM18.4 13.2A1.5 1.5 0 1 0 18.4 16.2 1.5 1.5 0 1 0 18.4 13.2Z";
const FOOT = [[-0.15, 0.185], [-0.115, 0.2], [-0.095, 0.18], [-0.055, 0.245], [0, 0.268]];
const NECK = [[-0.15, 0.02], [-0.15, 0.18]]; // closes the foot from above

// squares it visits, each one a knight's move away from the last
const PATH = [[0, 0], [1, 2], [2, 0], [0, 1], [2, 2], [1, 0], [0, 2], [2, 1]];
const HOP = 1.7; // seconds from one square to the next

function sizes({ width, height, phone, wide }) {
  const unit = Math.min(width * 0.9, height * (phone ? (wide ? 0.88 : 1.04) : 0.86));
  return { unit, square: unit * 0.166, tall: unit * 0.56 };
}

export function dots(box, most) {
  const { unit, square, tall } = sizes(box);
  const scale = (tall * 0.86) / 32;
  const spacing = Math.max(3.6, unit / 84);
  const head = puff(drawing(HEAD, scale, scale, 8, 3), 28 * scale, 32 * scale, spacing);
  const sized = (profile) => profile.map((point) => point.map((value) => value * tall));

  return fill(spacing, most, (apart) => {
    const knight = [
      ...head(apart, tall * 0.13, true).map((dot) => ({ ...dot, x: dot.x + scale * 0.5, y: dot.y - tall * 0.56 })),
      ...lathe(sized(FOOT), apart * 1.08).map((dot) => ({ ...dot, size: 0.86 })),
      ...lathe(sized(NECK), apart * 1.15).map((dot) => ({ ...dot, size: 0.42 })),
    ].map((dot) => ({ ...dot, part: 1 }));

    // only the dark squares of the board have lights on them
    const board = [];
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        if ((i + j) % 2) continue;
        for (let a = 0; a < 6; a++) {
          for (let c = 0; c < 6; c++) {
            const x = (i + (a - 2.5) / 6) * square;
            const z = (j + (c - 2.5) / 6) * square;
            board.push({ x, y: 1, z, ny: -1, nz: 0, r: 0.1, g: 0.2, b: 1, size: 0.62, glow: 1 });
          }
        }
      }
    }
    return [...knight, ...board];
  });
}

export function moves(box) {
  const { square, tall } = sizes(box);
  return {
    tilt: 0.5,
    lower: tall * (box.phone ? 0.33 : 0.22),
    sync: HOP * 8.583 - 0.3, // in the middle of a jump
    move: (t) => {
      const hops = Math.floor(t / HOP);
      const from = PATH[hops % 8];
      const to = PATH[(hops + 1) % 8];
      const way = smooth((t / HOP - hops) * 2.4 - 1.4);
      return [
        { yaw: 0.42 + Math.sin(t * 0.3) * 0.22 },
        {
          on: 0,
          x: (from[0] + (to[0] - from[0]) * way - 1) * square,
          z: (from[1] + (to[1] - from[1]) * way - 1) * square,
          y: -Math.sin(way * Math.PI) * tall * 0.27,
          yaw: -0.1 + Math.sin(t * 0.55) * 0.36,
        },
      ];
    },
  };
}
