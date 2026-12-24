/**
 * Guide to Humans — Interactive 3D Human Head, Openable Folded Brain & Clinical MRI Engine
 * Local Three.js (zero CDN dependency, zero planet bloat)
 * Supports: Thinking (General/Specific), All 5 Senses (incl. Taste & Smell Bypass),
 * Full Emotion Switchboard (Excited, Sad, Fear, Empathy, Compassion), Gratitude (mPFC+ACC),
 * Dopamine Addiction Circuit (SN/VTA -> NAcc -> PFC), and Memory (Hippocampus).
 */
import * as THREE from '../vendor/three.module.js';

// ============================================================================
// DETERMINISTIC 3D SMOOTH NOISE (for anatomically realistic gyri & sulci)
// ============================================================================
function hash3(x, y, z) {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return h - Math.floor(h);
}

function noise3D(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;
  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return (nxy0 + (nxy1 - nxy0) * uz) * 2 - 1;
}

function fbm3(x, y, z) {
  return (
    noise3D(x, y, z) * 0.56 +
    noise3D(x * 2.03 + 5.2, y * 2.03 - 1.3, z * 2.03 + 2.8) * 0.29 +
    noise3D(x * 4.07 - 2.1, y * 4.07 + 7.4, z * 4.07 - 4.1) * 0.15
  );
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

// ============================================================================
// RADIAL BOLD fMRI GLOW TEXTURE & SYMMETRICAL MRI SCAN PLANE
// ============================================================================
function createGlowTexture(innerRgba, outerRgba) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0.0, innerRgba);
  g.addColorStop(0.32, outerRgba);
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createMriPlaneTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  const rad = ctx.createRadialGradient(256, 256, 20, 256, 256, 245);
  rad.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  rad.addColorStop(0.72, 'rgba(14, 165, 233, 0.07)');
  rad.addColorStop(1, 'rgba(14, 165, 233, 0.0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.lineWidth = 2.5;
  const m = 26, len = 34;
  [[m, m, 1, 1], [512 - m, m, -1, 1], [m, 512 - m, 1, -1], [512 - m, 512 - m, -1, -1]].forEach(([x, y, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * len);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * len, y);
    ctx.stroke();
  });

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.20)';
  ctx.lineWidth = 1;
  for (let i = 64; i <= 448; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 36); ctx.lineTo(i, 476); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, i); ctx.lineTo(476, i); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.50)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(256, 28); ctx.lineTo(256, 484); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(28, 256); ctx.lineTo(484, 256); ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  for (let t = 56; t <= 456; t += 16) {
    const big = (t - 56) % 64 === 0;
    ctx.beginPath(); ctx.moveTo(28, t); ctx.lineTo(big ? 44 : 36, t); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(t, 484); ctx.lineTo(t, big ? 468 : 476); ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(256, 256, 22, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// ANATOMICAL 3D CEREBRAL HEMISPHERE BUILDER (Gyri, Sulci & All Region Masks)
// ============================================================================
function createCerebralHemisphere(side) {
  const geo = new THREE.SphereGeometry(1, 96, 68);
  const pos = geo.attributes.position;
  const count = pos.count;

  const sulcusVals = new Float32Array(count);
  const regionWeights = {
    dlpfc: new Float32Array(count),
    broca: new Float32Array(count),
    parietalMath: new Float32Array(count),
    mpfc: new Float32Array(count),
    acc: new Float32Array(count),
    vmpfc: new Float32Array(count),
    occipital: new Float32Array(count),
    auditory: new Float32Array(count),
    somatosensory: new Float32Array(count)
  };

  const colors = new Float32Array(count * 3);
  const v = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const ux = v.x, uy = v.y, uz = v.z;
    const lx = ux * side;
    const isMedial = smoothstep(0.18, -0.35, lx);

    let xLocal;
    if (lx < 0) {
      xLocal = 0.032 + 0.145 * (1.0 - Math.pow(-lx, 0.44));
    } else {
      xLocal = 0.177 + 0.745 * Math.pow(lx, 0.76);
    }

    let y = uy * 1.04;
    let z = uz * 1.46;

    const frontFactor = smoothstep(0.20, 1.0, uz);
    const backFactor = smoothstep(-0.25, -1.0, uz);
    xLocal *= (1.0 - 0.14 * frontFactor - 0.16 * backFactor);
    y += 0.08 * smoothstep(-0.2, 0.65, uy) * (1.0 - 0.5 * Math.abs(uz));

    const orbitalMask = smoothstep(0.18, 0.92, uz) * smoothstep(-0.08, -0.92, uy);
    y += 0.25 * orbitalMask;

    const tentorialMask = smoothstep(-0.12, -0.90, uz) * smoothstep(-0.05, -0.88, uy);
    y += 0.40 * tentorialMask;

    const tempZ = Math.exp(-Math.pow((uz - 0.04) / 0.44, 2));
    const tempY = smoothstep(0.14, -0.45, uy) * smoothstep(-0.96, -0.52, uy);
    const tempLat = smoothstep(0.05, 0.55, lx);
    const temporalMask = tempZ * tempY * tempLat;
    xLocal += 0.125 * temporalMask;
    y -= 0.19 * temporalMask;
    z += 0.09 * temporalMask * smoothstep(-0.1, 0.45, uz);

    const rCallosum = Math.hypot((z + 0.04) * 0.78, (y + 0.06) * 1.15);
    const callosalRecess = smoothstep(0.55, 0.25, rCallosum) * smoothstep(-0.05, -0.55, lx);
    xLocal += 0.075 * callosalRecess;

    const ySylvian = -0.07 - 0.36 * (z - 0.08);
    const distSylvian = Math.abs(y - ySylvian);
    const sylvianRange = smoothstep(-0.55, -0.20, z) * smoothstep(0.86, 0.48, z) * smoothstep(0.15, 0.52, lx);
    const sylvianGroove = Math.exp(-Math.pow(distSylvian / 0.105, 2)) * sylvianRange;

    const zCentral = -0.04 - 0.28 * (y - 0.34);
    const distCentral = Math.abs(z - zCentral);
    const centralRange = smoothstep(-0.04, 0.26, y) * smoothstep(-0.08, 0.28, lx);
    const centralGroove = Math.exp(-Math.pow(distCentral / 0.085, 2)) * centralRange;

    const zPO = -0.78 + 0.16 * y;
    const poGroove = Math.exp(-Math.pow((z - zPO) / 0.09, 2)) * smoothstep(-0.1, 0.4, y);

    const rCing = Math.hypot((z - 0.02) * 0.72, (y + 0.02) * 1.05);
    const cingGroove = Math.exp(-Math.pow((rCing - 0.56) / 0.065, 2)) * smoothstep(-0.05, -0.45, lx) * smoothstep(-0.45, 0.15, y);

    const macroFissure = Math.min(1.0, sylvianGroove * 1.15 + centralGroove * 0.65 + poGroove * 0.45 + cingGroove * 0.62);

    const px = xLocal * 1.15, py = y * 1.15, pz = z * 1.05;
    const seedX = side > 0 ? 1.7 : -1.7;
    const wx = px + 0.36 * fbm3(px * 1.85 + seedX, py * 1.85, pz * 1.85);
    const wy = py + 0.36 * fbm3(px * 1.85, py * 1.85 + 3.4, pz * 1.85);
    const wz = pz + 0.36 * fbm3(px * 1.85, py * 1.85, pz * 1.85 - 2.6);

    const n1 = noise3D(wx * 4.05 + seedX * 0.4, wy * 4.05, wz * 4.05);
    const n2 = noise3D(wx * 7.4 - seedX * 0.3, wy * 7.4 + 1.9, wz * 7.4);

    const sulc1 = Math.exp(-Math.pow(n1 * 4.6, 2.0));
    const sulc2 = Math.exp(-Math.pow(n2 * 5.2, 2.0));
    const gyriEnable = 1.0 - callosalRecess * 0.88;
    const microSulcus = (sulc1 * 0.84 + sulc2 * 0.28) * gyriEnable;
    const totalSulcus = clamp(microSulcus * 0.88 + macroFissure * 0.78, 0, 1);
    sulcusVals[i] = totalSulcus;

    const xSigned = side * xLocal;
    const radial = new THREE.Vector3(xSigned * (isMedial > 0.5 ? 0.25 : 1.0), y, z).normalize();
    const disp = (-0.088 * totalSulcus + 0.022 * (1.0 - totalSulcus) * gyriEnable);

    const fx = xSigned + radial.x * disp * (1.0 - isMedial * 0.72);
    const fy = y + radial.y * disp;
    const fz = z + radial.z * disp;
    pos.setXYZ(i, fx, fy, fz);

    // Region masks
    regionWeights.dlpfc[i] =
      smoothstep(0.55, 1.05, fz) * smoothstep(-0.10, 0.35, fy) * smoothstep(0.10, 0.48, lx);

    // Broca / Language area (inferior lateral frontal cortex)
    regionWeights.broca[i] =
      smoothstep(0.18, 0.58, fz) * smoothstep(0.95, 0.62, fz) *
      smoothstep(-0.35, -0.02, fy) * smoothstep(0.42, 0.14, fy) * smoothstep(0.32, 0.70, lx);

    // Posterior Parietal (Math, Logic & Spatial Reasoning)
    regionWeights.parietalMath[i] =
      smoothstep(-0.82, -0.35, fz) * smoothstep(0.05, -0.25, fz) *
      smoothstep(0.22, 0.68, fy) * smoothstep(0.05, 0.42, lx);

    regionWeights.mpfc[i] =
      smoothstep(0.58, 1.08, fz) * smoothstep(-0.38, 0.22, fy) *
      smoothstep(0.95, 0.52, fy) * smoothstep(0.05, -0.32, lx);

    const distAccArch = Math.abs(rCing - 0.44);
    regionWeights.acc[i] =
      Math.exp(-Math.pow(distAccArch / 0.14, 2)) *
      smoothstep(-0.18, 0.38, fz) * smoothstep(1.02, 0.65, fz) *
      smoothstep(-0.18, 0.15, fy) * smoothstep(0.08, -0.35, lx);

    regionWeights.vmpfc[i] =
      smoothstep(0.45, 0.95, fz) * smoothstep(0.02, -0.36, fy) * smoothstep(0.32, -0.25, lx);

    regionWeights.occipital[i] =
      smoothstep(-0.76, -1.20, fz) * smoothstep(-0.62, -0.18, fy) * smoothstep(0.75, 0.25, fy);

    const distAudY = Math.abs(fy - (ySylvian - 0.18));
    regionWeights.auditory[i] =
      Math.exp(-Math.pow(distAudY / 0.20, 2)) *
      smoothstep(-0.52, -0.18, fz) * smoothstep(0.50, 0.16, fz) * smoothstep(0.28, 0.68, lx);

    const distSomato = Math.abs(fz - (zCentral - 0.17));
    regionWeights.somatosensory[i] =
      Math.exp(-Math.pow(distSomato / 0.14, 2)) *
      smoothstep(0.08, 0.45, fy) * smoothstep(-0.08, 0.32, lx);
  }

  geo.computeVertexNormals();
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.45,
    metalness: 0.02,
    clearcoat: 0.28,
    clearcoatRoughness: 0.36,
    transparent: false,
    opacity: 1.0,
    side: THREE.FrontSide
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData = { side, sulcusVals, regionWeights };
  return mesh;
}

// ============================================================================
// CEREBELLUM, BRAINSTEM, CORPUS CALLOSUM & TRANSLUCENT HUMAN HEAD SHELL
// ============================================================================
function createCerebellum() {
  const group = new THREE.Group();
  const buildLobe = (side) => {
    const geo = new THREE.SphereGeometry(0.42, 48, 36);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const foliaVals = new Float32Array(pos.count);
    const v = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      let x = v.x * 1.15, y = v.y * 0.78, z = v.z * 0.88;
      const stripe = Math.sin(y * 58.0 + Math.cos(x * 7.0) * 1.4 + z * 4.5);
      const groove = Math.exp(-Math.pow((stripe + 0.1) * 2.4, 2));
      foliaVals[i] = groove;
      const n = new THREE.Vector3(x, y, z).normalize();
      x -= n.x * groove * 0.024;
      y -= n.y * groove * 0.024;
      z -= n.z * groove * 0.024;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: 0.52, metalness: 0.02, clearcoat: 0.18,
      transparent: false, opacity: 1.0
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(side * 0.36, -0.62, -0.82);
    m.rotation.set(0.18, side * -0.18, side * 0.08);
    m.userData = { foliaVals, side };
    return m;
  };
  const left = buildLobe(1), right = buildLobe(-1);
  group.add(left, right);
  return { group, lobes: [left, right] };
}

function createBrainstem() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.22, -0.12),
    new THREE.Vector3(0, -0.58, -0.20),
    new THREE.Vector3(0, -0.96, -0.34),
    new THREE.Vector3(0, -1.48, -0.46)
  ]);
  const geo = new THREE.TubeGeometry(curve, 36, 0.21, 28, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const pons = Math.exp(-Math.pow((y + 0.60) / 0.22, 2));
    const taper = smoothstep(-1.52, -0.50, y) * 0.42 + 0.58;
    x *= (taper + pons * 0.38);
    const zCenter = lerp(-0.12, -0.46, clamp((-0.22 - y) / 1.26, 0, 1));
    let dz = (z - zCenter) * (taper + pons * 0.25);
    if (dz > 0) dz += pons * 0.14;
    pos.setXYZ(i, x, y, zCenter + dz);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D9B9B2'), roughness: 0.48, metalness: 0.02, clearcoat: 0.15,
    transparent: true, opacity: 1.0
  }));
}

