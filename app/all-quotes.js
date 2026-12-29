import saved from "@/content/quotes.json";

// Quotes are typed with a plain ' in the CMS, so print the proper ’ instead.
const tidy = (text) => (text ?? "").trim().replace(/'/g, "’");

// "Not all those who wander are lost" -> "not-all-those-who-wander-are", so a
// link can point at one quote.
const slug = (text) =>
  (text.toLowerCase().replace(/’/g, "").match(/[\p{L}\p{N}]+/gu) ?? ["quote"])
    .slice(0, 6)
    .join("-");

const taken = new Map();

export const quotes = saved.map(({ text, author, source, rating, thoughts }) => {
  const words = tidy(text);
  const id = slug(words);
  const copies = (taken.get(id) ?? 0) + 1;
  taken.set(id, copies);

  return {
    id: copies > 1 ? `${id}-${copies}` : id,
    text: words,
    credit: [author, source].filter(Boolean).map(tidy).join(", "),
    // Mark Japanese so browsers and screen readers treat it as Japanese.
    lang: /[\u3040-\u30ff\u4e00-\u9fff]/.test(words) ? "ja" : undefined,
    // Japanese characters are about twice as wide as Latin ones.
    width: words.length + (words.match(/[\u2e80-\uffef]/g)?.length ?? 0),
    rating: Number(rating) || 0, // 0 means not rated yet
    thoughts: tidy(thoughts),
  };
});

// For the rain, which doesn't need browsers to download all the thoughts.
export const drops = quotes.map(({ rating, thoughts, ...drop }) => drop);
