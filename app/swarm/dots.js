import { random, TAU } from "./maths";

// What a dot can be doing.
export const STEER = 0; // heading for its place, or holding it
export const LAND = 1; // falling as rain, timed to hit its place
export const DROP = 2; // let go by the old thing, falling out of the picture
export const DRIZZLE = 3; // rain that is only there for the weather
export const ROAM = 4; // circling with one of the three small flocks

const floats = (length, value) => Float32Array.from({ length }, value ?? (() => 0));

// Every dot is red, green or blue, and three on one spot make white. So they
// come in threes: dot 3 * k + c has colour c and belongs to three number k.
export function createDots(threes) {
  const total = threes * 3;
  return {
    threes,
    total,

    // for every dot
    x: floats(total),
    y: floats(total),
    z: floats(total),
    vx: floats(total),
    vy: floats(total),
    vz: floats(total),
    // how fast the thing carries it along, on top of its own speed
    cx: floats(total),
    cy: floats(total),
    cz: floats(total),
    size: floats(total),
    doing: new Uint8Array(total),
    since: floats(total), // when it starts, or started, doing that
    landing: floats(total), // when it should hit its place
    pace: floats(total, () => random(0.75, 1.25)), // some are quicker than others
    quirk: floats(total, () => random(0, TAU)),
    indoors: new Uint8Array(total), // 1 while it still sits in its window

    // for every three
    place: new Int32Array(threes).fill(-1), // which place of the thing is theirs, or -1
    home: new Int32Array(threes), // their window
    lit: new Uint8Array(threes), // 1 for the three that keeps the light on there
  };
}
