import { canWrite } from "@/app/swarm/pen";
import saved from "@/content/quotes.json";
import { withIds } from "./slug";
import { tidy } from "./tidy";

const tidied = saved
  .map(({ text, author, source, rating, thoughts }) => ({
    text: tidy(text).replace(/\s+/g, " "),
    // sometimes the author and the source are the same
    credit: [...new Set([author, source].map(tidy))].filter(Boolean).join(", "),
    rating: Number(rating) || 0, // 0 means not rated yet
    thoughts: tidy(thoughts),
  }))
  .filter(({ text }) => text);

// Best first. Those without a rating keep their order from the editor and go last.
export const quotes = withIds(tidied, ({ text }) => text)
  .map((quote) => ({
    ...quote,
    path: `/quotes/${quote.id}`,
    // browsers and screen readers should know when something is Japanese
    lang: /[\u3040-\u30ff\u4e00-\u9fff]/.test(quote.text) ? "ja" : undefined,
    // the others get printed in ordinary letters
    isDrawn: canWrite(quote.text),
  }))
  .sort((a, b) => b.rating - a.rating);
