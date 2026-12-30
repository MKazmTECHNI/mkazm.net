// Has things built in a worker, so that the page stays smooth meanwhile. Where
// that isn't possible, the page builds them itself.
export function createBuilder() {
  let worker = null;
  let answer = null;

  const give = (result) => {
    answer?.(result);
    answer = null;
  };

  const onPage = async (request) => {
    const { build } = await import("./build");
    return build(request);
  };

  try {
    worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => give(data);
    worker.onerror = () => {
      worker = null;
      give({ problem: "the worker didn't start" });
    };
  } catch {
    worker = null;
  }

  return {
    // One at a time: ask again only after the answer has come.
    async build(request) {
      if (worker) {
        const { plan, problem } = await new Promise((resolve) => {
          answer = resolve;
          worker.postMessage(request);
        });
        if (plan) return plan;
        console.warn("Building on the page instead:", problem);
      }
      return onPage(request);
    },
    stop() {
      worker?.terminate();
      worker = null;
    },
  };
}
