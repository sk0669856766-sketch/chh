import * as THREE from 'three';
import {
  createChitinArmorTexture512,
  createDetailedBodySkinTexture,
  createEyeIrisTexture512,
  createFacialSkinTexture,
  createHairStrandTexture,
  getBjpSilverHairCardTexture512,
  getChitinNormalMap,
  getDarkHairCardTexture512,
  getEspressoHairCardTexture512,
  getHairCardAlphaMap512,
  getHairStrandNormalMap,
  getSmoothClothNormalMap,
  getSmoothClothRoughnessMap,
  getSmoothLeatherNormalMap,
  getSmoothLeatherRoughnessMap,
  getSmoothMetalNormalMap,
  getSmoothMetalRoughnessMap,
  getSmoothSkinNormalMap,
  getSmoothSkinRoughnessMap,
} from './humanoidTextures';
import type { PartyId } from './types';

export interface HumanoidProportions {
  statureScale: number;
  pelvisY: number;
  spineLen: number;
  chestLen: number;
  neckLen: number;
  shoulderHalfW: number;
  ribHalfW: number;
  waistHalfW: number;
  hipHalfW: number;
  torsoDepthRatio: number;
  thighLen: number;
  shinLen: number;
  legHipX: number;
  thighRadius: number;
  calfRadius: number;
  upperArmLen: number;
  foreArmLen: number;
  armRadius: number;
  headScaleX: number;
  headScaleY: number;
  headScaleZ: number;
}

export function getFighterProportions(partyId: PartyId): HumanoidProportions {
  if (partyId === 'samosa') {
    // Heavyweight powerhouse brawler
    return {
      statureScale: 1.04,
      pelvisY: 0.90,
      spineLen: 0.145,
      chestLen: 0.30,
      neckLen: 0.068,
      shoulderHalfW: 0.245,
      ribHalfW: 0.212,
      waistHalfW: 0.192,
      hipHalfW: 0.192,
      torsoDepthRatio: 0.72,
      thighLen: 0.42,
      shinLen: 0.405,
      legHipX: 0.108,
      thighRadius: 0.094,
      calfRadius: 0.068,
      upperArmLen: 0.275,
      foreArmLen: 0.245,
      armRadius: 0.064,
      headScaleX: 1.03,
      headScaleY: 1.0,
      headScaleZ: 1.02,
    };
  }
  if (partyId === 'sukhaman') {
    // Lean athletic speedster
    return {
      statureScale: 1.01,
      pelvisY: 0.94,
      spineLen: 0.145,
      chestLen: 0.29,
      neckLen: 0.074,
      shoulderHalfW: 0.192,
      ribHalfW: 0.158,
      waistHalfW: 0.130,
      hipHalfW: 0.148,
      torsoDepthRatio: 0.62,
      thighLen: 0.44,
      shinLen: 0.425,
      legHipX: 0.088,
      thighRadius: 0.068,
      calfRadius: 0.050,
      upperArmLen: 0.285,
      foreArmLen: 0.255,
      armRadius: 0.047,
      headScaleX: 0.96,
      headScaleY: 1.01,
      headScaleZ: 0.98,
    };
  }
  if (partyId === 'bjp') {
    // Broad-shouldered statesperson-akhada striker with grounded neck & tailored churidar taper
    return {
      statureScale: 1.02,
      pelvisY: 0.92,
      spineLen: 0.145,
      chestLen: 0.295,
      neckLen: 0.064,
      shoulderHalfW: 0.226,
      ribHalfW: 0.188,
      waistHalfW: 0.158,
      hipHalfW: 0.172,
      torsoDepthRatio: 0.68,
      thighLen: 0.43,
      shinLen: 0.415,
      legHipX: 0.098,
      thighRadius: 0.080,
      calfRadius: 0.058,
      upperArmLen: 0.28,
      foreArmLen: 0.25,
      armRadius: 0.056,
      headScaleX: 1.01,
      headScaleY: 1.01,
      headScaleZ: 1.02,
    };
  }
  if (partyId === 'pangu' || partyId === 'doublefire') {
    // Broad-shouldered athletic striker
    return {
      statureScale: 1.02,
      pelvisY: 0.92,
      spineLen: 0.145,
      chestLen: 0.295,
      neckLen: 0.072,
      shoulderHalfW: 0.220,
      ribHalfW: 0.184,
      waistHalfW: 0.154,
      hipHalfW: 0.170,
      torsoDepthRatio: 0.66,
      thighLen: 0.43,
      shinLen: 0.415,
      legHipX: 0.098,
      thighRadius: 0.082,
      calfRadius: 0.059,
      upperArmLen: 0.28,
      foreArmLen: 0.25,
      armRadius: 0.056,
      headScaleX: 0.99,
      headScaleY: 1.0,
      headScaleZ: 1.0,
    };
  }
  // Balanced street fighter / nimble archetype (congress, cockroach, jhadu, wifi, tattiman)
  return {
    statureScale: 1.0,
    pelvisY: 0.91,
    spineLen: 0.142,
    chestLen: 0.29,
    neckLen: 0.072,
    shoulderHalfW: 0.208,
    ribHalfW: 0.174,
    waistHalfW: 0.145,
    hipHalfW: 0.162,
    torsoDepthRatio: 0.64,
    thighLen: 0.425,
    shinLen: 0.41,
    legHipX: 0.094,
    thighRadius: 0.076,
    calfRadius: 0.055,
    upperArmLen: 0.275,
    foreArmLen: 0.245,
    armRadius: 0.052,
    headScaleX: 0.98,
    headScaleY: 1.01,
    headScaleZ: 1.0,
  };
}

export function sanitizeGeometryNormals(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const pos = geo.attributes.position;
  if (norm) {
    let dirty = false;
    for (let i = 0; i < norm.count; i++) {
      const nx = norm.getX(i);
      const ny = norm.getY(i);
      const nz = norm.getZ(i);
      const lenSq = nx * nx + ny * ny + nz * nz;
      if (!Number.isFinite(lenSq) || lenSq < 1e-8) {
        let fx = 0;
        let fy = 1;
        let fz = 0;
        if (pos) {
          const px = pos.getX(i);
          const py = pos.getY(i);
          const pz = pos.getZ(i);
          const pLen = Math.hypot(px, py, pz);
          if (Number.isFinite(pLen) && pLen > 1e-6) {
            fx = px / pLen;
            fy = py / pLen;
            fz = pz / pLen;
          }
        }
        norm.setXYZ(i, fx, fy, fz);
        dirty = true;
      }
    }
    if (dirty) norm.needsUpdate = true;
  }
  return geo;
}

export function ensureSmoothTangents(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  sanitizeGeometryNormals(geo);
  const uv = geo.attributes.uv;
  if (uv) {
    let uvDirty = false;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (!Number.isFinite(u) || !Number.isFinite(v)) {
        uv.setXY(i, Number.isFinite(u) ? u : 0, Number.isFinite(v) ? v : 0);
        uvDirty = true;
      }
    }
    if (uvDirty) uv.needsUpdate = true;
  }
  if (geo.index && geo.attributes.uv && geo.attributes.normal) {
    try {
      geo.computeTangents();
    } catch {
      // Safe fallback below
    }
  }
  const tang = geo.attributes.tangent;
  const norm = geo.attributes.normal;
  if (tang && norm) {
    let dirty = false;
    for (let i = 0; i < tang.count; i++) {
      const tx = tang.getX(i);
      const ty = tang.getY(i);
      const tz = tang.getZ(i);
      const tw = tang.getW(i);
      const lenSq = tx * tx + ty * ty + tz * tz;
      if (!Number.isFinite(lenSq) || lenSq < 1e-8 || !Number.isFinite(tw)) {
        const nx = norm.getX(i);
        const ny = norm.getY(i);
        const nz = norm.getZ(i);
        // Orthogonal reference vector not collinear with normal
        const rx = Math.abs(ny) < 0.9 ? 0 : 1;
        const ry = Math.abs(ny) < 0.9 ? 1 : 0;
        const rz = 0;
        // cross(ref, normal)
        let cx = ry * nz - rz * ny;
        let cy = rz * nx - rx * nz;
        let cz = rx * ny - ry * nx;
        const cLen = Math.hypot(cx, cy, cz);
        if (cLen > 1e-6) {
          cx /= cLen;
          cy /= cLen;
          cz /= cLen;
        } else {
          cx = 1;
          cy = 0;
          cz = 0;
        }
        tang.setXYZW(i, cx, cy, cz, Number.isFinite(tw) && tw !== 0 ? Math.sign(tw) : 1);
        dirty = true;
      } else if (tw === 0) {
        tang.setW(i, 1);
        dirty = true;
      }
    }
    if (dirty) tang.needsUpdate = true;
  }
  return geo;
}

interface RingCrossSection {
  y: number;
  rx: number;
  rz: number;
  offsetZ?: number;
  offsetX?: number;
  pectoralGain?: number;
  sternumDip?: number;
  drapeAmp?: number;
  drapeFreq?: number;
  skinWeights: [number, number][];
}

