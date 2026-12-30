export const TAU = Math.PI * 2;

export const random = (from, to) => from + Math.random() * (to - from);

export const clamp = (value, least, most) => Math.min(most, Math.max(least, value));

// 0 to 1, but starting and ending gently
export const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// How much of the way something covers in `dt` seconds. With this, movements
// take as long on a 120 Hz screen as on a 60 Hz one.
export const share = (dt, rate) => 1 - Math.exp(-dt * rate);

// How much bigger something is drawn at depth z, for an eye that is `far` away.
export const nearness = (z, far) => far / Math.max(far * 0.26, far + z);

// Sines looked up in a table, for the places that need thousands per picture.
const WAVE = Float32Array.from({ length: 4096 }, (_, i) => Math.sin((i / 4096) * TAU));
export const quickSin = (angle) => WAVE[(angle * 651.8986 + 4096000) & 4095];
export const quickCos = (angle) => WAVE[(angle * 651.8986 + 4097024) & 4095];
