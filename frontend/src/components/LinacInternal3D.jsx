import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const STAGES = [
  {
    id: 1,
    name: "Electron Gun",
    scope: "Explanatory",
    color: "text-sky-300",
    summary: "Heated cathode filament emits a focused pulse of ~50 keV electrons into the vacuum structure.",
  },
  {
    id: 2,
    name: "RF Waveguide",
    scope: "Explanatory",
    color: "text-cyan-300",
    summary: "Standing 2.856 GHz microwave electric fields accelerate electron bunches along copper cavities up to 15.2 MeV.",
  },
  {
    id: 3,
    name: "270° Bending Magnet",
    scope: "Explanatory",
    color: "text-indigo-300",
    summary: "Achromatic bending magnet coils deflect the horizontal 15.2 MeV electron beam downward onto the target axis.",
  },
  {
    id: 4,
    name: "Tungsten Target",
    scope: "Geant4 Stage A",
    color: "text-amber-300",
    summary: "Relativistic electrons strike G4_W + G4_Cu backing, producing a forward-peaked bremsstrahlung X-ray spectrum.",
  },
  {
    id: 5,
    name: "Beam Shaping (FF / FFF)",
    scope: "Geant4 Stage A",
    color: "text-yellow-300",
    summary: "Primary tungsten collimator defines the cone; optional flattening filter produces a uniform dose profile (removed in FFF mode).",
  },
  {
    id: 6,
    name: "Monitor Chamber",
    scope: "Geant4 Stage A",
    color: "text-emerald-300",
    summary: "Dual transmission ionization chamber measures real-time photon output (MU) and beam symmetry.",
  },
  {
    id: 7,
    name: "Jaws & MLC",
    scope: "Geant4 Stage A",
    color: "text-teal-300",
    summary: "Upper/lower tungsten jaws and moving multi-leaf collimator (MLC) leaves conform the X-ray beam to the tumour shape.",
  },
  {
    id: 8,
    name: "Photoneutrons & Patient",
    scope: "Geant4 Stage A + B",
    color: "text-rose-300",
    summary: "High-energy photons trigger (γ,n) reactions in W/Pb head nuclei, emitting isotropic photoneutrons into the bunker while the shaped X-ray beam delivers dose to the tumour and distributes entrance/exit dose across surrounding tissue as the gantry rotates.",
  },
];

function makeGlowTex() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.85)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/**
 * Interactive 3D 8-Stage LINAC Internal Beam-Generation & Photoneutron Animation
 * Clearly distinguishes Explanatory Stages (1-3) from Directly Simulated Geant4 Stages (4-8).
 */
