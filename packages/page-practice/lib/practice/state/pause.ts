import { type IInputEvent } from "@keybr/textinput-events";

/**
 * A gap between two key presses longer than this is treated as a pause.
 */
export const maxGap = 5000;

/**
 * Lets the user pause a lesson and continue later without ruining the stats.
 *
 * The time spent in a pause is cut out of the lesson: the key press which
 * resumes the lesson gets the average time to type of the lesson so far,
 * and all later time stamps are shifted back by the length of the pause.
 */
export class PauseTracker {
  #paused = false;
  #offset = 0;
  #sum = 0;
  #count = 0;

  /** Marks the lesson as paused, e.g. when the window loses focus. */
  pause(): void {
    this.#paused = true;
  }

  reset(): void {
    this.#paused = false;
    this.#offset = 0;
    this.#sum = 0;
    this.#count = 0;
  }

  adjust(event: IInputEvent): IInputEvent {
    let { timeStamp, timeToType } = event;
    if ((this.#paused || timeToType > maxGap) && this.#count > 0) {
      const average = this.#sum / this.#count;
      this.#offset += Math.max(0, timeToType - average);
      timeToType = Math.min(timeToType, average);
    } else if (timeToType > 0 && timeToType <= maxGap) {
      this.#sum += timeToType;
      this.#count += 1;
    }
    this.#paused = false;
    return { ...event, timeStamp: timeStamp - this.#offset, timeToType };
  }
}
