"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { createSwarm } from "./engine";

const LOST = { shape: "words", text: "Nothing here" };

const sectionOf = (path) => path.split("/")[1] || "home";

// The frame around every page: the dots behind it, the name and the menu.
// `scenes` says what the dots become on which page. This stays on the screen
// while the pages change, so the dots can fly from one to the next.
export default function Swarm({ scenes, children }) {
  const path = usePathname();
  const router = useRouter();
  const frame = useRef(null);
  const canvas = useRef(null);
  const stage = useRef(null);
  const text = useRef(null);
  const skyline = useRef(null);
  const swarm = useRef(null);
  const [isPlain, setIsPlain] = useState(false);

  const here = scenes.findIndex((scene) => scene.path === path);
  const scene = scenes[here] ?? LOST;
  const section = scene === LOST ? "lost" : sectionOf(path);
  const firstOf = (name) => scenes.find((other) => !other.skipped && sectionOf(other.path) === name).path;

  // the page that comes after this one, or before it, round and round
  const neighbour = (way) => {
    let at = here < 0 && way < 0 ? 0 : here;
    do at = (at + way + scenes.length) % scenes.length;
    while (scenes[at].skipped);
    return scenes[at].path;
  };

  const step = useEffectEvent((way) => {
    const next = neighbour(way);
    swarm.current?.loosen();
    // within a section, Back should lead out of it
    if (sectionOf(next) === section) router.replace(next, { scroll: false });
    else router.push(next, { scroll: false });
  });

  const prefetchNeighbours = useEffectEvent(() => {
    router.prefetch(neighbour(1));
    router.prefetch(neighbour(-1));
  });

  useEffect(() => {
    try {
      swarm.current = createSwarm({
        frame: frame.current,
        canvas: canvas.current,
        stage: stage.current,
        skyline: skyline.current,
        text: text.current,
        onStep: (way) => step(way),
      });
    } catch (error) {
      console.error(error);
    }
    if (!swarm.current) setIsPlain(true);
    return () => {
      swarm.current?.stop();
      swarm.current = null;
    };
  }, []);

  useEffect(() => {
    swarm.current?.become(scene);
    prefetchNeighbours();
  }, [scene]);

  // Browsers only do this for the window: new pages start at the top, and the
  // list of quotes is where one left it.
  const shown = useRef(path);
  const scrolled = useRef({});
  useLayoutEffect(() => {
    if (shown.current === path) return;
    shown.current = path;
    text.current.scrollTop = scrolled.current[path] ?? 0;
  }, [path]);

  // The old thing lets go the moment a link is pressed, not when the page is there.
  const onClickCapture = (event) => {
    const link = event.target.closest("a");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target || link.origin !== location.origin) return;
    if (link.pathname === path) swarm.current?.startle();
    else swarm.current?.loosen();
  };

  const menu = [
    ["Work", "work", firstOf("work")],
    ["Me", "me", "/me"],
    ["Quotes", "quotes", firstOf("quotes")],
  ];

  return (
    <div
      ref={frame}
      className={isPlain ? "frame plain" : "frame"}
      data-section={section}
      data-shape={scene.shape}
      onClickCapture={onClickCapture}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <header>
        <Link href="/" className="name">
          mkazm
        </Link>
      </header>
      <nav aria-label="Main">
        {menu.map(([name, key, href]) => (
          <Link key={key} href={href} aria-current={key !== section ? undefined : href === path ? "page" : "true"}>
            {name}
          </Link>
        ))}
      </nav>
      <div ref={stage} className="stage" />
      <main
        ref={text}
        className="text"
        tabIndex={-1}
        onScroll={(event) => (scrolled.current[path] = event.currentTarget.scrollTop)}
      >
        {children}
      </main>
      <div ref={skyline} className="skyline" />
    </div>
  );
}
