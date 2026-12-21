import { TriangleAlert } from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Button } from "./Button";
import { Input } from "./Field";

type Ask = {
  title: string;
  body?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red button and warning icon, for actions that remove or stop something. */
  danger?: boolean;
};
type AskText = Omit<Ask, "danger"> & {
  label: string;
  initial?: string;
  maxLength?: number;
};
type Open = (Ask & Partial<AskText>) & {
  text: boolean;
  resolve: (value: string | null) => void;
};

/**
 * In-app replacements for window.confirm and window.prompt. Render `{dialog}` once, then
 * `if (await confirm({...}))` or `const name = await prompt({...})` (null when cancelled).
 */
export function useConfirm() {
  const [open, setOpen] = useState<Open | null>(null);
  const confirm = useCallback(
    (ask: Ask) =>
      new Promise<boolean>((resolve) =>
        setOpen({ ...ask, text: false, resolve: (v) => resolve(v !== null) }),
      ),
    [],
  );
  const prompt = useCallback(
    (ask: AskText) =>
      new Promise<string | null>((resolve) =>
        setOpen({ ...ask, text: true, resolve }),
      ),
    [],
  );
  const close = (value: string | null) => {
    open?.resolve(value);
    setOpen(null);
  };
  const dialog = open ? <Dialog {...open} onClose={close} /> : null;
  return { confirm, prompt, dialog };
}

function Dialog({
  title,
  body,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger,
  text,
  label,
  initial = "",
  maxLength,
  onClose,
}: Omit<Open, "resolve"> & { onClose: (value: string | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [value, setValue] = useState(initial);
  // showModal gives focus trapping, Escape to cancel and the top layer for free.
  useEffect(() => ref.current?.showModal(), []);
  const clean = value.trim();
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text) onClose("");
    else if (clean) onClose(clean);
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose(null);
      }}
      onClick={(e) => e.target === ref.current && onClose(null)}
      className="m-auto w-[calc(100%-2rem)] max-w-md animate-pop rounded-3xl motion-reduce:animate-none bg-panel p-0 text-white shadow-2xl ring-1 ring-line backdrop:bg-canvas/70 backdrop:backdrop-blur-sm"
    >
      <form className="grid gap-5 p-6 sm:p-7" onSubmit={submit}>
        <div className="flex items-start gap-4">
          {danger && (
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-danger/15 text-danger">
              <TriangleAlert size={24} aria-hidden />
            </span>
          )}
          <div className="grid gap-1.5 pt-1">
            <h2 id={titleId} className="font-display text-xl leading-tight">
              {title}
            </h2>
            {body && <p className="text-muted">{body}</p>}
          </div>
        </div>
        {text && (
          <Input
            aria-label={label}
            name="answer"
            autoComplete="off"
            value={value}
            maxLength={maxLength}
            onChange={(e) => setValue(e.target.value)}
            onFocus={(e) => e.target.select()}
            autoFocus
            className="min-h-14 text-lg"
          />
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {/* For a yes/no question, Cancel takes focus so Enter never confirms by accident. */}
          <Button onClick={() => onClose(null)} autoFocus={!text}>
            {cancelLabel}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={text && !clean}
            className={danger ? "bg-danger text-canvas" : undefined}
          >
            {confirmLabel}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
