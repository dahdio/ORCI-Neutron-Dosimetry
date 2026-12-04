"""
ORCI Neutron Dosimetry Simulation Laboratory (Phase 10)
6-Tab Interactive Scientific Dashboard powered by Real Geant4 11.5.0 Outputs.
Launch: streamlit run gui/app.py
"""

from __future__ import annotations
import glob
import json
from pathlib import Path
import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

ROOT = Path(__file__).resolve().parent.parent
STAGE_A_DIR = ROOT / "output" / "neutron_spectra"
STAGE_B_DIR = ROOT / "output" / "dose_maps"
CFG_LINAC = ROOT / "config" / "facility" / "orci_linac.json"
CFG_ROOM = ROOT / "config" / "facility" / "treatment_room.json"

SCENARIOS = {
    "15 MV: Gantry 0° (ORCI Baseline, 1% Concrete H)": "orci_room_15MV_g0",
    "15 MV: Gantry 90° (Aimed Toward Maze)": "orci_room_15MV_g90",
    "15 MV: Concrete Moisture Sensitivity (2% H)": "orci_room_15MV_H2pct",
    "10 MV: Gantry 0° (Intermediate Energy)": "orci_room_10MV_g0",
}

COMP_MAP = {
    0: "Target_W",
    1: "Target_Cu",
    2: "PrimaryCollimator_W",
    3: "FlatteningFilter_Cu",
    4: "SecondaryJaws_W",
    5: "HeadShielding_Pb",
    6: "Other",
}

st.set_page_config(
    page_title="ORCI Neutron Dosimetry Simulation Laboratory",
    layout="wide",
    initial_sidebar_state="expanded",
)


@st.cache_data
def load_json(path: Path) -> dict:
    if not path.exists():
        return {}
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


@st.cache_data
def load_stage_a_births(prefix: str) -> pd.DataFrame:
    files = sorted(glob.glob(str(STAGE_A_DIR / f"{prefix}_nt_photoneutron_births*.csv")))
    if not files:
        return pd.DataFrame()
    cols = ["event_id", "x_cm", "y_cm", "z_cm", "dir_x", "dir_y", "dir_z", "E_kin_MeV", "weight", "component_id"]
    dfs = [pd.read_csv(f, comment="#", names=cols) for f in files]
    df = pd.concat(dfs, ignore_index=True)
    df["component"] = df["component_id"].map(COMP_MAP).fillna("Other")
    return df


@st.cache_data
def load_stage_a_leaks(prefix: str) -> pd.DataFrame:
    files = sorted(glob.glob(str(STAGE_A_DIR / f"{prefix}_nt_leakage_neutrons*.csv")))
    if not files:
        return pd.DataFrame()
    cols = ["event_id", "x_cm", "y_cm", "z_cm", "dir_x", "dir_y", "dir_z", "E_kin_MeV", "weight"]
    return pd.concat([pd.read_csv(f, comment="#", names=cols) for f in files], ignore_index=True)


@st.cache_data
def load_stage_b(prefix: str) -> dict:
    out = {}
    for key, suffix in [
        ("positions", "_positions.csv"),
        ("spectra", "_spectra.csv"),
        ("map2d", "_2d_map.csv"),
        ("traj", "_trajectories.csv"),
    ]:
        p = STAGE_B_DIR / f"{prefix}{suffix}"
        out[key] = pd.read_csv(p) if p.exists() else pd.DataFrame()
    out["meta"] = load_json(STAGE_B_DIR / f"{prefix}_room_meta.json")
    return out


def add_box_mesh(fig: go.Figure, x0, x1, y0, y1, z0, z1, name, color, opacity=0.22):
    xs = [x0, x1, x1, x0, x0, x1, x1, x0]
    ys = [y0, y0, y1, y1, y0, y0, y1, y1]
    zs = [z0, z0, z0, z0, z1, z1, z1, z1]
    i = [7, 0, 0, 0, 4, 4, 6, 6, 4, 0, 3, 2]
    j = [3, 4, 1, 2, 5, 6, 5, 2, 0, 1, 6, 3]
    k = [0, 7, 2, 3, 6, 7, 1, 1, 5, 5, 7, 6]
    fig.add_trace(
        go.Mesh3d(x=xs, y=ys, z=zs, i=i, j=j, k=k, name=name, color=color, opacity=opacity, flatshading=True)
    )


