---
title: ORCI Neutron Dosimetry Lab
emoji: ☢️
colorFrom: green
colorTo: gray
sdk: docker
app_port: 7860
short_description: Geant4 Monte Carlo Spatial Neutron Dosimetry API for ORCI LINAC
---

# ORCI-Neutron-Dosimetry

**Investigation of Spatial Neutron Dosimetry at the Ocean Road Cancer Institute (ORCI) LINAC Treatment Room Using Monte Carlo Simulation**

This is a very specific final year project for *Ocean Road Cancer Institute (ORCI) in Dar es Salaam* - and it's not a theory project, it's a real safety problem inside their LINAC bunker.

### What it means in plain language

*ORCI has a LINAC - Linear Accelerator.* It's the machine that treats cancer by shooting high-energy X-rays (photons) at the tumor.

When that LINAC runs at high energy, *above 10 MV*, something unwanted happens:

The X-rays hit the heavy metal parts inside the machine head (tungsten, lead, steel) and knock out *neutrons*. These are called *photoneutrons*.

Neutrons are bad because:
1. They go everywhere - they don't stop at the tumor
2. They pass through normal concrete walls easier than X-rays
3. They give extra dose to the patient in healthy organs, to the staff, and to people outside the bunker

You cannot see them, you cannot measure them easily with a normal dosimeter.

*Spatial = Where in the room?*
Not just "how much neutron dose", but *where* is it high and where is it low?

- At the isocenter (where patient lies)?
- At the maze entrance?
- At the door?
- At the control console where the radiographer sits?
- Outside the bunker where waiting patients sit?

*Monte Carlo Simulation = Virtual experiment*
You can't put a student inside a running LINAC room with neutron detectors for a year. And ORCI can't shut down treatment to test.

So you build the whole treatment room *on computer* - exact dimensions of ORCI bunker, wall thickness, maze shape, door material, LINAC head model - and you run millions of virtual particles using software like *MCNP, Geant4, FLUKA, EGSnrc, or PHITS* and see where neutrons go.

### What is it aiming to solve for ORCI?

ORCI's LINAC room was built years ago. The professor wants to know:

1. *Is the current shielding enough for neutrons?* Is the door and maze actually stopping them?
2. *Are staff safe?* What is the neutron dose at the console and in the corridor?
3. *Are patients getting extra unwanted dose?* How much neutron dose goes to the whole body, not just tumor?
4. *Are there hot spots?* Corners, door gaps, maze exit where neutrons leak.

This is not to replace the machine - it's to prove the room is safe, or to recommend adding borated polyethylene, extra door shielding, or changing procedures.

### What is expected to be delivered?

For a final year project, the doctor/professor will expect this structure:

*1. Literature + ORCI site visit*
- Get the real bunker drawings from ORCI physics department - wall materials, thickness, maze length, door type, LINAC model (Varian / Elekta) and energy (6 MV, 10 MV, 15 MV / 18 MV)

*2. Model*
- Build the 3D geometry of ORCI LINAC room in Monte Carlo code
- Model the LINAC head, patient phantom (water phantom), and the room

*3. Simulation*
- Run simulations for different energies
- Calculate neutron fluence and ambient dose equivalent H*(10) at different points

*4. Results - Spatial Map*
- Dose map / contour plot of the room: isocenter, 1m, 2m, maze, door, console, outside
- Table: Neutron dose per Gy of photon dose at each location
- Graph: Neutron dose vs distance from isocenter

*5. Analysis + Recommendation*
- Compare to safe limits for staff (20 mSv/year) and public (1 mSv/year)
- If door is hot spot, recommend: add neutron shielding, limit time, change workflow
- Validation: compare your simulation to 1-2 real measurements if ORCI has a neutron detector (e.g., Bonner sphere or CR-39)

*6. Final deliverables*
- Thesis report (50-80 pages)
- Presentation + poster
- Simulation input files + results
- Recommendation letter for ORCI Medical Physics

In one sentence: *You are making a virtual map of invisible neutron radiation inside ORCI's cancer treatment room, to prove if the staff and patients are safe, without ever turning on the machine for an experiment.*

---

## Technical Platform & Scientific Workflow

A native **Windows 11 x64** **Geant4 11.5.0 MT (C++17)** Monte Carlo simulation platform coupled with a **FastAPI** scientific backend and an interactive **React + Vite + Tailwind + Three.js** dark glassmorphism web research laboratory.

1. **Stage A (LINAC Head Photoneutron Generation):**
   - Simulates 15 MV, 10 MV, and 6 MV (negative control) Varian VitalBeam electron beams striking the tungsten target, primary collimator, flattening filter, jaws, and head shielding.
   - Uses `QGSP_BIC_HP` + `G4EmStandardPhysics_option4` + exact weight-preserving `G4GenericBiasingPhysics` (`GB01`) on `photonNuclear` interactions.
   - Records phase-space neutron leakage spectra, birth vertex coordinates, effective sample size (ESS), and normalized source strength $Q_n$ [n/Gy].

