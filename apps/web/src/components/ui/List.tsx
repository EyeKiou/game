import type { ReactNode } from "react";

export function List({ children }: { children: ReactNode }) {
  return <ul className="grid divide-y divide-line/60">{children}</ul>;
}

export function ListRow({
  leading,
  title,
  meta,
  actions,
  children,
}: {
  leading?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="grid gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 basis-24 items-center gap-3">
          {leading}
          <div className="min-w-0">
            <div className="font-semibold wrap-break-word">{title}</div>
            {meta && <div className="text-sm text-muted">{meta}</div>}
          </div>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
      {children}
    </li>
  );
}
