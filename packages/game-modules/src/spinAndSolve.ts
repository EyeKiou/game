import type { SampleItem } from "./content";

/** A wrong letter costs this long, so guessing at random is slower than thinking. */
export const WRONG_LETTER_WAIT_MS = 5000;
export const LETTER_POINTS = 10;
export const PHRASE_POINTS = 100;

const isLetter = (char: string) => /\p{L}/u.test(char);
/** One capital without accents, so Ά and Α count as the same letter. */
export const letterOf = (value: string) =>
  [...value.trim().normalize("NFD").replace(/\p{M}/gu, "")][0]?.toLocaleUpperCase() ?? "";

const phrases = (item: SampleItem) => (item.word ? [item.word.en, item.word.el] : []);
/** Spaces, digits and punctuation are never hidden: players only have letters. */
const shown = (char: string, letters: string[]) =>
  !isLetter(char) || letters.includes(letterOf(char));

export const maskPhrase = (phrase: string, letters: string[]) =>
  [...phrase.normalize("NFC")].map((c) => (c === " " ? " " : shown(c, letters) ? c : "_")).join(" ");
/** Finishing the phrase in either language is enough. */
export const isComplete = (item: SampleItem, letters: string[]) =>
  phrases(item).some((phrase) => [...phrase.normalize("NFC")].every((c) => shown(c, letters)));
export const isHit = (item: SampleItem, letter: string) =>
  phrases(item).some((phrase) => [...phrase.normalize("NFC")].some((c) => isLetter(c) && letterOf(c) === letter));

/** Why a letter does not count, or nothing when it does. */
export function letterRefusal(value: string, tried: string[], waitUntil: number, now: number) {
  const letter = letterOf(value);
  if (!letter || !isLetter(letter)) return "Send one letter";
  if (tried.includes(letter)) return "That letter has already been tried";
  if (now < waitUntil) return "Wait a moment after a wrong letter";
  return undefined;
}

export function letterPoints(item: SampleItem, tried: string[], value: string) {
  const letter = letterOf(value);
  if (tried.includes(letter) || !isHit(item, letter)) return 0;
  return isComplete(item, [...tried, letter]) ? PHRASE_POINTS : LETTER_POINTS;
}
