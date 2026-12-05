"""
Academic Textbook Styling, Layout Engine, and Pedagogical Components
for the ORCI Neutron Dosimetry 100+ Page Teaching Monograph (ReportLab).
"""
from __future__ import annotations
from pathlib import Path
from typing import List, Optional, Sequence

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm, mm
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image,
    KeepTogether,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.platypus.tableofcontents import TableOfContents

ASSETS_DIR = Path(r"C:\Users\HomePC\.gemini\antigravity\brain\3f978778-a8b7-457a-a97d-35c20b50d21c\scratch\monograph_assets")

# Color Palette: Classic University Textbook (Navy, ORCI Deep Emerald, Slate, Accent Tints)
C_NAVY = colors.HexColor("#0F172A")
C_SLATE = colors.HexColor("#334155")
C_MUTED = colors.HexColor("#64748B")
C_EMERALD = colors.HexColor("#075C3B")
C_TEAL = colors.HexColor("#0D9488")
C_VIOLET = colors.HexColor("#5B21B6")
C_AMBER = colors.HexColor("#B45309")
C_CRIMSON = colors.HexColor("#B91C1C")
C_LINE = colors.HexColor("#CBD5E1")
C_ZEBRA = colors.HexColor("#F8FAFC")

BOX_THEMES = {
    "derivation": (C_NAVY, colors.HexColor("#F1F5F9"), "MATHEMATICAL DERIVATION"),
    "example": (C_EMERALD, colors.HexColor("#ECFDF5"), "WORKED NUMERICAL EXAMPLE"),
    "teaching": (C_TEAL, colors.HexColor("#F0FDFA"), "PEDAGOGICAL NOTE FOR MATH & PHYSICS EDUCATORS"),
    "viva": (C_VIOLET, colors.HexColor("#F5F3FF"), "ORAL DEFENSE (VIVA) EXAMINER CHECKPOINT"),
    "caution": (C_AMBER, colors.HexColor("#FFFBEB"), "SCIENTIFIC HONESTY & COMMON MISCONCEPTIONS"),
    "objectives": (C_EMERALD, colors.HexColor("#F0FDF4"), "CHAPTER LEARNING OBJECTIVES"),
}


def sanitize(text: str) -> str:
    """Enforce zero em-dashes and safe XML entities inside ReportLab paragraphs."""
    return str(text).replace("\u2014", ": ").replace(" -- ", ": ")


