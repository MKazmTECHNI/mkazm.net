// Turns drawings and solids into places for dots to stand.
//
// A place is { x, y, z, nx, ny, nz, ... }: where it is and which way the surface
// faces there. z points away from you, so what faces you has a negative nz.

const TAU = Math.PI * 2;

export function sketchpad(width, height) {
  const canvas =
    typeof OffscreenCanvas === "undefined"
      ? Object.assign(document.createElement("canvas"), { width, height })
      : new OffscreenCanvas(width, height);
  return canvas.getContext("2d", { willReadFrequently: true });
}

// How far every pixel of a drawn shape is from its edge. This is the exact way
// by Felzenszwalb and Huttenlocher: first along the columns, then along the rows.
function distancesToEdge(inside, width, height) {
  const FAR = 1e9;
  const longest = Math.max(width, height);
  const field = new Float64Array(width * height);
  const line = new Float64Array(longest);
  const lowest = new Int32Array(longest);
  const until = new Float64Array(longest + 1);
  for (let i = 0; i < field.length; i++) field[i] = inside[i] ? FAR : 0;

  const sweep = (start, stride, length) => {
    for (let i = 0; i < length; i++) line[i] = field[start + i * stride];
    let k = 0;
    lowest[0] = 0;
    until[0] = -FAR;
    until[1] = FAR;
    for (let q = 1; q < length; q++) {
      let crossing;
      do {
        const r = lowest[k];
        crossing = (line[q] + q * q - line[r] - r * r) / (2 * q - 2 * r);
      } while (crossing <= until[k] && --k > -1);
      k++;
      lowest[k] = q;
      until[k] = crossing;
      until[k + 1] = FAR;
    }
    k = 0;
    for (let q = 0; q < length; q++) {
      while (until[k + 1] < q) k++;
      const r = lowest[k];
      field[start + q * stride] = (q - r) * (q - r) + line[r];
    }
  };

  for (let x = 0; x < width; x++) sweep(x, width, height);
  for (let y = 0; y < height; y++) sweep(y * width, 1, width);
  return Float32Array.from(field, Math.sqrt);
}

// Rows of dots that follow the outline inwards, one row every `gap`. `scale` is
// how many pixels of the drawing one unit takes up.
function followOutline(depth, width, height, scale, spacing, deepest) {
  const FIRST = 0.55;
  const gap = spacing * 0.93;
  const rowCount = Math.max(0, Math.ceil((deepest / scale - FIRST * spacing) / gap));
  const rowAt = (pixels) => (pixels / scale - FIRST * spacing) / gap;

  // One look at the picture is enough to know which rows pass through which pixels.
  const crossed = Array.from({ length: rowCount }, () => []);
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const at = y * width + x;
      const [a, b, c, d] = [depth[at], depth[at + 1], depth[at + width + 1], depth[at + width]];
      const highest = Math.max(a, b, c, d);
      if (highest === 0) continue;
      const from = Math.max(0, Math.floor(rowAt(Math.min(a, b, c, d))) + 1);
      const to = Math.min(rowCount - 1, Math.floor(rowAt(highest)));
      for (let row = from; row <= to; row++) crossed[row].push(at);
    }
  }

  const places = [];
  for (let row = 0; row < rowCount; row++) {
    const level = FIRST * spacing + row * gap;

    // the short piece of the row inside every pixel it crosses
    const pieces = [];
    for (const at of crossed[row]) {
      const x = at % width;
      const y = (at - x) / width;
      const a = depth[at] / scale - level;
      const b = depth[at + 1] / scale - level;
      const c = depth[at + width + 1] / scale - level;
      const d = depth[at + width] / scale - level;
      const cuts = [];
      if (a < 0 !== b < 0) cuts.push([x + a / (a - b), y]);
      if (b < 0 !== c < 0) cuts.push([x + 1, y + b / (b - c)]);
      if (c < 0 !== d < 0) cuts.push([x + 1 - c / (c - d), y + 1]);
      if (d < 0 !== a < 0) cuts.push([x, y + 1 - d / (d - a)]);
      for (let i = 0; i + 1 < cuts.length; i += 2) pieces.push([cuts[i], cuts[i + 1]]);
    }

    // join the pieces end to end, then set dots along the whole line
    const key = ([x, y]) => Math.round(x * 40) * 100003 + Math.round(y * 40);
    const ends = new Map();
    pieces.forEach((piece, i) =>
      piece.forEach((end, side) => {
        const here = ends.get(key(end));
        if (here) here.push([i, side]);
        else ends.set(key(end), [[i, side]]);
      }),
    );
    const used = new Uint8Array(pieces.length);
    for (let i = 0; i < pieces.length; i++) {
      if (used[i]) continue;
      used[i] = 1;
      const backwards = [pieces[i][0]];
      const forwards = [pieces[i][1]];
      for (const way of [forwards, backwards]) {
        for (;;) {
          const next = ends.get(key(way.at(-1)))?.find(([other]) => !used[other]);
          if (!next) break;
          used[next[0]] = 1;
          way.push(pieces[next[0]][1 - next[1]]);
        }
      }
      placeAlong([...backwards.reverse(), ...forwards], scale, spacing, places);
    }
  }

  return fillGaps(places, depth, width, height, scale, spacing);
}

