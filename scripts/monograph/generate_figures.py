"""
Generate 14 high-resolution (220 DPI) scientific figures and 16 Computer Modern
LaTeX display equation images directly from real Geant4 11.5.0 MT simulation
outputs for the ORCI Neutron Dosimetry 100+ Page Teaching Monograph.
"""
from __future__ import annotations
import json
import math
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.colors import LogNorm
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from backend.server import (
    ICRP74_E, ICRP74_H, ICRU95_E, ICRU95_H,
    get_stage_a, get_stage_b, get_provenance, list_scenarios, icrp103_neutron_wR,
)

ASSETS_DIR = Path(r"C:\Users\HomePC\.gemini\antigravity\brain\3f978778-a8b7-457a-a97d-35c20b50d21c\scratch\monograph_assets")
ASSETS_DIR.mkdir(parents=True, exist_ok=True)

# Clean academic textbook plotting theme
plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "font.size": 9.5,
    "axes.titlesize": 10.5,
    "axes.titleweight": "bold",
    "axes.labelsize": 9.5,
    "axes.edgecolor": "#334155",
    "axes.linewidth": 0.9,
    "grid.color": "#CBD5E1",
    "grid.linestyle": "--",
    "grid.linewidth": 0.6,
    "legend.framealpha": 0.92,
    "legend.edgecolor": "#CBD5E1",
    "figure.facecolor": "white",
    "axes.facecolor": "#F8FAFC",
    "mathtext.fontset": "cm",
})

NAVY = "#0F172A"
EMERALD = "#075C3B"
TEAL = "#0D9488"
AMBER = "#D97706"
CRIMSON = "#B91C1C"
VIOLET = "#6D28D9"
BLUE = "#1D4ED8"
SLATE = "#475569"


def save_fig(fig, name: str) -> Path:
    out = ASSETS_DIR / name
    fig.savefig(out, dpi=220, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    return out


def render_equation(latex: str, filename: str, fontsize: int = 13) -> Path:
    fig = plt.figure(figsize=(8.2, 0.72), dpi=240)
    fig.patch.set_facecolor("#F8FAFC")
    fig.text(0.5, 0.5, f"${latex}$", ha="center", va="center", fontsize=fontsize, color="#0F172A")
    out = ASSETS_DIR / filename
    fig.savefig(out, dpi=240, bbox_inches="tight", pad_inches=0.14, facecolor="#F8FAFC")
    plt.close(fig)
    return out


def generate_equations():
    eqs = [
        ("eq_01_brem.png", r"\left(-\frac{dE}{dx}\right)_{\mathrm{rad}} \propto \frac{N_A \rho}{A} Z^2 E \, \ln\!\left(\frac{183}{Z^{1/3}}\right), \qquad \frac{(dE/dx)_{\mathrm{rad}}}{(dE/dx)_{\mathrm{coll}}} \approx \frac{E\,[\mathrm{MeV}] \cdot Z}{800}"),
        ("eq_02_qval.png", r"Q_{(\gamma,n)} = \left[M\!\left({}^{A}_{Z}\mathrm{X}\right) - M\!\left({}^{A-1}_{Z}\mathrm{X}\right) - m_n\right] c^2, \qquad E_{\mathrm{th}} = -Q_{(\gamma,n)} \left(1 + \frac{E_{\mathrm{th}}}{2 M_{A-1} c^2}\right) \approx S_n"),
        ("eq_03_maxwell.png", r"\chi(E_n) = \frac{E_n}{T^2}\,\exp\!\left(-\frac{E_n}{T}\right), \qquad \bar{E}_n = 2T \approx 0.5\;\mathrm{to}\;1.5\;\mathrm{MeV}"),
        ("eq_04_elastic.png", r"\frac{E'}{E} = \frac{A^2 + 1 + 2A\cos\theta_{\mathrm{cm}}}{(A+1)^2}, \qquad \alpha \equiv \left(\frac{A-1}{A+1}\right)^2, \qquad \left(\frac{\Delta E}{E}\right)_{\max} = 1 - \alpha = \frac{4A}{(A+1)^2}"),
        ("eq_05_lethargy.png", r"u \equiv \ln\!\left(\frac{E_0}{E}\right), \qquad \xi \equiv \overline{\Delta u} = 1 + \frac{\alpha}{1-\alpha}\ln\alpha, \qquad N_{\mathrm{coll}} = \frac{\ln(E_0 / E_{\mathrm{th}})}{\xi}"),
        ("eq_06_boltzmann.png", r"\mathbf{\Omega}\cdot\nabla\psi(\mathbf{r},E,\mathbf{\Omega}) + \Sigma_t(\mathbf{r},E)\psi = \iint \Sigma_s(\mathbf{r},E'\!\to\! E,\mathbf{\Omega}'\!\to\!\mathbf{\Omega})\psi\,dE'\,d\mathbf{\Omega}' + S(\mathbf{r},E,\mathbf{\Omega})"),
        ("eq_07_inv_sample.png", r"p(s) = \Sigma_t e^{-\Sigma_t s} \;\Longrightarrow\; F(s) = 1 - e^{-\Sigma_t s} = \xi \;\Longrightarrow\; s = -\frac{1}{\Sigma_t}\ln(1 - \xi), \quad \xi \sim \mathcal{U}(0,1)"),
        ("eq_08_tracklen.png", r"\hat{\Phi}_j = \frac{1}{N_{\mathrm{hist}}\,V_j} \sum_{k=1}^{N_{\mathrm{hist}}} \left(\sum_{m \in \mathcal{S}_{j,k}} w_{k,m}\,\ell_{k,m}\right), \qquad \hat{\sigma}_{\mathrm{rel},B} = \frac{1}{\hat{\Phi}_j}\sqrt{\frac{1}{N(N-1)}\sum_{k=1}^{N}(\phi_{j,k} - \hat{\Phi}_j)^2}"),
        ("eq_09_bias_ess.png", r"w_{\mathrm{new}} = w_{\mathrm{old}} \cdot \frac{\Sigma_{\mathrm{analog}}}{\Sigma_{\mathrm{biased}}}, \qquad \mathrm{ESS} = \frac{\left(\sum_i w_i\right)^2}{\sum_i w_i^2}, \qquad \sigma_{\mathrm{comb}} = \sqrt{\sigma_{\mathrm{Stage\,A}}^2 + \sigma_{\mathrm{Stage\,B}}^2}"),
        ("eq_10_rule3.png", r"P(k=0 \mid \lambda) = e^{-\lambda} = 0.05 \;\Longrightarrow\; \lambda_{95} = -\ln(0.05) = 2.9957 \approx 3, \qquad \Phi_{95,\mathrm{UB}} = \frac{3\,\bar{w}\,\bar{\ell}}{V \cdot D_{\gamma,\mathrm{iso}}}"),
        ("eq_11_rotmat.png", r"x' = x\cos\theta + z\sin\theta, \quad y' = y, \quad z' = -x\sin\theta + z\cos\theta, \quad \theta \in \{0^\circ, 90^\circ, 180^\circ, 270^\circ\}"),
        ("eq_12_hstar_gamma.png", r"H^*(10) = \int \Phi_E(E)\,h^*(10,E)\,dE, \qquad H^*_{\gamma}(10) = \Phi_{\gamma}\,h^*_{\gamma}(10), \qquad H^*_{\mathrm{tot}} = H^*_n(10) + H^*_{\gamma}(10)"),
        ("eq_13_taec.png", r"H_{\mathrm{annual,screen}}(r) = N_{\mathrm{wk}} \cdot T_r \cdot W_{\mathrm{wk}} \cdot f_{\mathrm{HE}} \cdot M_{\mathrm{IMRT}} \cdot \left[H^*_n(r) + H^*_{\gamma}(r)\right]"),
        ("eq_14_icrp103_wr.png", r"w_R(E_n) = 2.5 + 18.2\,e^{-(\ln E_n)^2/6}\;(E_n<1\;\mathrm{MeV}), \quad 5.0 + 17.0\,e^{-(\ln 2E_n)^2/6}\;(1\leq E_n\leq 50\;\mathrm{MeV})"),
        ("eq_15_ncrp151.png", r"\phi_A = \frac{\beta\,Q_n}{4\pi d_1^2} + \frac{5.4\,\beta\,Q_n}{2\pi S_r} + \frac{1.3\,Q_n}{2\pi S_r}, \qquad H_{nD} = 2.4\times 10^{-15}\,\phi_A\sqrt{\frac{A_r}{S_1}}\left[1.64\cdot 10^{-d_2/1.9} + 10^{-d_2/T_N}\right]"),
        ("eq_16_kersey_tvd.png", r"H_{nD,\mathrm{Kersey}} = H_0 \left(\frac{d_0}{d_1}\right)^2 10^{-d_2/5.0}, \qquad \mathrm{TVD} = \frac{d}{\log_{10}(H_1 / H_2)}"),
    ]
    for fname, tex in eqs:
        render_equation(tex, fname)
    print(f"Rendered {len(eqs)} LaTeX equation plates.")


def load_all_data():
    stageA_ids = [
        "vitalbeam_15MV", "vitalbeam_10MV", "vitalbeam_06MV_control",
        "vitalbeam_15MV_fs00", "vitalbeam_15MV_fs05", "vitalbeam_15MV_fs20",
    ]
    stageB_ids = [
        "orci_room_15MV_g0", "orci_room_15MV_g90", "orci_room_15MV_g180", "orci_room_15MV_g270",
        "orci_room_10MV_g0",
        "orci_room_15MV_fs00", "orci_room_15MV_fs05", "orci_room_15MV_fs20",
        "orci_room_15MV_H05pct", "orci_room_15MV_H2pct",
        "orci_room_15MV_anthro", "orci_room_15MV_room_only",
    ]
    sa = {k: get_stage_a(k) for k in stageA_ids}
    sb = {}
    for k in stageB_ids:
        # Full load for g0 (for 2D map & 3D volume); lite for others
        sb[k] = get_stage_b(k, lite=(k != "orci_room_15MV_g0"))
    prov = get_provenance()
    return sa, sb, prov


def fig01_stageA_spectra_components(sa):
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 4.0))
    sp15 = sa["vitalbeam_15MV"]["spectrum"]
    sp10 = sa["vitalbeam_10MV"]["spectrum"]
    e15 = np.array(sp15["e_mid_MeV"])
    ax1.loglog(e15, np.maximum(1e-12, sp15["born_lethargy"]), color=NAVY, lw=1.8, label="15 MV Born in Head")
    ax1.loglog(e15, np.maximum(1e-12, sp15["leak_lethargy"]), color=EMERALD, lw=1.8, ls="--", label="15 MV Escaping Head")
    ax1.loglog(e15, np.maximum(1e-12, sp10["born_lethargy"]), color=AMBER, lw=1.5, label="10 MV Born in Head")
    ax1.set_xlim(1e-4, 15.0)
    ax1.set_ylim(1e-9, 1e-3)
    ax1.set_xlabel("Neutron Kinetic Energy $E_n$ [MeV]")
    ax1.set_ylabel("Lethargy Yield $E\\,dN/dE$ per primary $e^-$")
    ax1.set_title("(a) Stage A Photoneutron Birth vs. Head Leakage Spectra")
    ax1.grid(True, which="both", alpha=0.5)
    ax1.legend(fontsize=8)

    comps = sa["vitalbeam_15MV"]["component_stats"]
    names = [c["component"] for c in comps]
    pcts = [c["fraction_pct"] for c in comps]
    errs = [c["abs_unc_pct"] for c in comps]
    y_pos = np.arange(len(names))
    colors = [EMERALD, BLUE, TEAL, AMBER, VIOLET, SLATE][:len(names)]
    bars = ax2.barh(y_pos, pcts, xerr=errs, color=colors, alpha=0.88, capsize=3, height=0.62)
    ax2.set_yticks(y_pos)
    ax2.set_yticklabels(names, fontsize=8.5)
    ax2.invert_yaxis()
    ax2.set_xlabel("Photoneutron Birth Share [%] (±1$\\sigma$)")
    ax2.set_title("(b) 15 MV LINAC Head Component Contributions")
    ax2.grid(True, axis="x", alpha=0.5)
    for bar, p in zip(bars, pcts):
        ax2.text(bar.get_width() + 1.4, bar.get_y() + bar.get_height() / 2, f"{p:.1f}%", va="center", fontsize=8, fontweight="bold", color=NAVY)
    ax2.set_xlim(0, max(pcts) + 12)
    fig.tight_layout()
    save_fig(fig, "fig01_stageA_spectra_components.png")


