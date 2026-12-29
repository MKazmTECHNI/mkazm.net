"use client";

import { useEffect, useState } from "react";

// Falling lines on a wide monitor. globals.css shows fewer on smaller screens.
const LINES = 55;

// How long a caught line takes to hit the bridge, in ms.
const PLUNGE = 260;

function random(quotes, except) {
  const others = quotes.filter((quote) => quote !== except);
  const from = others.length ? others : quotes;
  return from[Math.floor(Math.random() * from.length)];
}

// Spreads numbers evenly between 0 and 1. Unlike Math.random() it gives the
// server and the browser the same answer, which React needs for the first render.
// Stepping by the golden ratio keeps the spacing even however many you use, and
// the square root of 3 keeps neighbours from falling side by side.
const GOLDEN = 0.618034;
const ROOT_3 = 0.732051;
const spread = (i, step) => (0.5 + i * step) % 1;

// Japanese characters are about twice as wide as Latin ones.
const width = (text) =>
  text.length + (text.match(/[\u2e80-\uffef]/g)?.length ?? 0);

function Line({ index, quotes, onCatch }) {
  const [{ count, quote }, setFall] = useState({
    count: 0,
    quote: quotes[index % quotes.length],
  });

  // Far lines are smaller, paler and slower than near ones.
  const depth = index % 3;
  const seconds = (100 + width(quote.text)) / (3.4 + depth * 1.3);
  const start = spread(index, ROOT_3);

  function plunge(event) {
    const [falling] = event.currentTarget.getAnimations();
    if (!falling) return onCatch(quote); // reduced motion: nothing is falling

    const left = falling.effect.getComputedTiming().endTime - falling.currentTime;
    falling.updatePlaybackRate(Math.max(1, left / PLUNGE));
    falling.play();
    setTimeout(() => onCatch(quote), PLUNGE);
  }

  return (
    <p
      key={count}
      className="line"
      data-depth={depth}
      lang={quote.lang}
      style={{
        left: `${(spread(index, GOLDEN) * 100).toFixed(2)}%`,
        "--start": start.toFixed(3),
        animationDuration: `${seconds.toFixed(1)}s`,
        // The first time around, start part-way down so it is already raining.
        animationDelay: count ? "0s" : `${(-start * seconds).toFixed(1)}s`,
      }}
      onClick={plunge}
      onAnimationEnd={() => setFall({ count: count + 1, quote: random(quotes) })}
    >
      {quote.text}
      {quote.credit && <span>{quote.credit}</span>}
    </p>
  );
}

function Caught({ quote }) {
  // Long quotes get smaller type so the bridge never swallows the sky.
  const fit = Math.min(1, Math.sqrt(52 / width(quote.text)));

  // Words and the spaces between them. Words land one after another, but the
  // whole quote is down within half a second however long it is.
  const parts = quote.text.split(/(\s+)/);
  const beat = Math.min(11, 500 / parts.length);

  return (
    <figure>
      <blockquote lang={quote.lang} style={{ "--fit": fit.toFixed(3) }}>
        {parts.map((word, i) =>
          i % 2 ? (
            word
          ) : (
            <span key={i} style={{ animationDelay: `${Math.round(i * beat)}ms` }}>
              {word}
            </span>
          ),
        )}
      </blockquote>
      <figcaption>{quote.credit}</figcaption>
    </figure>
  );
}

export default function Shower({ quotes }) {
  const [caught, setCaught] = useState(null);

  // Every visit opens with a different quote.
  useEffect(() => setCaught(random(quotes)), [quotes]);

  if (!quotes.length) return null;

  return (
    <>
      {/* Decoration: the same quotes are listed as plain text further down. */}
      <div className="rain" aria-hidden="true">
        {Array.from({ length: LINES }, (_, index) => (
          <Line key={index} index={index} quotes={quotes} onCatch={setCaught} />
        ))}
      </div>

      <div className="bridge">
        <div aria-live="polite">
          {caught && <Caught key={caught.text} quote={caught} />}
        </div>
        <div className="next">
          <button type="button" onClick={() => setCaught(random(quotes, caught))}>
            another quote
          </button>
          <p aria-hidden="true">or pick one from the rain</p>
        </div>
      </div>
    </>
  );
}
