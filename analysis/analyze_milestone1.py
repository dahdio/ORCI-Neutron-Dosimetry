"""
Milestone 1 Verification & Photoneutron Analysis for ORCI Varian VitalBeam.
Reads Geant4 MT CSV ntuples + summary JSONs for 15 MV, 10 MV, and 6 MV (control).
"""

from __future__ import annotations
import csv
import glob
import json
from pathlib import Path
from typing import Dict, List, Tuple

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "output" / "neutron_spectra"

COMP_NAMES = {
    0: "Target_W",
    1: "Target_Cu",
    2: "PrimaryCollimator_W",
    3: "FlatteningFilter_Cu",
    4: "SecondaryJaws_W",
    5: "HeadShielding_Pb",
    6: "Other",
}


def load_ge4_ntuple_csv(prefix: str, ntuple_name: str) -> List[List[float]]:
    """Loads single or multi-thread (_t0, _t1, ...) Geant4 CSV ntuple files."""
    pattern = str(OUT_DIR / f"{prefix}_nt_{ntuple_name}*.csv")
    rows: List[List[float]] = []
    for fpath in sorted(glob.glob(pattern)):
        with open(fpath, "r", encoding="utf-8") as fh:
            reader = csv.reader(fh)
            for row in reader:
                if not row or row[0].startswith("#"):
                    continue
                rows.append([float(x) for x in row])
    return rows


def weighted_mean(values: List[float], weights: List[float]) -> float:
    wsum = sum(weights)
    if wsum <= 0.0:
        return 0.0
    return sum(v * w for v, w in zip(values, weights)) / wsum


def summarize_case(label: str, prefix: str) -> Tuple[Dict, List[List[float]], List[List[float]]]:
    summary_path = OUT_DIR / f"{prefix}_summary.json"
    if not summary_path.exists():
        raise FileNotFoundError(f"Missing summary file: {summary_path}")

    with open(summary_path, "r", encoding="utf-8") as fh:
        summary = json.load(fh)

    births = load_ge4_ntuple_csv(prefix, "photoneutron_births")
    leaks = load_ge4_ntuple_csv(prefix, "leakage_neutrons")

    born_e = [r[7] for r in births]
    born_w = [r[8] for r in births]
    leak_e = [r[7] for r in leaks]
    leak_w = [r[8] for r in leaks]

    print(f"\n=== {label} ({prefix}) ===")
    print(f"  Primary electrons (N)     : {summary['n_primary_electrons']:,}")
    print(f"  PhotoNuclear bias factor  : {summary['photo_nuclear_bias_factor']:.1f}")
    print(f"  Photoneutrons born (raw)  : {summary['photoneutrons_born_raw']:,}")
    print(f"  Photoneutrons born (wt)   : {summary['photoneutrons_born_weighted']:.4e}")
    print(f"  Source strength Q_n [n/e-]: {summary['source_strength_Qn_n_per_e']:.4e}")
    print(f"  Mean birth energy  [MeV]  : {weighted_mean(born_e, born_w):.3f}")
    print(f"  Neutrons leaked (raw)     : {summary['neutrons_leaked_raw']:,}")
    print(f"  Leakage fraction          : {100.0 * summary['leakage_fraction']:.1f}%")
    print(f"  Mean leakage energy [MeV] : {weighted_mean(leak_e, leak_w):.3f}")
    print(f"  Iso dose D_gamma [Gy/e-]  : {summary['iso_photon_dose_Gy_per_e']:.4e}")
    print(f"  Normalized yield [n/Gy]   : {summary['normalized_Qn_n_per_Gy']:.4e}")

    comp_yields = summary["component_yields_weighted"]
    tot = summary["photoneutrons_born_weighted"]
    if tot > 0:
        print("  Component contributions:")
        for cname, val in sorted(comp_yields.items(), key=lambda kv: kv[1], reverse=True):
            if val > 0:
                print(f"    {cname:<22s}: {100.0 * val / tot:5.1f}%  ({val:.3e})")

    return summary, births, leaks


