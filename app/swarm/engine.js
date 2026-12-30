import { createBuilder } from "./builder";
import { choose, letGo, send } from "./call";
import { assignHomes, createCity, lightWindows } from "./city";
import { createDots } from "./dots";
import { listen } from "./input";
import { random, share } from "./maths";
import { createPicture } from "./picture";
import { pose } from "./pose";
import { step } from "./step";
import * as coin from "./things/coin";
import * as face from "./things/face";
import * as heart from "./things/heart";
import * as knight from "./things/knight";
import * as name from "./things/name";
import * as note from "./things/note";
import * as planets from "./things/planets";
import * as voice from "./things/voice";
import * as words from "./things/words";

// Every dot here is red, green or blue, and three on one spot make white. At
// night they leave the windows and come together into things.

const moves = {
  coin: coin.moves,
  face: face.moves,
  heart: heart.moves,
  knight: knight.moves,
  name: name.moves,
  note: note.moves,
  planets: planets.moves,
  voice: voice.moves,
  words: words.moves,
};

// How the dots get there. Everything else turns into place.
const STYLES = { name: "rise", face: "paint", words: "rain", rain: "rain" };

// What a thing says about its movement, and what it is when it doesn't say.
const USUAL = {
  tilt: 0, // how much one looks down on it
  lower: 0, // how far below the middle of the stage it stands
  mix: 0, // how white the light on it is
  sunlit: false, // the light comes from its middle
  opaque: false, // one can't see its far side at all
  solid: [], // the first parts are balls that hide what is behind them: how big they are
  pull: 8.5, // how hard it draws the dots in
  swirl: 0, // how much faster they go round far out
  wind: 1, // how much they get blown about on the way
  beat: null, // draws them in in beats
  sync: null, // the moment of its movement that should fall into the time it forms
  young: 0, // for how many seconds it is still dust
  inOrder: false, // the dots land one after the other
  live: null, // changes the places themselves
  move: () => [],
};

const NOTHING = { count: 0, spacing: 1, places: { part: [] } };
const WAKE = 0.75; // seconds the city is quiet before the first dots leave

