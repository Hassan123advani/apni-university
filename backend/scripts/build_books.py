"""Collects the official textbooks of Pakistan's textbook boards into content/school/books.json: only names and links, never the books themselves.
Sources: Sindh Textbook Board (ebooks.stbb.edu.pk), PECTAA Punjab (pectaa.edu.pk) and Balochistan Textbook Board (btbb.com.pk).
Run it when a new school year starts: python scripts/build_books.py"""
import concurrent.futures as pool, html, json, pathlib, re, ssl, urllib.error, urllib.request

HERE = pathlib.Path(__file__).parent.parent / "content/school/books.json"
LOOSE = ssl._create_unverified_context()  # some of these sites have an incomplete certificate; only public lists are read
AGENT = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/159"}
def page(url, more={}):
    for n in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={**AGENT, **more}), timeout=60, context=LOOSE)
        except Exception as e: err = e
    raise err
text = lambda url: page(url).read().decode("utf8", "replace")
words = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()

# the first line that fits names the subject; the order matters
SUBJECTS = [("quran", r"quran|nazra|taj[vw]eed|tarj[au]ma"), ("ethics", r"akl?haqiat|aklaqiat|mazhabi|religious|mashi|christ|sikh|budd|hindu|sanatan|zoroast"), ("grammar", r"grammar|quaid"), ("islamiat", r"isl?[ai]?m[aiy]+t"),
    ("general-math", r"general math"), ("general-science", r"general science|^science|science (vi|vii|viii|\d)"), ("computer", r"comput|\bict\b"), ("physics", r"physic(?!al ?\(tab)"), ("chemistry", r"chem"), ("biology", r"bio"), ("math", r"math|riazi"), ("statistics", r"statist"), ("economics", r"econom(?!ics \(um\)$)"),
    ("pakstudies", r"pak ?stu|pakistan|mutal"), ("social", r"social|muasharti|mashrati|samaj|smajhi"), ("general-knowledge", r"general knowledge|waqfiyat"), ("history", r"history"), ("geography", r"geogra"), ("civics", r"civic|shehri"), ("education", r"education|taleem$|ilm.ul.taleem|taleem-um"), ("psychology", r"psycho|nafsiyat"),
    ("english", r"english|chips"), ("urdu", r"urdu|muraqa|gulzar"), ("sindhi", r"sindhi"), ("arabic", r"arabic|hadiqa"), ("punjabi", r"punjabi"), ("persian", r"farsi")]
def subject(title):
    t = title.lower().replace("-", " ") if "taleem-um" not in title.lower() else title.lower()
    if re.search(r"home econom", t): return "home-economics"
    if re.search(r"physical (&|and)? ?(health|education)|physical education|jismani", t): return "other"
    return next((k for k, p in SUBJECTS if re.search(p, t)), "other")
CLASSES = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6, "VII": 7, "VIII": 8, "IX": 9, "X": 10, "XI": 11, "XII": 12}

def sindh():
    base = "https://ebooks.stbb.edu.pk/"; out, seen = [], set()
    for url, name in sorted(set((u, words(t)) for u, t in re.findall(r'href="([^"]*class\.php\?id=\d+)"[^>]*>(.*?)</a>', text(base), re.S))):
        m = re.search(r"Class ([IVX]+)\b", name)
        if not m: continue
        grade, n = CLASSES[m.group(1)], 1
        while True:
            s = text(url + (f"&page={n}" if n > 1 else ""))
            for link, t in re.findall(r'href="([^"]*book\.php\?id=\d+)"[^>]*>(.*?)</a>', s, re.S):
                w = [x.strip() for x in re.split(r"\n|<[^>]+>", html.unescape(t)) if x.strip() and x.strip() != "📖"]; i = int(link.split("=")[-1])
                if len(w) < 2 or i in seen: continue
                seen.add(i); title = re.sub(r"\s+", " ", w[1]); both = re.search(r"IX ?- ?X\b|X ?- ?IX\b|XI ?- ?XII", title)
                out.append({"id": f"sindh-{i}", "family": "sindh", "grades": ([9, 10] if grade in (9, 10) else [11, 12]) if both else [grade], "title": re.sub(r"[ -]+(IX ?- ?X|X ?- ?IX|XI ?- ?XII|[IVX]+)$", "", title).strip(" -"), "medium": w[0], "url": f"{base}book.php?id={i}", "file": title})  # the board gives the PDF this name, so the site knows a downloaded book again
            if f"page={n + 1}" not in s: break
            n += 1
    return out

def alive(url):
    """The Punjab list still names some files that are gone from its old server."""
    try: page(url, {"Range": "bytes=0-0"}); return True
    except urllib.error.HTTPError as e: print("gone:", e.code, url); return False