def fig02_mc_uncertainty_icrp_curves(sb):
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 4.0))
    pos = sb["orci_room_15MV_g0"]["positions"]
    pids = [p["pos_id"] for p in pos]
    ub = [100 * p["rel_stat_unc_stageB"] for p in pos]
    uc = [100 * p["rel_stat_unc_combined"] for p in pos]
    x = np.arange(len(pids))
    ax1.bar(x - 0.18, ub, width=0.35, color=TEAL, label="Stage B Transport 1$\\sigma$")
    ax1.bar(x + 0.18, uc, width=0.35, color=NAVY, label="Combined (Stage A + B) 1$\\sigma$")
    ax1.axhline(10.0, color=EMERALD, ls="--", lw=1.2, label="10% Precision Target")
    ax1.axhline(25.0, color=AMBER, ls=":", lw=1.2, label="25% Preliminary Limit")
    ax1.set_xticks(x)
    ax1.set_xticklabels(pids, fontsize=8)
    ax1.set_ylabel("Relative Statistical Uncertainty [%]")
    ax1.set_title("(a) 15 MV Baseline (N=60,000) Uncertainty Budget")
    ax1.grid(True, axis="y", alpha=0.5)
    ax1.legend(fontsize=7.5, loc="upper left")
    ax1.text(10, 4.0, "0 evts\n(95% UB)", ha="center", va="bottom", fontsize=7, color=CRIMSON, fontweight="bold")

    ax2.loglog(ICRP74_E, ICRP74_H, color=NAVY, lw=2.0, label="ICRP 74 $h^*(10)$ [pSv·cm$^2$]")
    ax2.loglog(ICRU95_E, ICRU95_H, color=EMERALD, lw=2.0, ls="--", label="ICRU 95 $h^*$ (2020) [pSv·cm$^2$]")
    ax2.axvspan(1e-9, 5e-7, color="#DBEAFE", alpha=0.45, label="Thermal (<0.5 eV)")
    ax2.axvspan(5e-7, 0.1, color="#FEF3C7", alpha=0.45, label="Epithermal")
    ax2.axvspan(0.1, 20.0, color="#FEE2E2", alpha=0.35, label="Fast (>=0.1 MeV)")
    ax2.set_xlim(1e-9, 20.0)
    ax2.set_ylim(2.0, 800.0)
    ax2.set_xlabel("Neutron Kinetic Energy $E_n$ [MeV]")
    ax2.set_ylabel("Fluence-to-Dose Coefficient [pSv·cm$^2$]")
    ax2.set_title("(b) Dual Operational Conversion Curves (Log-Log)")
    ax2.grid(True, which="both", alpha=0.45)
    ax2.legend(fontsize=7.3, loc="upper left")
    fig.tight_layout()
    save_fig(fig, "fig02_mc_uncertainty_icrp_curves.png")


