import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  CircleAlert,
  Copy,
  Plus,
  Trash2,
} from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { GameArt } from "@/components/games/GameArt";
import { OptionPicture } from "@/components/games/MultipleChoicePad";
import {
  Badge,
  Button,
  EmptyState,
  ErrorText,
  Field,
  Segmented,
  Select,
  Textarea,
  useConfirm,
} from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import { errorMessage, request } from "@/lib/api";
import { cx } from "@/lib/cx";
import {
  type Bilingual,
  blankItem,
  cleanItem,
  type ContentItem,
  MAX_ITEMS,
  move,
  problemsWith,
} from "@/lib/gameContent";
import type { GameModuleMetadata } from "@gameon/types";
import { usePictureUploader } from "@/hooks/usePictureUploader";
import { type GameLook, GameDetailsForm } from "./GameDetailsForm";
import {
  QuestionForm,
  type UploadPicture,
  UploadPictureContext,
} from "./QuestionForm";

type Row = { id: number; item: ContentItem };
type Mode = "form" | "json";

const snapshot = (items: ContentItem[]) => JSON.stringify(items.map(cleanItem));

const blankLook: GameLook = {
  title: { en: "", el: "" },
  description: { en: "", el: "" },
  cover: "",
};
const lookOf = (meta: GameModuleMetadata): GameLook => ({
  title: { en: meta.title.en, el: meta.title.el },
  description: { en: meta.description.en, el: meta.description.el },
  cover: meta.cover ?? "",
});

