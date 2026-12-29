import Link from "next/link";
import { drops, quotes } from "./all-quotes";
import Boat from "./boat";
import Cloud from "./cloud";
import Ripples from "./ripples";
import Sails from "./sails";
import Shower from "./shower";

const opinionated = quotes.some((quote) => quote.rating || quote.thoughts);

export default function Page() {
  return (
    <>
      <header className="sky">
        <Cloud>
          <h1 className="slip">mkazm</h1>
        </Cloud>
        <Shower quotes={drops} />
      </header>

      <main className="river">
        <Ripples />
        <section id="about" className="about">
          <Boat />
          <div>
            <p className="motto">Jack of all trades, master of some.</p>
            <p>
              I believe learning should be messy: jump between fields, connect
              dots that don’t seem to connect, and build things just because
              they’re cool.
            </p>
          </div>
        </section>

        <section id="projects" className="projects">
          <h2 className="slip">projects</h2>
          <Sails />
        </section>
      </main>

      <footer>
        <Link href="/quotes" className="pier plank">
          all {quotes.length} quotes{opinionated && ", and what I think of them"}
        </Link>
      </footer>
    </>
  );
}