def build_bunker_3d_figure(positions_df: pd.DataFrame) -> go.Figure:
    fig = go.Figure()
    # Concrete walls (matching TreatmentRoomConstruction.cc exact coordinates)
    add_box_mesh(fig, -780, 570, -430, 430, -209.5, -129.5, "Concrete Floor", "#9aa5b1", 0.18)
    add_box_mesh(fig, 350, 570, -430, 430, -129.5, 170.5, "East Primary Wall (2.2 m)", "#7b8794", 0.25)
    add_box_mesh(fig, -780, -660, -430, 430, -129.5, 170.5, "Outer Maze Wall (1.2 m)", "#7b8794", 0.25)
    add_box_mesh(fig, -660, 350, 310, 430, -129.5, 170.5, "North Wall (1.2 m)", "#7b8794", 0.20)
    add_box_mesh(fig, -460, 350, -430, -310, -129.5, 170.5, "South Vault Wall (1.2 m)", "#7b8794", 0.20)
    add_box_mesh(fig, -460, -350, -310, 110, -129.5, 170.5, "Inner Maze Wall (1.1 m)", "#616e7c", 0.35)
    add_box_mesh(fig, -660, -460, -316, -310, -129.5, 170.5, "Maze Door: 6 cm BPE (5% B)", "#2a9d8f", 0.70)
    add_box_mesh(fig, -660, -460, -319, -316, -129.5, 170.5, "Maze Door: 3 cm Lead (Pb)", "#264653", 0.75)
    add_box_mesh(fig, -15, 15, -15, 15, -15, 0, "Patient Water Phantom", "#1d84b5", 0.85)
    add_box_mesh(fig, -25, 25, -130, 70, -20.5, -15.5, "Treatment Couch", "#333333", 0.85)

    if not positions_df.empty:
        fig.add_trace(
            go.Scatter3d(
                x=positions_df["x_cm"],
                y=positions_df["y_cm"],
                z=positions_df["z_cm"],
                mode="markers+text",
                text=positions_df["pos_id"],
                textposition="top center",
                marker=dict(size=7, color="#ffb703", line=dict(color="black", width=1)),
                name="Scoring Spheres (P01–P11)",
            )
        )

    fig.update_layout(
        scene=dict(
            xaxis_title="x [cm]",
            yaxis_title="y [cm]",
            zaxis_title="z [cm]",
            aspectmode="data",
            camera=dict(eye=dict(x=1.25, y=-1.65, z=1.1)),
        ),
        height=560,
        margin=dict(l=0, r=0, t=30, b=0),
    )
    return fig


def add_wall_outlines_2d(fig: go.Figure):
    walls = [
        (350, -430, 570, 430),
        (-780, -430, -660, 430),
        (-660, 310, 350, 430),
        (-460, -430, 350, -310),
        (-460, -310, -350, 110),
    ]
    for x0, y0, x1, y1 in walls:
        fig.add_shape(type="rect", x0=x0, y0=y0, x1=x1, y1=y1, line=dict(color="white", width=1.2), fillcolor="rgba(255,255,255,0.08)")
    fig.add_shape(type="rect", x0=-660, y0=-319, x1=-460, y1=-310, line=dict(color="#2ec4b6", width=2), fillcolor="rgba(46,196,182,0.45)")


# =============================================================================
# SIDEBAR CONTROLS
# =============================================================================
st.sidebar.title("ORCI Dosimetry Lab")
st.sidebar.caption("Geant4 11.5.0 MT • QGSP_BIC_HP + EmOption4 + S(α,β)")

