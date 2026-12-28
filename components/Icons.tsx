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
export const Question = () => <Icon strokeWidth={2.4}><path d="M4 4.500h16v11.500h-8.500L7.500 20v-4H4z" /><path d="M9.800 8.600a2.300 2.300 0 1 1 3.300 2.100c-.7.4-1.100.7-1.100 1.400M12 13.800v.1" /></Icon>;
export const ReadAloud = () => <Icon><circle cx="7.500" cy="6.500" r="3" /><path d="M2.500 20v-3a5 5 0 0 1 10 0v3zM14.500 8.500a3 3 0 0 1 0 4M17 6a6.500 6.500 0 0 1 0 9M19.700 3.800a10 10 0 0 1 0 13.400" /></Icon>;
export const Share = () => <Icon><circle cx="6" cy="12" r="2.800" /><circle cx="17.500" cy="5.500" r="2.800" /><circle cx="17.500" cy="18.500" r="2.800" /><path d="M8.500 10.700l6.500-3.800M8.500 13.300l6.500 3.800" /></Icon>;
export const Gallery = () => <Icon><rect x="3" y="4.500" width="18" height="15" rx="2" /><circle cx="8.500" cy="9.500" r="1.600" /><path d="M3.500 17l5-4.500 3.500 3 4-4.500 5 5" /></Icon>;
export const Slow = () => <Icon><path d="M4 15a6.500 6.500 0 0 1 13 0zM17 15c0-3 1-5 2.700-5S22 13.500 19.500 15zM6.500 15v3M14 15v3M8.500 9.500l2 5.500M12.700 9.500l-2 5.500" /></Icon>;
export const Check = () => <Icon strokeWidth={2.800}><path d="M5 12.500l4.500 4.500L19 7.500" /></Icon>;