def fig03_bunker_floorplan(sb):
    fig, ax = plt.subplots(figsize=(9.5, 5.4))
    ax.set_facecolor("#F1F5F9")
    # Outer concrete footprint
    ax.add_patch(patches.Rectangle((-7.8, -4.3), 13.5, 8.6, facecolor="#94A3B8", edgecolor="#1E293B", lw=1.4, label="Concrete Shielding Walls (2.35 g/cm$^3$)"))
    # Main Vault Interior: x in [-3.5, +3.5], y in [-3.1, +3.1]
    ax.add_patch(patches.Rectangle((-3.5, -3.1), 7.0, 6.2, facecolor="#FFFFFF", edgecolor="#0F172A", lw=1.5))
    # Inner Maze Opening & Corridor: x in [-6.6, -4.6], y in [-3.1, +3.1] + Throat x in [-4.6, -3.5], y in [+1.1, +3.1]
    ax.add_patch(patches.Rectangle((-6.6, -3.1), 2.0, 6.2, facecolor="#F5F3FF", edgecolor="#6D28D9", lw=1.2))
    ax.add_patch(patches.Rectangle((-4.6, 1.1), 1.1, 2.0, facecolor="#F5F3FF", edgecolor="#6D28D9", lw=1.0))
    # Baffle Wall highlight
    ax.add_patch(patches.Rectangle((-4.6, -3.1), 1.1, 4.2, facecolor="#64748B", edgecolor="#0F172A", lw=1.3))
    ax.text(-4.05, -1.0, "1.1 m\nBaffle\nWall", ha="center", va="center", color="white", fontsize=8, fontweight="bold")
    # Shielded Maze Door (6 cm BPE + 3 cm Pb) at y = -3.15
    ax.add_patch(patches.Rectangle((-6.6, -3.32), 2.0, 0.22, facecolor=EMERALD, edgecolor=NAVY, lw=1.2))
    ax.text(-5.6, -3.21, "6 cm BPE + 3 cm Pb Door", ha="center", va="center", color="white", fontsize=7.5, fontweight="bold")

    # Outside entrance corridor area
    ax.add_patch(patches.Rectangle((-6.6, -4.15), 2.0, 0.83, facecolor="#ECFDF5", edgecolor="#059669", lw=1.0, ls="--"))
    ax.text(-5.6, -3.98, "Outer Control / Corridor Zone", ha="center", va="center", color=EMERALD, fontsize=7.5, fontweight="bold")

    # LINAC isocentre & couch
    ax.add_patch(patches.Rectangle((-0.28, -1.05), 0.56, 1.9, facecolor="#DBEAFE", edgecolor=BLUE, lw=1.0, alpha=0.85))
    ax.plot(0, 0, marker="+", color=CRIMSON, ms=12, mew=2.0)
    ax.text(0.42, -0.85, "Couch &\nPatient", fontsize=7.5, color=BLUE)

    # Maze pathway dashed centerline
    ax.plot([0, -4.05, -5.6, -5.6, -5.6], [0, 2.1, 2.1, 0.0, -3.55], color=VIOLET, ls="--", lw=1.6, alpha=0.85, label="Maze Centerline ($d_1=4.56$ m, $d_2=6.35$ m)")

    # Plot P01-P11
    pos = sb["orci_room_15MV_g0"]["positions"]
    offsets = {
        "P01": (0.35, 0.45), "P02": (0.35, 0.05), "P03": (0.35, -0.45),
        "P04": (-0.65, 0.35), "P05": (0.35, 0.25), "P06": (0.35, -0.35),
        "P07": (0.35, 0.35), "P08": (0.25, 0.35), "P09": (0.32, 0.10),
        "P10": (0.32, 0.15), "P11": (0.35, -0.05),
    }
    for p in pos:
        pid = p["pos_id"]
        xm, ym = p["x_cm"] / 100.0, p["y_cm"] / 100.0
        col = CRIMSON if pid in ("P01", "P02", "P03") else (VIOLET if pid in ("P08", "P09", "P10") else (EMERALD if pid == "P11" else AMBER))
        ax.scatter([xm], [ym], s=58, color=col, edgecolor="white", linewidth=0.9, zorder=5)
        dx, dy = offsets.get(pid, (0.25, 0.25))
        ax.annotate(pid, (xm, ym), xytext=(xm + dx, ym + dy), fontsize=8, fontweight="bold", color=NAVY,
                    arrowprops=dict(arrowstyle="-", color="#64748B", lw=0.6))

    ax.text(0.0, 2.75, "MAIN VAULT INTERIOR (7.0 m x 6.2 m x 3.0 m)", ha="center", fontsize=9, fontweight="bold", color=NAVY)
    ax.text(4.6, 0.0, "2.2 m East\nPrimary Wall", ha="center", va="center", color="white", fontsize=8, fontweight="bold", rotation=90)
    ax.text(0.0, 3.7, "1.2 m North Secondary Wall", ha="center", va="center", color="white", fontsize=8, fontweight="bold")
    ax.set_xlim(-8.1, 6.0)
    ax.set_ylim(-4.5, 4.5)
    ax.set_aspect("equal")
    ax.set_xlabel("X Coordinate [m] (IEC Left-Right / Maze = -X, Primary Wall = +X)")
    ax.set_ylabel("Y Coordinate [m] (IEC Couch Axis)")
    ax.set_title("ORCI Treatment Room Floorplan: Vault, L-Maze, Shielded Door & Scoring Spheres P01 to P11")
    ax.legend(loc="lower right", fontsize=8)
    ax.grid(True, alpha=0.3)
    save_fig(fig, "fig03_bunker_floorplan.png")


