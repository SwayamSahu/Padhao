import type { SVGProps } from "react";

const Icon = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p} />
);

export const Camera = () => <Icon><path d="M3 8.5A1.5 1.5 0 0 1 4.5 7H7l1.6-2.4h6.8L17 7h2.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" /><circle cx="12" cy="12.8" r="3.6" /></Icon>;
export const Mic = () => <Icon><rect x="9" y="2.5" width="6" height="11.5" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5" /></Icon>;
export const Stop = () => <Icon fill="currentColor"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" /></Icon>;
export const Speaker = () => <Icon><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /></Icon>;
export const Next = () => <Icon strokeWidth={2.6}><path d="M5 12h14M13 6l6 6-6 6" /></Icon>;
export const Back = () => <Icon strokeWidth={2.4}><path d="M19 12H5M11 6l-6 6 6 6" /></Icon>;
export const Home = () => <Icon><path d="M4 11l8-7 8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5z" /></Icon>;
export const Again = () => <Icon strokeWidth={2.4}><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4.5H9" /></Icon>;
export const Star = ({ on = true }: { on?: boolean }) => <Icon fill={on ? "currentColor" : "none"}><path d="M12 2.8l2.8 5.9 6.4.9-4.7 4.5 1.2 6.4L12 17.4l-5.7 3.1 1.2-6.4L2.800 9.600l6.400-.9z" /></Icon>;
export const Book = () => <Icon><path d="M12 6.500C10 4.800 7 4.300 3 4.500v13.500c4-.2 7 .3 9 2 2-1.700 5-2.200 9-2V4.500c-4-.2-7 .3-9 2zM12 6.500V20" /></Icon>;

/** A small picture per story, so it can be chosen without reading the title. */
export function StoryArt({ id }: { id: string }) {
  if (id === "kite") return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#cfe6fb" />
      <rect x="28" y="52" width="9" height="48" fill="#8a5a34" />
      <circle cx="32" cy="42" r="25" fill="#3f8f55" /><circle cx="16" cy="54" r="13" fill="#3f8f55" />
      <circle cx="22" cy="40" r="4" fill="#f4a62a" /><circle cx="38" cy="55" r="4" fill="#f4a62a" />
      <path d="M62 16l19 21-17 23-19-22z" fill="#d93a3a" /><path d="M62 16l2 44M45 38l36-1" stroke="#fff" strokeWidth="1.6" />
      <path d="M64 60q12 8 4 17t6 17" fill="none" stroke="#d93a3a" strokeWidth="2.400" />
    </svg>
  );
  if (id === "bird") return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#fde3b0" /><circle cx="80" cy="20" r="10" fill="#f4a62a" />
      <path d="M20 68h60q-3 22-30 22T20 68z" fill="#b5613a" /><ellipse cx="50" cy="68" rx="30" ry="6.500" fill="#4aa3df" />
      <ellipse cx="43" cy="45" rx="17" ry="13" fill="#2f6fb5" /><circle cx="58" cy="34" r="9.500" fill="#2f6fb5" />
      <path d="M66 33l12 5-12 3z" fill="#e8842a" /><circle cx="60" cy="32" r="1.800" fill="#fff" />
      <path d="M29 42L12 34l7 16z" fill="#245a94" /><path d="M43 57v7M49 57v7" stroke="#e8842a" strokeWidth="2" />
    </svg>
  );
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#d6efd2" /><rect y="76" width="100" height="24" fill="#7a5233" />
      <ellipse cx="30" cy="58" rx="17" ry="23" fill="#e07b1f" /><ellipse cx="70" cy="58" rx="17" ry="23" fill="#e07b1f" />
      <ellipse cx="50" cy="58" rx="20" ry="25" fill="#f39a35" /><ellipse cx="50" cy="58" rx="8" ry="25" fill="none" stroke="#c96a14" strokeWidth="2" />
      <path d="M50 34q-2-12 7-16" stroke="#3f7d3a" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M55 27q16-12 25 0-13 9-25 0z" fill="#4c9a4a" />
    </svg>
  );
}
