import { smooth, TAU } from "../maths";
import { drawing, fill, puff } from "../solids";

// "iou" in Rubik Black
const WORD =
  "M72 0Q61 0 53 -8Q45 -16 45 -27V-493Q45 -504 53 -512Q61 -520 72 -520H251Q262 -520 270 -512Q278 -504 278 -493V-27Q278 -16 270 -8Q262 0 251 0ZM77 -575Q66 -575 58 -583Q50 -591 50 -602V-723Q50 -734 58 -742Q66 -750 77 -750H246Q257 -750 265 -742Q273 -734 273 -723V-602Q273 -591 265 -583Q257 -575 246 -575ZM644 10Q552 10 489 -15Q426 -40 392 -90Q359 -140 354 -213Q353 -236 353 -260Q353 -285 354 -307Q359 -381 395 -430Q431 -480 494 -505Q557 -530 644 -530Q731 -530 794 -505Q857 -480 893 -430Q929 -381 934 -307Q936 -285 936 -260Q936 -236 934 -213Q929 -140 896 -90Q862 -40 799 -15Q736 10 644 10ZM644 -150Q673 -150 680 -166Q687 -183 689 -218Q690 -233 690 -260Q690 -287 689 -302Q687 -335 680 -352Q673 -370 644 -370Q616 -370 608 -352Q601 -335 599 -302Q598 -287 598 -260Q598 -233 599 -218Q601 -183 608 -166Q616 -150 644 -150ZM1199 10Q1149 10 1104 -14Q1060 -38 1032 -88Q1005 -138 1005 -217V-493Q1005 -504 1013 -512Q1021 -520 1032 -520H1223Q1234 -520 1242 -512Q1250 -504 1250 -493V-224Q1250 -169 1300 -169Q1324 -169 1337 -183Q1350 -197 1350 -224V-493Q1350 -504 1358 -512Q1366 -520 1377 -520H1567Q1578 -520 1586 -512Q1594 -504 1594 -493V-27Q1594 -16 1586 -8Q1578 0 1567 0H1392Q1381 0 1373 -8Q1365 -16 1365 -27V-60Q1340 -23 1296 -6Q1252 10 1199 10Z";
const WIDTH = 1639;
const TOP = -750;
const HEIGHT = 766;

const GOLD = { r: 1, g: 0.6, b: 0.08 };
const BRIGHT = { r: 1, g: 0.86, b: 0.42 };

export function dots({ width, height }, most) {
  const radius = Math.min(width, height) * 0.43;
  const thick = radius * 0.09;
  const wordWidth = radius * 1.36;
  const scaleX = wordWidth / WIDTH;
  const scaleY = scaleX * 1.25;
  const spacing = Math.max(4, radius / 33);
  const word = puff(drawing(WORD, scaleX, scaleY, 0, TOP), wordWidth, HEIGHT * scaleY, spacing);

  return fill(spacing, most, (apart) => {
    const letters = word(apart);
    const coin = [];

    // the letters stand out on both sides
    for (const side of [-1, 1]) {
      for (const dot of letters) {
        const front = { x: dot.x * -side, nx: dot.nx * -side, z: side * (thick - dot.z * 0.4), nz: -dot.nz * side };
        coin.push({ ...dot, ...front, ...BRIGHT });
      }
    }

    // around them the coin is made of rings, with a brighter rim
    const taken = grid(letters, apart);
    for (let ring = radius - apart * 0.5; ring > 0; ring -= apart) {
      const count = Math.max(1, Math.round((TAU * ring) / apart));
      const rim = ring > radius * 0.87;
      for (let i = 0; i < count; i++) {
        const x = Math.cos((i / count) * TAU) * ring;
        const y = Math.sin((i / count) * TAU) * ring;
        if (!rim && taken(x, y)) continue;
        for (const side of [-1, 1]) {
          const facing = rim
            ? { nx: ((x * -side) / radius) * 0.6, ny: (y / radius) * 0.6, nz: side * 0.8 }
            : { nx: 0, ny: 0, nz: side };
          coin.push({ x: x * -side, y, z: side * thick, ...facing, ...GOLD, size: rim ? 1 : 0.55 });
        }
      }
    }

    // and the edge
    const around = Math.round((TAU * radius) / apart);
    for (const row of [-1, 0, 1]) {
      for (let i = 0; i < around; i++) {
        const angle = ((i + (row & 1) / 2) / around) * TAU;
        const nx = Math.cos(angle);
        const ny = Math.sin(angle);
        coin.push({ x: nx * radius, y: ny * radius, z: row * thick * 0.62, nx, ny, nz: 0, ...GOLD });
      }
    }
    return coin;
  });
}

// Answers quickly whether there is a letter at a spot.
function grid(letters, apart) {
  const cells = new Map();
  const key = (x, y) => Math.floor(x / apart) * 997 + Math.floor(y / apart);
  for (const dot of letters) {
    const at = key(dot.x, dot.y);
    if (cells.has(at)) cells.get(at).push(dot);
    else cells.set(at, [dot]);
  }
  return (x, y) => {
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        const near = cells.get(key(x + i * apart, y + j * apart));
        if (near?.some((dot) => (dot.x - x) ** 2 + (dot.y - y) ** 2 < apart * apart * 1.7)) return true;
      }
    }
    return false;
  };
}

export const moves = () => ({
  mix: 0.7,
  opaque: true,
  sync: 4.333 / 0.42 - 0.2,
  move: (t) => {
    const turns = Math.floor(t * 0.42);
    const turning = smooth((t * 0.42 - turns) * 1.5 - 0.5);
    return [{ yaw: (turns + turning) * TAU + Math.sin(t * 0.9) * 0.3, pitch: 0.12 }];
  },
});
