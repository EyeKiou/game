/**
 * What the host needs to know before a game: setting up, the rules to enforce, and how it is
 * won and scored. The player-facing steps live in gameRules.
 */
export interface GameGuide {
  prepare: string[];
  rules: string[];
  winning: string;
  scoring: string;
}

const phones = "Check that every contestant's phone is connected.";
const editable =
  "Review the sample questions in Setup, and add your own if you like.";
const winnerScoring =
  "The winner gets 100 points. In teams, every member gets 100 and so does the team.";
const timeUp =
  "If time runs out first, the game waits for you to tap whoever did best.";
const noHands = "No hands once the clock is running.";

export const gameGuide: Record<string, GameGuide> = {
  "fastest-finger": {
    prepare: [phones, editable],
    rules: [
      "One answer per question.",
      "Answers lock as soon as they are sent.",
      "The question closes when every contestant has answered, time runs out or you reveal the answer.",
    ],
    winning: "Answer correctly, and faster than everyone else.",
    scoring:
      "A correct answer earns contestants 30 to 100 points, more when it is fast. Everyone else earns 10 audience points.",
  },
  "picture-duel": {
    prepare: [phones, editable],
    rules: ["Two contestants only.", "One answer per picture."],
    winning: "Name what is in the picture first.",
    scoring: "A correct answer earns 100 points.",
  },
  "who-is-it": {
    prepare: [phones, editable],
    rules: ["One guess per picture."],
    winning: "Work out who is in the picture.",
    scoring:
      "A correct guess earns contestants 100 points. Everyone else earns 10 audience points.",
  },
  "spin-and-solve": {
    prepare: [phones, editable],
    rules: [
      "Send as many letters as you like.",
      "A wrong letter makes that player wait 5 seconds.",
      "Each letter can be tried once, whoever sends it.",
    ],
    winning: "Send the letter that completes the phrase.",
    scoring:
      "Each letter found earns contestants 10 points, and completing the phrase earns 100. Anyone else who completes it earns 10 audience points.",
  },
  "describe-the-word": {
    prepare: [
      phones,
      "Seat teammates so they cannot see the clue giver's phone.",
    ],
    rules: [
      "Do not say the secret word or any forbidden word.",
      "Teammates guess out loud. Other teams stay quiet.",
      "Each team gets two turns, with a new describer each time.",
    ],
    winning: "Guess more words than the other teams.",
    scoring: "Each correct word earns every member of the team 20 points.",
  },
  "find-it-first": {
    prepare: [
      "Clear the walkways.",
      "Check the items can be found in the room.",
    ],
    rules: ["Walk safely, no pushing.", "Bring the item to the host."],
    winning: "Be the first to bring the right item.",
    scoring: "Tap the winner of each challenge. They get 100 points.",
  },
  "cup-tower": {
    prepare: ["Give each contestant the same number of cups and a flat table."],
    rules: ["The tower has to stand until the host has checked it."],
    winning: "Finish the tower on the TV, or build the tallest one.",
    scoring:
      "Tap the winner of each challenge. They get 100 points. The game waits for you when time runs out.",
  },
  "comeback-challenge": {
    prepare: ["You need at least one eliminated player.", phones],
    rules: [
      "Only eliminated players can take part.",
      "One answer per question.",
    ],
    winning: "Be the first to answer correctly.",
    scoring: "No points: the winner is back in the show.",
  },
  "mystery-gifts": {
    prepare: ["Set the gifts in Setup, and have the real ones ready."],
    rules: [
      "One player at a time picks one box.",
      "The gifts are mixed every time, so nobody knows which box is best.",
      "An opened box stays open.",
    ],
    winning: "Every box holds something. It comes down to luck.",
    scoring: "Bonus points are added automatically. The host hands out the real gifts.",
  },
  "grand-final": {
    prepare: ["Play it last, with your top scorers.", phones, editable],
    rules: [
      "One answer per stage.",
      "A stage closes when every finalist has answered or time runs out.",
    ],
    winning: "Finish with the highest score.",
    scoring:
      "A correct answer earns finalists 30 to 100 points, more when it is fast. The last stage counts double.",
  },
  "balloon-burst": {
    prepare: [
      "Fit each pump with an identical balloon.",
      "Set the marker to the same size for everyone.",
    ],
    rules: [
      "Use only the pump.",
      "Reaching the marker is enough. Do not burst the balloon.",
    ],
    winning: `Be the first to reach the marker. ${timeUp}`,
    scoring: winnerScoring,
  },
  "balloon-battle": {
    prepare: [
      "Clear a wide area and remove anything sharp or slippery.",
      "Tie one balloon to each player's ankle, all with the same length of string.",
    ],
    rules: [
      "No pushing, kicking or grabbing.",
      "When your balloon pops you are out of the round.",
    ],
    winning: `Have the last balloon in one piece. ${timeUp}`,
    scoring: "The winner gets 100 points.",
  },
  "cup-balance-battle": {
    prepare: ["Give every player an empty plastic cup and space to move."],
    rules: [
      "No hands on the cup.",
      "When your cup falls you are out of the round.",
      "If the last two drop their cups together, both play on.",
    ],
    winning:
      "Be the last one still balancing. Instructions keep coming until there is a winner.",
    scoring: "The winner gets 100 points.",
  },
  "toilet-paper-race": {
    prepare: ["Give every player an identical, full roll."],
    rules: [
      "Unroll the paper in one piece.",
      "Tearing it into pieces does not count.",
    ],
    winning: `Be the first to unroll the whole roll. ${timeUp}`,
    scoring: winnerScoring,
  },
  "ping-pong-football": {
    prepare: [
      "Mark a goal at each end of the table.",
      "Put the ball in the middle after every goal.",
    ],
    rules: [
      "Move the ball only by blowing through the straw.",
      "Hands stay off the ball.",
    ],
    winning: `Be the first to score three goals. ${timeUp}`,
    scoring: winnerScoring,
  },
  "plate-wind": {
    prepare: [
      "Mark a start line and a target at the same distance for everyone.",
      "Use light balls only. Never use candles or open flames.",
    ],
    rules: [
      "Move the ball only with air from the plate.",
      "Do not touch the ball with your hands.",
    ],
    winning: `Be the first to get the ball to the target. ${timeUp}`,
    scoring: winnerScoring,
  },
  "waist-pendulum": {
    prepare: [
      "Adjust each belt so the ball hangs at cup height.",
      "Set up ten plastic cups in front of each player.",
    ],
    rules: [noHands, "Swing the ball with your hips only."],
    winning: `Be the first to knock down all ten cups. ${timeUp}`,
    scoring: winnerScoring,
  },
  "shake-the-box": {
    prepare: [
      "Strap a box to the back of each player's waist, opening outwards.",
      "Put eight ping-pong balls in every box.",
      "Clear loose balls between rounds so nobody slips.",
    ],
    rules: [noHands, "Do not lean the box on a wall or another player."],
    winning: `Be the first to empty the box. ${timeUp}`,
    scoring: winnerScoring,
  },
  "candy-cane-fishing": {
    prepare: [
      "Adjust each belt so the hook reaches the cups.",
      "Put five plastic candy canes in one cup and leave the other empty.",
    ],
    rules: [noHands, "Move one candy cane at a time."],
    winning: `Be the first to move all five candy canes. ${timeUp}`,
    scoring: winnerScoring,
  },
  "elephant-bowling": {
    prepare: [
      "Fit each headband so it is snug but comfortable.",
      "Set up ten plastic cups in front of each player, with space between players.",
    ],
    rules: [noHands, "Swing the ball with your head only."],
    winning: `Be the first to knock down all ten cups. ${timeUp}`,
    scoring: winnerScoring,
  },
  "bottle-flip": {
    prepare: [
      "Fill every bottle to the same level, about a third, and close it tightly.",
      "Give everyone the same space on a flat table.",
    ],
    rules: [
      "The bottle has to turn in the air.",
      "It only counts if it stays upright.",
    ],
    winning: `Be the first to land three flips. ${timeUp}`,
    scoring: winnerScoring,
  },
};
