import { sketchpad } from "../solids";
import { swell } from "./swell";

const PICTURE = "/face.webp"; // the portrait without its background
const PIXELS = 200;

const sizeOf = ({ width, height }) => Math.min(width, height);

export async function dots(box) {
  const response = await fetch(PICTURE);
  const image = await createImageBitmap(await response.blob());
  const pen = sketchpad(PIXELS, PIXELS);
  pen.drawImage(image, 0, 0, PIXELS, PIXELS);
  const pixels = pen.getImageData(0, 0, PIXELS, PIXELS).data;

  const size = sizeOf(box);
  const spacing = Math.max(4, size / 76);
  const rows = Math.floor(size / (spacing * 0.866));
  const columns = Math.floor(size / spacing);
  const pixel = (at) => Math.min(PIXELS - 1, Math.floor(at * PIXELS));
  const dots = [];

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const x = (i + (j % 2) / 2 + 0.25) / columns;
      const y = (j + 0.5) / rows;
      const at = (pixel(y) * PIXELS + pixel(x)) * 4;
      if (pixels[at + 3] < 120) continue;

      // The photo cuts off the top of the hair and the shoulders. Rounding the
      // one and thinning out the other hides where it ends.
      const crown = y - Math.min(0.06, ((x - 0.6) / 0.15) ** 2 * 0.036);
      if (crown < 0) continue;
      const fade = Math.min(1, (1 - x) * 9 + 0.12, (1 - y) * 8 + 0.12, crown * 11 + 0.42);
      if (Math.random() > fade + 0.25) continue;

      const light = (channel) => Math.min(1.12, ((pixels[at + channel] / 255) * 1.12) ** 1.75 + 0.012);
      dots.push({
        x: (x - 0.5) * size,
        y: (y - 0.5) * size,
        z: ((x - 0.52) ** 2 + (y - 0.4) ** 2) * size * 0.55,
        r: light(0),
        g: light(1),
        b: light(2),
        size: fade,
        glow: 1,
      });
    }
  }
  return { dots, spacing };
}

export function moves(box, places) {
  const size = sizeOf(box);
  return {
    live: swell(places, size, size * 0.008, size * 0.05),
    move: (t, lean) => [{ yaw: Math.sin(t * 0.45) * 0.1 - lean.x * 0.3, pitch: lean.y * 0.16 }],
  };
}
