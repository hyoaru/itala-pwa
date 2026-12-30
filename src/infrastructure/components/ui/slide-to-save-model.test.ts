import { describe, expect, it } from "vitest";
import {
  isSlideCompletionKey,
  shouldCompleteSlide,
  SLIDE_COMPLETE_THRESHOLD,
} from "./slide-to-save-model";

describe("slide to save model", () => {
  it("completes at the end of the track and on keyboard completion keys", () => {
    expect(SLIDE_COMPLETE_THRESHOLD).toBe(92);
    expect(shouldCompleteSlide(0)).toBe(false);
    expect(shouldCompleteSlide(91)).toBe(false);
    expect(shouldCompleteSlide(92)).toBe(true);
    expect(shouldCompleteSlide(100)).toBe(true);

    expect(isSlideCompletionKey("Enter")).toBe(true);
    expect(isSlideCompletionKey(" ")).toBe(true);
    expect(isSlideCompletionKey("Spacebar")).toBe(true);
    expect(isSlideCompletionKey("End")).toBe(true);
    expect(isSlideCompletionKey("ArrowRight")).toBe(false);
    expect(isSlideCompletionKey("Tab")).toBe(false);
  });
});
