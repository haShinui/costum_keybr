import { test } from "node:test";
import { equal } from "rich-assert";
import { weakLetterWords, weaknessScore } from "./weak.ts";

const weakness = new Map([[0x0069 /* i */, 0.5]]);

test("score", () => {
  equal(weaknessScore("abc", weakness), 0);
  equal(weaknessScore("ii", weakness), 1 / Math.sqrt(2));
});

test("prefer words with weak letters", () => {
  const words = ["dog", "cat", "pin", "sun"];
  let index = 0;
  const generator = () => words[index++ % words.length];
  const weak = weakLetterWords(generator, weakness, 4);
  equal(weak(), "pin");
});