def fig04_pipeline_architecture():
    fig, ax = plt.subplots(figsize=(10.5, 3.6))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 4)
    ax.axis("off")

    boxes = [
        (0.2, 1.2, 2.1, 1.8, "#0F172A", "STAGE A (Geant4 C++)\nLINAC Head Model\n15/10/6 MV e- Beam\nGB01 x200 Biasing\nW Target + Jaws + Pb"),
        (2.7, 1.2, 1.9, 1.8, "#0D9488", "PHASE SPACE\nWeighted CSV\n1,803 Records (15 MV)\n213 Records (10 MV)\nExact Weight Transfer"),
        (5.0, 1.2, 2.2, 1.8, "#075C3B", "STAGE B (Geant4 C++)\nORCI Bunker + L-Maze\nQGSP_BIC_HP + S(a,b)\n4 Gantries + 3 H% + 4 FS\nICRP 110 Patient Phantom"),
        (7.6, 1.2, 1.9, 1.8, "#1D4ED8", "FASTAPI BACKEND\nPython + NumPy\nICRP 74 & ICRU 95\nCapture-Gamma H*_g\nICRP 103 w_R & NCRP-151"),
        (9.9, 1.2, 1.9, 1.8, "#6D28D9", "REACT + THREE.JS\n11 Research Pages\n8 Volumetric 3D Modes\nDose vs Distance Graph\nDoor & Organ Calculators"),
    ]
    for x, y, w, h, col, txt in boxes:
        rect = patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08,rounding_size=0.14",
                                      facecolor=col, edgecolor="#0F172A", linewidth=1.1)
        ax.add_patch(rect)
        ax.text(x + w / 2, y + h / 2, txt, ha="center", va="center", color="white", fontsize=7.6, fontweight="bold", linespacing=1.35)

    for x_start, x_end in [(2.35, 2.65), (4.65, 4.95), (7.25, 7.55), (9.55, 9.85)]:
        ax.annotate("", xy=(x_end, 2.1), xytext=(x_start, 2.1),
                    arrowprops=dict(arrowstyle="->,head_width=0.35,head_length=0.3", color="#0F172A", lw=2.0))

    # Bottom feedback loop for Live Run
    ax.annotate("", xy=(6.1, 1.12), xytext=(10.85, 1.12),
                arrowprops=dict(arrowstyle="->,head_width=0.3,head_length=0.25", color=CRIMSON, lw=1.4, ls="--",
                                connectionstyle="arc3,rad=0.18"))
    ax.text(8.5, 0.25, "Live Trigger: POST /api/run -> Background Geant4 4-Thread Worker -> Real-Time Progress Console",
            ha="center", va="center", fontsize=8, color=CRIMSON, fontweight="bold")
    ax.set_title("End-to-End Coupled Two-Stage Geant4 Monte Carlo & Full-Stack Web Laboratory Pipeline", fontsize=11, fontweight="bold", pad=8)
    save_fig(fig, "fig04_pipeline_architecture.png")


def fig05_dose_vs_distance(sb):
    pos = sb["orci_room_15MV_g0"]["positions"]
    direct_ids = ["P01", "P02", "P03", "P06", "P07", "P05", "P04", "P08"]
    maze_ids = ["P08", "P09", "P10", "P11"]
    pmap = {p["pos_id"]: p for p in pos}

    d_direct = []
    for pid in direct_ids:
        p = pmap[pid]
        r = math.sqrt((p["x_cm"] / 100.0) ** 2 + (p["y_cm"] / 100.0) ** 2 + (p["z_cm"] / 100.0) ** 2)
        d_direct.append((r, pid, p["Hstar10_mSv_per_Gy"], p["Hstar_ICRU95_mSv_per_Gy"], p["rel_stat_unc_combined"]))
    d_direct.sort(key=lambda t: t[0])

    # Cumulative maze pathway distance from P08
    r_p08 = math.sqrt((-4.05) ** 2 + 2.10 ** 2)
    maze_pts = [
        (r_p08, "P08"),
        (r_p08 + 3.65, "P09"),
        (r_p08 + 6.35, "P10"),
        (r_p08 + 7.20, "P11"),
    ]

    fig, ax = plt.subplots(figsize=(10.2, 4.4))
    ax.axvspan(0, r_p08, color="#ECFDF5", alpha=0.65, label="Direct Room Geometry (P01 to P08)")
    ax.axvspan(r_p08, r_p08 + 7.6, color="#F5F3FF", alpha=0.65, label="L-Maze Pathway (P08 to P11)")
    ax.axvline(r_p08 + 6.78, color=CRIMSON, ls="--", lw=1.4, label="6 cm BPE + 3 cm Pb Maze Door")

    xr = [t[0] for t in d_direct]
    y74 = [t[2] for t in d_direct]
    y95 = [t[3] for t in d_direct]
    e74 = [t[2] * t[4] for t in d_direct]
    ax.errorbar(xr, y74, yerr=e74, fmt="o-", color=EMERALD, lw=2.0, capsize=3, ms=5.5, label="Direct Room: ICRP 74 $H^*(10)$")
    ax.plot(xr, y95, "s--", color=TEAL, lw=1.4, ms=4.5, label="Direct Room: ICRU 95 $H^*$")

    xm = [t[0] for t in maze_pts[:3]]
    ym74 = [pmap[t[1]]["Hstar10_mSv_per_Gy"] for t in maze_pts[:3]]
    ym95 = [pmap[t[1]]["Hstar_ICRU95_mSv_per_Gy"] for t in maze_pts[:3]]
    em74 = [pmap[t[1]]["Hstar10_mSv_per_Gy"] * pmap[t[1]]["rel_stat_unc_combined"] for t in maze_pts[:3]]
    ax.errorbar(xm, ym74, yerr=em74, fmt="o-", color=VIOLET, lw=2.2, capsize=3, ms=6.0, label="L-Maze: ICRP 74 $H^*(10)$")
    ax.plot(xm, ym95, "s--", color="#A78BFA", lw=1.4, ms=4.5, label="L-Maze: ICRU 95 $H^*$")

    # P11 95% UB + Capture-gamma
    p11 = pmap["P11"]
    x11 = maze_pts[3][0]
    ub11 = p11["upper_bound_95_Hstar10_mSv_per_Gy"]
    cg11 = p11["Hstar10_capture_gamma_mSv_per_Gy"]
    ax.scatter([x11], [ub11], marker="v", s=80, color=AMBER, edgecolor=NAVY, zorder=6, label="P11 Neutron 95% Upper Bound")
    ax.scatter([x11], [cg11], marker="D", s=60, color=CRIMSON, edgecolor="white", zorder=6, label="P11 Real Capture-$\\gamma$ $H^*_\\gamma(10)$")

    for r, pid, y, _, _ in d_direct:
        ax.annotate(pid, (r, y), xytext=(0, 8), textcoords="offset points", ha="center", fontsize=7.8, fontweight="bold", color=NAVY)
    for r, pid in maze_pts[1:3]:
        y = pmap[pid]["Hstar10_mSv_per_Gy"]
        ax.annotate(pid, (r, y), xytext=(0, 8), textcoords="offset points", ha="center", fontsize=7.8, fontweight="bold", color=VIOLET)
    ax.annotate("P11 (UB)", (x11, ub11), xytext=(0, 8), textcoords="offset points", ha="center", fontsize=7.5, fontweight="bold", color=AMBER)
    ax.annotate("P11 ($\\gamma$)", (x11, cg11), xytext=(0, -13), textcoords="offset points", ha="center", fontsize=7.5, fontweight="bold", color=CRIMSON)

    ax.set_yscale("log")
    ax.set_xlim(-0.1, r_p08 + 7.7)
    ax.set_ylim(1e-5, 4.0)
    ax.set_xlabel("Distance from Isocentre [m] (Radial $r$ in Vault; Cumulative Centerline in L-Maze)")
    ax.set_ylabel("Ambient Dose Equivalent [mSv/Gy]")
    ax.set_title("Neutron Ambient Dose Equivalent versus Distance from Isocentre (15 MV Baseline, N=60,000)")
    ax.grid(True, which="both", alpha=0.45)
    ax.legend(fontsize=7.2, ncol=2, loc="lower left")
    fig.tight_layout()
    save_fig(fig, "fig05_dose_vs_distance.png")


