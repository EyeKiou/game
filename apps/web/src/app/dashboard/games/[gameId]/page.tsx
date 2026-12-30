"use client";
import { ArrowLeft, Clock, Languages, Music, Play, Users } from "lucide-react";
import Link from "next/link";
import { type ReactNode, use } from "react";
import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { LoadingGrid, PageHeader } from "@/components/dashboard/DashboardUI";
import {
  formatTime,
  languageLabels,
  typeLabels,
} from "@/components/dashboard/GameCard";
import { GameArt } from "@/components/games/GameArt";
import { Badge, buttonClass, Card, EmptyState } from "@/components/ui";
import { gameGuide } from "@/lib/gameGuide";
import { gameRules } from "@/lib/gameRules";
import { playerRange } from "@/lib/games";
import { roundMusic } from "@/lib/roundMusic";

export default function GamePage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = use(params);
  const { catalog } = useDashboard();
  if (!catalog.length) return <LoadingGrid rows={2} />;
  const game = catalog.find((g) => g.id === gameId);
  if (!game)
    return (
      <>
        <BackLink />
        <EmptyState>This game is not in the library.</EmptyState>
      </>
    );
  const guide = gameGuide[game.id];
  const steps = gameRules[game.id]?.en;
  const facts = [
    { Icon: Users, text: playerRange(game) },
    { Icon: Clock, text: game.defaultDurationSec ? `${formatTime(game.defaultDurationSec)} per round` : "No time limit" },
    { Icon: Languages, text: languageLabels[game.languageCompatibility] },
    ...(roundMusic[game.id]
      ? [{ Icon: Music, text: roundMusic[game.id]! }]
      : []),
  ];
  return (
    <>
      <BackLink />
      <div className="grid items-center gap-6 lg:grid-cols-2">
        <GameArt gameId={game.id} size="wide" />
        <div className="grid justify-items-start gap-4">
          <Badge tone="neutral">{typeLabels[game.type]}</Badge>
          <PageHeader title={game.title.en} description={game.description.en} />
          <ul className="flex flex-wrap gap-2 text-sm font-semibold text-muted">
            {facts.map(({ Icon, text }) => (
              <li
                key={text}
                className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5"
              >
                <Icon size={16} aria-hidden /> {text}
              </li>
            ))}
          </ul>
          <Link
            href="/dashboard/events"
            className={buttonClass({ variant: "primary", size: "lg" })}
          >
            <Play size={18} aria-hidden /> Play it in an event
          </Link>
        </div>
      </div>
      <div className="grid items-start gap-5 md:grid-cols-2">
        {game.equipment && (
          <Card title="Equipment">
            <Bullets items={game.equipment.en} />
          </Card>
        )}
        {guide && (
          <Card title="Preparation">
            <Bullets items={guide.prepare} />
          </Card>
        )}
        {steps && (
          <Card title="How to play">
            <ol className="grid list-decimal gap-2 pl-5 marker:font-bold marker:text-cyan">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </Card>
        )}
        {guide && (
          <>
            <Card title="Rules">
              <Bullets items={guide.rules} />
            </Card>
            <Card title="How to win">
              <p>{guide.winning}</p>
            </Card>
            <Card title="Scoring">
              <p>{guide.scoring}</p>
            </Card>
          </>
        )}
      </div>
    </>
  );
}

function BackLink(): ReactNode {
  return (
    <Link
      href="/dashboard/games"
      className={`${buttonClass({ variant: "quiet" })} justify-self-start`}
    >
      <ArrowLeft size={16} aria-hidden /> Game library
    </Link>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="grid list-disc gap-2 pl-5 marker:text-cyan">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