function createCorpusCallosumHalf(side) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.055, -0.02, 0.44),
    new THREE.Vector3(side * 0.055, 0.17, 0.48),
    new THREE.Vector3(side * 0.055, 0.28, 0.18),
    new THREE.Vector3(side * 0.055, 0.24, -0.22),
    new THREE.Vector3(side * 0.055, 0.08, -0.50)
  ]);
  const geo = new THREE.TubeGeometry(curve, 36, 0.085, 16, false);
  geo.scale(0.55, 1.0, 1.0);
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F2E5DF'), roughness: 0.38, clearcoat: 0.2, transparent: true, opacity: 0.96
  }));
}

function createHumanHeadHalf(side) {
  const uSeg = 42, vSeg = 48;
  const positions = [], indices = [];
  for (let iv = 0; iv <= vSeg; iv++) {
    const v = iv / vSeg;
    const y = lerp(1.56, -2.18, Math.pow(v, 0.96));
    let rx, rzFront, rzBack;
    if (y > 0.22) {
      const t = clamp((y - 0.22) / (1.56 - 0.22), 0, 1);
      const dome = Math.sqrt(Math.max(0.0001, 1.0 - Math.pow(t, 2.05)));
      rx = 1.18 * dome; rzFront = 1.66 * dome; rzBack = 1.72 * dome;
    } else if (y > -1.26) {
      const t = clamp((0.22 - y) / 1.48, 0, 1);
      rx = 1.18 * (1.0 - 0.36 * Math.pow(t, 1.35));
      rzFront = 1.66 * (1.0 - 0.14 * t * t);
      rzBack = lerp(1.72, 0.78, smoothstep(0.05, 0.85, t));
    } else {
      const t = clamp((-1.26 - y) / 0.92, 0, 1);
      const flare = smoothstep(0.55, 1.0, t);
      rx = lerp(0.70, 1.42, flare); rzFront = lerp(0.76, 1.02, flare); rzBack = lerp(0.78, 0.96, flare);
    }

    for (let iu = 0; iu <= uSeg; iu++) {
      const u = iu / uSeg;
      const theta = u * Math.PI;
      const sinT = Math.sin(theta), cosT = Math.cos(theta);
      let x = side * rx * sinT;
      let z = (cosT >= 0 ? rzFront : rzBack) * cosT;

      if (cosT > 0.35 && y < 0.48 && y > -1.35) {
        const frontFace = smoothstep(0.35, 0.95, cosT);
        const midline = Math.exp(-Math.pow(sinT / 0.22, 2));
        z += 0.08 * Math.exp(-Math.pow((y - 0.24) / 0.14, 2)) * smoothstep(0.45, 0.90, cosT);
        z -= 0.16 * Math.exp(-Math.pow((sinT - 0.32) / 0.16, 2)) * Math.exp(-Math.pow((y - 0.01) / 0.15, 2)) * frontFace;
        const noseY = smoothstep(0.18, -0.05, y) * smoothstep(-0.50, -0.34, y);
        const noseTip = Math.exp(-Math.pow((y + 0.34) / 0.11, 2));
        z += (0.20 * noseY + 0.18 * noseTip) * midline * frontFace;
        z += 0.055 * Math.exp(-Math.pow((y + 0.72) / 0.07, 2)) * Math.exp(-Math.pow(sinT / 0.34, 2)) * frontFace;
        z -= 0.045 * Math.exp(-Math.pow((y + 0.92) / 0.08, 2)) * midline * frontFace;
        z += 0.09 * Math.exp(-Math.pow((y + 1.14) / 0.14, 2)) * Math.exp(-Math.pow(sinT / 0.32, 2)) * frontFace;
        const underChin = smoothstep(-1.14, -1.42, y);
        z = lerp(z, 0.72 * cosT, underChin * 0.85);
      }
      const ear = Math.exp(-Math.pow((u - 0.54) / 0.07, 2)) * Math.exp(-Math.pow((y + 0.22) / 0.22, 2));
      x += side * 0.09 * ear;
      positions.push(x, y, z);
    }
  }

  for (let iv = 0; iv < vSeg; iv++) {
    for (let iu = 0; iu < uSeg; iu++) {
      const a = iv * (uSeg + 1) + iu, b = a + 1;
      const c = (iv + 1) * (uSeg + 1) + iu, d = c + 1;
      if (side > 0) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#BFDBFE'),
    emissive: new THREE.Color('#1D4ED8'),
    emissiveIntensity: 0.08,
    roughness: 0.16,
    metalness: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(geo, mat);
  const edgeGeo = new THREE.EdgesGeometry(geo, 12);
  const lineMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#3B82F6'), transparent: true, opacity: 0.16, depthWrite: false
  });
  mesh.add(new THREE.LineSegments(edgeGeo, lineMat));
  return { mesh, mat, lineMat };
}

