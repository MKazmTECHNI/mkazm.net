import * as coin from "./things/coin";
import * as face from "./things/face";
import * as heart from "./things/heart";
import * as knight from "./things/knight";
import * as name from "./things/name";
import * as note from "./things/note";
import * as planets from "./things/planets";
import * as voice from "./things/voice";
import * as words from "./things/words";

const plans = {
  coin: coin.dots,
  face: face.dots,
  heart: heart.dots,
  knight: knight.dots,
  name: name.dots,
  note: note.dots,
  planets: planets.dots,
  voice: voice.dots,
  words: words.dots,
};

// What a place says about itself, and what it is when it doesn't say.
// nx, ny, nz: which way the surface faces there. glow: 1 shines by itself, 0 needs light.
// part: which moving part it belongs to. late, far: where it is while still dust.
const FIELDS = {
  x: 0, y: 0, z: 0,
  nx: 0, ny: 0, nz: -1,
  r: 1, g: 1, b: 1,
  size: 1, glow: 0, part: 0,
  late: 0, far: 0,
};

// Works out where all the dots of a thing stand, in a box { width, height, ... }
// around 0, 0. This can take a while, so it runs in the worker.
export async function build({ shape, text, box, threes }) {
  // A few threes stay behind, for the windows and the flocks.
  const plan = await plans[shape](box, Math.floor(threes * 0.84), text);

  let list = plan.dots;
  if (list.length > threes) {
    list = list
      .map((dot) => [Math.random(), dot])
      .sort(([a], [b]) => a - b)
      .slice(0, threes)
      .map(([, dot]) => dot);
  }

  const places = {};
  for (const [field, usual] of Object.entries(FIELDS)) {
    places[field] = Float32Array.from(list, (dot) => dot[field] ?? usual);
  }
  return { count: list.length, spacing: plan.spacing, places };
}
