export interface Bilingual { en: string; el: string }
export interface SampleItem {
  category?: Bilingual;
  prompt: Bilingual;
  options?: { en: string[]; el: string[] };
  answer?: Bilingual;
  image?: string;
  hint?: Bilingual;
  taboo?: { en: string[]; el: string[] };
  word?: Bilingual;
  value?: number;
  reward?: Bilingual;
}

export const gameContent: Record<string, SampleItem[]> = {
  "fastest-finger": [
    { category:{en:"Christmas",el:"Χριστούγεννα"},prompt:{en:"Which plant is traditionally hung for a Christmas kiss?",el:"Ποιο φυτό κρεμάμε παραδοσιακά για ένα χριστουγεννιάτικο φιλί;"},options:{en:["Mistletoe","Rosemary","Ivy","Laurel"],el:["Γκι","Δεντρολίβανο","Κισσός","Δάφνη"]},answer:{en:"Mistletoe",el:"Γκι"} },
    { category:{en:"Geography",el:"Γεωγραφία"},prompt:{en:"Which is the largest country by area?",el:"Ποια είναι η μεγαλύτερη χώρα σε έκταση;"},options:{en:["Canada","Russia","China","Brazil"],el:["Καναδάς","Ρωσία","Κίνα","Βραζιλία"]},answer:{en:"Russia",el:"Ρωσία"} },
    { category:{en:"Food",el:"Φαγητό"},prompt:{en:"What is the main ingredient in hummus?",el:"Ποιο είναι το βασικό συστατικό του χούμους;"},options:{en:["Chickpeas","Lentils","Peas","Beans"],el:["Ρεβίθια","Φακές","Αρακάς","Φασόλια"]},answer:{en:"Chickpeas",el:"Ρεβίθια"} },
    { category:{en:"Everyday",el:"Καθημερινότητα"},prompt:{en:"How many sides does a hexagon have?",el:"Πόσες πλευρές έχει ένα εξάγωνο;"},options:{en:["Five","Six","Seven","Eight"],el:["Πέντε","Έξι","Επτά","Οκτώ"]},answer:{en:"Six",el:"Έξι"} },
    { category:{en:"Christmas",el:"Χριστούγεννα"},prompt:{en:"Which reindeer has a red nose?",el:"Ποιος τάρανδος έχει κόκκινη μύτη;"},options:{en:["Comet","Rudolph","Dasher","Blitzen"],el:["Κόμετ","Ρούντολφ","Ντάσερ","Μπλίτσεν"]},answer:{en:"Rudolph",el:"Ρούντολφ"} },
  ],
  "picture-duel": [
    {category:{en:"Country",el:"Χώρα"},prompt:{en:"Name this country",el:"Βρείτε τη χώρα"},image:"🇯🇵",answer:{en:"Japan",el:"Ιαπωνία"}},
    {category:{en:"Food",el:"Φαγητό"},prompt:{en:"Name this food",el:"Βρείτε το φαγητό"},image:"🥙",answer:{en:"Gyro",el:"Γύρος"}},
    {category:{en:"Animal",el:"Ζώο"},prompt:{en:"Name this animal",el:"Βρείτε το ζώο"},image:"🦒",answer:{en:"Giraffe",el:"Καμηλοπάρδαλη"}},
    {category:{en:"Landmark",el:"Αξιοθέατο"},prompt:{en:"Name this landmark",el:"Βρείτε το αξιοθέατο"},image:"🗼",answer:{en:"Eiffel Tower",el:"Πύργος του Άιφελ"}},
    {category:{en:"Everyday",el:"Καθημερινότητα"},prompt:{en:"Name this object",el:"Βρείτε το αντικείμενο"},image:"⌚",answer:{en:"Watch",el:"Ρολόι"}},
  ],
  "who-is-it": [
    {category:{en:"Festive character",el:"Γιορτινός χαρακτήρας"},prompt:{en:"Who is hiding behind this childhood-photo placeholder?",el:"Ποιος κρύβεται πίσω από αυτή την ενδεικτική παιδική φωτογραφία;"},image:"🧒",hint:{en:"This person delivers gifts on Christmas Eve.",el:"Αυτό το πρόσωπο μοιράζει δώρα την παραμονή των Χριστουγέννων."},options:{en:["Santa Claus","The Grinch","A snowman","An elf"],el:["Άγιος Βασίλης","Γκριντς","Χιονάνθρωπος","Ξωτικό"]},answer:{en:"Santa Claus",el:"Άγιος Βασίλης"}},
    {category:{en:"Geography",el:"Γεωγραφία"},prompt:{en:"Who is shown by the landmark clue?",el:"Ποιος συνδέεται με το στοιχείο του αξιοθέατου;"},image:"🗽",hint:{en:"A famous statue welcomes visitors to New York.",el:"Ένα διάσημο άγαλμα καλωσορίζει τους επισκέπτες στη Νέα Υόρκη."},options:{en:["Statue of Liberty","Big Ben","Colosseum","Acropolis"],el:["Άγαλμα της Ελευθερίας","Μπιγκ Μπεν","Κολοσσαίο","Ακρόπολη"]},answer:{en:"Statue of Liberty",el:"Άγαλμα της Ελευθερίας"}},
  ],
  "spin-and-solve": [
    {category:{en:"Christmas phrase",el:"Χριστουγεννιάτικη φράση"},prompt:{en:"Solve the hidden phrase",el:"Βρείτε την κρυφή φράση"},word:{en:"MERRY CHRISTMAS",el:"ΚΑΛΑ ΧΡΙΣΤΟΥΓΕΝΝΑ"},value:100},
    {category:{en:"Food",el:"Φαγητό"},prompt:{en:"Solve the hidden food",el:"Βρείτε το κρυφό φαγητό"},word:{en:"GINGERBREAD",el:"ΜΕΛΟΜΑΚΑΡΟΝΟ"},value:150},
    {category:{en:"Everyday",el:"Καθημερινότητα"},prompt:{en:"Solve the hidden phrase",el:"Βρείτε την κρυφή φράση"},word:{en:"TEAMWORK",el:"ΟΜΑΔΙΚΟΤΗΤΑ"},value:200},
  ],
  "describe-the-word": [
    {category:{en:"Christmas",el:"Χριστούγεννα"},prompt:{en:"Describe the secret word without saying the taboo words.",el:"Περιγράψτε τη μυστική λέξη χωρίς να πείτε τις απαγορευμένες λέξεις."},word:{en:"Snowman",el:"Χιονάνθρωπος"},taboo:{en:["snow","carrot","winter"],el:["χιόνι","καρότο","χειμώνας"]}},
    {category:{en:"Food",el:"Φαγητό"},prompt:{en:"Describe the secret word without saying the taboo words.",el:"Περιγράψτε τη μυστική λέξη χωρίς να πείτε τις απαγορευμένες λέξεις."},word:{en:"Olive",el:"Ελιά"},taboo:{en:["oil","tree","green"],el:["λάδι","δέντρο","πράσινη"]}},
    {category:{en:"Geography",el:"Γεωγραφία"},prompt:{en:"Describe the secret word without saying the taboo words.",el:"Περιγράψτε τη μυστική λέξη χωρίς να πείτε τις απαγορευμένες λέξεις."},word:{en:"Island",el:"Νησί"},taboo:{en:["sea","beach","water"],el:["θάλασσα","παραλία","νερό"]}},
  ],
  "find-it-first": [
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find something red and bring it to the host!",el:"Βρείτε κάτι κόκκινο και φέρτε το στον παρουσιαστή!"}},
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find a coin!",el:"Βρείτε ένα κέρμα!"}},
    {category:{en:"Company challenge",el:"Εταιρική πρόκληση"},prompt:{en:"Find something with a company logo!",el:"Βρείτε κάτι με εταιρικό λογότυπο!"}},
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find an item smaller than your hand!",el:"Βρείτε ένα αντικείμενο μικρότερο από την παλάμη σας!"}},
  ],
  "cup-tower": [
    {category:{en:"Table challenge",el:"Πρόκληση τραπεζιού"},prompt:{en:"Stack 20 cups into a tower before time runs out.",el:"Στοιβάξτε 20 ποτήρια σε πύργο πριν τελειώσει ο χρόνος."},value:20},
    {category:{en:"Table challenge",el:"Πρόκληση τραπεζιού"},prompt:{en:"Build the tallest stable cup tower in 45 seconds.",el:"Φτιάξτε τον ψηλότερο σταθερό πύργο από ποτήρια σε 45 δευτερόλεπτα."},value:30},
  ],
  "comeback-challenge": [
    {category:{en:"Comeback",el:"Επιστροφή"},prompt:{en:"Which ocean is the largest?",el:"Ποιος ωκεανός είναι ο μεγαλύτερος;"},options:{en:["Atlantic","Pacific","Indian","Arctic"],el:["Ατλαντικός","Ειρηνικός","Ινδικός","Αρκτικός"]},answer:{en:"Pacific",el:"Ειρηνικός"}},
    {category:{en:"Comeback",el:"Επιστροφή"},prompt:{en:"What is the capital of Greece?",el:"Ποια είναι η πρωτεύουσα της Ελλάδας;"},options:{en:["Athens","Patras","Thessaloniki","Heraklion"],el:["Αθήνα","Πάτρα","Θεσσαλονίκη","Ηράκλειο"]},answer:{en:"Athens",el:"Αθήνα"}},
  ],
  "mystery-gifts": [
    {category:{en:"Mystery gift",el:"Μυστικό δώρο"},prompt:{en:"Pick a curtain to reveal a surprise!",el:"Επιλέξτε ένα κουτί για να αποκαλύψετε την έκπληξη!"},reward:{en:"Christmas gift box",el:"Χριστουγεννιάτικο κουτί δώρου"}},
    {category:{en:"Mystery gift",el:"Μυστικό δώρο"},prompt:{en:"Pick a curtain to reveal a surprise!",el:"Επιλέξτε ένα κουτί για να αποκαλύψετε την έκπληξη!"},reward:{en:"€50 voucher",el:"Κουπόνι αξίας 50€"}},
    {category:{en:"Mystery gift",el:"Μυστικό δώρο"},prompt:{en:"Pick a curtain to reveal a surprise!",el:"Επιλέξτε ένα κουτί για να αποκαλύψετε την έκπληξη!"},reward:{en:"Second chance",el:"Δεύτερη ευκαιρία"}},
    {category:{en:"Mystery gift",el:"Μυστικό δώρο"},prompt:{en:"Pick a curtain to reveal a surprise!",el:"Επιλέξτε ένα κουτί για να αποκαλύψετε την έκπληξη!"},reward:{en:"Bonus 500 points",el:"Μπόνους 500 βαθμοί"}},
  ],
  "grand-final": [
    {category:{en:"Stage 1 · Speed",el:"Στάδιο 1 · Ταχύτητα"},prompt:{en:"How many days are in a leap year?",el:"Πόσες ημέρες έχει ένα δίσεκτο έτος;"},options:{en:["364","365","366","367"],el:["364","365","366","367"]},answer:{en:"366",el:"366"}},
    {category:{en:"Stage 2 · Memory",el:"Στάδιο 2 · Μνήμη"},prompt:{en:"Remember this sequence: star, bell, tree. Which came second?",el:"Θυμηθείτε τη σειρά: αστέρι, καμπάνα, δέντρο. Ποιο ήταν δεύτερο;"},options:{en:["Star","Bell","Tree","Gift"],el:["Αστέρι","Καμπάνα","Δέντρο","Δώρο"]},answer:{en:"Bell",el:"Καμπάνα"}},
    {category:{en:"Stage 3 · Grand final",el:"Στάδιο 3 · Τελικός"},prompt:{en:"What is the capital of Cyprus?",el:"Ποια είναι η πρωτεύουσα της Κύπρου;"},options:{en:["Limassol","Nicosia","Larnaca","Paphos"],el:["Λεμεσός","Λευκωσία","Λάρνακα","Πάφος"]},answer:{en:"Nicosia",el:"Λευκωσία"}},
  ],
};
