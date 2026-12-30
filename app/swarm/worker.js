import { build } from "./build";

self.onmessage = async ({ data }) => {
  try {
    const plan = await build(data);
    const buffers = Object.values(plan.places).map((field) => field.buffer);
    self.postMessage({ plan }, buffers);
  } catch (error) {
    self.postMessage({ problem: String(error) });
  }
};
