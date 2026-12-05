import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  VIZ_MODES,
  disposeGroupChildren,
  buildStreamlinesMode,
  buildWavefrontMode,
  buildIsosurfaceMode,
  buildSlicePlaneMode,
  buildCaptureGammaMode,
  buildPatientWashMode,
} from "./bunkerVizModes";

function makeGlowSprite() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0.0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.85)");
  grad.addColorStop(0.7, "rgba(255,255,255,0.22)");
  grad.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function formatSimTime(ns) {
  if (ns < 1000) return `${ns.toFixed(1)} ns`;
  if (ns < 1e6) return `${(ns / 1000).toFixed(2)} µs`;
  return `${(ns / 1e6).toFixed(2)} ms`;
}

function phaseForTime(ns) {
  if (ns < 25) return "Head Leakage Burst";
  if (ns < 600) return "Fast Vault Transit";
  if (ns < 35000) return "Concrete Moderation";
  return "Thermal Maze Diffusion";
}

// Map Geant4 (x_cm, y_cm, z_cm) [Z-up] -> Three.js (x_m, y_m, z_m) [Y-up, right-handed]
const g4To3 = (xCm, yCm, zCm) => new THREE.Vector3(xCm / 100, zCm / 100, -yCm / 100);

// Smooth Turbo/Jet-inspired colormap for Image-4-style 3D volumetric & 2D dose fields
export function turboColor(t) {
  const x = Math.max(0, Math.min(1, t));
  const r = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * x - 3)));
  const g = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * x - 2)));
  const b = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * x - 1)));
  return new THREE.Color(r, g, b);
}

function makeConcreteTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#b8bfc7";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const v = 165 + Math.floor((Math.random() - 0.5) * 38);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  ctx.strokeStyle = "rgba(80,90,105,0.14)";
  ctx.lineWidth = 1;
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function fogPhaseLabel(wave) {
  if (wave >= 1.35) return "Steady-State Cloud";
  if (wave < 0.28) return "Head Emission Burst";
  if (wave < 0.62) return "Vault & Patient Fill";
  if (wave < 0.96) return "L-Maze Corner Diffusion";
  return "Door Shield Equilibrium";
}

// Smooth volumetric radiation colormap: deep thermal indigo -> cyan -> emerald -> amber -> crimson core
function fogColor(t) {
  const x = Math.max(0, Math.min(1, t));
  if (x < 0.25) {
    const u = x / 0.25;
    return new THREE.Color(0.22 - 0.14 * u, 0.18 + 0.42 * u, 0.78 + 0.20 * u); // Indigo -> Electric Blue
  }
  if (x < 0.52) {
    const u = (x - 0.25) / 0.27;
    return new THREE.Color(0.08 + 0.10 * u, 0.60 + 0.30 * u, 0.98 - 0.48 * u); // Blue -> Cyan-Emerald
  }
  if (x < 0.78) {
    const u = (x - 0.52) / 0.26;
    return new THREE.Color(0.18 + 0.78 * u, 0.90 - 0.22 * u, 0.50 - 0.42 * u); // Emerald -> Warm Amber
  }
  const u = (x - 0.78) / 0.22;
  return new THREE.Color(0.96 + 0.04 * u, 0.68 - 0.52 * u, 0.08 + 0.04 * u); // Amber -> Crimson Core
}

const FOG_VERTEX_SHADER = `
  attribute vec3 aColor;
  attribute float aNorm;
  attribute float aArrival;
  attribute float aPhase;

  uniform float uTime;
  uniform float uWave;
  uniform float uDensity;
  uniform float uPointScale;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Subtle Brownian/diffusion drift around real Geant4 voxel center (+/- 4.2 cm)
    vec3 drift = vec3(
      sin(uTime * 0.75 + aPhase * 6.2831),
      cos(uTime * 0.58 + aPhase * 9.4247) * 0.75,
      sin(uTime * 0.66 + aPhase * 4.7123)
    ) * 0.042;

    vec3 displaced = position + drift;
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float reveal = smoothstep(aArrival - 0.15, aArrival + 0.05, uWave);
    float isWave = step(uWave, 1.38);
    float frontGlow = exp(-pow((uWave - aArrival) / 0.11, 2.0)) * 0.35 * isWave;

    float worldSize = 0.68 + 0.56 * aNorm;
    gl_PointSize = clamp(worldSize * uPointScale / max(1.1, -mvPosition.z), 7.0, 92.0);

    float baseAlpha = 0.032 + 0.165 * pow(aNorm, 1.25) + frontGlow * 0.085;
    vAlpha = clamp(baseAlpha * uDensity * reveal, 0.0, 0.36);
    vColor = aColor * (1.0 + frontGlow * 0.35);
  }
`;

const FOG_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.001) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float r2 = dot(uv, uv);
    if (r2 > 0.25) discard;

    // Soft overlapping 3D Gaussian mist kernel (zero hard edges, rich pigment on concrete)
    float gauss = exp(-r2 * 13.5) * smoothstep(0.25, 0.025, r2);
    float a = gauss * vAlpha;
    if (a <= 0.001) discard;

    gl_FragColor = vec4(vColor, a);
  }
