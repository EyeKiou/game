import { Check, ImageIcon, LoaderCircle, Plus, Upload, X } from "lucide-react";
import {
  createContext,
  type DragEvent,
  useContext,
  useId,
  useRef,
  useState,
} from "react";
import {
  OptionLetter,
  OptionPicture,
} from "@/components/games/MultipleChoicePad";
import { Button, Input, Textarea } from "@/components/ui";
import { cx } from "@/lib/cx";
import {
  addOption,
  type Bilingual,
  type ContentItem,
  correctIndex,
  type FieldKey,
  fieldsFor,
  MAX_OPTIONS,
  markCorrect,
  MIN_OPTIONS,
  removeOption,
  setOption,
  setOptionImage,
  splitList,
} from "@/lib/gameContent";

const defaultLabels: Record<FieldKey | "prompt", string> = {
  prompt: "Question",
  image: "Question picture",
  hint: "Hint",
  choices: "Answers",
  answer: "Correct answer",
  word: "Word",
  taboo: "Taboo words",
  value: "Points",
  reward: "Prize",
  again: "The player picks another box",
};

/** Every field one question needs for its game, laid out as a form. */
export function QuestionForm({
  item,
  gameId,
  onChange,
}: {
  item: ContentItem;
  gameId: string;
  onChange: (item: ContentItem) => void;
}) {
  const { fields, labels } = fieldsFor(gameId);
  const label = (key: FieldKey | "prompt") =>
    labels?.[key] ?? defaultLabels[key];
  const set = <K extends keyof ContentItem>(key: K, value: ContentItem[K]) =>
    onChange({ ...item, [key]: value });

  return (
    <div className="grid gap-5">
      <BilingualField
        label="Category"
        hint="optional, shown above the question"
        value={item.category}
        onChange={(v) => set("category", v)}
      />
      <BilingualField
        label={label("prompt")}
        multiline
        required
        maxLength={500}
        value={item.prompt}
        onChange={(v) => set("prompt", v)}
      />
      {fields.map((key) => {
        switch (key) {
          case "image":
            return (
              <PictureField
                key={key}
                label={label(key)}
                value={item.image ?? ""}
                onChange={(v) => set("image", v)}
              />
            );
          case "hint":
            return (
              <BilingualField
                key={key}
                label={label(key)}
                hint="optional"
                value={item.hint}
                onChange={(v) => set("hint", v)}
              />
            );
          case "choices":
            return (
              <ChoicesField
                key={key}
                label={label(key)}
                item={item}
                onChange={onChange}
              />
            );
          case "answer":
            return (
              <BilingualField
                key={key}
                label={label(key)}
                required
                value={item.answer}
                onChange={(v) => set("answer", v)}
              />
            );
          case "word":
            return (
              <BilingualField
                key={key}
                label={label(key)}
                required
                value={item.word}
                onChange={(v) => set("word", v)}
              />
            );
          case "reward":
            return (
              <BilingualField
                key={key}
                label={label(key)}
                required
                value={item.reward}
                onChange={(v) => set("reward", v)}
              />
            );
          case "again":
            return (
              <label
                key={key}
                className="flex min-h-11 items-center gap-3 text-sm font-semibold"
              >
                <input
                  type="checkbox"
                  className="size-5 accent-brand"
                  checked={!!item.again}
                  onChange={(e) => set("again", e.target.checked)}
                />
                {label(key)}
              </label>
            );
          case "taboo":
            return (
              <TabooField
                key={key}
                label={label(key)}
                value={item.taboo}
                onChange={(v) => set("taboo", v)}
              />
            );
          case "value":
            return (
              <NumberField
                key={key}
                label={label(key)}
                value={item.value}
                onChange={(v) => set("value", v)}
              />
            );
        }
      })}
    </div>
  );
}

function FieldLabel({
  htmlFor,
  label,
  hint,
  required,
}: {
  htmlFor?: string;
  label: string;
  hint?: string;
  required?: boolean;
}) {
  const Tag = htmlFor ? "label" : "span";
  return (
    <Tag htmlFor={htmlFor} className="text-sm font-semibold">
      {label}
      {required && (
        <span className="text-muted" aria-hidden>
          {" "}
          *
        </span>
      )}
      {hint && <span className="font-normal text-muted"> ({hint})</span>}
    </Tag>
  );
}

function LangTag({ lang }: { lang: "EN" | "ΕΛ" }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-3.5 left-3 rounded bg-white/5 px-1.5 py-0.5 font-display text-[11px] font-bold text-muted"
    >
      {lang}
    </span>
  );
}

