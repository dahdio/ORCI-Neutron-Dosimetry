"""
Phases 6-9 Spatial Neutron Dosimetry, Maze Attenuation, TAEC Compliance,
and NCRP Report No. 151 / McGinley Analytical Benchmarking for ORCI.
"""

from __future__ import annotations
import json
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parent.parent
DOSE_DIR = ROOT / "output" / "dose_maps"
CFG_ROOM = ROOT / "config" / "facility" / "treatment_room.json"


def load_room_config() -> dict:
    with open(CFG_ROOM, "r", encoding="utf-8") as fh:
        return json.load(fh)


def mcginley_ncrp151_vault_fluence(Qn_n_per_Gy: float, r_cm: float, S_cm2: float) -> dict:
    """
    NCRP Report No. 151 / McCall analytical estimate inside a concrete treatment vault:
      phi_direct    = Q_n / (4 * pi * r^2)
      phi_scattered = 5.4 * Q_n / S
      phi_thermal   = 1.26 * Q_n / S
    where S is the interior concrete surface area of the main vault [cm^2].
    """
    phi_dir = Qn_n_per_Gy / (4.0 * np.pi * max(r_cm, 1.0) ** 2)
    phi_scat = 5.4 * Qn_n_per_Gy / S_cm2
    phi_th = 1.26 * Qn_n_per_Gy / S_cm2
    return {
        "direct": phi_dir,
        "scattered": phi_scat,
        "thermal": phi_th,
        "total": phi_dir + phi_scat + phi_th,
    }


def analyze_scenario(name: str, prefix: str, room_cfg: dict) -> pd.DataFrame | None:
    pos_csv = DOSE_DIR / f"{prefix}_positions.csv"
    if not pos_csv.exists():
        print(f"[Skip] Not found: {pos_csv}")
        return None

    df = pd.read_csv(pos_csv)
    wk = room_cfg["clinical_workload"]
    annual_gy = wk["weekly_isocenter_dose_gy"] * wk["weeks_per_year"]
    occ_limit = wk["taec_occupational_limit_msv_yr"]
    pub_limit = wk["taec_public_limit_msv_yr"]

    print(f"\n==================== {name} ({prefix}) ====================")
    cols = ["pos_id", "label", "phi_total_per_Gy", "Hstar10_mSv_per_Gy", "rel_stat_unc"]
    print(df[cols].to_string(index=False))

    # Annual workload TAEC / ICRP 103 compliance at P10 (inside door) and P11 (outside door)
    for pid in ("P10", "P11"):
        row = df[df["pos_id"] == pid]
        if row.empty:
            continue
        h_msv_gy = float(row["Hstar10_mSv_per_Gy"].iloc[0])
        # Assume 15% of ORCI annual Gy uses high-energy 15 MV pelvic mode (conservative clinical fraction)
        annual_15mv_msv = h_msv_gy * annual_gy * 0.15
        annual_100pct_msv = h_msv_gy * annual_gy
        status = "PASS" if annual_15mv_msv < occ_limit else "EXCEEDS"
        print(f"  [{pid} TAEC Check] H*(10) = {h_msv_gy:.3e} mSv/Gy | "
              f"15% 15MV workload = {annual_15mv_msv:.3f} mSv/yr (100% = {annual_100pct_msv:.3f} mSv/yr) "
              f"vs. {occ_limit:.0f} mSv/yr occ / {pub_limit:.0f} mSv/yr public -> {status}")

    # Maze attenuation Tenth-Value Distance (TVD) from P08 -> P09 -> P10
    p08 = df[df["pos_id"] == "P08"]["Hstar10_mSv_per_Gy"].iloc[0]
    p10 = df[df["pos_id"] == "P10"]["Hstar10_mSv_per_Gy"].iloc[0]
    maze_dist_m = 6.35  # centerline distance P08(-405,210) -> corner(-560,210) -> P10(-560,-270)
    if p08 > 0 and p10 > 0:
        ratio = p08 / p10
        tvd_m = maze_dist_m / np.log10(ratio) if ratio > 1.0 else np.inf
        print(f"  [Maze Attenuation P08->P10] Factor = {ratio:.1f}x over {maze_dist_m:.2f} m | "
              f"Effective TVD = {tvd_m:.2f} m (NCRP-151 typical ~3.9-5.4 m)")
    return df


