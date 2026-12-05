"""
Master PDF Assembler for the ORCI Spatial Neutron Dosimetry 100+ Page Teaching Monograph.
Builds a multi-pass ReportLab PDF with exact Table of Contents page numbers,
running chapter headers, 14 high-DPI Geant4 figures, 16 Computer Modern LaTeX equations,
complete real Geant4 data tables, annotated code walkthroughs, and pedagogical modules.
"""
from __future__ import annotations
import json
import sys
from pathlib import Path

from pypdf import PdfReader
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import NextPageTemplate, PageBreak, Paragraph, Spacer, Table, TableStyle
from reportlab.platypus.tableofcontents import TableOfContents

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parents[1]
sys.path.insert(0, str(SCRIPT_DIR))

from pdf_style import (
    ASSETS_DIR, C_EMERALD, C_LINE, C_MUTED, C_NAVY, C_SLATE, STYLES,
    MonographDocTemplate, add_box, add_bullets, add_h2, add_p, add_table, sanitize,
)
from chapters_part1 import build_part1
from chapters_part2 import build_part2
from chapters_part3 import build_part3
from chapters_part4 import build_part4


def add_front_matter(story: list, data: dict):
    # -------------------------------------------------------------------------
    # COVER PAGE
    # -------------------------------------------------------------------------
    cover_kicker = ParagraphStyle("CK", parent=STYLES["body"], fontName="Helvetica-Bold", fontSize=10.0, textColor=colors.HexColor("#A7F3D0"), spaceAfter=6)
    cover_title = ParagraphStyle("CT", parent=STYLES["body"], fontName="Helvetica-Bold", fontSize=23.5, leading=29.0, textColor=colors.white, alignment=TA_LEFT, spaceAfter=8)
    cover_sub = ParagraphStyle("CS", parent=STYLES["body"], fontName="Helvetica", fontSize=11.5, leading=16.0, textColor=colors.HexColor("#E2E8F0"), alignment=TA_LEFT)

    story.append(Spacer(1, 0.25 * cm))
    story.append(Paragraph("COMPLETE ACADEMIC TEACHING MONOGRAPH &amp; PROJECT HANDBOOK", cover_kicker))
    story.append(Paragraph(
        "Investigation of Spatial Neutron Dosimetry at the Ocean Road Cancer Institute LINAC Treatment Room Using Monte Carlo Simulation",
        cover_title,
    ))
    story.append(Paragraph(
        "A Comprehensive Physics, Mathematics, Geant4 C++, Full-Stack Web Laboratory &amp; Pedagogy Textbook for Bachelor of Education (B.Ed.) Mathematics and Physics Students",
        cover_sub,
    ))
    story.append(Spacer(1, 2.3 * cm))

    meta_rows = [
        ["Target Facility", "Ocean Road Cancer Institute (ORCI), Dar es Salaam, Tanzania"],
        ["Target Audience", "B.Ed. Mathematics & Physics Undergraduate Students & Project Supervisors"],
        ["Monte Carlo Engine", "Geant4 11.5.0 MT (QGSP_BIC_HP + EmOption4 + G4NDL4.7.1 + S(alpha,beta) + GB01)"],
        ["Dosimetry Standards", "ICRP Pub. 74 H*(10), ICRU Report 95 H*, ICRP Pub. 103 w_R & H_T, ICRP 110 Phantom"],
        ["Regulatory Reference", "Tanzania Atomic Energy Regulations, 2023 (Second Schedule: 20 mSv/yr occ.; 1 mSv/yr pub.)"],
        ["Analytical Benchmarks", "NCRP Report No. 151 (Eq. 2.16, Wu-McGinley Eq. 2.17, Kersey Eq. 2.18) & IAEA SRS-47"],
        ["Interactive Software", "Python FastAPI Backend + React 18 / Three.js WebGL 8-Mode 3D Volumetric Laboratory"],
        ["Verified Datasets", "18 Complete Geant4 Runs (6 Stage A LINAC Head + 12 Stage B Bunker & Patient Runs)"],
        ["Source Repository", "https://github.com/dahdio/ORCI-Neutron-Dosimetry (Branch: main)"],
    ]
    mt = Table(
        [[Paragraph(f"<b>{sanitize(k)}</b>", STYLES["tbl_cell_b"]), Paragraph(sanitize(v), STYLES["tbl_cell"])] for k, v in meta_rows],
        colWidths=[4.2 * cm, 12.6 * cm],
    )
    mt.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F1F5F9")),
        ("BACKGROUND", (1, 0), (1, -1), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, C_LINE),
        ("LINEBEFORE", (0, 0), (0, -1), 3.2, C_EMERALD),
        ("TOPPADDING", (0, 0), (-1, -1), 6.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(mt)
    story.append(Spacer(1, 1.5 * cm))

    add_box(
        story, "objectives",
        "Purpose of This Complete Teaching Monograph",
        [
            "This textbook-length manual was written specifically to teach two Bachelor of Education (B.Ed.) Mathematics and Physics students every single physical law, mathematical derivation, C++ Geant4 algorithm, statistical proof, regulatory calculation, 3D WebGL shader, and interactive web-application feature inside their final-year ORCI Neutron Dosimetry research project. Every number, figure, and data table is generated directly from verified Geant4 11.5.0 MT simulation outputs.",
        ],
    )

    # Switch to Body running headers/footers after Cover Page
    story.append(NextPageTemplate("Body"))
    story.append(PageBreak())

    # -------------------------------------------------------------------------
    # PREFACE & HOW TO STUDY THIS MONOGRAPH
    # -------------------------------------------------------------------------
    story.append(Paragraph("FRONT MATTER", STYLES["chap_kicker"]))
    story.append(Paragraph("Preface &amp; Study Guide for Future Mathematics and Physics Teachers", STYLES["h1"]))
    add_p(
        story,
        "Welcome to the complete teaching monograph for the <b>Ocean Road Cancer Institute (ORCI) Spatial Neutron "
        "Dosimetry</b> project. As students preparing to become university-trained teachers of <b>Mathematics and "
        "Physics</b>, you occupy a uniquely privileged position: you must not only execute and defend an advanced "
        "medical-physics Monte Carlo study before a panel of examiners, you must also understand every step so "
        "deeply that you can translate nuclear physics, calculus, linear algebra, probability theory, and "
        "scientific computing into clear lessons for future generations of Tanzanian students."
    )
    add_p(
        story,
        "This monograph is deliberately structured as a self-contained five-part textbook rather than a terse "
        "technical summary. Whenever an equation appears in our Geant4 C++ engine or Python FastAPI backend, we "
        "derive it from first principles, plug in ORCI's exact numerical parameters by hand, compare the result "
        "against the live web application, and highlight how the same concept maps onto secondary and undergraduate "
        "Mathematics and Physics curricula."
    )
    add_bullets(story, [
        "<b>Part I (Chapters 1 to 4):</b> Builds crystal-clear clinical intuition at ORCI Dar es Salaam, then derives photoneutron nuclear thresholds, elastic collision kinematics, lethargy calculus, Boltzmann transport, Monte Carlo sampling, GB01 importance weighting, and the Poisson Rule of 3.",
        "<b>Part II (Chapters 5 to 6):</b> Documents exact 3D bunker coordinates, IEC gantry rotation matrices R_Y(theta), ICRP 110 phantom materials, and every C++ file in the multithreaded Geant4 11.5.0 MT codebase.",
        "<b>Part III (Chapters 7 to 10):</b> Presents all 18 completed Geant4 runs, dual ICRP 74 / ICRU 95 + capture-gamma dosimetry, TAEC 2023 door safety trade-offs, ICRP 103 patient organ risk (70 Gy 3D-CRT/IMRT/VMAT), all 7 controlled parametric studies, and NCRP-151 analytical benchmarking.",
        "<b>Part IV (Chapters 11 to 13):</b> Walks screen-by-screen through the Python FastAPI REST API, all 11 interactive React workspaces, the CAD-faithful 3D bunker, and the GLSL mathematics behind all 8 volumetric particle-spreading modes.",
        "<b>Part V (Chapters 14 to 17 &amp; Extended Technical Compendium):</b> Delivers curriculum mappings, 3 ready-to-teach 90-minute lesson plans, 25 oral-defense viva Q&As, 15 worked problems, full annotated C++/Python/GLSL source walkthroughs, the complete scenario-by-scenario P01–P11 data atlas, and an 80-term scientific glossary.",
    ])

    # -------------------------------------------------------------------------
    # EXECUTIVE SUMMARY TABLE OF KEY VERIFIED FINDINGS
    # -------------------------------------------------------------------------
    add_h2(story, "FM.1", "Executive Summary of Verified Geant4 11.5.0 MT Findings")
    g0 = data["stageB"]["orci_room_15MV_g0"]
    g0p = {p["pos_id"]: p for p in g0["positions"]}
    sa15 = data["stageA"]["vitalbeam_15MV"]
    sa10 = data["stageA"]["vitalbeam_10MV"]
    anthro = data["stageB"]["orci_room_15MV_anthro"]
    add_table(
        story,
        ["Research Dimension", "Verified Quantitative Result (Geant4 11.5.0 MT)", "Clinical / Safety Meaning at ORCI"],
        [
            ["15 MV Source Strength Q_n", f"{sa15['summary']['normalized_Qn_n_per_Gy']:.2e} n/Gy ({100*sa15['summary']['leakage_fraction']:.1f}% leakage, ESS=168.6)", "Primary photoneutron source dominated by tungsten target, collimator & jaws."],
            ["10 MV & 6 MV Energy Scaling", f"10 MV: {sa10['summary']['normalized_Qn_n_per_Gy']:.2e} n/Gy (21.9x lower); 6 MV: 0 events", "Confirms strict physical (gamma,n) threshold behavior; 6 MV is neutron-free."],
            ["Peak Room Dose (P02)", f"H*(10) = {g0p['P02']['Hstar10_mSv_per_Gy']:.2e} mSv/Gy (ICRU 95 H* = {g0p['P02']['Hstar_ICRU95_mSv_per_Gy']:.2e})", "Highest dose lies immediately above patient isocentre; ICRU 95 is ~0.71x ICRP 74."],
            ["L-Maze Attenuation (P08->P10)", f"{g0['maze_attenuation']['P08_to_P10']['ratio']:.1f}x reduction over 6.35 m (TVD = {g0['maze_attenuation']['P08_to_P10']['tvd_m']:.2f} m)", "Single-bend concrete maze dramatically cools and attenuates fast leakage neutrons."],
            ["Door Shielding Verdict", "Unshielded P10: 34.73 mSv/yr vs. BPE+Pb P11: < 7.33 mSv/yr (25% / 3x IMRT)", "Proves 6 cm Borated PE + 3 cm Pb door is mandatory under TAEC 2023 limits."],
            ["P11 Secondary Capture-Gamma", f"{g0p['P11']['phi_gamma_per_Gy']:.0f} g/cm2/Gy -> H*_g(10) = {g0p['P11']['Hstar10_capture_gamma_mSv_per_Gy']:.2e} mSv/Gy", "Real capture-gamma field persists outside door even with 0 scored neutrons."],
            ["Patient Organ Dose (70 Gy)", f"w_R = {anthro['patient_dosimetry_summary']['effective_wR']:.2f}; E = 16.0 mSv (3D-CRT) / 48.1 mSv (3x IMRT)", "Lungs receive 29.0 mSv (3D-CRT) to 87.0 mSv (IMRT); matches AAPM TG-158."],
            ["Dar es Salaam Dry Concrete", "0.5% H vs. 1.0% H: P08 thermal 49% vs. 59%; P10 +11.8% higher", "Aged dry concrete hardens maze spectra; shielding design must include hydration margin."],
        ],
        [3.6, 6.2, 7.0],
        caption="Table FM.1: Executive Summary of Verified Quantitative Findings Across the ORCI Neutron Dosimetry Investigation",
    )

    # -------------------------------------------------------------------------
    # TABLE OF CONTENTS (AUTOMATIC 2-PASS PAGE NUMBERS)
    # -------------------------------------------------------------------------
    story.append(PageBreak())
    story.append(Paragraph("FRONT MATTER", STYLES["chap_kicker"]))
    story.append(Paragraph("Table of Contents", STYLES["h1"]))
    toc = TableOfContents()
    toc.levelStyles = [STYLES["toc_0"], STYLES["toc_1"]]
    story.append(toc)

    # -------------------------------------------------------------------------
    # LIST OF SYMBOLS, UNITS & PHYSICAL CONSTANTS
    # -------------------------------------------------------------------------
    story.append(PageBreak())
    story.append(Paragraph("FRONT MATTER", STYLES["chap_kicker"]))
    story.append(Paragraph("List of Symbols, Physical Constants, Acronyms &amp; Units", STYLES["h1"]))
    add_table(
        story,
        ["Symbol / Acronym", "Physical / Mathematical Definition", "SI / Radiotherapy Unit"],
        [
            ["Phi (Phi_tot, Phi_th, Phi_fast)", "Neutron fluence (total, thermal <0.5 eV, epithermal, fast >=0.1 MeV)", "n / cm2 per Gy (n cm^-2 Gy^-1)"],
            ["Q_n", "Accelerator head photoneutron source strength per isocentre photon Gy", "neutrons / Gy"],
            ["H*(10)", "ICRP Publication 74 Ambient Dose Equivalent at 10 mm depth in ICRU sphere", "mSv / Gy (or mSv / yr)"],
            ["H*", "ICRU Report 95 (2020) Ambient Dose (aligned with ICRP 103 effective dose)", "mSv / Gy"],
            ["H*_gamma(10)", "Secondary neutron-capture gamma ambient dose equivalent (ICRP 74 Table A.21)", "mSv / Gy"],
            ["D_T", "Mean organ absorbed dose (energy deposited per unit organ mass)", "mGy / Gy (or Gy)"],
            ["H_T", "ICRP 103 Organ Equivalent Dose (H_T = w_R * D_T)", "mSv / Gy (or mSv / course)"],
            ["E", "ICRP 103 Whole-Body Effective Dose (E = Sum w_T * H_T)", "mSv / Gy (or mSv / course)"],
            ["w_R(E_n), w_T", "ICRP 103 continuous neutron radiation weighting factor & organ tissue weight", "Dimensionless (Sv / Gy)"],
            ["u, xi", "Neutron lethargy u = ln(E_0/E) and mean lethargy gain per elastic collision", "Dimensionless"],
            ["alpha", "Minimum post-collision energy fraction ((A - 1)/(A + 1))^2", "Dimensionless"],
            ["Sigma_t, Sigma_s", "Macroscopic total and scattering neutron cross-sections", "cm^-1"],
            ["ESS", "Kish Effective Sample Size = (Sum w_i)^2 / Sum(w_i^2)", "Effective histories"],
            ["TVD", "Tenth-Value Distance along maze corridor = d / log10(H_1 / H_2)", "metres [m]"],
            ["S(alpha, beta)", "ENDF/B-VIII.0 bound-atom molecular thermal neutron scattering kernel (<4 eV)", "Double-diff. cross-section"],
            ["R_Y(theta)", "3x3 right-handed IEC gantry rotation matrix around patient couch Y-axis", "Orthogonal matrix"],
            ["W, T_r, M_IMRT", "Weekly photon workload [Gy/wk], occupancy factor, IMRT MU modulation factor", "Gy/wk; dimensionless"],
            ["ORCI / TAEC", "Ocean Road Cancer Institute / Tanzania Atomic Energy Commission", "Dar es Salaam, Tanzania"],
            ["BPE / Pb / W", "Borated Polyethylene (5 wt% B) / Lead (Z=82) / Tungsten (Z=74)", "Shielding & head materials"],
            ["GB01", "Geant4 generic cross-section biasing variance-reduction framework (x200)", "Weight-preserving bias"],
        ],
        [3.6, 9.2, 4.0],
        caption="Table FM.2: Standardized Mathematical Symbols, Dosimetric Quantities, and Acronyms Used Throughout This Monograph",
    )


def build_pdf():
    snap_path = ASSETS_DIR / "dataset_snapshot.json"
    data = json.loads(snap_path.read_text(encoding="utf-8"))

    out_dir = ROOT / "docs"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_pdf = out_dir / "ORCI_Neutron_Dosimetry_Complete_Teaching_Monograph.pdf"

    story = []
    add_front_matter(story, data)
    build_part1(story, data)
    build_part2(story, data)
    build_part3(story, data)
    build_part4(story, data)

    # Import optional deep-dive compendium (Part VI) if present
    try:
        from chapters_part5_compendium import build_part5_compendium
        build_part5_compendium(story, data)
    except ImportError:
        pass

    doc = MonographDocTemplate(
        str(out_pdf),
        title="ORCI Spatial Neutron Dosimetry: Complete Teaching Monograph",
        author="ORCI Neutron Dosimetry Simulation Laboratory",
    )
    doc.multiBuild(story)

    reader = PdfReader(str(out_pdf))
    n_pages = len(reader.pages)
    # Verify zero em-dashes in rendered PDF text
    em_hits = sum((pg.extract_text() or "").count("\u2014") for pg in reader.pages)
    print(f"PDF_BUILT: {out_pdf}")
    print(f"PAGE_COUNT: {n_pages}")
    print(f"FILE_SIZE_MB: {out_pdf.stat().st_size / (1024*1024):.2f}")
    print(f"PDF_EM_DASHES: {em_hits}")


if __name__ == "__main__":
    build_pdf()