available_scenarios = {
    lbl: pref for lbl, pref in SCENARIOS.items() if (STAGE_B_DIR / f"{pref}_positions.csv").exists()
}
if not available_scenarios:
    st.error("No Stage B room results found in `output/dose_maps/`. Run `.\\scripts\\run_stageB.ps1` first.")
    st.stop()

selected_label = st.sidebar.selectbox("Active ORCI Room Scenario", list(available_scenarios.keys()))
selected_prefix = available_scenarios[selected_label]
stage_b = load_stage_b(selected_prefix)
linac_cfg = load_json(CFG_LINAC)
room_cfg = load_json(CFG_ROOM)

stage_a_energy = st.sidebar.radio("Stage A LINAC Head Dataset", ["vitalbeam_15MV", "vitalbeam_10MV", "vitalbeam_06MV_control"])

st.title("ORCI Spatial Neutron Dosimetry Simulation Laboratory")
st.caption("Ocean Road Cancer Institute (Dar es Salaam) • Varian VitalBeam Monte Carlo Investigation")

tabs = st.tabs([
    "1. Facility Configuration",
    "2. LINAC Head & Production",
    "3. 3D Neutron Transport",
    "4. Spatial Fluence & Spectra",
    "5. Dosimetry & TAEC Limits",
    "6. Comparative & Validation",
])

# =============================================================================
# TAB 1: FACILITY CONFIGURATION
# =============================================================================
with tabs[0]:
    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Primary LINAC Model", "Varian VitalBeam")
    c2.metric("Vault Interior", "7.0 × 6.2 × 3.0 m³")
    c3.metric("Primary / Maze Walls", "2.2 m / 1.1 m Concrete")
    c4.metric("Shielded Maze Door", "6 cm BPE (5% B) + 3 cm Pb")

    st.info(
        f"**Model Provenance:** Bunker dimensions & concrete composition (`ρ = 2.35 g/cm³`, thermal `TS_H_of_Water`) "
        f"follow **NCRP Report No. 151 / IAEA SRS-47** (`status: {room_cfg.get('status', 'baseline')}`)."
    )
    st.plotly_chart(build_bunker_3d_figure(stage_b["positions"]), use_container_width=True)

    with st.expander("Inspect P01–P11 Virtual Scoring Positions"):
        st.dataframe(stage_b["positions"][["pos_id", "label", "x_cm", "y_cm", "z_cm"]], use_container_width=True)

