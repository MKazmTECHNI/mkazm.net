import { flicker } from "./city";
import { DRIZZLE, DROP, LAND, ROAM, STEER } from "./dots";
import { quickCos, quickSin, random, share, smooth, TAU } from "./maths";

// Moves every dot by one picture. This runs for thousands of dots sixty times a
// second, which is why it's one long loop over plain numbers.

const SLANT = 0.1; // how far the rain leans
const RISE = 0.45; // seconds a dot takes to get going
const GRAVITY = 2300;

// Every colour misses its place by a hair, like in a cheap print.
const PRINT = [
  [-0.62, 0.22],
  [0.08, -0.55],
  [0.56, 0.36],
];
// The pointer pushes red, green and blue apart.
const PUSH = [-0.5, 0, 0.5].map((angle) => [Math.cos(angle), Math.sin(angle)]);

export function step(world, dt) {
  const { dots, targets, thing, city, pointer, waves, now, width, phone, calm, loose, wind } = world;
  const { threes, x, y, z, vx, vy, vz, cx, cy, cz, size } = dots;
  const { doing, since, landing, pace, quirk, indoors, place, home, lit } = dots;
  const { box, center, parts } = thing;
  const part = thing.places.part;

  const soft = share(dt, 10);
  const near = share(dt, 12);
  const away = share(dt, 5.2);
  const lazy = share(dt, 1.3);
  const topSpeed = phone ? 820 : 1250;
  const flying = phone ? 1.35 : 1.85; // how big a dot is on its way
  const reach = phone ? 76 : 120; // of the pointer
  const floor = city.top;
  const farthest = 520 * dt; // a far-off dot gets carried at most this far
  const jump = (1500 * dt) ** 2; // a part that moves further than this has started over
  const stir = loose ? 190 * smooth((now - loose) / 0.3) : 0;
  const beat = thing.beat ? thing.beat(now + thing.lag) : 1;

  for (let k = 0; k < threes; k++) {
    const j = place[k];
    const called = j >= 0;
    let targetX, targetY, targetZ, red, green, blue;
    let movedX = 0;
    let movedY = 0;
    let movedZ = 0;
    let carry = null;
    let jumped = false;

    if (called) {
      targetX = targets.x[j];
      targetY = targets.y[j];
      targetZ = targets.z[j];
      movedX = targetX - targets.lastX[j];
      movedY = targetY - targets.lastY[j];
      movedZ = targetZ - targets.lastZ[j];
      jumped = movedX * movedX + movedY * movedY + movedZ * movedZ > jump;
      carry = parts[part[j]].carry;
      red = targets.r[j];
      green = targets.g[j];
      blue = targets.b[j];
    } else {
      const window = city.windows[home[k]];
      const light = !lit[k] ? 0 : calm ? 1 : flicker(window, now);
      targetX = window.x;
      targetY = window.y;
      targetZ = 0;
      red = window.r * light;
      green = window.g * light;
      blue = window.b * light;
    }

    for (let c = 0; c < 3; c++) {
      const i = k * 3 + c;
      const wanted = c === 0 ? red : c === 1 ? green : blue;
      const goalX = called ? targetX + PRINT[c][0] : targetX;
      const goalY = called ? targetY + PRINT[c][1] : targetY;
      const age = now - since[i];

      if (calm) {
        x[i] = goalX;
        y[i] = goalY;
        z[i] = targetZ;
        size[i] = wanted;
        vx[i] = vy[i] = vz[i] = cx[i] = cy[i] = cz[i] = 0;
        continue;
      }

      if (age < 0 && indoors[i]) continue; // hasn't left yet

      // Most of them sit in dark windows, where nobody sees them.
      const isAsleep = !called && !wanted && size[i] < 0.02 && doing[i] === STEER;
      if (isAsleep && Math.abs(x[i] - goalX) + Math.abs(y[i] - goalY) < 2) continue;

      if (doing[i] === LAND) {
        const left = landing[i] - now;
        const speed = 1050 * pace[i];
        if (left > 0) {
          x[i] = goalX - left * speed * SLANT;
          y[i] = goalY - left * speed;
          z[i] = 0;
          vx[i] = speed * SLANT;
          vy[i] = speed;
          size[i] = y[i] < -30 ? 0 : Math.max(wanted * 0.72, 1);
          continue;
        }
        // landed, with a little bounce
        doing[i] = STEER;
        since[i] = now - 9;
        x[i] = goalX;
        y[i] = goalY;
        z[i] = targetZ;
        vx[i] = vz[i] = 0;
        vy[i] = -random(0, 90);
      } else if (doing[i] === DROP) {
        vy[i] += GRAVITY * dt * Math.min(1, Math.max(0.06, age / 0.14));
        x[i] += vx[i] * dt;
        y[i] += vy[i] * dt;
        z[i] += vz[i] * dt;
        size[i] += (1.1 - size[i]) * soft;
        if (y[i] > floor + 30) {
          if (called) {
            // and comes down again as part of the new thing
            doing[i] = LAND;
            landing[i] = Math.max(landing[i], now + random(0.75, 1.05));
          } else {
            doing[i] = STEER;
            x[i] = targetX;
            y[i] = targetY;
            z[i] = vx[i] = vy[i] = vz[i] = size[i] = 0;
          }
        }
        continue;
      } else if (doing[i] === DRIZZLE) {
        const speed = 620 * pace[i];
        vx[i] = speed * SLANT;
        vy[i] = speed;
        x[i] += vx[i] * dt;
        y[i] += vy[i] * dt;
        z[i] = 0;
        size[i] = 0.85;
        if (y[i] > floor + 24) {
          x[i] = random(-60, width);
          y[i] = -random(0, 200);
        }
        continue;
      } else if (doing[i] === ROAM) {
        // three small flocks keep circling the thing, one in each colour
        const own = quirk[i] / TAU;
        const angle = now * (0.62 + c * 0.07) + c * 2.1 - own * 1.15;
        const loosely = 12 + 16 * own;
        const wide = Math.min(box.width * 0.52, box.height * 0.85);
        const high = Math.sin(angle) * [0.16, -0.3, 0.34][c] + Math.sin(angle * 2 + c) * 0.1;
        const goX = center.x + Math.cos(angle) * wide + Math.sin(i * 12.9) * 0.5 * loosely;
        const goY = center.y + high * box.height + Math.sin(i * 78.2) * 0.5 * loosely;
        const goZ = Math.sin(angle) * 230 + Math.sin(i * 12.9) * 15;
        vx[i] += ((goX - x[i]) * 2.6 - vx[i]) * dt * 5;
        vy[i] += ((goY - y[i]) * 2.6 - vy[i]) * dt * 5;
        vz[i] += ((goZ - z[i]) * 2.6 - vz[i]) * dt * 5;
        x[i] += vx[i] * dt;
        y[i] += vy[i] * dt;
        z[i] += vz[i] * dt;
        size[i] += (flying * (0.72 + 0.3 * Math.sin(now * 9 + i)) - size[i]) * soft;
        continue;
      }

      // From here on: heading for its place, or holding it.
      let px = x[i];
      let py = y[i];
      let pz = z[i];
      const pull = (loose && called) || age <= 0 ? 0 : age >= RISE ? 1 : smooth(age / RISE);

      // Carried along by its part of the thing. Close by it moves exactly like its
      // place does, and further out like that whole part does.
      if (carry && pull) {
        const dx = goalX - movedX - px;
        const dy = goalY - movedY - py;
        const dz = targetZ - movedZ - pz;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const far = distance < 30 ? 0 : distance > 100 ? 1 : (distance - 30) / 70;
        let byX = movedX;
        let byY = movedY;
        let byZ = movedZ;
        if (far && jumped) {
          byX = byY = byZ = 0;
        } else if (far) {
          const rx = px - center.x;
          const ry = py - center.y;
          let farX = carry[0] * rx + carry[1] * ry + carry[2] * pz + carry[9];
          let farY = carry[3] * rx + carry[4] * ry + carry[5] * pz + carry[10];
          let farZ = carry[6] * rx + carry[7] * ry + carry[8] * pz + carry[11];
          const swirl = 1 + thing.swirl * Math.min(1, distance / 170);
          const length = Math.sqrt(farX * farX + farY * farY + farZ * farZ) * swirl;
          const scale = length > farthest ? (swirl * farthest) / length : swirl;
          farX *= scale;
          farY *= scale;
          farZ *= scale;
          byX += (farX - byX) * far;
          byY += (farY - byY) * far;
          byZ += (farZ - byZ) * far;
        }
        byX *= pull;
        byY *= pull;
        byZ *= pull;
        px += byX;
        py += byY;
        pz += byZ;
        cx[i] = jumped ? 0 : byX / dt;
        cy[i] = jumped ? 0 : byY / dt;
        cz[i] = jumped ? 0 : byZ / dt;
      } else {
        cx[i] = cy[i] = cz[i] = 0;
      }

      // On top of that it steers: the further away, the faster.
      const dx = goalX - px;
      const dy = goalY - py;
      const dz = targetZ - pz;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const eager = called ? thing.pull * (1 + Math.max(0, age - 1.2)) : 8.5;
      let speed = Math.min(topSpeed * pace[i] * (1 + Math.max(0, age - 0.8) * 0.9), distance * eager);
      if (called && distance > 30) speed *= beat;
      const rate = distance > 0.001 ? (speed * pull) / distance : 0;
      let wishX = dx * rate;
      let wishY = dy * rate;
      let wishZ = dz * rate;

      // Out there the wind makes them move like a flock of birds.
      let bright = wanted;
      if (distance > 46 || stir) {
        const gust =
          stir && called
            ? stir
            : Math.min(1, (distance - 46) / 190) *
              speed *
              Math.max(0, 1 - Math.max(0, age) / 1.5) *
              (0.4 + 0.6 * pull) *
              (called ? thing.wind : 1);
        const a = px * 0.0132 + wind + now * 0.7;
        const b = py * 0.0118 - wind * 1.3 - now * 0.55;
        const d = quickCos(px * 0.0061 - py * 0.0093 + wind * 2 + now * 0.9) * 0.75;
        wishX += (d - quickSin(a) * quickSin(b) * 1.1) * gust;
        wishY += (d * 0.66 - quickCos(a) * quickCos(b) * 1.1) * gust;
        wishZ += quickSin(px * 0.011 + py * 0.007 + now * 1.3 + quirk[i] * 0.25) * gust * 0.9;
        bright += (flying - wanted) * Math.min(1, Math.max(0, distance - 46) / 60);
      }

      const grip = lazy + ((distance > 46 ? away : near) - lazy) * pull;
      let speedX = vx[i] + (wishX - vx[i]) * grip;
      let speedY = vy[i] + (wishY - vy[i]) * grip;
      let speedZ = vz[i] + (wishZ - vz[i]) * grip;

      if (pointer.on) {
        const fromX = px - pointer.x;
        const fromY = py - pointer.y;
        const square = fromX * fromX + fromY * fromY;
        if (square < reach * reach) {
          const length = Math.sqrt(square) || 1;
          const force = ((1 - length / reach) * 7600 * dt) / length;
          const [cos, sin] = PUSH[c];
          speedX += (fromX * cos - fromY * sin) * force;
          speedY += (fromX * sin + fromY * cos) * force;
        }
      }

      // A tap sends out a ring that pushes the dots as it passes.
      for (let w = 0; w < waves.length; w++) {
        const wave = waves[w];
        const fromX = px - wave.x;
        const fromY = py - wave.y;
        const length = Math.sqrt(fromX * fromX + fromY * fromY) || 1;
        const off = Math.abs(length - (now - wave.since) * 900);
        if (off >= 50) continue;
        const force = ((1 - off / 50) * 9000 * Math.max(0, 1 - length / 620) * dt) / length;
        speedX += fromX * force;
        speedY += fromY * force;
        speedZ -= force * 30;
      }

      vx[i] = speedX;
      vy[i] = speedY;
      vz[i] = speedZ;
      x[i] = px + speedX * dt;
      y[i] = py + speedY * dt;
      z[i] = pz + speedZ * dt;
      size[i] += (bright - size[i]) * soft;
    }
  }
}
