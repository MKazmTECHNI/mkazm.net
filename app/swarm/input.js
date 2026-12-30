// Turns touches, the mouse, the wheel and keys into what the swarm understands:
// where the pointer is, taps, and steps to the next or the previous page.

const SWIPE = 48; // pixels

export function listen({ frame, canvas, text, pointer, onTap, onStep }) {
  // what there is to scroll on this page, if anything: long thoughts, or all of it
  const scroller = () => {
    const words = text.querySelector(".long") ?? text;
    return words.scrollHeight > words.clientHeight + 1 ? words : null;
  };

  const stopping = new AbortController();
  const { signal } = stopping;
  let pressed = null;

  const follow = (event) => {
    const { left, top } = frame.getBoundingClientRect();
    pointer.x = event.clientX - left;
    pointer.y = event.clientY - top;
  };

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      follow(event);
      pointer.on = true;
      pressed = { x: pointer.x, y: pointer.y, at: performance.now() };
      canvas.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  frame.addEventListener(
    "pointermove",
    (event) => {
      follow(event);
      pointer.on = event.pointerType === "mouse" || pressed !== null;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointerup",
    (event) => {
      if (event.pointerType !== "mouse") pointer.on = false;
      if (!pressed) return;
      const x = pointer.x - pressed.x;
      const y = pointer.y - pressed.y;
      const took = performance.now() - pressed.at;
      pressed = null;
      const longer = Math.abs(x) > Math.abs(y) ? x : y;
      if (Math.abs(longer) > SWIPE && took < 600) onStep(longer < 0 ? 1 : -1);
      else if (Math.hypot(x, y) < 9 && took < 450) onTap(pointer.x, pointer.y);
    },
    { signal },
  );
  const release = () => {
    pressed = null;
    pointer.on = false;
  };
  canvas.addEventListener("pointercancel", release, { signal });
  frame.addEventListener("pointerleave", release, { signal });

  addEventListener(
    "keydown",
    (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const sideways = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      const along = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[event.key];
      if (!sideways && !along) return;
      const words = scroller();
      if (along && words) {
        // these want to be read first, so hand them the key
        if (!words.contains(document.activeElement)) words.focus({ preventScroll: true });
        return;
      }
      event.preventDefault();
      onStep(sideways ?? along);
    },
    { signal },
  );

  // One flick, one step. A trackpad keeps sending events while it glides to a
  // stop, and those don't count, but a new push does.
  let total = 0;
  let lastAt = 0;
  let steppedAt = 0;
  let lastForce = 0;
  frame.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || scroller()?.contains(event.target)) return;
      event.preventDefault();
      const at = performance.now();
      const distance = event.deltaY || event.deltaX;
      const force = Math.abs(distance);
      if (at - lastAt > 180) total = steppedAt = 0;
      const newPush = at - steppedAt > 450 && force > lastForce * 1.4 + 6;
      lastAt = at;
      lastForce = force;
      if (steppedAt && !newPush) return;

      steppedAt = 0;
      total += distance;
      if (Math.abs(total) > 30) {
        onStep(total > 0 ? 1 : -1);
        total = 0;
        steppedAt = at;
      }
    },
    { signal, passive: false },
  );

  return () => stopping.abort();
}
