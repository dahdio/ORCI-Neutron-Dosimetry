import * as THREE from "three";

// Map Geant4 (x_cm, y_cm, z_cm) [Z-up] -> Three.js (x_m, y_m, z_m) [Y-up, right-handed]
export const g4To3 = (xCm, yCm, zCm) => new THREE.Vector3(xCm / 100, zCm / 100, -yCm / 100);

export const VIZ_MODES = [
  { id: "fog", num: "01", label: "Volumetric 3D Neutron Fog", short: "01 · 3D Fog", scope: "Geant4 48×32×14 Grid" },
  { id: "streamlines", num: "02", label: "Curved Flow Streamlines (Net J)", short: "02 · Streamlines", scope: "Geant4 Net Maze Flow" },
  { id: "wavefront", num: "03", label: "Spherical Wavefront & Wall Echoes", short: "03 · Wavefront", scope: "Direct vs. Albedo Echo" },
  { id: "isosurface", num: "04", label: "3D Nested Isosurface Dose Shells", short: "04 · Isosurfaces", scope: "Geant4 Threshold Shells" },
  { id: "pinball", num: "05", label: "Pinball Random-Walk & Bounce Ripples", short: "05 · Pinball Walk", scope: "Geant4 Multi-Bounce" },
  { id: "wall_albedo", num: "06", label: "Wall-Albedo Thermal Camera Map", short: "06 · Wall Albedo", scope: "Geant4 Surface Flux" },
  { id: "energy_split", num: "07", label: "Fast Spotlight vs. Thermal Bath", short: "07 · Fast vs. Thermal", scope: "Geant4 Dual Energy" },
  { id: "slice_plane", num: "08", label: "Interactive Gliding Slice Scanner", short: "08 · Slice Scanner", scope: "Geant4 Live Cut Plane" },
  { id: "capture_gamma", num: "09", label: "Capture-Gamma Fireworks Cascade", short: "09 · Capture Gammas", scope: "Geant4 n -> gamma" },
  { id: "patient_wash", num: "10", label: "Whole-Body Tissue Wash vs. X-Ray", short: "10 · Patient Wash", scope: "ICRP 110 Organ Exposure" },
  { id: "mach_cone", num: "11", label: "3D Mach-Cone Wake (Blue/Red/Green)", short: "11 · Mach-Cone Wake", scope: "Conceptual / Detector Scale" },
  { id: "tracks", num: "12", label: "Straight-Line Geant4 Tracks", short: "12 · Straight Lines", scope: "Geant4 Time-Sliced" },
  { id: "voxels", num: "13", label: "Discrete 3D Cutaway Voxels", short: "13 · 3D Voxels", scope: "Geant4 25 cm Cubes" },
];

export function disposeGroupChildren(grp) {
  if (!grp) return;
  while (grp.children.length) {
    const child = grp.children[0];
    grp.remove(child);
    child.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        } else {
          if (obj.material.map) obj.material.map.dispose();
          obj.material.dispose();
        }
      }
    });
  }
}

export function makeSoftDiscTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0.0, "rgba(255,255,255,1)");
  grad.addColorStop(0.32, "rgba(255,255,255,0.85)");
  grad.addColorStop(0.72, "rgba(255,255,255,0.22)");
  grad.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

// Smooth false-colour ramp matching Volumetric 3D Fog: indigo -> blue -> emerald -> amber -> crimson
export function radiationRgb(t) {
  const x = Math.max(0, Math.min(1, t));
  if (x < 0.25) {
    const u = x / 0.25;
    return [0.22 - 0.14 * u, 0.18 + 0.42 * u, 0.78 + 0.20 * u];
  }
  if (x < 0.52) {
    const u = (x - 0.25) / 0.27;
    return [0.08 + 0.10 * u, 0.60 + 0.30 * u, 0.98 - 0.48 * u];
  }
  if (x < 0.78) {
    const u = (x - 0.52) / 0.26;
    return [0.18 + 0.78 * u, 0.90 - 0.22 * u, 0.50 - 0.42 * u];
  }
  const u = (x - 0.78) / 0.22;
  return [0.96 + 0.04 * u, 0.68 - 0.52 * u, 0.08 + 0.04 * u];
}

// Helper: extract dense 3D lookup Float32Array from volume3d for a given metric
export function buildVolumeGrid(volume3d, metric = "hstar10", maxRelUnc = 1.0) {
  if (!volume3d || !volume3d.voxels || !volume3d.voxels.length) return null;
  const { nx, ny, nz, xmin, xmax, ymin, ymax, zmin, zmax, voxels } = volume3d;
  const metricIdx = { hstar10: 3, phi_total: 4, phi_fast: 5, phi_thermal: 6, rel_unc: 7 }[metric] ?? 3;
  const grid = new Float32Array(nx * ny * nz);
  const vals = [];
  for (let i = 0; i < voxels.length; i++) {
    const v = voxels[i];
    const isV2 = v.length >= 8;
    const relU = isV2 ? v[7] : 0.0;
    if (relU > maxRelUnc) continue;
    const val = isV2 ? v[metricIdx] : v[3];
    if (val > 0) {
      grid[v[0] + nx * (v[1] + ny * v[2])] = val;
      vals.push(val);
    }
  }
  if (!vals.length) return null;
  vals.sort((a, b) => a - b);
  const highRef = Math.max(1e-12, vals[Math.min(vals.length - 1, Math.floor(vals.length * 0.985))]);
  const lowRef = highRef * 1e-3;
  const minLog = Math.log10(lowRef);
  const maxLog = Math.log10(highRef);
  return { nx, ny, nz, xmin, xmax, ymin, ymax, zmin, zmax, grid, highRef, lowRef, minLog, maxLog, logSpan: Math.max(1e-6, maxLog - minLog) };
}

function normGridVal(g, val, metric) {
  if (val <= 0) return 0;
  if (metric === "rel_unc") return Math.max(0, Math.min(1, val));
  return Math.max(0, Math.min(1, (Math.log10(Math.max(val, g.lowRef)) - g.minLog) / g.logSpan));
}

