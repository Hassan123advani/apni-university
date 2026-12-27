// What a student says or types beside a book: "page 45", "safha number 45 kholo", "صفحہ ۴۵", "अगला पेज", "exercise 3.2 ka question 5".
// Simple orders are done at once, without asking the AI. Everything else is a question for the tutor.
export type Command =
  | { do: "page"; page: number; ask: boolean } // `ask`: there is also a question about that page
  | { do: "move"; by: number } | { do: "edge"; at: "first" | "last" } | { do: "zoom"; by: number } | { do: "contents" }
  | { do: "chapter"; chapter: number } | { do: "find"; what: string; chapter: number };

const PAGE = "pages?|pg|p|saf(?:h|f)?(?:a|ah|e|ha|he)|safah|warq|sheet|صفح(?:ہ|ه|ے|و|ات|ا)|پیج|پيج|पेज|पृष्ठ|सफ़ा|सफा|सफ़े|सफे|पन्ना|पन्ने";
const NUM = "number|numbers|no|nambar|nmbr|nomber|num|نمبر|नंबर|नम्बर|नम्बर";
const CHAPTER = "chapters?|chap|ch|units?|sabaq|sabak|baab|bab|باب|سبق|یونٹ|یونیٹ|چیپٹر|चैप्टर|यूनिट|अध्याय|पाठ|सबक";
const PLACES: [string, string][] = [["Exercise", "exercises?|ex|mashq|mashk|مشق|ایکسرسائز|एक्सरसाइज|अभ्यास|मश्क"], ["Question", "questions?|que|q|sawal(?:aat|at)?|suwal|سوال(?:ات)?|सवाल|प्रश्न"], ["Numerical", "numericals?|نیومیریکل|न्यूमेरिकल"], ["Problem", "problems?|پرابلم|प्रॉब्लम"], ["Example", "examples?|misaal|misal|مثال|मिसाल|उदाहरण"], ["Figure", "figures?|fig|shakal|شکل|चित्र|आकृति"], ["Table", "tables?|جدول|ٹیبل|तालिका|टेबल"], ["Activity", "activity|activities|sargarmi|سرگرمی|गतिविधि"]];
// Words that only say "please open it".
const FILL = new Set("open kholo kholen khol kholna kholdo kholein khul khule khulja jao ja jaen chalo chalen chal le lejao lekar do de dedo dein den dena dikhao dikha dikhado dikhaen dekhao dekhna dekho dhoondo dhundo dhoond dhund dhoondh find search show me go to goto take the a an please plz pls zara ab mujhe mujhay humein par pe per ko ka ki ke kay wala wali wale is yeh ye us at on of in book kitab mein main may se hai karo kar kardo karein karen karna number no nambar and aur turn bhi ji haan ok okay jaldi bolo batao کھولو کھولیں کھول کھولنا کھولدو دو دیں دے جاؤ جائیں جا چلو چلیں لے دکھاؤ دکھائیں دکھا دکھاو ڈھونڈو ڈھونڈیں ڈھونڈ تلاش کرو کریں کر کرنا پر پہ کو کا کی کے والا والی والے مجھے ہمیں میں سے ہے یہ وہ اس کتاب نمبر اور ذرا اب براہ مہربانی خولو کوليو खोलो खोलें खोल खोलना दो दें दे जाओ जाएं जा चलो चलें ले दिखाओ दिखाएं दिखा ढूंढो ढूँढो ढूंढें खोजो करो करें कर पर पे को का की के वाला वाली वाले मुझे हमें में से है यह ये किताब नंबर नम्बर और ज़रा जरा अब कृपया प्लीज".split(" "));
const ASKS = /\b(solve|solution|hal|answer|jawab|jawaab|explain|explanation|samjh\w*|samja\w*|why|how|what|kya|kyun|kyu|kaise|kese|matlab|meaning|translate|tarjuma|summary|khulasa|likh\w*|write|quiz|test|notes|define|tareef|prove|sabit|check|batao|find (?:the|its|his|her|value|out|x|y))\b|حل|جواب|سمجھ|کیوں|کیسے|کیا|مطلب|ترجمہ|خلاصہ|لکھ|تعریف|ثابت|हल|जवाब|उत्तर|समझ|क्यों|कैसे|क्या|मतलब|अनुवाद|सारांश|लिख|परिभाषा|साबित/i;
const SEEK = "find|search|locate|look for|where is|where are|dhoond(?:o|ho|hna|na|kar|dho)?|dhund(?:o|ho|hna|na)?|dhundo|talash|kahan|kahaan|kidhar|ڈھونڈو|ڈھونڈیں|ڈھونڈ|تلاش|کہاں|کدھر|ढूंढो|ढूँढो|ढूंढें|ढूंढ|खोजो|खोज|कहाँ|कहां";
/** The student wants an answer, and not only another page. */
export const wantsAnswer = (said: string) => ASKS.test(plain(said));
const MOVES: [RegExp, Command][] = [
  [/^(next|agla|agli|agle|aage|agay|aagay|اگلا|اگلی|اگلے|آگے|अगला|अगली|अगले|आगे|اڳيون)$/, { do: "move", by: 1 }], [/^(previous|prev|back|pichla|pichli|pichle|pichhla|peeche|pichay|peechay|wapas|wapis|پچھلا|پچھلی|پچھلے|پیچھے|واپس|पिछला|पिछली|पिछले|पीछे|वापस|پويون)$/, { do: "move", by: -1 }],
  [/^(first|pehla|pehle|pahla|shuru|start|پہلا|پہلے|شروع|पहला|पहले|शुरू)$/, { do: "edge", at: "first" }], [/^(last|akhri|aakhri|akhir|end|آخری|آخر|आखिरी|आख़िरी|अंतिम)$/, { do: "edge", at: "last" }],
  [/^(zoom in|zoom|bara|bada|barha|bigger|larger|بڑا|بڑھا|बड़ा|बड़ी)$/, { do: "zoom", by: 1 }], [/^(zoom out|chota|chhota|smaller|چھوٹا|छोटा|छोटी)$/, { do: "zoom", by: -1 }],
  [/^(contents|content|table of contents|index|fehrist|fehrisat|فہرست|सूची|विषय सूची|फेहरिस्त)$/, { do: "contents" }],
];
const COUNT: Record<string, number> = {}; // "third chapter", "teesra sabaq", "باب دوم"
["one first pehla pehle ek 1st ایک پہلا پہلے اول एक पहला पहले", "two second doosra dusra doosray do 2nd دو دوسرا دوسرے دوم दो दूसरा", "three third teesra tesra teen 3rd تین تیسرا تیسرے سوم तीन तीसरा", "four fourth chautha chotha chaar char 4th چار چوتھا چوتھے چہارم चार चौथा", "five fifth paanchwa panchwa paanch panch 5th پانچ پانچواں پانچویں पांच पाँच पांचवा पाँचवाँ", "six sixth chhata chata chhe che 6th چھ چھٹا چھٹے छह छठा", "seven seventh satwa saatwa saat sat 7th سات ساتواں सात सातवां", "eight eighth aathwa athwa aath ath 8th آٹھ آٹھواں आठ आठवां", "nine ninth nowa nau no 9th نو نواں नौ नौवां", "ten tenth daswa das dus 10th دس دسواں दस दसवां", "eleven eleventh gyarah gyarwa 11th گیارہ گیارہواں ग्यारह", "twelve twelfth barah barwa 12th بارہ بارہواں बारह"].forEach((w, i) => { for (const x of w.split(" ")) COUNT[x] ??= i + 1; });

