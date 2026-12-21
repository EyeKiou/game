import type { Language } from "@gameon/types";

/** Three short steps per game, shown to players before the round starts. */
export const gameRules: Record<string, Record<Language, string[]>> = {
  "fastest-finger": {
    en: [
      "A question appears on your phone.",
      "Tap the right answer. You get one try.",
      "Faster correct answers earn contestants more points.",
    ],
    el: [
      "Μια ερώτηση εμφανίζεται στο κινητό σας.",
      "Πατήστε τη σωστή απάντηση. Έχετε μία προσπάθεια.",
      "Όσο πιο γρήγορα απαντούν σωστά οι διαγωνιζόμενοι, τόσο περισσότεροι βαθμοί.",
    ],
  },
  "picture-duel": {
    en: [
      "Two players go head to head.",
      "Look at the picture and type what it shows.",
      "Be quick. The host checks the answers and gives the points.",
    ],
    el: [
      "Δύο παίκτες αναμετρώνται.",
      "Δείτε την εικόνα και γράψτε τι δείχνει.",
      "Κάντε γρήγορα. Ο παρουσιαστής ελέγχει τις απαντήσεις και δίνει τους βαθμούς.",
    ],
  },
  "who-is-it": {
    en: [
      "Look at the picture and read the clue.",
      "Send your guess. You get one try.",
      "The host reveals who it is and gives the points.",
    ],
    el: [
      "Δείτε την εικόνα και διαβάστε το στοιχείο.",
      "Στείλτε την απάντησή σας. Έχετε μία προσπάθεια.",
      "Ο παρουσιαστής αποκαλύπτει ποιος είναι και δίνει τους βαθμούς.",
    ],
  },
  "spin-and-solve": {
    en: [
      "A phrase is hidden on the TV.",
      "Send one letter to help uncover it.",
      "Know the phrase? Tell the host.",
    ],
    el: [
      "Μια φράση είναι κρυμμένη στην τηλεόραση.",
      "Στείλτε ένα γράμμα για να αποκαλυφθεί.",
      "Βρήκατε τη φράση; Πείτε την στον παρουσιαστή.",
    ],
  },
  "describe-the-word": {
    en: [
      "One player gets a secret word on their phone.",
      "They describe it out loud without the forbidden words.",
      "Teammates guess. Every correct word earns a point.",
    ],
    el: [
      "Ένας παίκτης βλέπει μια μυστική λέξη στο κινητό του.",
      "Την περιγράφει δυνατά χωρίς τις απαγορευμένες λέξεις.",
      "Η ομάδα μαντεύει. Κάθε σωστή λέξη δίνει έναν βαθμό.",
    ],
  },
  "find-it-first": {
    en: [
      "The TV shows something to find in the room.",
      "Put your phone down and go look for it.",
      "Be the first to bring it to the host.",
    ],
    el: [
      "Η τηλεόραση δείχνει τι πρέπει να βρείτε στον χώρο.",
      "Αφήστε το κινητό και ψάξτε το.",
      "Φέρτε το πρώτοι στον παρουσιαστή.",
    ],
  },
  "cup-tower": {
    en: [
      "Put your phone down and get your cups ready.",
      "Follow the challenge on the TV and build your tower.",
      "Keep it standing until the host checks it.",
    ],
    el: [
      "Αφήστε το κινητό και ετοιμάστε τα ποτήρια σας.",
      "Ακολουθήστε την πρόκληση στην τηλεόραση και χτίστε τον πύργο.",
      "Κρατήστε τον όρθιο μέχρι να τον ελέγξει ο παρουσιαστής.",
    ],
  },
  "comeback-challenge": {
    en: [
      "This one is for eliminated players.",
      "Answer the question on your phone. You get one try.",
      "The first correct answer puts you back in the game.",
    ],
    el: [
      "Αυτό είναι για τους παίκτες που αποκλείστηκαν.",
      "Απαντήστε στην ερώτηση στο κινητό σας. Έχετε μία προσπάθεια.",
      "Η πρώτη σωστή απάντηση σας επιστρέφει στο παιχνίδι.",
    ],
  },
  "mystery-gifts": {
    en: [
      "The host chooses who gets to pick.",
      "If it is you, tap one box on your phone.",
      "The host opens it. It could be a gift or a surprise.",
    ],
    el: [
      "Ο παρουσιαστής επιλέγει ποιος θα διαλέξει.",
      "Αν είστε εσείς, πατήστε ένα κουτί στο κινητό σας.",
      "Ο παρουσιαστής το ανοίγει. Μπορεί να είναι δώρο ή έκπληξη.",
    ],
  },
  "grand-final": {
    en: [
      "The finalists play several stages.",
      "Tap the right answer on your phone. You get one try.",
      "Faster correct answers earn finalists more points.",
    ],
    el: [
      "Οι φιναλίστ παίζουν σε διαδοχικά στάδια.",
      "Πατήστε τη σωστή απάντηση στο κινητό σας. Έχετε μία προσπάθεια.",
      "Όσο πιο γρήγορα απαντούν σωστά οι φιναλίστ, τόσο περισσότεροι βαθμοί.",
    ],
  },
};
