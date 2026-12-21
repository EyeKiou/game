import { useEffect, useState } from "react";
import {
  Badge,
  ButtonLink,
  Card,
  List,
  ListRow,
  RoomCode,
} from "@/components/ui";
import { request } from "@/lib/api";
import type { copy, Lang } from "@/lib/i18n";
import { playerSession } from "@/lib/session";
import type { PublicLobbySnapshot } from "@gameon/types";

type Room = { code: string; title: string };

/** Rooms joined on this phone that are still open, with the current one first. */
export function RoomsTab({
  code,
  title,
  t,
}: {
  code: string;
  title: string;
  t: (typeof copy)[Lang];
}) {
  const [others, setOthers] = useState<Room[]>([]);
  useEffect(() => {
    let active = true;
    const codes = playerSession.rooms().filter((room) => room !== code);
    void Promise.allSettled(
      codes.map((room) => request<PublicLobbySnapshot>(`/events/${room}`)),
    ).then((results) => {
      if (!active) return;
      setOthers(
        results.flatMap((result) =>
          result.status === "fulfilled"
            ? [{ code: result.value.roomCode, title: result.value.title }]
            : [],
        ),
      );
    });
    return () => {
      active = false;
    };
  }, [code]);

  return (
    <Card title={t.myRooms} hint={t.roomsHint}>
      <List>
        <ListRow
          title={title || code}
          meta={<RoomCode code={code} />}
          actions={<Badge tone="success">{t.hereNow}</Badge>}
        />
        {others.map((room) => (
          <ListRow
            key={room.code}
            title={room.title}
            meta={<RoomCode code={room.code} />}
            actions={
              <ButtonLink href={`/play/${room.code}`}>{t.openRoom}</ButtonLink>
            }
          />
        ))}
      </List>
      <ButtonLink href="/join" block>
        {t.joinAnother}
      </ButtonLink>
    </Card>
  );
}