def generate_summary_figures(scenarios: dict[str, pd.DataFrame]) -> None:
    if "15 MV (Gantry 0)" not in scenarios:
        return

    df0 = scenarios["15 MV (Gantry 0)"]

    # Figure 1: 2D Spatial H*(10) Heatmap + P01-P11 Component Stacked Bar Chart
    map_csv = DOSE_DIR / "orci_room_15MV_g0_2d_map.csv"
    fig, axes = plt.subplots(1, 2, figsize=(14, 5.4))

    if map_csv.exists():
        mdf = pd.read_csv(map_csv)
        piv = mdf.pivot(index="y_cm", columns="x_cm", values="Hstar10_mSv_per_Gy")
        vals = np.where(piv.values > 0, np.log10(piv.values), np.nan)
        im = axes[0].imshow(
            vals,
            origin="lower",
            extent=[piv.columns.min(), piv.columns.max(), piv.index.min(), piv.index.max()],
            aspect="equal",
            cmap="inferno",
        )
        cbar = fig.colorbar(im, ax=axes[0], shrink=0.82)
        cbar.set_label(r"$\log_{10}(H^*(10)\ [\mathrm{mSv/Gy}])$")
        for _, r in df0.iterrows():
            axes[0].scatter(r["x_cm"], r["y_cm"], c="cyan", edgecolor="black", s=40, zorder=5)
            axes[0].text(r["x_cm"] + 12, r["y_cm"] + 12, r["pos_id"], color="white", fontsize=7.5, weight="bold")
        axes[0].set_xlabel("x [cm] (Maze on left, Primary Wall on right)")
        axes[0].set_ylabel("y [cm] (Maze Door at bottom-left)")
        axes[0].set_title("ORCI Bunker 2D Ambient Dose Equivalent Map (15 MV, Gantry 0 deg)")

    # Right panel: Direct vs. Room-Scattered vs. Thermal H*(10) at P01-P11
    x = np.arange(len(df0))
    axes[1].bar(x, df0["Hstar10_direct_mSv_per_Gy"], label="Direct", color="#d62828")
    axes[1].bar(
        x, df0["Hstar10_scattered_mSv_per_Gy"],
        bottom=df0["Hstar10_direct_mSv_per_Gy"], label="Room-Scattered (Fast/Epi)", color="#f77f00"
    )
    axes[1].bar(
        x, df0["Hstar10_thermal_mSv_per_Gy"],
        bottom=df0["Hstar10_direct_mSv_per_Gy"] + df0["Hstar10_scattered_mSv_per_Gy"],
        label="Thermal (<0.5 eV)", color="#0077b6"
    )
    axes[1].set_yscale("log")
    axes[1].set_xticks(x)
    axes[1].set_xticklabels(df0["pos_id"], rotation=0)
    axes[1].set_ylabel(r"Ambient Dose Equivalent $H^*(10)$ [mSv / Gy]")
    axes[1].set_title("Spatial Neutron Dose Equivalent by Component (P01-P11)")
    axes[1].grid(True, axis="y", which="both", alpha=0.3)
    axes[1].legend(fontsize=8.5)

    plt.tight_layout()
    out1 = DOSE_DIR / "orci_spatial_dosimetry_overview.png"
    plt.savefig(out1, dpi=180)
    plt.close(fig)
    print(f"\n[Saved] {out1}")

    # Figure 2: Lethargy Spectra at P02 (Isocentre), P04 (Wall), P08 (Inner Maze), P10 (Door)
    spec_csv = DOSE_DIR / "orci_room_15MV_g0_spectra.csv"
    if spec_csv.exists():
        sdf = pd.read_csv(spec_csv)
        dlnE = np.log(sdf["E_high_MeV"] / sdf["E_low_MeV"])
        fig2, ax = plt.subplots(figsize=(8.5, 4.8))
        for pid, lbl in [
            ("P02", "P02 Isocentre (Fast Peak)"),
            ("P04", "P04 Near Primary Wall"),
            ("P08", "P08 Inner Maze"),
            ("P10", "P10 Maze Door (Thermalized)"),
        ]:
            col = f"{pid}_phi_per_Gy"
            if col in sdf.columns:
                y = sdf[col].values / dlnE.values
                ax.step(sdf["E_mid_MeV"], np.where(y > 0, y, np.nan), where="mid", label=lbl)
        ax.set_xscale("log")
        ax.set_yscale("log")
        ax.set_xlabel("Neutron Energy E [MeV]")
        ax.set_ylabel(r"Lethargy Fluence  $E\,d\Phi/dE$  [$\mathrm{n/cm^2/Gy}$]")
        ax.set_title("Spatial Neutron Energy Spectra Across ORCI Bunker & Maze (15 MV)")
        ax.grid(True, which="both", alpha=0.3)
        ax.legend()
        plt.tight_layout()
        out2 = DOSE_DIR / "orci_spatial_lethargy_spectra.png"
        plt.savefig(out2, dpi=180)
        plt.close(fig2)
        print(f"[Saved] {out2}")


