import { write } from "../pen";

export const dots = ({ width, height, phone }, most, text) =>
  write(text, { width, height, largest: phone ? 84 : 120, most });

export const moves = () => ({
  inOrder: true,
  move: (t, lean) => [{ yaw: lean.x * 0.1, pitch: -lean.y * 0.08 }],
});
