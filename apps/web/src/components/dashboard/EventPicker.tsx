import { Field, Select } from "@/components/ui";
import type { DashboardEvent } from "@/lib/dashboard";
import { statusLabels } from "@/lib/dashboard";

/** Chooses which event a page shows. Only events with live details are offered. */
export function EventPicker({
  events,
  value,
  onChange,
}: {
  events: DashboardEvent[];
  value: string;
  onChange: (roomCode: string) => void;
}) {
  return (
    <Field label="Event" className="max-w-md">
      <Select
        name="event"
        value={value} onChange={(e) => onChange(e.target.value)}>
        {events.map((e) => (
          <option key={e.roomCode} value={e.roomCode}>
            {e.title} ({statusLabels[e.status]})
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** The event a page opens on: whatever is live, else the newest. */
export function defaultEvent(events: DashboardEvent[]) {
  return (events.find((e) => e.status === "live") ?? events[0])?.roomCode ?? "";
}
