import { type WordList } from "@keybr/content";
import { type Keyboard } from "@keybr/keyboard";
import { Filter, Letter, type PhoneticModel } from "@keybr/phonetic-model";
import { type RNGStream } from "@keybr/rand";
import { type KeyStatsMap } from "@keybr/result";
import { type Settings } from "@keybr/settings";
import { Dictionary, filterWordList } from "./dictionary.ts";
import { LessonKey, LessonKeys } from "./key.ts";
import { Lesson } from "./lesson.ts";
import { lessonProps, UnlockGoal } from "./settings.ts";
import { Target } from "./target.ts";
import { generateFragment } from "./text/fragment.ts";
import { weakLetterWords } from "./text/weak.ts";
import {
  mangledWords,
  phoneticWords,
  randomWords,
  uniqueWords,
} from "./text/words.ts";

export class GuidedLesson extends Lesson {
  readonly dictionary: Dictionary;

  constructor(
    settings: Settings,
    keyboard: Keyboard,
    model: PhoneticModel,
    wordList: WordList,
  ) {
    super(settings, keyboard, model);
    this.dictionary = new Dictionary(
      filterWordList(wordList, this.codePoints).filter(
        (word) => word.length > 2,
      ),
    );
  }

  override get letters() {
    return this.model.letters;
  }

  override update(keyStatsMap: KeyStatsMap) {
    const alphabetSize = this.settings.get(lessonProps.guided.alphabetSize);
    const recoverKeys = this.settings.get(lessonProps.guided.recoverKeys);
    const unlockGoal = this.settings.get(lessonProps.guided.unlockGoal);

    const letters = this.#getLetters();

    const minSize = 6;
    const maxSize =
      minSize + Math.round((letters.length - minSize) * alphabetSize);

    const target = new Target(this.settings);

    const lessonKeys = new LessonKeys(
      letters.map((letter) => LessonKey.from(keyStatsMap.get(letter), target)),
    );

    // The unlock goal decides when a new key is unlocked:
    // the target accuracy, the target speed, or both of them.
    // A value greater than or equal to one means the goal is met.
    const accuracyOf = (key: LessonKey): number => {
      return recoverKeys
        ? (key.accuracyConfidence ?? 0)
        : (key.bestAccuracyConfidence ?? 0);
    };
    const speedOf = (key: LessonKey): number => {
      return recoverKeys ? (key.confidence ?? 0) : (key.bestConfidence ?? 0);
    };
    const primaryOf = (key: LessonKey): number => {
      switch (unlockGoal) {
        case UnlockGoal.Speed:
          return speedOf(key);
        case UnlockGoal.Both:
          return Math.min(accuracyOf(key), speedOf(key));
        default:
          return accuracyOf(key);
      }
    };
    const bestPrimaryOf = (key: LessonKey): number => {
      const bestAccuracy = key.bestAccuracyConfidence ?? 0;
      const bestSpeed = key.bestConfidence ?? 0;
      switch (unlockGoal) {
        case UnlockGoal.Speed:
          return bestSpeed;
        case UnlockGoal.Both:
          return Math.min(bestAccuracy, bestSpeed);
        default:
          return bestAccuracy;
      }
    };

    for (const lessonKey of lessonKeys) {
      const includedKeys = lessonKeys.findIncludedKeys();

      if (includedKeys.length < minSize) {
        // Meet the minimal required alphabet size.
        lessonKeys.include(lessonKey.letter);
        continue;
      }

      if (includedKeys.length < maxSize) {
        // Meet the maximal required alphabet size.
        lessonKeys.force(lessonKey.letter);
        continue;
      }

      if (bestPrimaryOf(lessonKey) >= 1) {
        // Must include all confident keys.
        lessonKeys.include(lessonKey.letter);
        continue;
      }

      if (includedKeys.every((key) => primaryOf(key) >= 1)) {
        // Include a new key only when all the previous keys
        // meet the unlock goal.
        lessonKeys.include(lessonKey.letter);
        continue;
      }
    }

    // Find the weakest of all included keys and focus on it.
    // First focus on the keys which do not meet the primary goal.
    let weakestKeys = lessonKeys
      .findIncludedKeys()
      .filter((key) => primaryOf(key) < 1)
      .sort((a, b) => primaryOf(a) - primaryOf(b));
    if (weakestKeys.length === 0 && unlockGoal !== UnlockGoal.Speed) {
      // All keys passed the unlock goal at some point, but some of them
      // may be inaccurate now. Practice the least accurate one.
      weakestKeys = lessonKeys
        .findIncludedKeys()
        .filter((key) => (key.accuracyConfidence ?? 1) < 1)
        .sort(
          (a, b) => (a.accuracyConfidence ?? 1) - (b.accuracyConfidence ?? 1),
        );
    }
    if (weakestKeys.length === 0 && unlockGoal === UnlockGoal.Accuracy) {
      // All keys are accurate enough, now work on the secondary goal, speed.
      weakestKeys = lessonKeys
        .findIncludedKeys()
        .filter((key) => speedOf(key) < 1)
        .sort((a, b) => speedOf(a) - speedOf(b));
    }
    if (weakestKeys.length > 0) {
      lessonKeys.focus(weakestKeys[0].letter);
    }

    return lessonKeys;
  }

