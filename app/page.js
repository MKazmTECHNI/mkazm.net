import savedQuotes from "@/content/quotes.json";
import Shower from "./shower";

// Quotes are typed with a plain ' in the CMS, so print the proper ’ instead, and
// mark Japanese so browsers and screen readers treat it as Japanese.
const quotes = savedQuotes.map(({ text, author, source }) => ({
  text: text.trim().replace(/'/g, "’"),
  credit: [author, source].filter(Boolean).join(", ").replace(/'/g, "’"),
  lang: /[\u3040-\u30ff\u4e00-\u9fff]/.test(text) ? "ja" : undefined,
}));

const projects = [
  {
    name: "technigram",
    about: "image gallery and sharing",
    url: "https://technigram.mkazm.net",
  },
  {
    name: "notewall",
    about: "a wall of sticky notes",
    url: "https://notewall.mkazm.net",
  },
  {
    name: "iou",
    about: "keeps track of who owes what",
    url: "https://iou.mkazm.net",
  },
];

export default function Page() {
  return (
    <>
      <header className="sky">
        <div className="top">
          <h1>mkazm</h1>
          <p>student, self-taught dev</p>
          <nav>
            <a href="#about">about</a>
            <a href="#projects">projects</a>
            <a href="#quotes">all quotes</a>
          </nav>
        </div>
        <Shower quotes={quotes} />
      </header>

      <main className="river">
        <section id="about" className="about">
          <img
            src="/avatar.jpg"
            alt="Drawing of someone with messy brown hair and glasses, leaning over a laptop"
            width="560"
            height="560"
          />
          <div>
            <h2>about</h2>
            <p>
              I’m a student and a self-taught dev. Mostly compsci and physics,
              but I’m just as drawn to literature, philosophy and the stories we
              tell ourselves. Some beginner robotics too, when the soldering
              iron calls. Also music and anime.
            </p>
            <p>
              I think learning should be messy: jump between fields, connect
              dots that don’t seem to connect, and build things just because
              they’re cool.
            </p>
            <p>
              <a href="https://github.com/MKazmTECHNI">github</a>
            </p>
          </div>
        </section>

        <section id="projects">
          <h2>projects</h2>
          <ul className="projects">
            {projects.map((project) => (
              <li key={project.name}>
                <a href={project.url}>{project.name}</a>
                <span>{project.about}</span>
              </li>
            ))}
          </ul>
        </section>

        <section id="quotes">
          <h2>all quotes</h2>
          <ul className="quotes">
            {quotes.map((quote, i) => (
              <li key={i}>
                <blockquote lang={quote.lang}>{quote.text}</blockquote>
                {quote.credit && <cite>{quote.credit}</cite>}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