def fig06_heatmap_and_capture_gamma(sb):
    d = sb["orci_room_15MV_g0"]
    m2d = d["map2d"]
    xs = np.array(m2d["x"]) / 100.0
    ys = np.array(m2d["y"]) / 100.0
    h2d = np.array(m2d["hstar10"])
    h_pos = np.where(h2d > 0, h2d, np.nan)

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 4.1), gridspec_kw={"width_ratios": [1.25, 1.0]})
    im = ax1.pcolormesh(xs, ys, h_pos, shading="auto", cmap="inferno", norm=LogNorm(vmin=max(1e-4, np.nanmin(h_pos)), vmax=np.nanmax(h_pos)))
    cbar = fig.colorbar(im, ax=ax1, pad=0.02)
    cbar.set_label("$H^*(10)$ [mSv/Gy]", fontsize=8.5)
    ax1.set_xlabel("X [m]")
    ax1.set_ylabel("Y [m]")
    ax1.set_title("(a) 2D Isocentre-Plane $H^*(10)$ Spatial Map")
    ax1.set_aspect("equal")

    pos = d["positions"]
    pids = [p["pos_id"] for p in pos]
    hn = [p["Hstar10_mSv_per_Gy"] if p["Hstar10_mSv_per_Gy"] > 0 else p["upper_bound_95_Hstar10_mSv_per_Gy"] for p in pos]
    hg = [max(1e-7, p["Hstar10_capture_gamma_mSv_per_Gy"]) for p in pos]
    x = np.arange(len(pids))
    ax2.bar(x - 0.18, hn, width=0.36, color=NAVY, label="Neutron $H^*_n(10)$ (P11=95% UB)")
    ax2.bar(x + 0.18, hg, width=0.36, color=EMERALD, label="Capture-$\\gamma$ $H^*_\\gamma(10)$")
    ax2.set_yscale("log")
    ax2.set_ylim(1e-6, 4.0)
    ax2.set_xticks(x)
    ax2.set_xticklabels(pids, fontsize=7.8)
    ax2.set_ylabel("Dose per Gy [mSv/Gy]")
    ax2.set_title("(b) Neutron vs. Secondary Capture-Gamma Dose")
    ax2.grid(True, which="both", axis="y", alpha=0.45)
    ax2.legend(fontsize=7.6)
    fig.tight_layout()
    save_fig(fig, "fig06_heatmap_and_capture_gamma.png")


def fig07_door_shielding_tradeoff(sb):
    pos = {p["pos_id"]: p for p in sb["orci_room_15MV_g0"]["positions"]}
    p10_tot = pos["P10"]["Hstar10_total_induced_mSv_per_Gy"]
    p11_ub = pos["P11"]["upper_bound_95_Hstar10_mSv_per_Gy"]
    p11_cg = pos["P11"]["Hstar10_capture_gamma_mSv_per_Gy"]

    scenarios = [
        ("15% 15 MV\n1x 3D-CRT", 0.15, 1),
        ("25% 15 MV\n1x 3D-CRT", 0.25, 1),
        ("25% 15 MV\n3x IMRT", 0.25, 3),
        ("50% 15 MV\n3x IMRT", 0.50, 3),
        ("100% 15 MV\n3x IMRT", 1.00, 3),
    ]
    W_annual = 1000.0 * 50.0  # 50,000 Gy/yr total workload
    labels = [s[0] for s in scenarios]
    unshielded = [p10_tot * W_annual * s[1] * s[2] for s in scenarios]
    shielded_ub = [(p11_ub + p11_cg) * W_annual * s[1] * s[2] for s in scenarios]
    shielded_cg = [p11_cg * W_annual * s[1] * s[2] for s in scenarios]

    fig, ax = plt.subplots(figsize=(9.8, 4.0))
    x = np.arange(len(labels))
    w = 0.26
    ax.bar(x - w, unshielded, width=w, color=CRIMSON, alpha=0.9, label="Unshielded Door (P10 Total Induced)")
    ax.bar(x, shielded_ub, width=w, color=AMBER, alpha=0.88, label="Shielded BPE+Pb Door (P11 95% UB + $\\gamma$)")
    ax.bar(x + w, shielded_cg, width=w, color=EMERALD, alpha=0.92, label="Shielded Door Real Capture-$\\gamma$ Only")
    ax.axhline(1.0, color=BLUE, ls="--", lw=1.4, label="TAEC 2023 Public Limit (1 mSv/yr)")
    ax.axhline(20.0, color=NAVY, ls="-.", lw=1.5, label="TAEC 2023 Occupational Limit (20 mSv/yr)")
    ax.set_yscale("log")
    ax.set_ylim(0.1, 300.0)
    ax.set_xticks(x)
    ax.set_xticklabels(labels, fontsize=8.5)
    ax.set_ylabel("Annual Screening Dose [mSv/yr]")
    ax.set_title("ORCI Maze Door Shielding Trade-Off vs. TAEC 2023 Second Schedule Limits (W = 1,000 Gy/wk, 50 wks)")
    ax.grid(True, which="both", axis="y", alpha=0.45)
    ax.legend(fontsize=7.6, ncol=2, loc="upper left")
    for xi, val in zip(x - w, unshielded):
        ax.text(xi, val * 1.15, f"{val:.1f}", ha="center", va="bottom", fontsize=7.5, fontweight="bold", color=CRIMSON)
    fig.tight_layout()
    save_fig(fig, "fig07_door_shielding_tradeoff.png")