def try_plot(results: Dict[str, Tuple[Dict, List[List[float]], List[List[float]]]]) -> None:
    try:
        import numpy as np
        import matplotlib.pyplot as plt
        from icrp74 import h_star_10
    except ImportError:
        print("\n[Info] Install numpy + matplotlib (pip install -r requirements.txt) to generate spectra PNG plots.")
        return

    fig, axes = plt.subplots(1, 2, figsize=(12, 4.8))
    bins = np.logspace(-7, 1.2, 55)
    mids = np.sqrt(bins[:-1] * bins[1:])

    for label, (summary, births, leaks) in results.items():
        if not births:
            continue
        be = np.array([r[7] for r in births])
        bw = np.array([r[8] for r in births]) / summary["n_primary_electrons"]
        hist_b, _ = np.histogram(be, bins=bins, weights=bw)
        dlnE = np.log(bins[1:] / bins[:-1])
        axes[0].step(mids, hist_b / dlnE, where="mid", label=f"{label} Born")

        if leaks:
            le = np.array([r[7] for r in leaks])
            lw = np.array([r[8] for r in leaks]) / summary["n_primary_electrons"]
            hist_l, _ = np.histogram(le, bins=bins, weights=lw)
            axes[0].step(mids, hist_l / dlnE, where="mid", linestyle="--", label=f"{label} Leaked")

            mean_h = float(np.sum(lw * h_star_10(le)) / np.sum(lw))
            print(f"  [{label}] Fluence-averaged ICRP 74 h*(10) at leakage shell: {mean_h:.1f} pSv*cm^2")

    axes[0].set_xscale("log")
    axes[0].set_yscale("log")
    axes[0].set_xlabel("Neutron Kinetic Energy E [MeV]")
    axes[0].set_ylabel("Lethargy Yield  E dY/dE  [n / e-]")
    axes[0].set_title("ORCI VitalBeam Photoneutron Birth vs. Leakage Spectra")
    axes[0].grid(True, which="both", alpha=0.3)
    axes[0].legend(fontsize=8)

    # Right panel: 15 MV component breakdown bar chart
    if "15 MV" in results and results["15 MV"][0]["photoneutrons_born_weighted"] > 0:
        s15 = results["15 MV"][0]
        tot = s15["photoneutrons_born_weighted"]
        items = [(k, 100.0 * v / tot) for k, v in s15["component_yields_weighted"].items() if v > 0]
        items.sort(key=lambda kv: kv[1], reverse=True)
        axes[1].barh([k for k, _ in items], [v for _, v in items], color="#2a6f97")
        axes[1].invert_yaxis()
        axes[1].set_xlabel("Share of Photoneutron Production [%]")
        axes[1].set_title("15 MV Head Component Neutron Contributions")
        axes[1].grid(True, axis="x", alpha=0.3)

    plt.tight_layout()
    out_png = OUT_DIR / "milestone1_photoneutron_summary.png"
    plt.savefig(out_png, dpi=180)
    print(f"\n[Saved] Plot written to: {out_png}")


def main() -> None:
    cases = [
        ("15 MV", "vitalbeam_15MV"),
        ("10 MV", "vitalbeam_10MV"),
        ("6 MV Control", "vitalbeam_06MV_control"),
    ]
    results = {}
    for label, prefix in cases:
        if (OUT_DIR / f"{prefix}_summary.json").exists():
            results[label] = summarize_case(label, prefix)

    if "6 MV Control" in results:
        n6 = results["6 MV Control"][0]["photoneutrons_born_raw"]
        status = "PASS (0 photoneutrons below ~7.4 MeV W threshold)" if n6 == 0 else f"CHECK (got {n6})"
        print(f"\n[Negative Control Check] 6 MV -> {status}")

    try_plot(results)


if __name__ == "__main__":
    main()
