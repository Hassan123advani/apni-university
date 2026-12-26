/** What one lesson looks like. `en` and `ur` are the spoken words; "|" splits them into steps, and step n of the picture plays with part n. */
export type Step = Record<string, unknown>;
export type Scene = { k: string; h: string; en: string; ur: string; steps?: Step[]; [key: string]: unknown };
export type Lesson = { id: string; pic: string; scenes: Scene[] };
export type Timing = { length: number; scenes: number[][] };
export type Now = { scene: number; step: number; since: number };

const V: Record<string, string> = { "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऑ": "o", "ऋ": "ri" };
const M: Record<string, string> = { "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "oo", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o", "ृ": "ri", "ॅ": "e" };
const C: Record<string, string> = { "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n", "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n", "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "w", "श": "sh", "ष": "sh", "स": "s", "ह": "h" };
const N: Record<string, string> = { "क": "q", "ख": "kh", "ग": "gh", "ज": "z", "ड": "r", "ढ": "rh", "फ": "f", "य": "y" };
const WORDS: Record<string, string> = { "ताक़तवर": "taqatwar", "पीछे": "peeche", "मेहनत": "mehnat", "सेहतमंद": "sehatmand", "ज़बरदस्ती": "zabardasti", "क़ुदरत": "qudrat", "मक़सद": "maqsad", "साइड": "side", "लाइन": "line", "लाइनें": "lines", "बोर्ड": "board", "मुसलसल": "musalsal", "शुरूआत": "shuruaat", "नंबर": "number", "मिनट": "minute", "मतलब": "matlab", "मिलकर": "milkar", "देखकर": "dekhkar", "वाक़ई": "waqai", "हुआ": "hua", "हुए": "hue", "हुई": "hui", "कई": "kai", "ज़िंदगी": "zindagi", "महँगी": "mehngi", "महँगा": "mehnga", "जगहें": "jagahein", "जगहों": "jagahon", "बायाँ": "baayan", "दायाँ": "daayan", "बाएँ": "baayen", "दाएँ": "daayen", "बाईं": "baayin", "दाईं": "daayin", "चूँकि": "chunke", "बल्कि": "balke", "पेड़": "ped", "है": "hai", "हैं": "hain", "में": "mein", "नहीं": "nahi", "यह": "yeh", "वह": "woh", "ये": "yeh", "वो": "woh", "और": "aur", "का": "ka", "की": "ki", "के": "ke", "को": "ko", "से": "se", "पर": "par", "एक": "aik", "हम": "hum", "मैं": "main", "भी": "bhi", "तो": "to", "ही": "hi", "क्या": "kya", "क्यों": "kyun", "कि": "ke", "न": "na", "ना": "na", "तक": "tak", "अब": "ab", "जब": "jab", "तब": "tab", "सब": "sab", "कहते": "kehte", "रहता": "rehta", "रहती": "rehti", "पहला": "pehla", "पहले": "pehle", "पहली": "pehli", "जगह": "jagah", "तरह": "tarah", "वजह": "wajah", "शुरू": "shuru", "सही": "sahi", "कुछ": "kuch", "अच्छा": "acha", "छोटा": "chota", "छोटे": "chote", "छोटी": "choti", "कोई": "koi", "भाई": "bhai", "बेहतर": "behtar", "क्योंकि": "kyunke", "इस": "is", "उस": "us", "इसे": "isay", "उसे": "usay", "वाला": "wala", "वाले": "wale", "वाली": "wali", "आता": "aata", "दो": "do", "छह": "chhe", "या": "ya", "जो": "jo", "हो": "ho", "यानी": "yani", "यहाँ": "yahan", "वहाँ": "wahan", "जहाँ": "jahan", "कहाँ": "kahan", "अगर": "agar", "मगर": "magar", "फिर": "phir", "बहुत": "bohat", "हमेशा": "hamesha", "ज़्यादा": "zyada", "दफ़ा": "dafa", "सवाल": "sawal", "जवाब": "jawab", "हाँ": "haan", "लेता": "leta", "अहम": "aham", "रहे": "rahe", "रहा": "raha", "रही": "rahi", "दोनों": "dono" };
function word(w: string): string {
  const known = WORDS[w] || WORDS[w.normalize("NFC")]; if (known) return known;
  if (/..कर$/.test(w)) return word(w.slice(0, -2)) + "kar"; // bankar, parhkar
  const s = [...w.normalize("NFD")]; let out = ""; const units: { c: string; v: string; long?: boolean }[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (C[ch]) { let c = C[ch]; if (s[i + 1] === "़") { c = N[ch] || c; i++; } if (s[i + 1] === "्") { units.push({ c, v: "" }); i++; } else if (M[s[i + 1]]) { units.push({ c, v: M[s[i + 1]], long: s[i + 1] === "ी" }); i++; } else units.push({ c, v: "*" }); }
    else if (V[ch]) units.push({ c: "", v: V[ch] });
    else if ((ch === "ं" || ch === "ँ") && units.length) units[units.length - 1].v += "~";
  }
  let spoken = false; // was the vowel before this one spoken?
  units.forEach((u, i) => { // the silent "a": gone at the end, and between a spoken vowel and a full vowel
    const next = units[i + 1], nasal = u.v.endsWith("~"), short = u.v.startsWith("*"); let v = u.v.replace("~", "");
    if (short) v = !nasal && (next ? i > 0 && spoken && /^[aeiou]/.test(next.v) : units.length > 1) ? "" : "a";
    if (short && v === "a" && next?.c === "h" && next.v === "*" && units[i + 2]) v = "e"; // kehta, pehla, shehar
    if (!u.c && i) v = v === "e" ? "ye" : v === "ee" ? "yi" : v; // gaye, liye, gayi
    if (u.long && next) v = "ee"; // neela, cheezon
    if (nasal && !next && v === "e") v = "ei"; // karein, cheezein
    if (next && i === units.length - 2 && next.v === "*") v = ({ a: short ? "a" : "aa", i: u.v === "i" && u.long ? "ee" : v } as Record<string, string>)[v] ?? v; // baat, naam, cheez
    spoken = v !== ""; out += u.c + v + (nasal ? /^[bpm]/.test(next?.c || "") ? "m" : "n" : "");
  });
  return out;
}
/** Shows the Urdu narration (stored in Devanagari for the voice) in Roman Urdu letters. */
export const roman = (t: string) => t.replace(/[\u0900-\u0963\u0970-\u097f]+/g, word).replace(/।/g, ".").replace(/(^|[.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase());
/** The voice needs "H T M L"; the reader gets "HTML". */
const short = (t: string) => t.replace(/\b[A-Z](?: [A-Z]\b)+/g, m => m.replace(/ /g, "").replace(/^A(?=DBMS$|DFA$)/, "A ").replace("TCPIP", "TCP/IP").replace(/^([IPSF])AAS$/, "$1aaS")).replace(/\bc d\b/g, "cd").replace(/\bp w d\b/g, "pwd").replace(/\bL s\b/g, "ls").replace(/\bjava c\b/g, "javac");
export const caption = (t: string, lang: string) => short(lang === "ur" ? roman(t) : t);