// =============================================================================
// MODE 02: ANIMATED 3D CURVED FLOW STREAMLINES (NET NEUTRON CURRENT J)
// =============================================================================
export function buildStreamlinesMode(grp, glowTex) {
  // Physically realistic net neutron current ribbons emerging from LINAC head,
  // fanning through the vault, curving 90 deg around the inner maze baffle, and stopping at BPE+Pb door
  const pathsCm = [
    // Maze-streaming core ribbons (curve smoothly around inner maze baffle at x=-460, y=210)
    { color: "#c084fc", pts: [[0, 0, 95], [-110, 65, 65], [-250, 165, 35], [-405, 225, 15], [-540, 175, 5], [-565, 10, 0], [-560, -170, -5], [-560, -295, -5]] },
    { color: "#a855f7", pts: [[0, 0, 95], [-140, 110, 85], [-310, 215, 60], [-455, 250, 45], [-585, 185, 30], [-605, 0, 20], [-595, -185, 10], [-585, -300, 5]] },
    { color: "#38bdf8", pts: [[0, 0, 95], [-90, 35, 35], [-230, 130, 5], [-390, 195, -20], [-515, 135, -30], [-525, -40, -35], [-530, -210, -40], [-545, -300, -45]] },
    { color: "#818cf8", pts: [[0, 0, 95], [-160, 160, 20], [-340, 240, 0], [-495, 240, -5], [-575, 110, -15], [-565, -90, -20], [-560, -260, -25], [-560, -305, -25]] },
    // East primary wall scatter return ribbons
    { color: "#fb923c", pts: [[0, 0, 95], [95, 15, 65], [220, 30, 20], [320, 25, -15], [260, 120, -40], [110, 195, -30], [-120, 225, -10], [-360, 220, 5]] },
    { color: "#f97316", pts: [[0, 0, 95], [105, -35, 50], [245, -65, 5], [325, -45, -35], [220, -165, -45], [30, -230, -35], [-190, -220, -20]] },
    // Patient & floor scatter swirl ribbons
    { color: "#facc15", pts: [[0, 0, 95], [15, -10, 35], [0, 0, -5], [65, -45, -75], [175, -80, -105], [275, -40, -85], [210, 90, -45]] },
    { color: "#34d399", pts: [[0, 0, 95], [-25, -35, 45], [-60, -120, 10], [-40, -245, -10], [85, -265, -5], [235, -205, 15], [295, -80, 45]] },
    // Ceiling & upper vault scatter ribbons
    { color: "#22d3ee", pts: [[0, 0, 95], [65, 55, 130], [180, 120, 145], [280, 195, 120], [150, 265, 85], [-80, 270, 70], [-340, 255, 55], [-530, 200, 40]] },
    { color: "#38bdf8", pts: [[0, 0, 95], [-80, -70, 115], [-210, -155, 110], [-315, -220, 80], [-285, -90, 55], [-220, 95, 40], [-380, 200, 25], [-545, 115, 10]] },
    // South secondary wall reflection
    { color: "#4ade80", pts: [[0, 0, 95], [30, -90, 55], [70, -210, 20], [15, -285, -15], [-145, -265, -30], [-290, -180, -25], [-240, 25, -10]] },
    { color: "#fbbf24", pts: [[0, 0, 95], [-45, 75, 80], [-140, 210, 75], [-25, 285, 55], [155, 255, 35], [285, 130, 20]] },
  ];

  const curves = [];
  pathsCm.forEach((p, idx) => {
    const curve = new THREE.CatmullRomCurve3(p.pts.map(([x, y, z]) => g4To3(x, y, z)));
    const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.022, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: p.color,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    grp.add(new THREE.Mesh(tubeGeo, tubeMat));
    curves.push({ curve, color: new THREE.Color(p.color), offset: (idx * 0.13) % 1.0 });
  });

  // Animated glowing flow packets gliding continuously along all streamlines
  const packetsPerCurve = 9;
  const totalPackets = curves.length * packetsPerCurve;
  const posArr = new Float32Array(totalPackets * 3);
  const colArr = new Float32Array(totalPackets * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.28,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  grp.add(pts);

  const tmp = new THREE.Vector3();
  return {
    update(phase01) {
      let k = 0;
      for (let c = 0; c < curves.length; c++) {
        const { curve, color, offset } = curves[c];
        for (let j = 0; j < packetsPerCurve; j++) {
          const u = (phase01 + offset + j / packetsPerCurve) % 1.0;
          curve.getPointAt(u, tmp);
          posArr[k * 3] = tmp.x;
          posArr[k * 3 + 1] = tmp.y;
          posArr[k * 3 + 2] = tmp.z;
          // Soften energy color slightly along tail
          const fade = 1.0 - 0.35 * u;
          colArr[k * 3] = color.r * fade;
          colArr[k * 3 + 1] = color.g * fade;
          colArr[k * 3 + 2] = color.b * fade;
          k++;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}

// =============================================================================
// MODE 03: EXPANDING SPHERICAL WAVEFRONT & CONCRETE WALL-REFLECTION ECHOES
// =============================================================================
export function buildWavefrontMode(grp, glowTex) {
  // Primary expanding spherical shell from LINAC head (0, 0, +100 cm -> Three (0, 1.0, 0))
  const shellGeo = new THREE.SphereGeometry(1.0, 36, 24);
  const shellMat = new THREE.MeshBasicMaterial({
    color: "#fb923c",
    transparent: true,
    opacity: 0.28,
    wireframe: false,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const primaryShell = new THREE.Mesh(shellGeo, shellMat);
  primaryShell.position.copy(g4To3(0, 0, 100));
  grp.add(primaryShell);

  // Luminous equatorial wireframe ring on wavefront
  const wireMat = new THREE.MeshBasicMaterial({
    color: "#fde047",
    transparent: true,
    opacity: 0.42,
    wireframe: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const primaryWire = new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 14), wireMat);
  primaryWire.position.copy(g4To3(0, 0, 100));
  grp.add(primaryWire);

  // Expanding reflected albedo echo shells originating from concrete walls & maze corner
  const echoOrigins = [
    { pos: g4To3(345, 0, 25), trigger: 0.34, color: "#38bdf8", maxR: 3.4 },     // East primary wall echo
    { pos: g4To3(0, 305, 35), trigger: 0.32, color: "#34d399", maxR: 3.2 },     // North wall echo
    { pos: g4To3(0, -305, 10), trigger: 0.32, color: "#4ade80", maxR: 3.0 },    // South wall echo
    { pos: g4To3(0, 0, -125), trigger: 0.22, color: "#facc15", maxR: 2.8 },     // Floor scatter echo
    { pos: g4To3(-348, 40, 25), trigger: 0.36, color: "#a855f7", maxR: 2.8 },   // Inner maze baffle echo
    { pos: g4To3(-460, 210, 15), trigger: 0.52, color: "#c084fc", maxR: 3.2 },  // Maze corner diffraction wave
    { pos: g4To3(-560, -80, 5), trigger: 0.70, color: "#818cf8", maxR: 2.5 },   // Mid-maze thermal echo
  ];

  const echoes = echoOrigins.map((e) => {
    const m = new THREE.MeshBasicMaterial({
      color: e.color,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.0, 48), m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(e.pos);
    grp.add(mesh);

    const sphereM = new THREE.MeshBasicMaterial({
      color: e.color,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 16), sphereM);
    sphere.position.copy(e.pos);
    grp.add(sphere);

    return { ...e, mesh, mat: m, sphere, sphereMat: sphereM };
  });

  // Expanding cloud of 650 pulse particles riding the primary wavefront & scattering back
  const N = 650;
  const pPos = new Float32Array(N * 3);
  const pCol = new Float32Array(N * 3);
  const seeds = Array.from({ length: N }, (_, i) => {
    const th = Math.acos(1 - 2 * ((i * 0.6180339) % 1));
    const ph = i * 2.39996;
    return {
      dx: Math.sin(th) * Math.cos(ph),
      dy: Math.cos(th),
      dz: Math.sin(th) * Math.sin(ph),
      jitter: 0.88 + 0.24 * ((i * 17) % 10) / 10,
    };
  });
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const pPts = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      size: 0.17,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  pPts.frustumCulled = false;
  grp.add(pPts);

  return {
    update(phase01) {
      // Primary shell expands from 0.15 m to 4.4 m and fades as it impacts walls
      const rPrim = 0.18 + Math.min(1.0, phase01 * 1.45) * 4.1;
      primaryShell.scale.setScalar(rPrim);
      primaryWire.scale.setScalar(rPrim);
      const primFade = Math.max(0, 1.0 - Math.max(0, phase01 - 0.35) * 1.65);
      shellMat.opacity = 0.26 * primFade;
      wireMat.opacity = 0.34 * primFade;

      // Update wall reflection echoes
      for (let i = 0; i < echoes.length; i++) {
        const e = echoes[i];
        const age = (phase01 - e.trigger) / Math.max(0.15, 1.0 - e.trigger);
        if (age <= 0 || age >= 1.0) {
          e.mat.opacity = 0;
          e.sphereMat.opacity = 0;
        } else {
          const r = 0.2 + age * e.maxR;
          e.mesh.scale.setScalar(r);
          e.sphere.scale.setScalar(r * 0.72);
          const env = Math.sin(age * Math.PI);
          e.mat.opacity = 0.52 * env;
          e.sphereMat.opacity = 0.14 * env;
        }
      }

      // Update bouncing pulse particles inside vault boundaries
      const head = g4To3(0, 0, 100);
      for (let i = 0; i < N; i++) {
        const s = seeds[i];
        const dist = phase01 * 6.2 * s.jitter;
        let x = head.x + s.dx * dist;
        let y = head.y + s.dy * dist;
        let z = head.z + s.dz * dist;
        // Reflect cleanly off concrete bunker bounds (x in [-3.45, 3.45], y in [-1.25, 1.62], z in [-3.05, 3.05])
        let bounced = false;
        if (x > 3.45) { x = 6.90 - x; bounced = true; }
        if (x < -3.45 && z > -1.1) { x = -6.90 - x; bounced = true; }
        if (x < -6.5) { x = -13.0 - x; bounced = true; }
        if (y < -1.25) { y = -2.50 - y; bounced = true; }
        if (y > 1.62) { y = 3.24 - y; bounced = true; }
        if (z > 3.05) { z = 6.10 - z; bounced = true; }
        if (z < -3.05) { z = -6.10 - z; bounced = true; }

        pPos[i * 3] = x;
        pPos[i * 3 + 1] = y;
        pPos[i * 3 + 2] = z;
        if (!bounced) {
          pCol[i * 3] = 1.0; pCol[i * 3 + 1] = 0.65; pCol[i * 3 + 2] = 0.22; // Direct fast amber
        } else if (x < -3.5) {
          pCol[i * 3] = 0.75; pCol[i * 3 + 1] = 0.45; pCol[i * 3 + 2] = 1.0; // Maze thermal violet
        } else {
          pCol[i * 3] = 0.22; pCol[i * 3 + 1] = 0.86; pCol[i * 3 + 2] = 0.92; // Vault albedo cyan
        }
      }
      pGeo.attributes.position.needsUpdate = true;
      pGeo.attributes.color.needsUpdate = true;
    },
  };
}

// =============================================================================
// MODE 04: 3D NESTED ISOSURFACE DOSE SHELLS (GEANT4 THRESHOLD ENVELOPES)
// =============================================================================
export function buildIsosurfaceMode(grp, volume3d, metric = "hstar10", maxZLayer = 12) {
  const g = buildVolumeGrid(volume3d, metric, 1.0);
  if (!g) return { update() {} };

  const { nx, ny, nz, xmin, xmax, ymin, ymax, zmin, zmax, grid, highRef } = g;
  const dx = (xmax - xmin) / nx;
  const dy = (ymax - ymin) / ny;
  const dz = (zmax - zmin) / nz;

  // 4 nested clinical isodose threshold levels relative to 98.5th percentile peak
  const levels = [
    { ratio: 0.42, color: "#ef4444", opacity: 0.42, scale: 1.18 }, // Hot core
    { ratio: 0.14, color: "#f59e0b", opacity: 0.24, scale: 1.15 }, // Inner vault shell
    { ratio: 0.032, color: "#10b981", opacity: 0.15, scale: 1.12 }, // Outer vault shell
    { ratio: 0.004, color: "#6366f1", opacity: 0.12, scale: 1.10 }, // L-maze thermal envelope
  ];

  const meshes = [];
  const dummy = new THREE.Object3D();

  levels.forEach((lv) => {
    const thresh = highRef * lv.ratio;
    // Extract surface boundary voxels (above thresh AND having at least one neighbor below thresh)
    const boundary = [];
    for (let iz = 0; iz < Math.min(nz, maxZLayer); iz++) {
      for (let iy = 0; iy < ny; iy++) {
        for (let ix = 0; ix < nx; ix++) {
          const val = grid[ix + nx * (iy + ny * iz)];
          if (val < thresh) continue;
          const isBoundary =
            ix === 0 || ix === nx - 1 || iy === 0 || iy === ny - 1 || iz === 0 || iz === Math.min(nz, maxZLayer) - 1 ||
            grid[(ix - 1) + nx * (iy + ny * iz)] < thresh ||
            grid[(ix + 1) + nx * (iy + ny * iz)] < thresh ||
            grid[ix + nx * ((iy - 1) + ny * iz)] < thresh ||
            grid[ix + nx * ((iy + 1) + ny * iz)] < thresh ||
            grid[ix + nx * (iy + ny * (iz - 1))] < thresh ||
            grid[ix + nx * (iy + ny * (iz + 1))] < thresh;
          if (isBoundary) boundary.push([ix, iy, iz]);
        }
      }
    }
    if (!boundary.length) return;

    // Smooth overlapping spheres at isosurface boundary create organic translucent "onion" shells
    const rM = (Math.max(dx, dy, dz) / 200) * lv.scale;
    const geo = new THREE.SphereGeometry(rM, 10, 8);
    const mat = new THREE.MeshStandardMaterial({
      color: lv.color,
      emissive: lv.color,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.05,
      transparent: true,
      opacity: lv.opacity,
      depthWrite: false,
    });
    const inst = new THREE.InstancedMesh(geo, mat, boundary.length);
    for (let i = 0; i < boundary.length; i++) {
      const [ix, iy, iz] = boundary[i];
      dummy.position.copy(g4To3(xmin + (ix + 0.5) * dx, ymin + (iy + 0.5) * dy, zmin + (iz + 0.5) * dz));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    grp.add(inst);
    meshes.push({ mat, baseOpacity: lv.opacity });
  });

  return {
    update(phase01, timeSec) {
      for (let i = 0; i < meshes.length; i++) {
        meshes[i].mat.opacity = meshes[i].baseOpacity * (0.88 + 0.14 * Math.sin(timeSec * 1.4 + i * 1.1));
      }
    },
  };
}

// =============================================================================
// MODE 05: PINBALL RANDOM-WALK TRACKS WITH EXPANDING BOUNCE RIPPLES
// =============================================================================
export function buildPinballMode(grp, trajectories, glowTex) {
  // Select top 24 multi-bounce Geant4 neutron trajectories (preferring tracks with most scatter bounces / maze reach)
  const hero = (trajectories || [])
    .filter((tr) => (tr.pdg ?? 2112) === 2112 && (tr.pts?.length || 0) >= 4)
    .map((tr) => {
      let minX = 999;
      for (const p of tr.pts) if (p[0] < minX) minX = p[0];
      return { tr, score: tr.pts.length + (minX < -340 ? 25 : 0) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 22)
    .map((x) => x.tr);

  if (!hero.length) return { update() {} };

  const compiled = [];
  const rippleVertices = [];

  hero.forEach((tr) => {
    const pts = tr.pts;
    const segPos = [];
    const segCol = [];
    const worldPts = [];

    for (let i = 0; i < pts.length; i++) {
      const [x, y, z, eMeV, , , inter = 0] = pts[i];
      const p3 = g4To3(x, y, z);
      const isTh = eMeV < 5e-7;
      const isFast = eMeV >= 0.1;
      const col = isFast ? new THREE.Color("#fb923c") : isTh ? new THREE.Color("#c084fc") : new THREE.Color("#34d399");
      worldPts.push({ p3, col, inter, frac: i / Math.max(1, pts.length - 1) });
      if (i > 0) {
        segPos.push(worldPts[i - 1].p3.x, worldPts[i - 1].p3.y, worldPts[i - 1].p3.z, p3.x, p3.y, p3.z);
        segCol.push(worldPts[i - 1].col.r, worldPts[i - 1].col.g, worldPts[i - 1].col.b, col.r, col.g, col.b);
        if (inter > 0 && rippleVertices.length < 90) {
          rippleVertices.push({ pos: p3, col, trigger: i / Math.max(1, pts.length - 1) });
        }
      }
    }

    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute("position", new THREE.Float32BufferAttribute(segPos, 3));
    lGeo.setAttribute("color", new THREE.Float32BufferAttribute(segCol, 3));
    grp.add(
      new THREE.LineSegments(
        lGeo,
        new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false })
      )
    );
    compiled.push(worldPts);
  });

  // Expanding 3D collision rings at real Geant4 scatter vertices
  const ringMeshes = rippleVertices.map((rv) => {
    const mat = new THREE.MeshBasicMaterial({
      color: rv.col,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.09, 24), mat);
    ring.position.copy(rv.pos);
    ring.rotation.x = -Math.PI / 2;
    grp.add(ring);
    return { ring, mat, trigger: rv.trigger };
  });

  // Moving hero neutron beads gliding along their zig-zag pinball tracks
  const hPos = new Float32Array(compiled.length * 3);
  const hCol = new Float32Array(compiled.length * 3);
  const hGeo = new THREE.BufferGeometry();
  hGeo.setAttribute("position", new THREE.BufferAttribute(hPos, 3));
  hGeo.setAttribute("color", new THREE.BufferAttribute(hCol, 3));
  const hPts = new THREE.Points(
    hGeo,
    new THREE.PointsMaterial({
      size: 0.34,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  hPts.frustumCulled = false;
  grp.add(hPts);

  return {
    update(phase01) {
      for (let i = 0; i < compiled.length; i++) {
        const wpts = compiled[i];
        const idxF = phase01 * (wpts.length - 1);
        const i0 = Math.min(wpts.length - 2, Math.floor(idxF));
        const f = idxF - i0;
        const a = wpts[i0];
        const b = wpts[i0 + 1];
        hPos[i * 3] = a.p3.x + (b.p3.x - a.p3.x) * f;
        hPos[i * 3 + 1] = a.p3.y + (b.p3.y - a.p3.y) * f;
        hPos[i * 3 + 2] = a.p3.z + (b.p3.z - a.p3.z) * f;
        hCol[i * 3] = b.col.r;
        hCol[i * 3 + 1] = b.col.g;
        hCol[i * 3 + 2] = b.col.b;
      }
      hGeo.attributes.position.needsUpdate = true;
      hGeo.attributes.color.needsUpdate = true;

      for (let i = 0; i < ringMeshes.length; i++) {
        const rm = ringMeshes[i];
        const dt = phase01 - rm.trigger;
        if (dt > 0 && dt < 0.22) {
          const u = dt / 0.22;
          rm.ring.scale.setScalar(0.6 + u * 4.2);
          rm.mat.opacity = 0.85 * (1.0 - u);
        } else {
          rm.mat.opacity = 0.0;
        }
      }
    },
  };
}

// =============================================================================
// MODE 06: WALL-ALBEDO THERMAL CAMERA SURFACE PROJECTION MAP
// =============================================================================
export function buildWallAlbedoMode(grp, volume3d, metric = "hstar10") {
  const g = buildVolumeGrid(volume3d, metric, 1.0);
  if (!g) return { update() {} };

  const sampleCm = (xCm, yCm, zCm) => {
    const ix = Math.max(0, Math.min(g.nx - 1, Math.floor(((xCm - g.xmin) / (g.xmax - g.xmin)) * g.nx)));
    const iy = Math.max(0, Math.min(g.ny - 1, Math.floor(((yCm - g.ymin) / (g.ymax - g.ymin)) * g.ny)));
    const iz = Math.max(0, Math.min(g.nz - 1, Math.floor(((zCm - g.zmin) / (g.zmax - g.zmin)) * g.nz)));
    return normGridVal(g, g.grid[ix + g.nx * (iy + g.ny * iz)], metric);
  };

  const makeSurfacePlane = (wPx, hPx, mapper, wM, hM, pos3, rotEuler) => {
    const canvas = document.createElement("canvas");
    canvas.width = wPx;
    canvas.height = hPx;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(wPx, hPx);
    for (let py = 0; py < hPx; py++) {
      const v = 1.0 - py / (hPx - 1);
      for (let px = 0; px < wPx; px++) {
        const u = px / (wPx - 1);
        const [xCm, yCm, zCm] = mapper(u, v);
        const t = sampleCm(xCm, yCm, zCm);
        const idx = (py * wPx + px) * 4;
        if (t <= 0.01) {
          img.data[idx + 3] = 0;
        } else {
          const [r, gr, b] = radiationRgb(t);
          img.data[idx] = Math.round(r * 255);
          img.data[idx + 1] = Math.round(gr * 255);
          img.data[idx + 2] = Math.round(b * 255);
          img.data[idx + 3] = Math.round((0.28 + 0.64 * Math.pow(t, 0.85)) * 255);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), mat);
    mesh.position.copy(pos3);
    mesh.rotation.set(rotEuler[0], rotEuler[1], rotEuler[2]);
    grp.add(mesh);
    return mat;
  };

  const mats = [
    // Floor surface heatmap (vault + L-maze air floor)
    makeSurfacePlane(96, 64, (u, v) => [-660 + u * 1010, -310 + v * 620, -118], 10.1, 6.2, g4To3(-155, 0, -127.5), [-Math.PI / 2, 0, 0]),
    // East Primary Concrete Wall interior face (x = +347 cm)
    makeSurfacePlane(64, 32, (u, v) => [332, -310 + u * 620, -125 + v * 285], 6.2, 2.85, g4To3(347, 0, 17.5), [0, -Math.PI / 2, 0]),
    // North Back Wall interior face (y = +307 cm)
    makeSurfacePlane(96, 32, (u, v) => [-660 + u * 1010, 292, -125 + v * 285], 10.1, 2.85, g4To3(-155, 307, 17.5), [0, 0, 0]),
    // Inner Maze Baffle Vault-side face (x = -347 cm)
    makeSurfacePlane(48, 32, (u, v) => [-332, -310 + u * 420, -125 + v * 285], 4.2, 2.85, g4To3(-347, -100, 17.5), [0, Math.PI / 2, 0]),
    // Inner Maze Baffle Maze-side face (x = -463 cm)
    makeSurfacePlane(48, 32, (u, v) => [-475, -310 + u * 420, -125 + v * 285], 4.2, 2.85, g4To3(-463, -100, 17.5), [0, -Math.PI / 2, 0]),
    // BPE + Pb Shielded Door inner face (y = -307 cm)
    makeSurfacePlane(28, 32, (u, v) => [-660 + u * 200, -295, -125 + v * 255], 2.0, 2.55, g4To3(-560, -307, 2.5), [0, Math.PI, 0]),
  ];

  return {
    update(phase01, timeSec) {
      const pulse = 0.86 + 0.10 * Math.sin(timeSec * 1.8);
      for (let i = 0; i < mats.length; i++) mats[i].opacity = pulse;
    },
  };
}

// =============================================================================
// MODE 07: ENERGY-REGIME DUAL-FIELD SPLIT (FAST SPOTLIGHT VS. THERMAL BATH)
// =============================================================================
export function buildEnergySplitMode(grp, volume3d, maxZLayer = 12, subMode = "dual") {
  if (!volume3d || !volume3d.voxels || !volume3d.voxels.length) return { update() {} };
  const gFast = buildVolumeGrid(volume3d, "phi_fast", 1.0);
  const gTherm = buildVolumeGrid(volume3d, "phi_thermal", 1.0);
  if (!gFast && !gTherm) return { update() {} };

  const base = gFast || gTherm;
  const { nx, ny, nz, xmin, xmax, ymin, ymax, zmin, zmax } = base;
  const dx = (xmax - xmin) / nx;
  const dy = (ymax - ymin) / ny;
  const dz = (zmax - zmin) / nz;

  const pos = [];
  const col = [];
  const alpha = [];

  for (let iz = 0; iz < Math.min(nz, maxZLayer); iz++) {
    for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
        const idx = ix + nx * (iy + ny * iz);
        const nf = gFast ? normGridVal(gFast, gFast.grid[idx], "phi_fast") : 0;
        const nt = gTherm ? normGridVal(gTherm, gTherm.grid[idx], "phi_thermal") : 0;
        const useF = subMode !== "thermal" && nf > 0.14;
        const useT = subMode !== "fast" && nt > 0.08;
        if (!useF && !useT) continue;

        const p3 = g4To3(xmin + (ix + 0.5) * dx, ymin + (iy + 0.5) * dy, zmin + (iz + 0.5) * dz);
        if (useF) {
          pos.push(p3.x, p3.y, p3.z);
          // Intense fiery orange-red spotlight for Fast Neutrons (>= 0.1 MeV)
          col.push(1.0, 0.36 + 0.34 * (1 - nf), 0.06);
          alpha.push(0.05 + 0.24 * Math.pow(nf, 1.3));
        }
        if (useT) {
          pos.push(p3.x + 0.03, p3.y + 0.02, p3.z - 0.03);
          // Deep violet / indigo ambient bath for Thermal Neutrons (< 0.5 eV)
          col.push(0.46, 0.28 + 0.25 * nt, 0.98);
          alpha.push(0.035 + 0.14 * Math.pow(nt, 1.1));
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("aAlpha", new THREE.Float32BufferAttribute(alpha, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: `
      attribute vec3 aColor;
      attribute float aAlpha;
      uniform float uPointScale;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(0.82 * uPointScale / max(1.1, -mv.z), 7.0, 86.0);
        vColor = aColor;
        vAlpha = aAlpha;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float r2 = dot(uv, uv);
        if (r2 > 0.25) discard;
        float g = exp(-r2 * 13.5) * smoothstep(0.25, 0.03, r2);
        gl_FragColor = vec4(vColor, g * vAlpha);
      }
    `,
    uniforms: { uPointScale: { value: 400.0 } },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.NormalBlending,
  });

  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  grp.add(pts);

  return {
    update(phase01, timeSec, pointScale) {
      mat.uniforms.uPointScale.value = pointScale;
    },
  };
}

// =============================================================================
// MODE 08: INTERACTIVE GLIDING SLICE PLANE (LIVE X / Y / Z HEATMAP SCANNER)
// =============================================================================
export function buildSlicePlaneMode(grp, volume3d, metric = "hstar10", axis = "z") {
  const g = buildVolumeGrid(volume3d, metric, 1.0);
  if (!g) return { update() {} };

  const wPx = axis === "x" ? g.ny * 2 : g.nx * 2;
  const hPx = axis === "z" ? g.ny * 2 : g.nz * 2;
  const canvas = document.createElement("canvas");
  canvas.width = wPx;
  canvas.height = hPx;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const sizeX = (g.xmax - g.xmin) / 100;
  const sizeY = (g.ymax - g.ymin) / 100;
  const sizeZ = (g.zmax - g.zmin) / 100;

  let wM = sizeX, hM = sizeY;
  if (axis === "x") { wM = sizeY; hM = sizeZ; }
  if (axis === "y") { wM = sizeX; hM = sizeZ; }

  const planeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(wM, hM),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
  );
  if (axis === "z") planeMesh.rotation.x = -Math.PI / 2;
  if (axis === "x") planeMesh.rotation.y = Math.PI / 2;
  grp.add(planeMesh);

  // Sleek glowing emerald scanner frame around the moving glass plane
  const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(wM, hM)),
    new THREE.LineBasicMaterial({ color: "#34d399", transparent: true, opacity: 0.9 })
  );
  planeMesh.add(border);

  let lastSliceIdx = -1;
  return {
    update(phase01) {
      const nSlices = axis === "z" ? g.nz : axis === "x" ? g.nx : g.ny;
      const sIdx = Math.max(0, Math.min(nSlices - 1, Math.floor(phase01 * nSlices)));

      // Smooth world position of gliding slice
      if (axis === "z") {
        const zCm = g.zmin + (phase01) * (g.zmax - g.zmin);
        planeMesh.position.copy(g4To3((g.xmin + g.xmax) / 2, (g.ymin + g.ymax) / 2, zCm));
      } else if (axis === "x") {
        const xCm = g.xmin + (phase01) * (g.xmax - g.xmin);
        planeMesh.position.copy(g4To3(xCm, (g.ymin + g.ymax) / 2, (g.zmin + g.zmax) / 2));
      } else {
        const yCm = g.ymin + (phase01) * (g.ymax - g.ymin);
        planeMesh.position.copy(g4To3((g.xmin + g.xmax) / 2, yCm, (g.zmin + g.zmax) / 2));
      }

      if (sIdx === lastSliceIdx) return;
      lastSliceIdx = sIdx;

      const img = ctx.createImageData(wPx, hPx);
      for (let py = 0; py < hPx; py++) {
        const v = 1.0 - py / (hPx - 1);
        for (let px = 0; px < wPx; px++) {
          const u = px / (wPx - 1);
          let ix = 0, iy = 0, iz = 0;
          if (axis === "z") {
            ix = Math.min(g.nx - 1, Math.floor(u * g.nx));
            iy = Math.min(g.ny - 1, Math.floor(v * g.ny));
            iz = sIdx;
          } else if (axis === "x") {
            ix = sIdx;
            iy = Math.min(g.ny - 1, Math.floor((1 - u) * g.ny));
            iz = Math.min(g.nz - 1, Math.floor(v * g.nz));
          } else {
            ix = Math.min(g.nx - 1, Math.floor(u * g.nx));
            iy = sIdx;
            iz = Math.min(g.nz - 1, Math.floor(v * g.nz));
          }
          const t = normGridVal(g, g.grid[ix + g.nx * (iy + g.ny * iz)], metric);
          const o = (py * wPx + px) * 4;
          if (t <= 0.01) {
            img.data[o + 3] = 18;
          } else {
            const [r, gr, b] = radiationRgb(t);
            img.data[o] = Math.round(r * 255);
            img.data[o + 1] = Math.round(gr * 255);
            img.data[o + 2] = Math.round(b * 255);
            img.data[o + 3] = Math.round((0.35 + 0.62 * t) * 255);
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      tex.needsUpdate = true;
    },
  };
}

// =============================================================================
// MODE 09: NEUTRON-TO-CAPTURE-GAMMA FIREWORKS CASCADE (ABSORPTION -> GAMMA)
// =============================================================================
export function buildCaptureGammaMode(grp, trajectories, glowTex) {
  // Collect real Geant4 neutron capture vertices (inter === 2) + concrete/BPE door capture sites
  const sites = [];
  for (const tr of trajectories || []) {
    if ((tr.pdg ?? 2112) !== 2112 || !tr.pts || tr.pts.length < 2) continue;
    const last = tr.pts[tr.pts.length - 1];
    if (last[6] === 2 || sites.length < 24) {
      const prev = tr.pts[Math.max(0, tr.pts.length - 2)];
      sites.push({
        start: g4To3(prev[0], prev[1], prev[2]),
        cap: g4To3(last[0], last[1], last[2]),
        isDoor: last[0] < -450 && last[1] < -240,
      });
    }
    if (sites.length >= 34) break;
  }
  // Ensure BPE + Pb maze door 10B(n,alpha-gamma) capture events are clearly visible
  const doorAnchors = [
    [g4To3(-560, -235, 10), g4To3(-560, -312, 15)],
    [g4To3(-520, -245, -20), g4To3(-515, -312, -15)],
    [g4To3(-605, -240, 45), g4To3(-610, -312, 50)],
    [g4To3(-555, -220, -55), g4To3(-550, -312, -50)],
  ];
  doorAnchors.forEach(([start, cap]) => sites.push({ start, cap, isDoor: true }));

  const events = sites.map((s, idx) => {
    // 2 to 3 secondary capture gamma rays shooting out isotropically from each capture vertex
    const gammas = [];
    for (let k = 0; k < 3; k++) {
      const a = (idx * 2.399 + k * 2.094) % (Math.PI * 2);
      const el = ((idx * 13 + k * 7) % 10) / 10 - 0.5;
      const dir = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)).normalize();
      gammas.push(dir);
    }
    return { ...s, gammas, offset: (idx * 0.091) % 1.0 };
  });

  // Dynamic buffers for incoming violet thermal neutrons, magenta capture flashes, and golden gamma rays
  const maxLines = events.length * 4;
  const lPos = new Float32Array(maxLines * 6);
  const lCol = new Float32Array(maxLines * 6);
  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute("position", new THREE.BufferAttribute(lPos, 3));
  lGeo.setAttribute("color", new THREE.BufferAttribute(lCol, 3));
  const lines = new THREE.LineSegments(
    lGeo,
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  lines.frustumCulled = false;
  grp.add(lines);

  const pPos = new Float32Array(events.length * 4 * 3);
  const pCol = new Float32Array(events.length * 4 * 3);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const pts = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ size: 0.36, map: glowTex, vertexColors: true, transparent: true, opacity: 0.98, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  pts.frustumCulled = false;
  grp.add(pts);

  return {
    update(phase01) {
      let lv = 0;
      let pv = 0;
      for (let i = 0; i < events.length; i++) {
        const ev = events[i];
        const u = (phase01 + ev.offset) % 1.0;

        if (u < 0.45) {
          // Slow thermal violet neutron drifting toward capture site
          const f = u / 0.45;
          const nx = ev.start.x + (ev.cap.x - ev.start.x) * f;
          const ny = ev.start.y + (ev.cap.y - ev.start.y) * f;
          const nz = ev.start.z + (ev.cap.z - ev.start.z) * f;
          lPos[lv * 3] = ev.start.x; lPos[lv * 3 + 1] = ev.start.y; lPos[lv * 3 + 2] = ev.start.z;
          lCol[lv * 3] = 0.45; lCol[lv * 3 + 1] = 0.25; lCol[lv * 3 + 2] = 0.75;
          lv++;
          lPos[lv * 3] = nx; lPos[lv * 3 + 1] = ny; lPos[lv * 3 + 2] = nz;
          lCol[lv * 3] = 0.80; lCol[lv * 3 + 1] = 0.50; lCol[lv * 3 + 2] = 1.0;
          lv++;

          pPos[pv * 3] = nx; pPos[pv * 3 + 1] = ny; pPos[pv * 3 + 2] = nz;
          pCol[pv * 3] = 0.82; pCol[pv * 3 + 1] = 0.52; pCol[pv * 3 + 2] = 1.0;
          pv++;
        } else {
          // Capture burst flash + fast golden 2.22 MeV / 478 keV secondary capture gammas shooting outward
          const gU = (u - 0.45) / 0.55;
          const flash = Math.max(0, 1.0 - gU * 2.2);
          if (flash > 0.02) {
            pPos[pv * 3] = ev.cap.x; pPos[pv * 3 + 1] = ev.cap.y; pPos[pv * 3 + 2] = ev.cap.z;
            pCol[pv * 3] = 1.0 * flash; pCol[pv * 3 + 1] = 0.28 * flash; pCol[pv * 3 + 2] = 0.92 * flash;
            pv++;
          }
          const rayLen = 1.65;
          const headD = gU * rayLen;
          const tailD = Math.max(0, headD - 0.55);
          const fade = 1.0 - gU * 0.7;
          for (let k = 0; k < ev.gammas.length; k++) {
            const d = ev.gammas[k];
            const sx = ev.cap.x + d.x * tailD, sy = ev.cap.y + d.y * tailD, sz = ev.cap.z + d.z * tailD;
            const ex = ev.cap.x + d.x * headD, ey = ev.cap.y + d.y * headD, ez = ev.cap.z + d.z * headD;
            lPos[lv * 3] = sx; lPos[lv * 3 + 1] = sy; lPos[lv * 3 + 2] = sz;
            lCol[lv * 3] = 0.95 * fade; lCol[lv * 3 + 1] = 0.72 * fade; lCol[lv * 3 + 2] = 0.12 * fade;
            lv++;
            lPos[lv * 3] = ex; lPos[lv * 3 + 1] = ey; lPos[lv * 3 + 2] = ez;
            lCol[lv * 3] = 1.0 * fade; lCol[lv * 3 + 1] = 0.95 * fade; lCol[lv * 3 + 2] = 0.55 * fade;
            lv++;

            pPos[pv * 3] = ex; pPos[pv * 3 + 1] = ey; pPos[pv * 3 + 2] = ez;
            pCol[pv * 3] = 1.0 * fade; pCol[pv * 3 + 1] = 0.88 * fade; pCol[pv * 3 + 2] = 0.30 * fade;
            pv++;
          }
        }
      }
      lGeo.setDrawRange(0, lv);
      lGeo.attributes.position.needsUpdate = true;
      lGeo.attributes.color.needsUpdate = true;
      pGeo.setDrawRange(0, pv);
      pGeo.attributes.position.needsUpdate = true;
      pGeo.attributes.color.needsUpdate = true;
    },
  };
}

// =============================================================================
// MODE 10: WHOLE-BODY TISSUE WASH VS. NARROW X-RAY BEAM (PATIENT FOCUS)
// =============================================================================
export function buildPatientWashMode(grp, glowTex) {
  // 1) Sharp tightly collimated golden X-ray beam cone hitting ONLY the red tumor at (0,0,0)
  const xrayCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 1.08, 32, 1, true),
    new THREE.MeshBasicMaterial({
      color: "#fde047",
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  xrayCone.position.copy(g4To3(0, 0, 50));
  grp.add(xrayCone);

  // 2) Omnidirectional whole-body neutron wash enveloping the entire supine phantom (head to legs)
  const N = 950;
  const posArr = new Float32Array(N * 3);
  const colArr = new Float32Array(N * 3);
  const organGlow = [
    { name: "Tumour", c: g4To3(0, 0, 0), r: 0.14, color: "#ef4444", op: 0.65 },
    { name: "Lungs", c: g4To3(0, 12, -2), r: 0.24, color: "#f97316", op: 0.34 },
    { name: "Torso", c: g4To3(0, -10, -5), r: 0.36, color: "#a855f7", op: 0.22 },
    { name: "Head", c: g4To3(0, 52, -3), r: 0.19, color: "#38bdf8", op: 0.24 },
    { name: "PelvisLegs", c: g4To3(0, -65, -7), r: 0.34, color: "#818cf8", op: 0.20 },
  ];

  const haloMeshes = organGlow.map((og) => {
    const m = new THREE.MeshBasicMaterial({
      color: og.color,
      transparent: true,
      opacity: og.op,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(og.r, 20, 16), m);
    mesh.position.copy(og.c);
    grp.add(mesh);
    return { mesh, mat: m, baseOp: og.op };
  });

  // Swirling whole-body neutron haze sprites washing over the phantom from all directions
  const seeds = Array.from({ length: N }, (_, i) => {
    const u = (i * 0.6180339) % 1;
    const v = ((i * 23) % 100) / 100;
    const w = ((i * 47) % 100) / 100;
    return {
      x0: (u - 0.5) * 1.35,
      y0: -0.25 + v * 0.72,
      z0: -1.15 + w * 2.25,
      ph: i * 0.37,
    };
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 0.22,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  pts.frustumCulled = false;
  grp.add(pts);

  return {
    update(phase01, timeSec) {
      for (let i = 0; i < N; i++) {
        const s = seeds[i];
        const x = s.x0 + Math.sin(timeSec * 0.9 + s.ph) * 0.08;
        const y = s.y0 + Math.cos(timeSec * 0.7 + s.ph * 1.2) * 0.06;
        const z = s.z0 + Math.sin(timeSec * 0.8 + s.ph * 0.8) * 0.09;
        posArr[i * 3] = x;
        posArr[i * 3 + 1] = y;
        posArr[i * 3 + 2] = z;

        const dIso = Math.hypot(x, y, z);
        if (dIso < 0.38) {
          colArr[i * 3] = 1.0; colArr[i * 3 + 1] = 0.45; colArr[i * 3 + 2] = 0.15; // Fast orange near isocentre
        } else {
          colArr[i * 3] = 0.56; colArr[i * 3 + 1] = 0.38; colArr[i * 3 + 2] = 0.98; // Omnidirectional whole-body violet wash
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;

      for (let i = 0; i < haloMeshes.length; i++) {
        const h = haloMeshes[i];
        const s = 0.94 + 0.12 * Math.sin(timeSec * 2.2 + i * 0.9);
        h.mesh.scale.setScalar(s);
        h.mat.opacity = h.baseOp * (0.85 + 0.22 * Math.sin(timeSec * 2.2 + i * 0.9));
      }
    },
  };
}

// =============================================================================
// MODE 11: 3D MACH-CONE WAKE (BLUE FRONT + RED EXPANDING V-CONE + GREEN CORE)
// Conceptual / Detector-Scale 3D Wake inspired by G4CMP hole-phonon transport
// =============================================================================
export function buildMachConeMode(grp, glowTex) {
  // Propagates smoothly along the room horizontal +X axis from left (-2.8 m) to right (+2.8 m) at isocentre height (y = 0.28 m)
  // Matching the exact visual structure:
  //  * Blue cluster: tight leading front advancing steadily along central drift axis
  //  * Red cloud: symmetrical 3D expanding V-shaped Mach-cone wake anchored to the blue apex, densest along the leading edges
  //  * Green trail: narrow horizontal central track stretching straight back from blue front toward origin
  const N_BLUE = 320;
  const N_GREEN = 950;
  const N_RED = 4200;
  const TOTAL = N_BLUE + N_GREEN + N_RED;

  const posArr = new Float32Array(TOTAL * 3);
  const colArr = new Float32Array(TOTAL * 3);

  const blueSeeds = Array.from({ length: N_BLUE }, (_, i) => {
    const r = Math.pow((i * 0.6180339) % 1, 0.5) * 0.16;
    const th = i * 2.39996;
    const ph = ((i * 31) % 100) / 100 * Math.PI;
    return {
      ox: Math.cos(ph) * r * 1.1,
      oy: Math.sin(ph) * Math.cos(th) * r,
      oz: Math.sin(ph) * Math.sin(th) * r,
    };
  });

  const greenSeeds = Array.from({ length: N_GREEN }, (_, i) => {
    const f = i / N_GREEN;
    const a = i * 2.39996;
    const rad = Math.pow(((i * 19) % 100) / 100, 0.7) * 0.095;
    return { f, dy: Math.cos(a) * rad, dz: Math.sin(a) * rad };
  });

  const redSeeds = Array.from({ length: N_RED }, (_, i) => {
    // Distance fraction behind moving apex [0..1.18] (slight dispersion behind origin)
    const backFrac = Math.pow((i * 0.6180339) % 1, 0.85) * 1.16;
    const angle = i * 2.39996;
    // Bias particles heavily toward the outer V-shaped Mach-cone leading edges (shell-weighted!)
    const edgeWeight = Math.pow(((i * 41) % 1000) / 1000, 0.32);
    const scatterJitter = ((((i * 73) % 1000) / 1000) - 0.5) * 0.16;
    return { backFrac, angle, edgeWeight, scatterJitter };
  });

  // Pre-assign rich saturated Blue / Green / Red colors (NormalBlending prevents washout on light grey concrete)
  for (let i = 0; i < N_BLUE; i++) {
    colArr[i * 3] = 0.05;
    colArr[i * 3 + 1] = 0.45;
    colArr[i * 3 + 2] = 1.0;
  }
  for (let i = 0; i < N_GREEN; i++) {
    const idx = N_BLUE + i;
    colArr[idx * 3] = 0.04;
    colArr[idx * 3 + 1] = 0.82;
    colArr[idx * 3 + 2] = 0.28;
  }
  for (let i = 0; i < N_RED; i++) {
    const idx = N_BLUE + N_GREEN + i;
    const edge = redSeeds[i].edgeWeight;
    colArr[idx * 3] = 0.96;
    colArr[idx * 3 + 1] = 0.08 + 0.12 * (1.0 - edge);
    colArr[idx * 3 + 2] = 0.08;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.13,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  grp.add(pts);

  // Faint translucent 3D Mach-cone shell guide anchored to apex
  const coneShellMat = new THREE.MeshBasicMaterial({
    color: "#dc2626",
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const coneMesh = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.0, 32, 1, true), coneShellMat);
  coneMesh.rotation.z = -Math.PI / 2; // Apex points along +X
  grp.add(coneMesh);

  return {
    update(phase01, timeSec) {
      const xStart = -2.4;
      const travelLen = 4.9;
      const u = 0.08 + phase01 * 0.92; // 50 scatters -> 950 scatters progression
      const apexX = xStart + u * travelLen;
      const baseY = 0.34;
      const baseZ = 0.0;
      const coneLen = Math.max(0.25, apexX - xStart);
      const halfAngleTan = 0.50; // Widens symmetrically (~+/- 1.7 mm at 3.4 mm -> tan ~ 0.50)

      // Update faint translucent 3D Mach cone guide
      const maxR = coneLen * halfAngleTan;
      coneMesh.scale.set(maxR, coneLen, maxR);
      coneMesh.position.set(apexX - coneLen * 0.5, baseY, baseZ);

      // 1) Blue leading cluster (tight drifting hole front at apex)
      for (let i = 0; i < N_BLUE; i++) {
        const s = blueSeeds[i];
        posArr[i * 3] = apexX + s.ox + Math.sin(timeSec * 3.5 + i) * 0.015;
        posArr[i * 3 + 1] = baseY + s.oy;
        posArr[i * 3 + 2] = baseZ + s.oz;
      }

      // 2) Green central track stretching straight back along Y=0 from apex toward origin
      for (let i = 0; i < N_GREEN; i++) {
        const s = greenSeeds[i];
        const idx = N_BLUE + i;
        posArr[idx * 3] = xStart + s.f * coneLen;
        posArr[idx * 3 + 1] = baseY + s.dy;
        posArr[idx * 3 + 2] = baseZ + s.dz;
      }

      // 3) Red expanding 3D V-shaped Mach-cone wake trailing behind apex (slightly dispersing past origin)
      for (let i = 0; i < N_RED; i++) {
        const s = redSeeds[i];
        const idx = N_BLUE + N_GREEN + i;
        const distBack = s.backFrac * coneLen;
        const rCone = Math.max(0.03, distBack * halfAngleTan * s.edgeWeight + s.scatterJitter * (0.3 + s.backFrac));
        const a = s.angle + timeSec * 0.12;
        posArr[idx * 3] = apexX - distBack;
        posArr[idx * 3 + 1] = baseY + Math.cos(a) * rCone;
        posArr[idx * 3 + 2] = baseZ + Math.sin(a) * rCone;
      }

      geo.attributes.position.needsUpdate = true;
    },
  };
}
