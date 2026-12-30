export const SLIDE_COMPLETE_THRESHOLD = 92;

export const shouldCompleteSlide = (value: number): boolean =>
  value >= SLIDE_COMPLETE_THRESHOLD;

export const isSlideCompletionKey = (key: string): boolean =>
  key === "Enter" || key === " " || key === "Spacebar" || key === "End";