def main() -> None:
    room_cfg = load_room_config()
    cases = [
        ("15 MV (Gantry 0)",         "orci_room_15MV_g0"),
        ("15 MV (Gantry 90 -> Maze)","orci_room_15MV_g90"),
        ("15 MV (Concrete 2.0% H)",  "orci_room_15MV_H2pct"),
        ("10 MV (Gantry 0)",         "orci_room_10MV_g0"),
    ]
    loaded: dict[str, pd.DataFrame] = {}
    for name, pref in cases:
        df = analyze_scenario(name, pref, room_cfg)
        if df is not None:
            loaded[name] = df

    # NCRP-151 / McCall analytical cross-check at P04 (r ~ 2.93 m from head)
    s15_json = ROOT / "output" / "neutron_spectra" / "vitalbeam_15MV_summary.json"
    if s15_json.exists() and "15 MV (Gantry 0)" in loaded:
        with open(s15_json, "r", encoding="utf-8") as fh:
            s15 = json.load(fh)
        Qn = s15["normalized_Qn_n_per_Gy"]
        # Vault interior surface area S = 2*(7*6.2 + 7*3 + 6.2*3) m^2 = 166.0 m^2 = 1.66e6 cm^2
        S_cm2 = 2.0 * (700 * 620 + 700 * 300 + 620 * 300)
        bench = mcginley_ncrp151_vault_fluence(Qn, r_cm=293.0, S_cm2=S_cm2)
        mc_p04 = float(loaded["15 MV (Gantry 0)"].set_index("pos_id").loc["P04", "phi_total_per_Gy"])
        diff_pct = 100.0 * abs(mc_p04 - bench["total"]) / bench["total"]
        print("\n=== Phase 9 Computational Benchmark (NCRP-151 / McCall @ P04) ===")
        print(f"  Stage A Q_n               : {Qn:.3e} n/Gy")
        print(f"  NCRP-151 Analytical Phi   : {bench['total']:.3e} n/cm^2/Gy "
              f"(Dir={bench['direct']:.2e}, Scat={bench['scattered']:.2e}, Th={bench['thermal']:.2e})")
        print(f"  Geant4 ORCI Room Phi(P04) : {mc_p04:.3e} n/cm^2/Gy (Diff = {diff_pct:.1f}%)")

    generate_summary_figures(loaded)


if __name__ == "__main__":
    main()