// Builds a watertight lofted SkinnedMesh with anatomical contour & cloth drape modulation
function buildLoftedSkinnedTube(
  rawSections: RingCrossSection[],
  radialSegs: number,
  rawCapBottom: boolean,
  rawCapTop: boolean
): THREE.BufferGeometry {
  const isDescending =
    rawSections.length >= 2 &&
    rawSections[rawSections.length - 1].y < rawSections[0].y;
  const sections = isDescending ? [...rawSections].reverse() : rawSections;
  const capBottom = isDescending ? rawCapTop : rawCapBottom;
  const capTop = isDescending ? rawCapBottom : rawCapTop;

  const ringStride = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < sections.length; s++) {
    const sec = sections[s];
    const v = s / Math.max(1, sections.length - 1);
    const ox = sec.offsetX ?? 0;
    const oz = sec.offsetZ ?? 0;

    const pairs = [...sec.skinWeights].sort((a, b) => b[1] - a[1]).slice(0, 4);
    while (pairs.length < 4) pairs.push([0, 0]);
    const wSum = pairs.reduce((acc, p) => acc + p[1], 0) || 1;

    for (let r = 0; r <= radialSegs; r++) {
      // u = 0.5 faces +Z (front of fighter)
      const u = r / radialSegs;
      const theta = (u - 0.5) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      let px = sinT * sec.rx;
      let pz = cosT * sec.rz;

      // Anatomical pectoral muscle swell & subtle central sternum cleft
      if (sec.pectoralGain && cosT > 0) {
        const chestLob = Math.sin(Math.min(1, Math.abs(sinT) * 1.15) * Math.PI);
        pz += cosT * chestLob * sec.pectoralGain;
        if (sec.sternumDip && Math.abs(sinT) < 0.25) {
          pz -= cosT * (1 - Math.abs(sinT) / 0.25) * sec.sternumDip;
        }
      }

      // Subtle dorsal spine groove & latissimus flare on back (-Z)
      if (sec.pectoralGain && cosT < -0.15) {
        const backDip = Math.max(0, 1 - Math.abs(sinT) * 4.2);
        pz += backDip * (sec.pectoralGain * 0.35);
      }

      // Organic garment hem drape pleats (subtle harmonic fold wave)
      if (sec.drapeAmp) {
        const freq = sec.drapeFreq ?? 7;
        const pleat = Math.sin(theta * freq) * 0.65 + Math.cos(theta * (freq - 2) + 0.7) * 0.35;
        const radialLen = Math.hypot(px, pz) || 1;
        px += (px / radialLen) * pleat * sec.drapeAmp;
        pz += (pz / radialLen) * pleat * sec.drapeAmp;
      }

      positions.push(ox + px, sec.y, oz + pz);
      uvs.push(u, v);
      skinIndices.push(pairs[0][0], pairs[1][0], pairs[2][0], pairs[3][0]);
      skinWeights.push(
        pairs[0][1] / wSum,
        pairs[1][1] / wSum,
        pairs[2][1] / wSum,
        pairs[3][1] / wSum
      );
    }
  }

  for (let s = 0; s < sections.length - 1; s++) {
    const row0 = s * ringStride;
    const row1 = (s + 1) * ringStride;
    for (let r = 0; r < radialSegs; r++) {
      const a = row0 + r;
      const b = row0 + r + 1;
      const c = row1 + r;
      const d = row1 + r + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  if (capBottom) {
    const first = sections[0];
    const centerIdx = positions.length / 3;
    positions.push(first.offsetX ?? 0, first.y, first.offsetZ ?? 0);
    uvs.push(0.5, 0);
    const pairs = [...first.skinWeights].sort((a, b) => b[1] - a[1]).slice(0, 4);
    while (pairs.length < 4) pairs.push([0, 0]);
    const wSum = pairs.reduce((acc, p) => acc + p[1], 0) || 1;
    skinIndices.push(pairs[0][0], pairs[1][0], pairs[2][0], pairs[3][0]);
    skinWeights.push(pairs[0][1] / wSum, pairs[1][1] / wSum, pairs[2][1] / wSum, pairs[3][1] / wSum);
    for (let r = 0; r < radialSegs; r++) {
      indices.push(centerIdx, r + 1, r);
    }
  }

  if (capTop) {
    const last = sections[sections.length - 1];
    const topStart = (sections.length - 1) * ringStride;
    const centerIdx = positions.length / 3;
    positions.push(last.offsetX ?? 0, last.y, last.offsetZ ?? 0);
    uvs.push(0.5, 1);
    const pairs = [...last.skinWeights].sort((a, b) => b[1] - a[1]).slice(0, 4);
    while (pairs.length < 4) pairs.push([0, 0]);
    const wSum = pairs.reduce((acc, p) => acc + p[1], 0) || 1;
    skinIndices.push(pairs[0][0], pairs[1][0], pairs[2][0], pairs[3][0]);
    skinWeights.push(pairs[0][1] / wSum, pairs[1][1] / wSum, pairs[2][1] / wSum, pairs[3][1] / wSum);
    for (let r = 0; r < radialSegs; r++) {
      indices.push(centerIdx, topStart + r, topStart + r + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return ensureSmoothTangents(geo);
}

// Bone order:
// 0: pelvis, 1: spine, 2: chest, 3: neck, 4: head,
// 5: lClavicle, 6: lShoulder, 7: lElbow, 8: lWrist,
// 9: rClavicle, 10: rShoulder, 11: rElbow, 12: rWrist,
// 13: lHip, 14: lKnee, 15: lAnkle,
// 16: rHip, 17: rKnee, 18: rAnkle

export function createNeckSkinGeometry(p: HumanoidProportions): THREE.BufferGeometry {
  const chestY = p.pelvisY + p.spineLen;
  const neckBaseY = chestY + p.chestLen - 0.022;
  const headY = chestY + p.chestLen + p.neckLen;
  const neckW = THREE.MathUtils.clamp(p.shoulderHalfW * 0.335, 0.064, 0.080);
  const neckD = neckW * 0.96;

  const sections: RingCrossSection[] = [
    { y: neckBaseY - 0.10, rx: p.ribHalfW * 0.80, rz: p.ribHalfW * 0.58, offsetZ: 0.008, skinWeights: [[2, 0.94], [3, 0.06]] },
    { y: neckBaseY - 0.020, rx: neckW * 1.48, rz: neckD * 1.32, offsetZ: 0.005, skinWeights: [[2, 0.60], [3, 0.40]] },
    { y: neckBaseY + 0.018, rx: neckW * 1.05, rz: neckD * 1.02, offsetZ: 0.005, skinWeights: [[2, 0.24], [3, 0.68], [4, 0.08]] },
    { y: neckBaseY + p.neckLen * 0.55, rx: neckW * 0.97, rz: neckD * 0.98, offsetZ: 0.006, skinWeights: [[3, 0.54], [4, 0.46]] },
    { y: headY + 0.056, rx: neckW * 0.92, rz: neckD * 0.95, offsetZ: 0.008, skinWeights: [[3, 0.12], [4, 0.88]] },
  ];
  return buildLoftedSkinnedTube(sections, 32, true, true);
}

export function createTailoredGarmentTorsoGeometry(
  p: HumanoidProportions,
  style: 'kurta_long' | 'shirt_tucked' | 'jersey' | 'vest_layer',
  bjpTailored = false
): THREE.BufferGeometry {
  const d = p.torsoDepthRatio;
  const pad = style === 'vest_layer' ? (bjpTailored ? 1.076 : 1.084) : style === 'jersey' ? 1.045 : 1.032;
  const chestY = p.pelvisY + p.spineLen;
  const topY = chestY + p.chestLen;
  const neckW = THREE.MathUtils.clamp(p.shoulderHalfW * 0.335, 0.064, 0.080);
  const hemY =
    style === 'kurta_long'
      ? p.pelvisY - 0.21
      : style === 'jersey'
      ? p.pelvisY - 0.085
      : style === 'vest_layer'
      ? p.pelvisY - 0.095
      : p.pelvisY - 0.012;

  const hasSkirt = style === 'kurta_long' || style === 'vest_layer' || style === 'jersey';
  const sections: RingCrossSection[] = [];

  if (hasSkirt) {
    sections.push(
      {
        y: hemY,
        rx:
          p.hipHalfW *
          pad *
          (style === 'kurta_long'
            ? bjpTailored
              ? 1.26
              : 1.28
            : style === 'vest_layer'
            ? 1.20
            : 1.06),
        rz:
          p.hipHalfW *
          d *
          pad *
          (style === 'kurta_long'
            ? bjpTailored
              ? 1.24
              : 1.26
            : style === 'vest_layer'
            ? 1.22
            : 1.08),
        offsetZ: style === 'vest_layer' ? 0.012 : 0.008,
        drapeAmp:
          style === 'kurta_long'
            ? bjpTailored
              ? 0.0032
              : 0.0025
            : bjpTailored
            ? 0.0020
            : 0.0015,
        drapeFreq: 6,
        skinWeights: [[0, 0.56], [13, 0.22], [16, 0.22]],
      },
      {
        y: hemY + 0.018,
        rx:
          p.hipHalfW *
          pad *
          (style === 'kurta_long'
            ? bjpTailored
              ? 1.24
              : 1.26
            : style === 'vest_layer'
            ? 1.18
            : 1.05),
        rz:
          p.hipHalfW *
          d *
          pad *
          (style === 'kurta_long'
            ? bjpTailored
              ? 1.18
              : 1.20
            : style === 'vest_layer'
            ? 1.20
            : 1.06),
        offsetZ: style === 'vest_layer' ? 0.008 : 0.004,
        drapeAmp:
          style === 'kurta_long'
            ? bjpTailored
              ? 0.0026
              : 0.002
            : bjpTailored
            ? 0.0018
            : 0.0015,
        drapeFreq: 6,
        skinWeights: [[0, 0.62], [13, 0.19], [16, 0.19]],
      }
    );
  }

  if (bjpTailored && style === 'kurta_long') {
    sections.push({
      y: p.pelvisY - 0.085,
      rx: p.hipHalfW * pad * 1.13,
      rz: p.hipHalfW * d * pad * 1.13,
      offsetZ: -0.004,
      drapeAmp: 0.003,
      drapeFreq: 6,
      skinWeights: [[0, 0.78], [13, 0.11], [16, 0.11]],
    });
  }

  sections.push(
    {
      y: Math.max(hemY + 0.012, p.pelvisY - 0.016),
      rx:
        p.hipHalfW *
        pad *
        (bjpTailored && style === 'kurta_long'
          ? 1.05
          : style === 'vest_layer'
          ? 1.11
          : 0.99),
      rz:
        p.hipHalfW *
        d *
        pad *
        (bjpTailored && style === 'kurta_long'
          ? 1.06
          : style === 'vest_layer'
          ? 1.11
          : 1.03),
      offsetZ: style === 'vest_layer' ? -0.001 : -0.005,
      drapeAmp: style === 'kurta_long' ? 0.004 : bjpTailored ? 0.0016 : 0,
      drapeFreq: 5,
      skinWeights: [[0, 0.84], [1, 0.16]],
    },
    {
      y: p.pelvisY + 0.055,
      rx: p.hipHalfW * pad * (bjpTailored && style === 'vest_layer' ? 0.94 : 0.95),
      rz: p.hipHalfW * d * pad * 1.00,
      offsetZ: -0.006,
      drapeAmp: bjpTailored ? 0.0015 : 0,
      drapeFreq: 5,
      skinWeights: [[0, 0.54], [1, 0.46]],
    },
    {
      y: chestY,
      rx: p.waistHalfW * pad * 0.99,
      rz: p.waistHalfW * d * pad * 1.04,
      offsetZ: -0.010,
      pectoralGain: 0.007,
      drapeAmp: bjpTailored && style === 'vest_layer' ? 0.0016 : 0,
      drapeFreq: 4,
      skinWeights: [[1, 0.66], [2, 0.29], [0, 0.05]],
    },
    {
      y: chestY + p.chestLen * 0.36,
      rx: THREE.MathUtils.lerp(p.waistHalfW, p.ribHalfW, 0.78) * pad,
      rz: THREE.MathUtils.lerp(p.waistHalfW, p.ribHalfW, 0.78) * d * pad * 1.08,
      offsetZ: 0.004,
      pectoralGain: 0.022,
      sternumDip: 0.009,
      skinWeights: [[2, 0.78], [1, 0.22]],
    },
    {
      // Broad upper chest tapering smoothly into armhole socket (minimizes shoulder step)
      y: chestY + p.chestLen * 0.68,
      rx: p.shoulderHalfW * (style === 'vest_layer' ? (bjpTailored ? 0.87 : 0.85) : 0.89) * pad,
      rz: p.ribHalfW * d * pad * 1.07,
      offsetZ: 0.006,
      pectoralGain: 0.021,
      sternumDip: 0.008,
      skinWeights: [[2, 0.84], [5, 0.08], [9, 0.08]],
    },
    {
      // Natural 22-degree anatomical trapezius slope into collar
      y: chestY + p.chestLen * 0.87,
      rx: p.shoulderHalfW * (style === 'vest_layer' ? (bjpTailored ? 0.61 : 0.60) : 0.63) * pad,
      rz: p.ribHalfW * d * 0.84 * pad,
      offsetZ: 0.004,
      pectoralGain: 0.008,
      skinWeights: [[2, 0.78], [5, 0.11], [9, 0.11]],
    },
    {
      y: topY - 0.006,
      rx: neckW * 1.28 * pad,
      rz: neckW * 1.14 * pad,
      offsetZ: 0.005,
      skinWeights: [[2, 0.72], [3, 0.28]],
    },
    {
      // Tailored collar rim hugging smoothly around muscular neck
      y: topY + 0.012,
      rx: neckW * 1.06 * pad,
      rz: neckW * 1.02 * pad,
      offsetZ: 0.005,
      skinWeights: [[2, 0.66], [3, 0.34]],
    }
  );

  return buildLoftedSkinnedTube(sections, 44, true, true);
}

// Smooth anatomical hip-pelvis saddle loft eliminating the boxy cylinder waist shelf
export function createPelvisCrotchSaddleGeometry(p: HumanoidProportions): THREE.BufferGeometry {
  const hipY = p.pelvisY;
  const d = p.torsoDepthRatio;
  const sections: RingCrossSection[] = [
    {
      y: hipY - 0.095,
      rx: p.hipHalfW * 0.56,
      rz: p.hipHalfW * d * 0.72,
      offsetZ: -0.004,
      skinWeights: [[0, 0.62], [13, 0.19], [16, 0.19]],
    },
    {
      y: hipY - 0.055,
      rx: p.hipHalfW * 0.88,
      rz: p.hipHalfW * d * 0.94,
      offsetZ: -0.004,
      skinWeights: [[0, 0.76], [13, 0.12], [16, 0.12]],
    },
    {
      y: hipY - 0.015,
      rx: p.hipHalfW * 0.96,
      rz: p.hipHalfW * d * 1.02,
      offsetZ: -0.004,
      skinWeights: [[0, 0.90], [1, 0.10]],
    },
    {
      y: hipY + 0.025,
      rx: p.hipHalfW * 0.97,
      rz: p.hipHalfW * d * 1.03,
      offsetZ: -0.004,
      skinWeights: [[0, 0.82], [1, 0.18]],
    },
  ];
  return buildLoftedSkinnedTube(sections, 32, true, true);
}

export function createContinuousArmSkinnedGeometry(
  p: HumanoidProportions,
  side: -1 | 1,
  part: 'skin_full' | 'sleeve_long' | 'sleeve_short',
  bjpTailored = false
): THREE.BufferGeometry {
  const chestY = p.pelvisY + p.spineLen;
  const shoulderX = side * p.shoulderHalfW;
  const shoulderY = chestY + p.chestLen - 0.03;
  const elbowY = shoulderY - p.upperArmLen;
  const wristY = elbowY - p.foreArmLen;

  const r = p.armRadius;
  const scale = part === 'skin_full' ? 1.0 : bjpTailored && part === 'sleeve_long' ? 1.09 : 1.12;

  const shoulderIdx = side === -1 ? 6 : 10;
  const elbowIdx = side === -1 ? 7 : 11;
  const wristIdx = side === -1 ? 8 : 12;
  const clavIdx = side === -1 ? 5 : 9;

  const sections: RingCrossSection[] = [
    // Sealed inward shoulder cap inside chest/trapezius so open sleeve rim is never visible from above
    ...(part !== 'skin_full'
      ? [
          {
            y: shoulderY + 0.022,
            rx: r * 0.24 * scale,
            rz: r * 0.28 * scale,
            offsetX: shoulderX - side * 0.112,
            skinWeights: [
              [clavIdx, 0.72],
              [2, 0.28],
            ] as Array<[number, number]>,
          },
        ]
      : []),
    // Tucked naturally inside sloping trapezius/chest socket (always encloses skin_full cleanly with zero shoulder poke-through)
    {
      y: shoulderY + 0.014,
      rx: r * (bjpTailored && part === 'sleeve_long' ? 0.62 : 0.60) * scale,
      rz: r * (bjpTailored && part === 'sleeve_long' ? 0.70 : 0.68) * scale,
      offsetX: shoulderX - side * 0.078,
      skinWeights: [[clavIdx, 0.64], [2, 0.24], [shoulderIdx, 0.12]],
    },
    {
      y: shoulderY - 0.012,
      rx: r * (bjpTailored && part === 'sleeve_long' ? 0.88 : 0.86) * scale,
      rz: r * (bjpTailored && part === 'sleeve_long' ? 0.95 : 0.94) * scale,
      offsetX: shoulderX - side * 0.036,
      skinWeights: [[clavIdx, 0.42], [shoulderIdx, 0.58]],
    },
    {
      // Natural rounded deltoid cap below acromion
      y: shoulderY - 0.048,
      rx: r * (bjpTailored && part === 'sleeve_long' ? 0.96 : 1.02) * scale,
      rz: r * (bjpTailored && part === 'sleeve_long' ? 1.02 : 1.08) * scale,
      offsetX: shoulderX - side * 0.008,
      skinWeights: [[shoulderIdx, 0.86], [clavIdx, 0.14]],
    },
    // Bicep/Tricep peak
    {
      y: shoulderY - p.upperArmLen * 0.48,
      rx: r * 0.99 * scale,
      rz: r * 1.06 * scale,
      offsetX: shoulderX,
      offsetZ: 0.005,
      drapeAmp: bjpTailored && part === 'sleeve_long' ? 0.0015 : 0,
      drapeFreq: 4,
      skinWeights: [[shoulderIdx, 0.92], [elbowIdx, 0.08]],
    },
  ];

  if (part === 'sleeve_short') {
    // Tapered athletic short sleeve enclosing bicep cleanly with zero skin poke-through
    const ss = 1.11;
    sections.push(
      {
        y: shoulderY - p.upperArmLen * 0.58,
        rx: r * 1.03 * ss,
        rz: r * 1.06 * ss,
        offsetX: shoulderX,
        offsetZ: 0.005,
        skinWeights: [[shoulderIdx, 0.86], [elbowIdx, 0.14]],
      },
      {
        y: shoulderY - p.upperArmLen * 0.642,
        rx: r * 1.02 * ss,
        rz: r * 1.05 * ss,
        offsetX: shoulderX,
        offsetZ: 0.005,
        skinWeights: [[shoulderIdx, 0.86], [elbowIdx, 0.14]],
      }
    );
    return buildLoftedSkinnedTube(sections, 30, true, true);
  }

  // Smooth multi-ring elbow blend so flexing 90+ degrees keeps natural arm volume
  sections.push(
    {
      y: elbowY + 0.036,
      rx: r * 0.88 * scale,
      rz: r * 0.90 * scale,
      offsetX: shoulderX,
      drapeAmp: bjpTailored && part === 'sleeve_long' ? 0.0018 : 0,
      drapeFreq: 4,
      skinWeights: [[shoulderIdx, 0.72], [elbowIdx, 0.28]],
    },
    {
      y: elbowY,
      rx: r * 0.86 * scale,
      rz: r * 0.89 * scale,
      offsetX: shoulderX,
      skinWeights: [[shoulderIdx, 0.40], [elbowIdx, 0.60]],
    },
    {
      y: elbowY - 0.034,
      rx: r * 0.88 * scale,
      rz: r * 0.92 * scale,
      offsetX: shoulderX,
      offsetZ: 0.004,
      skinWeights: [[shoulderIdx, 0.14], [elbowIdx, 0.86]],
    },
    // Forearm brachioradialis belly
    {
      y: elbowY - p.foreArmLen * 0.34,
      rx: r * 0.91 * scale,
      rz: r * 0.95 * scale,
      offsetX: shoulderX,
      offsetZ: 0.005,
      skinWeights: [[elbowIdx, 0.92], [wristIdx, 0.08]],
    },
    {
      y: elbowY - p.foreArmLen * 0.72,
      rx: r * 0.74 * scale,
      rz: r * 0.70 * scale,
      offsetX: shoulderX,
      drapeAmp: bjpTailored && part === 'sleeve_long' ? 0.0016 : 0,
      drapeFreq: 4,
      skinWeights: [[elbowIdx, 0.62], [wristIdx, 0.38]],
    }
  );

  if (part === 'sleeve_long') {
    // Crisp tailored long-sleeve cuff lip + inward wrist return sealing dark hollow cuff gap flush into skin
    sections.push(
      {
        y: wristY + 0.034,
        rx: r * (bjpTailored ? 0.77 : 0.80) * scale,
        rz: r * (bjpTailored ? 0.71 : 0.74) * scale,
        offsetX: shoulderX,
        drapeAmp: bjpTailored ? 0.0018 : 0,
        drapeFreq: 4,
        skinWeights: [[wristIdx, 0.65], [elbowIdx, 0.35]],
      },
      {
        y: wristY + 0.020,
        rx: r * 0.72 * scale,
        rz: r * 0.66 * scale,
        offsetX: shoulderX,
        skinWeights: [[wristIdx, 0.74], [elbowIdx, 0.26]],
      },
      ...(bjpTailored
        ? [
            {
              y: wristY + 0.017,
              rx: r * 0.56,
              rz: r * 0.50,
              offsetX: shoulderX,
              skinWeights: [
                [wristIdx, 0.74],
                [elbowIdx, 0.26],
              ] as Array<[number, number]>,
            },
          ]
        : [])
    );
  } else {
    sections.push({
      y: wristY - 0.012,
      rx: r * 0.62,
      rz: r * 0.54,
      offsetX: shoulderX,
      skinWeights: [[wristIdx, 0.76], [elbowIdx, 0.24]],
    });
  }

  const closeCaps = !(bjpTailored && part === 'sleeve_long');
  return buildLoftedSkinnedTube(sections, 28, closeCaps, closeCaps);
}

export function createContinuousLegSkinnedGeometry(
  p: HumanoidProportions,
  side: -1 | 1,
  style: 'denim' | 'slim_trouser' | 'kurta_pajama',
  bjpTailored = false
): THREE.BufferGeometry {
  const hipX = side * p.legHipX;
  const hipY = p.pelvisY;
  const kneeY = hipY - p.thighLen;
  const ankleY = kneeY - p.shinLen;

  const hipIdx = side === -1 ? 13 : 16;
  const kneeIdx = side === -1 ? 14 : 17;
  const ankleIdx = side === -1 ? 15 : 18;

  const clothPad = style === 'kurta_pajama' ? (bjpTailored ? 1.01 : 1.04) : style === 'denim' ? 1.05 : 1.00;
  const anklePad = style === 'kurta_pajama' ? (bjpTailored ? 1.12 : 1.20) : style === 'denim' ? 1.22 : 1.05;

  const sections: RingCrossSection[] = [
    {
      // Tucked smoothly into sculpted pelvis-crotch saddle
      y: hipY + 0.015,
      rx: Math.min(p.thighRadius * 0.88 * clothPad, p.hipHalfW * 0.45),
      rz: Math.min(p.thighRadius * 0.90 * clothPad, p.hipHalfW * p.torsoDepthRatio * 0.78),
      offsetX: hipX * 0.72,
      skinWeights: [[0, 0.64], [hipIdx, 0.36]],
    },
    {
      y: hipY - 0.055,
      rx: p.thighRadius * 1.04 * clothPad,
      rz: p.thighRadius * 1.06 * clothPad,
      offsetX: hipX,
      skinWeights: [[hipIdx, 0.84], [0, 0.16]],
    },
    // Mid-thigh quad contour
    {
      y: hipY - p.thighLen * 0.44,
      rx: p.thighRadius * 1.03 * clothPad,
      rz: p.thighRadius * 1.07 * clothPad,
      offsetX: hipX,
      offsetZ: 0.008,
      skinWeights: [[hipIdx, 0.94], [kneeIdx, 0.06]],
    },
    // Smooth 3-ring knee joint preservation
    {
      y: kneeY + 0.046,
      rx: p.thighRadius * 0.85 * clothPad,
      rz: p.thighRadius * 0.88 * clothPad,
      offsetX: hipX,
      skinWeights: [[hipIdx, 0.68], [kneeIdx, 0.32]],
    },
    {
      y: kneeY,
      rx: p.thighRadius * 0.82 * clothPad,
      rz: p.thighRadius * 0.86 * clothPad,
      offsetX: hipX,
      offsetZ: 0.005,
      skinWeights: [[hipIdx, 0.40], [kneeIdx, 0.60]],
    },
    {
      y: kneeY - 0.042,
      rx: p.thighRadius * 0.80 * clothPad,
      rz: p.thighRadius * 0.84 * clothPad,
      offsetX: hipX,
      skinWeights: [[hipIdx, 0.15], [kneeIdx, 0.85]],
    },
    // Gastrocnemius calf belly
    {
      y: kneeY - p.shinLen * 0.34,
      rx: p.calfRadius * 1.13 * clothPad,
      rz: p.calfRadius * 1.19 * clothPad,
      offsetX: hipX,
      offsetZ: -0.008,
      skinWeights: [[kneeIdx, 0.92], [ankleIdx, 0.08]],
    },
    // Trouser calf taper -> clean folded ankle cuff draping seamlessly over shoe collar
    {
      y: kneeY - p.shinLen * 0.72,
      rx: p.calfRadius * 0.89 * anklePad,
      rz: p.calfRadius * 0.91 * anklePad,
      offsetX: hipX,
      drapeAmp: bjpTailored ? 0.0020 : 0,
      drapeFreq: 5,
      skinWeights: [[kneeIdx, 0.70], [ankleIdx, 0.30]],
    },
    {
      y: ankleY + 0.036,
      rx: p.calfRadius * 0.88 * anklePad,
      rz: p.calfRadius * 0.90 * anklePad,
      offsetX: hipX,
      drapeAmp: bjpTailored ? 0.0022 : 0,
      drapeFreq: 5,
      skinWeights: [[kneeIdx, 0.56], [ankleIdx, 0.44]],
    },
    {
      y: ankleY + (bjpTailored ? -0.012 : 0.016),
      rx: p.calfRadius * (bjpTailored ? 0.76 : 0.84) * anklePad,
      rz: p.calfRadius * (bjpTailored ? 0.78 : 0.86) * anklePad,
      offsetX: hipX,
      skinWeights: [[kneeIdx, bjpTailored ? 0.28 : 0.45], [ankleIdx, bjpTailored ? 0.72 : 0.55]],
    },
  ];

  return buildLoftedSkinnedTube(sections, 30, true, true);
}

// High-Resolution Anatomical Cranium & Facial Topology (46x34, seam locked strictly to -Z!)
export function createAnatomicalHeadGeometry(): THREE.BufferGeometry {
  const rx = 0.087;
  const ry = 0.116;
  const rz = 0.103;
  const geo = new THREE.SphereGeometry(1, 46, 34);
  // Rotate SphereGeometry so duplicated UV seam (u=0 / u=1) sits at -Z (back of head) & u=0.5 faces +Z!
  geo.rotateY(-Math.PI / 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    let x = ux * rx;
    let y = uy * ry;
    let z = uz * rz;

    // 1. Occipital skull curve & temporal narrowing
    if (uz < -0.15 && uy > -0.15) {
      z -= 0.012 * Math.cos(uy * 1.2);
    }
    if (uy > 0.18 && Math.abs(ux) > 0.55) {
      x *= 0.94;
    }

    // 2. Forehead plane
    if (uz > 0.45 && uy > 0.28) {
      z -= 0.007 * Math.max(0, uy - 0.28);
    }

    // 3. Defined supraorbital brow ridge & glabella
    if (uz > 0.50 && uy >= 0.12 && uy <= 0.34 && Math.abs(ux) < 0.66) {
      const browFactor =
        Math.cos((ux / 0.66) * (Math.PI * 0.5)) *
        Math.sin(((uy - 0.12) / 0.22) * Math.PI);
      z += 0.011 * browFactor;
    }

    // 4. Broad Concave Orbital Eye Sockets
    if (uz > 0.44 && uy > -0.10 && uy < 0.24) {
      const lDist = Math.hypot((ux + 0.35) / 0.34, (uy - 0.07) / 0.18);
      const rDist = Math.hypot((ux - 0.35) / 0.34, (uy - 0.07) / 0.18);
      const socket = Math.max(Math.max(0, 1 - lDist), Math.max(0, 1 - rDist));
      if (socket > 0) {
        const smooth = socket * socket * (3 - 2 * socket);
        z -= 0.018 * smooth;
      }
    }

    // 5. Zygomatic cheekbones + subtle sub-malar cheek hollow
    if (uz > 0.25 && uy > -0.28 && uy < 0.03 && Math.abs(ux) > 0.44 && Math.abs(ux) < 0.90) {
      const cheek = Math.sin(((uy + 0.28) / 0.31) * Math.PI);
      x += Math.sign(ux) * 0.0068 * cheek;
      z += 0.0085 * cheek;
    }
    if (uz > 0.32 && uy > -0.48 && uy < -0.18 && Math.abs(ux) > 0.36 && Math.abs(ux) < 0.76) {
      const hollow = Math.sin(((uy + 0.48) / 0.30) * Math.PI) * Math.sin(((Math.abs(ux) - 0.36) / 0.40) * Math.PI);
      x -= Math.sign(ux) * 0.0032 * hollow;
      z -= 0.0035 * hollow;
    }

    // 6. Heroic gonial jawline corner, tapered chin & clean neck undercut
    if (uy < -0.10) {
      const t = Math.min(1, (-uy - 0.10) / 0.90);
      const jawCorner = uy > -0.52 ? Math.sin(((uy + 0.52) / 0.42) * Math.PI) * 0.068 : 0;
      x *= 1 - t * 0.44 + jawCorner;
      y -= t * 0.013;
      if (uz > 0.38 && Math.abs(ux) < 0.36 && uy < -0.45) {
        z += Math.sin(((uy + 0.45) / -0.55) * Math.PI * 0.82) * 0.016;
      }
      if (uz < 0.05) {
        z += t * 0.022;
      }
    }

    // 7. Subtle nasal bridge, philtrum groove & mouth muzzle contour
    if (uz > 0.72 && Math.abs(ux) < 0.13 && uy > -0.24 && uy < 0.16) {
      const bridgeProfile = (1 - Math.abs(ux) / 0.13) * Math.sin(((uy + 0.24) / 0.4) * Math.PI);
      z += 0.013 * bridgeProfile;
    }
    if (uz > 0.74 && Math.abs(ux) < 0.06 && uy > -0.34 && uy < -0.18) {
      const philtrumDepth = (1 - Math.abs(ux) / 0.06) * Math.sin(((uy + 0.34) / 0.16) * Math.PI);
      z -= 0.0022 * philtrumDepth;
    }
    if (uz > 0.65 && Math.abs(ux) < 0.26 && uy > -0.54 && uy < -0.22) {
      const lipPod = (1 - Math.abs(ux) / 0.26) * Math.sin(((uy + 0.54) / 0.32) * Math.PI);
      z += 0.0075 * lipPod;
    }

    pos.setXYZ(i, x, y, z);
    // Smooth monotonic V mapping so adjacent chin/brow rings never collapse dV=0 during tangent computation
    const v = THREE.MathUtils.lerp(0.02, 0.98, THREE.MathUtils.clamp(0.5 + y / (ry * 2.55), 0, 1));
    uv.setY(i, v);
  }

  geo.computeVertexNormals();
  return ensureSmoothTangents(geo);
}

// Sculpted flat-ribbon hair lock helper (organic flowing locks rather than round worm tubes)
function buildSculptedHairRibbon(
  points: THREE.Vector3[],
  widthRadius: number,
  flatScaleY: number,
  mat: THREE.Material
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 14, widthRadius, 8, false);
  const pos = geo.attributes.position;
  // Taper ends and slightly flatten vertically for overlapping hair-card lock shape
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / 9);
    const t = ringIdx / 14;
    const taper = Math.sin(Math.min(1, Math.max(0.05, t)) * Math.PI) * 0.65 + 0.35;
    const center = curve.getPointAt(Math.min(1, Math.max(0, t)));
    const dx = pos.getX(i) - center.x;
    const dy = pos.getY(i) - center.y;
    const dz = pos.getZ(i) - center.z;
    pos.setXYZ(
      i,
      center.x + dx * taper * 1.15,
      center.y + dy * taper * flatScaleY,
      center.z + dz * taper
    );
  }
  geo.computeVertexNormals();
  ensureSmoothTangents(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

// Feathered curved hair-card strip along CatmullRomCurve3 (v=1 root at canvas top -> v=0 serrated tips at canvas bottom)
function buildCurvedHairCard(
  points: THREE.Vector3[],
  width: number,
  outwardNormalHint: THREE.Vector3,
  mat: THREE.Material,
  options?: { castShadow?: boolean; depthMat?: THREE.Material; tipScale?: number }
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const lengthSteps = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const hint = outwardNormalHint.clone().normalize();
  const uCols = [0, 0.5, 1];
  const tipScale = options?.tipScale ?? 0.90;

  for (let i = 0; i <= lengthSteps; i++) {
    const t = i / lengthSteps;
    const pt = curve.getPointAt(t);
    const rawTangent = curve.getTangentAt(t);
    const tangent = rawTangent.lengthSq() > 1e-8 ? rawTangent.normalize() : new THREE.Vector3(0, 1, 0);
    let sideVec = new THREE.Vector3().crossVectors(tangent, hint);
    if (sideVec.lengthSq() < 1e-5) {
      sideVec = new THREE.Vector3(1, 0, 0);
    } else {
      sideVec.normalize();
    }
    const rawOut = new THREE.Vector3().crossVectors(sideVec, tangent);
    const actualOut = rawOut.lengthSq() > 1e-8 ? rawOut.normalize() : hint.clone();
    const halfW = width * 0.5 * THREE.MathUtils.lerp(1.0, tipScale, t);
    const camber = width * 0.14 * Math.sin(Math.min(1, Math.max(0.08, t)) * Math.PI * 0.88);

    for (let c = 0; c < 3; c++) {
      const u = uCols[c];
      const offset = (u - 0.5) * 2 * halfW;
      const pushOut = c === 1 ? camber : 0;
      positions.push(
        pt.x + sideVec.x * offset + actualOut.x * pushOut,
        pt.y + sideVec.y * offset + actualOut.y * pushOut,
        pt.z + sideVec.z * offset + actualOut.z * pushOut
      );
      uvs.push(u, 1 - t);
    }
  }

  for (let i = 0; i < lengthSteps; i++) {
    const r0 = i * 3;
    const r1 = (i + 1) * 3;
    for (let c = 0; c < 2; c++) {
      const a = r0 + c;
      const b = r0 + c + 1;
      const d = r1 + c;
      const e = r1 + c + 1;
      indices.push(a, d, e);
      indices.push(a, e, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  ensureSmoothTangents(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = options?.castShadow ?? false;
  if (options?.depthMat) {
    mesh.customDepthMaterial = options.depthMat;
  }
  return mesh;
}

export interface HeadFeatureRefs {
  lBrow: THREE.Object3D | null;
  rBrow: THREE.Object3D | null;
  lLid: THREE.Object3D | null;
  rLid: THREE.Object3D | null;
  mouthObj: THREE.Object3D | null;
}

export function buildDetailedHumanHead(
  headBone: THREE.Bone,
  partyId: PartyId,
  p: HumanoidProportions,
  baseSkinHex: string,
  accentMat: THREE.MeshStandardMaterial,
  whiteClothMat: THREE.MeshStandardMaterial,
  registerFlash: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial,
  skipBaseHair: boolean
): HeadFeatureRefs {
  const faceGroup = new THREE.Group();
  faceGroup.scale.set(p.headScaleX, p.headScaleY, p.headScaleZ);
  faceGroup.position.set(0, 0.068, 0.006);
  headBone.add(faceGroup);

  const skinNormal = getSmoothSkinNormalMap();
  const skinRough = getSmoothSkinRoughnessMap();
  const hasStubble =
    partyId === 'pangu' ||
    partyId === 'doublefire' ||
    partyId === 'sukhaman' ||
    partyId === 'tattiman' ||
    partyId === 'congress';

  const isBjp = partyId === 'bjp';
  const isSamosa = partyId === 'samosa';
  const faceSkinMat = registerFlash(
    new THREE.MeshPhysicalMaterial({
      map: createFacialSkinTexture(baseSkinHex, {
        withStubble: hasStubble,
        cheekFlush: isBjp ? 0.15 : 0.17,
        bjpDetailed: isBjp,
        detailedFace: partyId !== 'cockroach',
      }),
      normalMap: skinNormal,
      normalScale: new THREE.Vector2(isBjp ? 0.56 : 0.50, isBjp ? 0.56 : 0.50),
      roughnessMap: skinRough,
      roughness: 0.66,
      metalness: 0.0,
      ior: 1.40,
      specularIntensity: 0.42,
      sheen: 0.46,
      sheenRoughness: 0.56,
      sheenColor: new THREE.Color(0xe87b5c),
      clearcoat: 0.0,
      clearcoatRoughness: 0.55,
      envMapIntensity: isBjp ? 0.28 : 0.30,
    })
  );

  // 1. Anatomical Skull & Face
  const skull = new THREE.Mesh(createAnatomicalHeadGeometry(), faceSkinMat);
  skull.castShadow = true;
  skull.receiveShadow = true;
  faceGroup.add(skull);

  // 2. Sculpted Nose (Harmonious anatomical bridge & tip silhouette across front and side profiles)
  const noseGroup = new THREE.Group();
  const bridge = new THREE.Mesh(
    new THREE.CapsuleGeometry(isSamosa ? 0.0076 : 0.0070, 0.030, 6, 14),
    faceSkinMat
  );
  bridge.position.set(0, 0.006, 0.099);
  bridge.rotation.x = -0.22;
  bridge.scale.set(isSamosa ? 0.92 : 0.84, 1.05, 1.15);

  const noseTip = new THREE.Mesh(
    new THREE.SphereGeometry(isSamosa ? 0.0106 : 0.0096, 16, 12),
    faceSkinMat
  );
  noseTip.position.set(0, -0.016, 0.112);
  noseTip.scale.set(isSamosa ? 1.06 : 0.96, 0.88, 1.02);

  noseGroup.add(bridge, noseTip);
  for (const s of [-1, 1]) {
    const ala = new THREE.Mesh(
      new THREE.SphereGeometry(isSamosa ? 0.0072 : 0.0066, 12, 10),
      faceSkinMat
    );
    ala.position.set(s * (isSamosa ? 0.0100 : 0.0092), -0.020, 0.103);
    ala.scale.set(0.84, 0.74, 0.98);
    noseGroup.add(ala);
  }
  faceGroup.add(noseGroup);

  // 3. Sculpted Realistic Ears (Helix + concha + lobe)
  for (const side of [-1, 1]) {
    const earGrp = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.0175, 0.0052, 8, 18, Math.PI * 1.48), faceSkinMat);
    outer.rotation.z = side === 1 ? -Math.PI * 0.25 : Math.PI * 0.82;
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 12, 10), faceSkinMat);
    inner.scale.set(0.50, 1.18, 0.90);
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 10, 8), faceSkinMat);
    lobe.position.set(0, -0.016, 0.002);
    earGrp.add(outer, inner, lobe);
    earGrp.position.set(side * 0.083, -0.006, -0.008);
    earGrp.rotation.y = side * 0.26;
    faceGroup.add(earGrp);

    // Pangu Man's wireless AirPods Pro
    if (partyId === 'pangu') {
      const podMat = new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        roughness: 0.16,
        metalness: 0.06,
        clearcoat: 0.92,
        envMapIntensity: 0.85,
      });
      const podHead = new THREE.Mesh(new THREE.SphereGeometry(0.0088, 12, 10), podMat);
      podHead.position.set(side * 0.090, -0.006, 0.004);
      const podStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0027, 0.0022, 0.024, 10), podMat);
      podStem.position.set(side * 0.091, -0.019, 0.009);
      podStem.rotation.x = 0.28;
      faceGroup.add(podHead, podStem);
    }
  }

  // 4. Anatomically Recessed Expressive Eyes + Glossy Cornea Dome + Hooded Eyelids + Tapered Eyebrows
  let lBrow: THREE.Object3D | null = null;
  let rBrow: THREE.Object3D | null = null;
  let lLid: THREE.Object3D | null = null;
  let rLid: THREE.Object3D | null = null;

  const hairStrandNorm = getHairStrandNormalMap();
  const darkHairTex = createHairStrandTexture('#161A24', '#333C52', '#090B10', true);
  const silverHairTex = createHairStrandTexture('#B6C2D2', '#E2E8F0', '#5B6A7E', true);
  const bjpBeardRootTex = isBjp
    ? createHairStrandTexture('#687485', '#C2CCD9', '#2A313D', true)
    : silverHairTex;

  if (partyId !== 'cockroach' && partyId !== 'wifi') {
    const irisHex = isBjp
      ? '#5B371C'
      : partyId === 'doublefire'
      ? '#78350F'
      : partyId === 'sukhaman'
      ? '#452719'
      : partyId === 'samosa'
      ? '#4A2C16'
      : '#1E3A5F';
    const eyeMat = new THREE.MeshPhysicalMaterial({
      map: createEyeIrisTexture512(irisHex),
      roughness: 0.08,
      metalness: 0.0,
      ior: 1.40,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 0.78,
    });
    const corneaMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.02,
      metalness: 0.0,
      ior: 1.376,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.068,
      depthWrite: false,
      envMapIntensity: 0.98,
    });
    const caruncleMat = new THREE.MeshPhysicalMaterial({
      color: 0xc96b67,
      roughness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.5,
    });
    const tearMeniscusMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      envMapIntensity: 0.95,
    });

    const isSilverHair = isBjp;
    const browMat = registerFlash(
      new THREE.MeshPhysicalMaterial({
        color: isSilverHair ? 0x808c9e : 0x161A22,
        map: isSilverHair ? bjpBeardRootTex : darkHairTex,
        normalMap: hairStrandNorm,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.70,
        metalness: 0.0,
        envMapIntensity: 0.28,
      })
    );

    const lashMat = new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: 0.78 });

    for (const side of [-1, 1]) {
      const eyeX = side * 0.0282;
      const eyeY = 0.0112;
      const eyeZ = 0.0806;
      const eyeRadius = 0.0138;

      const eyeball = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius, 26, 20), eyeMat);
      eyeball.rotation.y = -Math.PI / 2;
      eyeball.scale.set(1.03, 0.95, 0.92);
      eyeball.position.set(eyeX, eyeY, eyeZ);
      faceGroup.add(eyeball);

      const cornea = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius + 0.0005, 20, 16), corneaMat);
      cornea.scale.set(1.03, 0.95, 0.92);
      cornea.position.set(eyeX, eyeY, eyeZ);
      faceGroup.add(cornea);

      // Inner-corner pink tear duct caruncle + delicate wet lower-lid tear meniscus
      const caruncle = new THREE.Mesh(new THREE.SphereGeometry(0.0021, 8, 8), caruncleMat);
      caruncle.position.set(eyeX - side * 0.0108, eyeY - 0.0022, eyeZ + 0.0072);
      caruncle.scale.set(1.15, 0.82, 0.75);
      faceGroup.add(caruncle);

      const tearLine = new THREE.Mesh(
        new THREE.TorusGeometry(eyeRadius - 0.0006, 0.00045, 5, 14, Math.PI * 0.62),
        tearMeniscusMat
      );
      tearLine.position.set(eyeX, eyeY - 0.0038, eyeZ + 0.0022);
      tearLine.rotation.x = -Math.PI * 0.52;
      tearLine.rotation.z = -Math.PI * 0.81;
      faceGroup.add(tearLine);

      // Hooded confident fighter upper eyelid + subtle upper-rim lashline (never wraps below eye)
      const lidPivot = new THREE.Group();
      lidPivot.position.set(eyeX, eyeY + 0.0008, eyeZ);
      const upperLid = new THREE.Mesh(
        new THREE.SphereGeometry(eyeRadius + 0.00095, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.47),
        faceSkinMat
      );
      const upperLash = new THREE.Mesh(
        new THREE.TorusGeometry(eyeRadius + 0.00085, 0.00065, 6, 16, Math.PI * 0.58),
        lashMat
      );
      upperLash.rotation.x = Math.PI * 0.28;
      upperLash.rotation.z = Math.PI * 0.21;
      upperLash.position.y = 0.0038;
      lidPivot.add(upperLid, upperLash);
      lidPivot.rotation.x = -0.18;
      lidPivot.rotation.z = side * -0.04;
      faceGroup.add(lidPivot);
      if (side === -1) lLid = lidPivot;
      else rLid = lidPivot;

      // Grounded Lower Eyelid skin fold cradling bottom of eye socket
      const lowerLid = new THREE.Mesh(
        new THREE.TorusGeometry(eyeRadius - 0.0004, 0.0022, 6, 16, Math.PI * 0.74),
        faceSkinMat
      );
      lowerLid.position.set(eyeX, eyeY - 0.0054, eyeZ + 0.0012);
      lowerLid.rotation.x = -Math.PI * 0.56;
      lowerLid.rotation.z = -Math.PI * 0.87;
      faceGroup.add(lowerLid);

      // Sculpted Tapered Eyebrow Ribbon hugging the brow ridge cleanly
      const brow = buildSculptedHairRibbon(
        [
          new THREE.Vector3(-0.0195, -0.0018, -0.004),
          new THREE.Vector3(-0.002, 0.0032, 0.004),
          new THREE.Vector3(0.0195, -0.0014, -0.005),
        ],
        isBjp || isSamosa ? 0.0044 : 0.0040,
        0.58,
        browMat
      );
      brow.position.set(eyeX, eyeY + 0.0138, eyeZ + 0.0175);
      brow.rotation.z = side * (partyId === 'pangu' || isSamosa ? -0.13 : -0.10);
      faceGroup.add(brow);
      if (side === -1) lBrow = brow;
      else rBrow = brow;
    }
  }

  // 5. Sculpted Natural Lips (Cupid's bow upper lip + fuller lower lip + inner mouth crease)
  const lipColor = new THREE.Color(baseSkinHex).lerp(new THREE.Color(isBjp ? 0x7a322c : 0x863935), 0.48);
  const lipMat = registerFlash(
    new THREE.MeshPhysicalMaterial({
      color: lipColor,
      normalMap: skinNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughness: 0.40,
      metalness: 0.0,
      sheen: 0.24,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0xd96a5d),
      clearcoat: 0.16,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.48,
    })
  );
  const mouthCreaseMat = new THREE.MeshStandardMaterial({ color: 0x26100e, roughness: 0.85 });

  const mouthGrp = new THREE.Group();
  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.0175, -0.0005, -0.006),
    new THREE.Vector3(-0.006, 0.0028, 0.002),
    new THREE.Vector3(0, 0.0014, 0.0032),
    new THREE.Vector3(0.006, 0.0028, 0.002),
    new THREE.Vector3(0.0175, -0.0005, -0.006),
  ]);
  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.0145, -0.0028, -0.005),
    new THREE.Vector3(0, -0.0052, 0.0028),
    new THREE.Vector3(0.0145, -0.0028, -0.005),
  ]);
  const creaseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.0155, -0.0012, -0.004),
    new THREE.Vector3(0, -0.0015, 0.0022),
    new THREE.Vector3(0.0155, -0.0012, -0.004),
  ]);
  mouthGrp.add(
    new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 14, 0.0030, 8, false), lipMat),
    new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 14, 0.0037, 8, false), lipMat),
    new THREE.Mesh(new THREE.TubeGeometry(creaseCurve, 12, 0.0012, 6, false), mouthCreaseMat)
  );
  mouthGrp.position.set(0, -0.045, 0.1025);
  faceGroup.add(mouthGrp);

  // 6. Feathered Hair Cards & Behind-Ear Wrap-Around Occiput/Nape Hairstyles across ALL Fighters
  const hairCardAlpha = getHairCardAlphaMap512();
  const hairCardDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    alphaMap: hairCardAlpha,
    alphaTest: 0.36,
  });

  const makeHairCardSet = (cardColorTex: THREE.CanvasTexture, sheenHex: number) => {
    const rootMat = registerFlash(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: darkHairTex,
        normalMap: hairStrandNorm,
        normalScale: new THREE.Vector2(0.58, 0.58),
        roughness: 0.66,
        metalness: 0.01,
        anisotropy: 0.42,
        sheen: 0.22,
        sheenRoughness: 0.54,
        sheenColor: new THREE.Color(sheenHex),
        envMapIntensity: 0.26,
      })
    );
    const outerCardMat = registerFlash(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: cardColorTex,
        alphaMap: hairCardAlpha,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        normalMap: hairStrandNorm,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.58,
        metalness: 0.01,
        anisotropy: 0.46,
        sheen: 0.24,
        sheenRoughness: 0.50,
        sheenColor: new THREE.Color(sheenHex),
        envMapIntensity: 0.28,
      })
    );
    const innerCardMat = registerFlash(
      new THREE.MeshPhysicalMaterial({
        color: 0xc2c8d4,
        map: cardColorTex,
        alphaMap: hairCardAlpha,
        alphaTest: 0.38,
        side: THREE.DoubleSide,
        normalMap: hairStrandNorm,
        normalScale: new THREE.Vector2(0.70, 0.70),
        roughness: 0.66,
        metalness: 0.01,
        anisotropy: 0.40,
        sheen: 0.18,
        sheenRoughness: 0.58,
        sheenColor: new THREE.Color(sheenHex),
        envMapIntensity: 0.24,
      })
    );
    return { rootMat, outerCardMat, innerCardMat };
  };

  const addWrapAroundBaseAndNapeCards = (
    rootMat: THREE.Material,
    outerMat: THREE.Material,
    innerMat: THREE.Material,
    opts?: { capScale?: [number, number, number]; crownCap?: boolean; sideburnCards?: boolean }
  ) => {
    const [sx, sy, sz] = opts?.capScale ?? [0.99, 1.09, 1.11];
    if (opts?.crownCap ?? true) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.093, 30, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
        rootMat
      );
      cap.scale.set(sx, sy, sz);
      cap.rotation.x = -0.14;
      cap.position.set(0, 0.017, -0.006);
      cap.castShadow = true;
      faceGroup.add(cap);
    }

    const occiputCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.094, 28, 20, Math.PI * 0.94, Math.PI * 1.12, Math.PI * 0.12, Math.PI * 0.74),
      rootMat
    );
    occiputCap.scale.set(1.01, 1.06, 1.14);
    occiputCap.position.set(0, 0.011, -0.008);
    occiputCap.castShadow = true;
    faceGroup.add(occiputCap);

    const nape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.090, 0.074, 0.082, 26, 1, false, Math.PI * 0.38, Math.PI * 1.24),
      rootMat
    );
    nape.position.set(0, -0.024, -0.020);
    nape.rotation.x = 0.14;
    faceGroup.add(nape);

    for (const s of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const ty = 0.064 - k * 0.020;
        const tz = 0.060 - k * 0.016;
        faceGroup.add(
          buildCurvedHairCard(
            [
              new THREE.Vector3(s * (0.060 + k * 0.016), ty, tz),
              new THREE.Vector3(s * (0.088 + k * 0.004), ty - 0.014, 0.004),
              new THREE.Vector3(s * 0.087, ty - 0.040, -0.068),
            ],
            0.026,
            new THREE.Vector3(s * 0.95, 0.32, 0.04),
            k === 0 ? outerMat : innerMat,
            { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.78 }
          )
        );
      }
      faceGroup.add(
        buildCurvedHairCard(
          [
            new THREE.Vector3(s * 0.082, 0.026, -0.030),
            new THREE.Vector3(s * 0.078, -0.016, -0.056),
            new THREE.Vector3(s * 0.068, -0.056, -0.066),
          ],
          0.032,
          new THREE.Vector3(s * 0.78, -0.08, -0.62),
          innerMat,
          { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.80 }
        )
      );
      if (opts?.sideburnCards ?? true) {
        faceGroup.add(
          buildCurvedHairCard(
            [
              new THREE.Vector3(s * 0.084, 0.036, 0.010),
              new THREE.Vector3(s * 0.085, 0.002, 0.018),
              new THREE.Vector3(s * 0.079, -0.028, 0.026),
            ],
            0.022,
            new THREE.Vector3(s * 0.96, 0.0, 0.28),
            outerMat,
            { tipScale: 0.74 }
          )
        );
      }
    }

    for (let r = -2; r <= 2; r++) {
      const rx = r * 0.028;
      faceGroup.add(
        buildCurvedHairCard(
          [
            new THREE.Vector3(rx, 0.066 - Math.abs(r) * 0.008, -0.098 + Math.abs(r) * 0.012),
            new THREE.Vector3(rx * 0.95, 0.010, -0.106 + Math.abs(r) * 0.012),
            new THREE.Vector3(rx * 0.82, -0.056, -0.080 + Math.abs(r) * 0.012),
          ],
          0.034,
          new THREE.Vector3(rx * 0.4, -0.1, -1.0),
          r % 2 === 0 ? outerMat : innerMat,
          { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.82 }
        )
      );
    }
  };

  if (partyId === 'bjp') {
    const bjpHairCardTex = getBjpSilverHairCardTexture512();

    const bjpBeardUnderMat = registerFlash(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: bjpBeardRootTex,
        normalMap: hairStrandNorm,
        normalScale: new THREE.Vector2(0.62, 0.62),
        roughness: 0.78,
        metalness: 0.01,
        sheen: 0.12,
        sheenRoughness: 0.68,
        sheenColor: new THREE.Color(0x94a3b8),
        envMapIntensity: 0.18,
      })
    );
    const bjpHairCardMat = registerFlash(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: bjpHairCardTex,
        alphaMap: hairCardAlpha,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        normalMap: hairStrandNorm,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.72,
        metalness: 0.01,
        sheen: 0.16,
        sheenRoughness: 0.60,
        sheenColor: new THREE.Color(0xcbd5e1),
        envMapIntensity: 0.22,
      })
    );
    const bjpBeardInnerCardMat = registerFlash(
      new THREE.MeshPhysicalMaterial({
        color: 0xb0bac9,
        map: bjpHairCardTex,
        alphaMap: hairCardAlpha,
        alphaTest: 0.38,
        side: THREE.DoubleSide,
        normalMap: hairStrandNorm,
        normalScale: new THREE.Vector2(0.70, 0.70),
        roughness: 0.78,
        metalness: 0.01,
        sheen: 0.12,
        sheenRoughness: 0.66,
        sheenColor: new THREE.Color(0x94a3b8),
        envMapIntensity: 0.18,
      })
    );

    if (!skipBaseHair) {
      // Properly sized root scalp, occiput & wrap-around nape base (covers cleanly behind both ears)
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.093, 30, 20, 0, Math.PI * 2, 0, Math.PI * 0.57),
        bjpBeardUnderMat
      );
      cap.scale.set(0.99, 1.09, 1.11);
      cap.rotation.x = -0.14;
      cap.position.set(0, 0.017, -0.006);
      cap.castShadow = true;
      faceGroup.add(cap);

      const occiputCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.094, 28, 20, Math.PI * 0.94, Math.PI * 1.12, Math.PI * 0.12, Math.PI * 0.74),
        bjpBeardUnderMat
      );
      occiputCap.scale.set(1.01, 1.06, 1.14);
      occiputCap.position.set(0, 0.011, -0.008);
      occiputCap.castShadow = true;
      faceGroup.add(occiputCap);

      const nape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.090, 0.074, 0.082, 26, 1, false, Math.PI * 0.38, Math.PI * 1.24),
        bjpBeardUnderMat
      );
      nape.position.set(0, -0.024, -0.020);
      nape.rotation.x = 0.14;
      faceGroup.add(nape);

      // Smooth rounded cranium-hugging swept-back silver hair cards with subtle left part (zero boxy crown shelf)
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const startX = -0.056 + t * 0.114;
        const endX = -0.044 + t * 0.096;
        const domeDrop = -Math.pow((startX - 0.004) / 0.062, 2) * 0.030;
        const partLift = Math.exp(-Math.pow((t - 0.34) / 0.24, 2)) * 0.005;
        const zInset = Math.pow((startX - 0.004) / 0.066, 2) * 0.028;
        faceGroup.add(
          buildCurvedHairCard(
            [
              new THREE.Vector3(startX, 0.070 + domeDrop * 0.70, 0.075 - zInset),
              new THREE.Vector3(startX * 0.96 + 0.005, 0.104 + domeDrop * 0.80 + partLift, 0.046 - zInset * 0.65),
              new THREE.Vector3(THREE.MathUtils.lerp(startX, endX, 0.62) + 0.004, 0.117 + domeDrop * 0.62, -0.018),
              new THREE.Vector3(endX * 0.84, 0.068 + domeDrop * 0.38, -0.098 + zInset * 0.35),
            ],
            0.023,
            new THREE.Vector3(startX * 0.65, 1.0, 0.22),
            i % 3 === 0 ? bjpBeardInnerCardMat : bjpHairCardMat,
            { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.68 }
          )
        );
      }

      // Feathered temple sweeps & tapered sideburns wrapping behind ears cleanly into jawline beard
      for (const s of [-1, 1]) {
        for (let k = 0; k < 2; k++) {
          const ty = 0.064 - k * 0.020;
          const tz = 0.060 - k * 0.016;
          faceGroup.add(
            buildCurvedHairCard(
              [
                new THREE.Vector3(s * (0.060 + k * 0.016), ty, tz),
                new THREE.Vector3(s * (0.088 + k * 0.004), ty - 0.014, 0.004),
                new THREE.Vector3(s * 0.087, ty - 0.040, -0.068),
              ],
              0.026,
              new THREE.Vector3(s * 0.95, 0.32, 0.04),
              k === 0 ? bjpHairCardMat : bjpBeardInnerCardMat,
              { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.78 }
            )
          );
        }

        // Lower behind-ear occiput-to-nape bridge card so zero bare skin shows behind ears
        faceGroup.add(
          buildCurvedHairCard(
            [
              new THREE.Vector3(s * 0.082, 0.026, -0.030),
              new THREE.Vector3(s * 0.078, -0.016, -0.056),
              new THREE.Vector3(s * 0.068, -0.056, -0.066),
            ],
            0.032,
            new THREE.Vector3(s * 0.78, -0.08, -0.62),
            bjpBeardInnerCardMat,
            { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.80 }
          )
        );

        // Tapered silver sideburn card descending seamlessly into upper jaw beard
        faceGroup.add(
          buildCurvedHairCard(
            [
              new THREE.Vector3(s * 0.084, 0.036, 0.010),
              new THREE.Vector3(s * 0.086, -0.002, 0.020),
              new THREE.Vector3(s * 0.079, -0.042, 0.032),
            ],
            0.024,
            new THREE.Vector3(s * 0.96, 0.0, 0.28),
            bjpHairCardMat,
            { tipScale: 0.82 }
          )
        );
      }

      // Rear nape & occiput feathered hair cards for clean back/side silhouette
      for (let r = -2; r <= 2; r++) {
        const rx = r * 0.028;
        faceGroup.add(
          buildCurvedHairCard(
            [
              new THREE.Vector3(rx, 0.066 - Math.abs(r) * 0.008, -0.098 + Math.abs(r) * 0.012),
              new THREE.Vector3(rx * 0.95, 0.010, -0.106 + Math.abs(r) * 0.012),
              new THREE.Vector3(rx * 0.82, -0.056, -0.080 + Math.abs(r) * 0.012),
            ],
            0.034,
            new THREE.Vector3(rx * 0.4, -0.1, -1.0),
            r % 2 === 0 ? bjpHairCardMat : bjpBeardInnerCardMat,
            { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.82 }
          )
        );
      }
    }

    // Contoured Anatomical Lower-Jaw & Chin Beard Core (eliminates floating/jagged gaps from any angle)
    const jawCols = 14;
    const jawRows = 6;
    const jawPos: number[] = [];
    const jawUvs: number[] = [];
    const jawIdx: number[] = [];
    for (let r = 0; r <= jawRows; r++) {
      const vFrac = r / jawRows; // 0 = upper cheek/sideburn line, 1 = under-chin rounded beard tip
      for (let c = 0; c <= jawCols; c++) {
        const uFrac = c / jawCols;
        const az = (uFrac - 0.5) * Math.PI * 1.12; // wraps from left ear sideburn across jaw to right
        const absAz = Math.abs(az);
        const chinCenter = Math.max(0, 1 - absAz / 1.15);
        const templeLift = Math.max(0, (absAz - 1.15) * 0.075) * (1 - vFrac);
        const dropY =
          THREE.MathUtils.lerp(
            -0.014 - chinCenter * 0.032,
            -0.088 - chinCenter * 0.044,
            vFrac
          ) + templeLift;
        const radX = THREE.MathUtils.lerp(0.086, 0.044, Math.pow(vFrac, 1.35)) * (1 - 0.06 * vFrac);
        const radZ = THREE.MathUtils.lerp(0.104, 0.072, Math.pow(vFrac, 1.2)) + chinCenter * 0.010;
        const bx = Math.sin(az) * radX;
        const bz = Math.cos(az) * radZ + 0.004 * (1 - vFrac) * chinCenter;
        jawPos.push(bx, dropY, bz);
        jawUvs.push(uFrac, 1 - vFrac);
      }
    }
    const jStride = jawCols + 1;
    for (let r = 0; r < jawRows; r++) {
      for (let c = 0; c < jawCols; c++) {
        const a = r * jStride + c;
        const b = a + 1;
        const d = (r + 1) * jStride + c;
        const e = d + 1;
        jawIdx.push(a, d, e, a, e, b);
      }
    }
    const beardCoreGeo = new THREE.BufferGeometry();
    beardCoreGeo.setAttribute('position', new THREE.Float32BufferAttribute(jawPos, 3));
    beardCoreGeo.setAttribute('uv', new THREE.Float32BufferAttribute(jawUvs, 2));
    beardCoreGeo.setIndex(jawIdx);
    beardCoreGeo.computeVertexNormals();
    ensureSmoothTangents(beardCoreGeo);
    const beardCoreMesh = new THREE.Mesh(beardCoreGeo, bjpBeardUnderMat);
    beardCoreMesh.castShadow = true;
    faceGroup.add(beardCoreMesh);

    // Soft Feathered Outer Silver Beard Strands + Temple Sideburn Bridge hugging the jaw-chin core
    for (const s of [-1, 1]) {
      faceGroup.add(
        buildCurvedHairCard(
          [
            new THREE.Vector3(s * 0.084, 0.030, 0.010),
            new THREE.Vector3(s * 0.084, -0.008, 0.022),
            new THREE.Vector3(s * 0.070, -0.056, 0.052),
          ],
          0.028,
          new THREE.Vector3(s * 0.92, -0.05, 0.36),
          bjpHairCardMat,
          { tipScale: 0.85 }
        )
      );
      faceGroup.add(
        buildCurvedHairCard(
          [
            new THREE.Vector3(s * 0.080, -0.014, 0.024),
            new THREE.Vector3(s * 0.068, -0.064, 0.056),
            new THREE.Vector3(s * 0.028, -0.120, 0.062),
          ],
          0.036,
          new THREE.Vector3(s * 0.80, -0.16, 0.58),
          bjpHairCardMat,
          { tipScale: 0.78 }
        )
      );
      faceGroup.add(
        buildCurvedHairCard(
          [
            new THREE.Vector3(s * 0.060, -0.042, 0.064),
            new THREE.Vector3(s * 0.046, -0.084, 0.076),
            new THREE.Vector3(s * 0.018, -0.128, 0.060),
          ],
          0.034,
          new THREE.Vector3(s * 0.54, -0.22, 0.82),
          bjpHairCardMat,
          { tipScale: 0.76 }
        )
      );
      faceGroup.add(
        buildCurvedHairCard(
          [
            new THREE.Vector3(s * 0.044, -0.058, 0.080),
            new THREE.Vector3(s * 0.034, -0.094, 0.080),
            new THREE.Vector3(s * 0.014, -0.130, 0.056),
          ],
          0.030,
          new THREE.Vector3(s * 0.40, -0.26, 0.88),
          bjpBeardInnerCardMat,
          { tipScale: 0.74 }
        )
      );
    }

    for (let s = -2; s <= 2; s++) {
      const bx = s * 0.0145;
      const isCenter = Math.abs(s) <= 1;
      faceGroup.add(
        buildCurvedHairCard(
          [
            new THREE.Vector3(bx * 1.02, -0.062, 0.097 - Math.abs(s) * 0.008),
            new THREE.Vector3(bx * 0.88, -0.098, 0.086 - Math.abs(s) * 0.008),
            new THREE.Vector3(bx * 0.54, -0.132 + Math.abs(s) * 0.005, 0.058 - Math.abs(s) * 0.007),
          ],
          isCenter ? 0.032 : 0.030,
          new THREE.Vector3(s * 0.22, -0.24, 0.94),
          s % 2 === 0 ? bjpHairCardMat : bjpBeardInnerCardMat,
          { tipScale: 0.74 }
        )
      );
    }

    // Soul patch + groomed silver mustache seamlessly bridging upper lip to beard
    faceGroup.add(
      buildCurvedHairCard(
        [
          new THREE.Vector3(0, -0.054, 0.102),
          new THREE.Vector3(0, -0.082, 0.094),
        ],
        0.022,
        new THREE.Vector3(0, 0.0, 1.0),
        bjpHairCardMat,
        { tipScale: 0.80 }
      )
    );

    for (const s of [-1, 1]) {
      const mustCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.002, -0.035, 0.108),
        new THREE.Vector3(s * 0.016, -0.036, 0.104),
        new THREE.Vector3(s * 0.029, -0.044, 0.093),
        new THREE.Vector3(s * 0.038, -0.060, 0.081),
      ]);
      const mustVolume = new THREE.Mesh(
        new THREE.TubeGeometry(mustCurve, 10, 0.0052, 6, false),
        bjpBeardUnderMat
      );
      mustVolume.scale.set(1, 0.72, 0.88);
      faceGroup.add(mustVolume);

      faceGroup.add(
        buildCurvedHairCard(
          [
            new THREE.Vector3(s * 0.002, -0.034, 0.110),
            new THREE.Vector3(s * 0.016, -0.036, 0.106),
            new THREE.Vector3(s * 0.029, -0.045, 0.095),
            new THREE.Vector3(s * 0.038, -0.061, 0.083),
          ],
          0.016,
          new THREE.Vector3(s * 0.35, 0.15, 0.92),
          bjpHairCardMat,
          { tipScale: 0.78 }
        )
      );
    }
  } else if (partyId === 'samosa') {
    const { rootMat, outerCardMat, innerCardMat } = makeHairCardSet(
      getEspressoHairCardTexture512(),
      0x475569
    );
    if (!skipBaseHair) {
      addWrapAroundBaseAndNapeCards(rootMat, outerCardMat, innerCardMat);
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const startX = -0.056 + t * 0.114;
        const endX = -0.044 + t * 0.096;
        const domeDrop = -Math.pow((startX - 0.004) / 0.062, 2) * 0.030;
        const partLift = Math.exp(-Math.pow((t - 0.36) / 0.24, 2)) * 0.006;
        const zInset = Math.pow((startX - 0.004) / 0.066, 2) * 0.028;
        faceGroup.add(
          buildCurvedHairCard(
            [
              new THREE.Vector3(startX, 0.068 + domeDrop * 0.70, 0.075 - zInset),
              new THREE.Vector3(startX * 0.96 + 0.004, 0.105 + domeDrop * 0.80 + partLift, 0.046 - zInset * 0.65),
              new THREE.Vector3(THREE.MathUtils.lerp(startX, endX, 0.62) + 0.003, 0.117 + domeDrop * 0.62, -0.018),
              new THREE.Vector3(endX * 0.84, 0.068 + domeDrop * 0.38, -0.098 + zInset * 0.35),
            ],
            0.023,
            new THREE.Vector3(startX * 0.65, 1.0, 0.22),
            i % 3 === 0 ? innerCardMat : outerCardMat,
            { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.70 }
          )
        );
      }
    }
    // Feathered 2-wing classic politician handlebar mustache (zero solid tube!)
    for (const s of [-1, 1]) {
      faceGroup.add(
        buildCurvedHairCard(
          [
            new THREE.Vector3(s * 0.002, -0.035, 0.108),
            new THREE.Vector3(s * 0.016, -0.036, 0.104),
            new THREE.Vector3(s * 0.028, -0.043, 0.094),
            new THREE.Vector3(s * 0.036, -0.049, 0.084),
          ],
          0.014,
          new THREE.Vector3(s * 0.32, 0.16, 0.93),
          outerCardMat
        )
      );
    }
    const tilak = new THREE.Mesh(new THREE.CapsuleGeometry(0.0036, 0.018, 4, 8), accentMat);
    tilak.position.set(0, 0.044, 0.098);
    faceGroup.add(tilak);
  } else if (partyId === 'jhadu') {
    const { rootMat, outerCardMat, innerCardMat } = makeHairCardSet(
      getDarkHairCardTexture512(),
      0x475569
    );
    if (!skipBaseHair) {
      addWrapAroundBaseAndNapeCards(rootMat, outerCardMat, innerCardMat, {
        capScale: [0.98, 1.04, 1.08],
      });
      // Peeking feathered hairline locks curving neatly beneath the Gandhi Topi brim
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const startX = -0.052 + t * 0.104;
        const domeDrop = -Math.pow(startX / 0.062, 2) * 0.024;
        const zInset = Math.pow(startX / 0.066, 2) * 0.025;
        faceGroup.add(
          buildCurvedHairCard(
            [
              new THREE.Vector3(startX, 0.064 + domeDrop * 0.65, 0.074 - zInset),
              new THREE.Vector3(startX * 0.96, 0.088 + domeDrop * 0.72, 0.042 - zInset * 0.6),
              new THREE.Vector3(startX * 0.88, 0.082 + domeDrop * 0.50, -0.030),
            ],
            0.022,
            new THREE.Vector3(startX * 0.55, 0.95, 0.30),
            i % 2 === 0 ? outerCardMat : innerCardMat,
            { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.72 }
          )
        );
      }

      // Authentic tapered boat-folded cloth Gandhi Topi seated snugly onto crown hairline
      const topiShape = new THREE.Shape();
      topiShape.moveTo(0, -0.096);
      topiShape.quadraticCurveTo(-0.048, -0.035, -0.044, 0.020);
      topiShape.quadraticCurveTo(-0.036, 0.072, 0, 0.096);
      topiShape.quadraticCurveTo(0.036, 0.072, 0.044, 0.020);
      topiShape.quadraticCurveTo(0.048, -0.035, 0, -0.096);
      const topiGeo = new THREE.ExtrudeGeometry(topiShape, {
        depth: 0.034,
        bevelEnabled: true,
        bevelSegments: 3,
        bevelSize: 0.006,
        bevelThickness: 0.006,
      });
      topiGeo.rotateX(Math.PI / 2);
      topiGeo.center();
      sanitizeGeometryNormals(topiGeo);
      const topi = new THREE.Mesh(topiGeo, whiteClothMat);
      topi.position.set(0, 0.096, 0.001);
      topi.rotation.x = -0.08;
      topi.castShadow = true;
      faceGroup.add(topi);
    }
    // Feathered trimmed mustache clearly outside the muzzle
    for (const s of [-1, 1]) {
      faceGroup.add(
        buildCurvedHairCard(
          [
            new THREE.Vector3(s * 0.002, -0.035, 0.107),
            new THREE.Vector3(s * 0.015, -0.036, 0.102),
            new THREE.Vector3(s * 0.026, -0.041, 0.093),
          ],
          0.013,
          new THREE.Vector3(s * 0.28, 0.14, 0.95),
          outerCardMat
        )
      );
    }
  } else if (partyId === 'cockroach') {
    // Iridescent fighter chitin crest, compound glossy eyes & serrated mandibles
    const chitinMat = registerFlash(
      new THREE.MeshPhysicalMaterial({
        map: createChitinArmorTexture512(),
        normalMap: getChitinNormalMap(),
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughness: 0.20,
        metalness: 0.42,
        iridescence: 0.95,
        iridescenceIOR: 1.45,
        clearcoat: 0.90,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.90,
      })
    );
    const crest = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.56),
      chitinMat
    );
    crest.scale.set(0.98, 1.14, 1.07);
    crest.rotation.x = -0.06;
    crest.position.set(0, 0.022, -0.004);
    faceGroup.add(crest);

    const occiputArmor = new THREE.Mesh(
      new THREE.SphereGeometry(0.094, 28, 18, Math.PI * 0.94, Math.PI * 1.12, Math.PI * 0.12, Math.PI * 0.72),
      chitinMat
    );
    occiputArmor.scale.set(1.01, 1.06, 1.12);
    occiputArmor.position.set(0, 0.012, -0.008);
    faceGroup.add(occiputArmor);

    const ridge = buildSculptedHairRibbon(
      [
        new THREE.Vector3(0, 0.072, -0.075),
        new THREE.Vector3(0, 0.130, 0.01),
        new THREE.Vector3(0, 0.068, 0.088),
      ],
      0.014,
      0.85,
      chitinMat
    );
    faceGroup.add(ridge);

    const eyeGlowMat = new THREE.MeshPhysicalMaterial({
      color: 0xa3e635,
      emissive: 0x84cc16,
      emissiveIntensity: 0.98,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 0.95,
    });
    for (const s of [-1, 1]) {
      const bugEye = new THREE.Mesh(new THREE.SphereGeometry(0.023, 22, 16), eyeGlowMat);
      bugEye.scale.set(1.22, 0.92, 0.68);
      bugEye.position.set(s * 0.036, 0.015, 0.086);
      bugEye.rotation.y = s * 0.32;
      faceGroup.add(bugEye);

      const mandible = buildSculptedHairRibbon(
        [
          new THREE.Vector3(s * 0.068, -0.035, 0.042),
          new THREE.Vector3(s * 0.048, -0.056, 0.092),
          new THREE.Vector3(s * 0.016, -0.062, 0.112),
        ],
        0.008,
        0.72,
        chitinMat
      );
      faceGroup.add(mandible);
    }
  } else if (partyId === 'wifi') {
    const { rootMat, outerCardMat, innerCardMat } = makeHairCardSet(
      getDarkHairCardTexture512(),
      0x38bdf8
    );
    if (!skipBaseHair) {
      addWrapAroundBaseAndNapeCards(rootMat, outerCardMat, innerCardMat, {
        capScale: [0.99, 1.10, 1.08],
      });
      // Sleek cyber swept-back feathered hair cards
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const startX = -0.056 + t * 0.112;
        const endX = -0.042 + t * 0.088;
        const domeDrop = -Math.pow(startX / 0.062, 2) * 0.028;
        const zInset = Math.pow(startX / 0.066, 2) * 0.026;
        faceGroup.add(
          buildCurvedHairCard(
            [
              new THREE.Vector3(startX, 0.072 + domeDrop * 0.68, 0.074 - zInset),
              new THREE.Vector3(startX * 0.94, 0.112 + domeDrop * 0.78, 0.038 - zInset * 0.6),
              new THREE.Vector3(THREE.MathUtils.lerp(startX, endX, 0.6), 0.118 + domeDrop * 0.60, -0.024),
              new THREE.Vector3(endX * 0.85, 0.068 + domeDrop * 0.36, -0.096 + zInset * 0.35),
            ],
            0.023,
            new THREE.Vector3(startX * 0.6, 1.0, 0.18),
            i % 3 === 0 ? innerCardMat : outerCardMat,
            { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.68 }
          )
        );
      }
    }

    // Sleek cybernetic visor frame + glowing cyan lens
    const visorFrameMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.22,
      metalness: 0.82,
      clearcoat: 0.6,
    });
    const frameRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.099, 0.099, 0.040, 28, 1, true, -Math.PI * 0.39, Math.PI * 0.78),
      visorFrameMat
    );
    frameRim.position.set(0, 0.012, 0.008);
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0975, 0.0975, 0.028, 28, 1, true, -Math.PI * 0.35, Math.PI * 0.70),
      new THREE.MeshPhysicalMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.96,
        roughness: 0.08,
        metalness: 0.2,
        clearcoat: 1.0,
      })
    );
    visor.position.set(0, 0.012, 0.012);
    faceGroup.add(frameRim, visor);
  } else {
    // Layered feathered curved hair-card silhouettes for Congress, DoubleFire, Pangu, Dirty Man, Sukha Man
    const useEspresso = partyId === 'doublefire' || partyId === 'sukhaman';
    const sheenTint =
      partyId === 'doublefire'
        ? 0x7c2d12
        : partyId === 'sukhaman'
        ? 0x64748b
        : 0x475569;
    const { rootMat, outerCardMat, innerCardMat } = makeHairCardSet(
      useEspresso ? getEspressoHairCardTexture512() : getDarkHairCardTexture512(),
      sheenTint
    );

    if (!skipBaseHair) {
      const isTwoBlockFringe = partyId === 'sukhaman';
      const isQuiff = partyId === 'doublefire' || partyId === 'congress';

      addWrapAroundBaseAndNapeCards(rootMat, outerCardMat, innerCardMat, {
        capScale: isTwoBlockFringe ? [1.02, 1.11, 1.09] : [0.99, 1.09, 1.10],
      });

      if (isTwoBlockFringe) {
        // K-pop Korean two-block crown + soft parted curtain bangs framing forehead above eyes
        for (let i = 0; i < 11; i++) {
          const t = i / 10;
          const startX = -0.056 + t * 0.112;
          const domeDrop = -Math.pow(startX / 0.062, 2) * 0.028;
          const zInset = Math.pow(startX / 0.066, 2) * 0.026;
          const partShift = startX >= 0 ? 0.008 : -0.008;
          faceGroup.add(
            buildCurvedHairCard(
              [
                new THREE.Vector3(startX, 0.072 + domeDrop * 0.72, -0.094 + zInset * 0.4),
                new THREE.Vector3(startX * 0.96, 0.116 + domeDrop * 0.76, 0.010),
                new THREE.Vector3(startX * 0.98 + partShift, 0.098 + domeDrop * 0.76, 0.058 - zInset * 0.6),
                new THREE.Vector3(startX * 1.05 + partShift * 1.4, 0.056 + domeDrop * 0.55, 0.082 - zInset * 0.8),
              ],
              0.024,
              new THREE.Vector3(startX * 0.6, 0.92, 0.38),
              i % 3 === 0 ? innerCardMat : outerCardMat,
              { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.68 }
            )
          );
        }
      } else {
        // Heroic swept-back / textured street crop with subtle natural left part & feathered hairline
        const partPos = partyId === 'congress' ? 0.34 : 0.42;
        const liftPeak = isQuiff ? 0.009 : 0.005;
        const crownLift = isQuiff ? 0.120 : 0.115;
        for (let i = 0; i < 11; i++) {
          const t = i / 10;
          const startX = -0.056 + t * 0.114;
          const endX = -0.044 + t * 0.096;
          const domeDrop = -Math.pow((startX - 0.003) / 0.062, 2) * 0.029;
          const partLift = Math.exp(-Math.pow((t - partPos) / 0.24, 2)) * liftPeak;
          const zInset = Math.pow((startX - 0.003) / 0.066, 2) * 0.028;
          faceGroup.add(
            buildCurvedHairCard(
              [
                new THREE.Vector3(startX, 0.070 + domeDrop * 0.70, 0.075 - zInset),
                new THREE.Vector3(startX * 0.96 + 0.004, 0.106 + domeDrop * 0.80 + partLift, 0.046 - zInset * 0.65),
                new THREE.Vector3(THREE.MathUtils.lerp(startX, endX, 0.62) + 0.004, crownLift + domeDrop * 0.62, -0.018),
                new THREE.Vector3(endX * 0.84, 0.068 + domeDrop * 0.38, -0.098 + zInset * 0.35),
              ],
              0.023,
              new THREE.Vector3(startX * 0.65, 1.0, 0.22),
              i % 3 === 0 ? innerCardMat : outerCardMat,
              { castShadow: true, depthMat: hairCardDepthMat, tipScale: 0.68 }
            )
          );
        }

        // Textured feathered brow wisps for Pangu Man & Dirty Man (replaces old thick tube bangs)
        if (partyId === 'tattiman' || partyId === 'pangu') {
          for (const side of [-1, 1]) {
            faceGroup.add(
              buildCurvedHairCard(
                [
                  new THREE.Vector3(side * 0.010, 0.088, 0.068),
                  new THREE.Vector3(side * 0.026, 0.072, 0.080),
                  new THREE.Vector3(side * 0.040, 0.056, 0.081),
                ],
                0.020,
                new THREE.Vector3(side * 0.35, 0.38, 0.86),
                outerCardMat,
                { tipScale: 0.64 }
              )
            );
          }
        }
      }
    }
  }

  return { lBrow, rBrow, lLid, rLid, mouthObj: mouthGrp };
}

