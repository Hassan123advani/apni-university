"""Collects links to official syllabi and model papers into content/school/papers.json: the Aga Khan Board, the Federal Board, PECTAA (Punjab) and BIEK Karachi.
Run it again when the boards publish papers for a new year: python scripts/build_papers.py"""
import html, json, pathlib, re, urllib.parse
from build_books import page, text, words

HERE = pathlib.Path(__file__).parent.parent / "content/school/papers.json"
KEYS = [("physics", r"physics"), ("chemistry", r"chemistry"), ("biology", r"biology"), ("math", r"math"), ("computer", r"computer sci|computerscience|/computer/|^computer "), ("english", r"english comp|/english/|english"), ("pakstudies", r"pakistan.?studies|pak_st"), ("general-science", r"general science"), ("economics", r"economics"), ("accounting", r"accounting"), ("commerce", r"commerce")]
key = lambda s: next((k for k, p in KEYS if re.search(p, s, re.I)), None)
TYPES = {"Syllabus": "Syllabus", "Model Paper": "Model paper", "Resource Guide": "Guide", "Pacing Guide": "Guide", "Concept Map": "Guide"}

def akueb():
    base, out, seen = "https://akuwebapp-prd-eub7dgbbb2fphae2.westeurope-01.azurewebsites.net/api/v1/learning-materials", [], set()
    for program in ("SSC", "HSSC"):
        n = 1
        while True:
            rows = json.load(page(f"{base}?page={n}&limit=100&program={program}", {"Origin": "https://examinationboard.aku.edu"}))["data"]["data"]
            for r in rows:
                url, title = (r.get("materialAttachment") or {}).get("filename"), re.sub(r"[_\s]*(\.pdf)?[_\s-]*$", "", r["title"]).replace("_", " ").strip(); kind = TYPES.get((r.get("type") or {}).get("name") or ("Syllabus" if "syllabus" in title.lower() else "Model Paper" if "model paper" in title.lower() else ""))
                years = [int(y[-4:]) for y in r["examinationYears"] if y[-4:].isdigit()]; k = key(" ".join(r["subjects"])) if r["subjects"] else None
                if not url or not kind or not k or not r["isActive"] or (years and max(years) < 2026) or re.search(r"humanities|business math", " ".join(r["subjects"]), re.I): continue
                grades = [{"SSC I": 9, "SSC II": 10, "HSSC I": 11, "HSSC II": 12}[g] for g in r["grades"]]
                if (url, tuple(grades)) in seen: continue
                seen.add((url, tuple(grades))); out.append({"family": "akueb", "grades": grades, "key": k, "kind": kind, "title": title, "url": url, **({"year": max(years)} if years else {})})
            if len(rows) < 100: break
            n += 1
    return out
def federal():
    base, out, seen = "https://www.fbise.edu.pk/", [], set(); s = text(base + "curriculum_model_paper.php")
    for link, t in re.findall(r'<a\b[^>]*?href="([^"]+\.pdf)"[^>]*>(.*?)</a>', s, re.S):
        name = urllib.parse.unquote(html.unescape(link)); m = re.search(r"\b(H?SSC)[-_ ](II|I)\b", name); k = key(name.rsplit("/", 1)[-1].replace("_", " ")) or key(name)
        if not m or not k or not name.startswith("ModelPaper") or name in seen: continue
        seen.add(name); g = {"SSC I": 9, "SSC II": 10, "HSSC I": 11, "HSSC II": 12}[f"{m.group(1)} {m.group(2)}"]
        out.append({"family": "federal", "grades": [g], "key": k, "kind": "Model paper", "title": "Practical exam: model paper" if re.search(r"PBA|Practical", name) else "Assessment framework and model paper" + (", 50% MCQs" if "50_percent" in name else ""), "url": base + urllib.parse.quote(name, safe="/%")})
    return out
def punjab():
    s = text("https://pectaa.edu.pk/curriculum-compliance/"); out = []
    for link, t in re.findall(r'<a\b[^>]*?href="([^"]+\.pdf)"[^>]*>(.*?)</a>', s, re.S):
        t = words(t)
        if "Smart Syllabus" not in t: continue
        g = [n for w, n in (("9", 9), ("10", 10), ("11", 11), ("12", 12)) if re.search(rf"Grade[- ]?{w}\b", t + " " + link)]
        if g and "Tech" not in t + link: out.append({"family": "punjab", "grades": g, "key": None, "kind": "Syllabus", "title": "Smart syllabus for the exams of 2027: which topics are left out", "url": link})
    seen = set(); return [x for x in out if not ((x["grades"][0]) in seen or seen.add(x["grades"][0]))]
if __name__ == "__main__":
    papers = [*akueb(), *federal(), *punjab(), {"family": "sindh", "grades": [11, 12], "key": None, "kind": "Model paper", "title": "Model papers 2026 of the Karachi Inter Board (BIEK)", "url": "https://biek.edu.pk/ModelPaper/2026/Model%20Paper%202026.pdf"}]
    order = {"Syllabus": 0, "Model paper": 1, "Guide": 2}; papers.sort(key=lambda p: (p["family"], p["grades"][0], p["key"] or "", order[p["kind"]], -p.get("year", 0), p["title"])); HERE.write_text(json.dumps(papers, ensure_ascii=False, indent=0) + "\n", encoding="utf8")
    from collections import Counter
    print(len(papers), Counter((p["family"], p["kind"]) for p in papers))
