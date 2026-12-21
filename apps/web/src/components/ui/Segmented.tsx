import { cx } from "@/lib/cx";
import type { Lang } from "@/lib/i18n";

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-canvas p-1 ring-1 ring-line"
    >
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cx(
            "min-h-10 rounded-lg px-3 text-sm font-semibold transition",
            value === option.value
              ? "bg-brand/20 text-white ring-1 ring-inset ring-brand/50"
              : "text-muted hover:bg-white/5 hover:text-white",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function LanguageSwitch({
  lang,
  onChange,
}: {
  lang: Lang;
  onChange: (lang: Lang) => void;
}) {
  return (
    <Segmented
      label="Language / Γλώσσα"
      value={lang}
      onChange={onChange}
      options={[
        { value: "en", label: "English" },
        { value: "el", label: "Ελληνικά" },
      ]}
    />
  );
}
