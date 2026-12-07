"""Markdown -> styled DOCX for docs/METHODOLOGY.docx (upload to Google Docs: File > Open > Upload keeps
headings, tables and shading). Supports headings, paragraphs, bullets, numbered lists, tables, **bold**,
*italic*, `code` and fenced code blocks.

Usage: python md-to-docx.py <in.md> <out.docx>
"""
import re
import sys

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

INK = RGBColor(0x16, 0x16, 0x15)
INK2 = RGBColor(0x26, 0x26, 0x26)
MUTED = RGBColor(0x59, 0x59, 0x59)
ACCENT = RGBColor(0x1F, 0x1F, 0x1F)
FONT = "Calibri"

src, dst = sys.argv[1], sys.argv[2]
lines = open(src, encoding="utf-8").read().splitlines()
doc = Document()

# ---------- page + base styles ----------
for s in doc.sections:
    s.top_margin = s.bottom_margin = Cm(2.0)
    s.left_margin = s.right_margin = Cm(2.2)

normal = doc.styles["Normal"]
normal.font.name = FONT
normal.font.size = Pt(11)
normal.font.color.rgb = INK2
normal.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
normal.paragraph_format.space_after = Pt(6)
normal.paragraph_format.line_spacing = 1.25

for name, size, color, before, after in [
    ("Title", 24, INK, 0, 2),
    ("Heading 1", 15, INK, 20, 6),
    ("Heading 2", 12.5, INK, 14, 4),
    ("Heading 3", 11.5, INK, 10, 3),
]:
    st = doc.styles[name]
    st.font.name = FONT
    st.font.size = Pt(size)
    st.font.bold = True
    st.font.color.rgb = color
    rf = st.element.rPr.rFonts
    for attr in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
        rf.attrib.pop(qn(attr), None)
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rf.set(qn(attr), FONT)
    st.paragraph_format.space_before = Pt(before)
    st.paragraph_format.space_after = Pt(after)
    st.paragraph_format.keep_with_next = True


def shade(cell_or_par, hex_fill):
    el = cell_or_par._tc if hasattr(cell_or_par, "_tc") else cell_or_par._p
    props = el.get_or_add_tcPr() if hasattr(cell_or_par, "_tc") else el.get_or_add_pPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_fill)
    props.append(shd)


def bottom_rule(par, color="A6A6A6", size=6):
    pPr = par._p.get_or_add_pPr()
    bdr = OxmlElement("w:pBdr")
    b = OxmlElement("w:bottom")
    b.set(qn("w:val"), "single")
    b.set(qn("w:sz"), str(size))
    b.set(qn("w:space"), "6")
    b.set(qn("w:color"), color)
    bdr.append(b)
    pPr.append(bdr)


def table_borders(table, color="BFBFBF"):
    tblPr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{edge}")
        e.set(qn("w:val"), "single")
        e.set(qn("w:sz"), "4")
        e.set(qn("w:color"), color)
        borders.append(e)
    tblPr.append(borders)


def cell_margins(table, top=90, bottom=90, left=120, right=120):
    tblPr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for k, v in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        e = OxmlElement(f"w:{k}")
        e.set(qn("w:w"), str(v))
        e.set(qn("w:type"), "dxa")
        mar.append(e)
    tblPr.append(mar)


def runs(par, text, size=None, color=None, bold_all=False):
    for part in re.split(r"(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)", text):
        if not part:
            continue
        if part.startswith("**"):
            r = par.add_run(part[2:-2])
            r.bold = True
            r.font.color.rgb = INK
        elif part.startswith("`"):
            r = par.add_run(part[1:-1])
            r.font.name = "Consolas"
            r.font.size = Pt((size or 10.5) - 1)
            r.font.color.rgb = INK2
        elif part.startswith("*") and len(part) > 2:
            r = par.add_run(part[1:-1])
            r.italic = True
        else:
            r = par.add_run(part)
        if size:
            r.font.size = Pt(size) if not part.startswith("`") else r.font.size
        if color and not part.startswith("**") and not part.startswith("`"):
            r.font.color.rgb = color
        if bold_all:
            r.bold = True


# ---------- header / footer ----------
sec = doc.sections[0]
hp = sec.header.paragraphs[0]
hr = hp.add_run("Proofr Outreach  ·  Methodology")
hr.font.size = Pt(8.5)
hr.font.color.rgb = MUTED
hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT

fp = sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = fp.add_run("Page ")
r.font.size = Pt(8.5)
r.font.color.rgb = MUTED
fld = OxmlElement("w:fldSimple")
fld.set(qn("w:instr"), "PAGE")
fr = OxmlElement("w:r")
ft = OxmlElement("w:t")
ft.text = "1"
fr.append(ft)
fld.append(fr)
fp._p.append(fld)

