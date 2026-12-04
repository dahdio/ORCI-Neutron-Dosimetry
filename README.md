# ORCI-Neutron-Dosimetry

**Investigation of Spatial Neutron Dosimetry at the Ocean Road Cancer Institute (ORCI) LINAC Treatment Room Using Monte Carlo Simulation**

A native **Windows 11 x64** **Geant4 11.5.0 MT (C++17)** Monte Carlo simulation platform coupled with a **FastAPI** scientific backend and an interactive **React + Vite + Tailwind + Three.js** dark glassmorphism web research laboratory.

## Scientific Workflow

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
   - Scores 11 room and maze positions (`P01` to `P11`) with dual inline **ICRP 74 $H^*(10)$** and **ICRU 95 $H^*$** conversion, orthogonal history (`Uncollided` vs `Room-Scattered`) and energy (`Thermal`, `Epithermal`, `Fast`) decomposition, true per-history statistical variance, `48 x 32 x 14` 3D volumetric voxel grids, organ-level absorbed doses, and time-resolved Geant4 trajectories (`GetGlobalTime()` in ns).

3. **Analytical Benchmarking & Regulatory Screening:**
   - Computes NCRP Report No. 151 Eq. 2.16 at inner maze entrance (`P08`, tungsten $\beta = 0.85$ and lead $\beta = 1.00$), Wu-McGinley Eq. 2.17, and Kersey Eq. 2.18 at outer maze (`P10`).
   - Applies honest 95% Poisson upper bounds for unresolved zero-event locations and Tanzania Atomic Energy Commission (TAEC 2023 Second Schedule) screening.

## Web Research Laboratory (11 Dedicated Workspaces)

- `01 · Overview`: Immersive 3D ORCI treatment room hero, KPI metrics, spatial dose profile, and 2D heatmap.
- `02 · Facility & Geometry`: Bunker dimensions, interactive 3D Patient Phantom anatomy inspector, material $S(\alpha,\beta)$ table, and `P01` to `P11` scoring coordinates.
- `03 · Simulation Setup`: Live Geant4 runner with energy, gantry angle, concrete hydrogen wt%, phantom mode, and precision tier controls.
- `04 · LINAC & Neutron Source`: Interactive 8-stage internal LINAC cutaway animation (electron gun, waveguide, 270 deg bending magnet, W target, FF/FFF toggle, jaws, MLC, photoneutrons) plus Stage A source yields.
- `05 · Neutron Transport`: 60 FPS animated time-sliced Geant4 neutron trajectories with playback scrubbing and component filters.
- `06 · Spatial Results`: `P01` to `P11` tables, 2D fluence/dose maps, 3D volumetric voxel cutaway with uncertainty masking, and 60-bin logarithmic neutron spectra.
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

# 4. Launch the ORCI Neutron Dosimetry Web Laboratory (http://127.0.0.1:8000)
.\scripts\run_webapp.ps1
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
