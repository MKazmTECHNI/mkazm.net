import { clamp, nearness, quickCos, quickSin, smooth } from "./maths";

// Works out where every place of the thing is at this moment, and how much of
// each light falls on it.

// Red light comes from the left, green from above and blue from the right, so
// a solid thing shows its shape in colours.
const LAMPS = [
  [-0.8, -0.22, -0.56],
  [0.1, -0.84, -0.54],
  [0.8, 0.34, -0.5],
];

// The clock of a thing never stops, so nothing ever has to start moving. People
// who don't want movement get to see one moment of it.
const STILL = 2.2;
export const clockOf = (thing, { now, calm }) => (calm ? STILL : now + thing.lag);

// The moving parts of a thing. A turn is nine numbers, row by row, and a shift
// is three. `carry` is how the part has moved since the last picture: dots that
// belong to it move along with it, even while they are still far away.
export function turnParts(thing, clock, lean, dt) {
  const cosTilt = Math.cos(thing.tilt);
  const sinTilt = Math.sin(thing.tilt);

  const parts = thing.move(clock, lean).map((part) => ({
    turn: rotation(part.yaw ?? 0, part.pitch ?? 0, part.roll ?? 0),
    shift: [part.x ?? 0, part.y ?? 0, part.z ?? 0],
    scale: part.scale ?? 1,
    on: part.on,
    orbit: part.orbit,
  }));

  // some parts stand on another one, like the knight on its board
  for (const part of parts) {
    if (part.on !== undefined) part.shift = apply(parts[part.on].turn, part.shift);
  }

  parts.forEach((part, i) => {
    const [a, b, c, d, e, f, g, h, k] = part.turn;
    const [x, y, z] = part.shift;
    part.turn = [
      a, b, c,
      cosTilt * d - sinTilt * g, cosTilt * e - sinTilt * h, cosTilt * f - sinTilt * k,
      sinTilt * d + cosTilt * g, sinTilt * e + cosTilt * h, sinTilt * f + cosTilt * k,
    ];
    part.shift = [x, cosTilt * y - sinTilt * z, sinTilt * y + cosTilt * z];

    const before = thing.parts?.[i];
    part.carry = before && dt ? movement(before, part, cosTilt, sinTilt) : null;
  });
  return parts;
}

function rotation(yaw, pitch, roll) {
  const [cosA, sinA] = [Math.cos(yaw), Math.sin(yaw)];
  const [cosB, sinB] = [Math.cos(pitch), Math.sin(pitch)];
  const [cosC, sinC] = [Math.cos(roll), Math.sin(roll)];
  const top = [cosA, 0, sinA];
  const middle = [sinB * sinA, cosB, -sinB * cosA];
  return [
    ...top.map((value, i) => cosC * value - sinC * middle[i]),
    ...top.map((value, i) => sinC * value + cosC * middle[i]),
    -cosB * sinA, sinB, cosB * cosA,
  ];
}

const apply = (m, [x, y, z]) => [
  m[0] * x + m[1] * y + m[2] * z,
  m[3] * x + m[4] * y + m[5] * z,
  m[6] * x + m[7] * y + m[8] * z,
];

// Twelve numbers that say how far a dot at x, y, z gets moved: a matrix (without
// the part that would leave it where it is) and a shift.
function movement(before, part, cosTilt, sinTilt) {
  let m;
  let shift = [0, 0, 0];

  if (part.orbit !== undefined) {
    // what orbits turns around the tilted axis, not around itself
    const angle = part.orbit - before.orbit;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const across = cosTilt * sinTilt * (1 - cos);
    m = [
      cos, sin * sinTilt, -sin * cosTilt,
      -sin * sinTilt, cosTilt * cosTilt + sinTilt * sinTilt * cos, across,
      sin * cosTilt, across, sinTilt * sinTilt + cosTilt * cosTilt * cos,
    ];
  } else {
    const scale = clamp(part.scale / (before.scale || 1), 0.9, 1.12);
    const [v, u] = [part.turn, before.turn];
    m = [];
    for (let row = 0; row < 9; row += 3) {
      for (let column = 0; column < 9; column += 3) {
        m.push(scale * (v[row] * u[column] + v[row + 1] * u[column + 1] + v[row + 2] * u[column + 2]));
      }
    }
    const moved = apply(m, before.shift);
    shift = part.shift.map((value, i) => value - moved[i]);
  }

  m[0] -= 1;
  m[4] -= 1;
  m[8] -= 1;
  return [...m, ...shift];
}

