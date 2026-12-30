import Link from "next/link";
import { quotes } from "@/lib/quotes";
import Rating from "./rating";

export const metadata = {
  title: "All quotes",
  description: "Every quote that rains on this site, and what I think of them.",
  alternates: { canonical: "/quotes" },
};

export default function Quotes() {
  return (
    <div className="all appear">
      <h1>
        {quotes.length} quotes{quotes[0]?.rating > 0 && ", best first"}
      </h1>
      <ol>
        {quotes.map(({ id, path, text, credit, rating, lang }) => (
          <li key={id} id={id}>
            <Link href={path} prefetch={false}>
              <span className="words" lang={lang}>
                {text}
              </span>
              <span className="credit">
                {credit}
                <Rating value={rating} />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
