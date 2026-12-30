const SPELLED = { ł: "l", đ: "d", ø: "o", ß: "ss", æ: "ae", œ: "oe", þ: "th", ð: "d", ı: "i" };

// "Not all those who wander are lost" -> "not-all-those-who-wander-are". Only
// plain letters, because others turn into %C5%82 as soon as someone copies a link.
export function slug(text) {
  const plain = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/[łđøßæœþðı]/g, (letter) => SPELLED[letter]);
  return (plain.match(/[a-z0-9]+/g) ?? ["untitled"]).slice(0, 6).join("-");
}

// Two that start alike must not end up on the same page.
export function withIds(list, textOf) {
  const taken = new Map();
  return list.map((entry) => {
    const id = slug(textOf(entry));
    const copies = (taken.get(id) ?? 0) + 1;
    taken.set(id, copies);
    return { id: copies > 1 ? `${id}-${copies}` : id, ...entry };
  });
}