// ============================================================================
// MAIN INTERACTIVE 3D BRAIN STAGE CONTROLLER
// ============================================================================
export class Brain3DStage {
  constructor(canvas, pinLayer) {
    this.canvas = canvas;
    this.pinLayer = pinLayer;

    this.renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: true,
      powerPreference: 'high-performance', preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 100);
    this.camera.position.set(0, 0.1, 6.2);

    // Three-point studio lighting
    this.scene.add(new THREE.HemisphereLight('#FFFFFF', '#94A3B8', 1.18));
    const key = new THREE.DirectionalLight('#FFFBF5', 1.75);
    key.position.set(4.5, 5.5, 5.5);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight('#DBEAFE', 0.95);
    fill.position.set(-5.0, 2.0, 3.5);
    this.scene.add(fill);
    const rim = new THREE.DirectionalLight('#93C5FD', 0.85);
    rim.position.set(0.0, 3.5, -6.0);
    this.scene.add(rim);

    this.brainRoot = new THREE.Group();
    this.scene.add(this.brainRoot);

    this.visible = false;
    this.targetYaw = 0.65; this.yaw = 0.65;
    this.targetPitch = 0.10; this.pitch = 0.10;
    this.targetDist = 5.6; this.dist = 5.6;
    this.targetPanY = 0.0; this.panY = 0.0;
    this.autoRotateSpeed = 0.08;

    this.targetSplit = 0.0; this.split = 0.0;
    this.targetHead = 0.0; this.headVis = 0.0;
    this.targetHeadOpen = 1.0; this.headOpen = 1.0;
    this.mriMode = false; this.mriMix = 0.0;

    this.activeHighlight = 'overview';
    this.activePins = [];
    this.pinNodes = [];
    this.isDragging = false;
    this.lastPointer = { x: 0, y: 0 };
    this.userInteracted = false;

    this.glowCyan    = createGlowTexture('rgba(125,211,252,0.95)', 'rgba(37,99,235,0.45)');
    this.glowGold    = createGlowTexture('rgba(253,230,138,0.95)', 'rgba(245,158,11,0.48)');
    this.glowRose    = createGlowTexture('rgba(253,164,175,0.95)', 'rgba(225,29,72,0.50)');
    this.glowEmerald = createGlowTexture('rgba(110,231,183,0.95)', 'rgba(5,150,105,0.48)');
    this.glowViolet  = createGlowTexture('rgba(196,181,253,0.95)', 'rgba(124,58,237,0.48)');
    this.glowBlue    = createGlowTexture('rgba(147,197,253,0.95)', 'rgba(37,99,235,0.50)');
    this.glowMagenta = createGlowTexture('rgba(249,168,212,0.95)', 'rgba(236,72,153,0.50)');

    this._buildBrainAndHead();
    this._setupPointerControls();

