"""Builds content/school/videos.json from content/school/videos.txt. YouTube is asked about every playlist and video, and a link that
is gone, private or not allowed on other websites is left out."""
import concurrent.futures, json, pathlib, re, urllib.error, urllib.parse, urllib.request

HOME = pathlib.Path(__file__).parent.parent / "content" / "school"
rows = [(k.strip(), v.split()) for k, v in (l.split(" = ") for l in (HOME / "videos.txt").read_text(encoding="utf8").splitlines() if " = " in l and not l.startswith("//"))]

def ask(link):
    url = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(link, safe="")
    for wait in range(3):
        try:
            with urllib.request.urlopen(url, timeout=25) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 403, 404): return None
        except Exception: pass
    return None

def check(ref):
    if not ref.startswith("PL"):
        d = ask("https://www.youtube.com/watch?v=" + ref); return ref, d and {"kind": "youtube", "ref": ref, "title": d["title"], "channel": d["author_name"]}, ""
    d = ask("https://www.youtube.com/playlist?list=" + ref); cover = d and re.search(r"/vi/([\w-]{11})/", d.get("thumbnail_url") or "")
    first = cover and ask("https://www.youtube.com/watch?v=" + cover[1])  # says whether the lectures may play on other websites
    return ref, first and {"kind": "playlist", "ref": ref, "title": re.sub(r"\s+", " ", d["title"]).strip(), "channel": d["author_name"], "cover": cover[1]}, first["title"] if first else ""

names = {f"{f.stem}.{m[1]}": m[2].strip() for f in (HOME / "notes").glob("*.md") for m in re.finditer(r"^## ([\w-]+) \| (.+)$", f.read_text(encoding="utf8"), re.M)}
def named(key, d, part):
    """The names on YouTube count the chapters of another board's book, so a lecture gets the name of what it teaches."""
    if d["kind"] != "playlist": return d
    m = re.match(r"[a-z]+-\d+-\w+#(\d+)$", key); return {**d, "title": (f"Chapter {m[1]} of the new book" if m else names[key]) + f" (all lectures{part})"}

refs = sorted({r for _, v in rows for r in v})
with concurrent.futures.ThreadPoolExecutor(6) as ex: found = list(ex.map(check, refs))
good = {r: d for r, d, _ in found if d}
for r, d, first in found:
    if not d: print("LEFT OUT", r, [k for k, v in rows if r in v])
out = {k: [named(k, good[r], f", part {i + 1}" if len(v) > 1 else "") for i, r in enumerate(v) if r in good] for k, v in rows}
(HOME / "videos.json").write_text(json.dumps({k: v for k, v in out.items() if v}, ensure_ascii=False, indent=0) + "\n", encoding="utf8")
print(len(good), "of", len(refs), "links,", sum(1 for v in out.values() if v), "chapters and pieces")
