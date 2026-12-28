import type { GameModuleMetadata, Language } from "@gameon/types";
import { imagePath } from "./questionImages";

/**
 * How a host renames and re-covers a game for one room. Blank parts fall back to the
 * game's own name, description and illustration.
 */
export type GameLook = {
  title?: Partial<Record<Language, string>>;
  description?: Partial<Record<Language, string>>;
  cover?: string;
};

export const MAX_TITLE = 60;
export const MAX_DESCRIPTION = 240;
const MAX_LINK = 500;
const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

function text(value: unknown, max: number): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new Error("Text must be a string");
  const trimmed = value.trim();
  if (trimmed.length > max) throw new Error(`Keep it under ${max} characters`);
  return trimmed || undefined;
}

function bilingual(value: unknown, max: number) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "object")
    throw new Error("Expected English and Greek text");
  const v = value as Record<string, unknown>;
  const result = { en: text(v.en, max), el: text(v.el, max) };
  if (!result.en && !result.el) return undefined;
  return Object.fromEntries(
    Object.entries(result).filter(([, s]) => s),
  ) as Partial<Record<Language, string>>;
}

/** True for a picture uploaded to this room or an http(s) link. */
export function isPictureLink(link: string, code: string) {
  const uploaded = new RegExp(
    `^${imagePath(code, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}${uuid}$`,
  );
  return (
    link.length <= MAX_LINK &&
    (uploaded.test(link) || /^https?:\/\/[^\s"'<>]+$/i.test(link))
  );
}

/** A picture uploaded to this room, or an http(s) link. */
function cover(value: unknown, code: string): string | undefined {
  const link = text(value, MAX_LINK);
  if (!link) return undefined;
  if (isPictureLink(link, code)) return link;
  throw new Error("Cover must be an uploaded picture or an http(s) link");
}

/** The look to store, or undefined when everything is blank (back to the original). Throws on bad input. */
export function parseLook(input: unknown, code: string): GameLook | undefined {
  if (!input || typeof input !== "object") return undefined;
  const v = input as Record<string, unknown>;
  const look: GameLook = {
    title: bilingual(v.title, MAX_TITLE),
    description: bilingual(v.description, MAX_DESCRIPTION),
    cover: cover(v.cover, code),
  };
  for (const key of Object.keys(look) as Array<keyof GameLook>)
    if (look[key] === undefined) delete look[key];
  return Object.keys(look).length ? look : undefined;
}

/** The game as this room shows it. */
export function applyLook<T extends GameModuleMetadata>(
  meta: T,
  original: Pick<GameModuleMetadata, "title" | "description">,
  look?: GameLook,
): T {
  const { cover: _old, ...rest } = meta;
  return {
    ...rest,
    title: {
      en: look?.title?.en ?? original.title.en,
      el: look?.title?.el ?? original.title.el,
    },
    description: {
      en: look?.description?.en ?? original.description.en,
      el: look?.description?.el ?? original.description.el,
    },
    ...(look?.cover ? { cover: look.cover } : {}),
  } as T;
}
