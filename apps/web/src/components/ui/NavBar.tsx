import type { LucideIcon } from "lucide-react";
import { cx } from "@/lib/cx";

/** Bottom navigation, within thumb reach. */
export function NavBar({
  label,
  links,
}: {
  label: string;
  links: Array<{
    href: string;
    label: string;
    Icon: LucideIcon;
    current: boolean;
  }>;
}) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line/70 bg-navy/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <ul className="mx-auto flex max-w-lg gap-1 px-2">
        {links.map(({ href, label, Icon, current }) => (
          <li key={href} className="flex-1">
            <a
              href={href}
              aria-current={current ? "page" : undefined}
              className={cx(
                "group grid min-h-16 place-content-center justify-items-center gap-1 text-xs font-semibold transition",
                current ? "text-white" : "text-muted hover:text-white",
              )}
            >
              <span
                className={cx(
                  "grid h-8 w-14 place-items-center rounded-full transition",
                  current ? "bg-brand/25 text-brand-soft" : "group-hover:bg-white/5",
                )}
              >
                <Icon size={20} aria-hidden />
              </span>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