export function pose(world, dt) {
  const { thing, targets, now, lean, calm, eye } = world;
  const { places, count, spacing, tilt, mix, sunlit, opaque } = thing;
  const { x: placeX, y: placeY, z: placeZ, nx, ny, nz, r, g, b, size, glow, part, late, far } = places;
  const centerX = thing.center.x;
  const centerY = thing.center.y;

  const clock = clockOf(thing, world);
  thing.live?.(clock);
  const parts = turnParts(thing, clock, lean, dt);
  thing.parts = parts;

  // what the solid parts cover on the screen
  const covers = thing.solid.map((radius, i) => {
    const [x, y, z] = parts[i].shift;
    const near = nearness(z, eye.far);
    return {
      x: eye.x + (centerX + x - eye.x) * near,
      y: eye.y + (centerY + y - eye.y) * near,
      z,
      square: (radius * near) ** 2,
    };
  });

  // the lamps sway a little, and lean towards the pointer
  const sway = calm ? 0 : Math.sin(now * 0.37) * 0.22;
  const [red, green, blue] = LAMPS.map(([lx, ly, lz]) => {
    const ax = lx + lean.x * 0.75 + sway;
    const ay = ly + lean.y * 0.75;
    const length = Math.hypot(ax, ay, lz);
    return [ax / length, ay / length, lz / length];
  });

  // while a thing is young it's still dust, which turns the slower the further out it is
  const age = now - thing.born;
  const dust = thing.young && age < thing.young && !calm ? 1 - smooth(age / thing.young) : 0;
  const cosTilt = Math.cos(tilt);
  const sinTilt = Math.sin(tilt);
  const dotSize = spacing * 0.56;

  for (let j = 0; j < count; j++) {
    const { turn: m, shift, scale } = parts[part[j]];
    const grown = dust ? scale * (1 + far[j] * dust) : scale;
    const px = placeX[j] * grown;
    const py = placeY[j] * grown;
    const pz = placeZ[j] * grown;
    const x = m[0] * px + m[1] * py + m[2] * pz + shift[0];
    const y = m[3] * px + m[4] * py + m[5] * pz + shift[1];
    const z = m[6] * px + m[7] * py + m[8] * pz + shift[2];

    targets.lastX[j] = targets.x[j];
    targets.lastY[j] = targets.y[j];
    targets.lastZ[j] = targets.z[j];
    if (dust && late[j]) {
      const cos = quickCos(late[j] * dust);
      const sin = quickSin(late[j] * dust);
      const across = cosTilt * sinTilt * (1 - cos);
      targets.x[j] = centerX + cos * x + sin * sinTilt * y - sin * cosTilt * z;
      targets.y[j] =
        centerY - sin * sinTilt * x + (cosTilt * cosTilt + sinTilt * sinTilt * cos) * y + across * z;
      targets.z[j] = sin * cosTilt * x + across * y + (sinTilt * sinTilt + cosTilt * cosTilt * cos) * z;
    } else {
      targets.x[j] = centerX + x;
      targets.y[j] = centerY + y;
      targets.z[j] = z;
    }

    const faceX = m[0] * nx[j] + m[1] * ny[j] + m[2] * nz[j];
    const faceY = m[3] * nx[j] + m[4] * ny[j] + m[5] * nz[j];
    const faceZ = m[6] * nx[j] + m[7] * ny[j] + m[8] * nz[j];
    let onRed;
    let onGreen;
    let onBlue;
    if (glow[j]) {
      const isSun = sunlit && part[j] === 0;
      const light = !isSun ? 1 : faceZ > 0.12 ? 0 : 0.35 + 0.65 * Math.max(0, -faceZ);
      onRed = onGreen = onBlue = light;
    } else if (sunlit) {
      const towardsSun = -(faceX * x + faceY * y + faceZ * z) / (Math.hypot(x, y, z) || 1);
      onRed = onGreen = onBlue = 0.05 + 0.95 * Math.max(0, towardsSun) * (faceZ < 0.1 ? 1 : 0.25);
    } else {
      onRed = Math.max(0, faceX * red[0] + faceY * red[1] + faceZ * red[2]);
      onGreen = Math.max(0, faceX * green[0] + faceY * green[1] + faceZ * green[2]);
      onBlue = Math.max(0, faceX * blue[0] + faceY * blue[1] + faceZ * blue[2]);
      if (mix) {
        // whiter light, for things that have a colour of their own
        const white = ((onRed + onGreen + onBlue) / 3) * 1.25;
        onRed += (white - onRed) * mix;
        onGreen += (white - onGreen) * mix;
        onBlue += (white - onBlue) * mix;
      }
      // hardly anything of the far side, or nothing at all
      const isFar = faceZ > 0.15;
      const seen = !isFar ? 1 : opaque ? 0 : 0.25;
      const least = isFar && opaque ? 0 : 0.025;
      onRed = onRed * seen + least;
      onGreen = onGreen * seen + least;
      onBlue = onBlue * seen + least;
    }

    // small parts get small dots, down to nothing
    let s = dotSize * size[j] * (scale < 0.9 ? Math.max(0, scale * 1.35 - 0.3) : 1);
    if (covers.length) {
      const near = nearness(targets.z[j], eye.far);
      const seenX = eye.x + (targets.x[j] - eye.x) * near;
      const seenY = eye.y + (targets.y[j] - eye.y) * near;
      for (let i = 0; i < covers.length; i++) {
        const cover = covers[i];
        if (targets.z[j] > cover.z && (seenX - cover.x) ** 2 + (seenY - cover.y) ** 2 < cover.square) s = 0;
      }
    }
    targets.r[j] = s * Math.sqrt(onRed * r[j]);
    targets.g[j] = s * Math.sqrt(onGreen * g[j]);
    targets.b[j] = s * Math.sqrt(onBlue * b[j]);
  }
}