`;

export default function LinacBunker3D({
  gantryAngleDeg = 0,
  positions = [],
  trajectories = [],
  volume3d = null,
  stageABirths = [],
  compact = false,
  initialVolumetric = false,
  initialRenderMode = null,
  onRenderModeChange = null,
  initialXray = false,
  phantomMode = "anthro",
  anatomyVisibility = null,
  bodyOpacity = 0.42,
  voxelMetric = "hstar10",
  maxZLayer = 12,
  maxRelUnc = 1.0,
}) {
  const defaultMode = initialRenderMode || (initialXray ? "tracks" : "fog");
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const gantryPivotRef = useRef(null);
  const targetGantryRadRef = useRef(0);
  const headShellMatRef = useRef(null);
  const internalHeadGroupRef = useRef(null);
  const anthroGroupRef = useRef(null);
  const slabMeshRef = useRef(null);
  const skinMatRef = useRef(null);
  const organRefs = useRef({ body: [], lungs: [], spine: [], heart: [], tumour: [] });
  const trajGroupRef = useRef(null);
  const animGroupRef = useRef(null);
  const volGroupRef = useRef(null);
  const fogGroupRef = useRef(null);
  const fogMatRef = useRef(null);
  const specialGroupRef = useRef(null);
  const specialUpdaterRef = useRef(null);
  const glowTexRef = useRef(null);
  const spheresGroupRef = useRef(null);
  const iecGroupRef = useRef(null);
  const birthsGroupRef = useRef(null);

  // Real-time 60fps Geant4 playback, Volumetric Fog & 13-mode visualization refs
  const animTracksRef = useRef([]);
  const animMaxTimeNsRef = useRef(400000);
  const animProgressRef = useRef(0.18); // [0..1] log-time scrubber position
  const animPlayingRef = useRef(!compact && defaultMode === "tracks");
  const animSpeedRef = useRef(1.0);
  const animEnabledRef = useRef(!compact);
  const renderModeRef = useRef(defaultMode);
  const fogWaveRef = useRef(compact ? 2.0 : 0.72);
  const fogPlayingRef = useRef(!compact && defaultMode === "fog");
  const fogSteadyRef = useRef(compact);
  const fogDensityRef = useRef(1.0);
  const specialPhaseRef = useRef(0.45);
  const specialPlayingRef = useRef(!compact);
  const headPointsRef = useRef(null);
  const sparkPointsRef = useRef(null);
  const trailLineRef = useRef(null);

  // Orthogonal trajectory filters (History x Energy: Audit Problem 3)
  const [showUncollided, setShowUncollided] = useState(true);
  const [showRoomScat, setShowRoomScat] = useState(true);
  const [showFast, setShowFast] = useState(true);
  const [showEpi, setShowEpi] = useState(true);
  const [showThermal, setShowThermal] = useState(true);
  const [renderMode, setRenderMode] = useState(defaultMode);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [activeMetric, setActiveMetric] = useState(voxelMetric);
  const [fogPlaying, setFogPlaying] = useState(!compact && defaultMode === "fog");
  const [fogSteady, setFogSteady] = useState(compact);
  const [fogWaveVal, setFogWaveVal] = useState(720);
  const [fogDensity, setFogDensity] = useState(1.0);
  const [fogScoredCount, setFogScoredCount] = useState(0);
  const [specialPlaying, setSpecialPlaying] = useState(!compact);
  const [specialPhaseVal, setSpecialPhaseVal] = useState(450);
  const [sliceAxis, setSliceAxis] = useState("z");
  const [energySplitSub, setEnergySplitSub] = useState("dual");
  const [xrayHead, setXrayHead] = useState(initialXray);
  const [showPatient, setShowPatient] = useState(phantomMode !== "room_only");
  const [showIEC, setShowIEC] = useState(false);
  const [showLabels, setShowLabels] = useState(!compact);
  const [projectedPins, setProjectedPins] = useState([]);

  // Playback HUD state (updated throttled ~12Hz for smooth UI)
  const [animEnabled, setAnimEnabled] = useState(!compact);
  const [isPlaying, setIsPlaying] = useState(!compact && defaultMode === "tracks");
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [sliderVal, setSliderVal] = useState(180);
  const [simTimeNs, setSimTimeNs] = useState(12.0);
  const [activeMovingCount, setActiveMovingCount] = useState(0);

  useEffect(() => {
    setActiveMetric(voxelMetric);
  }, [voxelMetric]);

  useEffect(() => {
    const nextMode = initialRenderMode || (initialXray ? "tracks" : "fog");
    setRenderMode(nextMode);
    renderModeRef.current = nextMode;
    if (nextMode === "fog" && !compact) {
      setFogPlaying(true);
      fogPlayingRef.current = true;
    } else if (nextMode === "tracks" && !compact) {
      setAnimEnabled(true);
      animEnabledRef.current = true;
      setIsPlaying(true);
      animPlayingRef.current = true;
    }
  }, [initialVolumetric, initialRenderMode, initialXray, compact]);

  useEffect(() => {
    renderModeRef.current = renderMode;
  }, [renderMode]);

  useEffect(() => {
    fogPlayingRef.current = fogPlaying;
  }, [fogPlaying]);

  useEffect(() => {
    fogSteadyRef.current = fogSteady;
    if (fogSteady) {
      fogWaveRef.current = 2.0;
    } else if (fogWaveRef.current > 1.35) {
      fogWaveRef.current = 0.05;
    }
  }, [fogSteady]);

  useEffect(() => {
    fogDensityRef.current = fogDensity;
    if (fogMatRef.current) {
      fogMatRef.current.uniforms.uDensity.value = fogDensity;
    }
  }, [fogDensity]);

  useEffect(() => {
    specialPlayingRef.current = specialPlaying;
  }, [specialPlaying]);

  useEffect(() => {
    animPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    animSpeedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    animEnabledRef.current = animEnabled;
  }, [animEnabled]);

  useEffect(() => {
    setXrayHead(initialXray);
  }, [initialXray]);

  useEffect(() => {
    setShowPatient(phantomMode !== "room_only");
  }, [phantomMode]);

  useEffect(() => {
    targetGantryRadRef.current = -(gantryAngleDeg * Math.PI) / 180;
  }, [gantryAngleDeg]);

  // ---------------------------------------------------------------------------
  // 1. Initialize Three.js WebGL Scene, Sculpted VitalBeam LINAC & ORCI Bunker
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialVolumetric ? "#07080a" : "#0b0c10");
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(4.8, 5.4, 7.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(-1.1, 0.0, 0.15);
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 2.0;
    controls.maxDistance = 24.0;
    controlsRef.current = controls;

    // Studio & architectural CAD lighting (clean bright bunker walls inside dark glassmorphism stage)
    scene.add(new THREE.HemisphereLight("#f8fafc", "#475569", 1.15));
    const keyLight = new THREE.DirectionalLight("#ffffff", 1.38);
    keyLight.position.set(6.5, 12.0, 7.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.normalBias = 0.03;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#cbd5e1", 0.55);
    fillLight.position.set(-9, 6, -6);
    scene.add(fillLight);

    const concreteTex = makeConcreteTexture();
    const archWallMat = new THREE.MeshStandardMaterial({
      color: "#eef2f6",
      map: concreteTex,
      roughness: 0.78,
      metalness: 0.04,
    });
    const wainscotMat = new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      roughness: 0.55,
      metalness: 0.22,
    });
    const shelfMat = new THREE.MeshStandardMaterial({
      color: "#dde3ea",
      roughness: 0.65,
      metalness: 0.08,
    });
    const metalTrimMat = new THREE.MeshStandardMaterial({
      color: "#64748b",
      roughness: 0.35,
      metalness: 0.68,
    });
    const cutawayMat = new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      roughness: 0.80,
      metalness: 0.05,
      transparent: true,
      opacity: 0.36,
    });
    const edgeLineMat = new THREE.LineBasicMaterial({
      color: "#334155",
      transparent: true,
      opacity: 0.48,
    });

    const attachEdges = (mesh, thresholdDeg = 24) => {
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, thresholdDeg), edgeLineMat);
      mesh.add(edges);
    };

    // Helper: add box in exact Geant4 cm coordinates [xMin, xMax, yMin, yMax, zMin, zMax]
    const addG4Box = (x0, x1, y0, y1, z0, z1, mat, castShadow = true, withEdges = true) => {
      const sx = (x1 - x0) / 100;
      const sy = (z1 - z0) / 100;
      const sz = (y1 - y0) / 100;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      const center = g4To3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      mesh.position.copy(center);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      if (withEdges) attachEdges(mesh);
      scene.add(mesh);
      return mesh;
    };

    // Helper: extrude a 2D Geant4 (x_cm, y_cm) floorplan polygon vertically from z0 to z1 (cm)
    const addG4Extrude = (ptsCm, z0, z1, mat, castShadow = true) => {
      const shape = new THREE.Shape();
      ptsCm.forEach(([x, y], i) => {
        // Shape (sx, sy) rotated -PI/2 around X maps (sx, sy, sz) -> (sx, sz, -sy),
        // matching g4To3(x, y, z) = (x/100, z/100, -y/100) verbatim!
        if (i === 0) shape.moveTo(x / 100, y / 100);
        else shape.lineTo(x / 100, y / 100);
      });
      shape.closePath();
      const depthM = (z1 - z0) / 100;
      const geo = new THREE.ExtrudeGeometry(shape, { depth: depthM, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = z0 / 100;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      attachEdges(mesh, 22);
      scene.add(mesh);
      return mesh;
    };

    // -------------------------------------------------------------------------
    // ARCHITECTURAL ORCI BUNKER: CHAMFERED L-MAZE, STEPPED ALCOVES & CAD DETAIL
    // Anchored at exact Geant4 origin (0, 0, 0) for 100% physics overlay alignment
    // -------------------------------------------------------------------------
    const floorMat = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.72, metalness: 0.06 });
    addG4Box(-780, 560, -425, 435, -145, -129.5, floorMat, false, true);

    // Subtle clinical floor grid
    const grid = new THREE.GridHelper(14, 28, "#64748b", "#94a3b8");
    grid.position.set(-1.0, -1.292, 0);
    grid.material.opacity = 0.20;
    grid.material.transparent = true;
    scene.add(grid);

    // 1) 45-degree Chamfered Inner Maze Baffle Wall (x in [-460, -350], y in [-310, +110])
    addG4Extrude(
      [
        [-460, -310],
        [-350, -310],
        [-350, 72],
        [-388, 110],
        [-425, 110],
        [-460, 75],
      ],
      -129.5,
      165,
      archWallMat
    );
    // Protective stainless/concrete lower wainscot trim along the inner maze baffle
    addG4Extrude(
      [
        [-463, -312],
        [-347, -312],
        [-347, 73],
        [-387, 113],
        [-426, 113],
        [-463, 76],
      ],
      -129.5,
      -52,
      wainscotMat,
      false
    );

    // 2) West Outer Maze Wall with 45-degree chamfered outer north-west corner + lower bumper strip
    addG4Extrude(
      [
        [-760, -410],
        [-660, -410],
        [-660, 310],
        [-660, 410],
        [-720, 410],
        [-760, 370],
      ],
      -129.5,
      165,
      archWallMat
    );
    addG4Box(-660, -656, -305, 305, -129.5, -55, wainscotMat, false, false);

    // 3) Stepped North Back Wall with Two Recessed Clinical Alcoves (matching architectural drawing)
    // Solid stepped outer concrete back shell
    addG4Extrude(
      [
        [-660, 310],
        [-270, 310],
        [-270, 355],
        [-75, 355],
        [-75, 310],
        [95, 310],
        [95, 355],
        [310, 355],
        [310, 310],
        [350, 310],
        [350, 425],
        [105, 425],
        [105, 455],
        [-90, 455],
        [-90, 425],
        [-660, 410],
      ],
      -129.5,
      165,
      archWallMat
    );

    // East Primary Concrete Wall (with stepped outer corner profile)
    addG4Extrude(
      [
        [350, -410],
        [520, -410],
        [520, 385],
        [480, 425],
        [350, 425],
      ],
      -129.5,
      165,
      archWallMat
    );

    // Front South Architectural Cutaway Curb (low profile so room interior stays completely clear)
    addG4Box(-460, 350, -410, -310, -129.5, -95, cutawayMat, false, true);

    // 4) Recessed Alcove 1 (North-West Vault: Clinical Shelving + Lower Cabinetry + Workstation)
    for (let s = 0; s < 5; s++) {
      const zShelf = -25 + s * 36;
      addG4Box(-268, -77, 315, 353, zShelf, zShelf + 3, shelfMat, false, true);
    }
    // Lower built-in cabinets & countertop
    addG4Box(-268, -77, 312, 354, -129, -45, archWallMat, false, true);
    addG4Box(-268, -77, 310, 354, -45, -41, wainscotMat, false, true);
    // Vertical shelf dividers
    for (const xDiv of [-220, -172, -124]) {
      addG4Box(xDiv, xDiv + 3, 315, 353, -41, 125, shelfMat, false, false);
    }

    // 5) Recessed Alcove 2 (North-East Vault: Immobilization Mask & Phantom Cubby Grid)
    addG4Box(97, 308, 312, 354, -129, -50, archWallMat, false, true);
    addG4Box(97, 308, 310, 354, -50, -46, wainscotMat, false, true);
    for (let s = 0; s < 4; s++) {
      const zShelf = -14 + s * 36;
      addG4Box(97, 308, 316, 353, zShelf, zShelf + 3, shelfMat, false, true);
    }
    for (const xDiv of [138, 179, 220, 262]) {
      addG4Box(xDiv, xDiv + 3, 316, 353, -46, 105, shelfMat, false, false);
    }

    // 6) Shielded Maze Entrance Door (6 cm Borated PE + 3 cm Pb) + Vertical Slatted Security Gate
    const bpeMat = new THREE.MeshStandardMaterial({ color: "#0d9488", roughness: 0.45, metalness: 0.12 });
    const pbMat = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.38, metalness: 0.65 });
    addG4Box(-660, -460, -316, -310, -129.5, 130, bpeMat, true, true);
    addG4Box(-660, -460, -319, -316, -129.5, 130, pbMat, true, false);
    // Architectural vertical slatted gate rails along inner entrance doorway (matching image 2 gate)
    addG4Box(-660, -460, -309, -305, 126, 134, metalTrimMat, false, true);
    addG4Box(-660, -460, -309, -305, -129, -122, metalTrimMat, false, false);
    for (let gx = -650; gx <= -470; gx += 16) {
      addG4Box(gx, gx + 3, -308, -305, -122, 126, metalTrimMat, false, false);
    }

    // 7) Clinical Room Fixtures (Visual-Only Architectural Realism: Lasers, Wall Monitor, Mobile Cart)
    const monitorScreenMat = new THREE.MeshStandardMaterial({
      color: "#0f172a",
      emissive: "#0ea5e9",
      emissiveIntensity: 0.35,
      roughness: 0.25,
    });
    // Wall-mounted status display on East face of inner maze baffle
    addG4Box(-349, -344, -85, 5, 18, 72, metalTrimMat, false, true);
    addG4Box(-344, -343, -81, 1, 22, 68, monitorScreenMat, false, false);

    // 4 Wall-mounted Patient-Alignment Laser Projectors (matching image 2 wall pods)
    for (const [lx, ly, lz] of [[-344, -150, 95], [-654, 15, 95], [344, 0, 95], [0, 305, 105]]) {
      addG4Box(lx - 8, lx + 8, ly - 8, ly + 8, lz - 6, lz + 6, archWallMat, false, true);
    }

    // Mobile Stainless Radiotherapy Physics / Accessory Cart (front-left vault corner, clear of P01-P11)
    addG4Box(-310, -255, -265, -215, -118, -114, metalTrimMat, true, true);
    addG4Box(-310, -255, -265, -215, -86, -82, metalTrimMat, true, true);
    addG4Box(-310, -255, -265, -215, -54, -50, metalTrimMat, true, true);
    for (const [cx, cy] of [[-308, -263], [-257, -263], [-308, -217], [-257, -217]]) {
      addG4Box(cx - 1.5, cx + 1.5, cy - 1.5, cy + 1.5, -129, -46, metalTrimMat, false, false);
    }

    // -------------------------------------------------------------------------
    // SCULPTED CURVED-BODY CLINICAL LINAC (Matching Architectural Image 2)
    // -------------------------------------------------------------------------
    const linacWhite = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.26, metalness: 0.14 });
    const linacSlate = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.36, metalness: 0.45 });
    const linacAccent = new THREE.MeshStandardMaterial({ color: "#075C3B", roughness: 0.25, metalness: 0.30 });
    const linacDark = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.48, metalness: 0.32 });

    // 1) Recessed Floor Turntable Ring + Square Clinical Floor Pit Grid (matching image 2!)
    const pitFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.015, 2.35),
      new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.45, metalness: 0.35 })
    );
    pitFrame.position.set(0, -1.288, 0.35);
    pitFrame.receiveShadow = true;
    attachEdges(pitFrame);
    scene.add(pitFrame);

    const pitGrid = new THREE.GridHelper(2.3, 4, "#475569", "#64748b");
    pitGrid.position.set(0, -1.278, 0.35);
    pitGrid.material.opacity = 0.52;
    pitGrid.material.transparent = true;
    scene.add(pitGrid);

    const turntable = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.06, 0.028, 48),
      new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.35, metalness: 0.55 })
    );
    turntable.position.set(0, -1.276, 0.38);
    turntable.receiveShadow = true;
    scene.add(turntable);

    // Sleek Curved-Body Pedestal Drive Stand (smooth contoured dorsal profile like Image 2)
    const standGroup = new THREE.Group();
    const standProfile = new THREE.Shape();
    standProfile.moveTo(-0.62, -1.29);
    standProfile.lineTo(0.62, -1.29);
    standProfile.lineTo(0.62, 0.72);
    standProfile.quadraticCurveTo(0.62, 1.24, 0.22, 1.32);
    standProfile.lineTo(-0.22, 1.32);
    standProfile.quadraticCurveTo(-0.62, 1.24, -0.62, 0.72);
    standProfile.closePath();

    const standGeo = new THREE.ExtrudeGeometry(standProfile, {
      depth: 1.02,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 4,
    });
    const standBody = new THREE.Mesh(standGeo, linacWhite);
    standBody.position.set(0, 0, -2.52);
    standBody.castShadow = true;
    standBody.receiveShadow = true;
    attachEdges(standBody, 28);
    standGroup.add(standBody);

    // Subtle contoured architectural panel seam collar mid-body
    const standCollar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 2.38, 0.06), linacSlate);
    standCollar.position.set(0, -0.05, -2.02);
    standGroup.add(standCollar);

    const standDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.48, 36), linacSlate);
    standDrum.rotation.x = Math.PI / 2;
    standDrum.position.set(0, 0.02, -1.42);
    standGroup.add(standDrum);
    scene.add(standGroup);

    // 2) Articulated Rotating C-Arm Gantry pivoted at Isocentre (0, 0, 0)
    const gantryPivot = new THREE.Group();
    gantryPivot.position.set(0, 0, 0);
    gantryPivotRef.current = gantryPivot;
    scene.add(gantryPivot);

    // Contoured gantry rear housing connected to stand drum
    const gantryBack = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.82, 0.58), linacWhite);
    gantryBack.position.set(0, 0.14, -1.16);
    gantryBack.castShadow = true;
    attachEdges(gantryBack);
    gantryPivot.add(gantryBack);

    // Digital position indicator screen on front face of gantry body
    const dpiPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.42, 0.04),
      new THREE.MeshStandardMaterial({ color: "#0f172a", emissive: "#075C3B", emissiveIntensity: 0.55 })
    );
    dpiPanel.position.set(0, 0.15, -0.86);
    gantryPivot.add(dpiPanel);

    // Sculpted upper overhanging C-arm reaching out to z=0 (isocentre vertical line)
    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.52, 1.40), linacWhite);
    upperArm.position.set(0, 1.18, -0.58);
    upperArm.castShadow = true;
    attachEdges(upperArm);
    gantryPivot.add(upperArm);

    // Clean ORCI deep-green architectural accent trim along C-arm
    const accentStripe = new THREE.Mesh(new THREE.BoxGeometry(0.87, 0.07, 1.28), linacAccent);
    accentStripe.position.set(0, 1.22, -0.56);
    gantryPivot.add(accentStripe);

    // Retracted kV Imaging Arms flanking the gantry (like image 2 clinical LINAC)
    const kvArmL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.72), linacSlate);
    kvArmL.position.set(-0.56, 0.05, -0.68);
    gantryPivot.add(kvArmL);
    const kvPanelL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.36), linacWhite);
    kvPanelL.position.set(-0.62, 0.05, -0.34);
    attachEdges(kvPanelL);
    gantryPivot.add(kvPanelL);

    const kvArmR = kvArmL.clone();
    kvArmR.position.x = 0.56;
    gantryPivot.add(kvArmR);
    const kvSrcR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.28), linacWhite);
    kvSrcR.position.set(0.64, 0.05, -0.34);
    attachEdges(kvSrcR);
    gantryPivot.add(kvSrcR);

    // Rounded head housing & collimator drum (outer shell toggles translucent in X-Ray Cutaway mode)
    const headShellMat = new THREE.MeshStandardMaterial({
      color: "#f1f5f9",
      roughness: 0.3,
      metalness: 0.18,
      transparent: true,
      opacity: 1.0,
    });
    headShellMatRef.current = headShellMat;

    const headHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.42, 32), headShellMat);
    headHousing.position.set(0, 0.90, 0);
    headHousing.castShadow = true;
    gantryPivot.add(headHousing);

    const collRing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.18, 32), linacSlate);
    collRing.position.set(0, 0.64, 0);
    gantryPivot.add(collRing);

    const collAperture = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 24), linacDark);
    collAperture.position.set(0, 0.54, 0);
    gantryPivot.add(collAperture);

    // Counterweight lower arm (opposite side of gantry)
    const lowerCounter = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.26, 0.85), linacSlate);
    lowerCounter.position.set(0, -0.78, -0.86);
    gantryPivot.add(lowerCounter);

    // Semi-transparent green therapeutic X-ray beam cone (Image 1)
    const beamCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.82, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: "#22c55e",
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beamCone.position.set(0, 0.32, 0);
    gantryPivot.add(beamCone);

    // Exact Geant4 internal head components (visible when X-Ray Cutaway Head is enabled!)
    const internalHead = new THREE.Group();
    internalHead.visible = false;
    internalHeadGroupRef.current = internalHead;
    gantryPivot.add(internalHead);

    const g4Target = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.03, 18),
      new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#dc2626", emissiveIntensity: 0.7 })
    );
    g4Target.position.set(0, 1.0, 0);
    internalHead.add(g4Target);

    const g4PrimCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.10, 0.12, 20),
      new THREE.MeshStandardMaterial({ color: "#f59e0b", metalness: 0.6, roughness: 0.3 })
    );
    g4PrimCol.position.set(0, 0.91, 0);
    internalHead.add(g4PrimCol);

    const g4Jaws = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.24),
      new THREE.MeshStandardMaterial({ color: "#fb7185", metalness: 0.5, roughness: 0.4, wireframe: true })
    );
    g4Jaws.position.set(0, 0.74, 0);
    internalHead.add(g4Jaws);

    const birthsGroup = new THREE.Group();
    birthsGroupRef.current = birthsGroup;
    internalHead.add(birthsGroup);

    // -------------------------------------------------------------------------
    // PLEATED ACCORDION TREATMENT COUCH & PATIENT WATER PHANTOM (Images 1 & 7)
    // -------------------------------------------------------------------------
    const couchGroup = new THREE.Group();
    const couchBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.85), linacDark);
    couchBase.position.set(0, -1.22, 0.55);
    couchGroup.add(couchBase);

    // 7 pleated accordion bellows layers
    const bellowMat = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.65 });
    for (let i = 0; i < 7; i++) {
      const w = i % 2 === 0 ? 0.54 : 0.48;
      const d = i % 2 === 0 ? 0.68 : 0.62;
      const layer = new THREE.Mesh(new THREE.BoxGeometry(w, 0.11, d), bellowMat);
      layer.position.set(0, -1.10 + i * 0.125, 0.55);
      layer.castShadow = true;
      couchGroup.add(layer);
    }

    // Carbon-fiber tabletop (exact Geant4 coordinates: x in [-25,25], y in [-130,70], z in [-20.5,-15.5])
    const tabletop = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.055, 2.02),
      new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.35, metalness: 0.35 })
    );
    const ttPos = g4To3(0, -30, -18.0);
    tabletop.position.copy(ttPos);
    tabletop.castShadow = true;
    couchGroup.add(tabletop);

    // -------------------------------------------------------------------------
    // ANTHROPOMORPHIC HUMAN PHANTOM (ICRP 110 Organs) & WATER SLAB PHANTOM
    // Exact Geant4 coordinates: lying supine on tabletop (z_base = -15.4 cm)
    // -------------------------------------------------------------------------
    const anthroGroup = new THREE.Group();
    anthroGroupRef.current = anthroGroup;
    const skinMat = new THREE.MeshStandardMaterial({
      color: "#f1c2a0",
      roughness: 0.52,
      metalness: 0.05,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    skinMatRef.current = skinMat;

    // Head & Brain: Geant4 y in [+28.4, +48.4], z in [-15.4, +2.6] -> center (0, 38.4, -6.4)
    const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 20), skinMat);
    pHead.scale.set(0.85, 0.92, 1.05);
    pHead.position.copy(g4To3(0, 38.4, -6.0));
    anthroGroup.add(pHead);

    // Neck
    const pNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.10, 16), skinMat);
    pNeck.rotation.x = Math.PI / 2;
    pNeck.position.copy(g4To3(0, 24.2, -8.4));
    anthroGroup.add(pNeck);

    // Torso Soft Tissue: Geant4 x in [-18,+18], y in [-40,+20], z in [-15.4,+4.6]
    const pTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.34, 12, 24), skinMat);
    pTorso.rotation.x = Math.PI / 2;
    pTorso.scale.set(1.12, 1.0, 0.65);
    pTorso.position.copy(g4To3(0, -10.0, -5.4));
    anthroGroup.add(pTorso);

    // Arms resting at sides of torso
    const pArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.44, 8, 12), skinMat);
    pArmL.rotation.x = Math.PI / 2;
    pArmL.position.copy(g4To3(+21.0, -14.0, -9.0));
    anthroGroup.add(pArmL);
    const pArmR = pArmL.clone();
    pArmR.position.copy(g4To3(-21.0, -14.0, -9.0));
    anthroGroup.add(pArmR);

    // Pelvis & Left/Right Legs extending toward couch foot (y in [-126, -40])
    const pPelvis = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.17, 0.22), skinMat);
    pPelvis.position.copy(g4To3(0, -51.0, -6.5));
    anthroGroup.add(pPelvis);

    const pLegL = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.56, 8, 16), skinMat);
    pLegL.rotation.x = Math.PI / 2;
    pLegL.position.copy(g4To3(+8.5, -94.0, -8.5));
    anthroGroup.add(pLegL);
    const pLegR = pLegL.clone();
    pLegR.position.copy(g4To3(-8.5, -94.0, -8.5));
    anthroGroup.add(pLegR);

    // Internal Organs inside translucent torso (Lungs, Heart, Liver, Cortical Bone Spine, Tumour)
    const lungMat = new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: "#0284c7", emissiveIntensity: 0.28, transparent: true, opacity: 0.65 });
    const lungL = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.11, 8, 16), lungMat);
    lungL.rotation.x = Math.PI / 2;
    lungL.position.copy(g4To3(+9.5, +4.0, -4.4));
    anthroGroup.add(lungL);
    const lungR = lungL.clone();
    lungR.position.copy(g4To3(-9.5, +4.0, -4.4));
    anthroGroup.add(lungR);

    const heartMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 16, 16),
      new THREE.MeshStandardMaterial({ color: "#f43f5e", emissive: "#be123c", emissiveIntensity: 0.35 })
    );
    heartMesh.position.copy(g4To3(+2.5, +6.5, -2.5));
    anthroGroup.add(heartMesh);

    const liverMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.065, 0.11),
      new THREE.MeshStandardMaterial({ color: "#b45309", roughness: 0.45 })
    );
    liverMesh.position.copy(g4To3(-7.0, -14.0, -4.0));
    anthroGroup.add(liverMesh);

    const boneMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4 });
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.56), boneMat);
    spine.position.copy(g4To3(0, -10.0, -12.4));
    anthroGroup.add(spine);

    const tumour = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 18, 18),
      new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#dc2626", emissiveIntensity: 0.85 })
    );
    tumour.position.copy(g4To3(0, 0, 0));
    anthroGroup.add(tumour);

    organRefs.current = {
      body: [pHead, pNeck, pTorso, pArmL, pArmR, pPelvis, pLegL, pLegR],
      lungs: [lungL, lungR],
      spine: [spine],
      heart: [heartMesh, liverMesh],
      tumour: [tumour],
    };

    couchGroup.add(anthroGroup);

    // Classic water-equivalent slab phantom (visible only when phantomMode === "slab")
    const phantom = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.15, 0.30),
      new THREE.MeshPhysicalMaterial({
        color: "#38bdf8",
        transparent: true,
        opacity: 0.72,
        roughness: 0.12,
        transmission: 0.25,
      })
    );
    phantom.position.copy(g4To3(0, 0, -7.5));
    phantom.visible = false;
    slabMeshRef.current = phantom;
    couchGroup.add(phantom);
    scene.add(couchGroup);

    // -------------------------------------------------------------------------
    // 3 GREEN CLINICAL ALIGNMENT LASERS & GLOWING ISOCENTRE (Image 8)
    // -------------------------------------------------------------------------
    const laserMat = new THREE.LineBasicMaterial({ color: "#22c55e", transparent: true, opacity: 0.55 });
    const addLaser = (a, b) => {
      const g = new THREE.BufferGeometry().setFromPoints([a, b]);
      scene.add(new THREE.Line(g, laserMat));
    };
    addLaser(g4To3(-350, 0, 0), g4To3(350, 0, 0));   // Lateral room lasers
    addLaser(g4To3(0, 0, 165), g4To3(0, 0, -15));    // Ceiling vertical laser

    const isoGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 20, 20),
      new THREE.MeshBasicMaterial({ color: "#ef4444" })
    );
    isoGlow.position.set(0, 0, 0);
    scene.add(isoGlow);

    // Toggleable IEC 61217 Coordinate Axes (Image 1)
    const iecGroup = new THREE.Group();
    iecGroup.visible = false;
    iecGroup.add(new THREE.AxesHelper(1.5));
    iecGroupRef.current = iecGroup;
    scene.add(iecGroup);

    // Dynamic groups updated from Geant4 API data
    const spheresGroup = new THREE.Group();
    spheresGroupRef.current = spheresGroup;
    scene.add(spheresGroup);

    const trajGroup = new THREE.Group();
    trajGroupRef.current = trajGroup;
    scene.add(trajGroup);

    // Real-time animated particle heads, fading comet trails, & concrete collision sparks
    const animGroup = new THREE.Group();
    animGroupRef.current = animGroup;
    scene.add(animGroup);

    const glowTex = makeGlowSprite();
    glowTexRef.current = glowTex;
    const MAX_HEADS = 256;
    const headGeo = new THREE.BufferGeometry();
    headGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_HEADS * 3), 3));
    headGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(MAX_HEADS * 3), 3));
    headGeo.setDrawRange(0, 0);
    const headMat = new THREE.PointsMaterial({
      size: 0.24,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const headPts = new THREE.Points(headGeo, headMat);
    headPts.frustumCulled = false;
    headPointsRef.current = headPts;
    animGroup.add(headPts);

    const MAX_SPARKS = 256;
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_SPARKS * 3), 3));
    sparkGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(MAX_SPARKS * 3), 3));
    sparkGeo.setDrawRange(0, 0);
    const sparkMat = new THREE.PointsMaterial({
      size: 0.34,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sparkPts = new THREE.Points(sparkGeo, sparkMat);
    sparkPts.frustumCulled = false;
    sparkPointsRef.current = sparkPts;
    animGroup.add(sparkPts);

    const MAX_TRAIL_VERTS = 18000;
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_TRAIL_VERTS * 3), 3));
    trailGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(MAX_TRAIL_VERTS * 3), 3));
    trailGeo.setDrawRange(0, 0);
    const trailMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const trailLines = new THREE.LineSegments(trailGeo, trailMat);
    trailLines.frustumCulled = false;
    trailLineRef.current = trailLines;
    animGroup.add(trailLines);

    const volGroup = new THREE.Group();
    volGroupRef.current = volGroup;
    scene.add(volGroup);

    const fogGroup = new THREE.Group();
    fogGroupRef.current = fogGroup;
    scene.add(fogGroup);

    const specialGroup = new THREE.Group();
    specialGroupRef.current = specialGroup;
    scene.add(specialGroup);

    // Static key architectural pin anchors
    const pinAnchors = [
      { id: "head", label: "LINAC Head", pos: () => g4To3(0, 0, 105), color: "#ef4444" },
      { id: "iso", label: "Isocentre", pos: () => g4To3(0, 0, 8), color: "#38bdf8" },
      { id: "couch", label: "Treatment Couch", pos: () => g4To3(0, -110, -25), color: "#94a3b8" },
      { id: "wall", label: "Primary Wall (2.2 m)", pos: () => g4To3(365, 0, 120), color: "#f59e0b" },
      { id: "maze", label: "Concrete L-Maze", pos: () => g4To3(-560, 140, 105), color: "#a855f7" },
      { id: "door", label: "BPE + Pb Door", pos: () => g4To3(-560, -315, 85), color: "#14b8a6" },
    ];

    let animId = 0;
    let frameTick = 0;
    let lastNow = performance.now();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dtSec = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      controls.update();

      // Smoothly animate C-arm gantry rotation to active Geant4 gantryAngleDeg
      if (gantryPivotRef.current) {
        gantryPivotRef.current.rotation.z +=
          (targetGantryRadRef.current - gantryPivotRef.current.rotation.z) * 0.1;
      }

      // Advance Volumetric 3D Neutron Fog, 10 Special Transport Modes & Tracks at 60 FPS
      const modeNow = renderModeRef.current;
      const isFogMode = modeNow === "fog";
      const isVoxelsMode = modeNow === "voxels";
      const isTracksMode = modeNow === "tracks";
      const isSpecialMode = !isFogMode && !isVoxelsMode && !isTracksMode;

      if (fogGroupRef.current) fogGroupRef.current.visible = isFogMode;
      if (volGroupRef.current) volGroupRef.current.visible = isVoxelsMode;
      if (specialGroupRef.current) specialGroupRef.current.visible = isSpecialMode;

      const ptScale = Math.max(240, container.clientHeight * Math.min(window.devicePixelRatio, 2) * 0.62);

      if (isFogMode && fogMatRef.current) {
        fogMatRef.current.uniforms.uTime.value = now * 0.001;
        fogMatRef.current.uniforms.uPointScale.value = ptScale;
        if (fogSteadyRef.current) {
          fogWaveRef.current = 2.0;
        } else if (fogPlayingRef.current) {
          fogWaveRef.current += dtSec * 0.145 * animSpeedRef.current;
          if (fogWaveRef.current > 1.32) fogWaveRef.current = 0.0;
        }
        fogMatRef.current.uniforms.uWave.value = fogWaveRef.current;
        if (frameTick % 6 === 0 && !fogSteadyRef.current) {
          setFogWaveVal(Math.round(Math.min(1.0, fogWaveRef.current / 1.32) * 1000));
        }
      }

      if (isSpecialMode && specialUpdaterRef.current) {
        if (specialPlayingRef.current) {
          const rate = modeNow === "slice_plane" ? 0.12 : 0.14;
          specialPhaseRef.current = (specialPhaseRef.current + dtSec * rate * animSpeedRef.current) % 1.0;
          if (frameTick % 6 === 0) {
            setSpecialPhaseVal(Math.round(specialPhaseRef.current * 1000));
          }
        }
        specialUpdaterRef.current.update(specialPhaseRef.current, now * 0.001, ptScale);
      }

      // Advance & render real Geant4 time-sliced particle animation at 60 FPS (Tracks mode)
      const showAnim = isTracksMode && animEnabledRef.current && animTracksRef.current.length > 0;
      if (animGroupRef.current) animGroupRef.current.visible = showAnim;
      if (trajGroupRef.current) trajGroupRef.current.visible = isTracksMode && !showAnim;

      if (showAnim) {
        if (animPlayingRef.current) {
          // 14-second full log-time sweep from 1 ns -> tMax at 1.0x speed
          animProgressRef.current += (dtSec / 14.0) * animSpeedRef.current;
          if (animProgressRef.current > 1.0) animProgressRef.current = 0.0;
        }
        const tMin = 0.8;
        const tMax = animMaxTimeNsRef.current;
        const u = animProgressRef.current;
        const tNow = tMin * Math.pow(tMax / tMin, u);
        // Time-window fade tail width (proportional in log space so both ns & us look crisp)
        const fadeStart = tNow * 0.18;

        const tracks = animTracksRef.current;
        const hPos = headPts.geometry.attributes.position.array;
        const hCol = headPts.geometry.attributes.color.array;
        const sPos = sparkPts.geometry.attributes.position.array;
        const sCol = sparkPts.geometry.attributes.color.array;
        const tPos = trailLines.geometry.attributes.position.array;
        const tCol = trailLines.geometry.attributes.color.array;

        let hCount = 0;
        let sCount = 0;
        let tVerts = 0;

        for (let ti = 0; ti < tracks.length; ti++) {
          const tr = tracks[ti];
          const pts = tr.pts;
          if (!pts.length || tNow < pts[0].t) continue;

          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i];
            const b = pts[i + 1];
            if (a.t > tNow) break;

            const segDone = tNow >= b.t;
            const frac = segDone ? 1.0 : Math.max(0, Math.min(1, (tNow - a.t) / Math.max(1e-5, b.t - a.t)));
            const ex = a.x + (b.x - a.x) * frac;
            const ey = a.y + (b.y - a.y) * frac;
            const ez = a.z + (b.z - a.z) * frac;

            // Draw fading trail segment (bright near head, soft behind)
            if (tVerts + 2 <= MAX_TRAIL_VERTS) {
              const fadeA = Math.max(0.16, Math.min(1.0, (a.t - fadeStart) / Math.max(1e-4, tNow - fadeStart)));
              const fadeB = segDone
                ? Math.max(0.22, Math.min(1.0, (b.t - fadeStart) / Math.max(1e-4, tNow - fadeStart)))
                : 1.0;
              const o = tVerts * 3;
              tPos[o] = a.x; tPos[o + 1] = a.y; tPos[o + 2] = a.z;
              tPos[o + 3] = ex; tPos[o + 4] = ey; tPos[o + 5] = ez;
              tCol[o] = b.r * fadeA; tCol[o + 1] = b.g * fadeA; tCol[o + 2] = b.b * fadeA;
              tCol[o + 3] = b.r * fadeB; tCol[o + 4] = b.g * fadeB; tCol[o + 5] = b.b * fadeB;
              tVerts += 2;
            }

            // Flash spark briefly right when neutron hits a real Geant4 interaction/capture vertex
            if (segDone && b.inter > 0 && tNow >= b.t && tNow <= b.t * 1.45 + 12.0 && sCount < MAX_SPARKS) {
              const so = sCount * 3;
              sPos[so] = b.x; sPos[so + 1] = b.y; sPos[so + 2] = b.z;
              // Capture/absorption flashes bright magenta-white; scatter flashes gold-white
              if (b.inter === 2) {
                sCol[so] = 1.0; sCol[so + 1] = 0.45; sCol[so + 2] = 0.95;
              } else {
                sCol[so] = 1.0; sCol[so + 1] = 0.88; sCol[so + 2] = 0.35;
              }
              sCount++;
            }

            // Active moving particle head on the currently traversed segment
            if (!segDone && hCount < MAX_HEADS) {
              const ho = hCount * 3;
              hPos[ho] = ex; hPos[ho + 1] = ey; hPos[ho + 2] = ez;
              hCol[ho] = b.r; hCol[ho + 1] = b.g; hCol[ho + 2] = b.b;
              hCount++;
              break;
            }
          }
        }

        headPts.geometry.attributes.position.needsUpdate = true;
        headPts.geometry.attributes.color.needsUpdate = true;
        headPts.geometry.setDrawRange(0, hCount);

        sparkPts.geometry.attributes.position.needsUpdate = true;
        sparkPts.geometry.attributes.color.needsUpdate = true;
        sparkPts.geometry.setDrawRange(0, sCount);

        trailLines.geometry.attributes.position.needsUpdate = true;
        trailLines.geometry.attributes.color.needsUpdate = true;
        trailLines.geometry.setDrawRange(0, tVerts);

        if (frameTick % 5 === 0) {
          setSliderVal(Math.round(u * 1000));
          setSimTimeNs(tNow);
          setActiveMovingCount(hCount);
        }
      }

      renderer.render(scene, camera);

      // Update projected HTML pin positions every 4 frames for crisp 60fps
      frameTick++;
      if (frameTick % 4 === 0 && container.clientWidth > 0) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextPins = pinAnchors.map((a) => {
          const v = a.pos().clone().project(camera);
          return {
            id: a.id,
            label: a.label,
            color: a.color,
            x: (v.x * 0.5 + 0.5) * w,
            y: (-v.y * 0.5 + 0.5) * h,
            visible: v.z < 1 && v.x >= -1 && v.x <= 1 && v.y >= -1 && v.y <= 1,
          };
        });
        setProjectedPins(nextPins);
      }
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const switchToFog = () => {
    setRenderMode("fog");
    renderModeRef.current = "fog";
  };
  const switchToTracks = () => {
    setRenderMode("tracks");
    renderModeRef.current = "tracks";
    setAnimEnabled(true);
    animEnabledRef.current = true;
    setIsPlaying(true);
    animPlayingRef.current = true;
  };

  return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // ---------------------------------------------------------------------------
  // 2. Toggle X-Ray Head Cutaway & IEC 61217 Axes
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (headShellMatRef.current) {
      headShellMatRef.current.opacity = xrayHead ? 0.22 : 1.0;
      headShellMatRef.current.needsUpdate = true;
    }
    if (internalHeadGroupRef.current) {
      internalHeadGroupRef.current.visible = xrayHead;
    }
  }, [xrayHead]);

  useEffect(() => {
    if (iecGroupRef.current) iecGroupRef.current.visible = showIEC;
  }, [showIEC]);

  useEffect(() => {
    const isAnthro = showPatient && phantomMode !== "slab";
    const isSlab = showPatient && phantomMode === "slab";
    if (anthroGroupRef.current) anthroGroupRef.current.visible = isAnthro;
    if (slabMeshRef.current) slabMeshRef.current.visible = isSlab;
  }, [showPatient, phantomMode]);

  // Synchronize individual anatomy checkboxes & translucent body opacity live
  useEffect(() => {
    if (skinMatRef.current) {
      skinMatRef.current.opacity = Math.max(0.06, Math.min(1.0, bodyOpacity));
      skinMatRef.current.needsUpdate = true;
    }
    const vis = anatomyVisibility || { body: true, lungs: true, spine: true, heart: true, tumour: true };
    const refs = organRefs.current;
    refs.body.forEach((m) => { m.visible = vis.body !== false; });
    refs.lungs.forEach((m) => { m.visible = vis.lungs !== false; });
    refs.spine.forEach((m) => { m.visible = vis.spine !== false; });
    refs.heart.forEach((m) => { m.visible = vis.heart !== false; });
    refs.tumour.forEach((m) => { m.visible = vis.tumour !== false; });
  }, [anatomyVisibility, bodyOpacity]);

  // Render real Stage A (gamma,n) birth vertices inside head when X-Ray mode is on
  useEffect(() => {
    const grp = birthsGroupRef.current;
    if (!grp) return;
    while (grp.children.length) grp.remove(grp.children[0]);
    if (!stageABirths || stageABirths.length === 0) return;

    const pts = [];
    for (let i = 0; i < Math.min(400, stageABirths.length); i++) {
      const b = stageABirths[i];
      const v = g4To3(b.x_cm, b.y_cm, b.z_cm);
      pts.push(v.x, v.y, v.z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const mat = new THREE.PointsMaterial({ color: "#facc15", size: 0.035 });
    grp.add(new THREE.Points(geo, mat));
  }, [stageABirths]);

  // ---------------------------------------------------------------------------
  // 3. Render P01–P11 Virtual Scoring Spheres (colored by real H*(10))
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const grp = spheresGroupRef.current;
    if (!grp) return;
    while (grp.children.length) grp.remove(grp.children[0]);
    if (!positions.length) return;

    const maxH = Math.max(...positions.map((p) => p.Hstar10_mSv_per_Gy), 1e-6);
    for (const p of positions) {
      const ratio = p.Hstar10_mSv_per_Gy > 0
        ? Math.max(0.08, (Math.log10(p.Hstar10_mSv_per_Gy) - Math.log10(maxH * 1e-4)) / 4.0)
        : 0.05;
      const col = turboColor(ratio);
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 16, 16),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.3 })
      );
      mesh.position.copy(g4To3(p.x_cm, p.y_cm, p.z_cm));
      grp.add(mesh);
    }
  }, [positions]);

  // ---------------------------------------------------------------------------
  // 4. Build Static & Time-Animated Geant4 3D Particle Tracks (Orthogonal Filters)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const grp = trajGroupRef.current;
    if (!grp) return;
    while (grp.children.length) grp.remove(grp.children[0]);
    if (renderMode !== "tracks" || !trajectories.length) {
      animTracksRef.current = [];
      return;
    }

    const uncolSegs = [];
    const fastScatSegs = [];
    const epiScatSegs = [];
    const thermScatSegs = [];
    const gammaSegs = [];
    const compiledAnim = [];
    let maxT = 150000;

    for (let tIdx = 0; tIdx < trajectories.length; tIdx++) {
      const tr = trajectories[tIdx];
      const pdg = tr.pdg || 2112;
      const pts = tr.points;
      const animPts = [];
      // Tiny pulse-width spread (0..6 ns) like real LINAC RF bunch
      const tOffset = (tIdx % 12) * 0.5;

      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const p3 = g4To3(pt[0], pt[1], pt[2]);
        const eMeV = pt[3];
        const scattered = pt[4] === 1;
        const tNs = (pt.length >= 6 ? pt[5] : i * 40.0) + tOffset;
        const inter = pt.length >= 7 ? pt[6] : (i > 0 ? 1 : 0);
        const isTh = eMeV < 5e-7;
        const isFast = eMeV >= 0.1;
        const isEpi = !isTh && !isFast;

        let r = 0.13, g = 0.83, b = 0.93; // Cyan uncollided
        if (pdg === 22) {
          r = 0.98; g = 0.80; b = 0.08; // Gold capture gamma
        } else if (scattered) {
          if (isTh) { r = 0.75; g = 0.52; b = 0.99; }
          else if (isEpi) { r = 0.29; g = 0.87; b = 0.50; }
          else { r = 0.98; g = 0.57; b = 0.24; }
        }

        const energyAllowed = pdg === 22 || (!isTh || showThermal) && (!isEpi || showEpi) && (!isFast || showFast);
        const histAllowed = pdg === 22 || (!scattered ? showUncollided : showRoomScat);
        if (energyAllowed && histAllowed) {
          animPts.push({ x: p3.x, y: p3.y, z: p3.z, t: tNs, r, g, b, inter });
          if (tNs > maxT && tNs < 2.5e6) maxT = tNs;
        }

        if (i > 0 && energyAllowed && histAllowed) {
          const prev = pts[i - 1];
          const pA = g4To3(prev[0], prev[1], prev[2]);
          if (pdg === 22) {
            gammaSegs.push(pA.x, pA.y, pA.z, p3.x, p3.y, p3.z);
          } else if (!scattered) {
            uncolSegs.push(pA.x, pA.y, pA.z, p3.x, p3.y, p3.z);
          } else if (isTh) {
            thermScatSegs.push(pA.x, pA.y, pA.z, p3.x, p3.y, p3.z);
          } else if (isEpi) {
            epiScatSegs.push(pA.x, pA.y, pA.z, p3.x, p3.y, p3.z);
          } else {
            fastScatSegs.push(pA.x, pA.y, pA.z, p3.x, p3.y, p3.z);
          }
        }
      }
      if (animPts.length >= 2) compiledAnim.push({ pdg, pts: animPts });
    }

    animTracksRef.current = compiledAnim;
    animMaxTimeNsRef.current = Math.min(1.5e6, Math.max(50000, maxT));

    const addSegLines = (arr, hex, opacity) => {
      if (!arr.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
      const mat = new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity });
      grp.add(new THREE.LineSegments(geo, mat));
    };

    addSegLines(uncolSegs, "#22d3ee", 0.82);
    addSegLines(fastScatSegs, "#fb923c", 0.62);
    addSegLines(epiScatSegs, "#4ade80", 0.48);
    addSegLines(thermScatSegs, "#c084fc", 0.44);
    addSegLines(gammaSegs, "#facc15", 0.55);
  }, [trajectories, showUncollided, showRoomScat, showFast, showEpi, showThermal, renderMode]);

  // ---------------------------------------------------------------------------
  // 5. Render REAL Geant4 3D Volumetric Cutaway Voxels (Discrete Cube Mode)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const grp = volGroupRef.current;
    if (!grp) return;
    while (grp.children.length) {
      const child = grp.children[0];
      grp.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    }
    if (renderMode !== "voxels" || !volume3d || !volume3d.voxels || !volume3d.voxels.length) return;

    const { nx, ny, nz, xmin, xmax, ymin, ymax, zmin, zmax, voxels } = volume3d;
    const dx = (xmax - xmin) / nx;
    const dy = (ymax - ymin) / ny;
    const dz = (zmax - zmin) / nz;

    const metricIdx = { hstar10: 3, phi_total: 4, phi_fast: 5, phi_thermal: 6, rel_unc: 7 }[activeMetric] ?? 3;
    const filtered = [];
    for (let i = 0; i < voxels.length; i++) {
      const v = voxels[i];
      if (v[2] >= maxZLayer) continue;
      const isV2 = v.length >= 8;
      const relU = isV2 ? v[7] : 0.0;
      if (relU > maxRelUnc) continue;
      const val = isV2 ? v[metricIdx] : v[3];
      if (val > 0) filtered.push([v[0], v[1], v[2], val]);
    }
    if (!filtered.length) return;

    const vals = filtered.map((v) => v[3]);
    const maxV = Math.max(...vals, 1e-6);
    const minLog = Math.log10(maxV * 1e-3);
    const maxLog = Math.log10(maxV);

    const geo = new THREE.BoxGeometry((dx / 100) * 0.96, (dz / 100) * 0.96, (dy / 100) * 0.96);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.65, depthWrite: false });
    const inst = new THREE.InstancedMesh(geo, mat, filtered.length);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < filtered.length; i++) {
      const [ix, iy, iz, val] = filtered[i];
      const xc = xmin + (ix + 0.5) * dx;
      const yc = ymin + (iy + 0.5) * dy;
      const zc = zmin + (iz + 0.5) * dz;
      dummy.position.copy(g4To3(xc, yc, zc));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      const t = activeMetric === "rel_unc"
        ? Math.min(1, Math.max(0, val))
        : (Math.log10(Math.max(val, maxV * 1e-3)) - minLog) / Math.max(1e-6, maxLog - minLog);
      inst.setColorAt(i, turboColor(t));
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    grp.add(inst);
  }, [volume3d, renderMode, activeMetric, maxZLayer, maxRelUnc]);

  // ---------------------------------------------------------------------------
  // 5B. Render REAL Geant4 Volumetric 3D Neutron Fog (Smooth Diffusing Cloud)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const grp = fogGroupRef.current;
    if (!grp) return;
    while (grp.children.length) {
      const child = grp.children[0];
      grp.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    }
    fogMatRef.current = null;
    if (renderMode !== "fog" || !volume3d || !volume3d.voxels || !volume3d.voxels.length) {
      setFogScoredCount(0);
      return;
    }

    const { nx, ny, nz, xmin, xmax, ymin, ymax, zmin, zmax, voxels } = volume3d;
    const dx = (xmax - xmin) / nx;
    const dy = (ymax - ymin) / ny;
    const dz = (zmax - zmin) / nz;
    const metricIdx = { hstar10: 3, phi_total: 4, phi_fast: 5, phi_thermal: 6, rel_unc: 7 }[activeMetric] ?? 3;

    // Populate 3D lookup grid for gentle 6-neighbor diffusion smoothing of MC voxel noise
    const gridSize = nx * ny * nz;
    const rawGrid = new Float32Array(gridSize);
    const activeCells = [];
    let maxV = 1e-12;

    for (let i = 0; i < voxels.length; i++) {
      const v = voxels[i];
      const ix = v[0], iy = v[1], iz = v[2];
      if (iz >= maxZLayer) continue;
      const isV2 = v.length >= 8;
      const relU = isV2 ? v[7] : 0.0;
      if (relU > maxRelUnc) continue;
      const val = isV2 ? v[metricIdx] : v[3];
      if (val <= 0) continue;
      const idx = ix + nx * (iy + ny * iz);
      rawGrid[idx] = val;
      if (val > maxV) maxV = val;
      activeCells.push([ix, iy, iz, idx]);
    }

    if (!activeCells.length) {
      setFogScoredCount(0);
      return;
    }

    // Use 98.5th percentile as upper reference so single outlier voxels don't compress room contrast
    const allVals = activeCells.map((c) => rawGrid[c[3]]).sort((a, b) => a - b);
    const highRef = Math.max(1e-12, allVals[Math.min(allVals.length - 1, Math.floor(allVals.length * 0.985))]);
    const minLog = Math.log10(highRef * 1.0e-3);
    const maxLog = Math.log10(highRef);
    const logSpan = Math.max(1e-6, maxLog - minLog);
    const toNorm = (val) => {
      if (activeMetric === "rel_unc") return Math.min(1, Math.max(0, val));
      return Math.max(0, Math.min(1, (Math.log10(Math.max(val, highRef * 1.0e-3)) - minLog) / logSpan));
    };

    const count = activeCells.length;
    const posArr = new Float32Array(count * 3);
    const colArr = new Float32Array(count * 3);
    const normArr = new Float32Array(count);
    const arrArr = new Float32Array(count);
    const phaseArr = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const [ix, iy, iz, idx] = activeCells[i];
      const centerNorm = toNorm(rawGrid[idx]);

      // Gentle 6-face neighborhood smoothing in normalized log space so fog forms a seamless gas cloud
      let nSum = 0;
      let nCnt = 0;
      const neighbors = [
        [ix - 1, iy, iz], [ix + 1, iy, iz],
        [ix, iy - 1, iz], [ix, iy + 1, iz],
        [ix, iy, iz - 1], [ix, iy, iz + 1],
      ];
      for (let k = 0; k < 6; k++) {
        const [nx0, ny0, nz0] = neighbors[k];
        if (nx0 >= 0 && nx0 < nx && ny0 >= 0 && ny0 < ny && nz0 >= 0 && nz0 < nz) {
          const nv = rawGrid[nx0 + nx * (ny0 + ny * nz0)];
          if (nv > 0) {
            nSum += toNorm(nv);
            nCnt++;
          }
        }
      }
      const smoothNorm = nCnt > 0 ? (0.58 * centerNorm + 0.42 * (nSum / nCnt)) : centerNorm;

      // Exact Geant4 voxel center (cm) with tiny deterministic jitter (+/- 5 cm) to break grid aliasing
      const h1 = Math.sin(ix * 12.9898 + iy * 78.233 + iz * 37.719) * 43758.5453;
      const h2 = Math.sin(ix * 45.164 + iy * 94.673 + iz * 19.191) * 28461.1234;
      const h3 = Math.sin(ix * 91.771 + iy * 13.531 + iz * 63.117) * 19283.7465;
      const jx = ((h1 - Math.floor(h1)) - 0.5) * 10.0;
      const jy = ((h2 - Math.floor(h2)) - 0.5) * 10.0;
      const jz = ((h3 - Math.floor(h3)) - 0.5) * 8.0;

      const xc = xmin + (ix + 0.5) * dx + jx;
      const yc = ymin + (iy + 0.5) * dy + jy;
      const zc = zmin + (iz + 0.5) * dz + jz;
      const p3 = g4To3(xc, yc, zc);

      posArr[i * 3] = p3.x;
      posArr[i * 3 + 1] = p3.y;
      posArr[i * 3 + 2] = p3.z;

      const c = fogColor(smoothNorm);
      colArr[i * 3] = c.r;
      colArr[i * 3 + 1] = c.g;
      colArr[i * 3 + 2] = c.b;

      normArr[i] = smoothNorm;
      phaseArr[i] = h1 - Math.floor(h1);

      // Physical path distance from LINAC head (0, 0, +100 cm): curves naturally around the L-maze baffle!
      let dPathCm;
      if (xc < -350.0 && yc < 110.0) {
        // Inside L-maze leg: distance from head to inner maze corner (-460, 210, 0) + travel down corridor
        const dToCorner = 515.0;
        const dDownMaze = Math.abs(210.0 - yc) + Math.abs(xc + 560.0) * 0.35 + Math.abs(zc) * 0.25;
        dPathCm = dToCorner + dDownMaze;
      } else {
        dPathCm = Math.hypot(xc, yc, zc - 100.0);
      }
      arrArr[i] = Math.max(0.0, Math.min(1.0, dPathCm / 1080.0));
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colArr, 3));
    geo.setAttribute("aNorm", new THREE.BufferAttribute(normArr, 1));
    geo.setAttribute("aArrival", new THREE.BufferAttribute(arrArr, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phaseArr, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: FOG_VERTEX_SHADER,
      fragmentShader: FOG_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uWave: { value: fogSteadyRef.current ? 2.0 : fogWaveRef.current },
        uDensity: { value: fogDensityRef.current },
        uPointScale: { value: 420.0 },
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.NormalBlending,
    });
    fogMatRef.current = mat;

    const fogPoints = new THREE.Points(geo, mat);
    fogPoints.frustumCulled = false;
    grp.add(fogPoints);
    setFogScoredCount(count);
  }, [volume3d, renderMode, activeMetric, maxZLayer, maxRelUnc]);

  // ---------------------------------------------------------------------------
  // 5C. Build Special Transport Visualization Modes (Modes 02 to 07)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const grp = specialGroupRef.current;
    if (!grp) return;
    disposeGroupChildren(grp);
    specialUpdaterRef.current = null;

    if (renderMode === "fog" || renderMode === "tracks") return;
    const gTex = glowTexRef.current || makeGlowSprite();

    let updater = null;
    if (renderMode === "streamlines") {
      updater = buildStreamlinesMode(grp, gTex);
    } else if (renderMode === "wavefront") {
      updater = buildWavefrontMode(grp, gTex);
    } else if (renderMode === "isosurface") {
      updater = buildIsosurfaceMode(grp, volume3d, activeMetric, maxZLayer);
    } else if (renderMode === "slice_plane") {
      updater = buildSlicePlaneMode(grp, volume3d, activeMetric, sliceAxis);
    } else if (renderMode === "capture_gamma") {
      updater = buildCaptureGammaMode(grp, trajectories, gTex);
    } else if (renderMode === "patient_wash") {
      updater = buildPatientWashMode(grp, gTex);
      setShowPatient(true);
      if (cameraRef.current && controlsRef.current && !compact) {
        cameraRef.current.position.set(1.9, 1.55, 2.35);
        controlsRef.current.target.set(0.0, -0.05, 0.05);
        controlsRef.current.update();
      }
    }

    specialUpdaterRef.current = updater;
    if (updater) {
      updater.update(specialPhaseRef.current, performance.now() * 0.001, 420.0);
    }
  }, [renderMode, volume3d, trajectories, activeMetric, maxZLayer, sliceAxis, compact]);

  // Camera HUD helpers
  const resetView = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(4.8, 5.4, 7.6);
    controlsRef.current.target.set(-1.1, 0.0, 0.15);
    controlsRef.current.update();
  };
  const topView = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(-1.1, 11.8, 0.01);
    controlsRef.current.target.set(-1.1, 0.0, 0.0);
    controlsRef.current.update();
  };
  const zoomBy = (factor) => {
    if (!cameraRef.current || !controlsRef.current) return;
    const dir = cameraRef.current.position.clone().sub(controlsRef.current.target);
    dir.multiplyScalar(factor);
    cameraRef.current.position.copy(controlsRef.current.target).add(dir);
    controlsRef.current.update();
  };

  const selectRenderMode = (nextId) => {
    const prev = renderModeRef.current;
    setRenderMode(nextId);
    renderModeRef.current = nextId;
    setModeMenuOpen(false);
    if (nextId === "tracks") {
      setAnimEnabled(true);
      animEnabledRef.current = true;
      setIsPlaying(true);
      animPlayingRef.current = true;
    } else if (nextId === "fog") {
      setFogPlaying(true);
      fogPlayingRef.current = true;
    } else if (nextId !== "voxels") {
      setSpecialPlaying(true);
      specialPlayingRef.current = true;
    }
    if (prev === "patient_wash" && nextId !== "patient_wash") {
      resetView();
    }
    if (onRenderModeChange) onRenderModeChange(nextId);
  };

  const cycleMode = (dir) => {
    const idx = VIZ_MODES.findIndex((m) => m.id === renderMode);
    const nextIdx = (idx + dir + VIZ_MODES.length) % VIZ_MODES.length;
    selectRenderMode(VIZ_MODES[nextIdx].id);
  };

  const activeModeObj = VIZ_MODES.find((m) => m.id === renderMode) || VIZ_MODES[0];
  const isSpecialMode = renderMode !== "fog" && renderMode !== "tracks";
  const showColorScale = ["fog", "slice_plane"].includes(renderMode);
  const showFieldPills = ["fog", "isosurface", "slice_plane"].includes(renderMode);

  return (
    <div className="relative w-full h-full min-h-[340px] rounded-b-2xl overflow-hidden bg-[#0b0c10] select-none">
      <div ref={mountRef} className="w-full h-full" />

      {/* Projected Floating Callout Pins */}
      {showLabels &&
        projectedPins.map(
          (p) =>
            p.visible && (
              <div
                key={p.id}
                style={{ left: p.x, top: p.y }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur-md border border-white/20 text-[10px] font-semibold text-white whitespace-nowrap shadow flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color }} />
                {p.label}
              </div>
            )
        )}

      {/* Top-Left Unified 13-Mode Visualization Selector & Playback HUD (Text-only, zero icons) */}
      {!compact && (
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 bg-black/82 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-1.5 text-[10.5px] text-white shadow-lg max-w-[calc(100%-64px)] z-20">
          {/* Unified Mode Selector Button + Cycle Controls */}
          <div className="relative flex items-center gap-1">
            <button
              onClick={() => cycleMode(-1)}
              className="btn-secondary px-1.5 py-0.5 rounded-lg font-mono text-[10px] cursor-pointer"
              title="Previous Visualization Mode"
            >
              Prev
            </button>
            <button
              onClick={() => setModeMenuOpen((o) => !o)}
              className="btn-primary px-2.5 py-0.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap"
              title="Choose any of the 8 particle transport visualization modes"
            >
              Mode: {activeModeObj.short} ({VIZ_MODES.findIndex((m) => m.id === renderMode) + 1}/{VIZ_MODES.length})
            </button>
            <button
              onClick={() => cycleMode(1)}
              className="btn-secondary px-1.5 py-0.5 rounded-lg font-mono text-[10px] cursor-pointer"
              title="Next Visualization Mode"
            >
              Next
            </button>

            {modeMenuOpen && (
              <div className="absolute left-0 top-8 w-80 max-h-[340px] overflow-y-auto bg-[#090a0e]/95 backdrop-blur-2xl border border-white/20 rounded-xl p-1.5 shadow-2xl z-30 space-y-0.5">
                <div className="px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-widest text-zinc-400 border-b border-white/10 mb-1 flex justify-between">
                  <span>Select Particle Spread Mode ({VIZ_MODES.length})</span>
                  <button onClick={() => setModeMenuOpen(false)} className="text-red-400 hover:text-red-300 cursor-pointer">Close</button>
                </div>
                {VIZ_MODES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => selectRenderMode(m.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg transition cursor-pointer flex items-center justify-between gap-2 ${
                      renderMode === m.id
                        ? "bg-[#075C3B] text-white font-semibold"
                        : "text-zinc-200 hover:bg-white/10"
                    }`}
                  >
                    <span className="truncate text-[11px]">
                      <span className="font-mono opacity-70 mr-1.5">{m.num}</span>
                      {m.label}
                    </span>
                    <span className="text-[9px] font-mono opacity-75 shrink-0">{m.scope}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <span className="text-white/20">|</span>

          {/* Mode 01: Volumetric 3D Neutron Fog Controls */}
          {renderMode === "fog" && volume3d?.voxels?.length > 0 && (
            <>
              <button
                onClick={() => {
                  if (fogSteady) {
                    setFogSteady(false);
                    fogWaveRef.current = 0.02;
                    setFogPlaying(true);
                  } else {
                    setFogPlaying((p) => !p);
                  }
                }}
                className={`${fogPlaying && !fogSteady ? "btn-danger" : "btn-primary"} px-2.5 py-0.5 rounded-lg font-semibold cursor-pointer`}
              >
                {fogPlaying && !fogSteady ? "Pause" : "Play"}
              </button>
              <button
                onClick={() => {
                  setFogSteady(false);
                  fogWaveRef.current = 0.0;
                  setFogWaveVal(0);
                  setFogPlaying(true);
                }}
                className="btn-danger px-2 py-0.5 rounded-lg font-semibold cursor-pointer"
              >
                Reset
              </button>
              <input
                type="range"
                min={0}
                max={1000}
                value={fogSteady ? 1000 : fogWaveVal}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setFogSteady(false);
                  setFogWaveVal(v);
                  fogWaveRef.current = (v / 1000) * 1.32;
                }}
                className="w-16 sm:w-24 accent-[#075C3B] cursor-pointer"
              />
              <button
                onClick={() => setFogSteady((v) => !v)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold cursor-pointer border ${
                  fogSteady ? "bg-[#075C3B]/85 text-white border-white/25" : "bg-white/5 text-zinc-300 border-white/15"
                }`}
              >
                {fogSteady ? "Steady" : "Wave"}
              </button>
              <label className="hidden lg:flex items-center gap-1 text-[10px] text-zinc-300">
                <span>Density</span>
                <input
                  type="range"
                  min={30}
                  max={160}
                  value={Math.round(fogDensity * 100)}
                  onChange={(e) => setFogDensity(Number(e.target.value) / 100)}
                  className="w-14 accent-[#075C3B] cursor-pointer"
                />
              </label>
            </>
          )}

          {/* Mode 12: Straight-Line Geant4 Tracks Controls */}
          {renderMode === "tracks" && trajectories.length > 0 && (
            <>
              <button
                onClick={() => {
                  if (!animEnabled) { setAnimEnabled(true); setIsPlaying(true); }
                  else setIsPlaying((p) => !p);
                }}
                className={`${isPlaying && animEnabled ? "btn-danger" : "btn-primary"} px-2.5 py-0.5 rounded-lg font-semibold cursor-pointer`}
              >
                {isPlaying && animEnabled ? "Pause" : "Play"}
              </button>
              <button
                onClick={() => {
                  animProgressRef.current = 0.0;
                  setSliderVal(0);
                  setSimTimeNs(0.8);
                  setAnimEnabled(true);
                }}
                className="btn-danger px-2 py-0.5 rounded-lg font-semibold cursor-pointer"
              >
                Reset
              </button>
              <input
                type="range"
                min={0}
                max={1000}
                value={sliderVal}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setAnimEnabled(true);
                  setSliderVal(v);
                  animProgressRef.current = v / 1000;
                }}
                className="w-20 sm:w-24 accent-[#075C3B] cursor-pointer"
              />
              <span className="font-mono font-bold text-white min-w-[58px] text-right">
                {formatSimTime(simTimeNs)}
              </span>
              <button
                onClick={() => setAnimEnabled((v) => !v)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold cursor-pointer border ${
                  animEnabled ? "bg-[#075C3B]/80 text-white border-white/25" : "bg-white/5 text-zinc-300 border-white/15"
                }`}
              >
                {animEnabled ? `Live (${activeMovingCount})` : "Static"}
              </button>
            </>
          )}

          {/* Modes 02 to 07: Unified Playback / Mode-Specific Controls */}
          {isSpecialMode && (
            <>
              <button
                onClick={() => setSpecialPlaying((p) => !p)}
                className={`${specialPlaying ? "btn-danger" : "btn-primary"} px-2.5 py-0.5 rounded-lg font-semibold cursor-pointer`}
              >
                {specialPlaying ? "Pause" : "Play"}
              </button>
              <button
                onClick={() => {
                  specialPhaseRef.current = 0.0;
                  setSpecialPhaseVal(0);
                  setSpecialPlaying(true);
                }}
                className="btn-danger px-2 py-0.5 rounded-lg font-semibold cursor-pointer"
              >
                Reset
              </button>
              <input
                type="range"
                min={0}
                max={1000}
                value={specialPhaseVal}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSpecialPhaseVal(v);
                  specialPhaseRef.current = v / 1000;
                  if (specialUpdaterRef.current) {
                    specialUpdaterRef.current.update(v / 1000, performance.now() * 0.001, 420.0);
                  }
                }}
                className="w-16 sm:w-24 accent-[#075C3B] cursor-pointer"
              />

              {renderMode === "slice_plane" && (
                <div className="flex items-center gap-1">
                  {[
                    ["z", "Z Floor-Ceil"],
                    ["x", "X Wall-Maze"],
                    ["y", "Y Front-Back"],
                  ].map(([ax, lbl]) => (
                    <button
                      key={ax}
                      onClick={() => setSliceAxis(ax)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer ${
                        sliceAxis === ax ? "bg-[#075C3B] text-white" : "bg-white/8 text-zinc-300 hover:text-white"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}

              {renderMode === "capture_gamma" && (
                <span className="hidden md:inline text-[10px] px-2 py-0.5 rounded-full bg-white/8 border border-white/15 text-zinc-200">
                  Violet n → Magenta Capture → Gold 2.22 MeV / 478 keV γ
                </span>
              )}

              {renderMode === "patient_wash" && (
                <span className="hidden md:inline text-[10px] px-2 py-0.5 rounded-full bg-white/8 border border-white/15 text-zinc-200">
                  Narrow Gold X-Ray vs. Whole-Body Neutron Wash
                </span>
              )}
            </>
          )}
        </div>
      )}

      {/* Right-side Text-Only Camera Controls (Zero icons outside sidebar) */}
      {!compact && (
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          {[
            { label: "Home", title: "Isometric Home View", onClick: resetView },
            { label: "+", title: "Zoom In", onClick: () => zoomBy(0.82) },
            { label: "-", title: "Zoom Out", onClick: () => zoomBy(1.22) },
            { label: "Top", title: "Top Floorplan View", onClick: topView },
          ].map((btn, idx) => (
            <button
              key={idx}
              title={btn.title}
              onClick={btn.onClick}
              className="px-2 h-7 rounded-lg bg-black/75 hover:bg-[#075C3B] text-white text-[10px] font-semibold border border-white/20 flex items-center justify-center shadow transition cursor-pointer backdrop-blur-md"
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}

      {/* Bottom-Left Legend, Field Pills & Quick View Toggles */}
      {!compact && (
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto flex flex-wrap items-center gap-1 bg-black/80 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-1.5 text-[10px] text-white">
          {renderMode === "tracks" ? (
            <>
              <button
                onClick={() => setShowUncollided((v) => !v)}
                className={`px-2 py-0.5 rounded-md flex items-center gap-1.5 cursor-pointer border ${showUncollided ? "bg-white/12 text-white border-white/25" : "border-transparent opacity-40"}`}
              >
                <span className="w-2 h-0.5 bg-cyan-400 inline-block" /> Uncol
              </button>
              <button
                onClick={() => setShowRoomScat((v) => !v)}
                className={`px-2 py-0.5 rounded-md cursor-pointer border ${showRoomScat ? "bg-white/12 text-white border-white/25" : "border-transparent opacity-40"}`}
              >
                R-Scat
              </button>
              <span className="text-white/20">·</span>
              <button
                onClick={() => setShowFast((v) => !v)}
                className={`px-2 py-0.5 rounded-md flex items-center gap-1.5 cursor-pointer border ${showFast ? "bg-white/12 text-white border-white/25" : "border-transparent opacity-40"}`}
              >
                <span className="w-2 h-0.5 bg-amber-400 inline-block" /> Fast
              </button>
              <button
                onClick={() => setShowEpi((v) => !v)}
                className={`px-2 py-0.5 rounded-md flex items-center gap-1.5 cursor-pointer border ${showEpi ? "bg-white/12 text-white border-white/25" : "border-transparent opacity-40"}`}
              >
                <span className="w-2 h-0.5 bg-emerald-400 inline-block" /> Epi
              </button>
              <button
                onClick={() => setShowThermal((v) => !v)}
                className={`px-2 py-0.5 rounded-md flex items-center gap-1.5 cursor-pointer border ${showThermal ? "bg-white/12 text-white border-white/25" : "border-transparent opacity-40"}`}
              >
                <span className="w-2 h-0.5 bg-purple-400 inline-block" /> Th
              </button>
            </>
          ) : showFieldPills ? (
            <>
              {[
                ["hstar10", "H*(10)"],
                ["phi_total", "Total Φ"],
                ["phi_fast", "Fast"],
                ["phi_thermal", "Thermal"],
              ].map(([mId, mLbl]) => (
                <button
                  key={mId}
                  onClick={() => setActiveMetric(mId)}
                  className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer border ${
                    activeMetric === mId
                      ? "bg-white/15 text-white border-white/30"
                      : "border-transparent text-zinc-400 hover:text-white"
                  }`}
                >
                  {mLbl}
                </button>
              ))}
            </>
          ) : (
            <span className="px-1.5 text-zinc-200 font-semibold">
              {activeModeObj.label} ({activeModeObj.scope})
            </span>
          )}
          <span className="text-white/20">|</span>
          <button
            onClick={() => selectRenderMode("fog")}
            className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer whitespace-nowrap ${renderMode === "fog" ? "bg-[#075C3B] text-white" : "hover:bg-white/10 text-zinc-300"}`}
          >
            3D Fog
          </button>
          <button
            onClick={() => selectRenderMode("tracks")}
            className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer whitespace-nowrap ${renderMode === "tracks" ? "bg-[#075C3B] text-white" : "hover:bg-white/10 text-zinc-300"}`}
          >
            Straight Lines
          </button>
          <span className="text-white/20">|</span>
          <button
            onClick={() => setXrayHead((v) => !v)}
            className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer whitespace-nowrap ${xrayHead ? "bg-[#075C3B] text-white" : "hover:bg-white/10 text-zinc-300"}`}
          >
            X-Ray
          </button>
          <button
            onClick={() => setShowIEC((v) => !v)}
            className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer whitespace-nowrap ${showIEC ? "bg-[#075C3B] text-white" : "hover:bg-white/10 text-zinc-300"}`}
          >
            IEC
          </button>
          <button
            onClick={() => setShowPatient((v) => !v)}
            className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer whitespace-nowrap ${showPatient ? "bg-[#075C3B] text-white" : "hover:bg-white/10 text-zinc-300"}`}
          >
            Patient
          </button>
          <button
            onClick={() => setShowLabels((v) => !v)}
            className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer whitespace-nowrap ${showLabels ? "bg-white/20 text-white" : "hover:bg-white/10 text-zinc-400"}`}
          >
            Pins
          </button>
        </div>
      )}

      {/* Bottom-Right Compact False-Colour Scale Legend (Positioned clear of bottom control bar) */}
      {!compact && showColorScale && volume3d?.voxels?.length > 0 && (
        <div className="hidden md:flex absolute bottom-12 right-3 items-center gap-2 bg-black/78 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-1.5 text-[9.5px] text-zinc-300 font-mono">
          <span>Low</span>
          <div
            className="w-20 h-2 rounded-full border border-white/15"
            style={{
              background:
                "linear-gradient(90deg, #382ec7 0%, #1499fa 28%, #2ee680 56%, #f5ad14 80%, #ff291f 100%)",
            }}
          />
          <span>High</span>
        </div>
      )}
    </div>
  );
}