def build_styles():
    base = getSampleStyleSheet()
    s = {}
    s["body"] = ParagraphStyle(
        "Body", parent=base["Normal"],
        fontName="Helvetica", fontSize=10.2, leading=15.0,
        textColor=C_NAVY, alignment=TA_JUSTIFY, spaceAfter=7.0,
    )
    s["bullet"] = ParagraphStyle(
        "Bullet", parent=s["body"],
        leftIndent=16, firstLineIndent=-10, spaceAfter=4.5, alignment=TA_LEFT,
    )
    s["h1"] = ParagraphStyle(
        "ChapterTitle", parent=base["Heading1"],
        fontName="Helvetica-Bold", fontSize=18.0, leading=22.5,
        textColor=C_NAVY, spaceBefore=4, spaceAfter=10, keepWithNext=True,
    )
    s["chap_kicker"] = ParagraphStyle(
        "ChapterKicker", parent=base["Normal"],
        fontName="Helvetica-Bold", fontSize=9.5, leading=12,
        textColor=C_EMERALD, spaceAfter=2, keepWithNext=True,
    )
    s["h2"] = ParagraphStyle(
        "SectionTitle", parent=base["Heading2"],
        fontName="Helvetica-Bold", fontSize=13.0, leading=17.0,
        textColor=C_NAVY, spaceBefore=14, spaceAfter=6, keepWithNext=True,
    )
    s["h3"] = ParagraphStyle(
        "SubSectionTitle", parent=base["Heading3"],
        fontName="Helvetica-Bold", fontSize=11.0, leading=14.5,
        textColor=C_SLATE, spaceBefore=10, spaceAfter=4, keepWithNext=True,
    )
    s["caption"] = ParagraphStyle(
        "Caption", parent=base["Normal"],
        fontName="Helvetica-Oblique", fontSize=8.8, leading=12.2,
        textColor=C_SLATE, alignment=TA_CENTER, spaceBefore=4, spaceAfter=10,
    )
    s["tbl_hdr"] = ParagraphStyle(
        "TblHdr", parent=base["Normal"],
        fontName="Helvetica-Bold", fontSize=8.0, leading=10.5,
        textColor=colors.white, alignment=TA_LEFT,
    )
    s["tbl_hdr_r"] = ParagraphStyle("TblHdrR", parent=s["tbl_hdr"], alignment=TA_RIGHT)
    s["tbl_cell"] = ParagraphStyle(
        "TblCell", parent=base["Normal"],
        fontName="Helvetica", fontSize=8.0, leading=10.5,
        textColor=C_NAVY, alignment=TA_LEFT,
    )
    s["tbl_cell_r"] = ParagraphStyle("TblCellR", parent=s["tbl_cell"], alignment=TA_RIGHT)
    s["tbl_cell_b"] = ParagraphStyle("TblCellB", parent=s["tbl_cell"], fontName="Helvetica-Bold")
    s["box_kicker"] = ParagraphStyle(
        "BoxKicker", parent=base["Normal"],
        fontName="Helvetica-Bold", fontSize=8.2, leading=11, spaceAfter=2,
    )
    s["box_title"] = ParagraphStyle(
        "BoxTitle", parent=base["Normal"],
        fontName="Helvetica-Bold", fontSize=10.2, leading=13.5, textColor=C_NAVY, spaceAfter=5,
    )
    s["box_body"] = ParagraphStyle(
        "BoxBody", parent=base["Normal"],
        fontName="Helvetica", fontSize=9.4, leading=13.6,
        textColor=C_NAVY, alignment=TA_LEFT, spaceAfter=4.5,
    )
    s["code"] = ParagraphStyle(
        "Code", parent=base["Normal"],
        fontName="Courier", fontSize=8.2, leading=11.2,
        textColor=colors.HexColor("#0F172A"), alignment=TA_LEFT,
    )
    s["eq_num"] = ParagraphStyle(
        "EqNum", parent=base["Normal"],
        fontName="Helvetica-Bold", fontSize=9.0, leading=12,
        textColor=C_SLATE, alignment=TA_RIGHT,
    )
    s["part_num"] = ParagraphStyle(
        "PartNum", parent=base["Normal"],
        fontName="Helvetica-Bold", fontSize=12.0, leading=16,
        textColor=C_EMERALD, alignment=TA_LEFT, spaceAfter=8,
    )
    s["part_title"] = ParagraphStyle(
        "PartTitle", parent=base["Normal"],
        fontName="Helvetica-Bold", fontSize=24.0, leading=30,
        textColor=C_NAVY, alignment=TA_LEFT, spaceAfter=14,
    )
    s["part_sub"] = ParagraphStyle(
        "PartSub", parent=base["Normal"],
        fontName="Helvetica", fontSize=11.5, leading=17,
        textColor=C_SLATE, alignment=TA_LEFT, spaceAfter=12,
    )
    s["toc_0"] = ParagraphStyle(
        "TOC0", parent=base["Normal"],
        fontName="Helvetica-Bold", fontSize=9.8, leading=14.0,
        leftIndent=0, firstLineIndent=0, spaceBefore=5, textColor=C_NAVY,
    )
    s["toc_1"] = ParagraphStyle(
        "TOC1", parent=base["Normal"],
        fontName="Helvetica", fontSize=8.8, leading=12.2,
        leftIndent=14, firstLineIndent=0, spaceBefore=1, textColor=C_SLATE,
    )
    return s


STYLES = build_styles()