def fig08_patient_organ_icrp103(sb):
    anthro = sb["orci_room_15MV_anthro"]
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 4.1))

    # Left: ICRP 103 w_R(E) curve + Geant4 P02 lethargy spectrum
    es = np.logspace(-8, 1.3, 400)
    wrs = [icrp103_neutron_wR(e) for e in es]
    ax1.semilogx(es, wrs, color=CRIMSON, lw=2.2, label="ICRP 103 Eq. (4.3) $w_R(E_n)$")
    ax1.set_xlabel("Neutron Kinetic Energy $E_n$ [MeV]")
    ax1.set_ylabel("Radiation Weighting Factor $w_R$", color=CRIMSON)
    ax1.tick_params(axis="y", labelcolor=CRIMSON)
    ax1.set_ylim(0, 23)
    ax1.grid(True, which="both", alpha=0.45)

    ax1b = ax1.twinx()
    bins = anthro["spectra"]["bins"]
    p02_spec = anthro["spectra"]["by_position"].get("P02", [])
    e_mid = [b["e_mid_MeV"] for b in bins]
    ax1b.fill_between(e_mid, p02_spec, color=EMERALD, alpha=0.28, label="Geant4 P02 Spectrum")
    ax1b.semilogx(e_mid, p02_spec, color=EMERALD, lw=1.4)
    ax1b.set_ylabel("Lethargy Fluence $E\\,d\\Phi/dE$ [n/cm$^2$/Gy]", color=EMERALD)
    ax1b.tick_params(axis="y", labelcolor=EMERALD)
    eff_wr = anthro["patient_dosimetry_summary"]["effective_wR"]
    ax1.axhline(eff_wr, color=NAVY, ls="--", lw=1.2, label=f"Spectrum-Folded $\\bar{{w}}_R = {eff_wr:.2f}$")
    ax1.set_title("(a) ICRP 103 $w_R(E_n)$ Folded Over Patient-Plane Spectrum")
    ax1.legend(fontsize=7.8, loc="upper left")

    # Right: Organ Equivalent Dose for 70 Gy course (3D-CRT vs 3x IMRT)
    organs = [o for o in anthro["organ_doses"] if o["icrp103_wT"] > 0]
    onames = [o["organ_name"].replace(" (Left + Right)", "").replace(" (Bone)", "") for o in organs]
    ht_3d = [o["equivalent_dose_mSv_per_Gy"] * 70.0 for o in organs]
    ht_imrt = [o["equivalent_dose_mSv_per_Gy"] * 70.0 * 3.0 for o in organs]
    y = np.arange(len(onames))
    ax2.barh(y - 0.18, ht_3d, height=0.35, color=EMERALD, label="70 Gy 3D-CRT (1x MU)")
    ax2.barh(y + 0.18, ht_imrt, height=0.35, color=NAVY, label="70 Gy IMRT (3x MU)")
    ax2.set_yticks(y)
    ax2.set_yticklabels(onames, fontsize=8.3)
    ax2.invert_yaxis()
    ax2.set_xlabel("Course Organ Equivalent Dose $H_T$ [mSv]")
    ax2.set_title("(b) Healthy Organ Dose for a 70 Gy Course (ICRP 110)")
    ax2.grid(True, axis="x", alpha=0.45)
    ax2.legend(fontsize=8)
    for yi, v3, vi in zip(y, ht_3d, ht_imrt):
        ax2.text(vi + 1.5, yi + 0.18, f"{vi:.1f}", va="center", fontsize=7.5, fontweight="bold", color=NAVY)
    ax2.set_xlim(0, max(ht_imrt) * 1.18)
    fig.tight_layout()
    save_fig(fig, "fig08_patient_organ_icrp103.png")


def fig09_energy_and_fieldsize(sa, sb):
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 4.0))

    # Left: Energy comparison (15 MV vs 10 MV vs 6 MV)
    e_labels = ["15 MV", "10 MV", "6 MV Control"]
    qns = [
        sa["vitalbeam_15MV"]["summary"]["normalized_Qn_n_per_Gy"],
        sa["vitalbeam_10MV"]["summary"]["normalized_Qn_n_per_Gy"],
        0.0,
    ]
    bars = ax1.bar(e_labels, [max(1e8, q) if q > 0 else 0 for q in qns], color=[NAVY, TEAL, SLATE], width=0.52)
    ax1.set_yscale("log")
    ax1.set_ylim(1e9, 1e12)
    ax1.set_ylabel("Neutron Source Strength $Q_n$ [n/Gy]")
    ax1.set_title("(a) Exp 8.1: Photon Energy Sensitivity")
    ax1.grid(True, which="both", axis="y", alpha=0.45)
    ax1.text(0, qns[0] * 1.15, f"{qns[0]:.2e}", ha="center", fontsize=8, fontweight="bold", color=NAVY)
    ax1.text(1, qns[1] * 1.15, f"{qns[1]:.2e}", ha="center", fontsize=8, fontweight="bold", color=TEAL)
    ax1.text(2, 3e9, "0 events\n(Below (g,n)\nthreshold)", ha="center", fontsize=8, fontweight="bold", color=CRIMSON)

    # Right: Field Size Sensitivity (0x0, 5x5, 10x10, 20x20 cm2)
    fs_keys = [
        ("0x0 cm$^2$\n(Closed)", "vitalbeam_15MV_fs00", "orci_room_15MV_fs00"),
        ("5x5 cm$^2$\n(Small)", "vitalbeam_15MV_fs05", "orci_room_15MV_fs05"),
        ("10x10 cm$^2$\n(Ref)", "vitalbeam_15MV", "orci_room_15MV_g0"),
        ("20x20 cm$^2$\n(Large)", "vitalbeam_15MV_fs20", "orci_room_15MV_fs20"),
    ]
    flabels = [k[0] for k in fs_keys]
    fs_qn = [sa[k[1]]["summary"]["normalized_Qn_n_per_Gy"] / 1e11 for k in fs_keys]
    fs_jaws = []
    for _, sak, _ in fs_keys:
        jc = next((c["fraction_pct"] for c in sa[sak]["component_stats"] if "Secondary" in c["component"]), 0.0)
        fs_jaws.append(jc)
    x = np.arange(len(flabels))
    ax2.bar(x - 0.18, fs_qn, width=0.35, color=EMERALD, label="$Q_n$ [$\\times 10^{11}$ n/Gy]")
    ax2.set_ylabel("$Q_n$ [$\\times 10^{11}$ n/Gy]", color=EMERALD)
    ax2.tick_params(axis="y", labelcolor=EMERALD)
    ax2.set_xticks(x)
    ax2.set_xticklabels(flabels, fontsize=8.2)
    ax2.set_ylim(0, 4.1)
    ax2.grid(True, axis="y", alpha=0.45)

    ax2b = ax2.twinx()
    ax2b.plot(x + 0.18, fs_jaws, "o-", color=AMBER, lw=2.0, ms=6, label="Secondary Jaw Yield [%]")
    ax2b.set_ylabel("Secondary Jaw Birth Share [%]", color=AMBER)
    ax2b.tick_params(axis="y", labelcolor=AMBER)
    ax2b.set_ylim(15, 35)
    ax2.set_title("(b) Exp 8.2: 15 MV Clinical Field Size Sensitivity")
    lines1, labels1 = ax2.get_legend_handles_labels()
    lines2, labels2 = ax2b.get_legend_handles_labels()
    ax2.legend(lines1 + lines2, labels1 + labels2, fontsize=7.6, loc="upper right")
    fig.tight_layout()
    save_fig(fig, "fig09_energy_and_fieldsize.png")