export function createSwarm({ frame, canvas, stage, skyline, text, onStep }) {
  const dots = createDots(innerWidth < 900 ? 4200 : 5600);
  const picture = createPicture(canvas, dots.total);
  if (!picture) return null;

  const builder = createBuilder();
  const prefersCalm = matchMedia("(prefers-reduced-motion: reduce)");
  const fields = ["x", "y", "z", "lastX", "lastY", "lastZ", "r", "g", "b"];
  const world = {
    dots,
    // where every place of the thing is right now, and how big its three dots are
    targets: Object.fromEntries(fields.map((field) => [field, new Float32Array(dots.threes)])),
    thing: { ...USUAL, ...NOTHING, center: { x: 0, y: 0 }, box: {}, lag: 0, born: 0 },
    city: null,
    now: 0,
    loose: 0, // since when the dots have let go and wait for the next thing
    wind: 0,
    width: 0,
    height: 0,
    phone: true,
    calm: prefersCalm.matches,
    // what lies further away moves towards this spot
    eye: { x: 0, y: 0, far: 1000 },
    lean: { x: 0, y: 0 },
    pointer: { x: 0, y: 0, on: false },
    waves: [],
  };

  let scene = null; // what they should be
  let wanted = null; // what still has to be built
  let building = false;
  let built = null; // waits for its turn
  let plan = null; // who goes where, to be sent off in the next picture
  let awake = false; // whether they ever left the windows
  let nudge = 8;

  /* ---------- the room ---------- */

  // where the stage is, seen from the corner of the frame
  function measure() {
    const outer = frame.getBoundingClientRect();
    const inner = stage.getBoundingClientRect();
    const side = world.phone ? 14 : 24;
    return {
      x: inner.left - outer.left + inner.width / 2,
      y: inner.top - outer.top + inner.height / 2,
      width: Math.max(100, inner.width - side * 2),
      height: Math.max(100, inner.height - 12),
      phone: world.phone,
      wide: world.width > 600,
    };
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = frame;
    if (!width || !height || (width === world.width && height === world.height)) return;
    const isFirst = !world.city;
    Object.assign(world, { width, height, phone: width < 900 });
    world.eye.y = height * 0.42;
    world.eye.far = Math.max(1000, width * 0.75);
    picture.resize(width, height, Math.min(devicePixelRatio || 1, world.phone ? 3 : 2));

    const outer = frame.getBoundingClientRect();
    const sky = skyline.getBoundingClientRect();
    world.city = createCity({ width, top: sky.top - outer.top, bottom: sky.bottom - outer.top, phone: world.phone });
    assignHomes(dots, world.city);
    lightWindows(dots, world.city);
    if (!isFirst) return;

    world.eye.x = width / 2;
    for (let i = 0; i < dots.total; i++) {
      const home = world.city.windows[dots.home[Math.floor(i / 3)]];
      dots.x[i] = home.x;
      dots.y[i] = home.y;
      dots.since[i] = random(0, 0.5);
      dots.indoors[i] = 1;
    }
  }

  const isSameRoom = (a, b) => ["x", "y", "width", "height"].every((side) => Math.abs(a[side] - b[side]) < 1);

  // The room for a thing changes with the window, and with the words below it.
  function refit() {
    resize();
    if (!scene || wanted) return;
    const next = plan?.thing ?? built?.thing;
    if (isSameRoom((next ?? world.thing).box, measure())) return;
    built = plan = null;
    order({ scene, fits: !next });
  }

  /* ---------- becoming something ---------- */

  function loosen() {
    if (world.loose || !world.thing.count || world.calm) return;
    letGo(world);
    world.loose = world.now;
  }

  function become(next) {
    if (next.shape === scene?.shape && next.text === scene?.text) {
      world.loose = 0;
      return;
    }
    scene = next;
    built = plan = null;
    loosen();
    order({ scene, fits: false });
  }

  async function order(request) {
    wanted = request;
    if (building) return;
    building = true;
    while (wanted) {
      const current = wanted;
      const { shape, text: words } = current.scene;
      const box = measure();
      try {
        const made = shape === "rain" ? NOTHING : await builder.build({ shape, text: words, box, threes: dots.threes });
        // by now something else may be wanted, or the room may have changed
        if (wanted !== current || !isSameRoom(box, measure())) continue;
        built = { thing: dress(shape, made, box), fits: current.fits };
      } catch (error) {
        console.error(error);
      }
      if (wanted === current) wanted = null;
    }
    building = false;
  }

  function dress(shape, { count, spacing, places }, box) {
    const moving = { ...USUAL, ...moves[shape]?.(box, places, spacing) };
    const center = { x: box.x, y: box.y + moving.lower };
    return { ...moving, shape, count, spacing, places, box, center, lag: 0, born: 0 };
  }

  // Same dots, other size: everybody keeps their place.
  function swap(thing) {
    const { lag, born } = world.thing;
    world.thing = { ...thing, lag, born, parts: null };
    pose(world, 0);
    const { targets } = world;
    targets.lastX.set(targets.x);
    targets.lastY.set(targets.y);
    targets.lastZ.set(targets.z);
  }

  /* ---------- one picture after the other ---------- */

  function tick(dt) {
    const { lean, pointer, waves } = world;
    world.now += dt;
    world.calm = prefersCalm.matches;
    const { now, calm } = world;

    const leaning = pointer.on && !calm;
    lean.x += ((leaning ? (pointer.x / world.width - 0.5) * 2 : 0) - lean.x) * share(dt, 5);
    lean.y += ((leaning ? (pointer.y / world.height - 0.5) * 2 : 0) - lean.y) * share(dt, 5);

    let isNew = false;
    if (!plan && built && (awake || calm || now > WAKE)) {
      const { thing, fits } = built;
      built = null;
      if (fits && thing.count === world.thing.count) {
        swap(thing);
        isNew = true;
      } else {
        const style = !awake && thing.count ? "rise" : fits ? "turn" : (STYLES[thing.shape] ?? "turn");
        plan = choose(world, thing, style);
        awake = true;
      }
      if (!calm) {
        advance(dt, isNew);
        return;
      }
    }
    if (plan) {
      send(world, plan);
      plan = null;
      isNew = true;
    }

    // Nothing came of it, so they go back to what they were.
    if (world.loose && !wanted && !built && now - world.loose > 4) world.loose = 0;

    // every now and then something startles them
    if (now > nudge) {
      nudge = now + random(6.5, 10);
      const { count, center, box, shape, born } = world.thing;
      if (count && shape !== "words" && !pointer.on && !calm && now - born > 5) {
        ripple(center.x + random(-0.4, 0.4) * box.width, center.y + random(-0.2, 0.2) * box.height);
      }
    }
    while (waves.length && now - waves[0].since > 0.9) waves.shift();
    advance(dt, isNew);
  }

  function advance(dt, isNew) {
    const { thing, calm, eye } = world;
    eye.x += ((thing.center.x || world.width / 2) - eye.x) * (calm ? 1 : share(dt, 3));
    if (!isNew) pose(world, dt);
    step(world, dt);
    picture.draw(dots, world.city.walls, eye);
  }

  const ripple = (x, y) => world.waves.push({ x, y, since: world.now });

  let last = performance.now();
  let request = requestAnimationFrame(function next(at) {
    request = requestAnimationFrame(next);
    const dt = Math.min(0.05, (at - last) / 1000);
    last = at;
    if (dt > 0 && world.city) tick(dt);
  });

  resize();
  const watcher = new ResizeObserver(refit);
  watcher.observe(frame);
  watcher.observe(stage);
  const stopListening = listen({ frame, canvas, text, pointer: world.pointer, onTap: ripple, onStep });

  return {
    world, // so that one can have a look at it from the console
    become,
    loosen,
    startle: () => ripple(world.thing.center.x, world.thing.center.y),
    stop() {
      cancelAnimationFrame(request);
      watcher.disconnect();
      stopListening();
      builder.stop();
      picture.stop();
    },
  };
}
