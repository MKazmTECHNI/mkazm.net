import Link from "next/link";
import { drops, quotes } from "../all-quotes";
import Cloud from "../cloud";
import Ripples from "../ripples";
import { Sail } from "../sails";
import Sky from "./sky";
import "./deck.css";

export const metadata = {
  title: "all quotes",
  description: "Every quote that rains on the front page.",
};

// Best first. Quotes without a rating keep their order from the CMS and go last.
const ranked = [...quotes].sort((a, b) => b.rating - a.rating);

// Letters in the longest word, so that boards never have to split it. Japanese
// can break anywhere, and past 16 letters it's probably a link.
const longest = (text) =>
  Math.min(16, Math.max(4, ...text.split(/[\s\u2e80-\uffef]+/).map((word) => word.length)));

export default function Quotes() {
  return (
    <>
      <header className="sky low">
        <Cloud here="/quotes">
          <Link href="/" className="slip">
            mkazm
          </Link>
        </Cloud>
        <Sky quotes={drops} />
        <div className="bridge">
          <div>
            <h1>all quotes</h1>
            <p>
              {ranked[0]?.rating > 0 &&
                "My favourites come first: the bigger the words, the more I like them. "}
              Pick one from the rain to find it below.
            </p>
          </div>
        </div>
      </header>

      <main>
        <ul className="deck">
          {ranked.map((quote) => (
            <li
              key={quote.id}
              id={quote.id}
              className="plank"
              style={{
                "--rating": quote.rating || undefined,
                "--width": quote.width,
                "--longest": longest(quote.text),
              }}
            >
              {quote.rating > 0 && (
                <p className="stamp">
                  <span>{quote.rating}</span>
                  <span className="of">/</span>
                  <span>10</span>
                </p>
              )}
              <blockquote lang={quote.lang}>{quote.text}</blockquote>
              {quote.credit && <cite>{quote.credit}</cite>}
              {quote.thoughts && <p className="note">{quote.thoughts}</p>}
            </li>
          ))}
        </ul>
      </main>

      <footer className="river">
        <Ripples />
        <Sail name="back" about="to the rain" url="/" />
      </footer>
    </>
  );
}