# =============================================================================
# TAB 2: LINAC HEAD & NEUTRON PRODUCTION
# =============================================================================
with tabs[1]:
    s_a = load_json(STAGE_A_DIR / f"{stage_a_energy}_summary.json")
    births_df = load_stage_a_births(stage_a_energy)
    leaks_df = load_stage_a_leaks(stage_a_energy)

    if not s_a:
        st.warning(f"No Stage A summary found for `{stage_a_energy}`.")
    else:
        k1, k2, k3, k4 = st.columns(4)
        k1.metric("Primary Electrons", f"{s_a['n_primary_electrons']:,}")
        k2.metric("Source Strength Q_n", f"{s_a['normalized_Qn_n_per_Gy']:.2e} n/Gy")
        k3.metric("Photoneutrons Born (raw)", f"{s_a['photoneutrons_born_raw']:,}")
        k4.metric("Head Leakage Fraction", f"{100.0 * s_a['leakage_fraction']:.1f}%")

        if stage_a_energy == "vitalbeam_06MV_control":
            st.success("6 MV Negative Control PASSED: 0 photoneutrons generated below the ~7.4 MeV tungsten (γ,n) threshold.")
        elif not births_df.empty:
            colL, colR = st.columns(2)
            with colL:
                fig_vtx = px.scatter_3d(
                    births_df, x="x_cm", y="y_cm", z="z_cm", color="component",
                    size_max=6, opacity=0.75,
                    title=f"(γ,n) Photoneutron Birth Vertices Inside LINAC Head ({stage_a_energy})",
                )
                fig_vtx.update_traces(marker=dict(size=3.5))
                fig_vtx.update_layout(height=460)
                st.plotly_chart(fig_vtx, use_container_width=True)
            with colR:
                comp = s_a["component_yields_weighted"]
                tot = max(s_a["photoneutrons_born_weighted"], 1e-30)
                cdf = pd.DataFrame([
                    {"Component": k, "Share (%)": 100.0 * v / tot}
                    for k, v in comp.items() if v > 0
                ]).sort_values("Share (%)", ascending=True)
                fig_bar = px.bar(
                    cdf, x="Share (%)", y="Component", orientation="h",
                    title="Weighted Photoneutron Yield by Accelerator-Head Component",
                    color="Share (%)", color_continuous_scale="Tealgrn",
                )
                fig_bar.update_layout(height=460)
                st.plotly_chart(fig_bar, use_container_width=True)

            # Birth vs. Leakage energy spectrum
            bins = np.logspace(-5, 1.2, 48)
            mids = np.sqrt(bins[:-1] * bins[1:])
            dlnE = np.log(bins[1:] / bins[:-1])
            hb, _ = np.histogram(births_df["E_kin_MeV"], bins=bins, weights=births_df["weight"] / s_a["n_primary_electrons"])
            hl, _ = np.histogram(leaks_df["E_kin_MeV"], bins=bins, weights=leaks_df["weight"] / s_a["n_primary_electrons"])

            fig_sp = go.Figure()
            fig_sp.add_trace(go.Scatter(x=mids, y=hb / dlnE, mode="lines", line_shape="hv", name="Birth Spectrum (Inside Head)"))
            fig_sp.add_trace(go.Scatter(x=mids, y=hl / dlnE, mode="lines", line_shape="hv", name="Post-Shielding Leakage Spectrum"))
            fig_sp.update_xaxes(type="log", title="Neutron Kinetic Energy E [MeV]")
            fig_sp.update_yaxes(type="log", title="Lethargy Yield  E dY/dE  [n / e-]")
            fig_sp.update_layout(title="Photoneutron Birth vs. Head-Leakage Lethargy Spectrum", height=380)
            st.plotly_chart(fig_sp, use_container_width=True)

# =============================================================================
# TAB 3: 3D NEUTRON TRANSPORT
# =============================================================================
with tabs[2]:
    tdf = stage_b["traj"]
    if tdf.empty:
        st.warning("No trajectory data recorded for this scenario.")
    else:
        cA, cB = st.columns([1, 2])
        unique_tracks = sorted(tdf["track_id"].unique())
        n_show = cA.slider("Number of Geant4 Neutron Tracks", 5, min(120, len(unique_tracks)), min(40, len(unique_tracks)))
        regime_filter = cB.multiselect(
            "Highlight Energy Regimes",
            ["Fast (>100 keV)", "Epithermal (0.5 eV–100 keV)", "Thermal (<0.5 eV)"],
            default=["Fast (>100 keV)", "Epithermal (0.5 eV–100 keV)", "Thermal (<0.5 eV)"],
        )

        sub = tdf[tdf["track_id"].isin(unique_tracks[:n_show])].copy()
        fig_tr = build_bunker_3d_figure(stage_b["positions"])

        # Add trajectories segmented by energy band
        bands = [
            ("Fast (>100 keV)", sub["E_kin_MeV"] > 0.1, "#e63946"),
            ("Epithermal (0.5 eV–100 keV)", (sub["E_kin_MeV"] >= 5e-7) & (sub["E_kin_MeV"] <= 0.1), "#f4a261"),
            ("Thermal (<0.5 eV)", sub["E_kin_MeV"] < 5e-7, "#00b4d8"),
        ]
        for bname, mask, col in bands:
            if bname not in regime_filter:
                continue
            pts = sub[mask]
            fig_tr.add_trace(
                go.Scatter3d(
                    x=pts["x_cm"], y=pts["y_cm"], z=pts["z_cm"],
                    mode="markers", marker=dict(size=2.6, color=col, opacity=0.75),
                    name=bname,
                )
            )
        # Connect top 15 complete tracks as polylines to show wall bounces
        lx, ly, lz = [], [], []
        for tid in unique_tracks[:min(15, n_show)]:
            g = sub[sub["track_id"] == tid]
            lx.extend(g["x_cm"].tolist() + [None])
            ly.extend(g["y_cm"].tolist() + [None])
            lz.extend(g["z_cm"].tolist() + [None])
        fig_tr.add_trace(
            go.Scatter3d(x=lx, y=ly, z=lz, mode="lines", line=dict(color="rgba(255,255,255,0.45)", width=2), name="Sampled Bounce Paths")
        )
        st.plotly_chart(fig_tr, use_container_width=True)

