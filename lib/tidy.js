// Texts in the editor are typed with a plain ', so print the proper ’ instead.
// What gets pasted from elsewhere can also bring invisible characters along.
export const tidy = (text) =>
  (text ?? "")
    .replace(/[\u200b\u2060\ufeff]/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/'/g, "’")
    .trim();
