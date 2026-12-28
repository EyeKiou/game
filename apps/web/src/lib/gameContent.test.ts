import { describe, expect, it } from "vitest";
import {
  addOption,
  blankItem,
  cleanItem,
  type ContentItem,
  correctIndex,
  markCorrect,
  move,
  problemsWith,
  removeOption,
  setOption,
  setOptionImage,
} from "./gameContent";

const quiz = (): ContentItem => ({
  prompt: { en: "Largest ocean?", el: "Μεγαλύτερος ωκεανός;" },
  options: { en: ["Atlantic", "Pacific"], el: ["Ατλαντικός", "Ειρηνικός"] },
  answer: { en: "Pacific", el: "Ειρηνικός" },
});

describe("choices", () => {
  it("keeps the answer on the same option when its text is edited", () => {
    const item = setOption(quiz(), 1, "en", "Pacific Ocean");
    expect(item.answer).toEqual({ en: "Pacific Ocean", el: "Ειρηνικός" });
    expect(correctIndex(item)).toBe(1);
  });

  it("leaves the answer alone when another option is edited", () => {
    expect(setOption(quiz(), 0, "en", "Indian").answer?.en).toBe("Pacific");
  });

  it("clears the answer when the correct option is removed", () => {
    const item = removeOption(addOption(quiz()), 1);
    expect(item.options?.en).toEqual(["Atlantic", ""]);
    expect(correctIndex(item)).toBe(-1);
  });

  it("never drops below two options", () => {
    expect(removeOption(quiz(), 0).options?.en).toHaveLength(2);
  });

  it("pads pictures to the number of options", () => {
    expect(setOptionImage(quiz(), 1, "🌏").optionImages).toEqual(["", "🌏"]);
  });

  it("marks an option correct in both languages", () => {
    expect(markCorrect(quiz(), 0).answer).toEqual({ en: "Atlantic", el: "Ατλαντικός" });
  });
});

describe("problemsWith", () => {
  it("accepts a complete multiple-choice question", () => {
    expect(problemsWith(quiz(), "fastest-finger")).toEqual([]);
  });

  it("flags a blank new question for the game it belongs to", () => {
    const problems = problemsWith(blankItem("fastest-finger"), "fastest-finger");
    expect(problems).toContain("Write the question in English and Greek.");
    expect(problems).toContain("Mark the correct answer.");
  });

  it("flags duplicate answers", () => {
    const item = setOption(quiz(), 0, "en", "pacific");
    expect(problemsWith(item, "fastest-finger")).toContain("Two answers have the same English text.");
  });

  it("asks for a reward on mystery gifts only", () => {
    const item: ContentItem = { prompt: { en: "Pick", el: "Διάλεξε" } };
    expect(problemsWith(item, "mystery-gifts")).toEqual(["Write the prize in English and Greek."]);
    expect(problemsWith(item, "find-it-first")).toEqual([]);
  });
});

describe("cleanItem", () => {
  it("drops empty optional parts", () => {
    const item = cleanItem({
      ...quiz(),
      category: { en: "", el: "" },
      image: "  ",
      optionImages: ["", " "],
    });
    expect(item).toEqual(quiz());
  });

  it("keeps pictures when at least one is set", () => {
    expect(cleanItem({ ...quiz(), optionImages: [" 🌊", ""] }).optionImages).toEqual(["🌊", ""]);
  });
});

it("moves an item and ignores moves past either end", () => {
  expect(move([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
  expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
});