/** English and Greek side by side; the TV shows both. */
export function BilingualField({
  label,
  hint,
  value,
  multiline,
  required,
  maxLength,
  onChange,
}: {
  label: string;
  hint?: string;
  value?: Bilingual;
  multiline?: boolean;
  required?: boolean;
  maxLength?: number;
  onChange: (value: Bilingual) => void;
}) {
  const id = useId();
  const current = value ?? { en: "", el: "" };
  const Control = multiline ? Textarea : Input;
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5">
        <FieldLabel label={label} hint={hint} required={required} />
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["en", "el"] as const).map((lang) => (
          <div key={lang} className="relative">
            <LangTag lang={lang === "en" ? "EN" : "ΕΛ"} />
            <Control
              id={`${id}-${lang}`}
              aria-label={`${label}, ${lang === "en" ? "English" : "Greek"}`}
              lang={lang}
              rows={multiline ? 2 : undefined}
              maxLength={maxLength}
              className={cx("pl-12", multiline && "min-h-20 resize-y")}
              value={current[lang]}
              onChange={(e) => onChange({ ...current, [lang]: e.target.value })}
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

/** Uploads one picture file and resolves to the link to store. Given by the editor. */
export type UploadPicture = (file: File, maxSide: number) => Promise<string>;
export const UploadPictureContext = createContext<UploadPicture | null>(null);

const uploaded = (value: string) => value.trim().startsWith("/api/");

/** Picking or dropping a file: converts, uploads, and reports progress and errors. */
export function usePictureUpload(
  maxSide: number,
  onChange: (value: string) => void,
) {
  const upload = useContext(UploadPictureContext);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(file?: File) {
    if (!file || !upload) return;
    setBusy(true);
    setError("");
    try {
      onChange(await upload(file, maxSide));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not upload that picture.",
      );
    } finally {
      setBusy(false);
    }
  }
  const fileInput = (
    <input
      ref={input}
      type="file"
      accept="image/*"
      hidden
      onChange={(e) => {
        void send(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );
  const drop = {
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      void send(e.dataTransfer.files[0]);
    },
  };
  return {
    enabled: !!upload,
    busy,
    error,
    pick: () => input.current?.click(),
    fileInput,
    drop,
  };
}

/** A picture by upload (any image file), emoji or link, with a preview of what players see. */
export function PictureField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const picture = usePictureUpload(1024, onChange);
  return (
    <div className="grid gap-1.5">
      <FieldLabel
        htmlFor={id}
        label={label}
        hint="upload an image, or type an emoji or link"
      />
      <div className="flex flex-wrap items-center gap-3">
        <PicturePreview
          image={value}
          busy={picture.busy}
          label={`Upload ${label.toLowerCase()}`}
          onPick={picture.enabled ? picture.pick : undefined}
          drop={picture.drop}
          className="size-16 text-4xl"
        />
        <Input
          id={id}
          className="min-w-40 flex-1"
          placeholder={
            uploaded(value) ? "Uploaded picture" : "🎄  or  https://…/photo.jpg"
          }
          autoComplete="off"
          spellCheck={false}
          value={uploaded(value) ? "" : value}
          onChange={(e) => onChange(e.target.value)}
        />
        {picture.enabled && (
          <Button disabled={picture.busy} onClick={picture.pick}>
            <Upload size={16} aria-hidden />
            {value ? "Replace" : "Upload"}
          </Button>
        )}
        {value && (
          <Button
            variant="quiet"
            aria-label={`Remove ${label.toLowerCase()}`}
            onClick={() => onChange("")}
          >
            <X size={16} aria-hidden />
          </Button>
        )}
        {picture.fileInput}
      </div>
      {picture.error && (
        <p role="alert" className="text-sm text-danger">
          {picture.error}
        </p>
      )}
    </div>
  );
}

/** The picture as players will see it. Click or drop a file on it to upload. */
function PicturePreview({
  image,
  className,
  busy,
  label,
  onPick,
  drop,
}: {
  image: string;
  className: string;
  busy?: boolean;
  label?: string;
  onPick?: () => void;
  drop?: { onDragOver: (e: DragEvent) => void; onDrop: (e: DragEvent) => void };
}) {
  const face = busy ? (
    <LoaderCircle
      size={18}
      className="animate-spin text-muted motion-reduce:animate-none"
      aria-hidden
    />
  ) : image.trim() ? (
    <OptionPicture image={image.trim()} className="size-full" />
  ) : (
    <ImageIcon size={18} className="text-muted" aria-hidden />
  );
  const look = cx(
    "grid shrink-0 place-items-center overflow-hidden rounded-xl bg-canvas ring-1 ring-line",
    className,
  );
  return onPick ? (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-busy={busy}
      disabled={busy}
      onClick={onPick}
      {...drop}
      className={cx(
        look,
        "transition hover:ring-brand/70 focus-visible:outline-brand",
      )}
    >
      {face}
    </button>
  ) : (
    <span className={look}>{face}</span>
  );
}

/** The answer buttons players tap: text in both languages, a picture, and which one is right. */
function ChoicesField({
  label,
  item,
  onChange,
}: {
  label: string;
  item: ContentItem;
  onChange: (item: ContentItem) => void;
}) {
  const options = item.options ?? { en: [], el: [] };
  const correct = correctIndex(item);
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 flex w-full flex-wrap items-baseline justify-between gap-2">
        <FieldLabel
          label={label}
          required
          hint="tap the tick to mark the correct one"
        />
      </legend>
      <ol className="grid gap-2">
        {options.en.map((_, i) => (
          <li
            key={i}
            className={cx(
              "grid gap-2 rounded-xl p-2 ring-1 sm:grid-cols-[auto_auto_1fr_1fr_auto] sm:items-center",
              i === correct ? "bg-success/5 ring-success/50" : "ring-line",
            )}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={i === correct}
                aria-label={`Answer ${String.fromCharCode(65 + i)} is correct`}
                onClick={() => onChange(markCorrect(item, i))}
                className={cx(
                  "grid size-11 shrink-0 place-items-center rounded-lg ring-1 transition",
                  i === correct
                    ? "bg-success text-canvas ring-success"
                    : "text-muted ring-line hover:text-white hover:ring-muted",
                )}
              >
                <Check size={18} aria-hidden />
              </button>
              <span className="text-lg">
                <OptionLetter index={i} />
              </span>
            </div>
            <OptionImageInput
              index={i}
              value={item.optionImages?.[i] ?? ""}
              onChange={(v) => onChange(setOptionImage(item, i, v))}
            />
            {(["en", "el"] as const).map((lang) => (
              <div key={lang} className="relative">
                <LangTag lang={lang === "en" ? "EN" : "ΕΛ"} />
                <Input
                  aria-label={`Answer ${String.fromCharCode(65 + i)}, ${lang === "en" ? "English" : "Greek"}`}
                  lang={lang}
                  maxLength={120}
                  className="pl-12"
                  value={options[lang][i] ?? ""}
                  onChange={(e) =>
                    onChange(setOption(item, i, lang, e.target.value))
                  }
                />
              </div>
            ))}
            <Button
              variant="quiet"
              disabled={options.en.length <= MIN_OPTIONS}
              aria-label={`Remove answer ${String.fromCharCode(65 + i)}`}
              onClick={() => onChange(removeOption(item, i))}
            >
              <X size={16} aria-hidden />
            </Button>
          </li>
        ))}
      </ol>
      {options.en.length < MAX_OPTIONS && (
        <Button
          variant="quiet"
          className="justify-self-start"
          onClick={() => onChange(addOption(item))}
        >
          <Plus size={16} aria-hidden /> Add answer
        </Button>
      )}
    </fieldset>
  );
}

/** A compact picture slot for one answer: tap or drop to upload, or type an emoji or link. */
function OptionImageInput({
  index,
  value,
  onChange,
}: {
  index: number;
  value: string;
  onChange: (value: string) => void;
}) {
  const letter = String.fromCharCode(65 + index);
  const picture = usePictureUpload(512, onChange);
  return (
    <div className="grid gap-1">
      <div className="flex items-center gap-2">
        <PicturePreview
          image={value}
          busy={picture.busy}
          label={`Upload picture for answer ${letter}`}
          onPick={picture.enabled ? picture.pick : undefined}
          drop={picture.drop}
          className="size-11 text-2xl"
        />
        <Input
          aria-label={`Picture for answer ${letter}, emoji or image link`}
          placeholder={uploaded(value) ? "Uploaded" : "Emoji / link"}
          autoComplete="off"
          spellCheck={false}
          className="w-full sm:w-32"
          value={uploaded(value) ? "" : value}
          onChange={(e) => onChange(e.target.value)}
        />
        {picture.fileInput}
      </div>
      {picture.error && (
        <p role="alert" className="text-xs text-danger">
          {picture.error}
        </p>
      )}
    </div>
  );
}

/** Comma-separated words; the text is kept as typed until the field loses focus. */
function TabooField({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: { en: string[]; el: string[] };
  onChange: (value: { en: string[]; el: string[] }) => void;
}) {
  const current = value ?? { en: [], el: [] };
  const [draft, setDraft] = useState({
    en: current.en.join(", "),
    el: current.el.join(", "),
  });
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5">
        <FieldLabel label={label} hint="separate with commas" />
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["en", "el"] as const).map((lang) => (
          <div key={lang} className="relative">
            <LangTag lang={lang === "en" ? "EN" : "ΕΛ"} />
            <Input
              aria-label={`${label}, ${lang === "en" ? "English" : "Greek"}`}
              lang={lang}
              className="pl-12"
              value={draft[lang]}
              onChange={(e) => {
                const text = e.target.value;
                setDraft((d) => ({ ...d, [lang]: text }));
                onChange({ ...current, [lang]: splitList(text) });
              }}
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: number;
  onChange: (value: number | undefined) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <FieldLabel htmlFor={id} label={label} hint="optional" />
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={100000}
        className="w-40"
        value={value ?? ""}
        onChange={(e) =>
          onChange(e.target.value === "" ? undefined : Number(e.target.value))
        }
      />
    </div>
  );
}