/** The questions, pictures and answers of each game in this room, edited as forms. */
export function QuestionsEditor({
  code,
  token,
  catalog,
  onGameChange,
  send,
}: {
  code: string;
  token: string;
  catalog: GameModuleMetadata[];
  onGameChange: (game: GameModuleMetadata) => void;
  send: Send;
}) {
  const { confirm, dialog } = useConfirm();
  const [gameId, setGameId] = useState(catalog[0]?.id ?? "");
  const [rows, setRows] = useState<Row[]>([]);
  const [saved, setSaved] = useState("[]");
  const [loading, setLoading] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>("form");
  const [json, setJson] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const nextId = useRef(1);
  const [look, setLook] = useState<GameLook>(blankLook);
  const [savedLook, setSavedLook] = useState(JSON.stringify(blankLook));
  const [originals, setOriginals] = useState<GameModuleMetadata[]>([]);

  // The games' own names, for "Restore original" and to store only what changed.
  useEffect(() => {
    request<GameModuleMetadata[]>("/games/catalog").then(
      setOriginals,
      () => undefined,
    );
  }, []);

  const game = catalog.find((g) => g.id === gameId);
  const originalMeta = originals.find((g) => g.id === gameId);
  const original =
    originalMeta && lookOf({ ...originalMeta, cover: undefined });

  // The details follow the game picked, and what was last saved for it.
  useEffect(() => {
    if (!game) return;
    const current = lookOf(game);
    setLook(current);
    setSavedLook(JSON.stringify(current));
  }, [game]);

  const uploadPicture: UploadPicture = usePictureUploader(code, token);

  const toRows = useCallback(
    (items: ContentItem[]) =>
      items.map((item) => ({ id: nextId.current++, item })),
    [],
  );

  const load = useCallback(
    (items: ContentItem[]) => {
      setRows(toRows(items));
      setSaved(snapshot(items));
      setJson(JSON.stringify(items, null, 2));
      setOpenId(null);
    },
    [toRows],
  );

  useEffect(() => {
    if (!gameId) return;
    let active = true;
    setStatus("");
    setError("");
    setLoading(true);
    request<ContentItem[]>(
      `/games/${code}/content?gameId=${encodeURIComponent(gameId)}`,
      { headers: { "x-host-token": token } },
    ).then(
      (items) => {
        if (!active) return;
        load(Array.isArray(items) ? items : []);
        setLoading(false);
      },
      (e) => {
        if (!active) return;
        setError(errorMessage(e, "Could not load the questions"));
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [code, gameId, token, load]);

  const items = useMemo(() => rows.map((r) => r.item), [rows]);
  const lookDirty = JSON.stringify(look) !== savedLook;
  const contentDirty =
    mode === "json"
      ? json !== JSON.stringify(JSON.parse(saved), null, 2)
      : snapshot(items) !== saved;
  const dirty = lookDirty || contentDirty;

  // Closing the tab with unsaved questions asks first.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function chooseGame(next: string) {
    if (
      dirty &&
      !(await confirm({
        title: "Discard unsaved changes?",
        body: "Your edits to this game have not been saved.",
        confirmLabel: "Discard and switch",
        danger: true,
      }))
    )
      return;
    setGameId(next);
  }

  function update(id: number, item: ContentItem) {
    setStatus("");
    setRows((list) => list.map((r) => (r.id === id ? { ...r, item } : r)));
  }

  function add() {
    const row = { id: nextId.current++, item: blankItem(gameId) };
    setRows((list) => [...list, row]);
    setOpenId(row.id);
    setStatus("");
  }

  function duplicate(index: number) {
    const source = rows[index];
    if (!source) return;
    const row = { id: nextId.current++, item: structuredClone(source.item) };
    setRows((list) => [
      ...list.slice(0, index + 1),
      row,
      ...list.slice(index + 1),
    ]);
    setOpenId(row.id);
  }

  function remove(id: number) {
    setRows((list) => list.filter((r) => r.id !== id));
    if (openId === id) setOpenId(null);
  }

  /** Moves between the form and the raw JSON, carrying the edits across. */
  function switchMode(next: Mode) {
    if (next === mode) return;
    setError("");
    if (next === "json") {
      setJson(JSON.stringify(items.map(cleanItem), null, 2));
      setMode("json");
      return;
    }
    try {
      const parsed: unknown = JSON.parse(json);
      if (!Array.isArray(parsed)) throw new Error();
      setRows(toRows(parsed as ContentItem[]));
      setMode("form");
    } catch {
      setError("Fix the JSON before going back to the form.");
    }
  }

  /** Stores the name, description and cover; blanks and untouched parts mean "the original". */
  async function saveLook() {
    const same = (a: string, b?: string) => a.trim() === (b ?? "").trim();
    const keep = (value: Bilingual, base?: Bilingual) => ({
      en: same(value.en, base?.en) ? "" : value.en,
      el: same(value.el, base?.el) ? "" : value.el,
    });
    if (!look.title.en.trim() || !look.title.el.trim()) {
      setError(
        "Give the game a name in English and Greek, or restore the original.",
      );
      return false;
    }
    try {
      const meta = await request<GameModuleMetadata>(
        `/games/${code}/looks/${encodeURIComponent(gameId)}`,
        {
          method: "PUT",
          headers: { "x-host-token": token },
          body: JSON.stringify({
            title: keep(look.title, original?.title),
            description: keep(look.description, original?.description),
            cover: look.cover,
          }),
        },
      );
      onGameChange(meta);
      return true;
    } catch (e) {
      setError(errorMessage(e, "Could not save the game details."));
      return false;
    }
  }

  async function save() {
    setStatus("");
    setError("");
    if (lookDirty) {
      setSaving(true);
      const ok = await saveLook();
      setSaving(false);
      if (!ok) return;
      if (!contentDirty)
        return setStatus("Saved. The new name and cover show everywhere now.");
    }
    let list = items;
    if (mode === "json") {
      try {
        const parsed: unknown = JSON.parse(json);
        if (!Array.isArray(parsed)) throw new Error();
        list = parsed as ContentItem[];
      } catch {
        setError("This is not valid JSON. Check for a missing comma or quote.");
        return;
      }
    }
    if (!list.length) return setError("Add at least one question.");
    if (list.length > MAX_ITEMS)
      return setError(`Keep it to ${MAX_ITEMS} questions or fewer.`);
    const failing = list.findIndex((item) => problemsWith(item, gameId).length);
    if (failing >= 0) {
      const first = list[failing];
      if (first)
        setError(`Question ${failing + 1}: ${problemsWith(first, gameId)[0]}`);
      const failingRow = rows[failing];
      if (mode === "form" && failingRow) setOpenId(failingRow.id);
      return;
    }
    const cleaned = list.map(cleanItem);
    setSaving(true);
    if (await send("content", { gameId, items: cleaned })) {
      setSaved(snapshot(cleaned));
      setJson(JSON.stringify(cleaned, null, 2));
      setStatus("Saved. Players see the new questions next round.");
    }
    setSaving(false);
  }

  async function discard() {
    if (
      await confirm({
        title: "Discard unsaved changes?",
        body: "The game details and questions go back to how they were last saved.",
        confirmLabel: "Discard",
        danger: true,
      })
    ) {
      load(JSON.parse(saved) as ContentItem[]);
      setLook(JSON.parse(savedLook) as GameLook);
      setError("");
      setStatus("");
    }
  }

  return (
    <UploadPictureContext value={uploadPicture}>
      <div className="grid gap-5">
        {dialog}
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Game">
            <span className="flex items-center gap-3">
              <GameArt gameId={gameId} cover={look.cover || undefined} />
              <Select
                className="flex-1"
                name="gameId"
                value={gameId}
                onChange={(e) => void chooseGame(e.target.value)}
              >
                {catalog.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title.en}
                  </option>
                ))}
              </Select>
            </span>
          </Field>
          <Segmented
            label="Editor view"
            value={mode}
            onChange={switchMode}
            options={[
              { value: "form", label: "Form" },
              { value: "json", label: "JSON" },
            ]}
          />
        </div>

        {game && (
          <GameDetailsForm
            key={gameId}
            gameId={gameId}
            look={look}
            original={original}
            onChange={(next) => {
              setLook(next);
              setStatus("");
            }}
          />
        )}

        {loading ? (
          <div className="grid gap-2" aria-busy>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-xl bg-raised motion-reduce:animate-none"
              />
            ))}
          </div>
        ) : mode === "json" ? (
          <Field label="Questions" hint="advanced: raw JSON, English and Greek">
            <Textarea
              className="min-h-72 font-mono text-sm"
              name="questions"
              spellCheck={false}
              value={json}
              onChange={(e) => {
                setJson(e.target.value);
                setStatus("");
              }}
            />
          </Field>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base font-semibold">
                {rows.length} {rows.length === 1 ? "question" : "questions"}
              </h3>
              <Button onClick={add} disabled={rows.length >= MAX_ITEMS}>
                <Plus size={16} aria-hidden /> Add question
              </Button>
            </div>
            {rows.length ? (
              <ol className="grid gap-2">
                {rows.map((row, index) => (
                  <QuestionRow
                    key={row.id}
                    index={index}
                    count={rows.length}
                    row={row}
                    gameId={gameId}
                    open={openId === row.id}
                    onToggle={() =>
                      setOpenId(openId === row.id ? null : row.id)
                    }
                    onChange={(item) => update(row.id, item)}
                    onMove={(to) => setRows((list) => move(list, index, to))}
                    onDuplicate={() => duplicate(index)}
                    onRemove={() => remove(row.id)}
                  />
                ))}
              </ol>
            ) : (
              <EmptyState>
                No questions yet. Add the first one to use this game.
              </EmptyState>
            )}
          </>
        )}

        <ErrorText>{error}</ErrorText>
        <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center gap-3 border-t border-line bg-panel/95 px-5 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <Button
            variant="primary"
            disabled={saving || loading || !dirty}
            aria-busy={saving}
            onClick={() => void save()}
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
          {dirty && (
            <Button variant="quiet" onClick={() => void discard()}>
              Discard changes
            </Button>
          )}
          <span role="status" className="text-sm text-success">
            {status}
          </span>
          {dirty && !status && (
            <span className="text-sm text-muted">Unsaved changes</span>
          )}
        </div>
      </div>
    </UploadPictureContext>
  );
}

