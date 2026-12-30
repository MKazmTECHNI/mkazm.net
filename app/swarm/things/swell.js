import { quickSin, TAU } from "../maths";

// A slow swell that runs through flat things, so that they never stand quite still.
export function swell({ x, y, z }, width, up, deep) {
  const restY = y.slice();
  const restZ = z.slice();
  return (t) => {
    for (let i = 0; i < x.length; i++) {
      const at = (x[i] / width) * TAU;
      y[i] = restY[i] + quickSin(at * 0.75 - t * 1.5 + 60) * up;
      z[i] = restZ[i] + quickSin(at * 0.55 - t * 1.15 + 61) * deep;
    }
  };
}
