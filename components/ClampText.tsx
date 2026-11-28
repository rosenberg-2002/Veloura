"use client";

import { useState } from "react";

type ClampTextProps = {
  text: string;
  className?: string;
  labels: { more: string; less: string };
};

/** Long prose folds to four lines on phones (CSS decides when); the toggle only renders for long text. */
export function ClampText({ text, className = "", labels }: ClampTextProps) {
  const [open, setOpen] = useState(false);
  const long = text.length > 220;
  return (
    <div className={`clamp ${className}`} data-open={open || !long}>
      <p>{text}</p>
      {long && (
        <button className="clamp-toggle" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? labels.less : labels.more}
        </button>
      )}
    </div>
  );
}