// Smooth Organic Tapered Curved Finger Geometry (Single continuous watertight mesh per finger, zero boxy stick joints!)
function buildTaperedFingerMesh(
  points: THREE.Vector3[],
  rBase: number,
  rTip: number,
  mat: THREE.Material
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const segs = 10;
  const radial = 8;
  const ringStride = radial + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const frames = curve.computeFrenetFrames(segs, false);

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Subtle anatomical joint swell at PIP (~0.38) & DIP (~0.72), rounded dome close at tip (1.0)
    const jointSwell =
      1 +
      Math.exp(-Math.pow((t - 0.38) / 0.12, 2)) * 0.08 +
      Math.exp(-Math.pow((t - 0.72) / 0.10, 2)) * 0.05;
    const tipCap = t > 0.88 ? Math.cos(((t - 0.88) / 0.12) * Math.PI * 0.45) : 1.0;
    const rad = THREE.MathUtils.lerp(rBase, rTip, t) * jointSwell * tipCap;

    for (let r = 0; r <= radial; r++) {
      const u = r / radial;
      const ang = u * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      positions.push(
        pt.x + (N.x * ca + B.x * sa) * rad,
        pt.y + (N.y * ca + B.y * sa) * rad,
        pt.z + (N.z * ca + B.z * sa) * rad
      );
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < segs; i++) {
    const r0 = i * ringStride;
    const r1 = (i + 1) * ringStride;
    for (let r = 0; r < radial; r++) {
      const a = r0 + r;
      const b = r0 + r + 1;
      const c = r1 + r;
      const d = r1 + r + 1;
      indices.push(a, c, d, a, d, b);
    }
  }

  const tipCenter = positions.length / 3;
  const endPt = points[points.length - 1];
  const endDir = new THREE.Vector3()
    .subVectors(endPt, points[points.length - 2])
    .normalize();
  positions.push(
    endPt.x + endDir.x * rTip * 0.45,
    endPt.y + endDir.y * rTip * 0.45,
    endPt.z + endDir.z * rTip * 0.45
  );
  uvs.push(0.5, 1);
  const lastRing = segs * ringStride;
  for (let r = 0; r < radial; r++) {
    indices.push(lastRing + r, tipCenter, lastRing + r + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  ensureSmoothTangents(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

// Articulated 5-Finger Human Hand (~0.168m realistic fighting hand with natural tapered fingers)
export function buildAnatomicalHand(
  skinMat: THREE.Material,
  scale: number,
  side: -1 | 1,
  isKoreanHeart = false,
  detailedVariant = false
): THREE.Group {
  const grp = new THREE.Group();

  // Contoured anatomical palm with wider metacarpal knuckle arch
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.025, -0.032);
  palmShape.quadraticCurveTo(-0.034, -0.005, -0.028, 0.031);
  palmShape.quadraticCurveTo(0, 0.041, 0.028, 0.031);
  palmShape.quadraticCurveTo(0.034, -0.005, 0.025, -0.032);
  palmShape.quadraticCurveTo(0, -0.037, -0.025, -0.032);

  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.015,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.009,
    bevelThickness: 0.009,
  });
  palmGeo.center();
  sanitizeGeometryNormals(palmGeo);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.castShadow = true;
  grp.add(palm);

  // Smooth forearm-to-palm wrist bridge
  const wristBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.027, 0.028, 12), skinMat);
  wristBridge.scale.set(1.06, 1.12, 0.84);
  wristBridge.position.set(0, 0.033, 0.0);
  grp.add(wristBridge);

  if (isKoreanHeart && side === 1) {
    // Sukha Man's signature Korean finger-heart pose
    grp.add(
      buildTaperedFingerMesh(
        [
          new THREE.Vector3(-side * 0.025, -0.005, 0.012),
          new THREE.Vector3(-side * 0.020, 0.018, 0.024),
          new THREE.Vector3(-side * 0.008, 0.042, 0.028),
        ],
        0.0084,
        0.0064,
        skinMat
      ),
      buildTaperedFingerMesh(
        [
          new THREE.Vector3(-side * 0.018, -0.028, 0.004),
          new THREE.Vector3(-side * 0.010, 0.010, 0.018),
          new THREE.Vector3(-side * 0.002, 0.045, 0.020),
        ],
        0.0076,
        0.0054,
        skinMat
      )
    );
    for (let f = 1; f < 4; f++) {
      const fx = -side * (1.5 - f) * 0.0155;
      grp.add(
        buildTaperedFingerMesh(
          [
            new THREE.Vector3(fx, -0.028, 0.004),
            new THREE.Vector3(fx, -0.042, 0.016),
            new THREE.Vector3(fx, -0.036, 0.027),
          ],
          0.0074,
          0.0056,
          skinMat
        )
      );
    }
  } else if (detailedVariant) {
    // Smooth organic 5-finger relaxed combat hand (zero ball-and-stick gaps, ~80% fewer draw calls)
    const nailMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6c7bc,
      roughness: 0.34,
      metalness: 0.0,
      clearcoat: 0.55,
      clearcoatRoughness: 0.25,
      envMapIntensity: 0.38,
    });

    for (let f = 0; f < 4; f++) {
      const fx = -side * (1.5 - f) * 0.0158;
      const lenMul = f === 1 ? 1.07 : f === 2 ? 0.99 : f === 0 ? 0.94 : 0.78;
      const radMul = f === 3 ? 0.82 : f === 0 ? 0.95 : 1.0;
      const splayX = -side * (1.5 - f) * 0.0014;

      const a1 = 0.32 + f * 0.07;
      const a2 = a1 + 0.54;
      const a3 = a2 + 0.52;

      const l1 = 0.025 * lenMul;
      const l2 = 0.018 * lenMul;
      const l3 = 0.014 * lenMul;

      const mcp = new THREE.Vector3(fx, -0.028, 0.002);
      const pip = new THREE.Vector3(fx + splayX, mcp.y - Math.cos(a1) * l1, mcp.z + Math.sin(a1) * l1);
      const dip = new THREE.Vector3(pip.x + splayX * 0.6, pip.y - Math.cos(a2) * l2, pip.z + Math.sin(a2) * l2);
      const tip = new THREE.Vector3(dip.x + splayX * 0.3, dip.y - Math.cos(a3) * l3, dip.z + Math.sin(a3) * l3);

      grp.add(buildTaperedFingerMesh([mcp, pip, dip, tip], 0.0074 * radMul, 0.0052 * radMul, skinMat));

      const nail = new THREE.Mesh(
        new THREE.SphereGeometry(0.0044 * radMul, 8, 6),
        nailMat
      );
      nail.scale.set(0.86, 1.12, 0.38);
      const distMid = new THREE.Vector3().addVectors(dip, tip).multiplyScalar(0.5);
      nail.position.set(distMid.x, distMid.y + 0.001, distMid.z + 0.0036 * radMul);
      nail.rotation.x = a3 - Math.PI * 0.5;
      grp.add(nail);
    }

    const thenar = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 10, 8), skinMat);
    thenar.scale.set(0.95, 1.38, 0.88);
    thenar.position.set(-side * 0.022, -0.008, 0.012);

    const thumbBase = new THREE.Vector3(-side * 0.026, -0.010, 0.013);
    const thumbMcp = new THREE.Vector3(-side * 0.032, -0.024, 0.022);
    const thumbIp = new THREE.Vector3(-side * 0.028, -0.038, 0.032);
    const thumbTip = new THREE.Vector3(-side * 0.017, -0.047, 0.038);

    grp.add(thenar, buildTaperedFingerMesh([thumbBase, thumbMcp, thumbIp, thumbTip], 0.0086, 0.0062, skinMat));
  } else {
    // Compact smooth curved martial fist
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.0148;
      const lenMul = f === 1 ? 1.07 : f === 2 ? 0.99 : f === 0 ? 0.95 : 0.80;
      const p0 = new THREE.Vector3(fx, -0.029, 0.003);
      const p1 = new THREE.Vector3(fx, -0.045, 0.015);
      const p2 = new THREE.Vector3(fx, -0.041, 0.028 * lenMul);
      const p3 = new THREE.Vector3(fx, -0.029, 0.024 * lenMul);
      grp.add(buildTaperedFingerMesh([p0, p1, p2, p3], 0.0082, 0.0062, skinMat));
    }

    const thenar = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), skinMat);
    thenar.scale.set(0.95, 1.35, 0.85);
    thenar.position.set(-side * 0.024, -0.008, 0.013);
    grp.add(
      thenar,
      buildTaperedFingerMesh(
        [
          new THREE.Vector3(-side * 0.027, -0.010, 0.014),
          new THREE.Vector3(-side * 0.032, -0.022, 0.025),
          new THREE.Vector3(-side * 0.016, -0.036, 0.032),
        ],
        0.0086,
        0.0066,
        skinMat
      )
    );
  }

  grp.scale.setScalar(scale * 1.10);
  return grp;
}

