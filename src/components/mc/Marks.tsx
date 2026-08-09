/* العلامات — كلها currentColor، بلا لون تمييز.
   شعار الشيفرون لا ينقلب في RTL: هو علامة تجارية لا حرف. */

export function ChevronMark({ size = 30 }: { size?: number }) {
  return (
    <svg
      className="brand__mark"
      viewBox="0 0 32 26"
      width={size}
      height={Math.round((size * 26) / 32)}
      aria-hidden="true"
    >
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4,7 L11,13 L4,19" strokeWidth="3.4" opacity=".42" />
        <path d="M11,5 L19,13 L11,21" strokeWidth="4.2" opacity=".7" />
        <path d="M18,3 L27,13 L18,23" strokeWidth="5" />
      </g>
    </svg>
  );
}

export function Chevron({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 5 L16 12 L9 19" />
    </svg>
  );
}

export function CloseMark({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M5 5 L19 19 M19 5 L5 19" />
    </svg>
  );
}

export function CheckMark({ size = 15 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 13 L10 18 L19 6" />
    </svg>
  );
}

export function ArrowMark({ size = 16, dir = "down" }: { size?: number; dir?: "up" | "down" }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={dir === "down" ? "M6 9 L12 15 L18 9" : "M6 15 L12 9 L18 15"} />
    </svg>
  );
}

export function ChatMark({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-8 8H4l2.2-2.9A8 8 0 1 1 21 12Z" />
    </svg>
  );
}

export function WhatsAppMark({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12a8 8 0 0 1-11.9 7L4 20l1.1-4A8 8 0 1 1 20 12Z" />
      <path d="M9.2 9.4c0 3 2.4 5.4 5.4 5.4l.8-1.3-1.7-.9-.8.8a4.4 4.4 0 0 1-2-2l.8-.8-.9-1.7Z" />
    </svg>
  );
}
