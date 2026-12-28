/**
 * One track per game, in public/sounds/games/<game id>.m4a. All by Kevin MacLeod under
 * CC BY 4.0, which asks for a visible credit: keep the titles here in step with the files.
 */
export const roundMusic: Record<string, string> = {
  "fastest-finger": "Hyperfun",
  "picture-duel": "Quirky Dog",
  "who-is-it": "Investigations",
  "spin-and-solve": "Winner Winner!",
  "describe-the-word": "Carefree",
  "find-it-first": "Run Amok",
  "cup-tower": "The Builder",
  "comeback-challenge": "Movement Proposition",
  "mystery-gifts": "Sneaky Snitch",
  "grand-final": "Five Armies",
  "balloon-burst": "Merry Go",
  "balloon-battle": "Mischief Maker",
  "cup-balance-battle": "Scheming Weasel (faster version)",
  "toilet-paper-race": "Monkeys Spinning Monkeys",
  "ping-pong-football": "Kick Shock",
  "plate-wind": "Vivacity",
  "waist-pendulum": "Fluffing a Duck",
  "shake-the-box": "Pixel Peeker Polka - faster",
  "candy-cane-fishing": "Sneaky Adventure",
  "elephant-bowling": "Jaunty Gumption",
  "bottle-flip": "Cipher",
};

export const musicArtist = "Kevin MacLeod";

/** The track for a game, or the shared round music when it has none of its own. */
export const roundTrack = (gameId = "") =>
  Object.hasOwn(roundMusic, gameId)
    ? `/sounds/games/${gameId}.m4a`
    : "/sounds/round-timer.m4a";