def punjab():
    s = text("https://pectaa.edu.pk/curriculum-compliance/"); s = s[s.rindex("Compulsory", 0, s.index("Primer")) - 20:]; out, grade, part = [], None, ""; order = iter([None, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); begin = False
    for link, t, plain in re.findall(r'<a\b[^>]*?href="([^"]+)"[^>]*>(.*?)</a>|>([^<>]{4,})<', s, re.S):
        head = words(plain)
        if not link:
            if head == "Compulsory": grade, part, begin = next(order), head, True
            elif re.match(r"Optional|Matric Tech|Practical Note", head): part = head
            elif re.match(r"Curricula of Matric", head): part = "skip"
            elif re.match(r"Class-X", head): part = ""
            elif re.match(r"Subscribe", head): break
            continue
        name, drive = words(t), re.search(r"/file/d/([\w-]+)", link)
        if not begin or not grade or part == "skip" or not name or not (drive or link.endswith(".pdf")) or re.search(r"model paper", name, re.I): continue
        year = re.search(r"\(?(20\d\d-\d\d|20\d\d)\)?|\((\d\d)\.(\d\d)\.(20)?(\d\d)\)|\b(\d\d)\.(\d\d)\.(\d\d)\b", name); made = (year.group(1) or f"20{year.group(5) or year.group(8)}") if year else ""
        title = re.sub(r"\(?20\d\d-\d\d\)?,?|\b20\d\d\b|\(?\b\d\d\.\d\d\.(20)?\d\d\)?|\(?\b[EU]M\)?|SNC|\((For [^)]*|optional)\)|\b\d\d?-\d\d\b|\(\)|[- ]\d+(?= |$)|I0", " ", name); title = re.sub(r"\s+", " ", title).strip(" -(),")
        both = [9, 10] if re.search(r"9-10", name) or (grade == 10 and part.startswith("Practical") and not name.startswith("PNB")) else [11, 12] if re.search(r"11-12", name) else [grade]
        kind = "notebook" if name.startswith("PNB") else "tech" if part.startswith("Matric Tech") and not re.search(r"pakistan studies", name, re.I) else "book"
        out.append({"family": "punjab", "grades": both, "title": re.sub(r"^PNB ", "", title), "medium": "Urdu" if re.search(r"\bUM\b", name) else "English" if re.search(r"\bEM\b", name) else "", "year": made, "kind": kind, "url": link.split("?")[0], **({"drive": drive.group(1)} if drive else {})})
    seen = set(); out = [b for b in out if not (b["url"] in seen or seen.add(b["url"])) and ("drive" in b or alive(b["url"]))]
    for b in out: b["id"] = "punjab-" + (b.get("drive") or re.sub(r"\W+", "-", b["url"].rsplit("/", 1)[-1].lower()))[:14]
    return out

def balochistan():
    base, rows = "https://btbb.com.pk/", []
    for n in range(1, 9):
        found = re.findall(r"<tr\b.*?</tr>", text(f"{base}books.php?type=ebook&pg={n}"), re.S); found = [r for r in found if "read-book.php" in r]
        if not found or any(re.search(r"id=(\d+)", found[0]).group(1) == r["n"] for r in rows): break
        for r in found:
            td = [words(x) for x in re.findall(r"<td\b[^>]*>(.*?)</td>", r, re.S)]; g = re.search(r"Grade (\d+)", td[1]); i = re.search(r"read-book\.php\?id=(\d+)", r).group(1)
            if g: rows.append({"n": i, "id": f"balochistan-{i}", "family": "balochistan", "grades": [int(g.group(1))], "title": re.sub(r" - Grade \d+| \((English|Urdu) Medium\)", "", td[0]), "medium": td[4] if td[4] in ("English", "Urdu") else "", "url": f"{base}read-book.php?id={i}"})
    def drive(b):
        m = re.search(r"drive\.google\.com\\?/(?:file\\?/d\\?/|u\\?/0\\?/uc\?(?:export=download&(?:amp;)?)?id=)([\w-]{20,})", text(b["url"])); b.pop("n")
        if m: b["drive"] = m.group(1)
        return b
    return list(pool.ThreadPoolExecutor(6).map(drive, rows))

def size(b):
    """`open` says that Google Drive can show the file inside another page, which it does up to 100 MB. `mb` is what a download costs."""
    if "drive" in b:
        try:
            r = page(f"https://drive.usercontent.google.com/download?id={b['drive']}&export=download", {"Range": "bytes=0-0"}); whole = r.headers["Content-Range"]; m = None if whole else re.search(r"\(([\d.]+)([KMG])\)", r.read().decode("utf8", "replace"))
            if whole: b["mb"] = max(1, round(int(whole.split("/")[-1]) / 1e6))
            elif m: b["mb"] = max(1, round(float(m.group(1)) * {"K": .001, "M": 1.048, "G": 1073}[m.group(2)]))
        except Exception: pass
        b["open"] = b.get("mb", 0) < 100  # a popular book has no size for some hours, because Google limits how often a file is asked for
    return b
NICE = {r"^physics?( tech)?$": "Physics", r"^chemistry$": "Chemistry", r"^(Itlaqi Barqiat)$": "Itlaqi Barqiat (Applied Electronics)", r"^Muasharti Uloom.*": "Muasharti Uloom (Social Studies)", r"^Mashrati Uloom.*": "Muasharti Uloom (Social Studies)", r"^Waqfiyat e Aama.*": "Waqfiyat e Aama (General Knowledge)", r"^(Mutalia Pakistan|Mutala E Pakistan)$": "Mutalia Pakistan (Pakistan Studies)", r"^Pakstudy.*|^Pak Stud(y|ies)$": "Pakistan Studies", r"^ISMAIYAT$|^Isla?mi[ya]+t$": "Islamiyat",
    r"^TARJUMA.*|^Tarjama-tul-Quran.*": "Tarjuma-tul-Quran", r"^TAJ.EEDI QAIDA": "Tajweedi Qaida", r"^A[kh]+laqiat.*": "Akhlaqiat (Ethics, for non-Muslim students)", r"^Ghiza aur Ghizayat": "Ghiza aur Ghizayat (Food and Nutrition)", r"^Parcha Bafi.*": "Parcha Bafi (Textile and Clothing)", r"^ART & (Modal )?Drawing$": "Art and Drawing", r"^Heath & Physical": "Health and Physical", r"^(ILM UL TALEEM|Ilm-ul-Taleem)$": "Ilm-ul-Taleem (Education)",
    r"^Math$|^Math \(Sc$": "Mathematics", r"^General Math$": "General Mathematics", r"^Zari Taleem$": "Zari Taleem (Agriculture)", r"^Farsi$": "Farsi (Persian)", r"^Mantaq$": "Mantaq (Logic)", r"^Mubadiyat Falsfa$": "Mubadiyat Falsafa (Philosophy)", r"^Nafsiyat$": "Nafsiyat (Psychology)", r"^Riazi.*": "Riazi (Mathematics)", r"^Christanity$": "Christianity", r"^Mashi Taleem$": "Masihi Taleem (Christian Studies)", r"^sikhism$": "Sikhism", r"^Chemistry Tecch$": "Chemistry Tech", r"^\(ICT$": "ICT"}
def nice(b):
    """One clear name for every book, because the lists spell them in many ways."""
    t = b["title"]
    for p, n in NICE.items(): t = re.sub(p, n, t, flags=re.I)
    t = t[0].upper() + t[1:]; t = re.sub(r"\bTECH\b|\btech\b", "Tech", t); t += ")" * (t.count("(") - t.count(")")); b["title"] = t
    if not b["medium"]: b["medium"] = "Urdu" if re.search(r"Urdu|Muasharti|Waqfiyat|Akhlaqiat|Tarjuma|Mutalia|Islamiyat|Talee?m|Ghiza|Parcha|Farsi|Mantaq|Falsafa|Nafsiyat|Muraqa", t) else "Punjabi" if "Punjabi" in t else "Arabic" if re.search("Quran|Qaida|Hadiqa", t) else "English" if re.search(r"^(English|Physics|Chemistry|Biology|Mathematics|Computer|Statistics|General Science|Geography|History|ICT|Mr)", t) else ""
    if re.match(r"Tech| Tech", t) or t.endswith(" Tech") and b["kind"] == "book": b["kind"] = "tech"
    return b
def mark_old(books):
    """Punjab keeps the books of earlier years in its list. The newest one of each subject and language is the one in use."""
    rank = lambda b: (int(b["year"][:4]) if b.get("year") else 2021.5) if not b.get("year") or int(b["year"][:4]) != 2022 else 2021; best = {}
    same = lambda b: (tuple(b["grades"]), b["kind"], b["medium"], b["subject"] if b["subject"] != "other" else b["title"])
    for b in books:
        if b["family"] == "punjab": best[same(b)] = max(best.get(same(b), 0), rank(b))
    for b in books:
        if b["family"] == "punjab" and rank(b) < best[same(b)]: b["old"] = True
if __name__ == "__main__":
    books = [*sindh(), *punjab(), *balochistan()]; books = list(pool.ThreadPoolExecutor(8).map(size, books))
    for b in books: b.setdefault("kind", "book"); b["subject"] = subject(b["title"]); nice(b)
    mark_old(books); books.sort(key=lambda b: (b["family"], b["grades"][0], b["kind"] != "book", b["subject"], -int(b.get("year", "0")[:4] or 0), b["medium"])); HERE.write_text(json.dumps(books, ensure_ascii=False, indent=0) + "\n", encoding="utf8", newline="\n")
    from collections import Counter
    print(len(books), "books", dict(Counter(b["family"] for b in books)), "|", sum(1 for b in books if b.get("open")), "open inside the website,", sum(1 for b in books if "drive" in b and "mb" not in b), "of unknown size")
