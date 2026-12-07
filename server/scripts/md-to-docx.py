"""Minimal Markdown -> DOCX (headings, paragraphs, bullets, numbered lists, tables, **bold**, `code`, code blocks).
Used to produce docs/METHODOLOGY.docx for import into Google Docs (File > Open > Upload keeps headings & tables)."""
import re, sys
from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.table import WD_TABLE_ALIGNMENT

src, dst = sys.argv[1], sys.argv[2]
lines = open(src, encoding="utf-8").read().splitlines()
doc = Document()
st = doc.styles["Normal"]; st.font.name = "Arial"; st.font.size = Pt(10.5)

def runs(par, text):
    for part in re.split(r"(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)", text):
        if not part: continue
        if part.startswith("**"): r = par.add_run(part[2:-2]); r.bold = True
        elif part.startswith("`"): r = par.add_run(part[1:-1]); r.font.name = "Consolas"; r.font.size = Pt(9.5)
        elif part.startswith("*") and len(part) > 2: r = par.add_run(part[1:-1]); r.italic = True
        else: par.add_run(part)

i = 0
while i < len(lines):
    l = lines[i]
    if l.startswith("```"):
        i += 1; buf = []
        while i < len(lines) and not lines[i].startswith("```"): buf.append(lines[i]); i += 1
        p = doc.add_paragraph(); r = p.add_run("\n".join(buf)); r.font.name = "Consolas"; r.font.size = Pt(8.5)
        r.font.color.rgb = RGBColor(0x33, 0x33, 0x33)
    elif l.startswith("|"):
        rows = []
        while i < len(lines) and lines[i].startswith("|"):
            cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
            if not all(re.fullmatch(r":?-{2,}:?", c) for c in cells): rows.append(cells)
            i += 1
        i -= 1
        t = doc.add_table(rows=len(rows), cols=len(rows[0])); t.style = "Table Grid"; t.alignment = WD_TABLE_ALIGNMENT.LEFT
        for ri, row in enumerate(rows):
            for ci, c in enumerate(row[: len(rows[0])]):
                cell = t.cell(ri, ci); cell.text = ""
                runs(cell.paragraphs[0], c)
                for r in cell.paragraphs[0].runs:
                    r.font.size = Pt(9)
                    if ri == 0: r.bold = True
        doc.add_paragraph()
    elif re.match(r"^#{1,6} ", l):
        lvl = len(l.split(" ")[0]); doc.add_heading(l[lvl + 1 :].strip(), level=min(lvl - 1, 3) if lvl > 1 else 0)
    elif re.match(r"^\s*[-*] ", l):
        p = doc.add_paragraph(style="List Bullet"); runs(p, re.sub(r"^\s*[-*] ", "", l))
    elif re.match(r"^\d+\. ", l):
        p = doc.add_paragraph(style="List Number"); runs(p, re.sub(r"^\d+\. ", "", l))
    elif l.strip() == "---" or not l.strip():
        pass
    else:
        p = doc.add_paragraph(); runs(p, l)
    i += 1
doc.save(dst)
print("wrote", dst)