class MonographDocTemplate(BaseDocTemplate):
    def __init__(self, filename: str, **kwargs):
        super().__init__(filename, pagesize=A4, **kwargs)
        self.current_chapter = "Front Matter"
        self.allowSplitting = 1
        page_w, page_h = A4

        cover_frame = Frame(2.0 * cm, 2.0 * cm, page_w - 4.0 * cm, page_h - 4.0 * cm, id="cover")
        body_frame = Frame(2.1 * cm, 2.1 * cm, page_w - 4.2 * cm, page_h - 4.3 * cm, id="body")

        self.addPageTemplates([
            PageTemplate(id="Cover", frames=[cover_frame], onPage=self._draw_cover_bg),
            PageTemplate(id="Body", frames=[body_frame], onPage=self._draw_running_hf),
        ])

    def _draw_cover_bg(self, canvas, doc):
        canvas.saveState()
        w, h = A4
        # Top dark navy & emerald academic banner strip
        canvas.setFillColor(C_NAVY)
        canvas.rect(0, h - 5.4 * cm, w, 5.4 * cm, stroke=0, fill=1)
        canvas.setFillColor(C_EMERALD)
        canvas.rect(0, h - 5.75 * cm, w, 0.35 * cm, stroke=0, fill=1)
        # Bottom footer accent bar
        canvas.setFillColor(colors.HexColor("#F1F5F9"))
        canvas.rect(0, 0, w, 2.4 * cm, stroke=0, fill=1)
        canvas.setStrokeColor(C_EMERALD)
        canvas.setLineWidth(1.5)
        canvas.line(2.0 * cm, 2.4 * cm, w - 2.0 * cm, 2.4 * cm)
        canvas.restoreState()

    def _draw_running_hf(self, canvas, doc):
        canvas.saveState()
        w, h = A4
        # Header
        canvas.setStrokeColor(C_LINE)
        canvas.setLineWidth(0.6)
        canvas.line(2.1 * cm, h - 1.55 * cm, w - 2.1 * cm, h - 1.55 * cm)
        canvas.setFont("Helvetica-Bold", 7.8)
        canvas.setFillColor(C_EMERALD)
        canvas.drawString(2.1 * cm, h - 1.38 * cm, "ORCI SPATIAL NEUTRON DOSIMETRY · TEACHING MONOGRAPH")
        canvas.setFont("Helvetica", 7.8)
        canvas.setFillColor(C_MUTED)
        chap = self.current_chapter[:62]
        canvas.drawRightString(w - 2.1 * cm, h - 1.38 * cm, chap)

        # Footer
        canvas.line(2.1 * cm, 1.55 * cm, w - 2.1 * cm, 1.55 * cm)
        canvas.setFont("Helvetica", 7.8)
        canvas.setFillColor(C_MUTED)
        canvas.drawString(2.1 * cm, 1.15 * cm, "Ocean Road Cancer Institute (Dar es Salaam) · B.Ed. Mathematics & Physics Project Guide")
        canvas.setFont("Helvetica-Bold", 8.2)
        canvas.setFillColor(C_NAVY)
        canvas.drawRightString(w - 2.1 * cm, 1.15 * cm, f"Page {doc.page}")
        canvas.restoreState()

    def afterFlowable(self, flowable):
        if isinstance(flowable, Paragraph):
            sname = flowable.style.name
            txt = flowable.getPlainText()
            if sname == "ChapterTitle":
                self.current_chapter = txt
                self.notify("TOCEntry", (0, txt, self.page))
            elif sname == "SectionTitle":
                self.notify("TOCEntry", (1, txt, self.page))


# =============================================================================
# HIGH-LEVEL STORY HELPERS
# =============================================================================
def add_part_divider(story: list, part_label: str, title: str, overview: str, chapters_list: List[str]):
    story.append(PageBreak())
    story.append(Spacer(1, 2.2 * cm))
    story.append(Paragraph(sanitize(part_label.upper()), STYLES["part_num"]))
    story.append(Paragraph(sanitize(title), STYLES["part_title"]))
    # Emerald divider line via 1-row table
    bar = Table([[""]], colWidths=[16.8 * cm], rowHeights=[0.14 * cm])
    bar.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), C_EMERALD)]))
    story.append(bar)
    story.append(Spacer(1, 0.7 * cm))
    story.append(Paragraph(sanitize(overview), STYLES["part_sub"]))
    story.append(Spacer(1, 0.5 * cm))
    story.append(Paragraph("<b>Chapters Covered in This Part:</b>", STYLES["h3"]))
    for ch in chapters_list:
        story.append(Paragraph(f"&bull;&nbsp;&nbsp;{sanitize(ch)}", STYLES["bullet"]))


def add_chapter(story: list, ch_num: int, title: str, objectives: List[str]):
    story.append(PageBreak())
    story.append(Paragraph(f"CHAPTER {ch_num:02d}", STYLES["chap_kicker"]))
    story.append(Paragraph(f"Chapter {ch_num}: {sanitize(title)}", STYLES["h1"]))
    bar = Table([[""]], colWidths=[16.8 * cm], rowHeights=[0.08 * cm])
    bar.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), C_NAVY)]))
    story.append(bar)
    story.append(Spacer(1, 0.35 * cm))
    if objectives:
        add_box(story, "objectives", "By the end of this chapter, both B.Ed. Mathematics & Physics students will be able to:", [f"&bull; {o}" for o in objectives])


def add_h2(story: list, sec_num: str, title: str):
    story.append(Paragraph(f"{sec_num}  {sanitize(title)}", STYLES["h2"]))


def add_h3(story: list, title: str):
    story.append(Paragraph(sanitize(title), STYLES["h3"]))


def add_p(story: list, text: str):
    story.append(Paragraph(sanitize(text), STYLES["body"]))


def add_bullets(story: list, items: Sequence[str]):
    for it in items:
        story.append(Paragraph(f"&bull;&nbsp;&nbsp;{sanitize(it)}", STYLES["bullet"]))
    story.append(Spacer(1, 0.1 * cm))