def fig10_gantry_and_concrete_h(sb):
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 4.1))

    # Left: 4 Gantry Angles at P02, P04, P08, P10
    g_ids = [("0°", "orci_room_15MV_g0"), ("90°", "orci_room_15MV_g90"), ("180°", "orci_room_15MV_g180"), ("270°", "orci_room_15MV_g270")]
    check_pos = ["P02", "P04", "P08", "P10"]
    x = np.arange(len(check_pos))
    w = 0.19
    g_cols = [NAVY, EMERALD, AMBER, VIOLET]
    for i, (glbl, gid) in enumerate(g_ids):
        pmap = {p["pos_id"]: p for p in sb[gid]["positions"]}
        vals = [pmap[pid]["Hstar10_mSv_per_Gy"] for pid in check_pos]
        ax1.bar(x + (i - 1.5) * w, vals, width=w, color=g_cols[i], label=f"Gantry {glbl} (N=60k)")
    ax1.set_yscale("log")
    ax1.set_ylim(1e-4, 3.0)
    ax1.set_xticks(x)
    ax1.set_xticklabels(["P02\n(Isocentre)", "P04\n(East Wall)", "P08\n(Inner Maze)", "P10\n(Maze Door)"], fontsize=8.2)
    ax1.set_ylabel("Ambient Dose Equivalent $H^*(10)$ [mSv/Gy]")
    ax1.set_title("(a) Exp 8.3: 4 Independent Gantry Angles")
    ax1.grid(True, which="both", axis="y", alpha=0.45)
    ax1.legend(fontsize=7.6)

    # Right: 3-Way Concrete Hydrogen (0.5%, 1.0%, 2.0% H)
    h_pos = ["P04", "P08", "P09", "P10"]
    xh = np.arange(len(h_pos))
    p05 = {p["pos_id"]: p for p in sb["orci_room_15MV_H05pct"]["positions"]}
    p10 = {p["pos_id"]: p for p in sb["orci_room_15MV_g0"]["positions"]}
    p20 = {p["pos_id"]: p for p in sb["orci_room_15MV_H2pct"]["positions"]}
    ax2.bar(xh - 0.24, [p05[k]["Hstar10_mSv_per_Gy"] for k in h_pos], width=0.23, color=AMBER, label="0.5 wt% H (Dry/Aged)")
    ax2.bar(xh, [p10[k]["Hstar10_mSv_per_Gy"] for k in h_pos], width=0.23, color=NAVY, label="1.0 wt% H (Reference)")
    ax2.bar(xh + 0.24, [p20[k]["Hstar10_mSv_per_Gy"] for k in h_pos], width=0.23, color=EMERALD, label="2.0 wt% H (Elevated)")
    ax2.set_yscale("log")
    ax2.set_ylim(1e-4, 0.5)
    ax2.set_xticks(xh)
    ax2.set_xticklabels(["P04\n(Primary Wall)", "P08\n(Inner Maze)", "P09\n(Mid-Maze)", "P10\n(Maze Door)"], fontsize=8.2)
    ax2.set_ylabel("Ambient Dose Equivalent $H^*(10)$ [mSv/Gy]")
    ax2.set_title("(b) Exp 8.5: Concrete Hydrogen Moisture Sensitivity")
    ax2.grid(True, which="both", axis="y", alpha=0.45)
    ax2.legend(fontsize=7.6)
    fig.tight_layout()
    save_fig(fig, "fig10_gantry_and_concrete_h.png")


def fig11_spectral_evolution(sb):
    sp = sb["orci_room_15MV_g0"]["spectra"]
    bins = sp["bins"]
    emid = np.array([b["e_mid_MeV"] for b in bins])
    fig, ax = plt.subplots(figsize=(10.2, 4.1))
    specs = [
        ("P02", "P02: Above Isocentre (Fast Peak Dominant)", CRIMSON, 2.0),
        ("P04", "P04: Near East Primary Wall (Room Albedo)", AMBER, 1.7),
        ("P08", "P08: Inner Maze Opening (59% Thermal)", EMERALD, 1.9),
        ("P09", "P09: Midway Along L-Maze (74% Thermal)", BLUE, 1.8),
        ("P10", "P10: Inside Shielded Door (65% Thermal, Softened)", VIOLET, 1.8),
    ]
    for pid, lbl, col, lw in specs:
        vals = np.array(sp["by_position"].get(pid, [0] * len(emid)))
        ax.loglog(emid, np.where(vals > 0, vals, np.nan), color=col, lw=lw, label=lbl)
    ax.axvspan(1e-9, 5e-7, color="#DBEAFE", alpha=0.35)
    ax.axvspan(5e-7, 0.1, color="#FEF3C7", alpha=0.30)
    ax.axvspan(0.1, 15.0, color="#FEE2E2", alpha=0.25)
    ax.text(3e-8, 2.5e6, "THERMAL\n(<0.5 eV)", ha="center", fontsize=8, fontweight="bold", color=BLUE)
    ax.text(2e-4, 2.5e6, "EPITHERMAL\n(0.5 eV to 0.1 MeV)", ha="center", fontsize=8, fontweight="bold", color=AMBER)
    ax.text(1.5, 2.5e6, "FAST\n(>=0.1 MeV)", ha="center", fontsize=8, fontweight="bold", color=CRIMSON)
    ax.set_xlim(1e-9, 15.0)
    ax.set_ylim(1e2, 8e6)
    ax.set_xlabel("Neutron Kinetic Energy $E_n$ [MeV]")
    ax.set_ylabel("Lethargy Fluence $E\\,d\\Phi/dE$ [n/cm$^2$/Gy]")
    ax.set_title("Spatial Evolution of 60-Bin Lethargy Neutron Energy Spectra From Isocentre to Maze Door (15 MV Baseline)")
    ax.grid(True, which="both", alpha=0.45)
    ax.legend(fontsize=7.8, loc="lower left")
    fig.tight_layout()
    save_fig(fig, "fig11_spectral_evolution.png")


def fig12_analytical_benchmark(sb):
    b = sb["orci_room_15MV_g0"]["analytical_benchmark"]
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 4.0))

    # Left: Vault spatial reference Geant4 vs IAEA SRS-47 / McCall
    vrefs = b["vault_spatial_reference"]
    pids = [v["pos_id"] for v in vrefs]
    g4_phi = [v["geant4_phi"] for v in vrefs]
    mc_phi = [v["iaea_mccall_phi"] for v in vrefs]
    x = np.arange(len(pids))
    ax1.bar(x - 0.18, g4_phi, width=0.35, color=EMERALD, label="Geant4 11.5.0 MT")
    ax1.bar(x + 0.18, mc_phi, width=0.35, color=NAVY, label="IAEA SRS-47 / McCall Formula")
    ax1.set_yscale("log")
    ax1.set_ylim(5e5, 2e7)
    ax1.set_xticks(x)
    ax1.set_xticklabels(pids, fontsize=8.5)
    ax1.set_ylabel("Total Neutron Fluence $\\Phi$ [n/cm$^2$/Gy]")
    ax1.set_title("(a) Vault Fluence: Geant4 vs. IAEA SRS-47")
    ax1.grid(True, which="both", axis="y", alpha=0.45)
    ax1.legend(fontsize=8)

    # Right: Outer Maze P10 Geant4 vs Wu-McGinley vs Kersey
    p10b = b["outer_maze_P10"]
    labels = ["Geant4\nP10", "Wu-McGinley\n($\\beta=0.85$ W)", "Wu-McGinley\n($\\beta=1.00$ Pb)", "Kersey\nEq. 2.18"]
    vals = [
        p10b["geant4_Hstar10_mSv_per_Gy"],
        p10b["wu_mcginley_beta085_mSv_per_Gy"],
        p10b["wu_mcginley_beta100_mSv_per_Gy"],
        p10b["kersey_mSv_per_Gy"],
    ]
    cols = [EMERALD, BLUE, TEAL, VIOLET]
    bars = ax2.bar(labels, vals, color=cols, width=0.52)
    ax2.set_yscale("log")
    ax2.set_ylim(1e-4, 2e-2)
    ax2.set_ylabel("Outer Maze Dose $H^*(10)$ [mSv/Gy]")
    ax2.set_title("(b) Outer Maze P10: Geant4 vs. NCRP-151 Formulas")
    ax2.grid(True, which="both", axis="y", alpha=0.45)
    for bar, v in zip(bars, vals):
        ax2.text(bar.get_x() + bar.get_width() / 2, v * 1.18, f"{v:.2e}", ha="center", fontsize=7.6, fontweight="bold", color=NAVY)
    fig.tight_layout()
    save_fig(fig, "fig12_analytical_benchmark.png")