/** One spelling for the digits of every script, and no punctuation at the ends of words. */
export const plain = (text: string) => text.toLowerCase().replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0)).replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966))
  .replace(/[\u200b-\u200f\u064b-\u0652]/g, "").replace(/(\d)\s*(?:point|پوائنٹ|اعشاریہ|पॉइंट)\s*(\d)/g, "$1.$2").replace(/[^\p{L}\p{M}\p{N}.\s]+/gu, " ").replace(/\.(?!\d)/g, " ").replace(/\s+/g, " ").trim();
const B = "(?<![\\p{L}\\p{M}\\p{N}])", E = "(?![\\p{L}\\p{M}\\p{N}])", rx = (s: string) => new RegExp(s, "u");
const left = (t: string) => t.split(" ").filter(w => w && !FILL.has(w)).join(" ");

export function readCommand(said: string): Command | null {
  const t = plain(said); if (!t || t.length > 160) return null;
  if (/^\d{1,4}$/.test(t)) return { do: "page", page: +t, ask: false };
  const bare = left(t.replace(new RegExp(`${B}(?:${PAGE})${E}`, "gu"), " ").replace(/\s+/g, " ").trim()), move = MOVES.find(([r]) => r.test(bare) || r.test(t)); if (move) return move[1];
  const page = rx(`${B}(?:${PAGE})${E}\\s*(?:${B}(?:${NUM})${E}\\s*)?(\\d{1,4})(?![\\d.])`).exec(t) || rx(`(?<![\\d.])(\\d{1,4})\\s*(?:${B}(?:${NUM})${E}\\s*)?${B}(?:${PAGE})${E}`).exec(t);
  if (page) return { do: "page", page: +page[1], ask: !!left(t.replace(page[0], " ")) };
  const places = PLACES.flatMap(([name, words]) => { const m = rx(`${B}(?:${words})${E}\\s*(?:${B}(?:${NUM})${E}\\s*)?(\\d{1,2}(?:\\.\\d{1,2}){0,2}(?:\\s?[a-h](?![\\p{L}]))?)`).exec(t) || (name === "Exercise" ? rx(`(?<![\\d.])(\\d{1,2}\\.\\d{1,2})\\s*(?:${B}(?:${NUM})${E}\\s*)?${B}(?:${words})${E}`).exec(t) : null); return m ? [{ name, at: m[1].replace(" ", ""), text: m[0] }] : []; });
  const chapter = rx(`${B}(?:${CHAPTER})${E}\\s*(?:${B}(?:${NUM})${E}\\s*)?(\\d{1,2})(?![\\d.])`).exec(t) || rx(`(?<![\\d.])(\\d{1,2})\\s*(?:st|nd|rd|th|wa|wan|va|واں|ویں)?\\s*${B}(?:${CHAPTER})${E}`).exec(t);
  let named = 0, rest = t; if (chapter) { named = +chapter[1]; rest = t.replace(chapter[0], " "); }
  else { const w = rx(`${B}([\\p{L}\\p{M}\\d]+)\\s+(?:${CHAPTER})${E}`).exec(t) || rx(`${B}(?:${CHAPTER})${E}\\s*(?:${B}(?:${NUM})${E}\\s*)?([\\p{L}\\p{M}]+)`).exec(t); if (w && COUNT[w[1]]) { named = COUNT[w[1]]; rest = t.replace(w[0], " "); } }
  if (ASKS.test(t)) return null; // the tutor answers, and opens the right page first when it is another one
  if (places.length) { for (const p of places) rest = rest.replace(p.text, " "); if (left(rest)) return null; return { do: "find", what: places.map(p => `${p.name} ${p.at}`).join(", "), chapter: named || (/^\d+\./.test(places[0].at) ? parseInt(places[0].at) : 0) }; }
  if (named && !left(rest)) return { do: "chapter", chapter: named };
  const what = rx(`${B}(?:${SEEK})${E}`).test(t) ? left(rest.replace(new RegExp(`${B}(?:${SEEK})${E}`, "gu"), " ")) : ""; // "find photosynthesis"
  return what && what.split(" ").length < 7 ? { do: "find", what, chapter: named } : null;
}

/** The tags that the AI writes to move the book. They are taken out of the answer before the student sees it. */
export type Tag = { kind: "page"; page: number } | { kind: "find"; chapter: number; what: string } | { kind: "printed"; page: number };
export function readTags(answer: string): { text: string; tags: Tag[] } {
  const tags: Tag[] = [], text = answer.replace(/\[\[\s*(page|find|printed)\s*:\s*([^\]]*)\]\]/gi, (_, kind: string, body: string) => {
    const k = kind.toLowerCase(), n = parseInt(plain(body)); if (k === "find") { const [a, ...b] = body.split("|"), what = (b.length ? b.join("|") : a).trim(); if (what) tags.push({ kind: "find", chapter: b.length && +plain(a) > 0 ? +plain(a) : 0, what: what.slice(0, 200) }); }
    else if (n > 0 && n < 3000) tags.push({ kind: k as "page" | "printed", page: n }); return ""; });
  return { text: text.replace(/\[\[[^\]\n]*\]?$/, "").trimEnd(), tags }; // a tag that is still being written stays hidden too
}