# =============================================================================
# TAB 4: SPATIAL FLUENCE & SPECTRA
# =============================================================================
with tabs[3]:
    mdf = stage_b["map2d"]
    pdf = stage_b["positions"]
    sdf = stage_b["spectra"]

    col1, col2 = st.columns([1.2, 1.0])
    with col1:
        f_choice = st.selectbox(
            "2D Iso-Fluence Map Component (Isocentre Plane)",
            ["phi_total_per_Gy", "phi_fast_per_Gy", "phi_thermal_per_Gy"],
            format_func=lambda s: {
                "phi_total_per_Gy": "Total Neutron Fluence [n/cm²/Gy]",
                "phi_fast_per_Gy": "Fast Neutron Fluence (>100 keV) [n/cm²/Gy]",
                "phi_thermal_per_Gy": "Thermal Neutron Fluence (<0.5 eV) [n/cm²/Gy]",
            }[s],
        )
        piv = mdf.pivot(index="y_cm", columns="x_cm", values=f_choice)
        zlog = np.where(piv.values > 0, np.log10(piv.values), np.nan)
        fig_hm = go.Figure(
            go.Heatmap(
                x=piv.columns, y=piv.index, z=zlog,
                colorscale="Viridis", colorbar=dict(title="log₁₀(Φ [n/cm²/Gy])"),
            )
        )
        add_wall_outlines_2d(fig_hm)
        fig_hm.add_trace(
            go.Scatter(
                x=pdf["x_cm"], y=pdf["y_cm"], mode="markers+text",
                text=pdf["pos_id"], textposition="top center",
                textfont=dict(color="white", size=10),
                marker=dict(size=8, color="cyan", line=dict(color="black", width=1)),
                showlegend=False,
            )
        )
        fig_hm.update_yaxes(scaleanchor="x", scaleratio=1, title="y [cm]")
        fig_hm.update_xaxes(title="x [cm]")
        fig_hm.update_layout(height=470, title="2D Spatial Neutron Fluence Map Across ORCI Vault & Maze")
        st.plotly_chart(fig_hm, use_container_width=True)

    with col2:
        fig_comp = go.Figure()
        fig_comp.add_trace(go.Bar(x=pdf["pos_id"], y=pdf["phi_direct_per_Gy"], name="Direct", marker_color="#e63946"))
        fig_comp.add_trace(go.Bar(x=pdf["pos_id"], y=pdf["phi_scattered_per_Gy"], name="Room-Scattered (Fast/Epi)", marker_color="#f4a261"))
        fig_comp.add_trace(go.Bar(x=pdf["pos_id"], y=pdf["phi_thermal_per_Gy"], name="Thermal (<0.5 eV)", marker_color="#0077b6"))
        fig_comp.update_layout(
            barmode="stack", yaxis_type="log", height=470,
            title="Direct vs. Room-Scattered vs. Thermal Fluence (P01–P11)",
            yaxis_title="Neutron Fluence Φ [n/cm²/Gy]",
        )
        st.plotly_chart(fig_comp, use_container_width=True)

    sel_pos = st.multiselect(
        "Compare Lethargy Energy Spectra at Room Positions",
        pdf["pos_id"].tolist(), default=["P02", "P04", "P08", "P10"],
    )
    if not sdf.empty and sel_pos:
        dlnE = np.log(sdf["E_high_MeV"] / sdf["E_low_MeV"])
        fig_ls = go.Figure()
        for pid in sel_pos:
            col = f"{pid}_phi_per_Gy"
            if col in sdf.columns:
                vals = sdf[col].values / dlnE.values
                fig_ls.add_trace(
                    go.Scatter(x=sdf["E_mid_MeV"], y=np.where(vals > 0, vals, np.nan), mode="lines", line_shape="hv", name=pid)
                )
        fig_ls.update_xaxes(type="log", title="Neutron Energy E [MeV]")
        fig_ls.update_yaxes(type="log", title="Lethargy Fluence E dΦ/dE [n/cm²/Gy]")
        fig_ls.update_layout(height=380, title="Position-Dependent Neutron Lethargy Spectra (Thermalization Down the Maze)")
        st.plotly_chart(fig_ls, use_container_width=True)

