import { useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import {
  isSlideCompletionKey,
  shouldCompleteSlide,
} from "./slide-to-save-model";

interface SlideToSaveProps {
  value: number;
  onValueChange: (value: number) => void;
  onComplete: () => boolean | void | Promise<boolean | void>;
  disabled?: boolean;
  label?: string;
  completionAnnouncement?: string;
  ariaLabel?: string;
  inputId?: string;
}

export const SlideToSave = ({
  value,
  onValueChange,
  onComplete,
  disabled = false,
  label = "Slide to save",
  completionAnnouncement = "Entry recorded",
  ariaLabel = "Slide to save transaction",
  inputId = "record-range",
}: SlideToSaveProps) => {
  const [announcement, setAnnouncement] = useState("");
  const busyRef = useRef(false);

  const complete = async () => {
    if (disabled || busyRef.current) return;
    busyRef.current = true;
    try {
      onValueChange(0);
      const result = await onComplete();
      if (result !== false) {
        setAnnouncement(completionAnnouncement);
      }
    } finally {
      busyRef.current = false;
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.currentTarget.value);
    if (shouldCompleteSlide(next)) {
      void complete();
      return;
    }
    onValueChange(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isSlideCompletionKey(event.key)) return;
    event.preventDefault();
    void complete();
  };

  const handlePointerUp = () => {
    if (value > 0 && !shouldCompleteSlide(value)) {
      onValueChange(0);
    }
  };

  return (
    <>
      <label className="it-slide" htmlFor={inputId}>
        <span className="it-slide__label">{label}</span>
        <input
          className="it-slide__input"
          id={inputId}
          type="range"
          min="0"
          max="100"
          step="1"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onPointerUp={handlePointerUp}
          aria-label={ariaLabel}
          disabled={disabled}
        />
      </label>
      <span className="it-visually-hidden" role="status" aria-live="polite">
        {announcement}
      </span>
    </>
  );
};
