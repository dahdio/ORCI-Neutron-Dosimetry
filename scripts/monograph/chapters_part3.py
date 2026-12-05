"""
Part III (second half) & Part IV (first half) of the ORCI Neutron Dosimetry Teaching Monograph:
  Chapter 9: Controlled Parametric Studies (Experiments 8.1 to 8.7 - All 12 Stage B Runs)
  Chapter 10: Analytical Benchmarking (NCRP-151, Wu-McGinley, Kersey) & Validation
  Chapter 11: Full-Stack Web Architecture (FastAPI Backend + React Frontend)
  Chapter 12: Complete User & Teacher Guide to All 11 Web Application Workspaces
"""
from __future__ import annotations
from pdf_style import (
    add_box, add_bullets, add_chapter, add_equation, add_figure,
    add_h2, add_h3, add_p, add_part_divider, add_table,
)


def build_part3(story: list, data: dict):
    sa = data["stageA"]
    sb = data["stageB"]
    g0 = sb["orci_room_15MV_g0"]
    g0_pos = {p["pos_id"]: p for p in g0["positions"]}
    bench = g0["analytical_benchmark"]

    # =========================================================================
    # CHAPTER 9
    # =========================================================================
    add_chapter(
        story, 9,
        "Controlled Parametric Studies (Experiments 8.1 to 8.7)",
        [
            "Quantify how photon beam energy (15 MV vs. 10 MV vs. 6 MV negative control) controls photoneutron source strength Q_n and bunker ambient dose.",
            "Explain the dual physical mechanism behind Clinical Field Size Sensitivity (0x0, 5x5, 10x10, 20x20 cm2) across tungsten jaw interception and photon output factor.",
            "Demonstrate isotropic head-proximity physics across all 4 equalized 60,000-history gantry orientations (0, 90, 180, 270 deg).",
            "Analyze tropical concrete dehydration sensitivity (0.5 wt% vs. 1.0 wt% vs. 2.0 wt% H), orthogonal History x Energy populations, and Patient-Present vs. Room-Only scatter.",
        ],
    )

    add_h2(story, "9.1", "Experiment 8.1: Photon Beam Energy Comparison (15 MV vs. 10 MV vs. 6 MV)")
    add_p(
        story,
        "A classic experimental control in nuclear physics varies a single independent variable (incident electron "
        "energy) across three operating points while holding the entire VitalBeam head and ORCI bunker geometry "
        "fixed. Table 9.1 summarizes our verified Stage A and Stage B Geant4 results across 15 MV, 10 MV (boosted "
        "to 350,000 primary electrons to yield 213 independent leakage records), and the 6 MV negative control."
    )
    e10 = sb["orci_room_10MV_g0"]
    e10_pos = {p["pos_id"]: p for p in e10["positions"]}
    exp81_rows = [
        [
            "15 MV VitalBeam",
            f"{sa['vitalbeam_15MV']['summary']['n_primary_electrons']:,}",
            f"{sa['vitalbeam_15MV']['summary']['photoneutrons_born_raw']:,}",
            f"{sa['vitalbeam_15MV']['summary']['normalized_Qn_n_per_Gy']:.2e}",
            f"{100*sa['vitalbeam_15MV']['summary']['leakage_fraction']:.1f}%",
            f"{g0_pos['P02']['Hstar10_mSv_per_Gy']:.2e}",
            f"{g0_pos['P08']['Hstar10_mSv_per_Gy']:.2e}",
            f"{g0_pos['P10']['Hstar10_mSv_per_Gy']:.2e}",
        ],
        [
            "10 MV VitalBeam",
            f"{sa['vitalbeam_10MV']['summary']['n_primary_electrons']:,}",
            f"{sa['vitalbeam_10MV']['summary']['photoneutrons_born_raw']:,}",
            f"{sa['vitalbeam_10MV']['summary']['normalized_Qn_n_per_Gy']:.2e}",
            f"{100*sa['vitalbeam_10MV']['summary']['leakage_fraction']:.1f}%",
            f"{e10_pos['P02']['Hstar10_mSv_per_Gy']:.2e}",
            f"{e10_pos['P08']['Hstar10_mSv_per_Gy']:.2e}",
            f"{e10_pos['P10']['Hstar10_mSv_per_Gy']:.2e}",
        ],
        [
            "6 MV Negative Control",
            f"{sa['vitalbeam_06MV_control']['summary']['n_primary_electrons']:,}",
            "0",
            "0",
            "N/A",
            "0 (No source)",
            "0 (No source)",
            "0 (No source)",
        ],
    ]
    add_table(
        story,
        ["Beam Mode", "Stage A e-", "Born (raw)", "Q_n [n/Gy]", "Leak %", "P02 H*(10)", "P08 H*(10)", "P10 H*(10)"],
        exp81_rows,
        [2.7, 1.9, 1.7, 2.2, 1.4, 2.3, 2.3, 2.3],
        caption="Table 9.1: Experiment 8.1 Photon Energy Comparison (All H*(10) in mSv/Gy; 6 MV Validates Zero Production Below Threshold)",
        right_cols={1, 2, 3, 4, 5, 6, 7},
    )
    add_p(
        story,
        "Dropping beam energy from 15 MV to 10 MV reduces photoneutron source strength Q_n by a factor of "
        "<b>21.9x</b> (from 2.76e+11 down to 1.26e+10 n/Gy), because only the thin upper tail of the 10.5 MeV "
        "bremsstrahlung spectrum exceeds the 6.19 to 8.07 MeV tungsten (gamma,n) thresholds. Consequently, "
        "inner-maze dose at P08 drops by ~45x and door dose at P10 drops by ~12x! At 6 MV, zero events confirm "
        "that our physics list has no spurious photonuclear leakage below threshold."
    )

    add_h2(story, "9.2", "Experiment 8.2: 15 MV Clinical Field Size Sensitivity (0x0 to 20x20 cm2)")
    add_p(
        story,
        "A common student misconception is that a wider clinical radiation field must create more neutrons. "
        "Geant4 proves the exact opposite! Narrowing the 7.8 cm thick tungsten secondary jaws from 20x20 cm2 "
        "down to 5x5 cm2 increases photoneutron yield per delivered tumour Gy by <b>+54%</b> via two compounding "
        "physical mechanisms: (1) narrower jaws slide directly into the intense central photon cone, increasing "
        "secondary-jaw tungsten birth share from 21.0% up to 27.9%; and (2) smaller fields reduce phantom-scatter "
        "photon dose at isocentre (lower clinical output factor), requiring more primary electrons (more Monitor "
        "Units) to deliver 1 Gy to the tumour! Closed jaws (0x0 cm2) represent the standard NCRP-151 IMRT leakage "
        "worst case normalized per 100 MU (1 reference 10x10 cm2 Gy)."
    )
    fs_specs = [
        ("0x0 cm2 (Closed / IMRT)", "vitalbeam_15MV_fs00", "orci_room_15MV_fs00"),
        ("5x5 cm2 (Small Boost)", "vitalbeam_15MV_fs05", "orci_room_15MV_fs05"),
        ("10x10 cm2 (Reference)", "vitalbeam_15MV", "orci_room_15MV_g0"),
        ("20x20 cm2 (Large Pelvic)", "vitalbeam_15MV_fs20", "orci_room_15MV_fs20"),
    ]
    fs_rows = []
    for lbl, sak, sbk in fs_specs:
        s_a = sa[sak]
        s_b = sb[sbk]
        jcomp = next((c["fraction_pct"] for c in s_a["component_stats"] if "Secondary" in c["component"]), 0.0)
        pm = {p["pos_id"]: p for p in s_b["positions"]}
        fs_rows.append([
            lbl,
            f"{s_a['summary']['n_primary_electrons']:,}",
            f"{jcomp:.1f}%",
            f"{s_a['summary']['normalized_Qn_n_per_Gy']:.2e}",
            f"{s_b['meta']['n_stageB_histories']:,}",
            f"{pm['P02']['Hstar10_mSv_per_Gy']:.2e}",
            f"{pm['P08']['Hstar10_mSv_per_Gy']:.2e}",
            f"{pm['P10']['Hstar10_mSv_per_Gy']:.2e}",
        ])
    add_table(
        story,
        ["Clinical Field Size", "Stage A e-", "Jaw Yield %", "Q_n [n/Gy]", "Stage B N", "P02 H*(10)", "P08 H*(10)", "P10 H*(10)"],
        fs_rows,
        [3.3, 1.8, 1.7, 2.2, 1.7, 2.0, 2.0, 2.1],
        caption="Table 9.2: Experiment 8.2 Independent Stage A + Stage B Clinical Field Size Sensitivity (All 4 Jaw Settings Completed)",
        right_cols={1, 2, 3, 4, 5, 6, 7},
    )
    add_figure(
        story,
        "fig09_energy_and_fieldsize.png", "9.1",
        "(a) Experiment 8.1 logarithmic drop in Q_n from 15 MV to 10 MV and zero control at 6 MV; (b) Experiment 8.2 inverse dependence of Q_n and secondary tungsten jaw birth fraction on clinical field size.",
    )

    add_h2(story, "9.3", "Experiment 8.3: Four Equalized 60,000-History Gantry Orientations")
    add_p(
        story,
        "All four cardinal IEC gantry orientations (`0 deg`, `90 deg`, `180 deg`, `270 deg`) were executed as "
        "independent 60,000-history Geant4 Stage B runs using the exact 3D rotation matrix R_Y(theta) derived "
        "in Chapter 5. Table 9.3 confirms our linear-algebraic prediction cleanly: rotating the gantry to 90 deg "
        "moves the neutron-leaking LINAC head to x = +100 cm (maximizing East Primary Wall dose at P04), whereas "
        "270 deg moves the head to x = -100 cm (2.0 m closer to the maze throat, roughly doubling P08 and "
        "elevating P10 door dose!)."
    )
    g_rows = []
    for lbl, gid in [
        ("Gantry 0 deg (Downward, Baseline)", "orci_room_15MV_g0"),
        ("Gantry 90 deg (Beam -> Maze, Head +X)", "orci_room_15MV_g90"),
        ("Gantry 180 deg (Upward -> Ceiling)", "orci_room_15MV_g180"),
        ("Gantry 270 deg (Beam -> East, Head -X)", "orci_room_15MV_g270"),
    ]:
        d = sb[gid]
        pm = {p["pos_id"]: p for p in d["positions"]}
        g_rows.append([
            lbl,
            f"{d['meta']['n_stageB_histories']:,}",
            f"{pm['P02']['Hstar10_mSv_per_Gy']:.2e}",
            f"{pm['P04']['Hstar10_mSv_per_Gy']:.2e}",
            f"{pm['P08']['Hstar10_mSv_per_Gy']:.2e} (+/-{100*pm['P08']['rel_stat_unc_combined']:.1f}%)",
            f"{pm['P10']['Hstar10_mSv_per_Gy']:.2e}",
        ])
    add_table(
        story,
        ["Gantry Scenario (15 MV, 10x10 cm2)", "Stage B N", "P02 H*(10)", "P04 East Wall", "P08 Inner Maze (+/-1s)", "P10 Maze Door"],
        g_rows,
        [4.5, 1.7, 2.2, 2.3, 3.6, 2.5],
        caption="Table 9.3: Experiment 8.3 Equalized 60,000-History 4-Gantry Orientation Comparison [mSv/Gy]",
        right_cols={1, 2, 3, 4, 5},
    )

    add_h2(story, "9.4", "Experiment 8.5: Tropical Concrete Hydrogen Sensitivity (0.5% vs. 1.0% vs. 2.0% H)")
    add_p(
        story,
        "In Dar es Salaam's warm coastal climate, Portland concrete walls gradually lose free and loosely bound "
        "water over decades of structural aging, shifting concrete hydrogen mass fraction from the nominal "
        "1.0 wt% H reference down toward <b>0.5 wt% H</b>. Conversely, freshly cured or water-rich concrete can "
        "reach <b>2.0 wt% H</b>. We executed three independent Geant4 Stage B simulations using `TS_H_of_Water` "
        "at 0.5%, 1.0%, and 2.0 wt% H. Table 9.4 and Figure 9.2 reveal a textbook monotonic moderation trend: "
        "dehydrating concrete from 2.0% -> 1.0% -> 0.5% H drops the inner-maze P08 thermal fraction monotonically "
        "from <b>78% -> 59% -> 49%</b>, hardens the maze spectrum, and raises maze-door dose at P10 from "
        "<b>3.61e-4 -> 7.81e-4 -> 8.73e-4 mSv/Gy (+11.8% above reference, 2.4x above 2.0% H)</b>!"
    )
    p05 = {p["pos_id"]: p for p in sb["orci_room_15MV_H05pct"]["positions"]}
    p20 = {p["pos_id"]: p for p in sb["orci_room_15MV_H2pct"]["positions"]}
    h_rows = []
    for p1 in g0["positions"]:
        pid = p1["pos_id"]
        a, b_ref, c = p05[pid], p1, p20[pid]
        if b_ref["stat_status"] == "unresolved":
            h_rows.append([pid, p1["label"], "UB only", "UB only", "UB only", "N/A", "0% / 0% / 0%"])
        else:
            d_pct = 100.0 * (a["Hstar10_mSv_per_Gy"] - b_ref["Hstar10_mSv_per_Gy"]) / b_ref["Hstar10_mSv_per_Gy"]
            h_rows.append([
                pid, p1["label"],
                f"{a['Hstar10_mSv_per_Gy']:.2e}",
                f"{b_ref['Hstar10_mSv_per_Gy']:.2e}",
                f"{c['Hstar10_mSv_per_Gy']:.2e}",
                f"{d_pct:+.1f}%",
                f"{a['thermal_pct']:.0f}% / {b_ref['thermal_pct']:.0f}% / {c['thermal_pct']:.0f}%",
            ])
    add_table(
        story,
        ["Pos", "Location", "0.5% H (Dry)", "1.0% H (Ref)", "2.0% H (High)", "D(0.5 vs 1.0)", "Thermal % (0.5/1.0/2.0)"],
        h_rows,
        [1.1, 3.6, 2.2, 2.2, 2.2, 2.1, 3.4],
        caption="Table 9.4: Experiment 8.5 Three-Way Concrete Hydrogen Moisture Sensitivity [H*(10) in mSv/Gy]",
        right_cols={2, 3, 4, 5, 6},
    )
    add_figure(
        story,
        "fig10_gantry_and_concrete_h.png", "9.2",
        "(a) Experiment 8.3 four-gantry spatial comparison across P02, P04, P08, and P10; (b) Experiment 8.5 monotonic increase in maze ambient dose as concrete dehydrates from 2.0 wt% H to 1.0 wt% H and 0.5 wt% H.",
    )

    add_h2(story, "9.5", "Experiments 8.6 & 8.7: Orthogonal Populations, Spectral Cooling & Patient Scatter")
    add_p(
        story,
        "Experiment 8.6 prevents a classic dosimetry taxonomy error: mixing 'Direct / Scattered' with 'Thermal / "
        "Fast' into a single pie chart that exceeds 100%! In our Geant4 `RoomScorer.cc`, <b>Transport History</b> "
        "(Uncollided + Room-Scattered = 100%) and <b>Kinetic Energy Group</b> (Thermal + Epithermal + Fast = 100%) "
        "are scored as strictly orthogonal classifications. Figure 9.3 traces the complete 60-bin lethargy "
        "spectral cooling from P02 (fast peak near 0.5 MeV) down through P04, P08, P09, and P10 (thermal peak "
        "near 0.025 eV). Meanwhile, Experiment 8.7 compares matched 25,000-history runs with the 83.65 kg ICRP "
        "110 patient phantom (`orci_room_15MV_anthro`) versus an empty room (`orci_room_15MV_room_only`), "
        "demonstrating localized moderation and self-shielding around P02/P03 while far-field maze dose remains "
        "dominated by concrete wall albedo."
    )
    add_figure(
        story,
        "fig11_spectral_evolution.png", "9.3",
        "Evolution of the Geant4 60-bin lethargy neutron spectrum E dPhi/dE from P02 (isocentre, fast-dominated) through P04 (primary wall), P08 (inner maze), P09 (mid-maze), to P10 (inside maze door), visualizing hydrogen thermalization across ten decades of energy.",
    )

    # =========================================================================
    # CHAPTER 10
    # =========================================================================
    add_chapter(
        story, 10,
        "Analytical Benchmarking (NCRP-151, Wu-McGinley, Kersey) & Validation",
        [
            "Explain the strict scientific distinction between Computational Verification (analytical benchmarking) and Experimental Validation (physical detector measurement).",
            "Evaluate NCRP Report No. 151 Eq. 2.16 (Location A fluence), Wu-McGinley Eq. 2.17 (outer maze dose), and Kersey Eq. 2.18 step-by-step using ORCI's exact room geometry.",
            "Compute segment-by-segment maze attenuation factors and effective Tenth-Value Distances (TVD) with propagated uncertainty.",
            "Outline the physical measurement validation protocol (Bonner spheres, rem counters, TLD-600/700) ready for import into Section 09.",
        ],
    )

    add_h2(story, "10.1", "Exact NCRP Report No. 151 Analytical Equations Applied to ORCI")
    add_p(
        story,
        "Before trusting any complex 3D Monte Carlo code, medical physicists benchmark it against established "
        "empirical shielding formulas from <b>NCRP Report No. 151 (2005)</b> and <b>IAEA Safety Reports Series "
        "No. 47 (2006)</b>. Note carefully: agreement with NCRP-151 confirms our Monte Carlo transport is "
        "physically sound (<i>computational verification</i>), but it is NOT <i>experimental validation</i> "
        "until physical neutron detectors are measured inside the actual ORCI bunker!"
    )
    add_equation(story, "eq_15_ncrp151.png", "Eq. 10.1", "NCRP-151 Eq. 2.16 inner-maze fluence phi_A (direct + scattered + thermal) and Wu-McGinley Eq. 2.17 outer-maze neutron dose H_nD.")
    add_equation(story, "eq_16_kersey_tvd.png", "Eq. 10.2", "Kersey's empirical maze formula (NCRP-151 Eq. 2.18) and effective Tenth-Value Distance (TVD).")

    g_in = bench["geometry_inputs"]
    p08_b = bench["location_A_P08"]
    p10_b = bench["outer_maze_P10"]
    att = g0["maze_attenuation"]

    add_box(
        story, "example",
        "Example 10.1: Step-by-Step NCRP-151 Hand Calculation for the ORCI Bunker",
        [
            f"<b>ORCI Geometric Inputs:</b> Q_n = {g_in['Qn_n_per_Gy']:.2e} n/Gy; interior room surface area S_r = 2*(7.0*6.2 + 7.0*3.0 + 6.2*3.0) = <b>{g_in['S_r_m2']:.1f} m2</b> (1.66 x 10^6 cm2); isocentre-to-P08 distance d_1 = sqrt(4.05^2 + 2.10^2) = <b>{g_in['d1_m']:.3f} m</b> (456.2 cm); maze length d_2 = <b>{g_in['d2_m']:.2f} m</b>; cross-section S_1 = A_r = 2.0 x 3.0 = <b>{g_in['S1_m2']:.1f} m2</b>; maze TVD parameter T_N = 2.06 * sqrt(6.0) = <b>{g_in['T_N_m']:.3f} m</b>.",
            f"<b>1. NCRP-151 Eq. 2.16 at Location A (P08) for Tungsten Head (beta = 0.85):</b> Direct = {p08_b['beta_085_tungsten']['direct']:.2e}, Scattered = {p08_b['beta_085_tungsten']['scattered']:.2e}, Thermal = {p08_b['beta_085_tungsten']['thermal']:.2e} -> Total phi_A = <b>{p08_b['beta_085_tungsten']['total']:.2e} n/cm2/Gy</b>. Geant4 P08 = <b>{p08_b['geant4_phi']:.2e} n/cm2/Gy</b> ({p08_b['diff_vs_beta085_pct']:+.1f}%).",
            f"<b>2. Wu-McGinley Eq. 2.17 at Outer Maze (P10):</b> beta=0.85 predicts <b>{p10_b['wu_mcginley_beta085_mSv_per_Gy']:.2e} mSv/Gy</b>; beta=1.00 predicts <b>{p10_b['wu_mcginley_beta100_mSv_per_Gy']:.2e} mSv/Gy</b>; Kersey Eq. 2.18 predicts <b>{p10_b['kersey_mSv_per_Gy']:.2e} mSv/Gy</b>.",
            f"<b>3. Geant4 P10 Result:</b> <b>{p10_b['geant4_Hstar10_mSv_per_Gy']:.2e} mSv/Gy</b> (+/-{p10_b['geant4_unc_pct']:.1f}% 1s). Why is Geant4 slightly lower than NCRP-151 empirical formulas? Because NCRP-151 formulas deliberately embed conservative safety margins and omit the exact concrete S(a,b) capture absorption and detailed 3D room/couch attenuation modelled explicitly by Geant4!",
            f"<b>4. Maze Attenuation & Effective TVD:</b> From P08 to P10 (6.35 m), Geant4 measures a <b>{att['P08_to_P10']['ratio']:.1f}x</b> reduction ({att['P08_to_P10']['reduction_pct']:.1f}%), giving an effective TVD = 6.35 / log10({att['P08_to_P10']['ratio']:.1f}) = <b>{att['P08_to_P10']['tvd_m']:.2f} m</b> (matching typical 3.5 to 5.0 m published concrete maze TVDs!).",
        ],
    )
    add_figure(
        story,
        "fig12_analytical_benchmark.png", "10.1",
        "(a) Vault spatial fluence benchmark comparing Geant4 11.5.0 MT against the IAEA SRS-47 / McCall empirical formula across P02 to P07; (b) Outer maze entrance P10 comparison between Geant4, Wu-McGinley Eq. 2.17 (beta=0.85 & 1.00), and Kersey Eq. 2.18.",
    )

    add_h2(story, "10.2", "Physical Experimental Validation Protocol (Pending ORCI / TAEC Survey)")
    add_p(
        story,
        "To complete true experimental validation in Phase II at ORCI Dar es Salaam, Section 09 of the web app "
        "provides a live JSON/form measurement importer (`POST /api/measurements/import`) that computes exact "
        "ratio and z-score residuals against Geant4. Recommended clinical instrumentation for an ORCI/TAEC survey "
        "includes: (1) a calibrated <b>extended-range BF3 / He-3 neutron rem counter</b> (e.g. Berthold LB 6411 "
        "or WENDI-II) at P08, P09, P10, and P11 (outside vault where pulse pile-up from primary X-rays is absent); "
        "(2) <b>passive paired TLD-600 (6LiF) / TLD-700 (7LiF)</b> or <b>CR-39 solid-state nuclear track "
        "detectors</b> inside the vault (P02 to P07) where active electronic detectors saturate in the intense "
        "pulsed photon beam; and (3) a <b>Bonner Sphere Spectrometer</b> to verify the thermal-to-fast spectral "
        "transition predicted in Figure 9.3."
    )

    # =========================================================================
    # PART IV DIVIDER + CHAPTERS 11 & 12
    # =========================================================================
    add_part_divider(
        story,
        "PART IV",
        "Full-Stack Web Laboratory, All 11 Workspaces & 3D Volumetric Visualization",
        (
            "A central achievement of this project is transforming raw Geant4 C++ CSV and JSON outputs into "
            "an interactive, publication-grade web laboratory. This part documents the Python FastAPI backend, "
            "the React + Vite + Tailwind + Three.js frontend, a complete walkthrough of all 11 workspaces, "
            "and the mathematical rendering shaders powering our 8 volumetric 3D particle-spreading modes."
        ),
        [
            "Chapter 11: Full-Stack Web Architecture (FastAPI Backend + React Frontend)",
            "Chapter 12: Complete User & Teacher Guide to All 11 Web Application Workspaces",
            "Chapter 13: The 3D Interactive Bunker & 8 Scientific Visualization Modes (Three.js + GLSL)",
        ],
    )

    # =========================================================================
    # CHAPTER 11
    # =========================================================================
    add_chapter(
        story, 11,
        "Full-Stack Web Architecture (FastAPI Backend + React Frontend)",
        [
            "Explain the role of every technology in the project stack (Geant4 C++17, Python FastAPI, NumPy, Uvicorn, React 18, Vite, Tailwind CSS, Three.js WebGL, SVG).",
            "Map all 12 REST API endpoints in backend/server.py and trace how raw Geant4 files become JSON payloads.",
            "Describe how background thread locking (_run_lock), eager prefetching (?lite=1), and UTF-8 BOM handling ensure rock-solid scientific reliability.",
            "Explain the strict UI/UX design system (monochrome dark glassmorphism, semantic color coding, zero visual clutter, and scientific transparency).",
        ],
    )

    add_h2(story, "11.1", "Complete Technology Stack & What Each Tool Does")
    add_table(
        story,
        ["Layer", "Technology / Library", "Exact Role in ORCI Neutron Dosimetry Lab"],
        [
            ["Monte Carlo Physics Engine", "Geant4 11.5.0 MT (C++17, CMake, MSVC/GCC)", "Simulates electron bremsstrahlung, (gamma,n) photoneutron birth, 3D bunker/maze transport, S(a,b) moderation, capture gammas, and ICRP 110 organ energy deposition."],
            ["Scientific API Server", "Python 3 + FastAPI + Uvicorn + NumPy + Pydantic", "Reads verified Geant4 CSV/JSON files, computes ICRU 95 H*, capture-gamma H*_g, ICRP 103 spectrum-folded w_R, 95% Poisson upper bounds, NCRP-151 benchmarks, and spawns live Geant4 runs."],
            ["Interactive Frontend UI", "React 18 + Vite 6 + Tailwind CSS", "Renders the 11 research workspaces, reactive calculators (TAEC door trade-off, 70 Gy IMRT organ dose), eager data prefetching, and responsive dark-glass layout."],
            ["3D Scientific Graphics", "Three.js (WebGL2) + Custom GLSL Shaders", "Renders the architectural ORCI bunker, rotating LINAC gantry, translucent ICRP 110 patient phantom, and all 8 real-data neutron transport visualization modes."],
            ["2D Scientific Plotting", "Custom Precision SVG Components", "Renders exact logarithmic Dose-versus-Distance charts, 60-bin lethargy spectra, 2D spatial heatmaps, and IEC gantry diagrams with crisp vector scalability."],
            ["Version Control & Hosting", "Git + GitHub + Vercel + HF Docker Space", "Preserves reproducible source code, macros, and all 18 completed datasets; enables one-click online hosting."],
        ],
        [3.1, 4.4, 9.3],
        caption="Table 11.1: Complete End-to-End Project Technology Stack and Architectural Responsibilities",
    )

    add_h2(story, "11.2", "Complete REST API Reference (backend/server.py)")
    add_p(
        story,
        "The FastAPI backend serves both the static compiled React bundle (`frontend/dist/`) at `/` and all "
        "scientific JSON endpoints under `/api/*` on `http://localhost:8000` (eliminating CORS friction in "
        "all-in-one local mode while enabling cross-origin access for Vercel + Docker cloud deployment)."
    )
    add_table(
        story,
        ["HTTP Method & Endpoint", "Key Function / Response Payload"],
        [
            ["GET /api/health", "Returns engine version string, executable readiness, Geant4 data availability, and 5 verification milestones (compiled, geometry_checked, simulation_completed, computationally_benchmarked, experimentally_validated)."],
            ["GET /api/provenance", "Returns FACILITY_PARAMETERS, MATERIAL_VERIFICATION, DATA_PROVENANCE_TABLE, TAEC 2023 statutory limits, and full ICRP 74 / ICRU 95 log-log conversion curves."],
            ["GET /api/config", "Serves raw JSON facility baseline configs from config/facility/orci_linac.json and treatment_room.json."],
            ["GET /api/scenarios", "Auto-discovers every *_positions.csv in output/dose_maps/, enriching each with human labels, gantry angle, concrete H%, history count, phantom mode, and 3D volume status."],
            ["GET /api/stageA/{dataset_id}", "Parses Stage A summary JSON, birth/leakage CSVs, Kish ESS, source 1-sigma, component yield breakdown, and 41-bin birth vs. leakage lethargy spectra."],
            ["GET /api/stageB/{id}?lite=1", "Full scientific payload: P01-P11 dual dosimetry + capture-gamma H*_g + 95% UB, 60-bin spectra, ICRP 103 w_R & organ H_T, NCRP-151 benchmarks, maze attenuation, and (when lite=0) 2D heatmap, 48x32x14 3D voxel grid, and 3D trajectories."],
            ["POST /api/run", "Thread-locked (_run_lock) live Geant4 launcher: validates RunRequest via Pydantic, writes dynamic .mac file, picks field-size-matched Stage A phase space, and executes orci_neutron.exe in a background daemon thread."],
            ["GET /api/run/status", "Polls live execution status (idle/running/completed/failed), percentage progress parsed from Geant4 '--> Event' output, and rolling 300-line console log."],
            ["GET / POST /api/measurements", "Loads or saves imported physical ORCI survey data (output/imported_measurements.json) and updates the experimentally_validated milestone."],
            ["GET /api/download/{kind}/{id}", "Streams raw reproducible Geant4 CSV/JSON files (positions, spectra, map2d, volume3d, trajectories, organ_doses, meta, stageA_summary)."],
            ["GET /api/report/{scenario_id}", "Dynamically generates a complete Markdown scientific report containing provenance, P01-P11 table, NCRP-151 benchmarks, and TAEC 2023 limitations."],
        ],
        [4.8, 12.0],
        caption="Table 11.2: Complete FastAPI Backend Endpoint Inventory (backend/server.py)",
    )

    add_h2(story, "11.3", "Engineering Robustness Highlights Learned During Development")
    add_bullets(story, [
        "<b>Performance Optimization (?lite=1 Eager Prefetching):</b> Loading 12 scenarios with full 21,504-voxel 3D JSON arrays on initial page load would transfer >30 MB. Adding a `?lite=1` query flag skips 3D voxels and trajectories for comparison tables (`8.1`, `8.2`, `8.5`), making Section 08 populate instantaneously with zero '0' loading glitches!",
        "<b>Windows PowerShell UTF-8 BOM Protection:</b> Windows PowerShell 5.1 writes a hidden 3-byte UTF-8 Byte Order Mark (BOM) that crashes Python's standard `json.loads()`. Switching `read_json_safe()` to `encoding='utf-8-sig'` guarantees crash-free JSON parsing across Windows and Linux.",
        "<b>UI Design Discipline:</b> Monochrome `#050505` black + `#FFFFFF` dark glassmorphism preserves false-color scientific clarity on heatmaps and 3D volumetric fog. Primary actions use deep emerald (`#075C3B`); stop/reset/hide actions use pure crimson (`#CC0000`); Lucide icons appear strictly inside the collapsible left `<aside>` navigation bar.",
    ])

    # =========================================================================
    # CHAPTER 12
    # =========================================================================
    add_chapter(
        story, 12,
        "Complete User & Teacher Guide to All 11 Web Application Workspaces",
        [
            "Navigate and demonstrate all 11 workspaces (01 Overview through 11 Reports & Data) confidently during a live university thesis defense or classroom lecture.",
            "Explain the exact scientific meaning of every KPI card, interactive control, dropdown, chart toggle, and status badge in the interface.",
            "Use the Scenario Selector, 3D Mode Switcher, TAEC Door Calculator, and 70 Gy IMRT Organ Calculator to answer live 'what-if' questions from examiners.",
        ],
    )

    add_p(
        story,
        "The web application is organized into <b>11 numbered research workspaces</b> accessible from the fixed "
        "left navigation sidebar (which collapses smoothly via the red `Hide` button for full-screen presentations). "
        "A persistent top header displays the active dataset quality badge (e.g., `PRODUCTION · 1/11 <=10%`) and "
        "a global <b>Scenario Selector</b> dropdown that switches the entire laboratory seamlessly between all 12 "
        "completed Geant4 Stage B datasets plus any live runs triggered in Section 03."
    )

    workspaces = [
        (
            "Workspace 01: Overview (Executive Hero Dashboard)",
            "App.jsx",
            "Opens with 5 glass KPI cards (Neutron Source Q_n with Stage A +/-1s, Head Leakage %, 11 Scoring Positions, Peak H*(10), and Precision Target count). Below sits the 8-column Interactive 3D ORCI Bunker (defaulting to Volumetric 3D Neutron Fog with quick 8-mode dropdown) paired with a 4-column Simulation Summary & toggleable Dose vs. Distance [m] / P01-P11 chart. The lower section presents the 2D Isocentre-Plane H*(10) heatmap, quick-jump buttons, and the live Six Core Research Questions (Q1 to Q6) evidence grid.",
            "During a defense, start here for 60 seconds: orbit the 3D volumetric fog around the L-maze, point to Q1-Q6, and toggle Distance [m] to explain direct-room vs. maze attenuation in one glance.",
        ),
        (
            "Workspace 02: Facility & Geometry",
            "WorkspacesPart1.jsx",
            "Displays an interactive 3D architectural model of the ORCI bunker alongside the complete Facility Provenance Table (distinguishing Verified, Reference, Assumed, and Hypothetical parameters), the 8-material Geant4 S(a,b) Thermal Scattering verification table, and the 3-mode patient phantom documentation (ICRP 110 anthro, slab, room_only).",
            "Use this page whenever an examiner asks 'Did you measure ORCI's exact wall thickness?' Point directly to the transparent Assumed Baseline status tags.",
        ),
        (
            "Workspace 03: Simulation Setup (Live Geant4 Launcher)",
            "WorkspacesPart1.jsx",
            "Provides interactive controls for Run Mode (Preview / Development / Production / Validation), Beam Energy (6 / 10 / 15 MV), Gantry Angle (0 to 360 deg), Clinical Field Size (0 to 20 cm, auto-selecting the matched Stage A phase-space file), Concrete Hydrogen Mass Fraction (0.5 to 4.0 wt% H), Patient Phantom Mode, History Count N, and optional RNG Seed, plus a red 'Reset Defaults' button and green 'Launch Geant4 Simulation' trigger.",
            "Demonstrate live reproducibility: select Preview (2,000 histories), click Launch, and watch Page 10 stream live Geant4 C++ logs until the new dataset loads automatically!",
        ),
        (
            "Workspace 04: LINAC & Neutron Source (Stage A)",
            "WorkspacesPart1.jsx",
            "Features two sub-tabs: (1) an interactive 8-Stage 3D LINAC Head Animation (`LinacInternal3D.jsx`) illustrating electron acceleration, tungsten bremsstrahlung, GDR (gamma,n) births, jaw collimation, and leakage; and (2) Stage A Quantitative Data comparing 15 MV, 10 MV, and 6 MV Negative Control with 5 KPI cards, 3D birth-vertex cutaway, and component contribution bars (+/-1s).",
            "Switch between 15 MV, 10 MV, and 6 MV to show students visually how photoneutron birth vertices vanish completely at 6 MV.",
        ),
        (
            "Workspace 05: Neutron Transport (8-Mode 3D Explorer)",
            "WorkspacesPart1.jsx",
            "Full-width 540 px 3D WebGL stage with quick one-click pill buttons for all 8 visualization modes (`01 3D Fog` through `08 Straight Lines`), a Body Opacity slider for inspecting the translucent ICRP 110 organs, and real-time animation playback controls.",
            "Perfect for teaching physics: compare `08 Straight Lines` (individual free-flight segments) directly against `01 3D Fog` (collective diffusing cloud) and `06 Capture Gammas`.",
        ),
        (
            "Workspace 06: Spatial Results (P01-P11, 2D Maps, 3D Voxels, Spectra)",
            "WorkspacesPart1.jsx",
            "Four dedicated analytical sub-tabs: (1) Master P01-P11 Table with Phi, Capture-gamma H*_g(10), mean energy, orthogonal Uncol/R-Scat & Th/Epi/Fast percentages, combined 1s, and status badges + full-width dedicated Neutron Ambient Dose Equivalent versus Distance from Isocentre chart; (2) 2D Isocentre-Plane Spatial Map (H*(10), Total/Fast/Thermal Phi); (3) 3D Voxel Cutaway (Z-layer slider 2 to 14 & uncertainty mask <=25% / <=50%); (4) Side-by-side 60-bin Lethargy Energy Spectra comparator.",
            "On the Spectra tab, set Location A = P02 and Location B = P09 to show the dramatic shift from the fast 0.5 MeV peak to the 0.025 eV thermal peak!",
        ),
        (
            "Workspace 07: Dosimetry & Assessment (Room Safety + Patient Organs)",
            "WorkspacesPart2.jsx",
            "Strictly separated into two tabs: Workspace A (Radiation Protection) combines ICRP 74 / ICRU 95 toggles, Capture-gamma & Total Induced columns, an interactive TAEC 2023 Annual Exposure Calculator (W, 15 MV %, T_r, weeks, M_IMRT), and the flagship ORCI Maze Door Shielding Trade-Off Verdict Card (P10 Unshielded vs. P11 Shielded). Workspace B (Patient Organ Dosimetry) provides Prescribed Course [Gy] and 1x/3x/5x IMRT/VMAT selectors with ICRP 103 w_R = 16.83 KPI cards and full organ H_T table.",
            "Click `3x IMRT` on the Door Safety card during a defense to watch P10 turn red (`EXCEEDS STAFF 20 mSv/yr`), immediately justifying the 6 cm BPE + 3 cm Pb door!",
        ),
        (
            "Workspace 08: Parametric Studies (Experiments 8.1 to 8.7)",
            "WorkspacesPart2.jsx",
            "Seven controlled scientific experiment tabs: 8.1 Energy (15/10/6 MV), 8.2 Field Size (0x0/5x5/10x10/20x20 cm2), 8.3 4-Gantry 3D (2x2 live 3D grid + IEC diagram + 60k table), 8.4 Head Parts, 8.5 Concrete H% (3-way 0.5% dry / 1.0% ref / 2.0% elevated H), 8.6 Orthogonal History x Energy cross-table, and 8.7 Patient-Present vs. Room-Only perturbation table.",
            "Every table prefetches via `?lite=1` so examiners can flip rapidly across all 7 experiments with zero delay.",
        ),
        (
            "Workspace 09: Validation & Uncertainty",
            "WorkspacesPart2.jsx",
            "Displays the NCRP-151 Eq. 2.16 (P08), Wu-McGinley Eq. 2.17 (P10), Kersey Eq. 2.18 (P10), and IAEA SRS-47 vault benchmarks with honest 'Computational Benchmark Only' banners, segment-by-segment maze attenuation & TVD table, and the Physical Survey Measurement Importer (with red 'Clear Input' button) ready for ORCI/TAEC Bonner-sphere or rem-counter data.",
            "Highlights strong scientific integrity: clearly separates verified analytical benchmarks from pending physical hospital measurements.",
        ),
        (
            "Workspace 10: Run Manager & Console",
            "WorkspacesPart2.jsx",
            "Real-time operational telemetry for the Geant4 11.5.0 MT engine, progress bar, milestone verification badges, Stage A phase-space diagnostics (ESS, source 1s), and a 300-line streaming stdout terminal log from `orci_neutron.exe`.",
            "Demonstrates that the dashboard is backed by a genuine local C++ Monte Carlo executable rather than static mockup charts.",
        ),
        (
            "Workspace 11: Reports & Data",
            "WorkspacesPart2.jsx",
            "Provides one-click downloads for every raw Geant4 CSV/JSON dataset (`positions`, `spectra`, `2d_map`, `3d_volume`, `trajectories`, `organ_doses`, `room_meta`) plus a dynamically compiled reproducible Markdown Scientific Report (`GET /api/report/{id}`) and full Data Provenance table.",
            "Allows examiners or collaborators to export raw CSVs directly into Excel, Python, or R for independent verification.",
        ),
    ]

    for idx, (wtitle, wfile, wdesc, wtip) in enumerate(workspaces, 1):
        add_h3(story, f"12.{idx}  {wtitle}  [{wfile}]")
        add_p(story, wdesc)
        add_p(story, f"<b>Defense / Classroom Demo Tip:</b> {wtip}")