def add_box(story: list, kind: str, title: str, paragraphs: Sequence[str]):
    accent, bg, kicker = BOX_THEMES.get(kind, BOX_THEMES["derivation"])
    k_style = ParagraphStyle(f"K_{kind}", parent=STYLES["box_kicker"], textColor=accent)
    inner = [Paragraph(kicker, k_style), Paragraph(sanitize(title), STYLES["box_title"])]
    for p in paragraphs:
        inner.append(Paragraph(sanitize(p), STYLES["box_body"]))
    tbl = Table([[inner]], colWidths=[16.8 * cm])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), bg),
        ("LINEBEFORE", (0, 0), (0, -1), 3.5, accent),
        ("BOX", (0, 0), (-1, -1), 0.4, C_LINE),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 11),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ]))
    story.append(Spacer(1, 0.15 * cm))
    story.append(KeepTogether([tbl]))
    story.append(Spacer(1, 0.25 * cm))


def add_equation(story: list, eq_filename: str, eq_label: str, explanation: str = ""):
    path = ASSETS_DIR / eq_filename
    if not path.exists():
        add_p(story, f"[Equation {eq_label}: {explanation}]")
        return
    # Maintain natural aspect ratio
    from PIL import Image as PILImage
    with PILImage.open(path) as im:
        iw, ih = im.size
    max_w = 14.4 * cm
    max_h = 2.05 * cm
    scale = min(max_w / iw, max_h / ih)
    img = Image(str(path), width=iw * scale, height=ih * scale)
    row = [[img, Paragraph(f"({eq_label})", STYLES["eq_num"])]]
    tbl = Table(row, colWidths=[14.8 * cm, 2.0 * cm])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
        ("BOX", (0, 0), (-1, -1), 0.5, C_LINE),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ALIGN", (0, 0), (0, 0), "CENTER"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ]))
    block = [Spacer(1, 0.12 * cm), tbl]
    if explanation:
        block.append(Paragraph(f"<i>{sanitize(explanation)}</i>", STYLES["caption"]))
    else:
        block.append(Spacer(1, 0.2 * cm))
    story.append(KeepTogether(block))


def add_figure(story: list, fig_filename: str, fig_num: str, caption: str, width_cm: float = 16.2):
    path = ASSETS_DIR / fig_filename
    if not path.exists():
        return
    from PIL import Image as PILImage
    with PILImage.open(path) as im:
        iw, ih = im.size
    w = width_cm * cm
    h = w * (ih / iw)
    if h > 11.2 * cm:
        h = 11.2 * cm
        w = h * (iw / ih)
    img = Image(str(path), width=w, height=h)
    img.hAlign = "CENTER"
    cap = Paragraph(f"<b>Figure {fig_num}:</b> {sanitize(caption)}", STYLES["caption"])
    story.append(Spacer(1, 0.18 * cm))
    story.append(KeepTogether([img, cap]))
    story.append(Spacer(1, 0.15 * cm))


def add_table(story: list, headers: Sequence[str], rows: Sequence[Sequence[str]], col_widths_cm: Sequence[float], caption: str = "", right_cols: Optional[set] = None):
    right_cols = right_cols or set()
    data = [[Paragraph(sanitize(h), STYLES["tbl_hdr_r"] if i in right_cols else STYLES["tbl_hdr"]) for i, h in enumerate(headers)]]
    for r in rows:
        row_cells = []
        for i, val in enumerate(r):
            st = STYLES["tbl_cell_r"] if i in right_cols else (STYLES["tbl_cell_b"] if i == 0 else STYLES["tbl_cell"])
            row_cells.append(Paragraph(sanitize(str(val)), st))
        data.append(row_cells)
    widths = [w * cm for w in col_widths_cm]
    tbl = Table(data, colWidths=widths, repeatRows=1)
    style_cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), C_NAVY),
        ("GRID", (0, 0), (-1, -1), 0.4, C_LINE),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 4.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 4.5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4.5),
    ]
    for ridx in range(1, len(data)):
        if ridx % 2 == 0:
            style_cmds.append(("BACKGROUND", (0, ridx), (-1, ridx), C_ZEBRA))
    tbl.setStyle(TableStyle(style_cmds))
    story.append(Spacer(1, 0.12 * cm))
    if caption:
        story.append(Paragraph(f"<b>{sanitize(caption)}</b>", STYLES["caption"]))
    story.append(tbl)
    story.append(Spacer(1, 0.28 * cm))


def add_code_block(story: list, title: str, code_text: str):
    safe = sanitize(code_text).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\n", "<br/>").replace(" ", "&nbsp;")
    inner = [
        Paragraph(f"<b>{sanitize(title)}</b>", STYLES["box_kicker"]),
        Spacer(1, 0.08 * cm),
        Paragraph(safe, STYLES["code"]),
    ]
    tbl = Table([[inner]], colWidths=[16.8 * cm])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F1F5F9")),
        ("LINEBEFORE", (0, 0), (0, -1), 3.0, C_SLATE),
        ("BOX", (0, 0), (-1, -1), 0.5, C_LINE),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(Spacer(1, 0.12 * cm))
    story.append(KeepTogether([tbl]))
    story.append(Spacer(1, 0.22 * cm))
