import { type CodePoint } from "@keybr/unicode";
import { type WordGenerator } from "./words.ts";

/**
 * Prefers words which contain many weak letters.
 *
 * Draws a few candidate words from the given generator and returns the one
 * with the highest weakness score. The score of a word is the sum of the
 * weakness of its letters, divided by the square root of the word length,
 * so that long words are not preferred just for being long.
 *
 * @param generator The source of candidate words.
 * @param weakness How weak each letter is, zero for strong letters.
 * @param candidates How many candidate words to draw for each word.
 */
export function weakLetterWords(
  generator: WordGenerator,
  weakness: ReadonlyMap<CodePoint, number>,
  candidates = 4,
): WordGenerator {
  if (weakness.size === 0 || candidates <= 1) {
    return generator;
  }
  return () => {
    let best: string | null = null;
    let bestScore = -1;
    for (let i = 0; i < candidates; i++) {
      const word = generator();
      if (!word) {
        break;
      }
      const score = weaknessScore(word, weakness);
      if (score > bestScore) {
        best = word;
        bestScore = score;
      }
    }
    return best;
  };
}

export function weaknessScore(
  word: string,
  weakness: ReadonlyMap<CodePoint, number>,
): number {
  let sum = 0;
  let length = 0;
  for (const char of word.toLowerCase()) {
    sum += weakness.get(char.codePointAt(0)!) ?? 0;
    length += 1;
  }
  return length > 0 ? sum / Math.sqrt(length) : 0;
}
