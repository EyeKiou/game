import { Maximize, Volume2, VolumeX } from "lucide-react";
import type { ReactNode } from "react";
import { Badge, Brand, Button } from "@/components/ui";

export function TvHeader({
  subtitle,
  offline,
  sound,
  children,
}: {
  subtitle: ReactNode;
  offline: boolean;
  sound: {
    enabled: boolean;
    turnOn: () => Promise<void>;
    turnOff: () => void;
  };
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <Brand className="text-tv-md" />
        <p className="text-tv-sm text-muted">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <span role="status">
          {offline && <Badge tone="warning">Reconnecting…</Badge>}
        </span>
        {children}
        <Button
          aria-pressed={sound.enabled}
          onClick={() =>
            sound.enabled ? sound.turnOff() : void sound.turnOn()
          }
        >
          {sound.enabled ? (
            <Volume2 size={18} aria-hidden />
          ) : (
            <VolumeX size={18} aria-hidden />
          )}
          Sound {sound.enabled ? "on" : "off"}
        </Button>
        <Button
          aria-label="Fullscreen"
          onClick={() => {
            void document.documentElement.requestFullscreen?.();
            // A click is what lets the browser play sound, so use this one too.
            if (!sound.enabled) void sound.turnOn();
          }}
        >
          <Maximize size={18} aria-hidden />
        </Button>
      </div>
    </header>
  );
}
