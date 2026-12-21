import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

/** Tucks rarely used options behind one line. */
export function Disclosure({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <details className="group">
      <summary className="inline-flex min-h-9 list-none items-center gap-1 text-sm font-semibold text-muted hover:text-white [&::-webkit-details-marker]:hidden">
        <ChevronRight
          size={16}
          className="transition group-open:rotate-90"
          aria-hidden
        />
        {label}
      </summary>
      <div className="pt-2">{children}</div>
    </details>
  );
}
