"""
Part I of the ORCI Neutron Dosimetry Teaching Monograph:
  Chapter 1: Plain-Language Foundations & Clinical Context at ORCI Dar es Salaam
  Chapter 2: Radiation & Nuclear Physics of Photoneutron Production
  Chapter 3: Neutron Transport Physics, Moderation & Capture Reactions
  Chapter 4: Applied Mathematics of Monte Carlo Simulation & Uncertainty Propagation
"""
from __future__ import annotations
from pdf_style import (
    add_box, add_bullets, add_chapter, add_equation, add_figure,
    add_h2, add_h3, add_p, add_part_divider, add_table,
)


def build_part1(story: list, data: dict):
    sa15 = data["stageA"]["vitalbeam_15MV"]
    sa10 = data["stageA"]["vitalbeam_10MV"]
    sa06 = data["stageA"]["vitalbeam_06MV_control"]
    g0 = data["stageB"]["orci_room_15MV_g0"]
    g0_pos = {p["pos_id"]: p for p in g0["positions"]}

    add_part_divider(
        story,
        "PART I",
        "Clinical Motivation, Nuclear Physics & Mathematical Foundations",
        (
            "This opening part establishes the physical, clinical, and mathematical foundations of the "
            "Ocean Road Cancer Institute (ORCI) spatial neutron dosimetry investigation. Designed specifically "
            "for Bachelor of Education (B.Ed.) Mathematics and Physics students, every concept progresses "
            "from plain-language clinical intuition to university-level nuclear kinematics, differential "
            "calculus, probability theory, and statistical error propagation."
        ),
        [
            "Chapter 1: Plain-Language Foundations & Clinical Context at ORCI Dar es Salaam",
            "Chapter 2: Radiation & Nuclear Physics of Photoneutron Production",
            "Chapter 3: Neutron Transport Physics, Moderation & Capture Reactions",
            "Chapter 4: Applied Mathematics of Monte Carlo Simulation & Uncertainty Propagation",
        ],
    )

    # =========================================================================
    # CHAPTER 1
    # =========================================================================
    add_chapter(
        story, 1,
        "Plain-Language Foundations & Clinical Context at ORCI Dar es Salaam",
        [
            "Explain in plain, accessible language how a medical Linear Accelerator (LINAC) treats cancer and why high-energy beams above 10 MV create unintended photoneutrons.",
            "Distinguish clearly between primary therapeutic X-ray (photon) dose delivered to a tumour and secondary unwanted neutron radiation throughout a radiotherapy vault.",
            "Articulate why spatial neutron dosimetry is essential at the Ocean Road Cancer Institute (ORCI) in Dar es Salaam, Tanzania, and why Monte Carlo simulation is required.",
            "State the six core research questions that govern this project and connect clinical workloads to mathematical radiation-protection calculations.",
        ],
    )

    add_h2(story, "1.1", "What This Project Means in Plain Language")
    add_p(
        story,
        "This final-year research project addresses a genuine radiation-safety and medical-physics problem "
        "inside the Linear Accelerator (LINAC) radiotherapy treatment bunker at the <b>Ocean Road Cancer "
        "Institute (ORCI)</b> in Dar es Salaam, Tanzania. ORCI is Tanzania's national referral centre for "
        "cancer diagnosis, chemotherapy, and external-beam radiotherapy, treating thousands of patients from "
        "across East Africa every year. To understand why this investigation matters, we begin with plain "
        "language before introducing formal nuclear physics and mathematical equations."
    )
    add_p(
        story,
        "A <b>Linear Accelerator (LINAC)</b> is a precision medical machine that accelerates electrons down "
        "a vacuum waveguide to energies of 6 to 15 mega-electron-volts (MeV) and directs them onto a thin "
        "tungsten target. When those fast electrons decelerate abruptly inside tungsten nuclei, they emit a "
        "penetrating beam of high-energy X-rays (photons). Heavy movable metal blocks called collimators and "
        "secondary jaws shape that X-ray beam so it conforms tightly to the patient's tumour while sparing "
        "surrounding healthy organs."
    )
    add_p(
        story,
        "However, when a LINAC operates at high photon energies, specifically <b>above 10 MV</b> (such as "
        "10 MV and especially 15 MV on Varian VitalBeam accelerators), an unavoidable physical side effect "
        "occurs. High-energy X-ray photons strike the nuclei of heavy metallic components inside the "
        "accelerator treatment head (tungsten target, tungsten primary collimator, copper flattening filter, "
        "tungsten secondary jaws, and lead head shielding) and knock neutrons straight out of those atomic "
        "nuclei. These liberated particles are called <b>photoneutrons</b>."
    )
    add_p(
        story,
        "Photoneutrons pose three serious radiological challenges that ordinary X-rays do not:"
    )
    add_bullets(story, [
        "<b>Omnidirectional Spread:</b> Unlike the therapeutic X-ray beam, which is tightly collimated into a sharp pyramid aimed only at the tumour, photoneutrons boil off from the LINAC head nearly isotropically in all 360 degrees. They travel into the patient's healthy organs, across the vault air, into the concrete walls, and down the entrance corridor.",
        "<b>High Biological Damage & Penetrating Power:</b> Neutrons carry zero electric charge, so atomic electron clouds cannot stop them. They penetrate dense lead and ordinary concrete far differently from X-rays and carry a high radiation weighting factor (up to 20 under ICRP Publication 103), meaning even small absorbed neutron energy deposits cause disproportionately large biological DNA damage.",
        "<b>Invisibility to Standard Photon Dosimeters:</b> Routine radiotherapy ion chambers and standard X-ray survey meters are largely blind to neutrons. Detecting neutrons accurately requires specialized Bonner sphere spectrometers, rem counters, or paired thermal-neutron TLDs (TLD-600/TLD-700) that are scarce and expensive.",
    ])

    add_h2(story, "1.2", "Understanding the Three Core Words in the Project Title")
    add_p(
        story,
        "For B.Ed. Mathematics and Physics students preparing to teach and defend this work, every word in "
        "the thesis title carries a precise technical meaning:"
    )
    add_bullets(story, [
        "<b>Spatial (Where in the Room?):</b> We are not asking merely 'how many neutrons are produced?' We are mapping <i>where</i> neutron fluence, kinetic energy spectrum, and ambient dose equivalent are highest and lowest across 3D space: near the LINAC head (P01), above the patient isocentre (P02), along the patient plane (P03), near the primary concrete barrier (P04), secondary wall (P05), floor (P06), ceiling (P07), inner L-maze throat (P08), mid-maze corridor (P09), inside the maze door (P10), and outside the shielded entrance door (P11) where radiographers work and waiting patients pass.",
        "<b>Neutron Dosimetry (How Much Biological Risk?):</b> Counting neutrons per square centimetre (fluence, Phi) is only the first step. Because a fast 1 MeV neutron causes nearly 40 times more biological hazard per particle than a slow 0.025 eV thermal neutron, dosimetry mathematically folds the energy-resolved neutron spectrum with international fluence-to-dose conversion coefficients (ICRP Publication 74 H*(10), ICRU Report 95 H*, and ICRP Publication 103 organ equivalent dose H_T).",
        "<b>Monte Carlo Simulation (The Virtual Physics Laboratory):</b> You cannot shut down ORCI's clinical cancer treatments for months to place neutron detectors at every corner of the bunker, nor can you place internal dosimeters inside a living patient's lungs or spine. Instead, we build a mathematically exact 3D virtual twin of the ORCI LINAC head, concrete bunker, L-maze, borated-polyethylene/lead door, and ICRP 110 anthropomorphic human phantom inside <b>Geant4 11.5.0 MT</b> (developed at CERN) and simulate tens of thousands to hundreds of thousands of individual quantum particle histories using random sampling.",
    ])

    add_h2(story, "1.3", "The ORCI Radiotherapy Fleet & Clinical Reality in Dar es Salaam")
    add_p(
        story,
        "Based on published medical-physics literature for ORCI (including the 2022 University of Dar es "
        "Salaam / ORCI Geant4 VitalBeam commissioning study, PMC9543005, and facility commissioning reports), "
        "ORCI's modern external-beam LINAC fleet consists of two <b>Varian VitalBeam</b> accelerators "
        "(installed 2019, capable of 6 MV, 10 MV, and 15 MV flattened photon beams, equipped with Millennium "
        "120-leaf tungsten MLCs) alongside a newer <b>Elekta Harmony</b> unit (2026, 6 MV routine energy). "
        "While 6 MV is widely used for routine treatments and produces zero photoneutrons, deep-seated pelvic, "
        "cervical, prostate, and abdominal tumours in larger patients often benefit from 10 MV or 15 MV "
        "photon beams because higher-energy X-rays deliver better skin sparing and deeper dose penetration."
    )
    add_p(
        story,
        "Evaluating 15 MV alongside 10 MV and a 6 MV negative control allows this study to quantify the exact "
        "radiation-protection trade-off whenever a clinical facility activates or expands high-energy (above "
        "10 MV) radiotherapy protocols under the supervision of the <b>Tanzania Atomic Energy Commission "
        "(TAEC)</b> and the Atomic Energy (Protection From Ionizing and Non-Ionizing Radiation) Regulations, "
        "2023 (Second Schedule)."
    )

    add_table(
        story,
        ["Parameter", "Baseline Assumed Value", "Provenance Status", "Technical Reference"],
        [
            ["Primary LINAC Model", "Varian VitalBeam (6 / 10 / 15 MV)", "Literature Verified", "PMC9543005 (ORCI/UDSM 2022)"],
            ["Main Vault Interior", "7.0 m (X) x 6.2 m (Y) x 3.0 m (Z)", "Assumed Baseline", "NCRP-151 / IAEA SRS-47 (pending ORCI drawings)"],
            ["Primary / Secondary Walls", "2.2 m East Primary; 1.2 m Secondary", "Assumed Baseline", "NCRP-151 15 MV structural concrete barrier"],
            ["Single-Bend L-Maze", "2.0 m wide x 6.2 m long, 1.1 m baffle", "Assumed Baseline", "NCRP-151 / IAEA SRS-47 (d2 = 6.35 m)"],
            ["Maze Shielded Door", "6 cm Borated PE (5 wt% B) + 3 cm Pb", "Assumed Baseline", "Standard 15 MV neutron-capture door"],
            ["Concrete Composition", "Portland (2.35 g/cm3, 1.0 wt% H ref)", "Reference + Parametric", "NIST / NCRP-151 (+ 0.5% dry & 2.0% wet runs)"],
            ["Clinical Workload (W)", "1,000 Gy/week x 50 weeks/year", "Illustrative Screening", "Typical high-volume East African LINAC (~75 pts/day)"],
            ["TAEC 2023 Dose Limits", "20 mSv/yr occ. (50 max); 1 mSv/yr pub.", "Verified Regulation", "Tanzanian Atomic Energy Regulations 2023, 2nd Sched."],
        ],
        [3.6, 4.4, 3.0, 5.8],
        caption="Table 1.1: ORCI Facility Context, Baseline Geometry Parameters, and Provenance Transparency",
    )

    add_h2(story, "1.4", "The Six Core Research Questions Governing This Project")
    add_p(
        story,
        "Every simulation run, C++ class, FastAPI endpoint, mathematical equation, and React dashboard panel "
        "in this project exists to answer six concrete scientific questions:"
    )
    add_bullets(story, [
        f"<b>Question 1 (Neutron Generation):</b> Where are photoneutrons born inside the ORCI LINAC head, and how many escape per therapeutic Gy? Our Stage A Geant4 15 MV model yields Q_n = {sa15['summary']['normalized_Qn_n_per_Gy']:.2e} n/Gy with {100*sa15['summary']['leakage_fraction']:.1f}% head leakage, compared to {sa10['summary']['normalized_Qn_n_per_Gy']:.2e} n/Gy at 10 MV and identically 0 at 6 MV.",
        f"<b>Question 2 (Neutron Transport & Thermalization):</b> How do fast photoneutrons scatter, bounce around the concrete vault and L-maze, and cool down in energy? Concrete hydrogen moderation reduces dose by {g0['maze_attenuation']['P08_to_P10']['ratio']:.1f}x down the 6.35 m maze (effective TVD = {g0['maze_attenuation']['P08_to_P10']['tvd_m']:.2f} m) while raising thermal fraction from {g0_pos['P02']['thermal_pct']:.0f}% at P02 to {g0_pos['P08']['thermal_pct']:.0f}% at P08 and {g0_pos['P09']['thermal_pct']:.0f}% at P09.",
        f"<b>Question 3 (Spatial Distribution):</b> Where are neutron fluence and ambient dose highest across P01 to P11 and the 48x32x14 3D room grid? Peak H*(10) occurs above isocentre at P02 ({g0_pos['P02']['Hstar10_mSv_per_Gy']:.2e} mSv/Gy) and drops over 3 orders of magnitude to P10 inside the maze door ({g0_pos['P10']['Hstar10_mSv_per_Gy']:.2e} mSv/Gy).",
        "<b>Question 4 (Patient Organ Dosimetry):</b> What neutron energy is deposited inside healthy organs of a radiotherapy patient? Using a 10-volume ICRP 110 anthropomorphic phantom and spectrum-folded ICRP 103 w_R = 16.83, a 70 Gy 15 MV 3D-CRT course imparts 16.0 mSv whole-body effective dose (29.0 mSv to lungs), rising to 48.1 mSv (87.0 mSv to lungs) under 3x IMRT.",
        "<b>Question 5 (Maze Door Shielding & Capture-Gamma Safety):</b> Is a borated-polyethylene + lead door mandatory at ORCI? Without BPE, P10 total induced dose reaches 34.73 mSv/yr at 25% 15 MV share and 3x IMRT (exceeding TAEC's 20 mSv/yr staff limit). Adding 6 cm BPE + 3 cm Pb suppresses transmitted neutrons below detection (0 scored events at P11; 95% UB + real capture-gamma < 7.33 mSv/yr).",
        "<b>Question 6 (Verification & Experimental Validation):</b> How do Geant4 results compare with NCRP-151 analytical formulas (Eq. 2.16, Wu-McGinley Eq. 2.17, Kersey Eq. 2.18), and what remains for experimental validation? Computational benchmarking is complete; physical Bonner-sphere/rem-counter measurements at ORCI remain honestly tagged as pending.",
    ])

    add_box(
        story, "example",
        "Example 1.1: Calculating Annual High-Energy Clinical Workload at ORCI",
        [
            "<b>Problem:</b> Suppose an ORCI VitalBeam unit treats 75 patients per day, 5 days per week, delivering an average of 2.67 Gy per patient fraction to the tumour isocentre, operating 50 weeks per year. If 25% of treatments use the 15 MV beam, compute (a) the weekly total photon workload W, (b) the annual 15 MV photon workload W_15, and (c) the total number of photoneutrons emitted from the LINAC head in one year using Geant4 Q_n = 2.76 x 10^11 n/Gy.",
            "<b>Solution:</b>",
            "(a) Weekly total workload: W = 75 patients/day x 5 days/wk x 2.67 Gy/patient = 1,001.25 Gy/wk (rounded to 1,000 Gy/wk reference baseline).",
            "(b) Annual 15 MV photon workload: W_15 = 1,000 Gy/wk x 50 wk/yr x 0.25 = 12,500 Gy/yr.",
            "(c) Annual photoneutrons escaping the LINAC head: N_n = W_15 x Q_n = 12,500 Gy/yr x (2.76 x 10^11 n/Gy) = 3.45 x 10^15 neutrons/year (3.45 quadrillion neutrons per year!).",
            "<b>Pedagogical Insight:</b> Scientific notation and dimensional analysis immediately turn an abstract medical-physics parameter into an unforgettable physical scale for students.",
        ],
    )

    add_box(
        story, "teaching",
        "Classroom Bridge: Explaining Photoneutrons to Secondary School Students",
        [
            "When B.Ed. Physics teachers explain radiotherapy in Form 4 or Form 6 classrooms, students often confuse X-rays (electromagnetic waves, zero mass, zero charge) with neutrons (subatomic nucleons, mass ~1 u, zero charge). Use a billiard-table analogy: the therapeutic X-ray beam is like a focused laser beam hitting a tumour, whereas when X-ray photons carry more than ~7 MeV of energy, they act like tiny hammers chipping loose marbles (neutrons) off the heavy tungsten walls of the machine head. Once loose, those neutrons bounce around the concrete room like billiard balls in 3D until hydrogen atoms in the walls or door absorb them.",
        ],
    )

    # =========================================================================
    # CHAPTER 2
    # =========================================================================
    add_chapter(
        story, 2,
        "Radiation & Nuclear Physics of Photoneutron Production",
        [
            "Derive the scaling of bremsstrahlung X-ray production with atomic number Z and incident electron energy E.",
            "Compute nuclear photoneutron threshold energies (separation energies S_n) from nuclear mass defects and Q-values for tungsten, lead, and copper isotopes.",
            "Explain the Giant Dipole Resonance (GDR) mechanism and prove why a 6 MV clinical beam produces identically zero photoneutrons.",
            "Interpret Stage A Geant4 birth vs. leakage lethargy energy spectra and component-by-component neutron yield budgets.",
        ],
    )

    add_h2(story, "2.1", "From Accelerated Electrons to Bremsstrahlung X-Rays")
    add_p(
        story,
        "Inside the Varian VitalBeam standing-wave accelerating waveguide, electrons are accelerated by "
        "S-band (~2.998 GHz) microwave electric fields to kinetic energies of 6.2 MeV (nominal 6 MV mode), "
        "10.5 MeV (10 MV mode), or 15.2 MeV (15 MV mode), with a narrow Gaussian energy spread (sigma = 0.12 "
        "to 0.30 MeV) and a radial beam spot sigma_r = 1.1 to 1.2 mm. This electron pencil beam strikes a "
        "thin <b>0.0889 cm tungsten (W, Z = 74) target</b> backed by <b>0.1575 cm copper (Cu, Z = 29)</b> "
        "for thermal heat dissipation."
    )
    add_p(
        story,
        "As relativistic electrons pass close to the strong Coulomb electric field of high-Z tungsten nuclei, "
        "they experience violent transverse acceleration and radiate electromagnetic energy according to Larmor's "
        "relativistic formula. This continuous X-ray emission is called <b>bremsstrahlung</b> ('braking radiation'). "
        "The radiative stopping power scales quadratically with atomic number Z and linearly with kinetic energy E:"
    )
    add_equation(story, "eq_01_brem.png", "Eq. 2.1", "Bethe-Heitler radiative stopping power scaling and radiative-to-collisional loss ratio.")
    add_p(
        story,
        "Notice the engineering trade-off captured in Equation 2.1: medical physicists choose tungsten (Z = 74, "
        "density 19.3 g/cm3, melting point 3,422 deg C) precisely because the Z^2 factor maximizes X-ray output "
        "efficiency! At E = 15.2 MeV in tungsten (Z = 74), the ratio (E * Z)/800 = (15.2 * 74)/800 = 1.41, "
        "meaning more than half of the electron energy converts into high-energy bremsstrahlung photons spanning "
        "a continuous spectrum from 0 MeV up to the endpoint energy E_max = 15.2 MeV. The copper flattening filter "
        "below the primary collimator then selectively attenuates the intense forward-peaked central photons to "
        "produce a flat clinical dose profile across the patient."
    )

    add_h2(story, "2.2", "The Giant Dipole Resonance (GDR) & Photoneutron Thresholds")
    add_p(
        story,
        "While photons below ~6 MeV interact almost exclusively with atomic electrons (photoelectric effect, "
        "Compton scattering, and electron-positron pair production above 1.022 MeV), photons with energies "
        "between 7 and 20 MeV have wavelengths comparable to the nuclear diameter (~10^-14 m). Their oscillating "
        "electric field drives all Z protons in the nucleus to oscillate collectively against all N neutrons. "
        "This collective nuclear vibration is known as the <b>Giant Dipole Resonance (GDR)</b>."
    )
    add_p(
        story,
        "When the absorbed photon energy E_gamma exceeds the <b>neutron separation energy S_n</b> (the binding "
        "energy holding the loosest neutron inside the nucleus), the excited compound nucleus decays almost "
        "instantly (~10^-16 s) by ejecting a neutron: a <b>(gamma, n) photonuclear reaction</b>. From relativistic "
        "conservation of mass-energy and momentum, the reaction Q-value and kinematic threshold energy are:"
    )
    add_equation(story, "eq_02_qval.png", "Eq. 2.2", "Photonuclear reaction Q-value and exact relativistic threshold energy E_th.")

    add_table(
        story,
        ["LINAC Component", "Material (Z)", "Key Isotopes", "Natural Abund. (%)", "(g,n) Threshold E_th [MeV]", "GDR Peak Energy [MeV]"],
        [
            ["Target, Primary Collimator, Jaws", "Tungsten (W, Z=74)", "W-182 / W-183 / W-184 / W-186", "26.5 / 14.3 / 30.6 / 28.4", "8.07 / 6.19 / 7.41 / 7.19", "~13.5 to 14.5"],
            ["Head Shielding Barrel & Cap", "Lead (Pb, Z=82)", "Pb-206 / Pb-207 / Pb-208", "24.1 / 22.1 / 52.4", "8.09 / 6.74 / 7.37", "~13.4 to 13.8"],
            ["Target Backing & Flattening Filter", "Copper (Cu, Z=29)", "Cu-63 / Cu-65", "69.2 / 30.8", "10.85 / 9.91", "~16.5 to 17.0"],
            ["Bunker Walls (Secondary Photons)", "Concrete (O, Si, Ca)", "O-16 / Si-28 / Ca-40", "99.8 / 92.2 / 96.9", "15.66 / 17.18 / 15.64", "~20.0 to 23.0"],
        ],
        [3.6, 2.7, 3.0, 2.6, 2.7, 2.2],
        caption="Table 2.1: Photonuclear (gamma,n) Threshold Energies and Giant Dipole Resonance Peaks for ORCI LINAC Materials",
    )

    add_box(
        story, "derivation",
        "Derivation 2.1: Proving Why 6 MV Produces Zero Photoneutrons in Tungsten",
        [
            "Consider the most abundant tungsten isotope, W-184 (30.6% natural abundance), undergoing the reaction gamma + W-184 -> W-183 + n.",
            "Step 1 (Atomic Masses in u): M(W-184) = 183.950931 u, M(W-183) = 182.950223 u, m_n = 1.008665 u.",
            "Step 2 (Mass Defect Delta m): Delta m = M(W-184) - M(W-183) - m_n = 183.950931 - 182.950223 - 1.008665 = -0.007957 u.",
            "Step 3 (Convert to MeV using 1 u * c^2 = 931.494 MeV): Q = -0.007957 x 931.494 = -7.412 MeV.",
            "Step 4 (Recoil Correction): The kinetic recoil term E_th / (2 * M_183 * c^2) = 7.412 / (2 x 170,417) = 2.17 x 10^-5 (0.002%), so E_th = 7.412 MeV.",
            "Step 5 (Compare to 6 MV Beam): Even the lowest-threshold stable tungsten isotope (W-183, 14.3% abundance) has E_th = 6.191 MeV, and lead Pb-207 has E_th = 6.738 MeV. In our 6 MV Geant4 model (electron energy 6.2 +/- 0.12 MeV), virtually zero bremsstrahlung photons carry energy above 6.19 MeV with significant cross-section. Hence our Geant4 6 MV negative control (vitalbeam_06MV_control) records identically 0 photoneutrons out of 50,000 primary electrons with 200x biasing!",
        ],
    )

    add_h2(story, "2.3", "Evaporation Energy Spectrum & Stage A Geant4 Results")
    add_p(
        story,
        "Once a GDR-excited nucleus emits a neutron, ~85% to 90% of photoneutrons emerge via statistical "
        "<b>compound-nucleus evaporation</b> (analogous to molecules evaporating from a hot liquid droplet), "
        "following a Maxwellian distribution characterized by nuclear temperature T (~0.4 to 0.7 MeV for W and Pb), "
        "while ~10% to 15% emerge via <b>direct emission</b> carrying a higher tail up to E_max - E_th (~8 MeV):"
    )
    add_equation(story, "eq_03_maxwell.png", "Eq. 2.3", "Maxwellian nuclear evaporation spectrum for photoneutrons born inside tungsten and lead.")
    add_p(
        story,
        "As those freshly born fast neutrons (mean energy ~1.2 to 1.8 MeV) attempt to escape the heavy tungsten "
        "collimator and thick lead head shielding, they undergo <b>inelastic scattering (n, n'gamma)</b> with W "
        "and Pb nuclei. Each inelastic collision excites a heavy nucleus and steals ~0.5 to 1.0 MeV from the "
        "neutron, softening the escaping leakage spectrum down to a mean energy around ~0.4 to 0.7 MeV, while "
        "almost no neutrons are actually captured inside the head (head leakage fraction = "
        f"<b>{100*sa15['summary']['leakage_fraction']:.1f}%</b> at 15 MV!). Figure 2.1 displays the exact "
        "Geant4 11.5.0 MT Stage A spectra and component yield breakdown."
    )
    add_figure(
        story,
        "fig01_stageA_spectra_components.png", "2.1",
        "Real Geant4 11.5.0 MT Stage A results: (a) photoneutron birth vs. head-leakage lethargy energy spectra at 15 MV and 10 MV, illustrating inelastic softening inside the tungsten/lead head; (b) component-by-component 15 MV photoneutron birth share with +/-1 sigma statistical uncertainties.",
    )

    # Stage A Component Breakdown Table
    comp_rows = [
        [c["component"], f"{c['weighted_yield']:.2f}", f"{c['fraction_pct']:.1f}%", f"+/- {c['abs_unc_pct']:.1f}%", f"{c['rel_unc_pct']:.1f}%"]
        for c in sa15["component_stats"]
    ]
    add_table(
        story,
        ["LINAC Head Component", "Weighted Yield", "Birth Share (%)", "Abs. 1s (%)", "Rel. 1s (%)"],
        comp_rows,
        [5.6, 2.8, 2.8, 2.8, 2.8],
        caption="Table 2.2: 15 MV Reference (10x10 cm2) LINAC Head Component Photoneutron Contributions (Geant4 Stage A, 100,000 e-, GB01 x200)",
        right_cols={1, 2, 3, 4},
    )

    add_box(
        story, "viva",
        "Examiner Question: Why does Tungsten dominate over Copper and Lead inside the LINAC head?",
        [
            "<b>Model High-Distinction Answer:</b> Three compounding physical factors explain Table 2.2. First, tungsten sits directly in the intensely forward-peaked primary photon fluence (target, primary collimator, and secondary jaws intercept the highest-flux photons before inverse-square falloff). Second, tungsten has a low (gamma,n) threshold (6.19 to 8.07 MeV) and large giant dipole resonance cross-section (~400 mb peak), whereas copper's threshold is much higher (9.91 to 10.85 MeV) and its cross-section is ~5x smaller (~75 mb). Third, lead head shielding sits radially further out where photon flux is already attenuated by the primary collimator.",
        ],
    )

    # =========================================================================
    # CHAPTER 3
    # =========================================================================
    add_chapter(
        story, 3,
        "Neutron Transport Physics, Moderation & Capture Reactions",
        [
            "Derive the exact classical elastic collision energy-loss formula E'/E as a function of target mass number A and scattering angle theta_cm.",
            "Use logarithmic lethargy calculus to prove mathematically why Hydrogen (A = 1) is the supreme neutron moderator inside concrete walls, human tissue, and borated polyethylene.",
            "Explain why molecular thermal scattering kernels S(alpha, beta) (TS_H_of_Water vs. TS_H_of_Polyethylene) are required below 4 eV.",
            "Write balanced nuclear equations for H(n,gamma)D and 10B(n,alpha)7Li thermal neutron capture and explain why the ORCI maze door pairs Borated PE with Lead.",
        ],
    )

    add_h2(story, "3.1", "Why Neutrons Travel in Straight Lines Yet Diffuse Like a Gas Cloud")
    add_p(
        story,
        "A common conceptual puzzle for undergraduate students observing our 3D viewer is why neutrons travel "
        "in razor-straight segments between interactions yet fill the entire ORCI bunker and wrap around a "
        "90-degree L-maze corner like an invisible gas. Both observations reflect the exact same fundamental "
        "physics: because a neutron has <b>zero electric charge</b>, it feels zero Coulomb force from atomic "
        "electrons and zero Lorentz force from room electric or magnetic fields. Between nuclear encounters, "
        "Newton's First Law dictates strictly straight-line free flight."
    )
    add_p(
        story,
        "However, the moment a neutron passes within the ~10^-15 m strong-nuclear-force range of an atomic "
        "nucleus (H, O, Si, or Ca in concrete; H, C, O, N in the patient), it undergoes a sudden elastic or "
        "inelastic billiard-ball collision and ricochets off at a random 3D angle. Across tens of thousands of "
        "neutrons undergoing 15 to 100 consecutive bounces against the concrete floor, ceiling, walls, and maze "
        "baffle, these individual <b>3D zig-zag random walks</b> superpose statistically into a smooth, "
        "diffusing volumetric radiation cloud that creeps down the maze corridor."
    )

    add_h2(story, "3.2", "Elastic Scattering Kinematics & Proof of Hydrogen's Moderating Power")
    add_p(
        story,
        "Below ~1 MeV, elastic scattering (where total kinetic energy is conserved between the neutron of mass "
        "m = 1 and a stationary target nucleus of mass number A) is the dominant slowing-down mechanism in "
        "concrete and water. Transforming from the laboratory frame to the center-of-mass (CM) frame and back "
        "yields the foundational equation of neutron moderation:"
    )
    add_equation(story, "eq_04_elastic.png", "Eq. 3.1", "Post-collision neutron energy ratio E'/E, minimum energy fraction alpha, and maximum fractional energy loss.")

    add_box(
        story, "derivation",
        "Derivation 3.1: Proving alpha = ((A - 1)/(A + 1))^2 From Conservation Laws",
        [
            "Consider a head-on (theta_cm = pi, 180 deg back-scatter) 1D elastic collision between a neutron of mass m = 1, initial velocity v_0, and a stationary nucleus of mass M = A.",
            "1. Conservation of linear momentum: 1 * v_0 = 1 * v_1 + A * V_2  =>  V_2 = (v_0 - v_1) / A.",
            "2. Conservation of kinetic energy: (1/2)(1)v_0^2 = (1/2)(1)v_1^2 + (1/2)A * V_2^2.",
            "3. Substitute V_2: v_0^2 - v_1^2 = (v_0 - v_1)^2 / A. Factor the left side as (v_0 - v_1)(v_0 + v_1).",
            "4. Divide by (v_0 - v_1) != 0: v_0 + v_1 = (v_0 - v_1) / A  =>  A*v_0 + A*v_1 = v_0 - v_1  =>  v_1 * (A + 1) = v_0 * (1 - A).",
            "5. Therefore v_1 / v_0 = -(A - 1) / (A + 1). Squaring gives the minimum remaining kinetic energy fraction: E'_min / E = (v_1 / v_0)^2 = ((A - 1) / (A + 1))^2 = alpha!",
            "<b>Stunning Consequence for Hydrogen (A = 1):</b> Plugging A = 1 gives alpha = ((1-1)/(1+1))^2 = 0! A neutron can lose <b>100% of its kinetic energy in a single head-on collision with a hydrogen proton</b> (just like a cue ball stopping dead when hitting an identical billiard ball). By contrast, against Lead (A = 207), alpha = (206/208)^2 = 0.9809, meaning a neutron loses at most 1.9% of its energy per bounce!",
        ],
    )

    add_h2(story, "3.3", "Lethargy Calculus & Average Collisions to Thermalize")
    add_p(
        story,
        "Because neutron energies span <b>ten orders of magnitude</b> inside the ORCI treatment room (from "
        "10 MeV fast photoneutrons down to 0.0253 eV room-temperature thermal neutrons), linear energy scales "
        "collapse everything below 0.1 MeV into an unreadable sliver. Nuclear physicists therefore define a "
        "dimensionless logarithmic variable called <b>lethargy (u)</b>, together with the mean logarithmic "
        "energy decrement per elastic collision (xi):"
    )
    add_equation(story, "eq_05_lethargy.png", "Eq. 3.2", "Neutron lethargy u, mean logarithmic energy loss per collision xi, and mean collisions to thermalize.")
    add_p(
        story,
        "For Hydrogen (A = 1), taking the limit of Equation 3.2 as alpha -> 0 (using L'Hopital's Rule from "
        "first-year university calculus: lim_{a->0} a*ln(a) = 0) gives <b>xi = 1.000 exactly</b>! Table 3.1 "
        "compares all major elements found inside the ORCI vault, patient phantom, and maze door."
    )

    add_table(
        story,
        ["Element", "Mass No. A", "alpha = ((A-1)/(A+1))^2", "Max Energy Loss (1 - alpha)", "Mean Lethargy Gain xi", "Collisions (1 MeV -> 0.025 eV)"],
        [
            ["Hydrogen (H)", "1", "0.0000", "100.0%", "1.0000", "~18 collisions"],
            ["Boron (B-10)", "10", "0.6694", "33.1%", "0.1869", "~94 collisions"],
            ["Carbon (C-12)", "12", "0.7160", "28.4%", "0.1578", "~111 collisions"],
            ["Oxygen (O-16)", "16", "0.7785", "22.1%", "0.1199", "~146 collisions"],
            ["Silicon (Si-28)", "28", "0.8669", "13.3%", "0.0697", "~251 collisions"],
            ["Calcium (Ca-40)", "40", "0.9048", "9.5%", "0.0492", "~356 collisions"],
            ["Tungsten (W-184)", "184", "0.9785", "2.15%", "0.0108", "~1,620 collisions"],
            ["Lead (Pb-207)", "207", "0.9809", "1.91%", "0.0096", "~1,820 collisions"],
        ],
        [2.9, 1.8, 3.0, 2.8, 2.8, 3.5],
        caption="Table 3.1: Elastic Neutron Moderation Efficiency Across ORCI Concrete, Tissue, Door, and LINAC Head Elements",
        right_cols={1, 2, 3, 4},
    )

    add_h2(story, "3.4", "Thermal Scattering S(alpha, beta) & Why Concrete Hydration Matters")
    add_p(
        story,
        "Once a neutron slows down below ~4 eV, its kinetic energy approaches the chemical binding energies "
        "(~0.1 to 0.5 eV) and thermal vibrational energies (~0.0253 eV at 293.6 K) of molecules. A hydrogen "
        "atom inside hydrated Portland cement paste (H2O bound in calcium-silicate-hydrate gel) or inside "
        "borated polyethylene (CH2 polymer chains) is no longer a free stationary proton! Treating it as a "
        "free gas yields severe errors in thermal albedo and maze transmission."
    )
    add_p(
        story,
        "In Geant4 11.5.0 MT (`Materials.cc` and `PhysicsList.cc`), we explicitly activate "
        "<b>G4ThermalNeutrons</b> with ENDF/B-VIII.0 molecular thermal scattering kernels S(alpha, beta) from "
        "<b>G4NDL4.7.1</b>: specifically <code>TS_H_of_Water</code> for Portland concrete, water slab, and "
        "ICRP 110 human tissues, and <code>TS_H_of_Polyethylene</code> for the 6 cm borated polyethylene door. "
        "Furthermore, because Table 3.1 proves hydrogen dominates moderation despite being only ~1% of concrete "
        "by mass, even small changes in concrete hydration (such as tropical aging/drying from 1.0 wt% H down "
        "to 0.5 wt% H in Dar es Salaam, investigated in Experiment 8.5) significantly harden the maze neutron "
        "spectrum and raise maze door dose!"
    )

    add_h2(story, "3.5", "Thermal Capture Reactions & The BPE + Lead Door Engineering Synergy")
    add_p(
        story,
        "Thermal neutrons (< 0.5 eV) cannot be stopped forever by scattering alone; they must be absorbed via "
        "radiative or charged-particle nuclear capture reactions. Inside the ORCI bunker, two capture reactions "
        "govern secondary photon dose and door design:"
    )
    add_bullets(story, [
        "<b>Hydrogen Radiative Capture in Concrete & Tissue:</b> n + 1H -> 2H + gamma (E_gamma = <b>2.223 MeV</b>, thermal cross-section 0.332 barns). These penetrating 2.223 MeV capture gammas flood the bunker and maze walls and correspond to an ICRP 74 Table A.21 fluence-to-dose coefficient of 8.30 pSv*cm2.",
        "<b>Boron-10 Charged-Particle Capture in the Maze Door:</b> n + 10B -> 7Li + alpha (94% branch emits a soft <b>0.478 MeV</b> gamma; 6% ground state; giant thermal cross-section = <b>3,840 barns</b>, more than 11,500 times larger than hydrogen!). Natural boron contains 19.9% B-10, so loading polyethylene with 5 wt% boron stops thermal neutrons within millimetres while replacing penetrating 2.223 MeV H-capture gammas with much softer 0.478 MeV gammas.",
        "<b>Why 3 cm of Lead Sits Outside the 6 cm BPE Layer:</b> Lead (Z = 82, 11.35 g/cm3) is useless alone against neutrons (1,820 collisions to thermalize!), but 3 cm of lead attenuates 0.478 MeV boron-capture gammas by >99% (tenth-value layer TVL ~ 1.2 cm) and strongly reduces 2.223 MeV concrete capture gammas. Placing BPE on the <i>vault-facing side</i> and Lead on the <i>outer corridor side</i> maximizes both neutron absorption and capture-gamma attenuation.",
    ])

    add_box(
        story, "teaching",
        "Teaching Connection: Turning L'Hopital's Rule Into Real Nuclear Engineering",
        [
            "In undergraduate calculus, students often wonder when limits like lim_{x->0} x ln(x) = 0 will ever matter outside an exam. In Equation 3.2, xi = 1 + [alpha / (1 - alpha)] ln(alpha) is literally indeterminate (0 * -infinity) at A = 1 (Hydrogen)! Applying L'Hopital's Rule directly proves xi(H) = 1, explaining why concrete walls need water hydration and why the ORCI door uses polyethylene (CH2) rather than lead to slow down fast neutrons.",
        ],
    )

    # =========================================================================
    # CHAPTER 4
    # =========================================================================
    add_chapter(
        story, 4,
        "Applied Mathematics of Monte Carlo Simulation & Uncertainty Propagation",
        [
            "Explain the 7-dimensional linear Boltzmann neutron transport equation and why Monte Carlo sampling solves complex 3D L-maze geometries where analytical formulas fail.",
            "Prove the inverse-transform sampling formula s = -(1/Sigma_t) ln(1 - xi) for exponential free-path lengths.",
            "Derive the track-length fluence estimator, GB01 importance-sampling weight preservation, Effective Sample Size (ESS), and per-history vs. per-step sample variance.",
            "Derive the 95% confidence Poisson 'Rule of 3' upper bound from first principles and apply it numerically to P11 outside the shielded ORCI door.",
        ],
    )

    add_h2(story, "4.1", "The Linear Boltzmann Transport Equation")
    add_p(
        story,
        "Neutron transport throughout the ORCI bunker is governed mathematically by the steady-state <b>Linear "
        "Boltzmann Integro-Differential Transport Equation</b> for the angular neutron flux psi(r, E, Omega), "
        "a function of six phase-space variables (3 spatial coordinates x, y, z; kinetic energy E; and 2 unit "
        "direction angles theta, phi):"
    )
    add_equation(story, "eq_06_boltzmann.png", "Eq. 4.1", "Steady-state linear Boltzmann neutron transport equation balancing streaming, total removal, in-scattering, and source.")
    add_p(
        story,
        "The left-hand side sums neutron leakage out of an infinitesimal volume (Omega dot grad psi) and total "
        "interaction removal (Sigma_t * psi), where Sigma_t(r, E) is the macroscopic total cross-section [cm^-1]. "
        "The right-hand side sums neutrons scattering into energy E and direction Omega from all other energies "
        "E' and directions Omega', plus the external photoneutron source S. Because the ORCI bunker contains "
        "discontinuous material boundaries (concrete walls, 90-degree maze baffle, BPE+Pb door, and a 10-volume "
        "human phantom) alongside thousands of sharp nuclear cross-section resonances in G4NDL4.7.1, solving "
        "Equation 4.1 analytically in closed form is mathematically impossible. <b>Monte Carlo simulation</b> "
        "solves it directly by playing out the exact stochastic physics of individual particles."
    )

    add_h2(story, "4.2", "Inverse-Transform Sampling of Particle Free-Path Lengths")
    add_p(
        story,
        "At every simulation step inside Geant4, the engine must answer: <i>how far does this neutron travel "
        "in a straight line before hitting a nucleus?</i> From probability theory, the probability of surviving "
        "distance s without interacting is exp(-Sigma_t * s), giving an exponential probability density function "
        "p(s) = Sigma_t * exp(-Sigma_t * s). Integrating p(s) from 0 to s yields the cumulative distribution "
        "function F(s) = 1 - exp(-Sigma_t * s). Setting F(s) equal to a uniform pseudo-random number xi in (0, 1) "
        "and inverting gives the exact sampling formula:"
    )
    add_equation(story, "eq_07_inv_sample.png", "Eq. 4.2", "Inverse-transform sampling of exponential neutron free-path length s from uniform random deviate xi.")
    add_p(
        story,
        "Notice how clean this calculus proof is for mathematics teachers: because 1 - xi has the exact same "
        "Uniform(0, 1) distribution as xi, Geant4 draws xi from the MixMaxRng pseudo-random number generator, "
        "computes s = -ln(xi) / Sigma_t, and checks whether s crosses a geometric volume boundary before "
        "reaching the sampled collision site!"
    )

    add_h2(story, "4.3", "Track-Length Fluence Estimation & Per-History Variance")
    add_p(
        story,
        "How does `RoomScorer.cc` measure neutron fluence Phi [n/cm2/Gy] inside each of the 11 spherical "
        "detectors (P01 to P11) and each of the 21,504 cubic room voxels? Rather than merely counting boundary "
        "crossings (which misses short glances and introduces high variance), Geant4 evaluates the exact "
        "<b>Track-Length Estimator (TLE)</b>: summing the weighted chord length w * l of every neutron step "
        "inside volume V:"
    )
    add_equation(story, "eq_08_tracklen.png", "Eq. 4.3", "Unbiased track-length fluence estimator and true per-history relative standard error.")
    add_p(
        story,
        "A critical statistical subtlety corrected in our ORCI C++ code is <b>per-history vs. per-step variance</b>. "
        "A single thermal neutron bouncing repeatedly inside scoring sphere P08 might take 8 Geant4 steps inside "
        "that sphere. Those 8 steps are strongly correlated (not independent samples!). If a naive programmer "
        "treats each step as an independent sample, the reported uncertainty is artificially underestimated. "
        "In `RoomScorer.cc`, we first accumulate the total contribution phi_{j,k} for primary history k inside "
        "an event buffer, and only at `EndOfEventAction` add phi_{j,k} and phi_{j,k}^2 to the run totals. By "
        "the Central Limit Theorem, this produces a mathematically unbiased 1-sigma uncertainty that shrinks as "
        "1 / sqrt(N_hist)."
    )

    add_h2(story, "4.4", "GB01 Importance Sampling, Effective Sample Size & Error Propagation")
    add_p(
        story,
        "Photoneutron reactions are rare (~1 in 10,000 photons interacts via (gamma,n)). Simulating analog "
        "electrons without variance reduction would require tens of millions of electrons just to collect 100 "
        "neutrons. In Stage A (`PhotoNuclearBiasingOperator.cc`), we apply Geant4's exact <b>GB01 generic "
        "cross-section biasing</b> by a factor of 200x. Whenever a biased photonuclear reaction occurs, Geant4 "
        "multiplies the created neutron's statistical weight w by the exact survival/likelihood ratio so the "
        "expected physical mean remains 100% unbiased!"
    )
    add_p(
        story,
        "Because weighted phase-space particles have unequal weights w_i, the true statistical power of the "
        "Stage A source file is measured by Kish's <b>Effective Sample Size (ESS)</b>, and its relative source "
        "uncertainty sigma_A propagates in quadrature with Stage B transport uncertainty sigma_B:"
    )
    add_equation(story, "eq_09_bias_ess.png", "Eq. 4.4", "GB01 weight-preserving biasing, Kish Effective Sample Size (ESS), and Stage A + B quadrature uncertainty.")
    add_p(
        story,
        f"For our 15 MV reference Stage A dataset (`vitalbeam_15MV`), we have {sa15['phase_space_stats']['n_leakage_records']:,} "
        f"weighted leakage records with ESS = {sa15['phase_space_stats']['effective_sample_size']:.1f}, giving "
        f"a Stage A source floor of sigma_A = +/- {sa15['phase_space_stats']['source_rel_unc_pct']:.2f}%. For "
        f"10 MV (`vitalbeam_10MV`), boosting Stage A to 350,000 primary electrons raised leakage records from 65 "
        f"to {sa10['phase_space_stats']['n_leakage_records']:,} (ESS = {sa10['phase_space_stats']['effective_sample_size']:.1f}, "
        f"sigma_A = +/- {sa10['phase_space_stats']['source_rel_unc_pct']:.2f}%). Note an essential mathematical "
        "lesson for students: even if you ran Stage B for infinity histories (sigma_B -> 0), the combined "
        "uncertainty sigma_comb = sqrt(sigma_A^2 + sigma_B^2) can NEVER drop below sigma_A!"
    )

    add_h2(story, "4.5", "Zero-Event Statistics: Deriving the 95% Poisson 'Rule of 3'")
    add_p(
        story,
        "Outside the 6 cm Borated PE + 3 cm Lead maze door at position <b>P11</b>, all 60,000 Stage B neutron "
        "histories recorded <b>0 neutron scoring events</b>. An inexperienced student might write 'Dose at P11 = 0 "
        "mSv/Gy, 100% safe!' That would be a grave scientific error: observing 0 events in a finite Monte Carlo "
        "sample does NOT prove zero physical radiation; it only places a statistical upper confidence bound on "
        "how large the true mean could be. Using the Poisson distribution P(k | lambda) = (lambda^k e^-lambda)/k!:"
    )
    add_equation(story, "eq_10_rule3.png", "Eq. 4.5", "Exact derivation of the 95% one-sided Poisson upper confidence bound ('Rule of 3') for zero observed events.")

    add_box(
        story, "example",
        "Example 4.1: Hand-Calculating P11's 95% Poisson Upper Bound From ORCI Baseline Data",
        [
            f"<b>Given (from orci_room_15MV_g0_room_meta.json):</b> N_StageB = {g0['meta']['n_stageB_histories']:,} histories, Stage A total leaked weight W_leak = {g0['meta']['stageA_total_leaked_weight']:.4f}, N_StageA_e = {g0['meta']['n_stageA_primary_electrons']:,}, isocentre photon dose D_gamma,iso = {g0['meta']['stageA_iso_dose_Gy_per_e']:.4e} Gy/e-, P11 sphere radius R = 25.0 cm.",
            "<b>Step 1 (Sphere Volume & Mean Chord Length):</b> V = (4/3)*pi*R^3 = (4/3)*pi*(25)^3 = 65,449.8 cm3. By Cauchy's theorem for a convex sphere, mean chord length l_bar = 4V/S = (4/3)*R = 33.33 cm.",
            f"<b>Step 2 (Average Neutron Weight per History):</b> w_bar = W_leak / (N_StageB * N_StageA_e) = {g0['meta']['stageA_total_leaked_weight']:.4f} / ({g0['meta']['n_stageB_histories']} * {g0['meta']['n_stageA_primary_electrons']}).",
            f"<b>Step 3 (95% Upper Bound Fluence via Rule of 3):</b> Phi_95,UB = (3 * w_bar * l_bar) / (V * D_gamma,iso) = <b>{g0_pos['P11']['upper_bound_95_phi_per_Gy']:.2e} n/cm2/Gy</b>.",
            f"<b>Step 4 (Convert to H*(10) using conservative 25 pSv*cm2 thermal/epithermal door factor):</b> H*(10)_95,UB = {g0_pos['P11']['upper_bound_95_phi_per_Gy']:.2e} x 25 x 10^-9 = <b>{g0_pos['P11']['upper_bound_95_Hstar10_mSv_per_Gy']:.2e} mSv/Gy</b>.",
            "<b>Match Check:</b> This matches the exact value served by backend/server.py and displayed on Page 06 and Page 07!",
        ],
    )

    add_h2(story, "4.6", "Log-Log Interpolation of ICRP 74 & ICRU 95 Conversion Curves")
    add_p(
        story,
        "Because neutron conversion coefficients h*(10, E) vary smoothly as approximate power laws across "
        "decades of energy (from ~10.6 pSv*cm2 at thermal energy up to ~425 pSv*cm2 at 1.2 MeV), linear "
        "interpolation between tabulated points introduces large systematic errors. Both Geant4 (`RoomScorer.cc`) "
        "and Python (`backend/server.py:interp_loglog`) perform exact <b>log-log interpolation</b>: linearly "
        "interpolating log10(h*) against log10(E), then exponentiating back via 10^y. Figure 4.1 shows both the "
        "15 MV Stage B uncertainty budget across P01 to P11 and the continuous ICRP 74 vs. ICRU 95 curves."
    )
    add_figure(
        story,
        "fig02_mc_uncertainty_icrp_curves.png", "4.1",
        "(a) Per-position Stage B and combined (Stage A + B) relative 1-sigma statistical uncertainties for the 15 MV baseline (N = 60,000); (b) ICRP Publication 74 h*(10) and ICRU Report 95 h* log-log fluence-to-dose conversion curves across Thermal, Epithermal, and Fast energy regimes.",
    )