def fig13_3d_voxel_slices(sb):
    vol = sb["orci_room_15MV_g0"]["volume3d"]
    nx, ny, nz = vol["nx"], vol["ny"], vol["nz"]
    grid = np.zeros((nx, ny, nz), dtype=float)
    for v in vol["voxels"]:
        if isinstance(v, dict):
            ix, iy, iz, hval = int(v["ix"]), int(v["iy"]), int(v["iz"]), float(v["hstar10"])
        else:
            ix, iy, iz, hval = int(v[0]), int(v[1]), int(v[2]), float(v[3])
        if 0 <= ix < nx and 0 <= iy < ny and 0 <= iz < nz:
            grid[ix, iy, iz] = hval

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 4.0))
    # XY slice at isocentre z index (~nz//2)
    z_iso = nz // 2
    xy = np.where(grid[:, :, z_iso].T > 0, grid[:, :, z_iso].T, np.nan)
    im1 = ax1.imshow(xy, origin="lower", cmap="viridis", norm=LogNorm(vmin=1e-4, vmax=max(1.0, np.nanmax(xy))), aspect="auto")
    fig.colorbar(im1, ax=ax1, label="$H^*(10)$ [mSv/Gy]")
    ax1.set_xlabel("X Voxel Index (0 to 47, 25 cm/voxel)")
    ax1.set_ylabel("Y Voxel Index (0 to 31, 25 cm/voxel)")
    ax1.set_title(f"(a) 3D Grid Horizontal XY Slice (z-layer {z_iso}/14)")

    # XZ vertical slice through isocentre y index (~ny//2)
    y_iso = ny // 2
    xz = np.where(grid[:, y_iso, :].T > 0, grid[:, y_iso, :].T, np.nan)
    im2 = ax2.imshow(xz, origin="lower", cmap="viridis", norm=LogNorm(vmin=1e-4, vmax=max(1.0, np.nanmax(xz))), aspect="auto")
    fig.colorbar(im2, ax=ax2, label="$H^*(10)$ [mSv/Gy]")
    ax2.set_xlabel("X Voxel Index (Maze Left -> Vault Right)")
    ax2.set_ylabel("Z Height Voxel Index (0 to 13, Floor -> Ceiling)")
    ax2.set_title(f"(b) 3D Grid Vertical XZ Elevation (y-layer {y_iso}/32)")
    fig.tight_layout()
    save_fig(fig, "fig13_3d_voxel_slices.png")


def fig14_orthogonal_decomposition(sb):
    pos = [p for p in sb["orci_room_15MV_g0"]["positions"] if p["stat_status"] != "unresolved"]
    pids = [p["pos_id"] for p in pos]
    x = np.arange(len(pids))

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 3.9))
    u = [p["uncollided_pct"] for p in pos]
    rs = [p["room_scattered_pct"] for p in pos]
    ax1.bar(x, u, color=CRIMSON, alpha=0.88, label="Uncollided Direct (%)")
    ax1.bar(x, rs, bottom=u, color=NAVY, alpha=0.85, label="Room-Scattered Albedo (%)")
    ax1.set_xticks(x)
    ax1.set_xticklabels(pids, fontsize=8)
    ax1.set_ylim(0, 108)
    ax1.set_ylabel("Share of Total Fluence [%]")
    ax1.set_title("(a) Classification A: Transport History (Sum = 100%)")
    ax1.legend(fontsize=8, loc="upper right")
    ax1.grid(True, axis="y", alpha=0.4)

    th = [p["thermal_pct"] for p in pos]
    epi = [p["epithermal_pct"] for p in pos]
    fast = [p["fast_pct"] for p in pos]
    ax2.bar(x, th, color=BLUE, alpha=0.88, label="Thermal (<0.5 eV)")
    ax2.bar(x, epi, bottom=th, color=AMBER, alpha=0.88, label="Epithermal (0.5 eV to 0.1 MeV)")
    ax2.bar(x, fast, bottom=np.array(th) + np.array(epi), color=EMERALD, alpha=0.90, label="Fast (>=0.1 MeV)")
    ax2.set_xticks(x)
    ax2.set_xticklabels(pids, fontsize=8)
    ax2.set_ylim(0, 108)
    ax2.set_ylabel("Share of Total Fluence [%]")
    ax2.set_title("(b) Classification B: Kinetic Energy Group (Sum = 100%)")
    ax2.legend(fontsize=7.6, loc="upper right")
    ax2.grid(True, axis="y", alpha=0.4)
    fig.tight_layout()
    save_fig(fig, "fig14_orthogonal_decomposition.png")


def main():
    print("Loading all real Geant4 datasets...")
    sa, sb, prov = load_all_data()
    generate_equations()
    fig01_stageA_spectra_components(sa)
    fig02_mc_uncertainty_icrp_curves(sb)
    fig03_bunker_floorplan(sb)
    fig04_pipeline_architecture()
    fig05_dose_vs_distance(sb)
    fig06_heatmap_and_capture_gamma(sb)
    fig07_door_shielding_tradeoff(sb)
    fig08_patient_organ_icrp103(sb)
    fig09_energy_and_fieldsize(sa, sb)
    fig10_gantry_and_concrete_h(sb)
    fig11_spectral_evolution(sb)
    fig12_analytical_benchmark(sb)
    fig13_3d_voxel_slices(sb)
    fig14_orthogonal_decomposition(sb)

    # Save lightweight data snapshot for fast chapter authoring
    snap = {
        "stageA": {k: {"summary": v["summary"], "phase_space_stats": v["phase_space_stats"], "component_stats": v["component_stats"]} for k, v in sa.items()},
        "stageB": {
            k: {
                "scenario_id": v["scenario_id"],
                "label": v["label"],
                "meta": v["meta"],
                "positions": v["positions"],
                "organ_doses": v["organ_doses"],
                "patient_dosimetry_summary": v["patient_dosimetry_summary"],
                "maze_attenuation": v["maze_attenuation"],
                "analytical_benchmark": v["analytical_benchmark"],
                "quality_summary": v["quality_summary"],
                "key_findings": v["key_findings"],
            }
            for k, v in sb.items()
        },
        "provenance": {
            "facility_parameters": prov["facility_parameters"],
            "materials": prov["materials"],
            "data_provenance": prov["data_provenance"],
            "taec_2023_limits": prov["taec_2023_limits"],
        },
    }
    (ASSETS_DIR / "dataset_snapshot.json").write_text(json.dumps(snap, indent=2), encoding="utf-8")
    print(f"All 14 scientific figures + 16 equations + snapshot written to {ASSETS_DIR}")


if __name__ == "__main__":
    main()
