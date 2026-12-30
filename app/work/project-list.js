"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function ProjectList({ projects }) {
  const here = usePathname();
  return (
    <ul className={projects.length > 6 ? "projects many" : "projects"}>
      {projects.map(({ name, path }) => (
        <li key={path}>
          <Link href={path} aria-current={path === here ? "page" : undefined}>
            {name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
