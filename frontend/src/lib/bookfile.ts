import type { Book } from "./types";

const bare = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
/**
 * Which books a downloaded PDF can be. The Sindh board names the file after the book, but the English, Sindhi and Urdu copies of one book
 * often share a name, so there can be several. Browsers add "(1)" or "-1" when a file with that name is there already.
 */
export function booksOfFile(name: string, books: Book[]): Book[] {
  const whole = name.replace(/\.pdf$/i, ""), fits = (s: string) => books.filter(b => b.file && bare(b.file) === bare(s)), first = fits(whole);
  return first.length ? first : fits(whole.replace(/\s*\(\d{1,2}\)$|[-_ ]\d{1,2}$/, ""));
}