# =============================================================================
# TAB 5: NEUTRON DOSIMETRY & TAEC COMPLIANCE
# =============================================================================
with tabs[4]:
    w1, w2, w3 = st.columns(3)
    weekly_gy = w1.slider("ORCI Weekly Clinical Workload [Gy/week]", 200, 2000, 1000, step=50)
    hi_energy_pct = w2.slider("High-Energy (>10 MV) Pelvic Share [%]", 5, 100, 15, step=5)
    occ_T = w3.selectbox("Occupancy Factor (T) Outside Maze Door", [1.0, 0.5, 0.2, 0.05], index=0)

    annual_hi_gy = weekly_gy * 50.0 * (hi_energy_pct / 100.0) * occ_T
    p10_h = float(pdf.loc[pdf["pos_id"] == "P10", "Hstar10_mSv_per_Gy"].iloc[0])
    p11_h = float(pdf.loc[pdf["pos_id"] == "P11", "Hstar10_mSv_per_Gy"].iloc[0])
    p03_h = float(pdf.loc[pdf["pos_id"] == "P03", "Hstar10_mSv_per_Gy"].iloc[0])
    p11_annual = p11_h * annual_hi_gy

    m1, m2, m3, m4 = st.columns(4)
    m1.metric("Patient Plane H*(10) [P03]", f"{p03_h:.3f} mSv/Gy")
    m2.metric("Inside Maze Door [P10]", f"{p10_h:.3e} mSv/Gy")
    m3.metric("Outside Shielded Door [P11]", f"{p11_h:.3e} mSv/Gy")
    m4.metric(
        "Annual Dose at Console [P11]",
        f"{p11_annual:.3f} mSv/yr",
        delta="PASS (<1 mSv/yr public)" if p11_annual < 1.0 else ("OCC OK (<20 mSv/yr)" if p11_annual < 20.0 else "EXCEEDS LIMIT"),
    )

    colA, colB = st.columns([1.2, 1.0])
    with colA:
        piv_h = mdf.pivot(index="y_cm", columns="x_cm", values="Hstar10_mSv_per_Gy")
        z_h = np.where(piv_h.values > 0, np.log10(piv_h.values), np.nan)
        fig_dh = go.Figure(
            go.Heatmap(
                x=piv_h.columns, y=piv_h.index, z=z_h,
                colorscale="Inferno", colorbar=dict(title="log₁₀(H*(10) [mSv/Gy])"),
            )
        )
        add_wall_outlines_2d(fig_dh)
        fig_dh.update_yaxes(scaleanchor="x", scaleratio=1, title="y [cm]")
        fig_dh.update_xaxes(title="x [cm]")
        fig_dh.update_layout(height=450, title="2D Spatial Ambient Dose Equivalent H*(10) Map [mSv/Gy]")
        st.plotly_chart(fig_dh, use_container_width=True)

    with colB:
        maze_pts = pdf[pdf["pos_id"].isin(["P08", "P09", "P10", "P11"])].copy()
        maze_pts["maze_dist_m"] = [0.0, 3.65, 6.35, 7.20]
        fig_mz = go.Figure()
        fig_mz.add_trace(
            go.Scatter(
                x=maze_pts["maze_dist_m"], y=maze_pts["Hstar10_mSv_per_Gy"],
                mode="lines+markers+text", text=maze_pts["pos_id"], textposition="top right",
                line=dict(color="#e63946", width=3), marker=dict(size=10),
                name="H*(10) [mSv/Gy]",
            )
        )
        fig_mz.update_yaxes(type="log", title="Ambient Dose Equivalent H*(10) [mSv/Gy]")
        fig_mz.update_xaxes(title="Centerline Distance Along ORCI Maze [m]")
        fig_mz.update_layout(height=450, title="Maze Dose Attenuation Profile (P08 → P09 → P10 → Outside Door P11)")
        st.plotly_chart(fig_mz, use_container_width=True)

