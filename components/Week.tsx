import { lastWeek } from "@/lib/client/store";
import { Star } from "./Icons";

/** The last seven days. A finished day has a star, and a missed one is simply empty. */
export function Week({ days }: { days: string[] }) {
  const week = lastWeek(days);
  return (
    <ol className="week" aria-label={`${week.filter(Boolean).length} of the last 7 days`}>
      {week.map((done, i) => <li key={i} className={done ? "done" : ""}>{done && <Star />}</li>)}
    </ol>
  );
}
