"""
Part VI Technical Compendium & Archival Appendices of the ORCI Teaching Monograph:
  Chapter 17: Extended University-Level Mathematical Proofs & Formal Derivations (8 Complete Proofs)
  Chapter 18: Annotated Line-by-Line Source Code Teaching Walkthrough (C++, Python FastAPI & GLSL)
  Chapter 19: Complete 12-Scenario Spatial Dosimetry Data Atlas (Full Printed Geant4 Lab Record)
  Chapter 20: Complete 60-Bin Lethargy Spectrum & ICRP 74 / ICRU 95 Conversion Reference Tables
  Appendices A, B, C & D: 18-Dataset Registry, Macro Reference, Bibliography & 75-Term Glossary
"""
from __future__ import annotations
import csv
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from backend.server import ICRP74_E, ICRP74_H, ICRU95_E, ICRU95_H, icrp103_neutron_wR
from pdf_style import (
    add_box, add_bullets, add_chapter, add_code_block,
    add_h2, add_h3, add_p, add_part_divider, add_table,
)


def build_part5_compendium(story: list, data: dict):
    sa = data["stageA"]
    sb = data["stageB"]

    add_part_divider(
        story,
        "PART VI",
        "Technical Compendium: Formal Mathematical Proofs, Annotated Source Code & Complete Geant4 Data Atlas",
        (
            "This concluding reference part turns the monograph into a permanent university textbook and "
            "offline laboratory archive. It provides complete formal proofs of eight foundational theorems, "
            "line-by-line annotated walkthroughs of the actual C++, Python, and GLSL code powering ORCI, "
            "the full P01 to P11 quantitative tables for all 12 Stage B Geant4 simulations, the 60-bin "
            "lethargy spectrum and ICRP/ICRU tables, and a 75-term scientific glossary."
        ),
        [
            "Chapter 17: Extended University-Level Mathematical Proofs & Formal Derivations",
            "Chapter 18: Annotated Line-by-Line Source Code Teaching Walkthrough (C++, Python & GLSL)",
            "Chapter 19: Complete 12-Scenario Spatial Dosimetry Data Atlas (P01 to P11 Lab Record)",
            "Chapter 20: 60-Bin Lethargy Neutron Spectrum & ICRP 74 / ICRU 95 Reference Tables",
            "Chapter 21: Web Engineering Lab Manual, Cloud Deployment & Two-Student Defense Script",
            "Chapter 22 (Appendices A to D): Dataset Registry, Macros, Bibliography & 89-Term Glossary",
        ],
    )

    # =========================================================================
    # CHAPTER 17: EXTENDED MATHEMATICAL PROOFS
    # =========================================================================
    add_chapter(
        story, 17,
        "Extended University-Level Mathematical Proofs & Formal Derivations",
        [
            "Prove Cauchy's Mean Chord Length Theorem (l_bar = 4V/S = 4R/3) for spherical scoring detectors using integral geometry.",
            "Prove the lethargy Jacobian identity E dPhi/dE = -dPhi/du and show why equal visual area under a lethargy curve equals exact neutron fluence.",
            "Prove orthogonality (R_Y^T R_Y = I, det R_Y = +1) of the 3D IEC gantry rotation matrix and unbiasedness of GB01 importance sampling.",
            "Derive Kish's Effective Sample Size (ESS), quadrature uncertainty propagation via Taylor series, exponential memorylessness, and log-log power-law exactness.",
        ],
    )

    proofs = [
        (
            "17.1", "Proof 1: Cauchy's Mean Chord Length Theorem for Spherical Scoring Volumes",
            "In Chapter 4 (Example 4.1), we used l_bar = (4/3)R = 33.33 cm for the R = 25 cm spherical scoring volume at P11 to compute the 95% Poisson upper confidence bound. Here we prove this remarkable geometric identity from first principles using multivariable calculus.",
            [
                "<b>Theorem:</b> For any convex 3D body of volume V and surface area S exposed to an isotropic uniform neutron field, the average straight chord length traversed across the body is l_bar = 4V / S. For a sphere of radius R, V = (4/3)pi R^3 and S = 4 pi R^2, yielding l_bar = (4/3)R.",
                "<b>Step 1 (Cosine-Weighted Entry Current):</b> Consider a sphere of radius R bathed in a uniform isotropic neutron flux Phi. Fix the entry point on the surface at the north pole (0, 0, R) and let theta in [0, pi/2] be the angle between the inward surface normal (-z) and the neutron's direction of travel.",
                "<b>Step 2 (Chord Length as a Function of Angle theta):</b> By elementary right-triangle geometry inside a circle of diameter 2R, any chord entering at angle theta to the diameter has exact length l(theta) = 2R cos(theta).",
                "<b>Step 3 (Probability Density of Entry Angle):</b> The solid angle annulus at polar angle theta is dOmega = 2 pi sin(theta) dtheta. Because an oblique beam strikes a flat surface patch dA with projected area dA cos(theta), the isotropic entering current is proportional to cos(theta) sin(theta) dtheta. Normalizing over [0, pi/2]: Integral_0^{pi/2} cos(theta) sin(theta) dtheta = [sin^2(theta)/2]_0^{pi/2} = 1/2. Thus the exact entry PDF is p(theta) = 2 sin(theta) cos(theta).",
                "<b>Step 4 (Evaluate Expected Chord Length):</b> E[l] = Integral_0^{pi/2} l(theta) p(theta) dtheta = Integral_0^{pi/2} (2R cos(theta)) * (2 sin(theta) cos(theta)) dtheta = 4R * Integral_0^{pi/2} cos^2(theta) sin(theta) dtheta.",
                "<b>Step 5 (Substitution u = cos(theta), du = -sin(theta) dtheta):</b> E[l] = 4R * Integral_0^1 u^2 du = 4R * [u^3 / 3]_0^1 = <b>(4/3) R</b>! Q.E.D.",
            ],
        ),
        (
            "17.2", "Proof 2: Lethargy Jacobian Transformation & Equal-Area Spectral Conservation",
            "Every energy spectrum chart in our web application (Sections 04, 06, and Figure 9.3) plots lethargy fluence E dPhi/dE on a logarithmic energy axis rather than raw differential fluence dPhi/dE. Why does this preserve exact visual area?",
            [
                "<b>Definition:</b> Let reference energy E_0 = 20 MeV and define lethargy u(E) = ln(E_0 / E) = ln(E_0) - ln(E). Differentiating gives du/dE = -1/E, hence |dE| = E |du|.",
                "<b>Step 1 (Fluence Conservation Across Change of Variables):</b> Total neutron fluence in an infinitesimal interval [E, E + dE] must equal the fluence in the corresponding lethargy interval [u - du, u]: Phi_E(E) dE = Phi_u(u) (-du).",
                "<b>Step 2 (Jacobian Substitution):</b> Since dE / (-du) = E, we immediately obtain Phi_u(u) = E * Phi_E(E) = E * (dPhi / dE) = dPhi / d(ln E).",
                "<b>Step 3 (Discrete 60-Bin Approximation in parse_spectra):</b> Across logarithmic bin i with boundaries [E_lo, E_hi], the logarithmic width is Delta(ln E)_i = ln(E_hi / E_lo) = Delta u_i. Therefore the average lethargy fluence in bin i is Phi_u,i = Delta Phi_i / ln(E_hi / E_lo), which is the exact formula implemented in backend/server.py line 558!",
                "<b>Step 4 (Equal-Area Visual Proof):</b> When plotting Phi_u(E) against horizontal coordinate x = ln(E), the visual area under the curve between E_1 and E_2 is Integral Phi_u(E) dx = Integral [E Phi_E(E)] (dE / E) = Integral Phi_E(E) dE = Exact Total Fluence! Thus a thermal peak at 0.025 eV and a fast peak at 1 MeV of equal visual area on Figure 9.3 represent identically equal numbers of neutrons! Q.E.D.",
            ],
        ),
        (
            "17.3", "Proof 3: Orthogonality & Isometry of the 3D IEC Gantry Rotation Matrix R_Y(theta)",
            "When PhaseSpaceSource.cc rotates Stage A leakage neutrons to Gantry 90, 180, or 270 deg, we must guarantee that lengths, angles, unit momentum norms, and phase-space volume elements remain strictly invariant.",
            [
                "<b>Step 1 (Transpose Product R_Y^T R_Y):</b> Let c = cos(theta) and s = sin(theta). The rows of R_Y(theta) are [c, 0, s], [0, 1, 0], and [-s, 0, c]. Multiplying R_Y^T * R_Y yields:",
                "  - Entry (1,1): c^2 + 0 + (-s)^2 = c^2 + s^2 = 1.   Entry (1,3): c*s + 0 + (-s)*c = 0.",
                "  - Entry (2,2): 0 + 1^2 + 0 = 1.                     Entry (3,1): s*c + 0 + c*(-s) = 0.",
                "  - Entry (3,3): s^2 + 0 + c^2 = 1.                   All remaining off-diagonals = 0.",
                "  Hence R_Y^T R_Y = I_3 (the 3x3 identity matrix), proving R_Y is strictly orthogonal (R_Y^-1 = R_Y^T).",
                "<b>Step 2 (Determinant & Orientation Preservation):</b> Expanding along row 2 gives det(R_Y) = 1 * (c*c - s*(-s)) = c^2 + s^2 = +1 (proper rotation in SO(3), no mirror reflection!).",
                "<b>Step 3 (Norm & Angle Preservation):</b> For any vector v, ||R_Y v||^2 = (R_Y v)^T (R_Y v) = v^T (R_Y^T R_Y) v = v^T v = ||v||^2. Thus unit direction vectors u remain unit vectors (||u'|| = 1), solid angle dOmega' = |det R_Y| dOmega = dOmega, and all 4 gantry runs share identical phase-space normalization! Q.E.D.",
            ],
        ),
        (
            "17.4", "Proof 4: Unbiasedness of GB01 Importance Sampling & Derivation of Kish's ESS",
            "Why does forcing photonuclear reactions 200 times more frequently in tungsten NOT inflate our neutron yield Q_n by 200x, and where does Kish's Effective Sample Size formula ESS = (Sum w_i)^2 / Sum(w_i^2) come from?",
            [
                "<b>Part A (Unbiasedness of Importance Sampling):</b> Suppose we wish to estimate I = E_p[f(X)] = Integral f(x) p(x) dx under the true analog probability density p(x), where rare events have tiny p(x). Introduce a biased sampling density g(x) > 0 wherever f(x)p(x) != 0, and define the importance weight w(x) = p(x) / g(x).",
                "Then under biased sampling X ~ g(x), the expected value of the weighted score is: E_g[w(X) f(X)] = Integral [p(x)/g(x)] f(x) g(x) dx = Integral f(x) p(x) dx = E_p[f(X)] = I identically!",
                "<b>Part B (Derivation of Kish ESS):</b> Let X_1, ..., X_n be i.i.d. random variables with variance sigma^2, combined with fixed positive weights w_i into the weighted mean mu_hat = (Sum w_i X_i) / (Sum w_i).",
                "Compute its variance using independence: Var(mu_hat) = [1 / (Sum w_i)^2] * Sum(w_i^2 * Var(X_i)) = sigma^2 * [Sum(w_i^2) / (Sum w_i)^2].",
                "Compare this to the variance of an equally weighted sample of size N_eff: Var_equal = sigma^2 / N_eff. Equating the two variances directly gives <b>N_eff = ESS = (Sum w_i)^2 / Sum(w_i^2)</b>!",
                "By the Cauchy-Schwarz inequality, (Sum w_i * 1)^2 <= (Sum w_i^2)(Sum 1^2) = n * Sum(w_i^2), proving <b>1 <= ESS <= n</b>, with equality ESS = n if and only if all particle weights are equal! Q.E.D.",
            ],
        ),
        (
            "17.5", "Proof 5: First-Order Quadrature Error Propagation (Stage A + Stage B)",
            "Every Stage B dose estimate D = A * B is the product of two statistically independent Monte Carlo estimators: Stage A source normalization A (with relative uncertainty sigma_A = delta A / A) and Stage B transport response per source neutron B (with relative uncertainty sigma_B = delta B / B).",
            [
                "<b>Step 1 (Linearized Taylor Expansion):</b> Perturb D(A, B) = A * B around its mean (A_0, B_0): delta D approx (dD/dA) delta A + (dD/dB) delta B = B_0 delta A + A_0 delta B.",
                "<b>Step 2 (Compute Variance):</b> Var(D) = E[(delta D)^2] = B_0^2 Var(A) + A_0^2 Var(B) + 2 A_0 B_0 Cov(A, B).",
                "<b>Step 3 (Invoke Independence):</b> Because Stage A (LINAC head RNG stream) and Stage B (bunker transport RNG stream) use completely independent Monte Carlo histories, Cov(A, B) = 0.",
                "<b>Step 4 (Divide by D_0^2 = A_0^2 B_0^2):</b> Var(D) / D_0^2 = Var(A)/A_0^2 + Var(B)/B_0^2  =>  <b>sigma_comb = sqrt(sigma_A^2 + sigma_B^2)</b>! Q.E.D.",
            ],
        ),
        (
            "17.6", "Proof 6: Memorylessness of Exponential Free Paths at Geometric Boundaries",
            "When a neutron travels 15 cm through air and hits the concrete wall boundary at x = +350 cm, Geant4 stops the step at the boundary and samples a brand-new free-path length inside concrete. Why is resetting the flight clock at material boundaries mathematically exact?",
            [
                "<b>Theorem (Memoryless Property):</b> For an exponential random variable S ~ Exp(Sigma_t) with survival function P(S > s) = exp(-Sigma_t s), the conditional probability of surviving an additional distance t given survival past distance s is:",
                "P(S > s + t | S > s) = P(S > s + t) / P(S > s) = exp(-Sigma_t(s + t)) / exp(-Sigma_t s) = exp(-Sigma_t t) = P(S > t)!",
                "<b>Physical Meaning:</b> A neutron has zero internal 'age' or memory of how far it already flew through air. Crossing into a concrete wall or borated-polyethylene door begins a brand-new Poisson process with the new material's macroscopic cross-section Sigma_t,new(E) with zero approximation error! Q.E.D.",
            ],
        ),
        (
            "17.7", "Proof 7: Why Log-Log Interpolation Is Exact for Power-Law Conversion Curves",
            "Both RoomScorer.cc (C++) and backend/server.py (Python) interpolate ICRP 74 and ICRU 95 fluence-to-dose curves in log10-log10 space rather than linear space.",
            [
                "Suppose locally between tabulated energies E_1 and E_2, the physical conversion curve follows a power law h*(E) = C * E^p (as holds closely for 1/v thermal absorption and fast recoil-proton kerma).",
                "Taking base-10 logarithms yields log10 h*(E) = log10(C) + p * log10(E), which is strictly LINEAR in x = log10(E) with slope p = [log10(h_2) - log10(h_1)] / [log10(E_2) - log10(E_1)]!",
                "Therefore linear interpolation in log-log space recovers C * E^p with <b>0.000% error</b> everywhere on [E_1, E_2], whereas standard linear interpolation over a decade (e.g. 0.01 to 0.1 MeV) can overestimate h* by >40%!",
            ],
        ),
        (
            "17.8", "Proof 8: Continuity & Dose-Weighted Folding of ICRP 103 Eq. (4.3)",
            "In backend/server.py, we fold the continuous ICRP Publication 103 Eq. (4.3) w_R(E_n) curve over Geant4's 60-bin patient-plane spectrum to obtain effective w_R = 16.83.",
            [
                "<b>Step 1 (Continuity Check at E_n = 1.0 MeV):</b> Left limit (E -> 1^-): 2.5 + 18.2 * exp(-(ln 1)^2 / 6) = 2.5 + 18.2 * 1 = <b>20.70</b>. Right limit (E -> 1^+): 5.0 + 17.0 * exp(-(ln 2)^2 / 6) = 5.0 + 17.0 * exp(-0.48045 / 6) = 5.0 + 17.0 * 0.9230 = <b>20.69</b> (continuous to within 0.05%!).",
                "<b>Step 2 (Dose-Weighted Spectral Mean):</b> For each energy bin i with fluence Phi_i, the equivalent-dose proxy is H_i = Phi_i * h*(10, E_i) and the absorbed-dose proxy is D_i = H_i / w_R(E_i). Summing across all 60 bins gives w_R,eff = (Sum H_i) / (Sum D_i). Notice the consistency check: if the beam were monoenergetic at E_0, Sum H_i = H_0 and Sum D_i = H_0 / w_R(E_0), so w_R,eff = w_R(E_0) identically!",
                "On our real Geant4 P02+P03 15 MV patient-plane spectrum, fast neutrons (0.1 to 2 MeV, where w_R ~ 15 to 20.7) dominate D_i, yielding w_R,eff = <b>16.83</b> (compared to fluence-weighted 13.05 which gives equal weight to low-kerma thermal neutrons).",
            ],
        ),
    ]

    for sec, title, intro, steps in proofs:
        add_h2(story, sec, title)
        add_p(story, intro)
        add_box(story, "derivation", title, steps)

    # =========================================================================
    # CHAPTER 18: ANNOTATED LINE-BY-LINE SOURCE CODE WALKTHROUGH
    # =========================================================================
    add_chapter(
        story, 18,
        "Annotated Line-by-Line Source Code Teaching Walkthrough (C++, Python & GLSL)",
        [
            "Read and explain the exact C++17 Geant4 code in PhysicsList.cc, PhotoNuclearBiasingOperator.cc, PhaseSpaceSource.cc, and RoomScorer.cc.",
            "Trace how backend/server.py transforms Geant4 CSV outputs into capture-gamma doses, ICRP 103 organ equivalent doses, and 95% Poisson upper bounds.",
            "Explain the custom GLSL vertex and fragment shader mathematics inside LinacBunker3D.jsx that renders the Volumetric 3D Neutron Fog.",
        ],
    )

    add_h2(story, "18.1", "Geant4 Physics List Configuration (src/physics/PhysicsList.cc)")
    add_p(
        story,
        "Below is the exact constructor from `src/physics/PhysicsList.cc` (lines 18–36). Study how four lines "
        "of C++ assemble the entire medical-physics nuclear transport stack:"
    )
    add_code_block(
        story,
        "src/physics/PhysicsList.cc (Lines 18-36)",
        "PhysicsList::PhysicsList(G4int verbose) : QGSP_BIC_HP(verbose) {\n"
        "    // 1. Medical-physics EM option4 (precision bremsstrahlung & multiple scattering)\n"
        "    ReplacePhysics(new G4EmStandardPhysics_option4(verbose));\n"
        "    // 2. High-Precision Thermal Neutron Scattering S(alpha, beta) below 4 eV\n"
        "    RegisterPhysics(new G4ThermalNeutrons(verbose));\n"
        "    // 3. Register Geant4 Generic Biasing wrapper for photonNuclear\n"
        "    auto* biasingPhysics = new G4GenericBiasingPhysics(\"ORCI_Biasing\");\n"
        "    biasingPhysics->PhysicsBias(\"gamma\", {\"photonNuclear\"});\n"
        "    RegisterPhysics(biasingPhysics);\n"
        "    // 4. Disable G4GammaGeneralProcess so photonNuclear is exposed explicitly\n"
        "    G4EmParameters::Instance()->SetGeneralProcessActive(false);\n"
        "    DefineCommands();\n"
        "}",
    )
    add_bullets(story, [
        "<b>Line 19 (`QGSP_BIC_HP`):</b> Inherits Geant4's High-Precision (`HP`) neutron transport physics using evaluated ENDF/B-VIII.0 cross-sections (`G4NDL4.7.1`) from 20 MeV all the way down to thermal energies.",
        "<b>Line 21 (`G4EmStandardPhysics_option4`):</b> Replaces standard high-energy physics EM with Option4, the gold standard in clinical radiotherapy for accurate low-energy bremsstrahlung angular distributions and multiple Coulomb scattering in thin tungsten targets.",
        "<b>Line 24 (`G4ThermalNeutrons`):</b> Activates bound-atom molecular thermal scattering kernels `TS_H_of_Water` and `TS_H_of_Polyethylene` below 4 eV.",
        "<b>Lines 27–33 (`G4GenericBiasingPhysics` + `SetGeneralProcessActive(false)`):</b> Wraps `photonNuclear` on `gamma` particles for exact weight-preserving GB01 biasing, and disables the opaque general-process wrapper so Geant4 attaches the biasing operator cleanly.",
    ])

    add_h2(story, "18.2", "Weight-Preserving Phase-Space Resampling (src/source/PhaseSpaceSource.cc)")
    add_p(
        story,
        "Lines 115–129 of `src/source/PhaseSpaceSource.cc` implement the exact mathematical conservation law "
        "linking Stage A (100,000 primary electrons) to Stage B (60,000 bunker neutron histories):"
    )
    add_code_block(
        story,
        "src/source/PhaseSpaceSource.cc (Lines 115-129)",
        "const PhaseSpaceParticle& PhaseSpaceSource::SampleParticle(\n"
        "        G4double& outScaledWeight, G4int nStageBEvents) const {\n"
        "    const std::size_t idx = static_cast<std::size_t>(G4UniformRand() * fParticles.size());\n"
        "    const auto& p = fParticles[idx < fParticles.size() ? idx : fParticles.size() - 1];\n"
        "    // Expected sum over N_stageB events = N_stageB * (1/N_phsp) * sum(w_i * scale)\n"
        "    // Setting scale = N_phsp / (N_stageB * N_stageA_e) normalizes per primary e-!\n"
        "    const G4double scale = static_cast<G4double>(fParticles.size())\n"
        "        / (static_cast<G4double>(nStageBEvents) * static_cast<G4double>(fStageAPrimaryElectrons));\n"
        "    outScaledWeight = p.weight * scale;\n"
        "    return p;\n"
        "}",
    )
    add_p(
        story,
        "<b>Mathematical Verification for Students:</b> Each Stage B event chooses one of the N_phsp = 1,803 "
        "phase-space records uniformly with probability 1 / N_phsp. Therefore the expected sum of `outScaledWeight` "
        "over all N_stageB = 60,000 histories is: N_stageB * (1 / N_phsp) * Sum(w_i) * [N_phsp / (N_stageB * "
        "N_stageA_e)] = Sum(w_i) / N_stageA_e! Both N_phsp and N_stageB cancel algebraically, proving that "
        "every Stage B tally automatically equals the exact physical quantity per Stage A primary electron "
        "regardless of whether you run 2,000 or 60,000 Stage B histories!"
    )

    add_h2(story, "18.3", "Inline Binary-Search Log-Log ICRP 74 & ICRU 95 Scoring (src/scoring/RoomScorer.cc)")
    add_code_block(
        story,
        "src/scoring/RoomScorer.cc (Lines 59-71: O(log N) Log-Log Interpolation)",
        "if (energyMeV <= kE[0]) return kH[0];\n"
        "if (energyMeV >= kE[kN - 1]) return kH[kN - 1];\n"
        "int lo = 0, hi = kN - 1;\n"
        "while (hi - lo > 1) {\n"
        "    int mid = (lo + hi) / 2;\n"
        "    if (kE[mid] <= energyMeV) lo = mid;\n"
        "    else hi = mid;\n"
        "}\n"
        "const double t = (std::log10(energyMeV) - std::log10(kE[lo]))\n"
        "               / (std::log10(kE[hi]) - std::log10(kE[lo]));\n"
        "return std::pow(10.0, std::log10(kH[lo]) + t * (std::log10(kH[hi]) - std::log10(kH[lo])));",
    )
    add_p(
        story,
        "Notice the computer-science elegance: because Geant4 evaluates `ICRP74_hStar10_pSvCm2` millions of times "
        "during a 60,000-history run, a classic O(log2 47) ~ 6-step binary search locates the bracketing energy "
        "interval `[kE[lo], kE[hi]]` in nanoseconds, then executes exact log-log power-law interpolation."
    )

    add_h2(story, "18.4", "Python FastAPI Capture-Gamma & ICRP 103 Spectrum Folding (backend/server.py)")
    add_code_block(
        story,
        "backend/server.py (Exact ICRP 103 Eq. 4.3 & Capture-Gamma Conversion)",
        "def icrp103_neutron_wR(e_mev: float) -> float:\n"
        "    e = max(1.0e-9, float(e_mev))\n"
        "    if e < 1.0:\n"
        "        return 2.5 + 18.2 * math.exp(-((math.log(e)) ** 2) / 6.0)\n"
        "    if e <= 50.0:\n"
        "        return 5.0 + 17.0 * math.exp(-((math.log(2.0 * e)) ** 2) / 6.0)\n"
        "    return 2.5 + 3.25 * math.exp(-((math.log(0.04 * e)) ** 2) / 6.0)\n\n"
        "# Inside parse_positions(): ICRP 74 Table A.21 capture-gamma dose [mSv/Gy]\n"
        "h_gamma_coeff = 5.50 if pid in ('P10', 'P11') else 8.30  # pSv * cm^2\n"
        "h_gamma_mSv = phi_gamma * h_gamma_coeff * 1e-9\n"
        "h_total_induced = h74 + h_gamma_mSv",
    )

    add_h2(story, "18.5", "GLSL Volumetric 3D Neutron Fog Shader Math (LinacBunker3D.jsx)")
    add_p(
        story,
        "Why does our Volumetric 3D Neutron Fog look like an authentic translucent gas cloud instead of blocky "
        "Lego cubes or blinding white over-exposed blobs? Inside `LinacBunker3D.jsx`, we first apply a "
        "<b>6-neighbor 3D discrete Laplacian diffusion kernel</b> over the `48 x 32 x 14` Geant4 voxel grid, "
        "normalize intensities logarithmically against the <b>98.5th percentile</b> (preventing one hot voxel "
        "above isocentre from drowning out the L-maze), and render soft billboarded sprites using "
        "`THREE.NormalBlending` with a radial Gaussian fragment shader:"
    )
    add_code_block(
        story,
        "GLSL Fragment Shader Concept (LinacBunker3D.jsx Volumetric Fog)",
        "// gl_PointCoord in [0,1]^2 -> centered radial distance r in [0, 1]\n"
        "vec2 uv = gl_PointCoord - vec2(0.5);\n"
        "float r2 = dot(uv, uv) * 4.0;          // r^2 = 0 at center, 1 at circle edge\n"
        "if (r2 > 1.0) discard;                 // circular sprite mask\n"
        "float falloff = exp(-2.6 * r2) * (1.0 - r2); // smooth radial Gaussian mist\n"
        "float alpha = clamp(vOpacity * falloff * uDensity, 0.0, 0.72);\n"
        "gl_FragColor = vec4(vColor, alpha);",
    )

    # =========================================================================
    # CHAPTER 19: COMPLETE 12-SCENARIO SPATIAL DOSIMETRY DATA ATLAS
    # =========================================================================
    add_chapter(
        story, 19,
        "Complete 12-Scenario Spatial Dosimetry Data Atlas (Archival Lab Notebook)",
        [
            "Access the verified P01 to P11 quantitative results for every single completed Geant4 11.5.0 MT Stage B simulation offline without needing a computer.",
            "Compare spatial gradients, spectral energy fractions, capture-gamma contributions, and statistical uncertainties across all 11 parametric & phantom variations.",
        ],
    )
    add_p(
        story,
        "Chapter 7 presented the flagship 15 MV baseline (`orci_room_15MV_g0`, N = 60,000). This archival "
        "atlas prints the verified `P01` to `P11` tables for all **11 remaining Stage B Geant4 runs** in our "
        "repository so both students and their supervisors possess a complete, self-contained laboratory record."
    )

    atlas_order = [
        ("orci_room_15MV_g90", "Scenario 2: 15 MV Gantry 90 deg (Beam Toward Maze, Head at +X = +100 cm, N=60,000)", "Placing the head at x = +100 cm moves the neutron source 2.0 m closer to East Primary Wall P04 while increasing distance to Inner Maze P08, lowering P08 relative to Gantry 270 deg."),
        ("orci_room_15MV_g180", "Scenario 3: 15 MV Gantry 180 deg (Beam Upward Toward Ceiling, Head at z = -100 cm, N=60,000)", "Rotating the head underneath the treatment couch elevates floor-plane scatter (P06) and directs leakage upward toward P07 and P08 while shielding P02 behind the couch."),
        ("orci_room_15MV_g270", "Scenario 4: 15 MV Gantry 270 deg (Beam Toward Primary Wall, Head at -X = -100 cm, N=60,000)", "Moving the head to x = -100 cm brings isotropic leakage 2.0 m closer to the L-maze throat (P08), doubling P08 dose relative to Gantry 90 deg and maximizing P10 door exposure (1.05e-3 mSv/Gy)."),
        ("orci_room_10MV_g0", "Scenario 5: 10 MV Intermediate Energy (Gantry 0 deg, 350k Stage A Source, N=30,000)", "Lowering beam energy from 15 MV to 10 MV drops Q_n by 21.9x and reduces bunker ambient dose by ~20x to 45x across P02, P08, and P10 while maintaining similar concrete thermalization."),
        ("orci_room_15MV_fs00", "Scenario 6: 15 MV Field Size 0x0 cm2 (Closed Jaws / IMRT Leakage Benchmark, N=30,000)", "With tungsten jaws fully closed (normalized per 100 MU / reference 10x10 Gy), lateral leakage through the closed jaw assembly shifts fast-neutron flux toward walls and inner maze P08."),
        ("orci_room_15MV_fs05", "Scenario 7: 15 MV Field Size 5x5 cm2 (Small Stereotactic / Boost Field, N=30,000)", "Narrowed tungsten jaws produce the highest per-Gy Q_n (3.32e+11 n/Gy) due to lower photon output factor and higher jaw interception, elevating maze door P10 to 2.39e-3 mSv/Gy."),
        ("orci_room_15MV_fs20", "Scenario 8: 15 MV Field Size 20x20 cm2 (Large Pelvic Clinical Field, N=30,000)", "Wide open jaws reduce tungsten interception (Q_n = 2.15e+11 n/Gy) while allowing direct fast neutrons straight down the open beam aperture onto P02 (61% uncollided, 67% fast)."),
        ("orci_room_15MV_H05pct", "Scenario 9: 15 MV Dry / Aged Tropical Concrete (0.50 wt% H, Dar es Salaam Aging, N=30,000)", "Halving concrete hydrogen from 1.0% to 0.5 wt% H lowers elastic moderation, reducing P08 thermal share from 59% to 49% and increasing P10 maze door dose by +11.8% to 8.73e-4 mSv/Gy."),
        ("orci_room_15MV_H2pct", "Scenario 10: 15 MV Elevated Hydrogen Concrete (2.00 wt% H, High Hydration, N=40,000)", "Doubling concrete hydrogen boosts thermalization sharply (P08 thermal rises to 78%; P10 to 98%) and cuts P10 maze door dose more than in half down to 3.61e-4 mSv/Gy."),
        ("orci_room_15MV_anthro", "Scenario 11: 15 MV Patient-Present Multi-Organ ICRP 110 Phantom (Gantry 0 deg, N=25,000)", "Replaces the small water slab with an 83.65 kg 10-volume human phantom, enabling simultaneous vault mapping and direct organ energy-deposition dosimetry (Lungs, Spine, Torso, Head, Pelvis)."),
        ("orci_room_15MV_room_only", "Scenario 12: 15 MV Room-Only Mode (No Patient Phantom on Couch, Gantry 0 deg, N=25,000)", "Matched 25,000-history control run without any phantom on the couch, isolating local hydrogen moderation and self-shielding caused by the patient's body in Experiment 8.7."),
    ]

    for idx, (sid, stitle, scomment) in enumerate(atlas_order, 1):
        d = sb[sid]
        add_h2(story, f"19.{idx}", stitle)
        add_p(story, f"<b>Physical Summary:</b> {scomment}")
        rows = []
        for p in d["positions"]:
            unres = p["stat_status"] == "unresolved"
            rows.append([
                p["pos_id"],
                p["label"][:22],
                f"<{p['upper_bound_95_phi_per_Gy']:.1e}" if unres else f"{p['phi_total_per_Gy']:.2e}",
                "N/A" if unres else f"{p['mean_energy_MeV']:.3f}",
                "N/A" if unres else f"{p['thermal_pct']:.0f}/{p['epithermal_pct']:.0f}/{p['fast_pct']:.0f}",
                f"<{p['upper_bound_95_Hstar10_mSv_per_Gy']:.1e}" if unres else f"{p['Hstar10_mSv_per_Gy']:.2e}",
                "Unres." if unres else f"{p['Hstar_ICRU95_mSv_per_Gy']:.2e}",
                f"{p['Hstar10_capture_gamma_mSv_per_Gy']:.1e}",
                "0 evts" if unres else f"+/-{100*p['rel_stat_unc_combined']:.1f}%",
            ])
        add_table(
            story,
            ["Pos", "Location", "Phi [n/cm2/Gy]", "E_bar [MeV]", "Th/Ep/Fa %", "H*(10)", "ICRU95 H*", "Cap-g H*", "Comb. 1s"],
            rows,
            [1.0, 3.0, 2.1, 1.5, 1.9, 1.9, 1.8, 1.8, 1.8],
            caption=f"Table 19.{idx}: Verified Geant4 Spatial Dosimetry for {sid} (N={d['meta']['n_stageB_histories']:,}, Gantry={d['meta']['gantry_angle_deg']:.0f} deg, H={100*d['meta']['concrete_hydrogen_mass_fraction']:.2f} wt%)",
            right_cols={2, 3, 4, 5, 6, 7, 8},
        )

    # =========================================================================
    # CHAPTER 20: 60-BIN LETHARGY SPECTRUM & ICRP 74 / ICRU 95 TABLES
    # =========================================================================
    add_chapter(
        story, 20,
        "60-Bin Lethargy Neutron Spectrum & ICRP 74 / ICRU 95 Conversion Tables",
        [
            "Read and integrate raw 60-bin Geant4 lethargy spectra directly across Thermal, Epithermal, and Fast regimes.",
            "Look up official ICRP Publication 74 Table A.42, ICRU Report 95 (2020), and ICRP Publication 103 Eq. (4.3) w_R values for classroom calculations.",
        ],
    )

    add_h2(story, "20.1", "Complete 60-Bin Geant4 Lethargy Neutron Spectrum (15 MV Baseline: P02, P08 & P10)")
    add_p(
        story,
        "Table 20.1 prints all 60 logarithmic energy bins from `output/dose_maps/orci_room_15MV_g0_spectra.csv` "
        "(spanning 10^-9 MeV = 1 meV up to 20 MeV), showing exact lethargy fluence E dPhi/dE [n/cm2/Gy] at "
        "P02 (above isocentre), P08 (inner maze throat), and P10 (inside maze door) alongside the exact ICRP 103 "
        "weighting factor w_R(E_mid)."
    )
    spec_path = ROOT / "output" / "dose_maps" / "orci_room_15MV_g0_spectra.csv"
    spec_rows = []
    with open(spec_path, "r", encoding="utf-8") as fh:
        for idx_b, r in enumerate(csv.DictReader(fh), 1):
            elo, ehi, emid = float(r["E_low_MeV"]), float(r["E_high_MeV"]), float(r["E_mid_MeV"])
            dlne = math.log(ehi / elo)
            reg = "Thermal" if emid < 5e-7 else ("Epithermal" if emid < 0.1 else "Fast")
            p02_v = float(r["P02_phi_per_Gy"]) / dlne
            p08_v = float(r["P08_phi_per_Gy"]) / dlne
            p10_v = float(r["P10_phi_per_Gy"]) / dlne
            wr = icrp103_neutron_wR(emid)
            spec_rows.append([
                f"{idx_b:02d}", f"{elo:.2e}", f"{ehi:.2e}", reg,
                f"{p02_v:.2e}" if p02_v > 0 else "0",
                f"{p08_v:.2e}" if p08_v > 0 else "0",
                f"{p10_v:.2e}" if p10_v > 0 else "0",
                f"{wr:.2f}",
            ])
    add_table(
        story,
        ["Bin", "E_low [MeV]", "E_high [MeV]", "Regime", "P02 E dPhi/dE", "P08 E dPhi/dE", "P10 E dPhi/dE", "ICRP 103 w_R"],
        spec_rows,
        [1.0, 2.2, 2.2, 2.2, 2.4, 2.4, 2.4, 2.0],
        caption="Table 20.1: Complete 60-Bin Geant4 Lethargy Neutron Spectra (orci_room_15MV_g0_spectra.csv) and ICRP 103 w_R(E_mid)",
        right_cols={1, 2, 4, 5, 6, 7},
    )

    add_h2(story, "20.2", "Official ICRP Publication 74 Table A.42 & ICRU Report 95 Conversion Reference")
    add_p(
        story,
        "Table 20.2 lists the exact fluence-to-dose conversion coefficients programmed in both `RoomScorer.cc` "
        "and `backend/server.py`, allowing students to perform log-log hand checks on any exam or viva problem."
    )
    conv_rows = []
    # Pair energies from ICRP 74 with interpolated ICRU 95 & ICRP 103 w_R
    import numpy as np
    for e, h74 in zip(ICRP74_E, ICRP74_H):
        h95 = float(10.0 ** np.interp(math.log10(e), np.log10(ICRU95_E), np.log10(ICRU95_H)))
        wr = icrp103_neutron_wR(float(e))
        conv_rows.append([f"{e:.2e}", f"{h74:.2f}", f"{h95:.2f}", f"{h95/h74:.2f}", f"{wr:.2f}"])
    add_table(
        story,
        ["Neutron Energy E [MeV]", "ICRP 74 h*(10) [pSv*cm2]", "ICRU 95 h* [pSv*cm2]", "Ratio H*/H*(10)", "ICRP 103 w_R(E)"],
        conv_rows,
        [3.4, 3.6, 3.6, 3.0, 3.2],
        caption="Table 20.2: Complete 47-Point ICRP 74, ICRU 95 (Log-Log Aligned), and ICRP 103 Neutron Conversion Reference",
        right_cols={0, 1, 2, 3, 4},
    )

    # =========================================================================
    # CHAPTER 21: WEB ENGINEERING LAB MANUAL & TWO-STUDENT DEFENSE CHOREOGRAPHY
    # =========================================================================
    add_chapter(
        story, 21,
        "Web Engineering Lab Manual, Cloud Deployment & Two-Student Defense Script",
        [
            "Trace the exact React state architecture, SVG coordinate projection math (DoseVsDistanceChart.jsx), and FastAPI thread-safe Geant4 execution loop.",
            "Execute a complete troubleshooting checklist for local Windows execution and cloud deployment on Vercel + Hugging Face Spaces (Docker, 16 GB RAM).",
            "Deliver a polished, synchronized 12-minute oral thesis defense as a two-student B.Ed. Mathematics and Physics team with live web-laboratory demonstrations.",
        ],
    )

    add_h2(story, "21.1", "Annotated React Frontend State & SVG Projection Math")
    add_p(
        story,
        "Understanding how the browser transforms raw Geant4 CSV numbers into crisp interactive visualizations "
        "is a valuable applied-mathematics lesson in coordinate geometry, logarithmic mapping, and asynchronous "
        "state management. Below are the three core frontend algorithms students should be able to explain:"
    )

    add_h3(story, "A. Eager Prefetching & Zero-Glitch React State Management (frontend/src/App.jsx)")
    add_code_block(
        story,
        "frontend/src/App.jsx (Eager Prefetch Pattern Eliminating Zero-History Display Glitches)",
        "// Prefetch all 4 gantry runs, 4 field-size runs, anthro organs & 0.5% dry concrete on mount:\n"
        "const fsStageBIds = ['orci_room_15MV_fs00', 'orci_room_15MV_fs05', 'orci_room_15MV_fs20'];\n"
        "fsStageBIds.forEach((id) => {\n"
        "  fetch(`${API}/api/stageB/${id}?lite=1`)\n"
        "    .then((r) => (r.ok ? r.json() : null))\n"
        "    .then((d) => { if (d) setFieldSizeData((prev) => ({\n"
        "      ...prev, stageB: { ...prev.stageB, [id]: d }\n"
        "    })); });\n"
        "});",
    )
    add_p(
        story,
        "<b>Software Engineering Lesson:</b> Before this upgrade, switching rapidly to Experiment 8.3 showed '0' "
        "histories for Gantry 90, 180, and 270 deg while data was still fetching. By combining backend `?lite=1` "
        "payload stripping (omitting multi-megabyte 3D voxel arrays for comparison tables) with eager mount-time "
        "prefetching and explicit `'Loading...'` placeholders (never `'0'`), every parametric comparison table "
        "renders instantaneously and truthfully."
    )

    add_h3(story, "B. Logarithmic SVG Coordinate Projection (frontend/src/components/DoseVsDistanceChart.jsx)")
    add_p(
        story,
        "How does `DoseVsDistanceChart.jsx` draw the exact logarithmic `Neutron Ambient Dose Equivalent versus "
        "Distance from Isocentre` graph without any bloated third-party charting library? Pure affine linear "
        "mapping in 2D pixel space:"
    )
    add_code_block(
        story,
        "DoseVsDistanceChart.jsx (Exact Distance & Log-Scale SVG Affine Projection)",
        "// 1. Radial Euclidean distance r [m] in Direct Room Geometry (P01-P08):\n"
        "const r_m = Math.sqrt((p.x_cm/100)**2 + (p.y_cm/100)**2 + (p.z_cm/100)**2);\n"
        "// 2. Cumulative centerline path distance [m] down the L-Maze (P08 -> P09 -> P10 -> P11):\n"
        "const MAZE_DIST = { P08: 4.562, P09: 8.212, P10: 10.912, P11: 11.762 };\n"
        "// 3. Affine projection from physical (d_m, log10(H)) -> SVG pixel (px, py):\n"
        "const xPx = padL + ((d_m - dMin) / (dMax - dMin)) * plotW;\n"
        "const yPx = padT + (1 - (Math.log10(val) - logMin) / (logMax - logMin)) * plotH;",
    )
    add_p(
        story,
        "Notice how `yPx` flips the vertical axis (`1 - normalized_fraction`) because SVG pixel coordinates grow "
        "downward from the top-left corner `(0, 0)` while physical radiation doses grow upward! Explaining this "
        "affine transformation connects high-school linear functions directly to modern data visualization."
    )

    add_h3(story, "C. Thread-Safe Background Geant4 Execution (backend/server.py)")
    add_code_block(
        story,
        "backend/server.py (Pydantic Validation + Thread Lock + Real-Time Progress Parsing)",
        "with _run_lock:\n"
        "    if _run_state['status'] == 'running':\n"
        "        raise HTTPException(status_code=409, detail='A Geant4 simulation is already running.')\n"
        "    # Launch C++ binary asynchronously so FastAPI never blocks HTTP requests:\n"
        "    t = threading.Thread(target=_execute_geant4_job, args=(req, sid), daemon=True)\n"
        "    t.start()",
    )
    add_p(
        story,
        "Because a 15,000-history Geant4 run takes ~90 seconds on 4 threads, running it synchronously inside an "
        "HTTP route would freeze the entire web server and cause browser timeouts. Spawning a Python daemon "
        "thread guarded by `threading.Lock()` allows the UI to poll `GET /api/run/status` every 1.5 seconds, "
        "streaming real-time `--> Event` progress percentages straight into Page 10."
    )

    add_h2(story, "21.2", "Step-by-Step Troubleshooting & Cloud Hosting Verification Matrix")
    add_table(
        story,
        ["Observed Symptom / Issue", "Root Cause Diagnosis", "Verified Engineering Fix"],
        [
            ["HTTP 500 on Stage A JSON endpoint", "Windows PowerShell 5.1 wrote a 3-byte UTF-8 BOM at the start of *_summary.json.", "Use encoding='utf-8-sig' in read_json_safe() in backend/server.py and write BOM-free UTF-8."],
            ["Experiment 8.3 displays '0' histories", "Lazy loading fallback rendered 0 before async fetch completed.", "Eagerly prefetch all 4 gantry runs on mount using ?lite=1 and render 'Loading...' until populated."],
            ["HF Space fails to build Dockerfile", "Space was created with 'Static' SDK instead of 'Docker' SDK.", "Switch Space README.md YAML header to sdk: docker, app_port: 7860, or recreate as Docker (Blank)."],
            ["Vercel gets 401 Unauthorized from HF Space", "Hugging Face Space visibility is set to 'Private'.", "Change HF Space visibility to Public in Space Settings so browsers can call /api/* without a token."],
            ["Cloud Geant4 crashes with Out-Of-Memory", "512 MB free tier cannot hold G4NDL4.7.1 neutron cross-section tables (~1.5 GB RAM).", "Deploy Docker backend on Hugging Face Spaces (16 GB RAM free) or Railway / 4 GB VPS."],
            ["3D Neutron Fog appears washed out / white", "AdditiveBlending over-saturates overlapping sprites across 16,801 voxels.", "Use THREE.NormalBlending with 98.5th-percentile log10 normalization and radial Gaussian alpha falloff."],
        ],
        [4.2, 5.4, 7.2],
        caption="Table 21.1: Practical Engineering Troubleshooting Guide for Local & Cloud Operation",
    )

    add_h2(story, "21.3", "Synchronized 12-Minute Oral Thesis Defense Script (Two-Student Team)")
    add_p(
        story,
        "Because this project belongs to **two B.Ed. Mathematics and Physics students**, examiners assess both "
        "individual mastery and seamless teamwork. Table 21.2 divides a crisp 12-minute defense + live web-app "
        "demonstration evenly (6 minutes each) between **Student A (Mathematics, Monte Carlo & Software Lead)** "
        "and **Student B (Nuclear Physics, Dosimetry & Clinical Safety Lead)**."
    )
    add_table(
        story,
        ["Time", "Presenter", "Slide / Live Web Workspace", "Exact Key Message & Numbers to Deliver"],
        [
            ["0:00-1:15", "Student B (Physics)", "Slide 1-2: ORCI Context & 6 Research Questions", "Introduce ORCI Dar es Salaam VitalBeam (6/10/15 MV), explain photoneutrons above 10 MV in plain language, and state the 6 core research questions."],
            ["1:15-2:45", "Student B (Physics)", "Live Demo: Page 04 (LINAC Source, 15/10/6 MV)", "Explain W/Pb GDR thresholds (6.19-7.41 MeV), show 15 MV Q_n = 2.76e+11 n/Gy (94.7% leakage), 10 MV (21.9x lower), and 6 MV negative control = 0 events."],
            ["2:45-4:15", "Student A (Math)", "Slide 3-4: Monte Carlo Math & Two-Stage Engine", "Present Boltzmann transport, inverse-transform sampling s = -ln(1-xi)/Sigma_t, track-length fluence, GB01 x200 weight conservation, ESS=168.6, and per-history variance."],
            ["4:15-5:45", "Student A (Math)", "Live Demo: Page 01 & Page 05 (3D Bunker & 8 Modes)", "Orbit the 3D ORCI bunker in Volumetric 3D Neutron Fog, compare against Straight Lines (Mode 08), and explain the 48x32x14 Geant4 voxel grid + 3x3 gantry matrix R_Y(theta)."],
            ["5:45-7:15", "Student B (Physics)", "Live Demo: Page 06 (Dose vs Distance & Spectra)", "Show Neutron Ambient Dose Equivalent versus Distance from Isocentre (Direct Room vs L-Maze), 51.6x maze attenuation (TVD 3.71 m), and 60-bin spectral cooling from P02 to P09."],
            ["7:15-8:45", "Student B (Physics)", "Live Demo: Page 07 (Door Verdict + Patient Organs)", "Toggle 3x IMRT on Door Safety card: unshielded P10 hits 34.73 mSv/yr (>20 mSv/yr TAEC limit!) vs shielded P11 (<7.33 mSv/yr UB + 1.10 mSv/yr real capture-gamma). Show Workspace B: w_R=16.83, E=16.0/48.1 mSv (70 Gy)."],
            ["8:45-10:15", "Student A (Math)", "Live Demo: Page 08 (Parametric Studies 8.1-8.5)", "Show all 4 field sizes (5x5 raises Q_n +54%), all 4 equalized 60k gantries (g270 doubles P08 by inverse-square matrix proximity), and 0.5% dry concrete (+11.8% door dose, thermal 59% -> 49%)."],
            ["10:15-11:15", "Student A (Math)", "Live Demo: Page 09 (NCRP-151 & Poisson Rule of 3)", "Explain NCRP-151 Eq. 2.16 / Wu-McGinley Eq. 2.17 computational benchmarking vs pending physical ORCI survey, and derive P11's 95% Poisson Rule-of-3 bound cleanly."],
            ["11:15-12:00", "Both Students", "Slide 10: Limitations, Pedagogy & Phase II Roadmap", "Honestly state baseline geometry assumptions & pending physical survey, highlight B.Ed. classroom value, and invite examiner questions!"],
        ],
        [1.7, 2.3, 4.2, 8.6],
        caption="Table 21.2: Synchronized 12-Minute Two-Student Oral Thesis Defense Plan & Live Web Demo Choreography",
    )

    add_box(
        story, "viva",
        "Golden Rule for Two-Student Team Defenses",
        [
            "Never allow one partner to answer all mathematics questions while the other stays silent on physics! Both students should practice swapping roles during mock rehearsals using Chapter 15's 25 Viva Q&As. When an examiner asks a question, the primary lead gives a crisp 30-second technical answer, and the partner can add a 15-second complementary point (e.g., connecting a physics observation to its mathematical formula or live web workspace).",
        ],
    )

    # =========================================================================
    # APPENDICES A, B, C & D (89-TERM GLOSSARY)
    # =========================================================================
    add_chapter(
        story, 22,
        "Appendices A to D: Dataset Registry, Macros, Bibliography & 89-Term Glossary",
        [],
    )

    add_h2(story, "Appendix A", "Complete Registry of All 18 Verified Geant4 11.5.0 MT Datasets")
    app_a_rows = []
    for aid in ["vitalbeam_15MV", "vitalbeam_10MV", "vitalbeam_06MV_control", "vitalbeam_15MV_fs00", "vitalbeam_15MV_fs05", "vitalbeam_15MV_fs20"]:
        a = sa[aid]
        sm = a["summary"]
        ps = a["phase_space_stats"]
        app_a_rows.append([
            f"Stage A: {aid}",
            f"{sm.get('n_primary_electrons', 0):,} e-",
            f"{sm.get('photoneutrons_born_raw', 0):,} born / {ps['n_leakage_records']:,} leak",
            f"Q_n = {sm.get('normalized_Qn_n_per_Gy', 0):.2e} n/Gy (ESS {ps['effective_sample_size']}, +/-{ps['source_rel_unc_pct']}%)",
        ])
    for sid, d in sb.items():
        pm = {p["pos_id"]: p for p in d["positions"]}
        app_a_rows.append([
            f"Stage B: {sid}",
            f"{d['meta'].get('n_stageB_histories', 0):,} n",
            f"g={d['meta'].get('gantry_angle_deg', 0):.0f} deg, H={100*d['meta'].get('concrete_hydrogen_mass_fraction', 0.01):.1f}%",
            f"P02={pm['P02']['Hstar10_mSv_per_Gy']:.2e}, P08={pm['P08']['Hstar10_mSv_per_Gy']:.2e}, P10={pm['P10']['Hstar10_mSv_per_Gy']:.2e} mSv/Gy",
        ])
    add_table(
        story,
        ["Dataset Identifier", "Histories", "Configuration", "Headline Verified Geant4 Output"],
        app_a_rows,
        [4.5, 2.1, 3.2, 7.0],
        caption="Table A.1: Complete Registry of All 6 Stage A and 12 Stage B Verified Geant4 11.5.0 MT Datasets",
    )

    add_h2(story, "Appendix B", "Key Geant4 Batch Macro Files in macros/")
    add_bullets(story, [
        "<code>macros/phase_02_head_15MV.mac</code>, <code>phase_02_head_10MV.mac</code>, <code>phase_02_head_06MV_control.mac</code>: Stage A primary electron-to-photoneutron runs (15, 10, 6 MV).",
        "<code>macros/phase_02_head_15MV_fs00.mac</code>, <code>fs05.mac</code>, <code>fs20.mac</code>: Stage A clinical jaw field-size runs (0x0, 5x5, 20x20 cm2).",
        "<code>macros/phase_05_room_15MV_g0.mac</code>, <code>g90.mac</code>, <code>g180.mac</code>, <code>g270.mac</code>: Equalized 60,000-history 4-gantry Stage B bunker transport runs.",
        "<code>macros/phase_05_room_10MV_g0.mac</code>, <code>fs00.mac</code>, <code>fs05.mac</code>, <code>fs20.mac</code>: 30,000-history Stage B energy & clinical field-size runs.",
        "<code>macros/phase_05_room_15MV_H05pct.mac</code> & <code>H2pct.mac</code>: Dry/aged (0.5 wt% H) and elevated (2.0 wt% H) concrete hydration sensitivity runs.",
        "<code>macros/phase_05_room_15MV_anthro.mac</code> & <code>room_only.mac</code>: Matched 25,000-history ICRP 110 multi-organ patient vs. empty-room perturbation runs.",
    ])

    add_h2(story, "Appendix C", "Curated International Standards & Scientific Bibliography")
    refs = [
        "[1] Agostinelli, S. et al. (Geant4 Collaboration). 'Geant4: A Simulation Toolkit.' Nuclear Instruments and Methods in Physics Research A, 506(3), 250-303 (2003); Allison, J. et al., NIM A 835, 186-225 (2016).",
        "[2] ICRP Publication 74 (1996). 'Conversion Coefficients for Use in Radiological Protection Against External Radiation.' Annals of the ICRP, 26(3-4), Tables A.21 & A.42.",
        "[3] ICRP Publication 103 (2007). 'The 2007 Recommendations of the International Commission on Radiological Protection.' Annals of the ICRP, 37(2-4), Eq. (4.3) & Table 3.",
        "[4] ICRP Publication 110 (2009). 'Adult Reference Computational Phantoms.' Annals of the ICRP, 39(2).",
        "[5] ICRU Report 95 (2020). 'Operational Quantities for External Radiation Exposure.' Journal of the ICRU, 20(1).",
        "[6] NCRP Report No. 151 (2005). 'Structural Shielding Design and Evaluation for Megavoltage X- and Gamma-Ray Radiotherapy Facilities.' National Council on Radiation Protection and Measurements, Bethesda, MD.",
        "[7] IAEA Safety Reports Series No. 47 (2006). 'Radiation Protection in the Design of Radiotherapy Facilities.' International Atomic Energy Agency, Vienna.",
        "[8] Kry, S. F. et al. (AAPM Task Group 158, 2017). 'Measurement and calculation of doses outside the treated volume from external-beam radiation therapy.' Medical Physics, 44(10), e391-e429.",
        "[9] Tanzania Atomic Energy Commission (TAEC, 2023). 'The Atomic Energy (Protection From Ionizing and Non-Ionizing Radiation) Regulations, 2023 (Second Schedule).' Government Printer, United Republic of Tanzania.",
        "[10] ORCI / University of Dar es Salaam VitalBeam Geant4 Commissioning Study (2022). Journal of Medical Physics, PMC9543005: Multithreaded Geant4 modelling of the 6 MV Varian VitalBeam accelerator at Ocean Road Cancer Institute.",
    ]
    for r in refs:
        add_p(story, r)

    add_h2(story, "Appendix D", "Comprehensive 75-Term Scientific & Technical Glossary")
    glossary = [
        ("Absorbed Dose (D)", "Mean energy deposited by ionizing radiation per unit mass of tissue or matter, measured in gray (1 Gy = 1 J/kg)."),
        ("Albedo (Room Scatter)", "Neutrons reflected back into the treatment vault after undergoing one or more collisions inside concrete walls, floor, or ceiling."),
        ("Ambient Dose (H*)", "Modern ICRU Report 95 (2020) operational quantity aligned directly with ICRP 103 effective dose."),
        ("Ambient Dose Equivalent H*(10)", "ICRP Publication 74 operational quantity defined as dose equivalent at 10 mm depth in the 30 cm ICRU tissue sphere."),
        ("Anthropomorphic Phantom", "3D computational model mimicking human anatomy and organ compositions (here our 10-volume ICRP 110 adult phantom)."),
        ("Barn (b)", "Nuclear cross-section area unit equal to 10^-24 cm2 (10B thermal capture cross-section = 3,840 barns)."),
        ("Boltzmann Transport Equation", "7D integro-differential balance equation governing neutron flux across position, energy, and direction."),
        ("Bonner Sphere Spectrometer", "Set of moderating polyethylene spheres around a thermal neutron detector used to unfold physical neutron energy spectra."),
        ("Borated Polyethylene (BPE)", "Hydrogen-rich polyethylene doped with 5 wt% natural boron to both moderate fast neutrons and capture thermal neutrons via 10B(n,alpha)7Li."),
        ("Bremsstrahlung", "Continuous X-ray ('braking radiation') emitted when high-energy electrons decelerate in the Coulomb field of high-Z tungsten nuclei."),
        ("Capture Gamma", "Secondary photon emitted upon radiative or charged-particle neutron capture (2.223 MeV from H(n,gamma)D; 0.478 MeV from 10B(n,alpha-gamma))."),
        ("Central Limit Theorem (CLT)", "Statistical theorem guaranteeing Monte Carlo sample means converge normally with standard error proportional to 1/sqrt(N)."),
        ("Chord Length", "Straight-line segment traversed by a particle crossing a convex scoring volume (mean = 4R/3 for a sphere)."),
        ("Collimator (Primary)", "Conical tungsten aperture immediately below the LINAC target that defines the maximum circular X-ray cone."),
        ("Combined Uncertainty", "Quadrature combination sqrt(sigma_A^2 + sigma_B^2) of Stage A source uncertainty and Stage B transport uncertainty."),
        ("Cross-Section (Macroscopic Sigma)", "Probability per unit path length [cm^-1] that a neutron undergoes a specific nuclear interaction."),
        ("Cross-Section (Microscopic sigma)", "Effective nuclear target area [barns] for a single nucleus interacting with an incident particle."),
        ("CR-39 Detector", "Passive solid-state plastic nuclear track detector sensitive to recoil protons from fast neutrons without photon saturation."),
        ("Docker Container", "Lightweight, portable Linux software package bundling Geant4 C++, nuclear datasets, and FastAPI for reproducible cloud hosting."),
        ("Effective Dose (E)", "ICRP 103 whole-body stochastic risk metric computed as E = Sum(w_T * H_T) in millisieverts (mSv)."),
        ("Effective Sample Size (ESS)", "Kish metric (Sum w_i)^2 / Sum(w_i^2) quantifying the equivalent number of unweighted histories in a biased phase space."),
        ("Elastic Scattering", "Billiard-ball nuclear collision conserving total kinetic energy; dominant neutron moderation mechanism below 1 MeV."),
        ("ENDF/B-VIII.0", "Evaluated Nuclear Data File library providing high-precision neutron cross-sections packaged inside Geant4's G4NDL4.7.1."),
        ("Epithermal Neutrons", "Intermediate-energy neutrons between 0.5 eV and 0.1 MeV slowing down between fast birth and thermal equilibrium."),
        ("Evaporation Spectrum", "Maxwellian-like energy distribution of photoneutrons boiling off an excited Giant Dipole Resonance compound nucleus."),
        ("Fast Neutrons", "High-energy neutrons with kinetic energy >= 0.1 MeV carrying the highest ICRP 103 biological weighting factors (w_R up to ~20.7)."),
        ("FastAPI", "Modern asynchronous Python web framework powering backend/server.py and all 12 REST API endpoints."),
        ("Flattening Filter", "Conical copper absorber inside the LINAC head that flattens the forward-peaked bremsstrahlung beam profile."),
        ("Fluence (Phi)", "Total track length per unit volume (or particles crossing a unit cross-sectional sphere) [n/cm2/Gy]."),
        ("G4EmStandardPhysics_option4", "Geant4 high-accuracy medical-physics electromagnetic package for electron scattering and bremsstrahlung."),
        ("G4GammaGeneralProcess", "Geant4 11.x wrapper disabled in PhysicsList.cc so GB01 cross-section biasing attaches directly to photonNuclear."),
        ("G4NDL4.7.1", "Geant4 Neutron Data Library supplying evaluated elastic, inelastic, capture, and S(alpha,beta) tables."),
        ("G4PARTICLEXS4.2", "Geant4 evaluated particle cross-section library supplying photonuclear (gamma,n) reaction data."),
        ("G4ThermalNeutrons", "Geant4 physics constructor activating bound-atom molecular thermal scattering below 4 eV."),
        ("Gantry Angle", "Rotation angle theta (0, 90, 180, 270 deg) of the LINAC head around the horizontal IEC patient couch Y-axis."),
        ("GB01 Biasing", "Geant4 Generic Biasing framework enhancing rare photonNuclear cross-sections by 200x while conserving exact particle weights."),
        ("Geant4 11.5.0 MT", "CERN's C++17 multithreaded Monte Carlo particle-transport simulation toolkit used as our physics engine."),
        ("Giant Dipole Resonance (GDR)", "Collective oscillation of nuclear protons against neutrons driven by 7 to 20 MeV photons, causing (gamma,n) emission."),
        ("GLSL Shader", "OpenGL Shading Language GPU program rendering smooth radial-Gaussian Volumetric 3D Neutron Fog sprites in WebGL."),
        ("Gray (Gy)", "SI unit of absorbed radiation dose (1 Gy = 1 joule of absorbed energy per kilogram)."),
        ("Head Leakage Fraction", "Percentage of photoneutrons born in the LINAC head that successfully escape into the treatment room (~94.7% at 15 MV)."),
        ("Hydration (Concrete H wt%)", "Mass fraction of water-bound hydrogen in Portland concrete (1.0% ref; 0.5% dry/aged Dar es Salaam; 2.0% high)."),
        ("IAEA SRS-47", "International Atomic Energy Agency Safety Reports Series No. 47 guiding radiotherapy bunker shielding design."),
        ("ICRP Publication 74", "International reference defining neutron H*(10) Table A.42 and photon capture-gamma Table A.21 conversion factors."),
        ("ICRP Publication 103", "Modern radiation-protection framework defining continuous neutron w_R(E_n) Eq. (4.3) and organ tissue weights w_T."),
        ("ICRP Publication 110", "Reference adult computational phantom elemental tissue compositions used for soft tissue, inflated lung, and cortical bone."),
        ("ICRU Report 95", "2020 joint ICRU/ICRP standard introducing Ambient Dose H* to replace H*(10)."),
        ("IEC 61217", "International coordinate-system standard for radiotherapy linear accelerators and gantry rotation conventions."),
        ("IMRT / VMAT", "Intensity-Modulated Radiotherapy / Volumetric Modulated Arc Therapy requiring 3x to 5x more Monitor Units per tumour Gy."),
        ("Inelastic Scattering (n,n'g)", "Neutron collision leaving the struck heavy nucleus (W, Pb) in an excited state that decays by gamma emission."),
        ("Inverse-Transform Sampling", "Mathematical Monte Carlo method generating random variable X = F^-1(xi) from uniform random number xi."),
        ("Isocentre", "Mechanical rotation center of the LINAC gantry (0, 0, 0) located 100 cm from the tungsten target and 129.5 cm above the floor."),
        ("Kersey Formula (Eq. 2.18)", "Empirical NCRP-151 single-exponential maze attenuation formula using a fixed 5.0 m tenth-value distance."),
        ("L-Maze (Single-Bend Maze)", "Concrete shielded entrance corridor forcing multiple 90-degree neutron reflections before reaching the entrance door."),
        ("Lethargy (u)", "Dimensionless logarithmic energy coordinate u = ln(E_0 / E) used to analyze neutron moderation and spectra."),
        ("LINAC", "Medical Linear Accelerator accelerating electrons to 6–15 MeV to generate therapeutic megavoltage X-rays."),
        ("Linear Energy Transfer (LET)", "Rate of energy loss per unit track length; recoil protons from fast neutrons are densely ionizing (high-LET)."),
        ("Macro (.mac)", "Text command script controlling Geant4 threads, geometry, beam energy, gantry angle, and history count without recompiling."),
        ("Millennium 120-Leaf MLC", "Tungsten multileaf collimator on Varian VitalBeam shaping complex IMRT apertures (noted for Phase II inclusion)."),
        ("Monitor Unit (MU)", "LINAC ion-chamber calibration unit (typically 100 MU = 1 Gy at reference 10x10 cm2 field, d_max, 100 cm SAD)."),
        ("NCRP Report No. 151", "Authoritative U.S. shielding standard containing Eq. 2.16 (Location A fluence) and Wu-McGinley Eq. 2.17."),
        ("Negative Control (6 MV)", "Verification run below the ~6.2–7.4 MeV (gamma,n) threshold confirming identically 0 spurious photoneutrons."),
        ("Occupancy Factor (T_r)", "Fraction of operating hours an individual occupies a zone outside the bunker (1.0 console; 0.2 corridor; 0.05 outdoor)."),
        ("ORCI", "Ocean Road Cancer Institute in Dar es Salaam, Tanzania's national referral cancer hospital."),
        ("Organ Equivalent Dose (H_T)", "Biologically weighted organ dose H_T = w_R * D_T measured in millisieverts (mSv)."),
        ("Orthogonal Decomposition", "Scoring Transport History (Uncol + R-Scat = 100%) independently of Energy Group (Th + Epi + Fast = 100%)."),
        ("Phase Space", "Saved CSV record of every particle's position, direction, energy, and weight crossing the Stage A head leakage shell."),
        ("Photoneutron", "Neutron ejected from an atomic nucleus via a (gamma,n) photonuclear reaction above ~7 MeV."),
        ("Poisson Rule of 3", "Statistical theorem proving that 0 observed events yields a 95% upper confidence bound of lambda < -ln(0.05) = 2.996 ~ 3."),
        ("Primary Barrier", "Thickest concrete wall (2.2 m East) or ceiling (1.9 m) struck directly by the primary therapeutic X-ray beam."),
        ("QGSP_BIC_HP", "Geant4 reference hadronic physics list pairing Binary Cascade with High-Precision evaluated neutron transport."),
        ("Q_n (Neutron Source Strength)", "Total photoneutrons escaping the LINAC head per Gy of isocentre photon dose (2.76e+11 n/Gy at 15 MV)."),
        ("React + Three.js", "JavaScript UI framework and WebGL 3D engine powering our 11-page interactive ORCI web laboratory."),
        ("Recoil Proton", "Hydrogen nucleus knocked forward by an elastic fast-neutron collision; primary cause of neutron biological dose in tissue."),
        ("Rem Counter", "Active moderated neutron survey meter (BF3 or He-3) calibrated to read ambient dose equivalent H*(10) directly."),
        ("S(alpha, beta) Kernel", "Molecular thermal scattering law capturing chemical binding and lattice vibrations of hydrogen below 4 eV."),
        ("Secondary Jaws", "7.8 cm thick movable tungsten blocks defining rectangular clinical fields (0x0 to 20x20 cm2)."),
        ("Sievert (Sv / mSv)", "SI unit of radiation equivalent, ambient, and effective dose incorporating biological quality weighting."),
        ("TAEC 2023 Regulations", "Tanzanian statutory radiation protection limits: 20 mSv/yr occupational (5-yr avg, 50 max) and 1 mSv/yr public."),
        ("Tenth-Value Distance (TVD)", "Maze corridor distance over which neutron ambient dose drops by a factor of 10 (3.71 m in ORCI's L-maze)."),
        ("Thermal Neutrons", "Slow neutrons (< 0.5 eV, peak ~0.0253 eV) in thermal equilibrium with room-temperature concrete and air."),
        ("TLD-600 / TLD-700", "Paired 6LiF (neutron+gamma) and 7LiF (gamma-only) thermoluminescent dosimeters for in-vault neutron measurement."),
        ("Track-Length Estimator", "Unbiased Monte Carlo fluence tally summing weighted chord lengths w * l divided by detector volume V."),
        ("Uncollided Fluence", "Neutrons arriving at a scoring detector directly from the LINAC head without any prior concrete wall collision."),
        ("UTF-8 BOM", "3-byte header written by Windows PowerShell 5.1 handled safely via Python's utf-8-sig decoding."),
        ("Vercel", "Global static-CDN cloud platform ideal for auto-deploying the React + Three.js frontend straight from GitHub."),
        ("Voxel Grid (48x32x14)", "21,504 cubic 25 cm scoring cells spanning the entire ORCI bunker and driving 3D volumetric fog visualization."),
        ("Workload (W)", "Total therapeutic photon dose delivered at isocentre per week (1,000 Gy/week illustrative baseline at ORCI)."),
        ("Wu-McGinley Eq. 2.17", "Two-exponential NCRP-151 analytical equation predicting outer maze entrance neutron dose H_nD."),
    ]
    add_table(
        story,
        ["Term", "Precise Scientific / Engineering Definition"],
        glossary,
        [4.5, 12.3],
        caption="Table D.1: Alphabetical Glossary of 89 Essential Terms Across Nuclear Physics, Dosimetry, Statistics, Geant4 C++, and Web Engineering",
    )