  override generate(lessonKeys: LessonKeys, rng: RNGStream) {
    const filter = new Filter(
      lessonKeys.findIncludedKeys(),
      lessonKeys.findFocusedKey(),
    );
    const wordGenerator = weakLetterWords(
      this.#makeWordGenerator(filter, rng),
      this.#letterWeakness(lessonKeys),
    );
    const words = mangledWords(
      uniqueWords(wordGenerator),
      this.model.language,
      Letter.restrict(Letter.punctuators, this.codePoints),
      {
        withCapitals: this.settings.get(lessonProps.capitals),
        withPunctuators: this.settings.get(lessonProps.punctuators),
      },
      rng,
    );
    return generateFragment(this.settings, words, {
      repeatWords: this.settings.get(lessonProps.repeatWords),
    });
  }

  /**
   * In the accuracy modes returns how inaccurate each included letter is,
   * so that lessons use more words with the least accurate letters.
   */
  #letterWeakness(lessonKeys: LessonKeys): Map<number, number> {
    const weakness = new Map<number, number>();
    if (this.settings.get(lessonProps.guided.unlockGoal) === UnlockGoal.Speed) {
      return weakness;
    }
    const keys = lessonKeys.findIncludedKeys();
    const values = keys.map((key) => {
      const confidence = key.accuracyConfidence ?? key.bestAccuracyConfidence;
      // Letters without enough data yet count as somewhat weak.
      return confidence == null ? 0.1 : Math.max(0, 1 - confidence);
    });
    // Only the difference between letters matters. If all letters are
    // equally weak, do not prefer any words.
    const min = Math.min(...values);
    keys.forEach((key, index) => {
      const value = values[index] - min;
      if (value > 0) {
        weakness.set(key.letter.codePoint, value);
      }
    });
    return weakness;
  }

  #getLetters() {
    const { letters } = this.model;
    const { codePoints } = this;
    if (this.settings.get(lessonProps.guided.keyboardOrder)) {
      return Letter.weightedFrequencyOrder(letters, ({ codePoint }) =>
        codePoints.weight(codePoint),
      );
    } else {
      return Letter.frequencyOrder(letters);
    }
  }

  #makeWordGenerator(filter: Filter, rng: RNGStream) {
    const pseudoWords = phoneticWords(this.model, filter, rng);
    if (this.settings.get(lessonProps.guided.naturalWords)) {
      const words = this.dictionary.find(filter).slice(0, 1000);
      while (words.length < 15) {
        const word = pseudoWords();
        if (word != null) {
          words.push(word);
        } else {
          break;
        }
      }
      if (words.length === 0) {
        words.push("?");
      }
      return randomWords(words, rng);
    }
    return pseudoWords;
  }
}