export default function LinacInternal3D({ stageABirths = [] }) {
  const mountRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [fffMode, setFffMode] = useState(false);
  const [rotateGantry, setRotateGantry] = useState(false);
  const [activeStage, setActiveStage] = useState(1);

  const playingRef = useRef(true);
  const fffRef = useRef(false);
  const rotateRef = useRef(false);
  const clockRef = useRef(0); // [0..16] seconds cycle (2s per stage)
  const ffMeshRef = useRef(null);
  const mlcLeftRef = useRef([]);
  const mlcRightRef = useRef([]);
  const gantryGrpRef = useRef(null);

  useEffect(() => { playingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => {
    fffRef.current = fffMode;
    if (ffMeshRef.current) ffMeshRef.current.visible = !fffMode;
  }, [fffMode]);
  useEffect(() => { rotateRef.current = rotateGantry; }, [rotateGantry]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0b1324");

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(3.2, 1.35, 3.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(-0.2, 0.45, 0);

    scene.add(new THREE.HemisphereLight("#e2e8f0", "#1e293b", 1.0));
    const key = new THREE.DirectionalLight("#ffffff", 1.35);
    key.position.set(4, 6, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight("#38bdf8", 0.7);
    rim.position.set(-5, 2, -4);
    scene.add(rim);

    // Subtle floor grid
    const grid = new THREE.GridHelper(10, 20, "#334155", "#1e293b");
    grid.position.y = -1.15;
    scene.add(grid);

    // -------------------------------------------------------------------------
    // ROTATING GANTRY ASSEMBLY (Cutaway C-Arm revealing internal accelerator!)
    // Origin (0, 0, 0) = Isocentre (Tumour inside supine anthropomorphic phantom)
    // -------------------------------------------------------------------------
    const gantryGrp = new THREE.Group();
    gantryGrpRef.current = gantryGrp;
    scene.add(gantryGrp);

    // Translucent outer cutaway gantry shell
    const shellMat = new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      roughness: 0.35,
      metalness: 0.25,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const armShell = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 2.35), shellMat);
    armShell.position.set(0, 1.38, -0.95);
    gantryGrp.add(armShell);
    const headShell = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.92, 32), shellMat);
    headShell.position.set(0, 0.88, 0);
    gantryGrp.add(headShell);

    // 1. Electron Gun (rear of arm at z = -2.05, y = 1.42)
    const gunMat = new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: "#0284c7", emissiveIntensity: 0.65 });
    const gunMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.28, 24), gunMat);
    gunMesh.rotation.x = Math.PI / 2;
    gunMesh.position.set(0, 1.42, -2.02);
    gantryGrp.add(gunMesh);

    // 2. RF Accelerating Waveguide (copper cavity rings along z = -1.80 -> -0.50, y = 1.42)
    const copperMat = new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.28, metalness: 0.82 });
    const wgCore = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.28, 24), copperMat);
    wgCore.rotation.x = Math.PI / 2;
    wgCore.position.set(0, 1.42, -1.18);
    gantryGrp.add(wgCore);
    for (let i = 0; i < 11; i++) {
      const cavity = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 12, 24), copperMat);
      cavity.position.set(0, 1.42, -1.78 + i * 0.12);
      gantryGrp.add(cavity);
    }

    // 3. 270-degree Bending Magnet Coils (centered around z = -0.18, y = 1.42 -> curves down to x=0, z=0)
    const magnetMat = new THREE.MeshStandardMaterial({ color: "#6366f1", roughness: 0.35, metalness: 0.65 });
    const magnetTorus = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 16, 36, Math.PI * 1.5), magnetMat);
    magnetTorus.rotation.y = Math.PI / 2;
    magnetTorus.rotation.z = -Math.PI * 0.25;
    magnetTorus.position.set(0, 1.42, -0.22);
    gantryGrp.add(magnetTorus);

    // 4. Tungsten Target + Copper Backing (y = 1.18, z = 0)
    const targetW = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.035, 24),
      new THREE.MeshStandardMaterial({ color: "#f97316", emissive: "#ea580c", emissiveIntensity: 0.7, metalness: 0.7 })
    );
    targetW.position.set(0, 1.18, 0);
    gantryGrp.add(targetW);

    // 5. Primary Collimator (tungsten frustum) + Flattening Filter cone (toggleable for FFF)
    const primCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.17, 0.16, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: "#64748b", roughness: 0.4, metalness: 0.8, side: THREE.DoubleSide })
    );
    primCol.position.set(0, 1.05, 0);
    gantryGrp.add(primCol);

    const ffCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.095, 0.08, 24),
      new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.3, metalness: 0.75 })
    );
    ffCone.position.set(0, 0.94, 0);
    ffMeshRef.current = ffCone;
    gantryGrp.add(ffCone);

    // 6. Dual Monitor Ionization Chamber (y = 0.84)
    const monChamber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.035, 28),
      new THREE.MeshStandardMaterial({ color: "#10b981", emissive: "#059669", emissiveIntensity: 0.4, transparent: true, opacity: 0.8 })
    );
    monChamber.position.set(0, 0.84, 0);
    gantryGrp.add(monChamber);

    // 7. Secondary Jaws & Animated Multi-Leaf Collimator (MLC) Banks (y = 0.68 and 0.56)
    const jawMat = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.35, metalness: 0.85 });
    const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.28), jawMat);
    jawL.position.set(-0.14, 0.69, 0);
    gantryGrp.add(jawL);
    const jawR = jawL.clone();
    jawR.position.x = 0.14;
    gantryGrp.add(jawR);

    const mlcMat = new THREE.MeshStandardMaterial({ color: "#0ea5e9", roughness: 0.3, metalness: 0.8 });
    mlcLeftRef.current = [];
    mlcRightRef.current = [];
    for (let i = 0; i < 9; i++) {
      const zPos = -0.12 + i * 0.03;
      const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.022), mlcMat);
      leafL.position.set(-0.14, 0.58, zPos);
      gantryGrp.add(leafL);
      mlcLeftRef.current.push(leafL);

      const leafR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.022), mlcMat);
      leafR.position.set(0.14, 0.58, zPos);
      gantryGrp.add(leafR);
      mlcRightRef.current.push(leafR);
    }

    // Shaped Clinical Photon Beam Cone (extends from target through jaws/MLC into patient)
    const beamCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 1.35, 32, 1, true),
      new THREE.MeshBasicMaterial({
        color: "#fde047",
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beamCone.position.set(0, 0.48, 0);
    gantryGrp.add(beamCone);

    // -------------------------------------------------------------------------
    // SUPINE ANTHROPOMORPHIC PHANTOM & COUCH AT ISOCENTRE (0, 0, 0)
    // -------------------------------------------------------------------------
    const couch = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.06, 1.85),
      new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.6 })
    );
    couch.position.set(0, -0.22, 0.12);
    scene.add(couch);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: "#f1c2a0",
      transparent: true,
      opacity: 0.32,
      roughness: 0.5,
      depthWrite: false,
    });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.52, 12, 24), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, -0.02, 0.08);
    scene.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20), bodyMat);
    head.position.set(0, 0.0, -0.44);
    scene.add(head);

    // Internal Organs: Lungs, Spine & Tumour Target at exact Isocentre (0, 0, 0)
    const lungMat = new THREE.MeshStandardMaterial({ color: "#38bdf8", transparent: true, opacity: 0.45 });
    const lungL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 8, 16), lungMat);
    lungL.rotation.x = Math.PI / 2;
    lungL.position.set(0.085, 0.0, -0.08);
    scene.add(lungL);
    const lungR = lungL.clone();
    lungR.position.x = -0.085;
    scene.add(lungR);

    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.04, 0.56),
      new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.4 })
    );
    spine.position.set(0, -0.12, 0.05);
    scene.add(spine);

    const tumour = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 20, 20),
      new THREE.MeshStandardMaterial({ color: "#ef4444", emissive: "#dc2626", emissiveIntensity: 0.8 })
    );
    tumour.position.set(0, 0, 0);
    scene.add(tumour);

    // -------------------------------------------------------------------------
    // ANIMATED PARTICLE POOLS: Electrons (Blue) -> Photons (Gold) -> Photoneutrons (Cyan)
    // -------------------------------------------------------------------------
    const glowTex = makeGlowTex();
    const makePool = (count, size) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      const mat = new THREE.PointsMaterial({
        size,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      gantryGrp.add(pts);
      return pts;
    };

    const N_E = 48;
    const N_G = 80;
    const N_N = 90;
    const ePts = makePool(N_E, 0.11);
    const gPts = makePool(N_G, 0.10);
    const nPts = makePool(N_N, 0.13);

    // Precompute deterministic isotropic directions for photoneutrons originating inside W/Pb head
    const nSeeds = Array.from({ length: N_N }, (_, i) => {
      const b = stageABirths.length ? stageABirths[i % stageABirths.length] : null;
      const th = Math.acos(1 - 2 * ((i * 0.6180339) % 1));
      const ph = i * 2.39996;
      return {
        ox: b ? (b.x_cm / 100) * 0.8 : (Math.sin(i * 3.1) * 0.09),
        oy: b ? Math.max(0.60, Math.min(1.18, b.z_cm / 100)) : (0.72 + (i % 5) * 0.09),
        oz: b ? (-b.y_cm / 100) * 0.8 : (Math.cos(i * 2.7) * 0.09),
        dx: Math.sin(th) * Math.cos(ph),
        dy: Math.cos(th),
        dz: Math.sin(th) * Math.sin(ph),
        phase: (i / N_N),
      };
    });

    let animId = 0;
    let lastNow = performance.now();
    let frame = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      controls.update();

      if (playingRef.current) {
        clockRef.current = (clockRef.current + dt) % 16.0;
      }
      const t = clockRef.current;
      const stageIdx = Math.min(8, Math.floor(t / 2.0) + 1);

      // Optional gantry arc rotation demonstrating entrance-dose distribution across surrounding tissue
      if (rotateRef.current && gantryGrpRef.current) {
        gantryGrpRef.current.rotation.z = Math.sin(now * 0.00055) * 1.15;
      } else if (gantryGrpRef.current) {
        gantryGrpRef.current.rotation.z *= 0.92;
      }

      // Animate MLC leaves subtly conforming to circular tumour field
      for (let i = 0; i < mlcLeftRef.current.length; i++) {
        const d = (i - 4) / 4;
        const aperture = 0.055 + 0.05 * Math.sqrt(Math.max(0, 1 - d * d)) + 0.012 * Math.sin(now * 0.002 + i * 0.5);
        mlcLeftRef.current[i].position.x = -0.08 - aperture;
        mlcRightRef.current[i].position.x = 0.08 + aperture;
      }

      // 1) Update Electron Bunch (Gun -> Waveguide -> 270 deg Bending Magnet -> Target)
      const ePos = ePts.geometry.attributes.position.array;
      const eCol = ePts.geometry.attributes.color.array;
      for (let i = 0; i < N_E; i++) {
        const u = ((t * 0.45) + i / N_E) % 1.0;
        let x = 0, y = 1.42, z = -2.0;
        if (u < 0.68) {
          // Accelerating waveguide
          const s = u / 0.68;
          z = -2.02 + s * 1.78;
          y = 1.42;
        } else {
          // 270-degree bending arc curving smoothly downward onto target (0, 1.18, 0)
          const a = ((u - 0.68) / 0.32) * (Math.PI * 1.5);
          z = -0.24 + Math.cos(a - Math.PI * 0.5) * 0.24;
          y = 1.42 + Math.sin(a - Math.PI * 0.5) * 0.24;
          if (u > 0.94) {
            const drop = (u - 0.94) / 0.06;
            z = z * (1 - drop);
            y = 1.42 - 0.24 * drop;
          }
        }
        ePos[i * 3] = x + Math.sin(i * 7.3) * 0.012;
        ePos[i * 3 + 1] = y;
        ePos[i * 3 + 2] = z;
        // Energy ramp color: soft blue -> intense electric cyan-white
        eCol[i * 3] = 0.15 + 0.65 * u;
        eCol[i * 3 + 1] = 0.60 + 0.35 * u;
        eCol[i * 3 + 2] = 1.0;
      }
      ePts.geometry.attributes.position.needsUpdate = true;
      ePts.geometry.attributes.color.needsUpdate = true;

      // 2) Update Bremsstrahlung X-Ray Photons (Target -> Collimator -> FF/FFF -> Monitor -> MLC -> Tumour)
      const gPos = gPts.geometry.attributes.position.array;
      const gCol = gPts.geometry.attributes.color.array;
      for (let i = 0; i < N_G; i++) {
        const u = ((t * 0.55) + i / N_G) % 1.0;
        const spread = fffRef.current ? 0.14 : 0.20;
        const ang = i * 2.39996;
        const rad = spread * u * ((i % 7) / 7);
        const y = 1.18 - u * 1.42; // Passes through target, filter, monitor, MLC, tumour (y=0), and exit tissue
        gPos[i * 3] = Math.cos(ang) * rad;
        gPos[i * 3 + 1] = y;
        gPos[i * 3 + 2] = Math.sin(ang) * rad;
        gCol[i * 3] = 1.0;
        gCol[i * 3 + 1] = y < 0.08 && y > -0.08 ? 0.35 : 0.85;
        gCol[i * 3 + 2] = 0.15;
      }
      gPts.geometry.attributes.position.needsUpdate = true;
      gPts.geometry.attributes.color.needsUpdate = true;

      // 3) Update Isotropic Photoneutrons Emerging from W/Pb Head Nuclei into Treatment Room
      const nPos = nPts.geometry.attributes.position.array;
      const nCol = nPts.geometry.attributes.color.array;
      for (let i = 0; i < N_N; i++) {
        const s = nSeeds[i];
        const u = ((t * 0.28) + s.phase) % 1.0;
        const dist = u * 2.2;
        nPos[i * 3] = s.ox + s.dx * dist;
        nPos[i * 3 + 1] = s.oy + s.dy * dist;
        nPos[i * 3 + 2] = s.oz + s.dz * dist;
        // Fade smoothly as neutrons enter the bunker
        const fade = Math.max(0.15, 1.0 - u * 0.75);
        nCol[i * 3] = 0.12 * fade;
        nCol[i * 3 + 1] = 0.92 * fade;
        nCol[i * 3 + 2] = 0.98 * fade;
      }
      nPts.geometry.attributes.position.needsUpdate = true;
      nPts.geometry.attributes.color.needsUpdate = true;

      renderer.render(scene, camera);
      frame++;
      if (frame % 10 === 0) {
        setActiveStage(stageIdx);
      }
    };
    animate();

    const onResize = () => {
      if (!container || container.clientWidth === 0) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    };
  }, [stageABirths]);

  const currentInfo = STAGES[activeStage - 1] || STAGES[0];

  return (
    <div className="space-y-3">
      {/* Scope Transparency Banner */}
      <div className="glass-panel px-4 py-3 text-xs text-zinc-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-semibold text-white">Scientific Scope Distinction:</span>{" "}
          Stages 1 to 3 (Electron Gun, RF Waveguide, 270° Bending Magnet) are an <strong className="text-white">explanatory accelerator animation</strong>; Stages 4 to 8 (Tungsten Target Bremsstrahlung, Head Photoneutrons, and Bunker Transport) are <strong className="text-white">directly simulated in Geant4 11.5.0 MT</strong>.
        </div>
        <div className="flex items-center gap-3 text-[11px] text-zinc-300">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-sky-400" /> Electrons (e⁻)</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-400" /> Photons (γ)</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-300" /> Photoneutrons (n)</span>
        </div>
      </div>

      <div className="relative bg-[#08090c] rounded-2xl border border-white/12 overflow-hidden h-[430px]">
        <div ref={mountRef} className="w-full h-full" />

        {/* Top-Left Text-Only Playback & Mode Controls (No icons outside sidebar) */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 bg-black/75 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-1.5 text-[11px] text-white">
          <button
            onClick={() => setIsPlaying((p) => !p)}
            className={`${isPlaying ? "btn-danger" : "btn-primary"} px-3 py-1 rounded-lg font-semibold cursor-pointer`}
          >
            {isPlaying ? "Pause" : "Play"}
          </button>
          <button
            onClick={() => { clockRef.current = 0; setActiveStage(1); }}
            className="btn-danger px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
          >
            Reset
          </button>
          <span className="text-white/20">|</span>
          <button
            onClick={() => setFffMode((v) => !v)}
            className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${fffMode ? "btn-primary" : "btn-secondary"}`}
          >
            {fffMode ? "FFF (Filter Out)" : "Flattening Filter In"}
          </button>
          <button
            onClick={() => setRotateGantry((v) => !v)}
            className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${rotateGantry ? "btn-primary" : "btn-secondary"}`}
          >
            {rotateGantry ? "Gantry Arc: On" : "Rotate Gantry"}
          </button>
        </div>

        {/* Bottom Active Stage Narration Card */}
        <div className="absolute bottom-3 left-3 right-3 bg-black/80 backdrop-blur-md border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white flex flex-wrap items-center justify-between gap-2">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white">
                Stage {currentInfo.id} of 8: {currentInfo.name}
              </span>
              <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                currentInfo.scope === "Explanatory"
                  ? "bg-white/10 border-white/25 text-zinc-200"
                  : "bg-[#075C3B]/80 border-white/25 text-white"
              }`}>
                {currentInfo.scope}
              </span>
            </div>
            <p className="text-[11px] text-zinc-300 mt-1 leading-snug">{currentInfo.summary}</p>
          </div>
        </div>
      </div>

      {/* Interactive 8-Stage Storyboard Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {STAGES.map((st) => (
          <button
            key={st.id}
            onClick={() => {
              clockRef.current = (st.id - 1) * 2.0 + 0.1;
              setActiveStage(st.id);
            }}
            className={`text-left px-3 py-2.5 rounded-xl border text-[10.5px] transition cursor-pointer ${
              activeStage === st.id
                ? "bg-[#075C3B] text-white border-white/25 shadow-lg"
                : "bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 border-white/12"
            }`}
          >
            <div className="font-mono font-bold opacity-70">0{st.id}</div>
            <div className="font-semibold leading-tight mt-0.5 text-white">{st.name}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
