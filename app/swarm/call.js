import { lightWindows } from "./city";
import { DRIZZLE, DROP, LAND, ROAM, STEER } from "./dots";
import { random } from "./maths";
import { clockOf, pose, turnParts } from "./pose";

// Calls the dots together for a new thing. That takes two pictures: one to
// decide who goes where, and one to send them off.

// Sorts a list by how far left something is, with a little disorder, so that
// the dots don't move in ranks. Numbers sort much faster than objects.
const LIMIT = 8192;
const keys = new Float64Array(LIMIT);
function fromLeftToRight(list, xOf) {
  const { length } = list;
  for (let i = 0; i < length; i++) {
    keys[i] = Math.round((xOf(list[i]) + random(0, 70) + 9000) * 8) * LIMIT + i;
  }
  const sorted = keys.subarray(0, length).sort();
  return Int32Array.from(sorted, (key) => list[key % LIMIT]);
}

export function choose(world, thing, style) {
  const { dots, now, lean } = world;
  const { threes, place, lit, doing, x } = dots;
  if (thing.sync !== null) thing.lag = thing.sync - now;

  const flying = [];
  const inWindows = [];
  const hidden = [];
  for (let k = 0; k < threes; k++) {
    if (doing[k * 3] >= DRIZZLE) hidden.push(k);
    else if (place[k] >= 0) flying.push(k);
    else if (lit[k]) inWindows.push(k);
    else hidden.push(k);
  }

  // Whoever is already up goes first, except in the rain: there the old thing
  // falls down while the new one comes from above.
  const rain = style === "rain";
  const volunteers = rain ? [...hidden, ...inWindows, ...flying] : [...flying, ...inWindows, ...hidden];
  const chosen = volunteers.slice(0, thing.count);
  const isChosen = new Uint8Array(threes);
  for (const k of chosen) isChosen[k] = 1;
  const spare = hidden.filter((k) => !isChosen[k]);
  const order = Int32Array.from({ length: chosen.length }, (_, j) => j);
  if (rain) return { thing, style, who: chosen, where: order, isChosen, spare };

  // left stays left, so that nobody has to cross the whole sky
  const { places } = thing;
  const parts = turnParts(thing, clockOf(thing, world), lean, 0);
  const placeX = (j) => {
    const { turn, shift, scale } = parts[places.part[j]];
    const across = turn[0] * places.x[j] + turn[1] * places.y[j] + turn[2] * places.z[j];
    return thing.center.x + across * scale + shift[0];
  };
  return {
    thing,
    style,
    who: fromLeftToRight(chosen, (k) => x[k * 3 + 1]),
    where: fromLeftToRight(order, placeX),
    isChosen,
    spare,
  };
}

// Whoever was carried along by the old thing keeps that speed: planets come
// apart along their orbits.
export function letGo({ dots }) {
  const { total, vx, vy, vz, cx, cy, cz } = dots;
  const FASTEST = 230;
  for (let i = 0; i < total; i++) {
    const speed = Math.hypot(cx[i], cy[i], cz[i]);
    const kept = speed > FASTEST ? FASTEST / speed : 1;
    vx[i] += cx[i] * kept;
    vy[i] += cy[i] * kept;
    vz[i] += cz[i] * kept;
    cx[i] = cy[i] = cz[i] = 0;
  }
}

export function send(world, { thing, style, who, where, isChosen, spare }) {
  const { dots, targets, city, now, phone, width, height, calm } = world;
  const { threes, x, y, z, vx, vy, vz, size, doing, since, landing, indoors, place, home, lit } = dots;
  const isFirst = !world.thing.born;
  const rain = style === "rain";

  letGo(world);
  world.loose = 0;
  world.wind = random(0, 40);
  world.thing = thing;
  thing.born = now;
  thing.parts = null;
  pose(world, 0);
  targets.lastX.set(targets.x);
  targets.lastY.set(targets.y);
  targets.lastZ.set(targets.z);

  for (let k = 0; k < threes; k++) {
    const window = city.windows[home[k]];
    for (let i = k * 3; i < k * 3 + 3; i++) {
      const atHome = place[k] < 0 && doing[i] === STEER;
      indoors[i] = atHome && Math.abs(x[i] - window.x) + Math.abs(y[i] - window.y) < 6 ? 1 : 0;
    }
  }

  for (let n = 0; n < who.length; n++) {
    const k = who[n];
    const j = where[n];
    const wasUp = place[k] >= 0;
    const turnToWrite = thing.inOrder ? j / thing.count : 0;
    const fromCenter = Math.hypot(targets.x[j] - thing.center.x, targets.y[j] - thing.center.y);
    place[k] = j;

    for (let c = 0; c < 3; c++) {
      const i = k * 3 + c;
      const luck = Math.random();
      if (rain) {
        landing[i] = now + 0.62 + turnToWrite * 1.05 + luck * 0.2 + c * 0.13;
        const falls = !indoors[i] && (wasUp || size[i] > 0.2);
        doing[i] = falls ? DROP : LAND;
        since[i] = falls ? now + luck * 0.22 : now;
        continue;
      }
      doing[i] = STEER;
      if (indoors[i] && style === "rise") {
        // out of the windows, the middle of town first
        since[i] = now + (Math.abs(x[i] - width / 2) / width) * 0.5 + luck * 0.55 + c * 0.06;
      } else if (style === "paint") {
        // one colour after the other
        since[i] = now + c * 0.34 + luck * 0.25;
      } else {
        since[i] = now + luck * 0.18 + (fromCenter / 300) * 0.1;
      }
      if (indoors[i] && style !== "rise" && size[i] < 0.2) size[i] = 0;
    }
  }

  // everybody else goes home
  for (let k = 0; k < threes; k++) {
    if (isChosen[k]) continue;
    const wasUp = place[k] >= 0;
    const wait = random(0, 0.3);
    place[k] = -1;
    for (let i = k * 3; i < k * 3 + 3; i++) {
      since[i] = now + (wasUp ? wait : 0);
      if (wasUp && rain) {
        doing[i] = DROP;
      } else {
        if (doing[i] >= DRIZZLE) vy[i] *= 0.5;
        doing[i] = STEER;
      }
    }
  }

  // Windows that went dark get their light back after a while.
  const wasLit = lit.slice();
  lightWindows(dots, city);
  for (let k = 0; k < threes; k++) {
    if (isFirst || !lit[k] || wasLit[k] || size[k * 3] >= 0.3) continue;
    const window = city.windows[home[k]];
    const back = now + random(1.3, 3.6);
    for (let i = k * 3; i < k * 3 + 3; i++) {
      if (doing[i] !== STEER) continue;
      since[i] = back;
      indoors[i] = 1;
      x[i] = window.x;
      y[i] = window.y;
      z[i] = vx[i] = vy[i] = vz[i] = 0;
    }
  }

  // and a few of those left over make the weather, or the flocks
  if (rain) {
    for (const k of spare.slice(0, phone ? 130 : 240)) {
      for (let i = k * 3; i < k * 3 + 3; i++) {
        doing[i] = DRIZZLE;
        since[i] = now;
        x[i] = random(0, width * 1.2);
        y[i] = random(0, height);
      }
    }
  } else if (!calm) {
    for (const k of spare.slice(0, phone ? 42 : 70)) {
      for (let i = k * 3; i < k * 3 + 3; i++) {
        doing[i] = ROAM;
        since[i] = now + random(0, 0.8);
      }
    }
  }
}
