"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Another({ paths }) {
  const here = paths.indexOf(usePathname());
  return (
    // Going through ten quotes shouldn't take ten times Back to get out of.
    <Link href={paths[(here + 1) % paths.length]} className="button" replace>
      Another one
    </Link>
  );
}