function placeAlong(line, scale, spacing, places) {
  const between = (i) => Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) / scale;
  let length = 0;
  for (let i = 1; i < line.length; i++) length += between(i);
  if (length < spacing * 0.7) return;

  const step = length / Math.max(1, Math.round(length / spacing));
  let next = step / 2;
  let done = 0;
  for (let i = 1; i < line.length; i++) {
    const piece = between(i);
    while (piece > 0 && done + piece >= next) {
      const t = (next - done) / piece;
      const [x, y] = line[i - 1];
      places.push([(x + (line[i][0] - x) * t) / scale, (y + (line[i][1] - y) * t) / scale]);
      next += step;
    }
    done += piece;
  }
}

// Leaves out dots that got too close to another one, then puts new ones where
// there is room left. Every dot writes into a map how far it is from the pixels
// around it, so nobody has to go looking for neighbours.
function fillGaps(places, depth, width, height, scale, spacing) {
  const unit = spacing * scale;
  const reach = Math.ceil(unit * 0.8);
  const nearest = new Float32Array(width * height).fill(9);
  const kept = [];
  const clamp = (value, most) => Math.min(most, Math.max(0, Math.round(value)));

  const add = (place) => {
    kept.push(place);
    const x = place[0] * scale;
    const y = place[1] * scale;
    const right = Math.min(width - 1, Math.round(x) + reach);
    const bottom = Math.min(height - 1, Math.round(y) + reach);
    for (let py = Math.max(0, Math.round(y) - reach); py <= bottom; py++) {
      for (let px = Math.max(0, Math.round(x) - reach); px <= right; px++) {
        const away = ((px - x) ** 2 + (py - y) ** 2) / (unit * unit);
        const at = py * width + px;
        if (away < nearest[at]) nearest[at] = away;
      }
    }
  };

  for (const place of places) {
    const at = clamp(place[1] * scale, height - 1) * width + clamp(place[0] * scale, width - 1);
    if (nearest[at] > 0.62 ** 2) add(place);
  }
  for (const [room, size] of [[0.64, 1], [0.36, 0.62]]) {
    for (let y = 0, at = 0; y < height; y++) {
      for (let x = 0; x < width; x++, at++) {
        if (nearest[at] >= room && depth[at] > unit * 0.5) add([x / scale, y / scale, size]);
      }
    }
  }
  return kept;
}

const MARGIN = 2; // pixels around a drawing, so that it has an edge on every side

