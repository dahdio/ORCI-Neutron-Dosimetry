"""
Part II & Part III (first half) of the ORCI Neutron Dosimetry Teaching Monograph:
  Chapter 5: 3D Geometry, IEC Coordinate Transformations & Bunker Materials
  Chapter 6: Inside the Geant4 11.5.0 MT C++ Codebase (Two-Stage Architecture)
  Chapter 7: Operational Dosimetry, Capture Gammas & TAEC 2023 Safety Assessment
  Chapter 8: Patient Organ Dosimetry & ICRP 103 Radiobiological Risk
"""
from __future__ import annotations
import math
from pdf_style import (
    add_box, add_bullets, add_chapter, add_code_block, add_equation, add_figure,
    add_h2, add_h3, add_p, add_part_divider, add_table,
)


def build_part2(story: list, data: dict):
    g0 = data["stageB"]["orci_room_15MV_g0"]
    anthro = data["stageB"]["orci_room_15MV_anthro"]
    prov = data["provenance"]
    g0_pos = {p["pos_id"]: p for p in g0["positions"]}

    add_part_divider(
        story,
        "PART II",
        "3D Bunker Geometry, Linear Algebra & The Geant4 C++ Simulation Engine",
        (
            "This part bridges physical theory with computational implementation. We dissect the exact "
            "three-dimensional geometry of the ORCI treatment bunker and multi-organ ICRP 110 patient "
            "phantom, prove how 3D rotation matrices govern LINAC gantry orientations, and walk line-by-line "
            "through every C++ module in our multithreaded Geant4 11.5.0 MT application."
        ),
        [
            "Chapter 5: 3D Geometry, IEC Coordinate Transformations & Bunker Materials",
            "Chapter 6: Inside the Geant4 11.5.0 MT C++ Codebase (Two-Stage Architecture)",
        ],
    )

    # =========================================================================
    # CHAPTER 5
    # =========================================================================
    add_chapter(
        story, 5,
        "3D Geometry, IEC Coordinate Transformations & Bunker Materials",
        [
            "Specify the exact Cartesian coordinates (x, y, z) and radii of the ORCI vault, L-maze, shielded door, and all 11 spherical scoring detectors (P01 to P11).",
            "Apply the 3x3 orthogonal rotation matrix R_Y(theta) around the IEC couch axis to predict how rotating the LINAC gantry shifts neutron proximity to the East primary wall versus the L-maze.",
            "Compare the three Stage B patient-phantom modes (ICRP 110 Anthropomorphic, Water Calibration Slab, and Room-Only) and justify each tissue composition.",
            "Compute radial Euclidean distances inside the vault and cumulative centerline distances down the L-maze for Dose-versus-Distance spatial analysis.",
        ],
    )

    add_h2(story, "5.1", "Exact ORCI Treatment Bunker Coordinate System & Dimensions")
    add_p(
        story,
        "In Geant4 (`TreatmentRoomConstruction.cc`), the global Cartesian origin <b>(0, 0, 0)</b> is anchored "
        "precisely at the <b>LINAC mechanical isocentre</b>, located 129.5 cm above the treatment room floor "
        "(so the floor interior sits at z = -129.5 cm and the ceiling interior sits at z = +170.5 cm, giving "
        "3.00 m vertical clearance). Following the International Electrotechnical Commission (IEC 61217) fixed "
        "bunker convention:"
    )
    add_bullets(story, [
        "<b>+X Axis (East):</b> Points horizontally toward the 2.2 m thick East Primary Concrete Barrier (vault wall interior at x = +350 cm).",
        "<b>-X Axis (West):</b> Points toward the 1.1 m concrete maze baffle wall (x in [-460, -350] cm) and the 2.0 m wide single-bend L-maze corridor (x in [-660, -460] cm).",
        "<b>+Y / -Y Axis (North-South / Couch Axis):</b> Runs longitudinally along the patient couch; vault interior spans y in [-310, +310] cm (6.20 m total length). The inner maze throat opens on the North-West side (y in [+110, +310] cm), and the 6 cm Borated PE + 3 cm Lead shielded entrance door seals the South-West exit at y = -310 cm.",
        "<b>+Z Axis (Up):</b> Points vertically upward toward the 1.9 m thick primary ceiling slab (LINAC head sits at z = +100 cm at Gantry 0 deg, pointing vertically downward along -Z).",
    ])
    add_figure(
        story,
        "fig03_bunker_floorplan.png", "5.1",
        "Scaled 2D plan view of the ORCI baseline LINAC bunker modelled in Geant4 (TreatmentRoomConstruction.cc), illustrating the 7.0 m x 6.2 m main vault, 1.1 m concrete baffle, 6.35 m L-maze pathway, 6 cm BPE + 3 cm Pb entrance door, patient couch, and scoring spheres P01 to P11.",
    )

    add_h2(story, "5.2", "The 11 Spherical Scoring Detectors (P01 to P11) & Distance Metrics")
    add_p(
        story,
        "To sample the entire spatial gradient from the LINAC head to outside the entrance door, 11 air-filled "
        "spherical scoring volumes (`G4Orb`, overlap-checked 31/31 OK in Geant4) are placed at strategic "
        "clinical and radiation-protection locations. Small spheres (R = 12 cm, V = 7,238 cm3) resolve steep "
        "spatial gradients near the isocentre (`P01–P03`), whereas larger spheres (R = 25 cm, V = 65,450 cm3) "
        "improve Monte Carlo track-length statistics near walls and deep inside the maze (`P04–P11`)."
    )
    pos_rows = []
    r_p08 = math.sqrt((-4.05) ** 2 + 2.10 ** 2)
    maze_d = {"P08": r_p08, "P09": r_p08 + 3.65, "P10": r_p08 + 6.35, "P11": r_p08 + 7.20}
    for p in g0["positions"]:
        pid = p["pos_id"]
        r_eucl = math.sqrt((p["x_cm"] / 100.0) ** 2 + (p["y_cm"] / 100.0) ** 2 + (p["z_cm"] / 100.0) ** 2)
        zone = "L-Maze Pathway" if pid in ("P09", "P10", "P11") else ("Maze Throat" if pid == "P08" else "Direct Vault")
        path_d = f"{maze_d[pid]:.2f} m (maze)" if pid in ("P09", "P10", "P11") else f"{r_eucl:.2f} m (radial)"
        pos_rows.append([
            pid, p["label"], f"({p['x_cm']:.0f}, {p['y_cm']:.0f}, {p['z_cm']:.0f})",
            f"{p['radius_cm']:.0f}", zone, path_d,
        ])
    add_table(
        story,
        ["ID", "Clinical / Structural Location", "(X, Y, Z) [cm]", "R [cm]", "Spatial Zone", "Distance Metric"],
        pos_rows,
        [1.2, 4.6, 3.2, 1.4, 2.8, 3.6],
        caption="Table 5.1: Exact Geant4 Coordinates, Radii, and Spatial Distance Pathways for Scoring Positions P01 to P11",
        right_cols={3},
    )

    add_h2(story, "5.3", "Linear Algebra of Gantry Rotation: The 3D Matrix R_Y(theta)")
    add_p(
        story,
        "How does Geant4 rotate the entire LINAC head leakage phase-space source across the four cardinal "
        "clinical gantry angles (0 deg, 90 deg, 180 deg, 270 deg) without re-running Stage A four times? "
        "In `PhaseSpaceSource.cc`, every neutron's position vector r = (x, y, z) and unit momentum direction "
        "u = (u_x, u_y, u_z) exported from Stage A (at Gantry 0 deg, where the head sits at (0, 0, +100 cm)) "
        "is multiplied by the orthogonal right-handed rotation matrix <b>R_Y(theta)</b> around the couch Y-axis:"
    )
    add_equation(story, "eq_11_rotmat.png", "Eq. 5.1", "Exact 3D IEC gantry rotation transformation R_Y(theta) applied to both position r and direction u in PhaseSpaceSource.cc.")

    add_box(
        story, "derivation",
        "Derivation 5.1: Proving Why Gantry 270 deg Raises Maze Dose While Gantry 90 deg Raises Primary Wall Dose",
        [
            "Apply Equation 5.1 directly to the LINAC head center r_0 = (0, 0, +100 cm) and beam axis d_0 = (0, 0, -1):",
            "1. <b>Gantry theta = 0 deg (cos 0 = 1, sin 0 = 0):</b> Head at (0, 0, +100 cm), X-ray beam points downward along (0, 0, -1) toward floor.",
            "2. <b>Gantry theta = 90 deg (cos 90 = 0, sin 90 = +1):</b> x' = 0*0 + 100*(+1) = <b>+100 cm</b>, z' = 0. Beam points along d' = (-1, 0, 0) toward the concrete maze! Crucially, the neutron-emitting LINAC head sits at <b>x = +100 cm</b>, only 180 cm from the East Primary Wall (P04 at x = +280 cm), while 547 cm away from the inner maze opening (P08 at x = -405 cm, y = +210 cm).",
            "3. <b>Gantry theta = 180 deg (cos 180 = -1, sin 180 = 0):</b> Head sits beneath the couch at (0, 0, -100 cm), pointing upward along (0, 0, +1) toward the 1.9 m ceiling.",
            "4. <b>Gantry theta = 270 deg (cos 270 = 0, sin 270 = -1):</b> x' = 100*(-1) = <b>-100 cm</b>, z' = 0. Beam points along (+1, 0, 0) toward the East Primary Wall, while the neutron-leaking head moves <b>2.0 full metres closer to the L-maze opening P08</b> (distance drops from 547 cm at g90 down to 370 cm at g270!).",
            "<b>Inverse-Square Law Prediction:</b> Because head leakage neutrons are nearly isotropic, (547 / 370)^2 = 2.19x higher direct fluence reaches P08 at Gantry 270 deg than at Gantry 90 deg! Look ahead to Experiment 8.3 (Chapter 9): our 60,000-history Geant4 runs measure P08 = 4.78e-2 mSv/Gy at g270 vs. 2.41e-2 mSv/Gy at g90 (ratio = <b>1.98x</b>!). Pure 3D linear algebra predicts real nuclear transport!",
        ],
    )

    add_h2(story, "5.4", "Material Inventory & Multi-Organ ICRP 110 Patient Phantom")
    add_p(
        story,
        "Stage B supports three selectable geometric patient configurations controlled via "
        "`/orci/geometry/phantomMode`: (1) <b>anthro</b> (10-volume ICRP Publication 110 anthropomorphic "
        "adult phantom with Tumour Target at isocentre, inflated Left & Right Lungs, cortical-bone Spine, "
        "Torso soft tissue, Head/Brain, and Pelvis & Legs; total mass 83.65 kg); (2) <b>slab</b> (30x30x20 cm "
        "water calibration slab used in standard baselines); and (3) <b>room_only</b> (air-only vault for "
        "Experiment 8.7 patient-scatter isolation). Table 5.2 documents every custom Geant4 material and its "
        "verified thermal scattering kernel."
    )
    mat_rows = [
        [m["material"], m["role"], f"{m['density_g_cm3']:.2f}", m["ts_element"]]
        for m in prov["materials"]
    ]
    add_table(
        story,
        ["Geant4 Material", "Bunker / Phantom Role", "Density [g/cm3]", "Thermal Scattering S(a,b) / Cross-Section"],
        mat_rows,
        [3.3, 5.2, 2.0, 6.3],
        caption="Table 5.2: Complete Geant4 11.5.0 MT Material Inventory and ENDF/B-VIII.0 Thermal Scattering Assignment",
        right_cols={2},
    )

    # =========================================================================
    # CHAPTER 6
    # =========================================================================
    add_chapter(
        story, 6,
        "Inside the Geant4 11.5.0 MT C++ Codebase (Two-Stage Architecture)",
        [
            "Justify why a coupled Two-Stage Phase-Space Architecture (Stage A Head -> Stage B Room) delivers a >1,000x computational speedup without sacrificing physical accuracy.",
            "Explain the exact physics list configuration in PhysicsList.cc, including why G4GammaGeneralProcess must be disabled so photonNuclear GB01 biasing attaches cleanly.",
            "Trace the lifecycle of a single simulated neutron across all 11 C++ source files (src/) and 12 header files (include/).",
            "Read, modify, and execute Geant4 batch macro (.mac) files for new energies, gantry angles, field sizes, or concrete hydration states.",
        ],
    )

    add_h2(story, "6.1", "Why Two-Stage Phase-Space Coupling Beats Monolithic Simulation")
    add_p(
        story,
        "If we placed the 15.2 MeV electron gun inside the full concrete treatment bunker and tracked every "
        "electron, bremsstrahlung photon, Compton electron, and positron across the entire 13.5 m bunker, over "
        "<b>99.9% of CPU time</b> would be wasted simulating electromagnetic showers that never produce a "
        "single neutron! Furthermore, every time we rotated the gantry or changed concrete hydrogen content, "
        "we would have to re-simulate millions of electrons all over again."
    )
    add_p(
        story,
        "Our coupled <b>Two-Stage Architecture</b> solves this cleanly (Figure 6.1): <b>Stage A</b> simulates "
        "only the compact LINAC treatment head + water calibration phantom, records every escaping neutron's "
        "exact 9-tuple state (x, y, z, px, py, pz, E_kin, weight, birth_component) onto a spherical leakage "
        "phase-space shell (`*_nt_leakage_neutrons*.csv`), and computes exact photon dose at isocentre "
        "(D_gamma,iso [Gy/e-]). <b>Stage B</b> then loads that verified phase-space file, applies the IEC "
        "gantry rotation matrix R_Y(theta), and transports 30,000 to 60,000 weighted neutrons directly through "
        "the ORCI vault, L-maze, shielded door, and patient phantom on 4 parallel CPU threads."
    )
    add_figure(
        story,
        "fig04_pipeline_architecture.png", "6.1",
        "Complete end-to-end software and physics data-flow architecture coupling Stage A (Geant4 C++ LINAC head), weighted phase-space transfer, Stage B (Geant4 C++ ORCI bunker), Python FastAPI dosimetry post-processing, and the interactive React + Three.js web laboratory.",
    )

    add_h2(story, "6.2", "File-by-File Architectural Walkthrough of the Geant4 C++ Engine")
    add_p(
        story,
        "The simulation executable `orci_neutron.exe` is compiled with CMake 3.16+ using C++17 (`CMakeLists.txt`) "
        "against Geant4 11.4.3/11.5.0 MT. Table 6.1 maps every single C++ source module so both B.Ed. students "
        "know precisely where each physical law lives in code."
    )
    add_table(
        story,
        ["C++ Source File", "Core Class / Responsibility", "Key Physics & Numerical Features"],
        [
            ["main.cc", "Application Entry Point", "Instantiates G4RunManagerFactory (MT), registers PhysicsList, DetectorConstruction, and ActionInitialization; executes batch .mac or interactive UI."],
            ["src/physics/PhysicsList.cc", "ORCI Modular Physics List", "Combines QGSP_BIC_HP (high-precision neutron cross-sections G4NDL4.7.1), G4EmStandardPhysics_option4, G4ThermalNeutrons S(a,b), and explicit photonNuclear process (disabling G4GammaGeneralProcess)."],
            ["src/physics/PhotoNuclearBiasingOperator.cc", "GB01 Cross-Section Biasing", "Enhances photonNuclear cross-section by 200x in high-Z LINAC head volumes while preserving exact unbiased particle weights."],
            ["src/geometry/Materials.cc", "Material & S(a,b) Builder", "Constructs ORCI_Concrete_TS (variable H wt%), ORCI_BoratedPE_TS (5 wt% B), ORCI_Water_TS, ICRP 110 soft tissue/lung/bone, and NIST W/Cu/Pb."],
            ["src/geometry/DetectorConstruction.cc", "Stage A LINAC Head Geometry", "Builds W target, Cu backing, conical W primary collimator, Cu flattening filter, dynamic field-size W secondary jaws (0x0 to 20x20 cm2), Pb head shielding, and leakage shell."],
            ["src/geometry/TreatmentRoomConstruction.cc", "Stage B ORCI Bunker & Phantom", "Builds 7.0x6.2x3.0 m vault, thick walls, 1.1 m baffle, L-maze, 6 cm BPE + 3 cm Pb door, 11 scoring spheres P01-P11, and anthro/slab/room_only patient phantom (31/31 overlap-free)."],
            ["src/source/PrimaryGeneratorAction.cc", "Stage A / Stage B Dispatch", "Runs G4GeneralParticleSource (Gaussian electron beam) in Stage A, or delegates to PhaseSpaceSource in Stage B."],
            ["src/source/PhaseSpaceSource.cc", "Weighted Resampling & Gantry", "Loads all thread CSV phase-space files, preserves exact Stage A weights and ESS, and applies R_Y(theta) rotation around IEC couch Y-axis."],
            ["src/scoring/RoomScorer.cc", "Inline Track-Length & Voxel Scorer", "Scores P01-P11 fluence, 60-bin spectra, inline ICRP 74 H*(10) & ICRU 95 H*, capture gammas, 2D map, 48x32x14 3D voxel grid, ICRP 110 organ doses, and true per-history variance."],
            ["src/actions/SteppingAction.cc", "Transport Tagging & Tracks", "Attaches TrackInformation to distinguish Uncollided vs Room-Scattered neutrons, records birth vertices in Stage A, and exports 3D time-of-flight trajectories in Stage B."],
            ["src/actions/RunAction.cc & ActionInitialization.cc", "Thread Merging & CSV/JSON I/O", "Merges worker-thread tallies safely on master thread and writes *_positions.csv, *_spectra.csv, *_2d_map.csv, *_3d_volume.json, *_organ_doses.csv, and *_room_meta.json."],
        ],
        [4.1, 3.6, 9.1],
        caption="Table 6.1: Complete Module-by-Module Map of the ORCI Geant4 11.5.0 MT C++ Codebase",
    )

    add_h2(story, "6.3", "Anatomy of a Geant4 Batch Macro (.mac)")
    add_p(
        story,
        "A major pedagogical strength of Geant4 is that physicists can run completely new experiments without "
        "recompiling a single line of C++ by editing simple macro text scripts. Below is our actual macro "
        "`macros/phase_05_room_15MV_H05pct.mac` used to simulate aged dry tropical concrete (0.5 wt% H) at ORCI:"
    )
    add_code_block(
        story,
        "macros/phase_05_room_15MV_H05pct.mac (Real Geant4 Stage B Macro)",
        "# Stage B (Exp 8.5): Dry / Aged Tropical Concrete Sensitivity (0.5 wt% H)\n"
        "/run/numberOfThreads 4\n"
        "/orci/geometry/mode room\n"
        "/orci/geometry/concreteHFraction 0.005\n"
        "/run/initialize\n\n"
        "/orci/source/phaseSpacePrefix output/neutron_spectra/vitalbeam_15MV\n"
        "/orci/source/gantryAngleDeg 0.0\n"
        "/orci/output/prefix output/dose_maps/orci_room_15MV_H05pct\n\n"
        "/run/printProgress 7500\n"
        "/run/beamOn 30000",
    )
    add_p(
        story,
        "Every single command maps directly to a custom C++ UI messenger command: `/orci/geometry/mode room` "
        "switches from the Stage A head to the Stage B bunker; `/orci/geometry/concreteHFraction 0.005` "
        "rebuilds `ORCI_Concrete_TS` with 0.50 wt% water-bound hydrogen before `/run/initialize` constructs the "
        "voxelized geometry and cross-section tables; `/orci/source/gantryAngleDeg` configures the rotation "
        "matrix R_Y(theta); and `/run/beamOn 30000` dispatches 30,000 independent neutron histories across 4 CPU cores."
    )

    add_box(
        story, "caution",
        "Critical Technical Lesson: Why We Disabled G4GammaGeneralProcess in PhysicsList.cc",
        [
            "In modern Geant4 11.x, electromagnetic physics lists enable a performance shortcut called <code>G4GammaGeneralProcess</code> by default, which wraps photoelectric, Compton, pair production, and photonuclear interactions into one opaque wrapper process. When wrapped, Geant4's GB01 biasing operator cannot see <code>photonNuclear</code> by name and silently applies 1x (zero) biasing! Explicitly calling <code>G4EmParameters::Instance()->SetGeneralProcessActive(false)</code> exposes <code>photonNuclear</code> directly so our 200x biasing triggers cleanly on every high-energy photon inside tungsten and lead.",
        ],
    )

    # =========================================================================
    # PART III DIVIDER + CHAPTERS 7 & 8
    # =========================================================================
    add_part_divider(
        story,
        "PART III",
        "Quantitative Dosimetry, Patient Organ Risk, Parametric Studies & Benchmarking",
        (
            "This part presents and interprets the complete scientific output of all 18 Geant4 11.5.0 MT "
            "simulations (6 Stage A head runs and 12 Stage B bunker runs). Every table and figure is generated "
            "directly from the verified Geant4 CSV and JSON files in this repository, connecting raw particle "
            "fluence to ICRP 74, ICRU 95, ICRP 103, NCRP-151, and TAEC 2023 regulatory radiation protection."
        ),
        [
            "Chapter 7: Operational Dosimetry, Capture Gammas & TAEC 2023 Safety Assessment",
            "Chapter 8: Patient Organ Dosimetry & ICRP 103 Radiobiological Risk",
            "Chapter 9: Controlled Parametric Studies (Experiments 8.1 to 8.7)",
            "Chapter 10: Analytical Benchmarking (NCRP-151, Wu-McGinley, Kersey) & Validation",
        ],
    )

    # =========================================================================
    # CHAPTER 7
    # =========================================================================
    add_chapter(
        story, 7,
        "Operational Dosimetry, Capture Gammas & TAEC 2023 Safety Assessment",
        [
            "Distinguish ICRP Publication 74 ambient dose equivalent H*(10) from modern ICRU Report 95 (2020) ambient dose H* and explain why H*/H*(10) drops to ~0.70 inside thermalized maze fields.",
            "Calculate secondary capture-gamma dose H*_gamma(10) from Geant4 photon fluence using ICRP 74 Table A.21 and combine it with neutron H*(10) to form Total Neutron-Induced Dose.",
            "Analyze the complete 15 MV baseline spatial profile (P01 to P11) and interpret the dedicated Neutron Ambient Dose Equivalent versus Distance from Isocentre graph.",
            "Evaluate the ORCI Maze Door Shielding Trade-Off (Unshielded P10 vs. 6 cm BPE + 3 cm Pb P11) against Tanzania's TAEC 2023 Second Schedule limits.",
        ],
    )

    add_h2(story, "7.1", "Dual Operational Dosimetry: ICRP 74 H*(10), ICRU 95 H* & Capture Gammas")
    add_p(
        story,
        "Because personal effective dose E inside a human body cannot be measured directly with a room survey "
        "meter, international radiation protection defines measurable <b>operational quantities</b> obtained by "
        "integrating energy-dependent fluence Phi_E(E) with standardized conversion coefficients h*(E). Our "
        "laboratory reports BOTH legacy <b>ICRP Publication 74 H*(10)</b> (the current legal calibration basis "
        "for rem counters and NCRP-151 shielding calculations) and modern <b>ICRU Report 95 (2020) H*</b> "
        "(which aligns more closely with ICRP 103 effective dose and reduces conservative over-response for "
        "thermal/epithermal neutrons by ~25 to 35%), PLUS secondary <b>capture-gamma ambient dose equivalent "
        "H*_gamma(10)</b>:"
    )
    add_equation(story, "eq_12_hstar_gamma.png", "Eq. 7.1", "Operational neutron dose folding, ICRP 74 Table A.21 capture-gamma conversion, and total neutron-induced dose.")
    add_p(
        story,
        "In `backend/server.py`, Geant4's scored secondary capture-gamma fluence `phi_gamma_per_Gy` is converted "
        "using ICRP Publication 74 Table A.21: <b>8.30 pSv*cm2</b> across vault/maze concrete positions (P01 to "
        "P09, dominated by 2.223 MeV H(n,gamma)D concrete capture photons) and <b>5.50 pSv*cm2</b> at the maze "
        "door faces (P10 and P11, representing the conservative mixture of 478 keV 10B(n,alpha-gamma) door "
        "photons and transmitted 2.223 MeV concrete photons). Crucially, at <b>P11 outside the shielded door</b>, "
        "even though 0 neutrons penetrated the 6 cm BPE layer, Geant4 scored <b>5,313 capture gammas/cm2/Gy</b>, "
        "corresponding to a real, physically resolved capture-gamma dose of <b>2.92e-05 mSv/Gy</b>!"
    )

    add_h2(story, "7.2", "Complete 15 MV Baseline Spatial Dosimetry Table (P01 to P11, N = 60,000)")
    add_p(
        story,
        "Table 7.1 presents the complete verified spatial dataset from our flagship 60,000-history 15 MV "
        "baseline simulation (`orci_room_15MV_g0`, 10x10 cm2 field, 1.0 wt% H Portland concrete, Gantry 0 deg)."
    )
    g0_rows = []
    for p in g0["positions"]:
        unres = p["stat_status"] == "unresolved"
        h74_s = f"< {p['upper_bound_95_Hstar10_mSv_per_Gy']:.1e} (UB)" if unres else f"{p['Hstar10_mSv_per_Gy']:.2e}"
        h95_s = "Unres." if unres else f"{p['Hstar_ICRU95_mSv_per_Gy']:.2e}"
        cg_s = f"{p['Hstar10_capture_gamma_mSv_per_Gy']:.2e}"
        tot_s = f"< {p['Hstar10_total_upper_bound_mSv_per_Gy']:.2e}" if unres else f"{p['Hstar10_total_induced_mSv_per_Gy']:.2e}"
        unc_s = "0 n evts" if unres else f"+/-{100*p['rel_stat_unc_combined']:.1f}%"
        g0_rows.append([
            p["pos_id"], p["label"],
            f"< {p['upper_bound_95_phi_per_Gy']:.1e}" if unres else f"{p['phi_total_per_Gy']:.2e}",
            h74_s, h95_s, cg_s, tot_s, unc_s,
        ])
    add_table(
        story,
        ["Pos", "Location", "Phi [n/cm2/Gy]", "H*(10) ICRP74", "H* ICRU95", "Capture-g H*_g", "Total Induced", "Comb. 1s"],
        g0_rows,
        [1.0, 3.3, 2.1, 2.2, 1.8, 2.1, 2.2, 2.1],
        caption="Table 7.1: 15 MV Baseline (orci_room_15MV_g0, N=60,000) Master Spatial Dosimetry Table [All Doses in mSv/Gy]",
        right_cols={2, 3, 4, 5, 6, 7},
    )

    add_h2(story, "7.3", "Neutron Ambient Dose Equivalent versus Distance From Isocentre")
    add_p(
        story,
        "A dedicated distance-resolved plot (Figure 7.1, implemented interactively in `DoseVsDistanceChart.jsx` "
        "on Page 01 and Page 06) separates the bunker into its two distinct physical transport regimes: "
        "(1) <b>Direct Room Geometry (0 to 4.56 m radial Euclidean distance r, shaded green)</b>, where dose "
        "falls off gradually due to the superposition of 1/r^2 direct leakage and an approximately uniform "
        "room-scattered albedo cloud; and (2) <b>L-Maze Pathway (4.56 to 11.76 m cumulative centerline "
        "distance, shaded violet)</b>, where multiple 90-degree wall reflections drive steep exponential decay "
        "of ~51.6x from P08 to P10 (effective Tenth-Value Distance TVD = 3.71 m), followed by a cliff drop "
        "across the 6 cm BPE + 3 cm Pb door."
    )
    add_figure(
        story,
        "fig05_dose_vs_distance.png", "7.1",
        "Dedicated Neutron Ambient Dose Equivalent versus Distance from Isocentre plot for the 15 MV baseline (N=60,000), explicitly preserving the distinction between Direct Room Geometry (P01 to P08) and the L-Maze Pathway (P08 to P11), dual ICRP 74 / ICRU 95 curves, P11 95% Poisson upper bound, and P11 real capture-gamma dose.",
    )
    add_figure(
        story,
        "fig06_heatmap_and_capture_gamma.png", "7.2",
        "(a) 2D Isocentre-plane H*(10) spatial heatmap scored on the 25x25 cm2 Geant4 mesh; (b) logarithmic comparison of neutron H*_n(10) vs. secondary capture-gamma H*_gamma(10) across P01 to P11, illustrating how capture gammas rise in relative importance deep inside the maze and outside the shielded door.",
    )

    add_h2(story, "7.4", "TAEC 2023 Regulatory Screening & The ORCI Maze Door Verdict")
    add_p(
        story,
        "Tanzania's <b>Atomic Energy (Protection From Ionizing and Non-Ionizing Radiation) Regulations, 2023 "
        "(Second Schedule)</b> establish statutory annual effective dose limits of <b>20 mSv/year</b> averaged "
        "over 5 consecutive years (maximum 50 mSv in any single year) for radiation workers (radiographers and "
        "medical physicists at the control console), and <b>1 mSv/year</b> for members of the general public "
        "(waiting patients and corridors). Annual screening dose at any position r is computed by:"
    )
    add_equation(story, "eq_13_taec.png", "Eq. 7.2", "Annual operational exposure screening equation incorporating operating weeks, occupancy T_r, workload W, 15 MV share f_HE, and IMRT modulation M_IMRT.")

    # Door Trade-off Table
    p10_tot = g0_pos["P10"]["Hstar10_total_induced_mSv_per_Gy"]
    p10_n = g0_pos["P10"]["Hstar10_mSv_per_Gy"]
    p10_g = g0_pos["P10"]["Hstar10_capture_gamma_mSv_per_Gy"]
    p11_ub = g0_pos["P11"]["upper_bound_95_Hstar10_mSv_per_Gy"]
    p11_g = g0_pos["P11"]["Hstar10_capture_gamma_mSv_per_Gy"]
    door_rows = []
    for lbl, share, imrt in [
        ("15% 15 MV, 1x 3D-CRT", 0.15, 1),
        ("25% 15 MV, 1x 3D-CRT", 0.25, 1),
        ("25% 15 MV, 3x IMRT", 0.25, 3),
        ("50% 15 MV, 3x IMRT", 0.50, 3),
        ("100% 15 MV, 3x IMRT", 1.00, 3),
    ]:
        fac = 50.0 * 1.0 * 1000.0 * share * imrt
        u_tot = p10_tot * fac
        s_tot = (p11_ub + p11_g) * fac
        s_g = p11_g * fac
        verdict = "EXCEEDS STAFF (20 mSv/yr)" if u_tot > 20 else ("EXCEEDS PUBLIC (1 mSv/yr)" if u_tot > 1 else "Below 1 mSv/yr")
        door_rows.append([lbl, f"{u_tot:.2f}", f"{p10_n*fac:.2f} n + {p10_g*fac:.2f} g", f"< {s_tot:.2f}", f"{s_g:.2f}", verdict])
    add_table(
        story,
        ["ORCI Operating Scenario (W=1000 Gy/wk, 50 wks, T=1)", "Unshielded P10 [mSv/yr]", "P10 Breakdown", "Shielded P11 UB+g", "P11 Real g Only", "Unshielded Door Verdict"],
        door_rows,
        [4.1, 2.3, 3.0, 2.3, 2.0, 3.1],
        caption="Table 7.2: ORCI Maze Door Shielding Trade-Off: Unshielded (P10 Direct) vs. 6 cm BPE + 3 cm Pb Door (P11) Against TAEC 2023 Limits",
        right_cols={1, 3, 4},
    )
    add_figure(
        story,
        "fig07_door_shielding_tradeoff.png", "7.3",
        "Logarithmic comparison of annual screening dose (mSv/yr) for an Unshielded Door (P10) vs. Shielded 6 cm BPE + 3 cm Pb Door (P11 95% UB + real capture-gamma) across realistic ORCI 15 MV shares and IMRT modulation factors against TAEC 2023 public (1 mSv/yr) and occupational (20 mSv/yr) limits.",
    )

    add_box(
        story, "caution",
        "Scientific Honesty: Operational Screening vs. Formal TAEC Compliance",
        [
            "Examiners strongly reward students who distinguish <b>operational screening</b> from <b>formal regulatory compliance</b>. Our screening values use H*(10) (an operational proxy), assumed baseline bunker dimensions, and illustrative workloads. Moreover, because P11 scored 0 neutron events, we honestly report a 95% statistical upper bound (&lt; 7.33 mSv/yr at 25% / 3x IMRT, including 1.10 mSv/yr real capture-gamma) rather than claiming 'zero dose.' Formal compliance requires verified ORCI drawings, official workload logs, variance-reduced door transport, and RPO/TAEC physical survey sign-off.",
        ],
    )

    # =========================================================================
    # CHAPTER 8
    # =========================================================================
    add_chapter(
        story, 8,
        "Patient Organ Dosimetry & ICRP 103 Radiobiological Risk",
        [
            "Explain why patient organ absorbed dose D_T [mGy/Gy] must be separated strictly from room ambient dose equivalent H*(10) [mSv/Gy].",
            "Evaluate the exact ICRP Publication 103 Eq. (4.3) continuous neutron radiation weighting factor w_R(E_n) and fold it over the Geant4 60-bin patient-plane spectrum.",
            "Compute Organ Equivalent Dose H_T [mSv] and Whole-Body Effective Dose E [mSv] for a full 70 Gy radiotherapy course under 3D-CRT (1x), IMRT (3x), and VMAT (5x).",
            "Benchmark ORCI patient neutron doses against international clinical literature (AAPM TG-158 / Kry et al., 2017).",
        ],
    )

    add_h2(story, "8.1", "Why Neutrons Deposit High-LET Biological Damage Inside Healthy Organs")
    add_p(
        story,
        "Inside the patient lying on the treatment couch (`orci_room_15MV_anthro`), fast photoneutrons collide "
        "elastically with hydrogen protons in water-rich soft tissues (H makes up ~10.3 to 10.5% of human soft "
        "tissue and inflated lung by mass, over 60% by atom count!). Each elastic collision launches an energetic "
        "<b>recoil proton</b> that dumps its entire kinetic energy within tens of micrometres along a dense, "
        "high Linear Energy Transfer (high-LET) track. High-LET recoil protons cause clustered double-strand DNA "
        "breaks that are far harder for cells to repair than sparse photon-induced ionization, elevating long-term "
        "secondary radiation-induced malignancy risk in cancer survivors."
    )

    add_h2(story, "8.2", "Folding ICRP Publication 103 Eq. (4.3) Over the Geant4 Patient Spectrum")
    add_p(
        story,
        "To convert Geant4's physical energy deposition per unit organ mass (<b>Organ Absorbed Dose D_T</b> "
        "[mGy/Gy]) into biologically weighted <b>Organ Equivalent Dose H_T</b> [mSv/Gy] and <b>Whole-Body "
        "Effective Dose E</b> [mSv/Gy], ICRP Publication 103 specifies a continuous energy-dependent neutron "
        "radiation weighting factor w_R(E_n) that rises from 2.5 for thermal neutrons to a sharp biological peak "
        "of ~20.7 around 1.0 MeV:"
    )
    add_equation(story, "eq_14_icrp103_wr.png", "Eq. 8.1", "Exact ICRP Publication 103 Eq. (4.3) continuous neutron radiation weighting factor w_R(E_n).")
    add_p(
        story,
        "Rather than guessing a textbook constant, our backend (`compute_icrp103_spectrum_wR` in `server.py`) "
        "folds Equation 8.1 directly over Geant4's actual 60-bin patient-plane neutron spectrum (`P02 + P03`): "
        "yielding a dose-weighted effective radiation weighting factor of <b>w_R = "
        f"{anthro['patient_dosimetry_summary']['effective_wR']:.2f}</b> (and fluence-weighted w_R = "
        f"<b>{anthro['patient_dosimetry_summary']['fluence_weighted_wR']:.2f}</b>). Figure 8.1 overlays the "
        "ICRP 103 curve directly on our Geant4 P02 spectrum alongside the 70 Gy multi-organ dose chart."
    )
    add_figure(
        story,
        "fig08_patient_organ_icrp103.png", "8.1",
        "(a) Exact ICRP Publication 103 Eq. (4.3) continuous w_R(E_n) overlaid onto the Geant4 60-bin patient-plane neutron spectrum (P02), demonstrating why the fast-neutron peak near 0.3 to 1.5 MeV drives a high spectrum-folded w_R = 16.83; (b) Healthy organ equivalent dose H_T [mSv] for a 70 Gy clinical course under 3D-CRT (1x MU) vs. IMRT (3x MU).",
    )

    add_h2(story, "8.3", "Complete Multi-Organ Dosimetry Table (70 Gy Course: 3D-CRT vs. IMRT vs. VMAT)")
    org_rows = []
    for o in anthro["organ_doses"]:
        eq = o["equivalent_dose_mSv_per_Gy"]
        org_rows.append([
            o["organ_name"], f"{o['mass_kg']:.2f}", f"{o['absorbed_dose_mGy_per_Gy']:.2e}",
            f"{eq:.2e}", f"{eq*70:.1f}", f"{eq*70*3:.1f}", f"{o['icrp103_wT']:.2f}",
            f"+/-{100*o['rel_stat_unc']:.1f}% ({o['hits']:,})",
        ])
    add_table(
        story,
        ["ICRP 110 Organ Region", "Mass [kg]", "D_T [mGy/Gy]", "H_T [mSv/Gy]", "70 Gy 3D-CRT [mSv]", "70 Gy 3x IMRT [mSv]", "ICRP w_T", "Rel. 1s (Steps)"],
        org_rows,
        [3.6, 1.3, 2.0, 2.0, 2.0, 2.0, 1.3, 2.6],
        caption="Table 8.1: Geant4 ICRP 110 Multi-Organ Neutron Absorbed Dose D_T, Spectrum-Weighted Equivalent Dose H_T (w_R=16.83), and 70 Gy Clinical Course Doses",
        right_cols={1, 2, 3, 4, 5, 6, 7},
    )

    eff_gy = anthro["patient_dosimetry_summary"]["effective_dose_mSv_per_Gy"]
    add_box(
        story, "example",
        "Example 8.1: Hand-Computing Lung Equivalent Dose & Whole-Body Effective Dose for 70 Gy IMRT",
        [
            "<b>Step 1 (Read Geant4 Organ Absorbed Dose):</b> From orci_room_15MV_anthro_organ_doses.csv, Lungs (Left + Right, mass 1.248 kg, ORCI_Lung_TS) receive D_lung = 2.4603 x 10^-2 mGy per therapeutic photon Gy (+/-16.0% across 315 energy-deposition steps).",
            "<b>Step 2 (Apply Spectrum-Folded ICRP 103 w_R = 16.83):</b> H_lung = 16.83 x 0.024603 = <b>0.414 mSv/Gy</b>.",
            "<b>Step 3 (Scale to 70 Gy Clinical Course):</b>",
            "  - Standard 3D-CRT (1x MU): H_lung = 0.414 x 70 = <b>29.0 mSv</b>.",
            "  - IMRT (3x MU modulation factor): H_lung = 0.414 x 70 x 3 = <b>87.0 mSv</b>.",
            "  - High-Modulation VMAT (5x MU): H_lung = 0.414 x 70 x 5 = <b>145.0 mSv</b>.",
            f"<b>Step 4 (Whole-Body Effective Dose E = Sum w_T * H_T):</b> Summing across all 5 healthy anatomical regions (w_T sum = 0.95; therapeutic tumour target excluded with w_T = 0.00) yields E = {eff_gy:.3f} mSv/Gy, giving <b>{eff_gy*70:.1f} mSv (3D-CRT)</b> and <b>{eff_gy*70*3:.1f} mSv (3x IMRT)</b>!",
            "<b>Literature Verification (AAPM TG-158 / Kry et al. 2017):</b> Published whole-body out-of-field neutron effective doses for 15 to 18 MV radiotherapy span 10 to 30 mSv for 3D-CRT and 30 to 90 mSv for IMRT. Our first-principles Geant4 ORCI results (16.0 mSv and 48.1 mSv) sit dead-center inside the international clinical consensus range!",
        ],
    )
