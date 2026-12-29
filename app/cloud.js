import Link from "next/link";

const links = [
  ["about", "/#about"],
  ["projects", "/#projects"],
  ["all quotes", "/quotes"],
];

// The raincloud at the top of every page. Its child is the "mkazm" title slip,
// and "here" is the address of the page it's on.
export default function Cloud({ here, children }) {
  return (
    <div className="top">
      {children}
      <p>student, self-taught dev</p>
      <nav>
        {links.map(([name, href]) => (
          <Link key={href} href={href} aria-current={href === here ? "page" : undefined}>
            {name}
          </Link>
        ))}
      </nav>
    </div>
  );
}
