import { Avatar } from "@/components/ui";
import { cx } from "@/lib/cx";
import type { PublicParticipant } from "@gameon/types";

const roomForPortraits = 8;
/** A TV cannot scroll, so a big crowd ends in "+12". */
const maxShown = 20;

/** Large portraits for a small group, compact name tags once there are many people. */
export function PeopleWall({
  people,
  isLit = () => false,
  compact = people.length > roomForPortraits,
}: {
  people: PublicParticipant[];
  isLit?: (id: string) => boolean;
  compact?: boolean;
}) {
  return (
    <ul className="flex flex-wrap justify-center gap-4">
      {people.slice(0, maxShown).map((person) => (
        <li
          key={person.id}
          className={cx(
            "animate-rise rounded-2xl bg-panel text-tv-sm font-semibold ring-1 ring-line transition motion-reduce:animate-none",
            compact
              ? "flex items-center gap-3 p-2 pr-5"
              : "grid w-[clamp(8rem,11vw,14rem)] gap-2 p-3 text-center",
            isLit(person.id) &&
              "shadow-[0_0_40px_rgb(34_211_238/45%)] ring-4 ring-cyan",
          )}
        >
          <Avatar person={person} size={compact ? "sm" : "fill"} />
          <span className="min-w-0 truncate">{person.firstName}</span>
        </li>
      ))}
      {people.length > maxShown && (
        <li className="self-center rounded-2xl bg-panel px-5 py-3 text-tv-sm font-semibold text-muted tabular-nums">
          +{people.length - maxShown}
        </li>
      )}
    </ul>
  );
}
