import { LANGUAGES } from "@/lib/entries";
const x = LANGUAGES.map((l) => (l.label ? l.label : "x"));
console.log(x);
