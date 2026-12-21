import { SOCKET } from "@/lib/api";
import { cx } from "@/lib/cx";

export type Person = { photoUrl?: string; avatar: string; firstName: string };

const sizes = {
  sm: "size-11 rounded-xl text-2xl",
  md: "size-16 rounded-xl text-4xl",
  hero: "size-[26vh] rounded-[2rem] text-[15vh] leading-none",
  fill: "aspect-square w-full rounded-xl text-6xl",
};

export function Avatar({
  person,
  size = "sm",
}: {
  person: Person;
  size?: keyof typeof sizes;
}) {
  const className = cx(
    "grid shrink-0 place-items-center bg-raised object-cover",
    sizes[size],
  );
  return person.photoUrl ? (
    <img className={className} src={`${SOCKET}${person.photoUrl}`} alt="" />
  ) : (
    <span className={className} aria-hidden>
      {person.avatar}
    </span>
  );
}
