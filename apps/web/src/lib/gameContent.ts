/**
 * Question content as the API stores it per room (GET/POST /games/:code/content).
 * Mirrors SampleItem in packages/game-modules; every field is optional except the prompt.
 */
export interface Bilingual {
  en: string;
  el: string;
}
export interface ContentItem {
  category?: Bilingual;
  prompt: Bilingual;
  options?: { en: string[]; el: string[] };
  /** One picture per option, same order: an emoji or a photo URL. */
  optionImages?: string[];
  answer?: Bilingual;
  image?: string;
  hint?: Bilingual;
  taboo?: { en: string[]; el: string[] };
  word?: Bilingual;
  value?: number;
  reward?: Bilingual;
  /** Mystery Gifts: whoever opens this picks another box. */
  again?: boolean;
}

export type FieldKey =
  | "image"
  | "hint"
  | "choices"
  | "answer"
  | "word"
  | "taboo"
  | "value"
  | "reward"
  | "again";

export interface GameFields {
  /** Fields shown under the category and question, in this order. */
  fields: FieldKey[];
  /** Labels that read better than the generic ones for this game. */
  labels?: Partial<Record<FieldKey | "prompt", string>>;
}

const choiceGame: GameFields = {
  fields: ["image", "choices"],
};

/** Which parts of a question each game actually reads. */
const gameFields: Record<string, GameFields> = {
  "fastest-finger": choiceGame,
  "comeback-challenge": choiceGame,
  "grand-final": { ...choiceGame, labels: { prompt: "Question" } },
  "who-is-it": {
    fields: ["image", "hint", "choices"],
    labels: { image: "Clue picture" },
  },
  "picture-duel": {
    fields: ["image", "answer"],
    labels: { prompt: "Instruction", image: "Picture to name" },
  },
  "spin-and-solve": {
    fields: ["word", "value"],
    labels: { prompt: "Instruction", word: "Hidden phrase", value: "Points" },
  },
  "describe-the-word": {
    fields: ["word", "taboo"],
    labels: { prompt: "Instruction", word: "Secret word" },
  },
  "find-it-first": { fields: [], labels: { prompt: "Challenge" } },
  "cup-tower": {
    fields: ["value"],
    labels: { prompt: "Challenge", value: "Target (cups)" },
  },
  "balloon-burst": { fields: ["hint"], labels: { prompt: "Challenge" } },
  "balloon-battle": { fields: ["hint"], labels: { prompt: "Challenge" } },
  "cup-balance-battle": { fields: [], labels: { prompt: "Instruction" } },
  "toilet-paper-race": { fields: ["hint"], labels: { prompt: "Challenge" } },
  "plate-wind": { fields: ["hint"], labels: { prompt: "Challenge" } },
  "waist-pendulum": { fields: ["hint"], labels: { prompt: "Challenge" } },
  "shake-the-box": { fields: ["hint"], labels: { prompt: "Challenge" } },
  "candy-cane-fishing": { fields: ["hint"], labels: { prompt: "Challenge" } },
  "elephant-bowling": { fields: ["hint"], labels: { prompt: "Challenge" } },
  "bottle-flip": { fields: ["hint"], labels: { prompt: "Challenge" } },
  "ping-pong-football": { fields: ["hint"], labels: { prompt: "Challenge" } },
  "mystery-gifts": {
    fields: ["reward", "value", "again"],
    labels: {
      prompt: "Instruction",
      reward: "Prize in the box",
      value: "Points added automatically",
    },
  },
};

const fallback: GameFields = { fields: ["image", "hint", "choices", "answer"] };

export function fieldsFor(gameId: string): GameFields {
  return gameFields[gameId] ?? fallback;
}

export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;
export const MAX_ITEMS = 100;

const empty = (): Bilingual => ({ en: "", el: "" });

/** A new question with the fields this game needs already in place. */
export function blankItem(gameId: string): ContentItem {
  const { fields } = fieldsFor(gameId);
  const item: ContentItem = { category: empty(), prompt: empty() };
  if (fields.includes("choices")) {
    item.options = { en: ["", "", "", ""], el: ["", "", "", ""] };
    item.optionImages = ["", "", "", ""];
  }
  if (fields.includes("answer") && !fields.includes("choices"))
    item.answer = empty();
  if (fields.includes("word")) item.word = empty();
  if (fields.includes("reward")) item.reward = empty();
  return item;
}

/** Index of the option marked correct, or -1. */
export function correctIndex(item: ContentItem): number {
  if (!item.options || !item.answer?.en) return -1;
  return item.options.en.indexOf(item.answer.en);
}

