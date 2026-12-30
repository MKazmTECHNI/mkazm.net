import Link from "next/link";

export const metadata = { title: "Nothing here" };

export default function NotFound() {
  return (
    <div className="row appear">
      <h1 className="drawn">Nothing here</h1>
      <p>This page doesn’t exist, or not anymore.</p>
      <Link href="/" className="button">
        To the start
      </Link>
    </div>
  );
}