2. **Stage B (ORCI Bunker, L-Maze & Multi-Organ Human Phantom Transport):**
   - Transports Stage A leakage neutrons through an ORCI concrete treatment room, L-shaped maze, and borated polyethylene + lead door (`G4ThermalNeutrons` $S(\alpha,\beta)$ thermal scattering kernels).
   - Supports three selectable patient geometry modes (`/orci/geometry/phantomMode`):
     - `anthro`: 10-volume overlap-free ICRP 110 anthropomorphic supine human phantom (Head/Brain, Neck, Torso, Left/Right Lungs, Spine Bone, Tumour Target at isocentre, Pelvis, Left/Right Legs) using `ORCI_SoftTissue_TS`, `ORCI_Lung_TS`, and `ORCI_Bone_TS`.
     - `slab`: Standard water calibration slab phantom.
     - `room_only`: Treatment room without a patient phantom.
   - Scores 11 room and maze positions (`P01` to `P11`) with dual inline **ICRP 74 $H^*(10)$** and **ICRU 95 $H^*$** conversion, orthogonal history (`Uncollided` vs `Room-Scattered`) and energy (`Thermal`, `Epithermal`, `Fast`) decomposition, true per-history statistical variance, `48 x 32 x 14` 3D volumetric grids, organ-level absorbed doses, and time-resolved Geant4 trajectories (`GetGlobalTime()` in ns).

3. **Analytical Benchmarking & Regulatory Screening:**
   - Computes NCRP Report No. 151 Eq. 2.16 at inner maze entrance (`P08`, tungsten $\beta = 0.85$ and lead $\beta = 1.00$), Wu-McGinley Eq. 2.17, and Kersey Eq. 2.18 at outer maze (`P10`).
   - Applies honest 95% Poisson upper bounds for unresolved zero-event locations and Tanzania Atomic Energy Commission (TAEC 2023 Second Schedule) screening.

## Web Research Laboratory (11 Dedicated Workspaces & 8 3D Spread Modes)

- `01 · Overview`: Immersive 3D ORCI treatment room hero with 8 selectable particle spread modes, KPI metrics, spatial dose profile, and 2D heatmap.
- `02 · Facility & Geometry`: Bunker dimensions, interactive 3D Patient Phantom anatomy inspector, material $S(\alpha,\beta)$ table, and `P01` to `P11` scoring coordinates.
- `03 · Simulation Setup`: Live Geant4 runner with energy, gantry angle, concrete hydrogen wt%, phantom mode, and precision tier controls.
- `04 · LINAC & Neutron Source`: Interactive 8-stage internal LINAC cutaway animation (electron gun, waveguide, 270 deg bending magnet, W target, FF/FFF toggle, jaws, MLC, photoneutrons) plus Stage A source yields.
- `05 · Neutron Transport`: Interactive 8-mode 3D spread explorer (Volumetric 3D Neutron Fog, Curved Flow Streamlines, Spherical Wavefront & Wall Echoes, 3D Nested Isosurface Shells, Gliding Slice Scanner, Capture-Gamma Fireworks, Whole-Body Patient Wash vs. X-Ray, and Straight-Line Geant4 Tracks).
- `06 · Spatial Results`: `P01` to `P11` tables, 2D fluence/dose maps, 3D volumetric cutaway with uncertainty masking, and 60-bin logarithmic neutron spectra.
- `07 · Dosimetry & Assessment`: Separate Radiation Protection (`P01` to `P11`, TAEC 2023) and Patient Organ Dosimetry (ICRP 110 organ doses) workspaces.
- `08 · Parametric Studies`: 4-gantry angle comparison (`0`, `90`, `180`, `270` deg), energy sweep (`15` vs `10` vs `6` MV), concrete hydrogen sensitivity, and Patient-Present vs Room-Only comparison.
- `09 · Validation & Uncertainty`: NCRP-151 / Wu-McGinley / Kersey benchmarking, phantom verification checks, and physical Bonner sphere / rem-counter measurement import.
- `10 · Run Manager & Console`: Verification milestones and live streaming Geant4 stdout log console.
- `11 · Reports & Data`: One-click Markdown scientific report export and raw CSV/JSON dataset downloads.

## Quick Start (Native Windows 11)

```powershell
# 1. Build Geant4 11.5.0 MT C++17 executable (Release x64)
.\scripts\build.ps1

# 2. Install Python backend dependencies
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt

# 3. Build React + Vite frontend
Push-Location frontend
npm install
npm run build
Pop-Location

# 4. Launch the ORCI Neutron Dosimetry Web Laboratory (Two Localhost Options)

# Option A: Production All-in-One Server (http://localhost:8000)
.\scripts\run_webapp.ps1 -OpenBrowser
# (Or run directly without the helper script:)
# .\.venv\Scripts\python.exe -m uvicorn backend.server:app --host 127.0.0.1 --port 8000
# Then open http://localhost:8000 in your browser.

# Option B: Web App Dev Localhost (Vite http://localhost:5173 + FastAPI http://localhost:8000)
# Terminal 1 (Backend API):
.\.venv\Scripts\python.exe -m uvicorn backend.server:app --host 127.0.0.1 --port 8000 --reload
# Terminal 2 (React + Three.js Localhost Dev Server with automatic /api proxy):
Push-Location frontend
npm run dev
# Then open http://localhost:5173 in your browser.
```

## Directory Structure

- `CMakeLists.txt`, `main.cc`: C++17 Geant4 entry point and CMake build configuration.
- `include/`, `src/`: Modular Geant4 geometry, materials, physics list, GB01 biasing, scorers, and actions.
- `macros/`: Geant4 control macros for Stage A, Stage B, geometry overlap checks, and OpenGL time-window visualization.
- `config/`: Facility baseline parameters, materials, and detector coordinates.
- `backend/`: FastAPI v2.0 server (`server.py`) for simulation execution, dosimetry analysis, analytical benchmarking, and exports.
- `frontend/`: React + Vite + Tailwind + Three.js dark glassmorphism web application.
- `analysis/`: Python scientific verification, ICRP 74 / ICRU 95 dosimetry, and plotting utilities.
- `scripts/`: Windows PowerShell scripts for building, running simulations, launching the web app, and recording Geant4 movies.
- `output/`: Pre-computed Geant4 Stage A phase-space and Stage B spatial dosimetry datasets.
