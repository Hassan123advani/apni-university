"""Rebuild the four Taleem workbooks with Python and ReportLab."""
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import simpleSplit
from reportlab.lib.colors import HexColor
import json
import re

ROOT = Path(__file__).resolve().parents[2] / "frontend"
DATA = ROOT / "src/data"
OUT = ROOT / "public/library"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


courses = {c["id"]: c for c in read(DATA / "programme-courses.json")}
originals = read(Path(__file__).with_name("bscs.json"))
for s in read(DATA / "courses.json")["subjects"]:
    if s["semester"] > 8:
        continue
    key = s["_id"]
    if key in originals:
        detail = originals[key]
    else:
        t = s["topics"][0]
        focus, worked, _ = re.split(r"### (?:Worked example|Try it yourself)", t["notes"])
        detail = dict(focus=focus.strip(), example=worked.strip(), question=t["questions"][0]["q"], answer=t["questions"][0]["a"])
    courses[key] = {**detail, "name": s["name"], "code": s["code"], "semester": s["semester"]}


def block(value, top, size=13, bold=False, color="#192b4a", left=38, width=408):
    font = "Helvetica-Bold" if bold else "Helvetica"
    pdf.setFont(font, size)
    pdf.setFillColor(HexColor(color))
    text = value.replace("→", "->").replace("−", "-").replace("≈", "about ").replace(chr(96), "").replace("**", "")
    text.encode("cp1252")
    for line in simpleSplit(" ".join(text.split()), font, size, width):
        pdf.drawString(left, top, line)
        top -= size * 1.4
    return top


def box(x, y, w, h, color):
    pdf.setFillColor(HexColor(color))
    pdf.rect(x, y, w, h, fill=True, stroke=False)


for book in read(DATA / "library.json"):
    if not book["id"].startswith("guide-"):
        continue
    pdf = Canvas(str(OUT / (book["id"] + ".pdf")), pagesize=(484, 700), invariant=1, pageCompression=1)
    pdf.setTitle(book["title"])
    pdf.setAuthor("Taleem")
    code = book["id"][6:].upper()
    accent = {"BSCS": "#2055d9", "BBA": "#08715f", "DSAI": "#5535b4", "IBF": "#8a4912"}[code]
    box(0, 0, 484, 700, "#102346")
    box(0, 332, 484, 368, accent)
    block("TALEEM   /   DIGITAL LEARNING", 646, 12, True, "#ffffff")
    block(code + "     /     COURSE PRACTICE", 565, 12, True, "#ffffff")
    block(book["title"], 509, 30, True, "#ffffff")
    y = block("Semester index", 285, 17, True, "#ffffff")
    by_semester = {}
    for number, key in enumerate(book["subjects"], 2):
        by_semester.setdefault(courses[key]["semester"], number)
    for sem, number in by_semester.items():
        x = 38 if sem % 2 else 250
        row = y - 21 - 30 * ((sem - 1) // 2)
        block(f"Semester {sem}     /     p. {number}", row, 12, True, "#d5e7ff", x)
        pdf.linkAbsolute("", f"sem{sem}", (x, row-4, x+155, row+13), thickness=0)
    block("Read the example, cover the solution and try the question. These are independent Taleem exercises for GU Tech students.", 69, 11, False, "#d5e7ff")
    pdf.showPage()
    for number, key in enumerate(book["subjects"], 2):
        c = courses[key]
        sem = c["semester"]
        if number == by_semester[sem]:
            pdf.bookmarkPage(f"sem{sem}")
            pdf.addOutlineEntry(f"Semester {sem}", f"sem{sem}", 0)
        pdf.bookmarkPage(key)
        pdf.addOutlineEntry(c["name"], key, 1)
        box(0, 692, 484, 8, accent)
        label = f"TALEEM      /      {code}      /      SEMESTER {sem}"
        if c["code"] != code:
            label += "      /      " + c["code"]
        block(label, 654, 11, True, accent)
        y = block(c["name"], 608, 21, True)
        for label, field in [("LEARNING GOAL", "focus"), ("WORKED EXAMPLE", "example"), ("TRY IT YOURSELF", "question"), ("CHECK YOUR ANSWER", "answer")]:
            y = block(label, y - 18, 12, True, accent)
            y = block(c[field], y - 4, 15, field == "question")
        assert y > 38, (key, y)
        box(38, 48, 408, 1, "#d6e3ee")
        block(book["title"], 24, 10, False, accent)
        block(str(number), 24, 10, True, accent, 424)
        pdf.showPage()
    assert number == book["pages"]
    pdf.save()
    print(book["title"], number)
