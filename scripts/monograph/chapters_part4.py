"""
Part IV (final chapter), Part V & Appendices of the ORCI Neutron Dosimetry Teaching Monograph:
  Chapter 13: The 3D Interactive Bunker & 8 Scientific Visualization Modes (Three.js + GLSL)
  Chapter 14: Curriculum Mapping & Ready-to-Teach Lesson Plans for B.Ed. Math & Physics Educators
  Chapter 15: Comprehensive Oral Defense (Viva) Bank (25 Q&As) & Worked Problem Set (15 Problems)
  Chapter 16: Reproducibility, Local Execution, Vercel + Docker Hosting & Phase II Roadmap
  Appendices A, B & C: Complete 18-Dataset Inventory, Macro Reference & Standards Bibliography
"""
from __future__ import annotations
from pdf_style import (
    add_box, add_bullets, add_chapter, add_code_block, add_figure,
    add_h2, add_h3, add_p, add_part_divider, add_table,
)


def build_part4(story: list, data: dict):
    sa = data["stageA"]
    sb = data["stageB"]
    prov = data["provenance"]

    # =========================================================================
    # CHAPTER 13
    # =========================================================================
    add_chapter(
        story, 13,
        "The 3D Interactive Bunker & 8 Scientific Visualization Modes (Three.js + GLSL)",
        [
            "Explain the architectural 3D scene graph in LinacBunker3D.jsx and how Three.js coordinates map 1:1 onto Geant4's (0, 0, 0) isocentre physics frame.",
            "Explain why individual Monte Carlo trajectories appear as straight lines while real bunker radiation behaves collectively as a diffusing volumetric fog.",
            "Describe the mathematical algorithms behind all 8 interactive visualization modes (3D Volumetric Fog, Streamlines, Wavefront, Isosurfaces, Slice Scanner, Capture Gammas, Patient Wash, and Straight Lines).",
            "Interpret horizontal XY and vertical XZ cross-sections of the real 48x32x14 (21,504-voxel) Geant4 3D volumetric grid.",
        ],
    )

    add_h2(story, "13.1", "Architectural 3D Bunker Fidelity Anchored to Exact Geant4 Physics")
    add_p(
        story,
        "In `frontend/src/components/LinacBunker3D.jsx`, Three.js constructs a clinically recognizable "
        "architectural CAD twin of the ORCI treatment vault without shifting a single physics coordinate: "
        "every scoring sphere (`P01` to `P11`), every 3D voxel center, every Geant4 trajectory vertex, and the "
        "patient phantom remain anchored at exact Geant4 coordinates (`1 Three.js unit = 1 metre`, mapping "
        "Geant4 `(x, y, z)` into Three.js `(x, z, -y)` so `+Y` is upward in WebGL). Architectural realism "
        "features include off-white CAD concrete walls with crisp `EdgesGeometry` drafting linework, a "
        "45-degree chamfered inner L-maze baffle (`THREE.ExtrudeGeometry`) with lower stainless/concrete "
        "wainscot trim, stepped recessed clinical cabinetry alcoves, a slatted vertical entrance security gate "
        "paired with the `6 cm BPE + 3 cm Pb` door, a sculpted curved LINAC gantry with dual kV imaging arms "
        "rotating dynamically by `gantryAngleDeg`, 4 wall alignment laser pods, a room status display, and a "
        "mobile physics cart."
    )

    add_h2(story, "13.2", "Physics vs. Visuals: Why Straight Lines Mislead & Why 3D Volumetric Fog Wins")
    add_p(
        story,
        "Earlier prototypes rendered only thin 1-pixel `LineSegments` for 90 individual Geant4 tracks. While "
        "physically truthful for individual zero-charge free flights, thin lines visually resemble straight "
        "laser rays shooting outward from the LINAC head, obscuring the true collective physics: bouncing "
        "albedo pressure, concrete moderation, thermal cooling, and corner-wrapping diffusion down the L-maze. "
        "To resolve this, we engineered a unified <b>8-mode interactive visualization engine</b> "
        "(`bunkerVizModes.js` + `LinacBunker3D.jsx`) driven directly by the real `48 x 32 x 14 = 21,504` "
        "Geant4 voxel grid and sampled tracks."
    )
    add_table(
        story,
        ["Mode", "Visual Metaphor", "Underlying Mathematics & Geant4 Data Source"],
        [
            ["01 · 3D Fog (Default)", "Translucent Volumetric Radiation Cloud", "Custom GLSL radial-Gaussian billboard shader (`NormalBlending`), 98.5th-percentile log10 normalization, 6-neighbor 3D diffusion smoothing across 48x32x14 voxels, Wave vs. Steady playback, and Density/Metric controls."],
            ["02 · Streamlines", "Curved Diffusion Flow Ribbons", "Integrates smooth 3D streamlines along the negative spatial dose gradient (-grad log H*(10)) from the LINAC head through the vault and around the 90-deg L-maze corner using Catmull-Rom splines."],
            ["03 · Wavefront", "Expanding Time-of-Flight Echo Shells", "Translucent propagating diffusion fronts synchronized to real physical neutron time-of-flight (ns -> us), showing fast direct arrival followed by delayed thermalized wall echoes."],
            ["04 · Isosurfaces", "3D Equal-Dose Contour Shells", "Nested semi-transparent iso-dose envelopes separating high-dose isocentre core (>10^-1 mSv/Gy), mid-vault scatter (>10^-2), and maze corridor (>10^-3)."],
            ["05 · Slice Scanner", "Interactive Tomographic Planes", "Live horizontal XY / vertical XZ / YZ cross-section slices sweeping smoothly through the 48x32x14 Geant4 grid for precise quantitative inspection."],
            ["06 · Capture Gammas", "Secondary Photon Bursts", "Highlights 2.223 MeV H(n,gamma) concrete wall capture sites and 0.478 MeV 10B(n,alpha-gamma) door capture bursts as distinct amber/cyan flashes."],
            ["07 · Patient Wash", "Focused Organ Immersion", "Isolates the local high-LET neutron bath enveloping the translucent 10-volume ICRP 110 human phantom (Tumour, Lungs, Spine, Torso, Head, Pelvis)."],
            ["08 · Straight Lines", "Raw Geant4 Free-Flight Tracks", "Renders exact collision-vertex `LineSegments` from `*_trajectories.csv`, allowing one-click side-by-side comparison between raw microscopic free flights and macroscopic 3D volumetric fog."],
        ],
        [2.7, 3.6, 10.5],
        caption="Table 13.1: Mathematical and Physical Basis of All 8 Interactive 3D Particle-Spreading Modes",
    )

    add_h2(story, "13.3", "Quantitative Verification of the 48 x 32 x 14 Geant4 3D Voxel Grid")
    add_p(
        story,
        "In `orci_room_15MV_g0_3d_volume.json`, Geant4 divides the entire bunker and shielding envelope "
        "(`x in [-750, +450]`, `y in [-400, +400]`, `z in [-140, +210] cm`) into <b>21,504 cubic voxels</b> "
        "(25 cm side length), of which <b>16,801 voxels (78.1%)</b> scored neutron fluence and <b>7,464 voxels</b> "
        "achieved <25% statistical uncertainty. Figure 13.1 displays exact horizontal XY and vertical XZ slices "
        "extracted directly from this 3D array, while Figure 13.2 contrasts the two orthogonal neutron population "
        "decompositions (History vs. Energy) across P01 to P10."
    )
    add_figure(
        story,
        "fig13_3d_voxel_slices.png", "13.1",
        "Direct quantitative slices of the real 48x32x14 Geant4 3D voxel grid (orci_room_15MV_g0_3d_volume.json): (a) horizontal XY plane through isocentre revealing intense central core and continuous diffusion into the West L-maze; (b) vertical XZ elevation showing downward leakage and concrete floor/ceiling albedo.",
    )
    add_figure(
        story,
        "fig14_orthogonal_decomposition.png", "13.2",
        "Strict orthogonal population breakdowns across P01 to P10 (15 MV baseline): (a) Transport History (Uncollided + Room-Scattered = 100%); (b) Kinetic Energy Group (Thermal + Epithermal + Fast = 100%).",
    )

    # =========================================================================
    # PART V DIVIDER + CHAPTERS 14, 15, 16 + APPENDICES
    # =========================================================================
    add_part_divider(
        story,
        "PART V",
        "Pedagogy for Future Educators, Viva Defense Mastery, Problem Bank & Deployment",
        (
            "Because the two students conducting this research are training to become Mathematics and Physics "
            "teachers, this concluding part translates every equation and simulation into classroom pedagogy: "
            "explicit curriculum mappings, three ready-to-teach 90-minute lesson plans, 25 oral-defense viva "
            "questions with high-distinction model answers, 15 worked exam-style problems, cloud hosting "
            "architecture, and full reproducible appendices."
        ),
        [
            "Chapter 14: Curriculum Mapping & Ready-to-Teach Lesson Plans for B.Ed. Math & Physics Educators",
            "Chapter 15: Comprehensive Oral Defense (Viva) Bank (25 Q&As) & Worked Problem Set (15 Problems)",
            "Chapter 16: Reproducibility, Local Execution, Vercel + Docker Hosting & Phase II Roadmap",
            "Appendices A, B & C: Complete 18-Dataset Inventory, Macro Reference & International Standards",
        ],
    )

    # =========================================================================
    # CHAPTER 14
    # =========================================================================
    add_chapter(
        story, 14,
        "Curriculum Mapping & Lesson Plans for B.Ed. Mathematics & Physics Teachers",
        [
            "Map every component of the ORCI Monte Carlo project onto core Undergraduate & A-Level (Form 5/6) Mathematics and Physics syllabus topics.",
            "Deliver three structured 90-minute inquiry-based lessons using the live ORCI Web Application as an interactive virtual laboratory.",
            "Identify and proactively dismantle six widespread student misconceptions about radiation, logarithms, random sampling, and zero-event statistics.",
        ],
    )

    add_h2(story, "14.1", "Direct Syllabus Mapping: Undergraduate & A-Level Mathematics + Physics")
    add_p(
        story,
        "A remarkable pedagogical advantage of this capstone project is that it unifies nearly the entire "
        "Tanzanian / East African B.Ed. Mathematics and Physics curriculum inside one authentic local hospital "
        "case study. Table 14.1 equips both student-teachers to connect abstract syllabus units directly to "
        "ORCI Dar es Salaam."
    )
    add_table(
        story,
        ["Mathematics / Physics Syllabus Unit", "Exact Manifestation in ORCI Project", "Live Web App Workspace to Demo"],
        [
            ["Nuclear Physics: Binding Energy & Q-Values", "W-184 (gamma,n) E_th = 7.41 MeV; 6 MV zero control; 10B(n,alpha)7Li capture", "04 · LINAC & Neutron Source (15/10/6 MV)"],
            ["Classical Mechanics: 1D/2D Elastic Collisions", "Derivation of alpha = ((A-1)/(A+1))^2 explaining H vs. Pb moderation", "08 · Exp 8.5 Concrete H% (0.5/1.0/2.0%)"],
            ["Calculus: Integrals, Limits & L'Hopital's Rule", "Lethargy integral E dPhi/dE, lim_{a->0} a ln(a) = 0, inverse-transform PDF", "06 · Spatial Results (60-Bin Spectra)"],
            ["Linear Algebra: 3x3 Orthogonal Matrices", "IEC gantry rotation R_Y(theta) around Y-axis predicting P04 vs. P08 shifts", "08 · Exp 8.3 4-Gantry 3D + IEC Diagram"],
            ["Probability: Exponential, Poisson & CLT", "Free-path sampling -ln(xi)/Sigma_t, 1/sqrt(N) error, P11 Poisson Rule of 3", "06 · P01-P11 Status & 09 · Validation"],
            ["Logarithms & Exponential Decay", "Log-log ICRP 74 interpolation, maze TVD = d/log10(H1/H2), log heatmaps", "01 & 06 · Dose vs. Distance [m] Graph"],
            ["Radiation Protection & Radiobiology", "ICRP 74 H*(10), ICRU 95 H*, ICRP 103 w_R(E), TAEC 2023 statutory limits", "07 · Dosimetry (Room + Patient Organs)"],
            ["Computational Science & 3D Graphics", "C++17 multithreading, REST APIs, WebGL coordinate transforms & GLSL fog", "05 · 8-Mode Transport & 10 · Console"],
        ],
        [4.5, 7.6, 4.7],
        caption="Table 14.1: Curriculum Alignment Matrix Linking ORCI Neutron Dosimetry to B.Ed. Mathematics & Physics Courses",
    )

    add_h2(story, "14.2", "Three Ready-to-Teach 90-Minute Interactive Lesson Plans")

    add_box(
        story, "teaching",
        "Lesson Plan 1 (Physics — 90 min): Elastic Collisions & Why Concrete Needs Water to Stop Neutrons",
        [
            "<b>Target Audience:</b> Form 6 Physics or Year 1/2 Undergraduate Mechanics & Nuclear Physics.",
            "<b>0–15 min (Hook):</b> Show `05 · Neutron Transport` in `01 · 3D Fog` mode. Ask: 'Lead stops X-rays in millimetres. Why do we put plastic (polyethylene) and hydrated concrete in front of neutrons instead of pure lead?'",
            "<b>15–45 min (Guided Board Derivation):</b> Have students derive E'_min/E = ((A-1)/(A+1))^2 from momentum and kinetic energy conservation (Derivation 3.1) and plug in A = 1 (Hydrogen) vs. A = 207 (Lead).",
            "<b>45–70 min (Virtual Lab Inquiry):</b> Open `08 · Parametric Studies -> 8.5 Concrete H%`. Have pairs record P08 thermal % and P10 dose across 0.5%, 1.0%, and 2.0 wt% H concrete and explain the Dar es Salaam tropical aging effect.",
            "<b>70–90 min (Assessment & Exit Ticket):</b> Students calculate how many collisions are needed to cool a 2 MeV neutron to 0.025 eV in Carbon (A=12) vs. Hydrogen (A=1).",
        ],
    )

    add_box(
        story, "teaching",
        "Lesson Plan 2 (Mathematics — 90 min): 3D Rotation Matrices & Logarithmic Decay in Real Hospitals",
        [
            "<b>Target Audience:</b> Year 1/2 Undergraduate Linear Algebra or Applied Calculus.",
            "<b>0–20 min (Matrix Setup):</b> Write R_Y(theta) on the board. Ask students to compute R_Y(90 deg) * [0, 0, 100]^T and R_Y(270 deg) * [0, 0, 100]^T and compute Euclidean distances to P04 (280, 0, 0) and P08 (-405, 210, 0).",
            "<b>20–50 min (Live Verification):</b> Open `08 · Parametric Studies -> 8.3 4-Gantry 3D`. Rotate the 4 synced 3D bunkers and verify that Geant4 P08 dose at 270 deg (4.78e-2) is ~2x higher than at 90 deg (2.41e-2), matching the inverse-square ratio (547/370)^2 = 2.19!",
            "<b>50–75 min (Logarithmic Slope Analysis):</b> Open `06 · Spatial Results -> Dose vs Distance [m]`. Switch between Linear and Log Y-axes so students see visually why exponential maze decay becomes a straight line on a semi-log plot, and compute TVD = 6.35 / log10(51.6) = 3.71 m.",
            "<b>75–90 min (Exit Problem):</b> Given a new 8.0 m maze with TVD = 3.71 m, predict the attenuation factor 10^(8.0/3.71).",
        ],
    )

    add_box(
        story, "teaching",
        "Lesson Plan 3 (Probability & Ethics — 90 min): Zero Events Are Not Zero Risk (Poisson Rule of 3)",
        [
            "<b>Target Audience:</b> Year 2/3 Probability & Statistics or Medical Radiation Protection.",
            "<b>0–20 min (Provocation):</b> Show `P11` on `06 · Spatial Results` (`0 events`). Ask: 'If 60,000 simulated neutrons yield 0 hits outside the ORCI door, can we sign a legal TAEC certificate declaring dose = 0?'",
            "<b>20–50 min (Probability Proof):</b> Derive P(k=0 | lambda) = e^-lambda = 0.05 => lambda = -ln(0.05) = 2.996 ~ 3 (Rule of 3). Contrast frequentist 95% upper confidence bounds with naive zero reporting.",
            "<b>50–75 min (Policy Simulation):</b> Open `07 · Dosimetry & Assessment -> Door Shielding Trade-Off`. Toggle `15% -> 25% -> 50%` 15 MV share and `1x -> 3x IMRT` to watch P10 cross TAEC's 1 mSv/yr public and 20 mSv/yr staff limits, while inspecting P11's real capture-gamma dose (5,313 gammas/cm2/Gy).",
            "<b>75–90 min (Discussion):</b> Discuss scientific honesty, model assumptions vs. physical hospital measurements, and an educator's duty to communicate uncertainty transparently.",
        ],
    )

    # =========================================================================
    # CHAPTER 15
    # =========================================================================
    add_chapter(
        story, 15,
        "Comprehensive Oral Defense (Viva) Bank & Worked Problem Set",
        [
            "Answer the 25 most challenging technical, mathematical, physical, regulatory, and software-engineering questions examiners ask during a university thesis defense.",
            "Solve 15 graded quantitative mathematics and physics problems derived directly from ORCI Geant4 data with full step-by-step worked solutions.",
        ],
    )

    add_h2(story, "15.1", "25 High-Distinction Viva Voce Questions & Model Answers")
    viva_qa = [
        ("Q1: Why didn't you just measure neutron dose physically inside ORCI?", "ORCI is a high-volume clinical referral hospital treating ~75 patients/day; shutting down clinical bunkers for extended 3D spatial mapping is impractical, internal human organ dosimetry is physically impossible in vivo, and specialized Bonner-sphere spectrometers are scarce. Monte Carlo establishes a rigorous baseline that directs future targeted TAEC/ORCI measurements to the most critical points (P08, P10, P11)."),
        ("Q2: Why are photoneutrons absent at 6 MV?", "The lowest stable (gamma,n) thresholds in our LINAC head are 6.19 MeV (W-183) and 6.74 MeV (Pb-207), with W-184 at 7.41 MeV. Our 6 MV beam (6.2 MeV electrons) has virtually zero photon fluence above threshold; our 6 MV Geant4 control confirms 0 births across 50,000 primary electrons with 200x biasing."),
        ("Q3: What is Q_n and how did you normalize it per photon Gy?", "Q_n is the total number of photoneutrons escaping the LINAC head per Gy of therapeutic X-ray dose at isocentre (100 cm SAD, d_max in water). In Stage A, Geant4 scores both total weighted escaping neutrons W_leak and isocentre photon absorbed dose D_gamma,iso [Gy/e-]; Q_n = W_leak / (N_e * D_gamma,iso) = 2.76e+11 n/Gy at 15 MV."),
        ("Q4: Why does your 0x0 cm2 closed-jaw case normalize by reference 10x10 cm2 Gy?", "When tungsten jaws are completely closed, primary photon dose at isocentre is zero, so dividing by local dose would diverge to infinity. Following NCRP-151 IMRT convention, closed-jaw leakage is normalized per 100 Monitor Units (1 reference 10x10 cm2 Gy = 1.437e-15 Gy/e-), yielding Q_n = 2.84e+11 n/Gy."),
        ("Q5: Why does shrinking the field from 20x20 to 5x5 cm2 INCREASE neutron yield per Gy by +54%?", "Two reinforcing effects: narrower tungsten jaws intercept more intense central-axis bremsstrahlung photons (raising jaw birth share from 21.0% to 27.9%), and smaller fields have a lower clinical photon output factor at isocentre, requiring more electrons (more MU) per delivered tumour Gy."),
        ("Q6: Does GB01 200x cross-section biasing distort the physics?", "No! GB01 is an exact weight-preserving variance-reduction technique. Every time a biased reaction is forced, Geant4 multiplies the particle's statistical weight by the exact likelihood ratio so expected physical means remain mathematically unbiased; we also track Kish ESS (168.6 at 15 MV) and propagate Stage A source 1-sigma (+/-7.7%) into every Stage B result."),
        ("Q7: Why did you use Two-Stage coupling instead of one giant simulation?", "Tracking electromagnetic electron/photon showers across a 13.5 m concrete bunker wastes >99.9% of CPU time on photons that never make neutrons. Saving the weighted head-leakage phase space lets us run 12 independent Stage B bunker scenarios (4 gantries, 4 field sizes, 3 concrete H%, 2 phantom modes) >1,000x faster."),
        ("Q8: Why must G4GammaGeneralProcess be disabled in PhysicsList.cc?", "In Geant4 11.x, G4GammaGeneralProcess wraps photonuclear reactions inside an opaque wrapper so GB01 biasing operators cannot attach to photonNuclear. Disabling it exposes photonNuclear cleanly."),
        ("Q9: Why do you separate Transport History from Energy Group orthogonally?", "Because a room-scattered neutron can still be fast (>0.1 MeV after one grazing bounce) or epithermal or thermal! Mixing 'Scattered' and 'Thermal' in one chart double-counts particles and exceeds 100%. Scoring History (Uncol + R-Scat = 100%) and Energy (Th + Epi + Fast = 100%) orthogonally eliminates this error."),
        ("Q10: Why is S(alpha, beta) thermal scattering essential below 4 eV?", "Below 4 eV, neutron de Broglie wavelengths match molecular bond lengths in hydrated cement paste and polyethylene. Free-gas hydrogen ignores chemical binding and molecular vibrations, distorting thermal albedo and maze transmission. We explicitly assign TS_H_of_Water to concrete/tissue and TS_H_of_Polyethylene to BPE."),
        ("Q11: Why did concrete drying (1.0% -> 0.5 wt% H) increase maze door dose by +11.8%?", "Hydrogen (A=1) has xi = 1.0 (18 collisions to thermalize vs. 251 for silicon). Cutting concrete hydrogen in half reduces elastic moderation in the vault/maze walls, dropping P08 thermal fraction from 59% to 49% and letting harder, higher-h*(10) neutrons survive to P10."),
        ("Q12: Why does Gantry 270 deg give higher maze dose than Gantry 90 deg even though 90 deg aims the X-ray beam at the maze?", "By 3D rotation R_Y(theta), Gantry 90 deg places the head at x = +100 cm (far from the West maze, close to East Primary Wall P04), whereas Gantry 270 deg places the head at x = -100 cm (2.0 m closer to P08!). Because head leakage neutrons are nearly isotropic, inverse-square head proximity dominates over photon beam direction."),
        ("Q13: Why is ICRU Report 95 H* consistently lower than ICRP 74 H*(10) in the maze?", "ICRP 74 H*(10) overestimates human effective dose by ~30% to 50% for thermal and epithermal neutrons. Modern ICRU 95 (2020) H* aligns directly with ICRP 103 voxel-phantom effective dose, lowering h*(E) in the thermalized maze by ~25% to 35%."),
        ("Q14: Why did you calculate Capture-Gamma H*_gamma(10) separately?", "Even when the 6 cm BPE door blocks 100% of tracked thermal neutrons (0 hits at P11), neutron capture in concrete (2.223 MeV H(n,gamma)) and boron (0.478 MeV 10B(n,alpha-gamma)) emits secondary photons. Geant4 scores 5,313 gammas/cm2/Gy at P11, giving a real measurable capture-gamma dose of 2.92e-5 mSv/Gy (1.10 mSv/yr at 25% / 3x IMRT)."),
        ("Q15: Why can't you claim P11 has 'zero neutron dose' when 0 neutrons hit it?", "Zero hits in 60,000 histories only places a statistical confidence bound. By the Poisson Rule of 3 (e^-lambda = 0.05 => lambda = 2.996), P11 has a 95% upper confidence bound of < 1.66e-4 mSv/Gy. Claiming zero dose would violate statistical integrity."),
        ("Q16: How did you prove the 6 cm BPE + 3 cm Pb door is mandatory at ORCI?", "At 1,000 Gy/wk x 50 wks, 25% 15 MV share, and 3x IMRT, an unshielded door (P10 directly) delivers 34.73 mSv/yr (exceeding both TAEC's 1 mSv/yr public limit and 20 mSv/yr staff limit!). Adding 6 cm BPE + 3 cm Pb cuts total induced dose below < 7.33 mSv/yr (95% UB + 1.10 mSv/yr real capture-gamma)."),
        ("Q17: Why did you separate Bunker H*(10) from Patient Organ D_T?", "H*(10) [mSv/Gy] is a room-monitoring operational proxy defined in an ICRU 30 cm tissue sphere. Inside a real radiotherapy patient, we directly score physical energy deposition per organ mass D_T [mGy/Gy] in 10 ICRP 110 tissue volumes, then multiply by spectrum-folded ICRP 103 w_R to obtain Organ Equivalent Dose H_T [mSv/Gy]."),
        ("Q18: How did you obtain w_R = 16.83 for patient organ equivalent dose?", "Instead of guessing a constant, backend/server.py folds exact ICRP 103 Eq. (4.3) continuous w_R(E_n) over Geant4's real 60-bin patient-plane spectrum (P02+P03), weighting each energy bin by absorbed-dose contribution h*(10,E)/w_R(E). This yields w_R = 16.83 (fluence-weighted 13.05) and 16.0 mSv / 70 Gy 3D-CRT (48.1 mSv 3x IMRT), matching AAPM TG-158."),
        ("Q19: Why is your Stage B uncertainty computed per-history instead of per-step?", "A single thermal neutron bouncing repeatedly inside a scoring sphere creates correlated steps. Grouping step tallies by primary event ID before accumulating sum(x) and sum(x^2) guarantees independent samples and mathematically honest 1-sigma error bars."),
        ("Q20: Why didn't all 11 positions meet the <=10% combined uncertainty target?", "Because combined 1-sigma = sqrt(sigma_A^2 + sigma_B^2), and our 15 MV Stage A phase space alone has a +/-7.7% source uncertainty floor (ESS = 168.6). Overcoming that floor requires larger Stage A electron statistics (>500,000 e-) plus variance reduction (weight windows / splitting) down the L-maze."),
        ("Q21: Why is agreement with NCRP-151 NOT experimental validation?", "NCRP-151 Eq. 2.16, Wu-McGinley Eq. 2.17, and Kersey Eq. 2.18 are empirical analytical models, not physical measurements inside ORCI. Comparing Geant4 against NCRP-151 provides computational verification; experimental validation requires physical rem-counter / Bonner-sphere / TLD-600 measurements at ORCI."),
        ("Q22: What are the biggest geometric simplifications in your current model?", "Four honest limitations: (1) vault/maze dimensions are NCRP-151 baseline assumptions pending official ORCI/TAEC blueprints; (2) Stage A omits the 120-leaf tungsten MLC; (3) the door omits a 1 to 2 cm bottom air-gap neutron streaming path; and (4) exterior control-console/waiting-room points behind primary/secondary walls remain for Phase II."),
        ("Q23: Why does the 3D viewer default to Volumetric Fog instead of straight lines?", "Individual straight-line tracks hide collective diffusion, wall albedo, and corner wrapping. Volumetric 3D Fog uses our real 48x32x14 Geant4 voxel grid with 98.5th-percentile log scaling and 6-neighbor diffusion smoothing so users see the authentic cloud, while still offering one-click switching to Straight Lines (Mode 08) and 6 other modes."),
        ("Q24: How does the web application ensure data reproducibility?", "Every scenario stores an immutable JSON metadata manifest (*_room_meta.json) recording Geant4 version, physics list, nuclear data versions, Stage A source stats, gantry angle, concrete H%, history count, and UTC timestamp, all downloadable directly from Section 11."),
        ("Q25: How can this web laboratory be hosted online for ORCI and supervisors?", "Split deployment: host the React + Three.js frontend free on Vercel (instant global CDN) and containerize the Python FastAPI + Linux-compiled Geant4 C++ backend on Hugging Face Spaces Docker (free 16 GB RAM, 2 vCPU) or Railway/VPS, auto-deploying on every git push."),
    ]
    for q, a in viva_qa:
        add_box(story, "viva", q, [f"<b>Model Answer:</b> {a}"])

    add_h2(story, "15.2", "15 Graded Mathematics & Physics Problems With Worked Solutions")
    problems = [
        ("Problem 1 (Mass Defect & Threshold):", "Given M(Pb-208) = 207.976652 u, M(Pb-207) = 206.975897 u, and m_n = 1.008665 u, compute the (gamma,n) threshold energy E_th in MeV.", "Delta m = 207.976652 - 206.975897 - 1.008665 = -0.007910 u. E_th = 0.007910 x 931.494 = <b>7.368 MeV</b> (matching Table 2.1)."),
        ("Problem 2 (Bremsstrahlung Ratio):", "Using Eq. 2.1, estimate the radiative-to-collisional stopping power ratio for 15.2 MeV electrons in Tungsten (Z=74) vs. Copper (Z=29).", "In W: (15.2 x 74)/800 = <b>1.41</b> (radiative dominates). In Cu: (15.2 x 29)/800 = <b>0.55</b> (collisional heating dominates, explaining why Cu is used as the heat-sink backing)."),
        ("Problem 3 (Elastic Kinematics):", "Compute alpha and maximum fractional energy loss (1 - alpha) for Silicon-28 (A = 28) in concrete.", "alpha = (27/29)^2 = <b>0.8668</b>; maximum energy loss = 1 - 0.8668 = <b>13.32%</b> per head-on collision."),
        ("Problem 4 (Lethargy Collisions):", "Using xi(O-16) = 0.1199, compute the average number of elastic collisions required in pure Oxygen to slow a 2.0 MeV neutron down to 0.0253 eV.", "N = ln(2.0e6 / 0.0253) / 0.1199 = ln(7.905e7) / 0.1199 = 18.186 / 0.1199 = <b>152 collisions</b> (compare ~18 in H)."),
        ("Problem 5 (Inverse-Transform Sampling):", "A neutron enters concrete with Sigma_t = 0.22 cm^-1 and Geant4 draws xi = 0.6321. Compute its sampled free-path length s.", "s = -(1 / 0.22) * ln(1 - 0.6321) = -4.545 * (-1.000) = <b>4.55 cm</b> (equal to 1 mean free path 1/Sigma_t!)."),
        ("Problem 6 (Track-Length Fluence):", "Inside P02 (R = 12 cm), 100 neutrons each with weight w = 1.0 travel an average chord length of 16 cm. Compute track-length fluence Phi.", "V = (4/3)*pi*(12)^3 = 7,238.2 cm3. Phi = (100 * 1.0 * 16) / 7,238.2 = <b>0.221 n/cm2</b>."),
        ("Problem 7 (Kish Effective Sample Size):", "Four phase-space neutrons carry weights [1, 1, 1, 7]. Compute their sum, Kish ESS, and relative source uncertainty.", "Sum w = 10, Sum w^2 = 1 + 1 + 1 + 49 = 52. ESS = 10^2 / 52 = <b>1.92</b> (one heavy outlier ruins ESS!). Rel. unc = sqrt(52)/10 = <b>72.1%</b>."),
        ("Problem 8 (Quadrature Uncertainty):", "Stage A has sigma_A = 7.7% and Stage B has sigma_B = 9.0%. Compute combined 1-sigma and the absolute lower bound as N_StageB -> infinity.", "sigma_comb = sqrt(7.7^2 + 9.0^2) = sqrt(59.29 + 81.0) = <b>11.84%</b>. As N_StageB -> infinity, sigma_comb -> <b>7.7%</b> (cannot beat Stage A floor!)."),
        ("Problem 9 (Poisson Rule of 3):", "Derive the 99% one-sided Poisson upper bound (instead of 95%) for 0 observed events.", "Set P(0 | lambda) = e^-lambda = 0.01 => lambda_99 = -ln(0.01) = <b>4.605</b> ('Rule of 4.6')."),
        ("Problem 10 (3D Gantry Rotation):", "Apply R_Y(270 deg) to a phase-space neutron at r = (5, 10, 95) cm.", "cos(270)=0, sin(270)=-1: x' = 5(0)+95(-1) = <b>-95 cm</b>, y' = <b>10 cm</b>, z' = -5(-1)+95(0) = <b>+5 cm</b>."),
        ("Problem 11 (Maze TVD):", "If H*(10) drops from 4.03e-2 mSv/Gy at P08 to 7.81e-4 mSv/Gy at P10 over d_2 = 6.35 m, verify the effective TVD.", "Ratio R = 4.03e-2 / 7.81e-4 = 51.60. TVD = 6.35 / log10(51.60) = 6.35 / 1.7126 = <b>3.71 m</b>."),
        ("Problem 12 (Capture-Gamma Dose):", "At P11, Geant4 scores Phi_gamma = 5,313 photons/cm2/Gy. Using h*_gamma = 5.50 pSv*cm2, compute H*_gamma(10) in mSv/Gy.", "H*_gamma = 5,313 x 5.50 x 10^-9 = <b>2.922 x 10^-5 mSv/Gy</b>."),
        ("Problem 13 (TAEC Annual Workload):", "For P10 total induced dose 9.26e-4 mSv/Gy, W = 1,000 Gy/wk, 50 wks, 25% 15 MV, T = 1.0, and 3x IMRT, verify annual dose.", "Annual factor = 50 x 1.0 x 1000 x 0.25 x 3 = 37,500 Gy/yr. H_ann = 9.26e-4 x 37,500 = <b>34.73 mSv/yr</b> (exceeds 20 mSv/yr TAEC staff limit!)."),
        ("Problem 14 (ICRP 103 w_R Evaluation):", "Evaluate ICRP 103 Eq. (4.3) w_R(E_n) at E_n = 0.50 MeV and E_n = 1.00 MeV.", "At 0.50 MeV (<1): 2.5 + 18.2*exp(-(-0.693)^2/6) = 2.5 + 18.2*(0.923) = <b>19.30</b>. At 1.00 MeV (>=1): 5.0 + 17.0*exp(-(ln 2)^2/6) = 5.0 + 17.0*(0.923) = <b>20.69</b>."),
        ("Problem 15 (70 Gy Patient Lung Dose):", "Given D_lung = 2.46e-2 mGy/Gy and spectrum-folded w_R = 16.83, compute Lung H_T for a 70 Gy 5x VMAT course.", "H_lung = 2.46e-2 x 16.83 x 70 x 5 = <b>144.9 mSv</b>."),
    ]
    for title, stmt, sol in problems:
        add_box(story, "example", title, [f"<b>Question:</b> {stmt}", f"<b>Worked Solution:</b> {sol}"])

    # =========================================================================
    # CHAPTER 16
    # =========================================================================
    add_chapter(
        story, 16,
        "Reproducibility, Local Execution, Cloud Hosting & Future Phase II Roadmap",
        [
            "Launch the complete ORCI Neutron Dosimetry Web Laboratory locally in either All-in-One Production mode (localhost:8000) or Vite Developer mode (localhost:5173).",
            "Explain the split cloud deployment architecture combining Vercel (React/Three.js frontend) with Hugging Face Spaces Docker (16 GB RAM FastAPI + Linux Geant4 backend).",
            "Articulate an honest, actionable Phase II research roadmap to transition this baseline study into full experimental validation at ORCI Dar es Salaam.",
        ],
    )

    add_h2(story, "16.1", "Reproducible Local Execution (Two Launch Modes)")
    add_p(
        story,
        "The entire project is version-controlled on GitHub at <b>https://github.com/dahdio/ORCI-Neutron-Dosimetry</b> "
        "(branch `main`). Anyone cloning the repository can launch the interactive laboratory locally in two modes:"
    )
    add_code_block(
        story,
        "Option A: All-in-One Production Mode (Recommended — Single Port http://localhost:8000)",
        "cd ORCI-Neutron-Dosimetry\n"
        "powershell -ExecutionPolicy Bypass -File .\\scripts\\run_webapp.ps1\n"
        "# Open browser to: http://localhost:8000",
    )
    add_code_block(
        story,
        "Option B: Developer Hot-Reload Mode (Backend :8000 + Vite Frontend :5173)",
        "# Terminal 1 (FastAPI Backend):\n"
        ".\\.venv\\Scripts\\python.exe -m uvicorn backend.server:app --host 127.0.0.1 --port 8000 --reload\n\n"
        "# Terminal 2 (React + Vite Hot-Reload Dev Server):\n"
        "cd frontend && npm run dev\n"
        "# Open browser to: http://localhost:5173",
    )

    add_h2(story, "16.2", "Automated Cloud Hosting Blueprint (Vercel + Hugging Face Docker Space)")
    add_p(
        story,
        "To make the entire laboratory accessible online 24/7 for supervisors, external examiners, and ORCI "
        "medical physicists without manual laptop hosting, the optimal zero-cost architecture splits the app "
        "cleanly across two cloud platforms synchronized to GitHub:"
    )
    add_bullets(story, [
        "<b>Frontend on Vercel (Free, Global CDN):</b> Import `dahdio/ORCI-Neutron-Dosimetry`, set Root Directory to `frontend`, and configure `VITE_API_URL=https://diodah-orci-neutron-dosimetry.hf.space`. Every `git push` automatically deploys the React + Three.js UI to a fast, clean HTTPS URL.",
        "<b>Backend + Linux Geant4 Engine on Hugging Face Spaces (Docker SDK, Public, Free 16 GB RAM / 2 vCPU):</b> Crucially, the Space must use the <b>Docker SDK</b> (not Static) and <b>Public</b> visibility so browsers on Vercel can call `/api/*` without authentication blocks. Because Geant4's `G4NDL4.7.1` cross-section tables consume ~1.2 to 1.8 GB RAM, HF Spaces' 16 GB RAM prevents Out-Of-Memory crashes that kill 512 MB free tiers. A lightweight GitHub Action syncs code pushes straight to the Space, enabling live online Geant4 execution via Page 03.",
    ])

    add_h2(story, "16.3", "Honest Limitations & Phase II Research Roadmap for ORCI")
    add_table(
        story,
        ["Priority", "Current Limitation", "Phase II Upgrade Path"],
        [
            ["1. Architectural Blueprints", "Vault (7.0x6.2x3.0 m), maze, and door thicknesses follow NCRP-151 baselines pending official ORCI/TAEC drawings.", "Obtain official ORCI architectural plans & local concrete aggregate elemental assay from TAEC/ORCI engineering."],
            ["2. Physical Validation", "Experimentally validated milestone is honestly 'Pending'; verified against NCRP-151 analytical formulas only.", "Conduct an ORCI/TAEC survey using BF3/He-3 rem counters (P08–P11), Bonner spheres, and paired TLD-600/700 inside the vault; import directly into Section 09."],
            ["3. Door Gap & 120-Leaf MLC", "Stage A omits the Millennium 120-leaf tungsten MLC; Stage B omits a 1–2 cm door-bottom air streaming gap and HVAC ducts.", "Add closed/IMRT MLC bank in DetectorConstruction.cc, add door-bottom gap & exterior console/waiting-room spheres behind primary/secondary walls."],
            ["4. Deep-Maze Variance Reduction", "15 MV Stage A has +/-7.7% source floor (ESS=168.6), and P11 outside the shielded door has 0 scored neutrons (95% UB only).", "Boost Stage A to 500k–1M electrons (lowering source 1s <3%) and add Geant4 weight-window / geometry splitting along the maze and BPE+Pb door."],
        ],
        [3.2, 6.4, 7.2],
        caption="Table 16.1: Transparent Limitations and Phase II Experimental & Computational Roadmap",
    )
