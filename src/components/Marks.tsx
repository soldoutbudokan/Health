/** The glyphs the calendars and folds share, drawn so every phone shows the same shape. */

export function Star({ size = 12, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M10 1.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L10 14.9l-5.4 3 1.1-6.1L1.2 7.6l6.1-.8z"
      />
    </svg>
  );
}

export function Check({ size = 12, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className={className} aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.5 10.8l4.2 4.3 8.8-10"
      />
    </svg>
  );
}

export function Caret({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className={className} aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 3.5l7 6.5-7 6.5"
      />
    </svg>
  );
}

export function Cross({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className={className} aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 4l12 12M16 4L4 16"
      />
    </svg>
  );
}

export function Swap({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className={className} aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2 7h15l-4-4M18 13H3l4 4"
      />
    </svg>
  );
}
