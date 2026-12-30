import { cx } from "@/lib/cx";

const bar = "animate-pulse rounded-2xl bg-raised motion-reduce:animate-none";

/** Stands in for a question for the moment its picture needs to load. */
export function QuestionLoading({ size }: { size: "phone" | "tv" }) {
  const tv = size === "tv";
  return (
    <div
      role="status"
      className={cx(
        "grid",
        tv ? "my-auto grid-cols-[auto_1fr] items-center gap-[3vw]" : "gap-4",
      )}
    >
      <span className="sr-only">Loading question · Φόρτωση ερώτησης</span>
      <div className={cx(bar, tv ? "h-[50vh] w-[25vw]" : "h-64")} />
      <div className={cx(bar, tv ? "h-[30vh]" : "h-40")} />
    </div>
  );
}
