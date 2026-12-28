import {
  Anchor,
  Candy,
  Crown,
  CupSoda,
  Gamepad2,
  Gauge,
  Gift,
  Goal,
  Images,
  type LucideIcon,
  Megaphone,
  Milk,
  PackageOpen,
  PersonStanding,
  RotateCcw,
  Scroll,
  Search,
  SpellCheck,
  Swords,
  Target,
  VenetianMask,
  Wind,
  Zap,
} from "lucide-react";
import { cx } from "@/lib/cx";

const tones = {
  yellow: "bg-yellow/15 text-yellow",
  cyan: "bg-cyan/15 text-cyan",
  pink: "bg-pink/15 text-pink",
  green: "bg-success/15 text-success",
  orange: "bg-warning/15 text-warning",
  purple: "bg-brand/25 text-brand-soft",
};

/** Each game keeps the same icon and colour on every screen. */
const looks: Record<string, { Icon: LucideIcon; tone: keyof typeof tones }> = {
  "fastest-finger": { Icon: Zap, tone: "yellow" },
  "picture-duel": { Icon: Images, tone: "cyan" },
  "who-is-it": { Icon: VenetianMask, tone: "pink" },
  "spin-and-solve": { Icon: SpellCheck, tone: "purple" },
  "describe-the-word": { Icon: Megaphone, tone: "orange" },
  "find-it-first": { Icon: Search, tone: "green" },
  "cup-tower": { Icon: CupSoda, tone: "cyan" },
  "balloon-burst": { Icon: Gauge, tone: "pink" },
  "balloon-battle": { Icon: Swords, tone: "orange" },
  "cup-balance-battle": { Icon: PersonStanding, tone: "purple" },
  "toilet-paper-race": { Icon: Scroll, tone: "cyan" },
  "ping-pong-football": { Icon: Goal, tone: "green" },
  "plate-wind": { Icon: Wind, tone: "cyan" },
  "waist-pendulum": { Icon: Anchor, tone: "pink" },
  "shake-the-box": { Icon: PackageOpen, tone: "orange" },
  "candy-cane-fishing": { Icon: Candy, tone: "green" },
  "elephant-bowling": { Icon: Target, tone: "purple" },
  "bottle-flip": { Icon: Milk, tone: "cyan" },
  "comeback-challenge": { Icon: RotateCcw, tone: "green" },
  "mystery-gifts": { Icon: Gift, tone: "pink" },
  "grand-final": { Icon: Crown, tone: "yellow" },
};

const sizes = {
  sm: "size-9 rounded-lg",
  tv: "size-[clamp(3.5rem,5vw,6.5rem)] rounded-2xl",
};

export function GameIcon({
  gameId,
  size = "sm",
}: {
  gameId: string;
  size?: keyof typeof sizes;
}) {
  const { Icon, tone } = looks[gameId] ?? { Icon: Gamepad2, tone: "purple" };
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center",
        sizes[size],
        tones[tone],
      )}
    >
      <Icon className="size-1/2" />
    </span>
  );
}
