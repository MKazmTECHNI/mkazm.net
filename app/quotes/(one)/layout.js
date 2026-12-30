import Link from "next/link";
import { quotes } from "@/lib/quotes";
import Another from "./another";

// The buttons stay where they are while one goes from quote to quote.
export default function QuoteLayout({ children }) {
  return (
    <div className="quote appear">
      {children}
      <div className="buttons">
        <Another paths={quotes.map(({ path }) => path)} />
        <Link href="/quotes" className="all-link">
          All {quotes.length}
        </Link>
      </div>
    </div>
  );
}
