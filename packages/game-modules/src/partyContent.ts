import type { SampleItem } from "./content";

const instruction = (en: string, el: string): SampleItem => ({
  category: { en: "Keep your balance", el: "Κρατήστε ισορροπία" },
  prompt: { en, el },
});

/** One prompt is one round. Cup Balance Battle draws its instructions from the list at random. */
export const partyContent: Record<string, SampleItem[]> = {
  "balloon-burst": [
    {
      category: { en: "Balloon race", el: "Αγώνας μπαλονιών" },
      prompt: {
        en: "Pump your balloon up to the marker!",
        el: "Φουσκώστε το μπαλόνι σας ως το σημάδι!",
      },
      hint: {
        en: "First to reach the size wins. No need to burst it.",
        el: "Κερδίζει όποιος φτάσει πρώτος στο μέγεθος. Δεν χρειάζεται να σκάσει.",
      },
    },
  ],
  "balloon-battle": [
    {
      category: { en: "Last one standing", el: "Ο τελευταίος κερδίζει" },
      prompt: {
        en: "Protect your balloon. Pop the others!",
        el: "Προστατέψτε το μπαλόνι σας. Σκάστε των άλλων!",
      },
      hint: {
        en: "No pushing, kicking or grabbing.",
        el: "Δεν επιτρέπονται σπρωξιές, κλωτσιές ή τραβήγματα.",
      },
    },
  ],
  "cup-balance-battle": [
    instruction("Walk forward.", "Περπατήστε μπροστά."),
    instruction("Turn around.", "Κάντε μια στροφή."),
    instruction("Touch your knees.", "Αγγίξτε τα γόνατά σας."),
    instruction("Dance for five seconds.", "Χορέψτε για πέντε δευτερόλεπτα."),
    instruction("Jump once.", "Πηδήξτε μία φορά."),
    instruction("Stand on one leg.", "Σταθείτε στο ένα πόδι."),
    instruction("Walk backwards three steps.", "Κάντε τρία βήματα πίσω."),
    instruction("Clap three times above your head.", "Χτυπήστε παλαμάκια τρεις φορές πάνω από το κεφάλι."),
    instruction("Sit down and stand up again.", "Καθίστε και σηκωθείτε ξανά."),
    instruction("Wave to the audience with both hands.", "Χαιρετήστε το κοινό με τα δύο χέρια."),
  ],
  "toilet-paper-race": [
    {
      category: { en: "Unroll race", el: "Αγώνας ξετυλίγματος" },
      prompt: {
        en: "Unroll the whole roll!",
        el: "Ξετυλίξτε ολόκληρο το ρολό!",
      },
      hint: {
        en: "Keep the paper in one piece. Torn paper does not count.",
        el: "Κρατήστε το χαρτί ενιαίο. Το σκισμένο χαρτί δεν μετράει.",
      },
    },
  ],
  "ping-pong-football": [
    {
      category: { en: "Table match", el: "Αγώνας στο τραπέζι" },
      prompt: {
        en: "First to three goals wins!",
        el: "Κερδίζει όποιος βάλει πρώτος τρία γκολ!",
      },
      hint: {
        en: "Use only your straw. Hands off the ball.",
        el: "Μόνο με το καλαμάκι. Μην αγγίζετε το μπαλάκι.",
      },
    },
  ],
  "plate-wind": [
    {
      category: { en: "Wind race", el: "Αγώνας ανέμου" },
      prompt: {
        en: "Fan your ball to the target!",
        el: "Σπρώξτε το μπαλάκι ως τον στόχο με αέρα!",
      },
      hint: {
        en: "Use only the plate. Hands off the ball.",
        el: "Μόνο με το πιάτο. Μην αγγίζετε το μπαλάκι.",
      },
    },
  ],
  "waist-pendulum": [
    {
      category: { en: "Hip swing", el: "Κούνημα μέσης" },
      prompt: {
        en: "Knock down all ten cups!",
        el: "Ρίξτε και τα δέκα ποτήρια!",
      },
      hint: {
        en: "Swing with your hips. No hands.",
        el: "Κουνήστε τη μέση σας. Χωρίς χέρια.",
      },
    },
  ],
  "shake-the-box": [
    {
      category: { en: "Shake it", el: "Κουνηθείτε" },
      prompt: {
        en: "Shake out all eight balls!",
        el: "Αδειάστε και τα οκτώ μπαλάκια!",
      },
      hint: {
        en: "Jump, shake and dance. No hands.",
        el: "Πηδήξτε, κουνηθείτε, χορέψτε. Χωρίς χέρια.",
      },
    },
  ],
  "candy-cane-fishing": [
    {
      category: { en: "Fishing", el: "Ψάρεμα" },
      prompt: {
        en: "Move all five candy canes to the other cup!",
        el: "Μεταφέρετε και τα πέντε μπαστουνάκια στο άλλο ποτήρι!",
      },
      hint: {
        en: "One at a time. No hands.",
        el: "Ένα κάθε φορά. Χωρίς χέρια.",
      },
    },
  ],
  "elephant-bowling": [
    {
      category: { en: "Trunk swing", el: "Κούνημα προβοσκίδας" },
      prompt: {
        en: "Knock down all ten cups with your trunk!",
        el: "Ρίξτε και τα δέκα ποτήρια με την προβοσκίδα!",
      },
      hint: {
        en: "Move only your head. No hands.",
        el: "Κουνήστε μόνο το κεφάλι. Χωρίς χέρια.",
      },
    },
  ],
  "bottle-flip": [
    {
      category: { en: "Flip it", el: "Στον αέρα" },
      prompt: {
        en: "Land three bottle flips!",
        el: "Πετύχετε τρεις ρίψεις με το μπουκάλι!",
      },
      hint: {
        en: "It only counts if the bottle stays upright.",
        el: "Μετράει μόνο αν το μπουκάλι σταθεί όρθιο.",
      },
    },
  ],
};