// A drawing blown up like a cushion. Gives back a function that covers it with
// dots: how far apart they are, and how thick the cushion may get.
export function puff(draw, width, height, spacing) {
  const scale = Math.min(1.7, Math.max(1.15, 7 / spacing), Math.sqrt(5.5e5 / (width * height)));
  const pen = sketchpad(Math.ceil(width * scale) + MARGIN * 2, Math.ceil(height * scale) + MARGIN * 2);
  const across = pen.canvas.width;
  const down = pen.canvas.height;
  pen.translate(MARGIN, MARGIN);
  pen.scale(scale, scale);
  draw(pen);

  const pixels = pen.getImageData(0, 0, across, down).data;
  const inside = new Uint8Array(across * down);
  for (let i = 0; i < inside.length; i++) inside[i] = pixels[i * 4 + 3] > 127 ? 1 : 0;
  const depth = distancesToEdge(inside, across, down);
  let deepest = 1;
  for (const value of depth) if (value > deepest) deepest = value;

  return (apart, thickness = Infinity, bothSides = false) => {
    const radius = Math.min(thickness * scale, deepest);
    const left = width / 2 + MARGIN / scale;
    const top = height / 2 + MARGIN / scale;
    const heightAt = (x, y) => {
      const edge = x < 0 || y < 0 || x >= across || y >= down ? 0 : depth[y * across + x];
      const t = 1 - Math.min(1, edge / radius);
      return Math.sqrt(Math.max(0, 1 - t * t)) * radius;
    };

    const dots = [];
    for (const [x, y, size = 1] of followOutline(depth, across, down, scale, apart, deepest)) {
      const px = Math.round(x * scale);
      const py = Math.round(y * scale);
      const nx = -(heightAt(px + 2, py) - heightAt(px - 2, py)) / 4;
      const ny = -(heightAt(px, py + 2) - heightAt(px, py - 2)) / 4;
      const length = Math.hypot(nx, ny, 1);
      const z = heightAt(px, py) / scale;
      const dot = { x: x - left, y: y - top, nx: nx / length, ny: ny / length, size };
      dots.push({ ...dot, z: -z, nz: -1 / length });
      if (bothSides) dots.push({ ...dot, z, nz: 1 / length });
    }
    return dots;
  };
}

// An SVG path as something `puff` can draw, moved so that it starts at 0, 0.
export const drawing = (path, scaleX, scaleY, left, top) => (pen) => {
  pen.scale(scaleX, scaleY);
  pen.translate(-left, -top);
  pen.fill(new Path2D(path));
};

export function ball(radius, spacing) {
  const count = Math.round(((4 * Math.PI * radius * radius) / (spacing * spacing)) * 1.08);
  return Array.from({ length: count }, (_, i) => {
    const ny = 1 - (2 * (i + 0.5)) / count;
    const around = Math.sqrt(1 - ny * ny);
    const angle = i * 2.39996; // the golden angle, so that no pattern shows
    const nx = Math.cos(angle) * around;
    const nz = Math.sin(angle) * around;
    return { x: nx * radius, y: ny * radius, z: nz * radius, nx, ny, nz };
  });
}

// A turned solid, like the foot of a chess piece, from a list of [height, radius].
export function lathe(profile, spacing) {
  const dots = [];
  for (let i = 1; i < profile.length; i++) {
    const [y0, r0] = profile[i - 1];
    const [y1, r1] = profile[i];
    const length = Math.hypot(y1 - y0, r1 - r0);
    const rings = Math.max(1, Math.round(length / spacing));
    const outwards = (y1 - y0) / length;
    const side = outwards < 0 ? -1 : 1;
    const ny = (-(r1 - r0) / length) * side;

    for (let ring = 0; ring < rings; ring++) {
      const t = (ring + 0.5) / rings;
      const y = y0 + (y1 - y0) * t;
      const radius = r0 + (r1 - r0) * t;
      const count = Math.max(1, Math.round((TAU * radius) / spacing));
      for (let j = 0; j < count; j++) {
        const angle = ((j + (ring % 2) / 2) / count) * TAU;
        const nx = Math.cos(angle) * outwards * side;
        const nz = Math.sin(angle) * outwards * side;
        dots.push({ x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius, nx, ny, nz });
      }
    }
  }
  return dots;
}

// Draws with a bit more room between the dots until there are enough of them for
// the whole thing. `cover` takes the spacing and gives back the dots.
export function fill(spacing, most, cover) {
  let dots = cover(spacing);
  for (let i = 0; dots.length > most && i < 6; i++) {
    spacing *= Math.sqrt(dots.length / most) * 1.015;
    dots = cover(spacing);
  }
  return { dots, spacing };
}