function QuestionRow({
  index,
  count,
  row,
  gameId,
  open,
  onToggle,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
}: {
  index: number;
  count: number;
  row: Row;
  gameId: string;
  open: boolean;
  onToggle: () => void;
  onChange: (item: ContentItem) => void;
  onMove: (to: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const { item } = row;
  const problems = problemsWith(item, gameId);
  const thumb = item.image?.trim() || item.optionImages?.find((i) => i.trim());
  const panelId = `question-${row.id}`;
  return (
    <li
      className={cx(
        "rounded-xl bg-raised/60 ring-1 transition",
        open ? "ring-brand/50" : "ring-line hover:ring-muted/50",
      )}
    >
      <div className="flex items-center gap-2 p-2 pr-3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 text-left"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-canvas font-display text-sm font-bold text-muted">
            {index + 1}
          </span>
          {thumb && (
            <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-canvas text-2xl">
              <OptionPicture image={thumb} className="size-full" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">
              {item.prompt?.en?.trim() || (
                <span className="text-muted">Untitled question</span>
              )}
            </span>
            {item.category?.en && (
              <span className="block truncate text-xs text-muted">
                {item.category.en}
              </span>
            )}
          </span>
          {problems.length > 0 && (
            <Badge tone="warning">
              <CircleAlert size={12} aria-hidden /> Incomplete
            </Badge>
          )}
          <ChevronDown
            size={18}
            aria-hidden
            className={cx(
              "shrink-0 text-muted transition",
              open && "rotate-180",
            )}
          />
        </button>
        <div className="flex shrink-0 items-center">
          <IconAction
            label={`Move question ${index + 1} up`}
            disabled={index === 0}
            onClick={() => onMove(index - 1)}
          >
            <ArrowUp size={16} aria-hidden />
          </IconAction>
          <IconAction
            label={`Move question ${index + 1} down`}
            disabled={index === count - 1}
            onClick={() => onMove(index + 1)}
          >
            <ArrowDown size={16} aria-hidden />
          </IconAction>
          <IconAction
            label={`Duplicate question ${index + 1}`}
            disabled={count >= MAX_ITEMS}
            onClick={onDuplicate}
          >
            <Copy size={16} aria-hidden />
          </IconAction>
          <IconAction
            label={`Delete question ${index + 1}`}
            disabled={count <= 1}
            danger
            onClick={onRemove}
          >
            <Trash2 size={16} aria-hidden />
          </IconAction>
        </div>
      </div>
      {open && (
        <div
          id={panelId}
          className="grid gap-4 border-t border-line p-4 sm:p-5"
        >
          {problems.length > 0 && (
            <ul className="grid gap-1 rounded-lg bg-warning/10 px-4 py-3 text-sm text-warning">
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
          <QuestionForm item={item} gameId={gameId} onChange={onChange} />
        </div>
      )}
    </li>
  );
}

function IconAction({
  label,
  danger,
  disabled,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "grid size-10 place-items-center rounded-lg text-muted transition disabled:pointer-events-none disabled:opacity-30",
        danger
          ? "hover:bg-danger/10 hover:text-danger"
          : "hover:bg-white/5 hover:text-white",
      )}
    >
      {children}
    </button>
  );
}