export function setOption(
  item: ContentItem,
  index: number,
  lang: keyof Bilingual,
  text: string,
): ContentItem {
  const options = item.options ?? { en: [], el: [] };
  const wasCorrect = correctIndex(item) === index;
  const next = {
    ...options,
    [lang]: options[lang].map((o, i) => (i === index ? text : o)),
  };
  return {
    ...item,
    options: next,
    // The answer is stored as text, so it follows the option it was pointing at.
    answer: wasCorrect
      ? { en: next.en[index] ?? "", el: next.el[index] ?? "" }
      : item.answer,
  };
}

export function setOptionImage(
  item: ContentItem,
  index: number,
  image: string,
): ContentItem {
  const count = item.options?.en.length ?? 0;
  const images = Array.from(
    { length: count },
    (_, i) => item.optionImages?.[i] ?? "",
  );
  images[index] = image;
  return { ...item, optionImages: images };
}

export function markCorrect(item: ContentItem, index: number): ContentItem {
  if (!item.options) return item;
  return {
    ...item,
    answer: {
      en: item.options.en[index] ?? "",
      el: item.options.el[index] ?? "",
    },
  };
}

export function addOption(item: ContentItem): ContentItem {
  const options = item.options ?? { en: [], el: [] };
  if (options.en.length >= MAX_OPTIONS) return item;
  const count = options.en.length;
  return {
    ...item,
    options: { en: [...options.en, ""], el: [...options.el, ""] },
    optionImages: [
      ...Array.from({ length: count }, (_, i) => item.optionImages?.[i] ?? ""),
      "",
    ],
  };
}

export function removeOption(item: ContentItem, index: number): ContentItem {
  if (!item.options || item.options.en.length <= MIN_OPTIONS) return item;
  const drop = <T>(list: T[] | undefined) =>
    list?.filter((_, i) => i !== index);
  const wasCorrect = correctIndex(item) === index;
  return {
    ...item,
    options: { en: drop(item.options.en)!, el: drop(item.options.el)! },
    optionImages: drop(item.optionImages),
    answer: wasCorrect ? undefined : item.answer,
  };
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return list;
  next.splice(to, 0, moved);
  return next;
}

const filled = (b?: Bilingual) => !!b?.en.trim() && !!b?.el.trim();

/** Problems with one question, in plain words. Empty when it can be saved. */
export function problemsWith(item: ContentItem, gameId: string): string[] {
  const { fields } = fieldsFor(gameId);
  const problems: string[] = [];
  if (!filled(item.prompt))
    problems.push("Write the question in English and Greek.");
  else if (item.prompt.en.length > 500 || item.prompt.el.length > 500)
    problems.push("Keep the question under 500 characters.");
  if (fields.includes("choices")) {
    const options = item.options;
    if (!options || options.en.length < MIN_OPTIONS)
      problems.push(`Add at least ${MIN_OPTIONS} answers.`);
    else {
      if (options.en.some((o, i) => !o.trim() || !options.el[i]?.trim()))
        problems.push("Fill in every answer in English and Greek.");
      if (
        new Set(options.en.map((o) => o.trim().toLowerCase())).size !==
        options.en.length
      )
        problems.push("Two answers have the same English text.");
      if (correctIndex(item) < 0) problems.push("Mark the correct answer.");
    }
  }
  if (
    fields.includes("answer") &&
    !fields.includes("choices") &&
    !filled(item.answer)
  )
    problems.push("Write the answer in English and Greek.");
  if (fields.includes("word") && !filled(item.word))
    problems.push("Write the word in English and Greek.");
  if (fields.includes("reward") && !filled(item.reward))
    problems.push("Write the prize in English and Greek.");
  return problems;
}

/** Drops empty optional parts so the saved content stays as tidy as the samples. */
export function cleanItem(item: ContentItem): ContentItem {
  const next: ContentItem = { ...item };
  const blank = (b?: Bilingual) => !b || (!b.en.trim() && !b.el.trim());
  if (blank(next.category)) delete next.category;
  if (blank(next.hint)) delete next.hint;
  if (blank(next.reward)) delete next.reward;
  if (!next.again) delete next.again;
  if (blank(next.word)) delete next.word;
  if (!next.options && blank(next.answer)) delete next.answer;
  if (!next.image?.trim()) delete next.image;
  else next.image = next.image.trim();
  if (next.optionImages) {
    const images = next.optionImages.map((i) => i.trim());
    if (images.some(Boolean)) next.optionImages = images;
    else delete next.optionImages;
  }
  if (next.taboo && !next.taboo.en.length && !next.taboo.el.length)
    delete next.taboo;
  if (next.value === undefined || Number.isNaN(next.value)) delete next.value;
  return next;
}

/** "a, b , c" to ["a", "b", "c"]. */
export function splitList(text: string): string[] {
  return text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
