/** Drawn "opens elsewhere" mark for external links; decorative, so hidden from assistive tech. */
export function ExternalArrow() {
  return (
    <svg className="external-arrow" aria-hidden="true" focusable="false" viewBox="0 0 12 12" width="10" height="10">
      <path d="M3 9 9 3M4.5 3H9v4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}
