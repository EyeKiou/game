import { describeWords } from "./describeWords";
import { partyContent } from "./partyContent";
import { whoIsIt } from "./whoIsIt";

export interface Bilingual { en: string; el: string }
export interface SampleItem {
  category?: Bilingual;
  prompt: Bilingual;
  options?: { en: string[]; el: string[] };
  /** One picture per option, same order: an emoji or a photo URL. Shared by both languages. */
  optionImages?: string[];
  answer?: Bilingual;
  image?: string;
  hint?: Bilingual;
  taboo?: { en: string[]; el: string[] };
  word?: Bilingual;
  value?: number;
  reward?: Bilingual;
  /** Mystery Gifts: whoever opens this picks another box. */
  again?: boolean;
}

const gift = (en: string, el: string, effect?: Pick<SampleItem, "value" | "again">): SampleItem => ({
  category: { en: "Mystery gift", el: "Μυστικό δώρο" },
  prompt: { en: "Pick a box to reveal a surprise!", el: "Επιλέξτε ένα κουτί για να αποκαλύψετε την έκπληξη!" },
  reward: { en, el },
  ...effect,
});

export const gameContent: Record<string, SampleItem[]> = {
  "fastest-finger": [
    { category:{en:"Christmas",el:"Χριστούγεννα"},prompt:{en:"Which plant is traditionally hung for a Christmas kiss?",el:"Ποιο φυτό κρεμάμε παραδοσιακά για ένα χριστουγεννιάτικο φιλί;"},options:{en:["Mistletoe","Rosemary","Ivy","Laurel"],el:["Γκι","Δεντρολίβανο","Κισσός","Δάφνη"]},answer:{en:"Mistletoe",el:"Γκι"},optionImages:["🌿", "🌱", "🍃", "🍂"] },
    { category:{en:"Geography",el:"Γεωγραφία"},prompt:{en:"Which is the largest country by area?",el:"Ποια είναι η μεγαλύτερη χώρα σε έκταση;"},options:{en:["Canada","Russia","China","Brazil"],el:["Καναδάς","Ρωσία","Κίνα","Βραζιλία"]},answer:{en:"Russia",el:"Ρωσία"},optionImages:["🇨🇦", "🇷🇺", "🇨🇳", "🇧🇷"] },
    { category:{en:"Food",el:"Φαγητό"},prompt:{en:"What is the main ingredient in hummus?",el:"Ποιο είναι το βασικό συστατικό του χούμους;"},options:{en:["Chickpeas","Lentils","Peas","Beans"],el:["Ρεβίθια","Φακές","Αρακάς","Φασόλια"]},answer:{en:"Chickpeas",el:"Ρεβίθια"},optionImages:["🧆", "🍲", "🟢", "🥫"] },
    { category:{en:"Everyday",el:"Καθημερινότητα"},prompt:{en:"How many sides does a hexagon have?",el:"Πόσες πλευρές έχει ένα εξάγωνο;"},options:{en:["Five","Six","Seven","Eight"],el:["Πέντε","Έξι","Επτά","Οκτώ"]},answer:{en:"Six",el:"Έξι"},optionImages:["5️⃣", "6️⃣", "7️⃣", "8️⃣"] },
    { category:{en:"Christmas",el:"Χριστούγεννα"},prompt:{en:"Which reindeer has a red nose?",el:"Ποιος τάρανδος έχει κόκκινη μύτη;"},options:{en:["Comet","Rudolph","Dasher","Blitzen"],el:["Κόμετ","Ρούντολφ","Ντάσερ","Μπλίτσεν"]},answer:{en:"Rudolph",el:"Ρούντολφ"},optionImages:["☄️", "🦌", "💨", "⚡"] },
  ],
  "picture-duel": [
    {category:{en:"Country",el:"Χώρα"},prompt:{en:"Name this country",el:"Βρείτε τη χώρα"},image:"🇯🇵",answer:{en:"Japan",el:"Ιαπωνία"}},
    {category:{en:"Food",el:"Φαγητό"},prompt:{en:"Name this food",el:"Βρείτε το φαγητό"},image:"🥙",answer:{en:"Gyro",el:"Γύρος"}},
    {category:{en:"Animal",el:"Ζώο"},prompt:{en:"Name this animal",el:"Βρείτε το ζώο"},image:"🦒",answer:{en:"Giraffe",el:"Καμηλοπάρδαλη"}},
    {category:{en:"Landmark",el:"Αξιοθέατο"},prompt:{en:"Name this landmark",el:"Βρείτε το αξιοθέατο"},image:"🗼",answer:{en:"Eiffel Tower",el:"Πύργος του Άιφελ"}},
    {category:{en:"Everyday",el:"Καθημερινότητα"},prompt:{en:"Name this object",el:"Βρείτε το αντικείμενο"},image:"⌚",answer:{en:"Watch",el:"Ρολόι"}},
  ],
  "who-is-it": whoIsIt,
  "spin-and-solve": [
    {category:{en:"Christmas phrase",el:"Χριστουγεννιάτικη φράση"},prompt:{en:"Solve the hidden phrase",el:"Βρείτε την κρυφή φράση"},word:{en:"MERRY CHRISTMAS",el:"ΚΑΛΑ ΧΡΙΣΤΟΥΓΕΝΝΑ"},value:100},
    {category:{en:"Food",el:"Φαγητό"},prompt:{en:"Solve the hidden food",el:"Βρείτε το κρυφό φαγητό"},word:{en:"GINGERBREAD",el:"ΜΕΛΟΜΑΚΑΡΟΝΟ"},value:150},
    {category:{en:"Everyday",el:"Καθημερινότητα"},prompt:{en:"Solve the hidden phrase",el:"Βρείτε την κρυφή φράση"},word:{en:"TEAMWORK",el:"ΟΜΑΔΙΚΟΤΗΤΑ"},value:200},
    {category:{en:"Christmas phrase",el:"Χριστουγεννιάτικη φράση"},prompt:{en:"Solve the hidden phrase",el:"Βρείτε την κρυφή φράση"},word:{en:"SILENT NIGHT",el:"ΑΓΙΑ ΝΥΧΤΑ"},value:100},
    {category:{en:"Christmas phrase",el:"Χριστουγεννιάτικη φράση"},prompt:{en:"Solve the hidden phrase",el:"Βρείτε την κρυφή φράση"},word:{en:"SANTA CLAUS",el:"ΑΓΙΟΣ ΒΑΣΙΛΗΣ"},value:100},
    {category:{en:"Christmas song",el:"Χριστουγεννιάτικο τραγούδι"},prompt:{en:"Solve the hidden phrase",el:"Βρείτε την κρυφή φράση"},word:{en:"JINGLE BELLS",el:"ΤΡΙΓΩΝΑ ΚΑΛΑΝΤΑ"},value:100},
    {category:{en:"Work",el:"Δουλειά"},prompt:{en:"Solve the hidden phrase",el:"Βρείτε την κρυφή φράση"},word:{en:"COFFEE BREAK",el:"ΔΙΑΛΕΙΜΜΑ ΓΙΑ ΚΑΦΕ"},value:100},
    {category:{en:"Celebration",el:"Γιορτή"},prompt:{en:"Solve the hidden phrase",el:"Βρείτε την κρυφή φράση"},word:{en:"PARTY TIME",el:"ΩΡΑ ΓΙΑ ΠΑΡΤΙ"},value:100},
    {category:{en:"New Year",el:"Πρωτοχρονιά"},prompt:{en:"Solve the hidden phrase",el:"Βρείτε την κρυφή φράση"},word:{en:"HAPPY NEW YEAR",el:"ΚΑΛΗ ΧΡΟΝΙΑ"},value:100},
  ],
  "describe-the-word": describeWords,
  "find-it-first": [
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find something red and bring it to the host!",el:"Βρείτε κάτι κόκκινο και φέρτε το στον παρουσιαστή!"}},
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find a coin!",el:"Βρείτε ένα κέρμα!"}},
    {category:{en:"Company challenge",el:"Εταιρική πρόκληση"},prompt:{en:"Find something with a company logo!",el:"Βρείτε κάτι με εταιρικό λογότυπο!"}},
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find something shiny!",el:"Βρείτε κάτι που γυαλίζει!"}},
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find something that makes a sound!",el:"Βρείτε κάτι που κάνει ήχο!"}},
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find something round!",el:"Βρείτε κάτι στρογγυλό!"}},
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find something older than you!",el:"Βρείτε κάτι πιο παλιό από εσάς!"}},
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find something with a number on it!",el:"Βρείτε κάτι που έχει πάνω έναν αριθμό!"}},
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find something soft!",el:"Βρείτε κάτι μαλακό!"}},
    {category:{en:"Room challenge",el:"Πρόκληση χώρου"},prompt:{en:"Find something made of wood!",el:"Βρείτε κάτι ξύλινο!"}},
  ],
  "cup-tower": [
    {category:{en:"Table challenge",el:"Πρόκληση τραπεζιού"},prompt:{en:"Stack 20 cups into a tower before time runs out.",el:"Στοιβάξτε 20 ποτήρια σε πύργο πριν τελειώσει ο χρόνος."},value:20},
    {category:{en:"Table challenge",el:"Πρόκληση τραπεζιού"},prompt:{en:"Build the tallest stable cup tower before time runs out.",el:"Φτιάξτε τον ψηλότερο σταθερό πύργο από ποτήρια πριν τελειώσει ο χρόνος."},value:30},
  ],
  ...partyContent,
  "comeback-challenge": [
    {category:{en:"Comeback",el:"Επιστροφή"},prompt:{en:"Which ocean is the largest?",el:"Ποιος ωκεανός είναι ο μεγαλύτερος;"},options:{en:["Atlantic","Pacific","Indian","Arctic"],el:["Ατλαντικός","Ειρηνικός","Ινδικός","Αρκτικός"]},answer:{en:"Pacific",el:"Ειρηνικός"},optionImages:["🌊", "🌏", "🌴", "🧊"]},
    {category:{en:"Comeback",el:"Επιστροφή"},prompt:{en:"What is the capital of Greece?",el:"Ποια είναι η πρωτεύουσα της Ελλάδας;"},options:{en:["Athens","Patras","Thessaloniki","Heraklion"],el:["Αθήνα","Πάτρα","Θεσσαλονίκη","Ηράκλειο"]},answer:{en:"Athens",el:"Αθήνα"},optionImages:["🏛️", "⚓", "🌉", "🏝️"]},
  ],
  "mystery-gifts": [
    gift("Christmas gift box","Χριστουγεννιάτικο κουτί δώρου"),
    gift("€50 voucher","Κουπόνι αξίας 50€"),
    gift("Second chance: pick again!","Δεύτερη ευκαιρία: διαλέξτε ξανά!",{again:true}),
    gift("Bonus 100 points","Μπόνους 100 βαθμοί",{value:100}),
    gift("Sing a Christmas song","Τραγουδήστε ένα χριστουγεννιάτικο τραγούδι"),
    gift("Everyone applauds you!","Όλοι σας χειροκροτούν!"),
  ],
  "grand-final": [
    {category:{en:"Stage 1",el:"Στάδιο 1"},prompt:{en:"How many days are in a leap year?",el:"Πόσες ημέρες έχει ένα δίσεκτο έτος;"},options:{en:["364", "365", "366", "367"],el:["364", "365", "366", "367"]},answer:{en:"366",el:"366"}},
    {category:{en:"Stage 2",el:"Στάδιο 2"},prompt:{en:"Which planet is closest to the Sun?",el:"Ποιος πλανήτης είναι πιο κοντά στον Ήλιο;"},options:{en:["Venus", "Mercury", "Mars", "Earth"],el:["Αφροδίτη", "Ερμής", "Άρης", "Γη"]},answer:{en:"Mercury",el:"Ερμής"}},
    {category:{en:"Stage 3",el:"Στάδιο 3"},prompt:{en:"How many strings does a violin have?",el:"Πόσες χορδές έχει ένα βιολί;"},options:{en:["Four", "Five", "Six", "Eight"],el:["Τέσσερις", "Πέντε", "Έξι", "Οκτώ"]},answer:{en:"Four",el:"Τέσσερις"}},
    {category:{en:"Stage 4",el:"Στάδιο 4"},prompt:{en:"What is the capital of Australia?",el:"Ποια είναι η πρωτεύουσα της Αυστραλίας;"},options:{en:["Sydney", "Melbourne", "Perth", "Canberra"],el:["Σίδνεϊ", "Μελβούρνη", "Περθ", "Καμπέρα"]},answer:{en:"Canberra",el:"Καμπέρα"}},
    {category:{en:"Final stage · Double points",el:"Τελικό στάδιο · Διπλοί βαθμοί"},prompt:{en:"In which year did Cyprus join the European Union?",el:"Ποια χρονιά μπήκε η Κύπρος στην Ευρωπαϊκή Ένωση;"},options:{en:["2001", "2004", "2007", "2008"],el:["2001", "2004", "2007", "2008"]},answer:{en:"2004",el:"2004"}},
  ],
};
