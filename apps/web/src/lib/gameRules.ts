import type { Language } from "@gameon/types";

/** Three short steps per game, shown to players before the round starts. */
export const gameRules: Record<string, Record<Language, string[]>> = {
  "fastest-finger": {
    en: [
      "A question appears on your phone.",
      "Tap the right answer. You get one try.",
      "Every contestant who is right scores. Faster answers earn more points.",
    ],
    el: [
      "Μια ερώτηση εμφανίζεται στο κινητό σας.",
      "Πατήστε τη σωστή απάντηση. Έχετε μία προσπάθεια.",
      "Κάθε διαγωνιζόμενος που απαντά σωστά παίρνει βαθμούς. Όσο πιο γρήγορα, τόσο περισσότερους.",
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
      "Tap letters to uncover it. A wrong letter makes you wait 5 seconds.",
      "Each letter you find earns points. Complete the phrase to win it.",
    ],
    el: [
      "Μια φράση είναι κρυμμένη στην τηλεόραση.",
      "Πατήστε γράμματα για να αποκαλυφθεί. Μετά από λάθος περιμένετε 5 δευτερόλεπτα.",
      "Κάθε γράμμα που βρίσκετε δίνει βαθμούς. Συμπληρώστε τη φράση για να κερδίσετε.",
    ],
  },
  "describe-the-word": {
    en: [
      "One player gets a secret word on their phone.",
      "They describe it out loud without the forbidden words.",
      "Teammates guess out loud. Every word before the buzzer earns the team 20 points each.",
    ],
    el: [
      "Ένας παίκτης βλέπει μια μυστική λέξη στο κινητό του.",
      "Την περιγράφει δυνατά χωρίς τις απαγορευμένες λέξεις.",
      "Η ομάδα μαντεύει δυνατά. Κάθε λέξη πριν το τέλος δίνει 20 βαθμούς σε κάθε παίκτη της.",
    ],
  },
  "find-it-first": {
    en: [
      "The TV shows something to find in the room.",
      "Put your phone down and go look for it.",
      "The first to bring it to the host earns 100 points.",
    ],
    el: [
      "Η τηλεόραση δείχνει τι πρέπει να βρείτε στον χώρο.",
      "Αφήστε το κινητό και ψάξτε το.",
      "Όποιος το φέρει πρώτος στον παρουσιαστή παίρνει 100 βαθμούς.",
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
  "balloon-burst": {
    en: [
      "Everyone gets the same balloon and a pump.",
      "Pump until your balloon reaches the marker.",
      "First to the marker wins. No need to burst it.",
    ],
    el: [
      "Όλοι παίρνουν ίδιο μπαλόνι και μια τρόμπα.",
      "Φουσκώστε το μπαλόνι μέχρι να φτάσει στο σημάδι.",
      "Κερδίζει ο πρώτος. Δεν χρειάζεται να σκάσει.",
    ],
  },
  "balloon-battle": {
    en: [
      "Tie a balloon to your ankle.",
      "Pop the others and protect your own. If yours pops, you are out.",
      "No pushing, kicking or grabbing. Last balloon wins.",
    ],
    el: [
      "Δέστε ένα μπαλόνι στον αστράγαλό σας.",
      "Σκάστε των άλλων και προστατέψτε το δικό σας. Αν σκάσει, βγαίνετε.",
      "Όχι σπρωξιές, κλωτσιές ή τραβήγματα. Το τελευταίο μπαλόνι κερδίζει.",
    ],
  },
  "cup-balance-battle": {
    en: [
      "Balance an empty plastic cup on your head. No hands.",
      "Do what the TV says. A new instruction can come at any time.",
      "Drop the cup and you are out. Last player wins.",
    ],
    el: [
      "Ισορροπήστε ένα άδειο πλαστικό ποτήρι στο κεφάλι, χωρίς χέρια.",
      "Κάντε ό,τι λέει η τηλεόραση. Νέα οδηγία μπορεί να έρθει ανά πάσα στιγμή.",
      "Αν πέσει το ποτήρι, βγαίνετε. Ο τελευταίος κερδίζει.",
    ],
  },
  "toilet-paper-race": {
    en: [
      "Everyone gets the same roll of toilet paper.",
      "Unroll it to the very end as fast as you can.",
      "Keep it in one piece. First to finish wins.",
    ],
    el: [
      "Όλοι παίρνουν ίδιο ρολό χαρτί υγείας.",
      "Ξετυλίξτε το ως το τέλος όσο πιο γρήγορα μπορείτε.",
      "Μην το σκίσετε. Κερδίζει όποιος τελειώσει πρώτος.",
    ],
  },
  "ping-pong-football": {
    en: [
      "Take a straw and your side of the table.",
      "Blow the ball into the other goal. Hands off the ball.",
      "First to three goals wins.",
    ],
    el: [
      "Πάρτε ένα καλαμάκι και τη θέση σας στο τραπέζι.",
      "Φυσήξτε το μπαλάκι στο αντίπαλο τέρμα. Μην το αγγίζετε.",
      "Κερδίζει όποιος βάλει πρώτος τρία γκολ.",
    ],
  },
  "plate-wind": {
    en: [
      "Take a plate and stand behind your ball.",
      "Fan the plate to blow the ball towards your target.",
      "No touching the ball. First to the target wins.",
    ],
    el: [
      "Πάρτε ένα πιάτο και σταθείτε πίσω από το μπαλάκι σας.",
      "Κάντε αέρα με το πιάτο και σπρώξτε το ως τον στόχο.",
      "Μην το αγγίζετε. Κερδίζει ο πρώτος στον στόχο.",
    ],
  },
  "waist-pendulum": {
    en: [
      "Put on the belt with the ball hanging in front.",
      "Move your hips to swing the ball into your cups.",
      "No hands. First to knock down all ten wins.",
    ],
    el: [
      "Φορέστε τη ζώνη με την μπάλα να κρέμεται μπροστά.",
      "Κουνήστε τη μέση σας για να χτυπήσει η μπάλα τα ποτήρια.",
      "Χωρίς χέρια. Κερδίζει όποιος ρίξει πρώτος και τα δέκα.",
    ],
  },
  "shake-the-box": {
    en: [
      "Strap on the box with eight balls inside.",
      "Jump and shake until every ball falls out.",
      "No hands. First empty box wins.",
    ],
    el: [
      "Φορέστε στη μέση το κουτί με τα οκτώ μπαλάκια.",
      "Πηδήξτε και κουνηθείτε μέχρι να πέσουν όλα.",
      "Χωρίς χέρια. Κερδίζει το πρώτο άδειο κουτί.",
    ],
  },
  "candy-cane-fishing": {
    en: [
      "Put on the belt with the hanging hook.",
      "Hook the candy canes and move them to the other cup, one by one.",
      "No hands. First to move all five wins.",
    ],
    el: [
      "Φορέστε τη ζώνη με τον κρεμαστό γάντζο.",
      "Πιάστε τα μπαστουνάκια και μεταφέρετέ τα ένα ένα στο άλλο ποτήρι.",
      "Χωρίς χέρια. Κερδίζει όποιος μεταφέρει πρώτος και τα πέντε.",
    ],
  },
  "elephant-bowling": {
    en: [
      "Put on the headband with the elephant trunk.",
      "Swing your head so the ball hits your cups.",
      "No hands. First to knock down all ten wins.",
    ],
    el: [
      "Φορέστε την κορδέλα με την προβοσκίδα.",
      "Κουνήστε το κεφάλι για να χτυπήσει η μπάλα τα ποτήρια.",
      "Χωρίς χέρια. Κερδίζει όποιος ρίξει πρώτος και τα δέκα.",
    ],
  },
  "bottle-flip": {
    en: [
      "Take your bottle and stand at the table.",
      "Flip it in the air so it lands upright.",
      "Keep trying. First to three landed flips wins.",
    ],
    el: [
      "Πάρτε το μπουκάλι σας και σταθείτε στο τραπέζι.",
      "Πετάξτε το στον αέρα ώστε να σταθεί όρθιο.",
      "Συνεχίστε. Κερδίζει όποιος πετύχει πρώτος τρεις ρίψεις.",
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
      "Faster correct answers earn more points. The last stage counts double.",
    ],
    el: [
      "Οι φιναλίστ παίζουν σε διαδοχικά στάδια.",
      "Πατήστε τη σωστή απάντηση στο κινητό σας. Έχετε μία προσπάθεια.",
      "Όσο πιο γρήγορη η σωστή απάντηση, τόσο περισσότεροι βαθμοί. Το τελευταίο στάδιο μετράει διπλά.",
    ],
  },
};
