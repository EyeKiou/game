import type { SampleItem } from "./content";

/**
 * Party Arena: one disguise per colleague, with three other colleagues as wrong answers.
 * Pictures are in apps/web/public/games/who-is-it. Their names are random on purpose,
 * so a player who looks at the picture link cannot read the answer from it.
 */
const guess=(file:string,en:string,el:string,optionsEn:string[],optionsEl:string[]):SampleItem=>({
  category:{en:"Party Arena",el:"Party Arena"},
  prompt:{en:"Who is hiding behind this disguise?",el:"Ποιος κρύβεται πίσω από αυτή τη μεταμφίεση;"},
  image:`/games/who-is-it/${file}`,
  options:{en:optionsEn,el:optionsEl},
  answer:{en,el},
});

export const whoIsIt: SampleItem[] = [
  guess("11efc9097b.webp","Christina","Χριστίνα",["Rafaella","Christina","Stelios","Vasiliki"],["Ραφαέλλα","Χριστίνα","Στέλιος","Βασιλική"]),
  guess("9f6ad2c18f.webp","Anisha","Ανίσα",["Nicolas","Mark Young","Iacovos","Anisha"],["Νικόλας","Μαρκ Γιανγκ","Ιάκωβος","Ανίσα"]),
  guess("82fe474613.webp","Nicolas","Νικόλας",["Wahed","George Mavromatis","Nicolas","Maria Savva"],["Ουάχεντ","Γιώργος Μαυρομμάτης","Νικόλας","Μαρία Σάββα"]),
  guess("c99b9dca27.webp","Mark Young","Μαρκ Γιανγκ",["Mark Young","Aliki","Christina","Marios"],["Μαρκ Γιανγκ","Αλίκη","Χριστίνα","Μάριος"]),
  guess("d65a155c8c.webp","Iacovos","Ιάκωβος",["Iacovos","Rafaella","Maria Savva","Fedros"],["Ιάκωβος","Ραφαέλλα","Μαρία Σάββα","Φαίδρος"]),
  guess("ac8e8aa581.webp","Vasiliki","Βασιλική",["Niki","Wahed","Pawan","Vasiliki"],["Νίκη","Ουάχεντ","Πάουαν","Βασιλική"]),
  guess("b77f7d5f65.webp","Marios","Μάριος",["Fedros","Anastasia","Stelios","Marios"],["Φαίδρος","Αναστασία","Στέλιος","Μάριος"]),
  guess("522c506c21.webp","George Kleftis","Γιώργος Κλέφτης",["Iacovos","George Mavromatis","George Kleftis","Christina"],["Ιάκωβος","Γιώργος Μαυρομμάτης","Γιώργος Κλέφτης","Χριστίνα"]),
  guess("195fa7ba26.webp","Rafaella","Ραφαέλλα",["Maria Agapiou","Theodora","Niki","Rafaella"],["Μαρία Αγαπίου","Θεοδώρα","Νίκη","Ραφαέλλα"]),
  guess("eb50573f96.webp","Maria Savva","Μαρία Σάββα",["Iacovos","Maria Savva","Aliki","George Kleftis"],["Ιάκωβος","Μαρία Σάββα","Αλίκη","Γιώργος Κλέφτης"]),
  guess("105b6b2d58.webp","Manos","Μάνος",["Nicolas","Rafaella","Manos","Andri"],["Νικόλας","Ραφαέλλα","Μάνος","Άντρη"]),
  guess("aa92ed4fc3.webp","Theodora","Θεοδώρα",["Theodora","Nicolas","Mark Young","Manos"],["Θεοδώρα","Νικόλας","Μαρκ Γιανγκ","Μάνος"]),
  guess("c84b8803e6.webp","Pawan","Πάουαν",["George Kleftis","Pawan","Andri","Christina"],["Γιώργος Κλέφτης","Πάουαν","Άντρη","Χριστίνα"]),
  guess("cea68644ac.webp","Fedros","Φαίδρος",["Mark Young","Theodoros","Fedros","Theodora"],["Μαρκ Γιανγκ","Θεόδωρος","Φαίδρος","Θεοδώρα"]),
  guess("34aa7c55a4.webp","Aliki","Αλίκη",["Theodora","Aliki","Pawan","Anastasia"],["Θεοδώρα","Αλίκη","Πάουαν","Αναστασία"]),
  guess("b29e73176f.webp","Stelios","Στέλιος",["Stelios","Aliki","Anisha","Theodoros"],["Στέλιος","Αλίκη","Ανίσα","Θεόδωρος"]),
  guess("2233816707.webp","Anastasia","Αναστασία",["Maria Agapiou","Vasiliki","Anastasia","Stelios"],["Μαρία Αγαπίου","Βασιλική","Αναστασία","Στέλιος"]),
  guess("c19fbcb267.webp","Niki","Νίκη",["Maria Agapiou","Niki","George Mavromatis","Theodoros"],["Μαρία Αγαπίου","Νίκη","Γιώργος Μαυρομμάτης","Θεόδωρος"]),
  guess("52dddeb795.webp","Wahed","Ουάχεντ",["Wahed","Andri","Vasiliki","Niki"],["Ουάχεντ","Άντρη","Βασιλική","Νίκη"]),
  guess("7d0d66460a.webp","George Mavromatis","Γιώργος Μαυρομμάτης",["George Kleftis","George Mavromatis","Anastasia","Anisha"],["Γιώργος Κλέφτης","Γιώργος Μαυρομμάτης","Αναστασία","Ανίσα"]),
  guess("1a6277b9f8.webp","Theodoros","Θεόδωρος",["Theodoros","Manos","Marios","Fedros"],["Θεόδωρος","Μάνος","Μάριος","Φαίδρος"]),
  guess("d3b0396a24.webp","Andri","Άντρη",["Marios","Maria Savva","Andri","Pawan"],["Μάριος","Μαρία Σάββα","Άντρη","Πάουαν"]),
  guess("8419901681.webp","Maria Agapiou","Μαρία Αγαπίου",["Manos","Anisha","Wahed","Maria Agapiou"],["Μάνος","Ανίσα","Ουάχεντ","Μαρία Αγαπίου"]),
];