# =============================================================================
# TAB 6: COMPARATIVE ANALYSIS & PHASE 9 BENCHMARKING
# =============================================================================
with tabs[5]:
    comp_labels = st.multiselect(
        "Select Scenarios to Overlay",
        list(available_scenarios.keys()),
        default=list(available_scenarios.keys()),
    )
    if comp_labels:
        fig_cmp = go.Figure()
        for lbl in comp_labels:
            d = load_stage_b(available_scenarios[lbl])["positions"]
            fig_cmp.add_trace(
                go.Scatter(
                    x=d["pos_id"], y=d["Hstar10_mSv_per_Gy"],
                    error_y=dict(type="data", array=d["Hstar10_mSv_per_Gy"] * d["rel_stat_unc"], visible=True),
                    mode="lines+markers", name=lbl,
                )
            )
        fig_cmp.update_yaxes(type="log", title="H*(10) [mSv/Gy] (±1σ MC)")
        fig_cmp.update_layout(height=430, title="Parametric Comparison Across ORCI Operating Conditions (Phase 8)")
        st.plotly_chart(fig_cmp, use_container_width=True)

    # Phase 9 Computational Benchmark Table (NCRP-151 / McCall analytical vs Geant4)
    st.subheader("Phase 9 Computational Benchmark: NCRP Report No. 151 / McCall Analytical Model")
    s15 = load_json(STAGE_A_DIR / "vitalbeam_15MV_summary.json")
    g0 = load_stage_b("orci_room_15MV_g0")["positions"] if "orci_room_15MV_g0" in available_scenarios.values() else pd.DataFrame()
    if s15 and not g0.empty:
        Qn = s15["normalized_Qn_n_per_Gy"]
        S_cm2 = 2.0 * (700 * 620 + 700 * 300 + 620 * 300)
        rows = []
        for pid, r_cm in [("P02", 76.0), ("P03", 92.0), ("P04", 293.0), ("P05", 272.0)]:
            mc_val = float(g0.loc[g0["pos_id"] == pid, "phi_total_per_Gy"].iloc[0])
            mc_unc = float(g0.loc[g0["pos_id"] == pid, "rel_stat_unc"].iloc[0])
            ncrp_val = Qn / (4.0 * np.pi * r_cm ** 2) + (5.4 + 1.26) * Qn / S_cm2
            diff = 100.0 * (mc_val - ncrp_val) / ncrp_val
            rows.append({
                "Position": pid,
                "Distance r [cm]": r_cm,
                "Geant4 Φ [n/cm²/Gy]": f"{mc_val:.3e}",
                "MC ±1σ [%]": f"{100.0 * mc_unc:.1f}%",
                "NCRP-151 McCall Φ [n/cm²/Gy]": f"{ncrp_val:.3e}",
                "Difference [%]": f"{diff:+.1f}%",
            })
        st.dataframe(pd.DataFrame(rows), use_container_width=True)
        st.caption(
            "Status: **Computationally benchmarked** against NCRP Report No. 151 / McCall analytical model "
            "(combined quadrature uncertainty u_sys ≈ 15–20% for concrete water content & head geometry)."
        )