def restart_numbering():
    """New numbering instance for the List Number style, so each numbered list starts at 1."""
    numbering = doc.part.numbering_part.numbering_definitions._numbering
    style_numId = doc.styles["List Number"].element.pPr.numPr.numId.val
    abstract_id = numbering.num_having_numId(style_numId).abstractNumId.val
    num = numbering.add_num(abstract_id)
    ov = num.add_lvlOverride(ilvl=0)
    ov.add_startOverride(1)
    return num.numId


# ---------- body ----------
current_num = None
i = 0
seen_title = False
while i < len(lines):
    l = lines[i]
    if l.startswith("```"):
        i += 1
        buf = []
        while i < len(lines) and not lines[i].startswith("```"):
            buf.append(lines[i])
            i += 1
        t = doc.add_table(rows=1, cols=1)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        c = t.cell(0, 0)
        shade(c, "F7F7F7")
        cell_margins(t, 140, 140, 180, 180)
        table_borders(t, "D9D9D9")
        c.text = ""
        p = c.paragraphs[0]
        p.paragraph_format.line_spacing = 1.1
        rr = p.add_run("\n".join(buf))
        rr.font.name = "Consolas"
        rr.font.size = Pt(8)
        rr.font.color.rgb = INK2
        doc.add_paragraph().paragraph_format.space_after = Pt(2)
    elif l.startswith("|"):
        rows = []
        while i < len(lines) and lines[i].startswith("|"):
            cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
            if not all(re.fullmatch(r":?-{2,}:?", c) for c in cells):
                rows.append(cells)
            i += 1
        i -= 1
        ncols = len(rows[0])
        keyvalue = all(not c for c in rows[0])  # "| | |" header => key/value summary table
        if keyvalue:
            rows = rows[1:]
        t = doc.add_table(rows=len(rows), cols=ncols)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        table_borders(t)
        cell_margins(t)
        for ri, row in enumerate(rows):
            for ci, txt in enumerate(row[:ncols]):
                cell = t.cell(ri, ci)
                cell.text = ""
                p = cell.paragraphs[0]
                p.paragraph_format.space_after = Pt(0)
                p.paragraph_format.line_spacing = 1.15
                header = ri == 0 and not keyvalue
                if header:
                    shade(cell, "F2F2F2")
                    runs(p, txt.replace("**", ""), size=10, bold_all=True)
                    for rr in p.runs:
                        rr.font.color.rgb = INK
                else:
                    if keyvalue and ci == 0:
                        shade(cell, "F2F2F2")
                    runs(p, txt, size=10)
        if keyvalue:
            widths = [3.6, 13.0]
        else:
            # size columns to their content: short columns (weights, statuses) stay narrow
            lens = [max(len(re.sub(r"[*`]", "", r[c])) for r in rows if c < len(r)) for c in range(ncols)]
            raw = [max(6, min(l, 60)) ** 0.75 for l in lens]
            widths = [16.6 * x / sum(raw) for x in raw]
        if not keyvalue:  # repeat the header row when a table breaks across pages
            trPr = t.rows[0]._tr.get_or_add_trPr()
            h = OxmlElement("w:tblHeader")
            h.set(qn("w:val"), "true")
            trPr.append(h)
        t.autofit = False
        for row in t.rows:
            for ci, wcm in enumerate(widths):
                row.cells[ci].width = Cm(wcm)
        doc.add_paragraph().paragraph_format.space_after = Pt(2)
    elif re.match(r"^#{1,6} ", l):
        lvl = len(l.split(" ")[0])
        text = l[lvl + 1 :].strip()
        if lvl == 1 and not seen_title:
            seen_title = True
            text = text.replace(": methodology", "")
            p = doc.add_paragraph(style="Title")
            runs(p, text)
            sub = doc.add_paragraph()
            sr = sub.add_run("Methodology")
            sr.font.size = Pt(14)
            sr.font.color.rgb = MUTED
            sr.bold = True
            bottom_rule(sub)
        else:
            doc.add_heading(text, level=min(max(lvl - 1, 1), 3))
    elif re.match(r"^\s*[-*] ", l):
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(3)
        runs(p, re.sub(r"^\s*[-*] ", "", l))
    elif re.match(r"^\d+\. ", l):
        p = doc.add_paragraph(style="List Number")
        if i == 0 or not re.match(r"^\d+\. ", lines[i - 1]):
            current_num = restart_numbering()
        numPr = p._p.get_or_add_pPr().get_or_add_numPr()
        numPr.get_or_add_ilvl().val = 0
        numPr.get_or_add_numId().val = current_num
        p.paragraph_format.space_after = Pt(3)
        runs(p, re.sub(r"^\d+\. ", "", l))
    elif l.strip() == "---" or not l.strip():
        pass
    else:
        p = doc.add_paragraph()
        if l.startswith("*") and l.endswith("*") and not l.startswith("**"):
            runs(p, l, size=11, color=MUTED)
        else:
            runs(p, l)
    i += 1

doc.save(dst)
print("wrote", dst)
