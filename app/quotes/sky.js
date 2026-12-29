"use client";

import { Rain } from "../shower";

// Jumps to the quote's board the way a plain link to "#its-id" would, so that
// :target in deck.css lights it up and Back returns to the rain. The browser
// starts a new history entry for that without Next's state in it, and then Back
// from another page would change the address but not the page, so copy it over.
function find({ id }) {
  const { state } = history;
  location.assign(`#${encodeURIComponent(id)}`);
  history.replaceState(state, "");
}

export default function Sky({ quotes }) {
  return <Rain quotes={quotes} onCatch={find} />;
}