    this.isStill = window.location.search.includes('still=1');
    this.stillFrames = 0;
    this.startTime = performance.now();
    this.lastTime = this.startTime;
    this._onResize();
    window.addEventListener('resize', () => this._onResize());
    this._animate();
  }

  _buildBrainAndHead() {
    this.anatomyGroup = new THREE.Group();
    this.anatomyGroup.position.set(0, 0.08, 0);
    this.brainRoot.add(this.anatomyGroup);

    this.leftHemiGroup = new THREE.Group();
    this.rightHemiGroup = new THREE.Group();
    this.anatomyGroup.add(this.leftHemiGroup, this.rightHemiGroup);

    this.leftHemi = createCerebralHemisphere(1);
    this.rightHemi = createCerebralHemisphere(-1);
    this.leftHemiGroup.add(this.leftHemi);
    this.rightHemiGroup.add(this.rightHemi);

    this.leftCC = createCorpusCallosumHalf(1);
    this.rightCC = createCorpusCallosumHalf(-1);
    this.leftHemiGroup.add(this.leftCC);
    this.rightHemiGroup.add(this.rightCC);

    this.organs = {};
    const makeOrganMat = (hex) => new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex), emissive: new THREE.Color(hex), emissiveIntensity: 0.05,
      roughness: 0.36, metalness: 0.04, clearcoat: 0.35, transparent: true, opacity: 0.96
    });

    // Anterior Insula (Empathy for pain + Taste gustatory cortex!)
    this.organs.insula = [];
    [1, -1].forEach((s) => {
      const geo = new THREE.SphereGeometry(0.22, 24, 20);
      geo.scale(0.55, 1.05, 1.35);
      const m = new THREE.Mesh(geo, makeOrganMat('#E5989B'));
      m.position.set(s * 0.50, -0.05, 0.24);
      (s > 0 ? this.leftHemiGroup : this.rightHemiGroup).add(m);
      this.organs.insula.push(m);
    });

    // Medial Cingulate Arches (pgACC/ACC, aMCC, sgACC for Sadness, mOFC)
    this.organs.acc = [];
    this.organs.amcc = [];
    this.organs.pgacc = [];
    this.organs.sgacc = [];
    this.organs.mofc = [];
    [1, -1].forEach((s) => {
      const parent = s > 0 ? this.leftHemiGroup : this.rightHemiGroup;
      const pgCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.085, -0.14, 0.62),
        new THREE.Vector3(s * 0.085, 0.12, 0.70),
        new THREE.Vector3(s * 0.085, 0.35, 0.52),
        new THREE.Vector3(s * 0.085, 0.44, 0.24)
      ]);
      const pgMesh = new THREE.Mesh(new THREE.TubeGeometry(pgCurve, 28, 0.072, 14, false), makeOrganMat('#D6A6A0'));
      pgMesh.scale.x = 0.62;
      parent.add(pgMesh);
      this.organs.pgacc.push(pgMesh);
      this.organs.acc.push(pgMesh);

      const amccCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.085, 0.44, 0.28),
        new THREE.Vector3(s * 0.085, 0.46, 0.02),
        new THREE.Vector3(s * 0.085, 0.41, -0.24)
      ]);
      const amccMesh = new THREE.Mesh(new THREE.TubeGeometry(amccCurve, 20, 0.072, 14, false), makeOrganMat('#D6A6A0'));
      amccMesh.scale.x = 0.62;
      parent.add(amccMesh);
      this.organs.amcc.push(amccMesh);

      // Subgenual ACC (Brodmann 25 — Sadness / Heartbreak hub beneath Corpus Callosum genu!)
      const sgGeo = new THREE.SphereGeometry(0.14, 20, 16);
      sgGeo.scale(0.55, 0.85, 1.3);
      const sgMesh = new THREE.Mesh(sgGeo, makeOrganMat('#93B5E1'));
      sgMesh.position.set(s * 0.10, -0.14, 0.44);
      parent.add(sgMesh);
      this.organs.sgacc.push(sgMesh);

      const mofcGeo = new THREE.SphereGeometry(0.18, 22, 18);
      mofcGeo.scale(0.55, 0.62, 1.55);
      const mofcMesh = new THREE.Mesh(mofcGeo, makeOrganMat('#D9B1A8'));
      mofcMesh.position.set(s * 0.13, -0.25, 0.68);
      parent.add(mofcMesh);
      this.organs.mofc.push(mofcMesh);
    });

    // Deep Central Core (anchored in center when hemispheres split open!)
    this.coreGroup = new THREE.Group();
    this.anatomyGroup.add(this.coreGroup);

    this.cerebellum = createCerebellum();
    this.coreGroup.add(this.cerebellum.group);
    this.brainstem = createBrainstem();
    this.coreGroup.add(this.brainstem);

    // Thalamus
    this.organs.thalamus = [];
    [1, -1].forEach((s) => {
      const geo = new THREE.SphereGeometry(0.24, 28, 22);
      geo.scale(0.76, 0.85, 1.32);
      const m = new THREE.Mesh(geo, makeOrganMat('#C9B1BD'));
      m.position.set(s * 0.17, -0.02, -0.06);
      m.rotation.y = s * -0.16;
      this.coreGroup.add(m);
      this.organs.thalamus.push(m);
    });

    // Hippocampus + Fornix
    this.organs.hippocampus = [];
    [1, -1].forEach((s) => {
      const hipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.34, -0.40, 0.08),
        new THREE.Vector3(s * 0.40, -0.34, -0.24),
        new THREE.Vector3(s * 0.31, -0.10, -0.46),
        new THREE.Vector3(s * 0.16, 0.14, -0.28),
        new THREE.Vector3(s * 0.08, 0.21, 0.06)
      ]);
      const geo = new THREE.TubeGeometry(hipCurve, 44, 0.078, 16, false);
      const m = new THREE.Mesh(geo, makeOrganMat('#B8A8D8'));
      this.coreGroup.add(m);
      this.organs.hippocampus.push(m);
    });

    // Amygdala
    this.organs.amygdala = [];
    [1, -1].forEach((s) => {
      const geo = new THREE.SphereGeometry(0.138, 24, 20);
      geo.scale(0.92, 0.88, 1.15);
      const m = new THREE.Mesh(geo, makeOrganMat('#E09595'));
      m.position.set(s * 0.33, -0.39, 0.24);
      this.coreGroup.add(m);
      this.organs.amygdala.push(m);
    });

    // Ventral Striatum / Nucleus Accumbens (NAcc)
    this.organs.nacc = [];
    [1, -1].forEach((s) => {
      const geo = new THREE.SphereGeometry(0.15, 24, 20);
      geo.scale(0.95, 0.90, 1.25);
      const m = new THREE.Mesh(geo, makeOrganMat('#9ED2B8'));
      m.position.set(s * 0.19, -0.15, 0.36);
      this.coreGroup.add(m);
      this.organs.nacc.push(m);
    });

    // Midbrain SN/VTA + Hypothalamus
    this.organs.vta = [];
    this.organs.hypothalamus = [];
    [1, -1].forEach((s) => {
      const vta = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), makeOrganMat('#F3C582'));
      vta.position.set(s * 0.10, -0.42, -0.12);
      this.coreGroup.add(vta);
      this.organs.vta.push(vta);

      const hyp = new THREE.Mesh(new THREE.SphereGeometry(0.10, 18, 14), makeOrganMat('#F4A261'));
      hyp.position.set(s * 0.09, -0.28, 0.14);
      this.coreGroup.add(hyp);
      this.organs.hypothalamus.push(hyp);
    });

    // Olfactory Bulbs & Tracts
    this.organs.olfactory = [];
    [1, -1].forEach((s) => {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 14), makeOrganMat('#F4B886'));
      bulb.scale.set(0.85, 0.65, 1.85);
      bulb.position.set(s * 0.15, -0.43, 0.96);
      this.coreGroup.add(bulb);
      this.organs.olfactory.push(bulb);

      const tractCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.15, -0.43, 0.94),
        new THREE.Vector3(s * 0.20, -0.44, 0.58),
        new THREE.Vector3(s * 0.32, -0.40, 0.26),
        new THREE.Vector3(s * 0.35, -0.40, 0.06)
      ]);
      const tract = new THREE.Mesh(new THREE.TubeGeometry(tractCurve, 32, 0.028, 10, false), makeOrganMat('#F4B886'));
      this.coreGroup.add(tract);
      this.organs.olfactory.push(tract);
    });

    // Animated Neural Pathways
    this.pathways = {};
    this.pulses = [];
    const buildPathway = (name, curves, colorHex) => {
      const group = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 0.84 });
      const pulseMat = new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(255,255,255,0.98)', colorHex + 'BB'),
        blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
      });
      curves.forEach((pts) => {
        const c = new THREE.CatmullRomCurve3(pts);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(c, 36, 0.024, 10, false), mat));
        for (let k = 0; k < 3; k++) {
          const sp = new THREE.Sprite(pulseMat);
          sp.scale.set(0.25, 0.25, 0.25);
          group.add(sp);
          this.pulses.push({ sprite: sp, curve: c, phase: k / 3, group });
        }
      });
      group.visible = false;
      this.coreGroup.add(group);
      this.pathways[name] = group;
    };

    buildPathway('vision', [
      [new THREE.Vector3(0.36, -0.28, 1.32), new THREE.Vector3(0.04, -0.30, 0.56), new THREE.Vector3(0.22, -0.06, -0.14), new THREE.Vector3(0.42, -0.06, -0.68), new THREE.Vector3(0.26, -0.04, -1.26)],
      [new THREE.Vector3(-0.36, -0.28, 1.32), new THREE.Vector3(-0.04, -0.30, 0.56), new THREE.Vector3(-0.22, -0.06, -0.14), new THREE.Vector3(-0.42, -0.06, -0.68), new THREE.Vector3(-0.26, -0.04, -1.26)]
    ], '#0284C7');

    buildPathway('hearing', [
      [new THREE.Vector3(0.18, -0.74, -0.24), new THREE.Vector3(0.22, -0.12, -0.16), new THREE.Vector3(0.56, -0.14, -0.06), new THREE.Vector3(0.84, -0.12, 0.02)],
      [new THREE.Vector3(-0.18, -0.74, -0.24), new THREE.Vector3(-0.22, -0.12, -0.16), new THREE.Vector3(-0.56, -0.14, -0.06), new THREE.Vector3(-0.84, -0.12, 0.02)]
    ], '#7C3AED');

    buildPathway('smell', [
      [new THREE.Vector3(0.15, -0.43, 0.96), new THREE.Vector3(0.21, -0.44, 0.58), new THREE.Vector3(0.33, -0.40, 0.24), new THREE.Vector3(0.38, -0.35, -0.18)],
      [new THREE.Vector3(-0.15, -0.43, 0.96), new THREE.Vector3(-0.21, -0.44, 0.58), new THREE.Vector3(-0.33, -0.40, 0.24), new THREE.Vector3(-0.38, -0.35, -0.18)]
    ], '#FF5436');

    buildPathway('taste', [
      [new THREE.Vector3(0.10, -0.92, -0.28), new THREE.Vector3(0.18, -0.06, -0.04), new THREE.Vector3(0.46, -0.05, 0.22)],
      [new THREE.Vector3(-0.10, -0.92, -0.28), new THREE.Vector3(-0.18, -0.06, -0.04), new THREE.Vector3(-0.46, -0.05, 0.22)]
    ], '#EC4899');

    buildPathway('touch', [
      [new THREE.Vector3(0.08, -1.35, -0.42), new THREE.Vector3(0.16, -0.04, -0.10), new THREE.Vector3(0.46, 0.56, -0.18), new THREE.Vector3(0.32, 0.92, -0.26)],
      [new THREE.Vector3(-0.08, -1.35, -0.42), new THREE.Vector3(-0.16, -0.04, -0.10), new THREE.Vector3(-0.46, 0.56, -0.18), new THREE.Vector3(-0.32, 0.92, -0.26)],
      [new THREE.Vector3(0.10, -0.95, -0.36), new THREE.Vector3(0.36, -0.62, -0.82)],
      [new THREE.Vector3(-0.10, -0.95, -0.36), new THREE.Vector3(-0.36, -0.62, -0.82)]
    ], '#0D9488');

    // Mesolimbic Dopamine Reward + Addiction Pathway (SN/VTA -> NAcc -> PFC + Hippocampus!)
    buildPathway('dopamine', [
      [new THREE.Vector3(0.10, -0.42, -0.12), new THREE.Vector3(0.16, -0.26, 0.14), new THREE.Vector3(0.19, -0.15, 0.36), new THREE.Vector3(0.24, 0.12, 0.88)],
      [new THREE.Vector3(-0.10, -0.42, -0.12), new THREE.Vector3(-0.16, -0.26, 0.14), new THREE.Vector3(-0.19, -0.15, 0.36), new THREE.Vector3(-0.24, 0.12, 0.88)],
      [new THREE.Vector3(0.10, -0.42, -0.12), new THREE.Vector3(0.28, -0.38, -0.18), new THREE.Vector3(0.34, -0.34, 0.04)],
      [new THREE.Vector3(-0.10, -0.42, -0.12), new THREE.Vector3(-0.28, -0.38, -0.18), new THREE.Vector3(-0.34, -0.34, 0.04)]
    ], '#FFB703');

    buildPathway('fear', [
      [new THREE.Vector3(0.33, -0.39, 0.24), new THREE.Vector3(0.14, -0.30, 0.14), new THREE.Vector3(0.06, -0.65, -0.22), new THREE.Vector3(0.04, -1.25, -0.40)],
      [new THREE.Vector3(-0.33, -0.39, 0.24), new THREE.Vector3(-0.14, -0.30, 0.14), new THREE.Vector3(-0.06, -0.65, -0.22), new THREE.Vector3(-0.04, -1.25, -0.40)]
    ], '#EF4444');

    // BOLD fMRI Halos
    this.halos = {};
    const addHalo = (key, pos, tex, scale = 0.85, parent = this.coreGroup) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.0, depthWrite: false
      }));
      sp.position.copy(pos);
      sp.scale.set(scale, scale, scale);
      parent.add(sp);
      if (!this.halos[key]) this.halos[key] = [];
      this.halos[key].push(sp);
    };

    addHalo('dlpfc', new THREE.Vector3(0.56, 0.38, 1.04), this.glowCyan, 1.05, this.leftHemiGroup);
    addHalo('dlpfc', new THREE.Vector3(-0.56, 0.38, 1.04), this.glowCyan, 1.05, this.rightHemiGroup);
    addHalo('specific', new THREE.Vector3(0.76, 0.06, 0.52), this.glowGold, 0.88, this.leftHemiGroup);
    addHalo('specific', new THREE.Vector3(0.45, 0.68, -0.48), this.glowViolet, 0.92, this.leftHemiGroup);
    addHalo('mpfc', new THREE.Vector3(0.14, 0.20, 0.94), this.glowEmerald, 0.92, this.leftHemiGroup);
    addHalo('mpfc', new THREE.Vector3(-0.14, 0.20, 0.94), this.glowEmerald, 0.92, this.rightHemiGroup);
    addHalo('acc', new THREE.Vector3(0.12, 0.30, 0.48), this.glowGold, 0.78, this.leftHemiGroup);
    addHalo('acc', new THREE.Vector3(-0.12, 0.30, 0.48), this.glowGold, 0.78, this.rightHemiGroup);
    addHalo('empathy', new THREE.Vector3(0.52, -0.05, 0.24), this.glowRose, 0.78, this.leftHemiGroup);
    addHalo('empathy', new THREE.Vector3(-0.52, -0.05, 0.24), this.glowRose, 0.78, this.rightHemiGroup);
    addHalo('compassion', new THREE.Vector3(0.19, -0.15, 0.36), this.glowEmerald, 0.82, this.coreGroup);
    addHalo('compassion', new THREE.Vector3(-0.19, -0.15, 0.36), this.glowEmerald, 0.82, this.coreGroup);
    addHalo('amygdala', new THREE.Vector3(0.33, -0.39, 0.24), this.glowRose, 0.80, this.coreGroup);
    addHalo('amygdala', new THREE.Vector3(-0.33, -0.39, 0.24), this.glowRose, 0.80, this.coreGroup);
    addHalo('sad', new THREE.Vector3(0.12, -0.14, 0.44), this.glowBlue, 0.85, this.leftHemiGroup);
    addHalo('sad', new THREE.Vector3(-0.12, -0.14, 0.44), this.glowBlue, 0.85, this.rightHemiGroup);
    addHalo('excited', new THREE.Vector3(0.19, -0.15, 0.36), this.glowGold, 0.90, this.coreGroup);
    addHalo('excited', new THREE.Vector3(-0.19, -0.15, 0.36), this.glowGold, 0.90, this.coreGroup);
    addHalo('occipital', new THREE.Vector3(0.34, -0.02, -1.24), this.glowCyan, 1.02, this.leftHemiGroup);
    addHalo('occipital', new THREE.Vector3(-0.34, -0.02, -1.24), this.glowCyan, 1.02, this.rightHemiGroup);
    addHalo('auditory', new THREE.Vector3(0.84, -0.12, 0.02), this.glowViolet, 0.88, this.leftHemiGroup);
    addHalo('olfactory', new THREE.Vector3(0.15, -0.43, 0.94), this.glowGold, 0.76, this.coreGroup);
    addHalo('taste', new THREE.Vector3(0.50, -0.05, 0.24), this.glowMagenta, 0.84, this.leftHemiGroup);
    addHalo('touch', new THREE.Vector3(0.46, 0.72, -0.22), this.glowEmerald, 0.95, this.leftHemiGroup);
    addHalo('hippocampus', new THREE.Vector3(0.36, -0.32, -0.18), this.glowViolet, 0.88, this.coreGroup);
    addHalo('hippocampus', new THREE.Vector3(-0.36, -0.32, -0.18), this.glowViolet, 0.88, this.coreGroup);
    addHalo('dopamine', new THREE.Vector3(0.10, -0.42, -0.12), this.glowGold, 0.80, this.coreGroup);
    addHalo('dopamine', new THREE.Vector3(0.19, -0.15, 0.36), this.glowMagenta, 0.92, this.coreGroup);
    addHalo('dopamine', new THREE.Vector3(-0.19, -0.15, 0.36), this.glowMagenta, 0.92, this.coreGroup);

    // Translucent 3D Human Head Shell
    this.headGroup = new THREE.Group();
    this.leftHead = createHumanHeadHalf(1);
    this.rightHead = createHumanHeadHalf(-1);
    this.headGroup.add(this.leftHead.mesh, this.rightHead.mesh);
    this.anatomyGroup.add(this.headGroup);

    // Clinical Sweeping MRI Plane
    const planeMat = new THREE.MeshBasicMaterial({
      map: createMriPlaneTexture(), transparent: true, opacity: 0.0,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
    });
    this.mriPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 3.25), planeMat);
    this.mriPlane.rotation.y = Math.PI * 0.5;
    this.anatomyGroup.add(this.mriPlane);

    this._paintBrainColors();
  }

  _paintBrainColors() {
    const mri = this.mriMode;
    const h = this.activeHighlight;

    const cfg = {
      overview:          { cortexKey: null,            cortexHex: '#2563EB', intensity: 0.0,  organs: {}, halos: [], pathways: [] },
      thinking_general:  { cortexKey: 'dlpfc',         cortexHex: '#2563EB', intensity: 0.98, organs: {}, halos: ['dlpfc'], pathways: [] },
      thinking_specific: { cortexKey: 'broca',         cortexHex: '#F59E0B', intensity: 0.98, cortexKey2: 'parietalMath', cortexHex2: '#7C3AED', cerebellumHex: '#0D9488', organs: {}, halos: ['specific'], pathways: [] },
      feeling_core:      { cortexKey: 'vmpfc',         cortexHex: '#FF5436', intensity: 0.82, organs: { amygdala: '#E11D48', insula: '#FB7185', acc: '#F59E0B' }, halos: ['amygdala', 'empathy'], pathways: [] },
      vision:            { cortexKey: 'occipital',     cortexHex: '#0284C7', intensity: 0.98, organs: { thalamus: '#38BDF8' }, halos: ['occipital'], pathways: ['vision'] },
      hearing:           { cortexKey: 'auditory',      cortexHex: '#7C3AED', intensity: 0.98, organs: { thalamus: '#A78BFA' }, halos: ['auditory'], pathways: ['hearing'] },
      smell:             { cortexKey: null,            cortexHex: '#FF5436', intensity: 0.0,  organs: { olfactory: '#FF5436', amygdala: '#F97316', hippocampus: '#FB923C', thalamus: '#64748B' }, halos: ['olfactory', 'amygdala'], pathways: ['smell'] },
      taste:             { cortexKey: null,            cortexHex: '#EC4899', intensity: 0.0,  organs: { insula: '#EC4899', thalamus: '#F472B6' }, halos: ['taste'], pathways: ['taste'] },
      touch:             { cortexKey: 'somatosensory', cortexHex: '#0D9488', intensity: 0.98, organs: { thalamus: '#2DD4BF' }, cerebellumHex: '#0D9488', halos: ['touch'], pathways: ['touch'] },
      excited:           { cortexKey: 'vmpfc',         cortexHex: '#FFB703', intensity: 0.88, organs: { nacc: '#FFB703', amygdala: '#F97316', vta: '#FDE047' }, halos: ['excited', 'amygdala'], pathways: ['dopamine'] },
      sad:               { cortexKey: null,            cortexHex: '#3B82F6', intensity: 0.0,  organs: { sgacc: '#38BDF8', amygdala: '#6366F1', insula: '#818CF8' }, halos: ['sad'], pathways: [] },
      fear:              { cortexKey: null,            cortexHex: '#EF4444', intensity: 0.0,  organs: { amygdala: '#EF4444', hypothalamus: '#F97316' }, halos: ['amygdala'], pathways: ['fear'] },
      empathy:           { cortexKey: null,            cortexHex: '#E11D48', intensity: 0.0,  organs: { insula: '#E11D48', amcc: '#FB7185' }, halos: ['empathy'], pathways: [] },
      compassion:        { cortexKey: 'vmpfc',         cortexHex: '#F59E0B', intensity: 0.80, organs: { nacc: '#10B981', mofc: '#F59E0B', pgacc: '#10B981' }, halos: ['compassion'], pathways: [] },
      gratitude:         { cortexKey: 'mpfc',          cortexHex: '#059669', intensity: 0.98, cortexKey2: 'acc', cortexHex2: '#F59E0B', organs: { acc: '#F59E0B', pgacc: '#F59E0B' }, halos: ['mpfc', 'acc'], pathways: [] },
      dopamine:          { cortexKey: 'dlpfc',         cortexHex: '#FF2E63', intensity: 0.65, organs: { vta: '#FFB703', nacc: '#FF2E63', hippocampus: '#38BDF8' }, halos: ['dopamine'], pathways: ['dopamine'] },
      memory:            { cortexKey: null,            cortexHex: '#4F46E5', intensity: 0.0,  organs: { hippocampus: '#6366F1', amygdala: '#EC4899' }, halos: ['hippocampus'], pathways: [] }
    }[h] || { cortexKey: null, cortexHex: '#2563EB', intensity: 0, organs: {}, halos: [], pathways: [] };

    const crestCol = new THREE.Color(mri ? '#D6E0EC' : '#ECCBC4');
    const sulcCol  = new THREE.Color(mri ? '#273549' : '#9E5C63');
    const hiCol1   = new THREE.Color(cfg.cortexHex || '#2563EB');
    const hiCol2   = new THREE.Color(cfg.cortexHex2 || '#F59E0B');
    const tmp = new THREE.Color();

    [this.leftHemi, this.rightHemi].forEach((hemi) => {
      const colAttr = hemi.geometry.attributes.color;
      const sulc = hemi.userData.sulcusVals;
      const rw = hemi.userData.regionWeights;
      const w1 = cfg.cortexKey ? rw[cfg.cortexKey] : null;
      const w2 = cfg.cortexKey2 ? rw[cfg.cortexKey2] : null;

      for (let i = 0; i < colAttr.count; i++) {
        tmp.copy(crestCol).lerp(sulcCol, Math.pow(sulc[i], 0.78) * (mri ? 0.92 : 0.82));
        if (w1 && w1[i] > 0.01) tmp.lerp(hiCol1, clamp(w1[i] * cfg.intensity, 0, 1) * (1.0 - sulc[i] * 0.34));
        if (w2 && w2[i] > 0.01) tmp.lerp(hiCol2, clamp(w2[i] * 0.94, 0, 1) * (1.0 - sulc[i] * 0.30));
        colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      colAttr.needsUpdate = true;
      hemi.material.transparent = mri;
      hemi.material.opacity = mri ? 0.33 : 1.0;
      hemi.material.depthWrite = !mri;
      hemi.material.needsUpdate = true;
    });

    const cbCrest = new THREE.Color(mri ? '#BAC8D9' : '#DFAFA7');
    const cbGroove = new THREE.Color(mri ? '#334155' : '#96565E');
    const cbHi = cfg.cerebellumHex ? new THREE.Color(cfg.cerebellumHex) : null;
    this.cerebellum.lobes.forEach((lobe) => {
      const colAttr = lobe.geometry.attributes.color;
      const fv = lobe.userData.foliaVals;
      for (let i = 0; i < colAttr.count; i++) {
        tmp.copy(cbCrest).lerp(cbGroove, fv[i] * 0.76);
        if (cbHi) tmp.lerp(cbHi, 0.76 * (1 - fv[i] * 0.3));
        colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      colAttr.needsUpdate = true;
      lobe.material.transparent = mri && !cbHi;
      lobe.material.opacity = (mri && !cbHi) ? 0.38 : 1.0;
      lobe.material.depthWrite = !(mri && !cbHi);
      lobe.material.needsUpdate = true;
    });

    this.brainstem.material.color.set(mri ? '#94A3B8' : '#E1BEB6');
    this.brainstem.material.opacity = mri ? 0.42 : 1.0;
    [this.leftCC, this.rightCC].forEach((cc) => {
      cc.material.color.set(mri ? '#CBD5E1' : '#F6ECE7');
      cc.material.opacity = mri ? 0.46 : 0.96;
    });

    const defaultOrganColors = {
      thalamus: mri ? '#64748B' : '#C9A8B8', hippocampus: mri ? '#64748B' : '#A992D2',
      amygdala: mri ? '#64748B' : '#D9868B', nacc: mri ? '#64748B' : '#8EC6A8',
      insula: mri ? '#64748B' : '#DC9999', acc: mri ? '#64748B' : '#D5A7A0',
      amcc: mri ? '#64748B' : '#D5A7A0', pgacc: mri ? '#64748B' : '#D5A7A0',
      sgacc: mri ? '#64748B' : '#A9BDD8', mofc: mri ? '#64748B' : '#D9B1A8',
      vta: mri ? '#64748B' : '#DFB47C', hypothalamus: mri ? '#64748B' : '#D8A48F',
      olfactory: mri ? '#64748B' : '#DFA97B'
    };

    Object.entries(this.organs).forEach(([key, meshes]) => {
      const hiHex = cfg.organs[key];
      const isBypassedThalamus = (h === 'smell' && key === 'thalamus');
      meshes.forEach((m) => {
        if (hiHex && !isBypassedThalamus) {
          m.material.color.set(hiHex);
          m.material.emissive.set(hiHex);
          m.material.emissiveIntensity = mri ? 0.66 : 0.46;
          m.material.opacity = 1.0;
        } else {
          m.material.color.set(defaultOrganColors[key] || '#94A3B8');
          m.material.emissive.set('#000000');
          m.material.emissiveIntensity = 0.0;
          m.material.opacity = isBypassedThalamus ? 0.24 : (mri ? 0.32 : 0.92);
        }
      });
    });

    Object.entries(this.pathways).forEach(([name, grp]) => {
      grp.visible = cfg.pathways.includes(name);
    });
    this.activeHaloKeys = cfg.halos;
  }

  _setupPointerControls() {
    const el = this.canvas;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => {
      this.isDragging = true; this.userInteracted = true;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointer.x, dy = e.clientY - this.lastPointer.y;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.targetYaw += dx * 0.0085;
      this.targetPitch = clamp(this.targetPitch + dy * 0.0068, -1.15, 1.15);
    });
    const endDrag = () => { this.isDragging = false; };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('wheel', (e) => {
      e.preventDefault(); e.stopPropagation();
      this.targetDist = clamp(this.targetDist + e.deltaY * 0.0032, 3.8, 8.6);
    }, { passive: false });
  }

  applyPreset(preset, instant = false) {
    this.visible = (preset.mode === 'brain');
    if (!this.visible) {
      this.setPins([]);
      return;
    }
    this.userInteracted = false;
    if (preset.yaw !== undefined) this.targetYaw = preset.yaw;
    if (preset.pitch !== undefined) this.targetPitch = preset.pitch;
    if (preset.dist !== undefined) this.targetDist = preset.dist;
    if (preset.panY !== undefined) this.targetPanY = preset.panY;
    this.autoRotateSpeed = preset.autoRotate ?? 0.06;
    if (preset.split !== undefined) this.targetSplit = preset.split;
    if (preset.headVis !== undefined) this.targetHead = preset.headVis;
    if (preset.headOpen !== undefined) this.targetHeadOpen = preset.headOpen;
    if (preset.mri !== undefined) this.mriMode = preset.mri;
    if (preset.highlight !== undefined) this.activeHighlight = preset.highlight;

    this.setPins(preset.pins || []);
    this._paintBrainColors();
    if (instant) this.snapToTargets();
  }

  snapToTargets() {
    this._onResize();
    this.yaw = this.targetYaw; this.pitch = this.targetPitch;
    this.dist = this.targetDist; this.panY = this.targetPanY;
    this.split = this.targetSplit;
    this.headVis = this.targetHead; this.headOpen = this.targetHeadOpen;
    this.mriMix = this.mriMode ? 1.0 : 0.0;
    this._renderOneFrame(0.016, 1.2);
    this._renderOneFrame(0.016, 1.2);
  }

  setSplit(val) { this.targetSplit = clamp(val, 0, 1); }
  setMriMode(on) { this.mriMode = !!on; this._paintBrainColors(); }
  setHeadVisible(on) { this.targetHead = on ? 1.0 : 0.0; this.targetHeadOpen = on ? 0.0 : 1.0; }
  resetView(preset) { if (preset) this.applyPreset(preset); }

  setPins(pins) {
    this.activePins = pins || [];
    if (!this.pinLayer) return;
    this.pinLayer.innerHTML = '';
    this.pinNodes = this.activePins.map((p) => {
      const div = document.createElement('div');
      div.className = 'pin-callout' + (p.variant ? ' ' + p.variant : '');
      div.innerHTML = `<span class="pin-dot"></span><span class="pin-text"><strong>${p.title}</strong>${p.sub ? `<small>${p.sub}</small>` : ''}</span>`;
      this.pinLayer.appendChild(div);
      return { el: div, def: p };
    });
  }

  _onResize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = Math.max(100, parent.clientWidth);
    const h = Math.max(100, parent.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _updatePins() {
    if (!this.pinLayer || !this.pinNodes.length || !this.visible) {
      if (this.pinLayer) this.pinLayer.style.opacity = '0';
      return;
    }
    this.pinLayer.style.opacity = '1';
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const tmp = new THREE.Vector3();
    this.scene.updateMatrixWorld(true);

    const placed = [];
    this.pinNodes.forEach(({ el, def }) => {
      tmp.set(def.pos[0], def.pos[1], def.pos[2]);
      const grp = def.attach === 'left' ? this.leftHemiGroup : def.attach === 'right' ? this.rightHemiGroup : this.anatomyGroup;
      grp.localToWorld(tmp);
      tmp.project(this.camera);
      if (tmp.z > 1.0) { el.style.opacity = '0'; return; }

      const x = (tmp.x * 0.5 + 0.5) * w;
      const y = (-tmp.y * 0.5 + 0.5) * h;
      const bw = el.offsetWidth || 168;
      const bh = el.offsetHeight || 38;
      const halfW = Math.min(w * 0.42, bw * 0.5 + 14);
      placed.push({ el, cx: clamp(x, halfW, w - halfW), cy: clamp(y, 64, h - 76), bw, bh });
    });

    placed.sort((a, b) => a.cy - b.cy);
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) {
          const a = placed[i], b = placed[j];
          const overlapX = Math.abs(a.cx - b.cx) < (a.bw + b.bw) * 0.5 + 10;
          const minGapY = (a.bh + b.bh) * 0.5 + 10;
          const dy = b.cy - a.cy;
          if (overlapX && dy < minGapY) {
            const push = (minGapY - dy) * 0.54;
            a.cy = clamp(a.cy - push, 64, h - 76);
            b.cy = clamp(b.cy + push, 64, h - 76);
          }
        }
      }
    }

    placed.forEach(({ el, cx, cy }) => {
      el.style.opacity = '1';
      el.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) translate(-50%, -100%)`;
    });
  }

  _animate() {
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05) || 0.016;
    this.lastTime = now;
    const t = this.isStill ? 1.2 : (now - this.startTime) / 1000;
    this._renderOneFrame(this.isStill ? 0.016 : dt, t);
    if (this.isStill) {
      this.stillFrames++;
      if (this.stillFrames < 4) requestAnimationFrame(() => this._animate());
      return;
    }
    requestAnimationFrame(() => this._animate());
  }

  _renderOneFrame(dt, t) {
    this.brainRoot.visible = this.visible;
    if (!this.visible) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (!this.isDragging && !this.userInteracted) {
      this.targetYaw += this.autoRotateSpeed * dt;
    }
    const damp = 1 - Math.exp(-6.5 * dt);
    this.yaw = lerp(this.yaw, this.targetYaw, damp);
    this.pitch = lerp(this.pitch, this.targetPitch, damp);
    this.dist = lerp(this.dist, this.targetDist, damp);
    this.panY = lerp(this.panY, this.targetPanY, damp);

    this.camera.position.set(0, this.panY, this.dist);
    this.camera.lookAt(0, this.panY, 0);

    this.brainRoot.rotation.y = this.yaw;
    this.brainRoot.rotation.x = this.pitch;
    this.anatomyGroup.position.y = 0.08 + Math.sin(t * 1.4) * 0.025;

    this.split = lerp(this.split, this.targetSplit, damp);
    const shiftX = this.split * 0.96;
    const swingY = this.split * 0.14;
    this.leftHemiGroup.position.x = shiftX;
    this.rightHemiGroup.position.x = -shiftX;
    this.leftHemiGroup.rotation.y = -swingY;
    this.rightHemiGroup.rotation.y = swingY;

    this.headVis = lerp(this.headVis, this.targetHead, damp);
    this.headOpen = lerp(this.headOpen, this.targetHeadOpen, damp);
    this.headGroup.visible = this.headVis > 0.015;
    if (this.headGroup.visible) {
      const hShift = this.headOpen * 1.45 + this.split * 0.65;
      const hOpacity = this.headVis * (1.0 - this.headOpen * 0.45);
      this.leftHead.mesh.position.x = hShift;
      this.rightHead.mesh.position.x = -hShift;
      this.leftHead.mesh.rotation.y = -this.headOpen * 0.24;
      this.rightHead.mesh.rotation.y = this.headOpen * 0.24;
      this.leftHead.mat.opacity = 0.22 * hOpacity;
      this.rightHead.mat.opacity = 0.22 * hOpacity;
      this.leftHead.lineMat.opacity = 0.16 * hOpacity;
      this.rightHead.lineMat.opacity = 0.16 * hOpacity;
    }

    this.mriMix = lerp(this.mriMix, this.mriMode ? 1.0 : 0.0, damp);
    this.mriPlane.visible = this.mriMix > 0.02;
    if (this.mriPlane.visible) {
      this.mriPlane.material.opacity = 0.55 * this.mriMix;
      this.mriPlane.position.x = Math.sin(t * 0.95) * (0.95 + shiftX * 0.7);
    }

    const pulse = 0.74 + 0.26 * Math.sin(t * 3.4);
    Object.entries(this.halos).forEach(([key, sprites]) => {
      const active = this.activeHaloKeys && this.activeHaloKeys.includes(key);
      const targetOp = active ? (this.mriMode ? 0.92 : 0.60) * pulse : 0.0;
      sprites.forEach((sp) => {
        sp.material.opacity = this.isStill ? targetOp : lerp(sp.material.opacity, targetOp, damp * 1.4);
      });
    });

    this.pulses.forEach((p) => {
      if (!p.group.visible) return;
      const u = (t * 0.52 + p.phase) % 1.0;
      p.curve.getPointAt(u, p.sprite.position);
    });

    this._updatePins();
    this.renderer.render(this.scene, this.camera);
  }
}