// Detailed Sleek Multi-Part Footwear (Sole Bottom grounded strictly at y = -0.085 relative to ankle joint)
export function buildDetailedFootwear(
  upperMat: THREE.Material,
  soleMat: THREE.Material,
  trimMat: THREE.Material,
  scaleX = 1.0,
  style: 'sneaker' | 'mojari' = 'sneaker'
): THREE.Group {
  const grp = new THREE.Group();

  // Contoured anatomical footprint last with realistic narrow waist arch & tapered almond toe
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.035, -0.068);
  soleShape.quadraticCurveTo(-0.033, -0.015, -0.040, 0.038);
  soleShape.quadraticCurveTo(-0.042, 0.098, -0.026, 0.138);
  soleShape.quadraticCurveTo(0, style === 'mojari' ? 0.166 : 0.156, 0.026, 0.138);
  soleShape.quadraticCurveTo(0.042, 0.098, 0.040, 0.038);
  soleShape.quadraticCurveTo(0.033, -0.015, 0.035, -0.068);
  soleShape.quadraticCurveTo(0, -0.084, -0.035, -0.068);

  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: style === 'mojari' ? 0.010 : 0.016,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: style === 'mojari' ? 0.0025 : 0.0038,
    bevelThickness: style === 'mojari' ? 0.0025 : 0.0038,
  });
  soleGeo.rotateX(Math.PI / 2);
  soleGeo.center();
  sanitizeGeometryNormals(soleGeo);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.set(0, style === 'mojari' ? -0.076 : -0.073, 0.042);
  sole.castShadow = true;
  sole.receiveShadow = true;
  grp.add(sole);

  const upperShape = new THREE.Shape();
  upperShape.moveTo(-0.033, -0.062);
  upperShape.quadraticCurveTo(-0.032, -0.012, -0.038, 0.038);
  upperShape.quadraticCurveTo(-0.039, 0.094, -0.023, 0.132);
  upperShape.quadraticCurveTo(0, style === 'mojari' ? 0.158 : 0.148, 0.023, 0.132);
  upperShape.quadraticCurveTo(0.039, 0.094, 0.038, 0.038);
  upperShape.quadraticCurveTo(0.032, -0.012, 0.033, -0.062);
  upperShape.closePath();

  const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
    depth: style === 'mojari' ? 0.024 : 0.032,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: style === 'mojari' ? 0.006 : 0.008,
    bevelThickness: style === 'mojari' ? 0.008 : 0.009,
  });
  upperGeo.rotateX(Math.PI / 2);
  upperGeo.center();
  sanitizeGeometryNormals(upperGeo);
  const upper = new THREE.Mesh(upperGeo, upperMat);
  upper.position.set(0, style === 'mojari' ? -0.050 : -0.043, 0.038);
  upper.castShadow = true;
  grp.add(upper);

  if (style === 'mojari') {
    // Seamless curved classic jutti/mojari toe extension & plush collar piping + gold vamp motif
    const toeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.056, 0.105),
      new THREE.Vector3(0, -0.056, 0.138),
      new THREE.Vector3(0, -0.044, 0.160),
    ]);
    const toeLathe = new THREE.Mesh(
      new THREE.TubeGeometry(toeCurve, 10, 0.018, 10, false),
      upperMat
    );
    toeLathe.scale.set(1.18, 0.56, 1.0);
    grp.add(toeLathe);

    const mojariCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.037, 0.040, 0.026, 20),
      upperMat
    );
    mojariCollar.scale.set(0.95, 1.0, 1.12);
    mojariCollar.position.set(0, -0.024, -0.002);
    grp.add(mojariCollar);

    const collarPiping = new THREE.Mesh(
      new THREE.TorusGeometry(0.038, 0.0040, 8, 20),
      trimMat
    );
    collarPiping.rotation.x = Math.PI / 2;
    collarPiping.scale.set(0.96, 1.16, 1);
    collarPiping.position.set(0, -0.013, 0.001);
    grp.add(collarPiping);

    const vampCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.021, -0.037, 0.045),
      new THREE.Vector3(0, -0.039, 0.104),
      new THREE.Vector3(0.021, -0.037, 0.045),
    ]);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(vampCurve, 12, 0.0024, 6, false), trimMat));
  } else {
    // Sleek contoured toe cap, smooth ankle cuff & curved tube laces (clean, low draw-call sneaker)
    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      upperMat
    );
    toeCap.scale.set(0.92, 0.54, 1.24);
    toeCap.position.set(0, -0.056, 0.102);
    grp.add(toeCap);

    const heelCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.039, 0.043, 0.038, 20),
      trimMat
    );
    heelCollar.scale.set(0.96, 1.0, 1.10);
    heelCollar.position.set(0, -0.013, -0.002);
    grp.add(heelCollar);

    const collarPad = new THREE.Mesh(
      new THREE.TorusGeometry(0.038, 0.007, 8, 20),
      trimMat
    );
    collarPad.rotation.x = Math.PI / 2;
    collarPad.scale.set(0.96, 1.12, 1);
    collarPad.position.set(0, 0.005, -0.001);
    grp.add(collarPad);

    const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.024, 4, 10), upperMat);
    tongue.scale.set(1.06, 1.0, 0.42);
    tongue.position.set(0, 0.002, 0.038);
    tongue.rotation.x = 0.44;
    grp.add(tongue);

    // 3 curved crossed tubular laces instead of flat boxy bricks
    for (let l = 0; l < 3; l++) {
      const ly = -0.015 - l * 0.0085;
      const lz = 0.044 + l * 0.022;
      const laceCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.024, ly - 0.002, lz),
        new THREE.Vector3(0, ly + 0.003, lz + 0.004),
        new THREE.Vector3(0.024, ly - 0.002, lz),
      ]);
      grp.add(new THREE.Mesh(new THREE.TubeGeometry(laceCurve, 8, 0.0026, 6, false), soleMat));
    }
  }

  grp.scale.set(scaleX, 1, 1);
  return grp;
}

export function buildDetailedBodyMaterials(
  baseSkinHex: string,
  registerFlash: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
) {
  const skinMat = registerFlash(
    new THREE.MeshPhysicalMaterial({
      map: createDetailedBodySkinTexture(baseSkinHex),
      normalMap: getSmoothSkinNormalMap(),
      normalScale: new THREE.Vector2(0.50, 0.50),
      roughnessMap: getSmoothSkinRoughnessMap(),
      roughness: 0.66,
      metalness: 0.0,
      ior: 1.40,
      specularIntensity: 0.42,
      sheen: 0.44,
      sheenRoughness: 0.56,
      sheenColor: new THREE.Color(0xe87b5c),
      clearcoat: 0.0,
      clearcoatRoughness: 0.55,
      envMapIntensity: 0.28,
    })
  );

  const leatherNormal = getSmoothLeatherNormalMap();
  const leatherRough = getSmoothLeatherRoughnessMap();
  const clothNormal = getSmoothClothNormalMap();
  const clothRough = getSmoothClothRoughnessMap();

  return { skinMat, leatherNormal, leatherRough, clothNormal, clothRough };
}
