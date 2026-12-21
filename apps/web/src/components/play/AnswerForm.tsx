import { useState } from "react";
import { BuzzerPad } from "@/components/games/BuzzerPad";
import { Button, Input } from "@/components/ui";

/** One text box and one button. Used for typed answers and for votes. */
export function AnswerForm({
  placeholder,
  submitLabel,
  maxLength,
  buzzer,
  onSubmit,
}: {
  placeholder: string;
  submitLabel: string;
  maxLength: number;
  buzzer?: boolean;
  onSubmit: (value: string) => void;
}) {
  const [value, setValue] = useState("");
  const text = value.trim();
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (text) onSubmit(text);
      }}
    >
      <Input
        name="answer"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label={placeholder}
        placeholder={`${placeholder}…`}
        maxLength={maxLength}
        autoComplete="off"
        enterKeyHint="send"
      />
      {buzzer ? (
        <BuzzerPad type="submit" disabled={!text} />
      ) : (
        <Button type="submit" variant="primary" size="lg" disabled={!text}>
          {submitLabel}
        </Button>
      )}
    </form>
  );
}
