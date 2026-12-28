"use client";
import { Card, Page } from "@/components/ui";
import { musicArtist, roundMusic } from "@/lib/roundMusic";

/** The credit the CC BY 4.0 licence asks for. */
export default function CreditsPage() {
  return (
    <Page width="medium">
      <Card
        title="Music credits"
        hint="The tracks were shortened and their volume adjusted for the show."
      >
        <ul className="grid gap-1">
          {Object.values(roundMusic).map((title) => (
            <li key={title}>
              “{title}” <span className="text-muted">{musicArtist}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">
          Music by {musicArtist} (
          <a className="text-cyan underline" href="https://incompetech.com">
            incompetech.com
          </a>
          ). Licensed under Creative Commons:{" "}
          <a
            className="text-cyan underline"
            href="https://creativecommons.org/licenses/by/4.0/"
          >
            By Attribution 4.0
          </a>
          .
        </p>
      </Card>
    </Page>
  );
}
