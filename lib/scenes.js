import { projects } from "./projects";
import { quotes } from "./quotes";

// What the dots become on every page, in the order in which one walks through
// the site. A project without a shape of its own gets its name written.
export const scenes = [
  { path: "/", shape: "name" },
  ...projects.map(({ path, name, shape }) => (shape ? { path, shape } : { path, shape: "words", text: name })),
  { path: "/me", shape: "face" },
  { path: "/quotes", shape: "rain", skipped: true },
  ...quotes.map(({ path, text, isDrawn }) => (isDrawn ? { path, shape: "words", text } : { path, shape: "rain" })),
];
