import { useEffect, useState } from "react";
import { GameArt } from "@/components/games/GameArt";
import { Button, ErrorText, Field, Select, Textarea } from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import { errorMessage, request } from "@/lib/api";
import type { GameModuleMetadata } from "@gameon/types";

export function QuestionsEditor({
  code,
  token,
  catalog,
  send,
}: {
  code: string;
  token: string;
  catalog: GameModuleMetadata[];
  send: Send;
}) {
  const [gameId, setGameId] = useState(catalog[0]?.id ?? "");
  const [json, setJson] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!gameId) return;
    let active = true;
    setStatus("");
    setError("");
    request<unknown[]>(
      `/games/${code}/content?gameId=${encodeURIComponent(gameId)}`,
      {
        headers: { "x-host-token": token },
      },
    ).then(
      (items) => active && setJson(JSON.stringify(items, null, 2)),
      (e) =>
        active && setError(errorMessage(e, "Could not load the questions")),
    );
    return () => {
      active = false;
    };
  }, [code, gameId, token]);

  async function save() {
    setStatus("");
    setError("");
    let items: unknown;
    try {
      items = JSON.parse(json);
    } catch {
      setError("This is not valid JSON. Check for a missing comma or quote.");
      return;
    }
    setSaving(true);
    if (await send("content", { gameId, items })) setStatus("Saved");
    setSaving(false);
  }

  return (
    <div className="grid gap-4">
      <Field label="Game">
        <span className="flex items-center gap-3">
          <GameArt gameId={gameId} />
          <Select
            className="flex-1"
            name="gameId"
            value={gameId}
            onChange={(e) => setGameId(e.target.value)}
          >
            {catalog.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title.en}
              </option>
            ))}
          </Select>
        </span>
      </Field>
      <Field label="Questions" hint="JSON, edit both en and el">
        <Textarea
          className="min-h-72 font-mono text-sm"
          name="questions"
          spellCheck={false}
          value={json}
          onChange={(e) => setJson(e.target.value)}
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      <div className="flex items-center gap-3">
        <Button
          disabled={saving}
          aria-busy={saving}
          onClick={() => void save()}
        >
          {saving ? "Saving…" : "Save questions"}
        </Button>
        <span role="status" className="text-success">
          {status}
        </span>
      </div>
    </div>
  );
}
