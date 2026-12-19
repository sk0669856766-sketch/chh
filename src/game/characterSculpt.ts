import * as THREE from 'three';
import {
  buildDetailedFootwear,
  ensureSmoothTangents,
  sanitizeGeometryNormals,
} from './humanoidBuilder';
import {
  createFabricMaterial,
  createHairStrandTexture,
  getDarkHairCardTexture512,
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
import type { StoreItemVisual } from './progressionTypes';
import type { PartyId } from './types';

// --- PROCEDURAL PBR NORMAL & LINEAR ROUGHNESS/REFLECTION DATA TEXTURES ---
// Re-exported from humanoidTextures.ts (smooth FBM value-noise, zero checkerboard/moiré).
export function getSkinNormalMap(): THREE.DataTexture {
  return getSmoothSkinNormalMap();
}
export function getSkinRoughnessMap(): THREE.DataTexture {
  return getSmoothSkinRoughnessMap();
}
export function getFabricNormalMap(): THREE.DataTexture {
  return getSmoothClothNormalMap();
}
export function getFabricRoughnessMap(): THREE.DataTexture {
  return getSmoothClothRoughnessMap();
}
export function getLeatherNormalMap(): THREE.DataTexture {
  return getSmoothLeatherNormalMap();
}
export function getLeatherRoughnessMap(): THREE.DataTexture {
  return getSmoothLeatherRoughnessMap();
}
export function getBrushedMetalNormalMap(): THREE.DataTexture {
  return getSmoothMetalNormalMap();
}
export function getBrushedMetalRoughnessMap(): THREE.DataTexture {
  return getSmoothMetalRoughnessMap();
}
export function getSkinBumpTexture(): THREE.DataTexture {
  return getSmoothSkinRoughnessMap();
}
export function getFabricBumpTexture(): THREE.DataTexture {
  return getSmoothClothRoughnessMap();
}

// --- HIGH-RES PROCEDURAL ALBEDO TEXTURES (256x256 SRGB) ---

export function createDetailedSkinTexture(baseHex: string, withStubble = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle warm subsurface cheek & brow undertone variation
    const warmGrad = ctx.createRadialGradient(128, 128, 18, 128, 128, 128);
    warmGrad.addColorStop(0, 'rgba(220, 110, 80, 0.08)');
    warmGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0)');
    warmGrad.addColorStop(1, 'rgba(30, 15, 10, 0.14)');
    ctx.fillStyle = warmGrad;
    ctx.fillRect(0, 0, 256, 256);

    if (withStubble) {
      // Subtle jaw / upper lip thriller stubble shadow along lower UVs
      const stubGrad = ctx.createLinearGradient(0, 155, 0, 245);
      stubGrad.addColorStop(0, 'rgba(15, 15, 20, 0)');
      stubGrad.addColorStop(0.55, 'rgba(15, 15, 20, 0.18)');
      stubGrad.addColorStop(1, 'rgba(15, 15, 20, 0.08)');
      ctx.fillStyle = stubGrad;
      ctx.fillRect(0, 155, 256, 95);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createRealisticEyeIrisTexture(irisHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Crisp white sclera edge + soft rim shadow
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 128, 128);

    // Iris outer limbal ring
    const irisGrad = ctx.createRadialGradient(64, 64, 6, 64, 64, 34);
    irisGrad.addColorStop(0, '#090D16');
    irisGrad.addColorStop(0.32, '#090D16');
    irisGrad.addColorStop(0.36, irisHex);
    irisGrad.addColorStop(0.84, irisHex);
    irisGrad.addColorStop(0.95, '#0F172A');
    irisGrad.addColorStop(1, 'rgba(15,23,42,0)');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(64, 64, 34, 0, Math.PI * 2);
    ctx.fill();

    // Radial iris fibers
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.2;
    for (let a = 0; a < 24; a++) {
      const ang = (a * Math.PI * 2) / 24;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(ang) * 14, 64 + Math.sin(ang) * 14);
      ctx.lineTo(64 + Math.cos(ang) * 30, 64 + Math.sin(ang) * 30);
      ctx.stroke();
    }

    // Specular catchlight dot
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(54, 53, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createPinstripeJerseyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F3F4F6';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle jersey vertical shadow folds
    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.04)';
      ctx.fillRect(x, 0, 10, 256);
    }

    // Crisp navy pinstripes
    ctx.fillStyle = '#111827';
    for (let x = 8; x < 256; x += 18) {
      ctx.fillRect(x, 0, 3, 256);
    }

    // Center button placket + buttons
    ctx.fillStyle = '#E5E7EB';
    ctx.fillRect(121, 0, 14, 256);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    ctx.strokeRect(121, 0, 14, 256);
    for (let by = 40; by <= 210; by += 42) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(128, by, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chest script text inspired by Pangu Man's black/white baseball jersey
    ctx.save();
    ctx.translate(128, 108);
    ctx.rotate(-0.1);
    ctx.font = 'italic bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText('Crazy01', 0, 0);
    ctx.fillStyle = '#0B1120';
    ctx.fillText('Crazy01', 0, 0);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

let _cachedSleeveNumTex: THREE.CanvasTexture | null = null;
let _cachedDirtyShirtTex: THREE.CanvasTexture | null = null;

export function createJerseySleeveNumberTexture(): THREE.CanvasTexture {
  if (_cachedSleeveNumTex) return _cachedSleeveNumTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle fabric weave vertical shadow folds
    for (let x = 0; x < 256; x += 28) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.fillRect(x, 0, 10, 256);
    }

    // Crisp double athletic sleeve trim + "01" varsity print
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 196, 256, 16);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 212, 256, 8);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 220, 256, 8);

    ctx.font = '900 84px Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#334155';
    ctx.strokeText('01', 128, 138);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('01', 128, 138);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _cachedSleeveNumTex = tex;
  return _cachedSleeveNumTex;
}

export function createPlaidShirtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#7C857E';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle soft tartan bands
    ctx.fillStyle = 'rgba(241, 245, 249, 0.36)';
    for (let i = 0; i < 256; i += 48) {
      ctx.fillRect(0, i + 10, 256, 7);
      ctx.fillRect(i + 10, 0, 7, 256);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    for (let i = 0; i < 256; i += 48) {
      ctx.fillRect(0, i + 26, 256, 2);
      ctx.fillRect(i + 26, 0, 2, 256);
    }
    ctx.fillStyle = 'rgba(24, 32, 38, 0.45)';
    for (let i = 0; i < 256; i += 48) {
      ctx.fillRect(0, i + 40, 256, 3);
      ctx.fillRect(i + 40, 0, 3, 256);
    }

    // Realistic fabric fold shading
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.12)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 4;
  return tex;
}

export function createDirtyShirtTexture(): THREE.CanvasTexture {
  if (_cachedDirtyShirtTex) return _cachedDirtyShirtTex;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#C5D6E6';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle tailored cotton folds & light shading
    for (let x = 24; x < 512; x += 68) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.055)';
      ctx.fillRect(x, 0, 14, 512);
    }

    // Chest pocket
    ctx.fillStyle = '#B8CCE0';
    ctx.fillRect(306, 154, 72, 76);
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(306, 154, 72, 76);

    // Tailored front button placket
    ctx.fillStyle = '#D8E4F0';
    ctx.fillRect(242, 0, 28, 512);
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.30)';
    ctx.lineWidth = 2;
    ctx.strokeRect(242, 0, 28, 512);
    for (let y = 84; y <= 430; y += 84) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(256, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _cachedDirtyShirtTex = tex;
  return _cachedDirtyShirtTex;
}

export function createRealisticDenimTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1E40AF';
    ctx.fillRect(0, 0, 256, 256);

    // Diagonal denim twill weave
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.2;
    for (let i = -256; i < 512; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
    }

    // Washed thigh highlight fade & orange-gold seam stitch
    const wash = ctx.createLinearGradient(0, 0, 256, 0);
    wash.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
    wash.addColorStop(0.5, 'rgba(147, 197, 253, 0.22)');
    wash.addColorStop(1, 'rgba(15, 23, 42, 0.28)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(14, 256);
    ctx.moveTo(242, 0);
    ctx.lineTo(242, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 4;
  return tex;
}

// --- SCULPTED ANATOMICAL GEOMETRIES (NON-BOXY ORGANIC SILHOUETTES) ---

export function createSculptedTorsoGeometry(
  shoulderW: number,
  waistW: number,
  hipW: number,
  height: number,
  depthScale: number
): THREE.BufferGeometry {
  const radialSegs = 32;
  const heightSegs = 22;
  const geo = new THREE.CylinderGeometry(1, 1, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x0 = pos.getX(i);
    const y = pos.getY(i);
    const z0 = pos.getZ(i);
    const t = (y + height * 0.5) / height; // 0 = bottom hip, 1 = shoulder top

    // Smooth organic radius profile from hips -> narrow waist -> broad chest/traps -> neck opening
    let rad = hipW;
    if (t < 0.25) {
      rad = THREE.MathUtils.lerp(hipW * 0.92, hipW, t / 0.25);
    } else if (t < 0.52) {
      rad = THREE.MathUtils.lerp(hipW, waistW, (t - 0.25) / 0.27);
    } else if (t < 0.88) {
      rad = THREE.MathUtils.lerp(waistW, shoulderW, (t - 0.52) / 0.36);
    } else {
      rad = THREE.MathUtils.lerp(shoulderW, shoulderW * 0.42, (t - 0.88) / 0.12);
    }

    const angle = Math.atan2(z0, x0);
    const isFront = z0 > 0;
    const absCos = Math.abs(Math.cos(angle));

    // Anatomical pectoral fullness & back shoulder-blade contour
    let zScale = depthScale;
    if (t > 0.58 && t < 0.86) {
      if (isFront) {
        // Pectoral chest curve (twin slight mounds left/right of sternum)
        const pecCurve = Math.sin(absCos * Math.PI) * 0.14;
        zScale += pecCurve;
      } else {
        // Spine groove & latissimus flare
        const backCurve = Math.sin(absCos * Math.PI) * 0.08;
        zScale += backCurve;
      }
    }
    // Lower back lumbar S-curve
    const spineShiftZ = Math.sin(t * Math.PI * 1.4) * -0.028;

    const rXZ = Math.hypot(x0, z0);
    if (rXZ > 0.001) {
      const nx = (x0 / rXZ) * rad;
      const nz = (z0 / rXZ) * rad * zScale + spineShiftZ;
      pos.setXYZ(i, nx, y, nz);
    } else {
      pos.setXYZ(i, 0, y, spineShiftZ);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

export function createMuscularLimbGeometry(
  topRadius: number,
  midPeakRadius: number,
  wristRadius: number,
  length: number
): THREE.BufferGeometry {
  // LatheGeometry from bottom (-length) up to shoulder/hip (0) with genuine muscle taper
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.005, -length),
    new THREE.Vector2(wristRadius * 0.92, -length * 0.96),
    new THREE.Vector2(wristRadius, -length * 0.85),
    new THREE.Vector2((wristRadius + midPeakRadius) * 0.52, -length * 0.65),
    new THREE.Vector2(midPeakRadius, -length * 0.42),
    new THREE.Vector2((midPeakRadius + topRadius) * 0.55, -length * 0.2),
    new THREE.Vector2(topRadius, -length * 0.05),
    new THREE.Vector2(0.005, 0),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  return geo;
}

export function createSculptedHeadGeometry(radius: number): THREE.BufferGeometry {
  // Deform high-segment sphere into authentic human cranium + cheekbones + jawline + chin!
  const geo = new THREE.SphereGeometry(radius, 36, 28);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / radius; // -1 chin, +1 crown
    const nz = z / radius; // +1 nose front, -1 occiput back
    const nx = x / radius;

    // 1. Cranium elongation front-to-back & slight temple narrowing
    z *= 1.04;
    if (ny > 0.15) {
      x *= 0.96;
    }

    // 2. Eye socket orbital recess (subtle dip around eye height)
    if (nz > 0.4 && ny > -0.08 && ny < 0.28 && Math.abs(nx) > 0.14 && Math.abs(nx) < 0.65) {
      z -= 0.016 * Math.sin(((ny + 0.08) / 0.36) * Math.PI);
    }

    // 3. Brow ridge prominence
    if (nz > 0.5 && ny >= 0.22 && ny <= 0.42 && Math.abs(nx) < 0.65) {
      z += 0.014 * Math.cos((nx / 0.65) * (Math.PI * 0.5));
    }

    // 4. Sculpted cheekbones
    if (nz > 0.3 && ny > -0.25 && ny < 0.06 && Math.abs(nx) > 0.32) {
      x *= 1.04;
      z += 0.012;
    }

    // 5. Tapering realistic jawline & defined chin (no boxy cylinder!)
    if (ny < -0.1) {
      const jawFactor = Math.min(1, (-ny - 0.1) / 0.9);
      x *= 1 - jawFactor * 0.38;
      y -= jawFactor * radius * 0.16; // lengthen lower face naturally
      if (nz > 0.35 && Math.abs(nx) < 0.35) {
        // Defined chin forward projection
        z += jawFactor * 0.022;
      }
      if (nz < -0.1) {
        // Clean neck-jaw undercut in back
        z += jawFactor * 0.035;
      }
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

export function buildSculptedHand(
  skinMat: THREE.Material,
  scale = 1,
  side: -1 | 1,
  isKoreanHeart = false
): THREE.Group {
  const grp = new THREE.Group();

  // Contoured anatomical palm (rounded beveled extrude, NOT a sphere or box)
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.042, -0.045);
  palmShape.quadraticCurveTo(-0.052, 0.01, -0.045, 0.045);
  palmShape.quadraticCurveTo(0, 0.058, 0.045, 0.045);
  palmShape.quadraticCurveTo(0.052, 0.01, 0.042, -0.045);
  palmShape.closePath();

  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.014,
    bevelThickness: 0.014,
  });
  palmGeo.center();
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.castShadow = true;
  grp.add(palm);

  if (isKoreanHeart && side === 1) {
    // Sukha Man's signature Korean Finger Heart pose on right hand!
    const thumbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.04, -0.02, 0.02),
      new THREE.Vector3(-side * 0.055, 0.025, 0.05),
      new THREE.Vector3(-side * 0.012, 0.058, 0.068),
    ]);
    const thumb = new THREE.Mesh(new THREE.TubeGeometry(thumbCurve, 10, 0.013, 8, false), skinMat);
    const indexCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.022, -0.038, 0.01),
      new THREE.Vector3(-side * 0.024, 0.022, 0.04),
      new THREE.Vector3(-side * 0.004, 0.072, 0.052),
    ]);
    const indexF = new THREE.Mesh(new THREE.TubeGeometry(indexCurve, 10, 0.012, 8, false), skinMat);
    grp.add(thumb, indexF);

    // Other 3 fingers curled neatly into palm
    for (let f = 1; f < 4; f++) {
      const fx = (-side * 0.02) + side * f * 0.021;
      const fingerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx, -0.042, 0.008),
        new THREE.Vector3(fx, -0.065, 0.034),
        new THREE.Vector3(fx, -0.032, 0.045),
      ]);
      grp.add(new THREE.Mesh(new THREE.TubeGeometry(fingerCurve, 8, 0.011, 7, false), skinMat));
    }
  } else {
    // Realistic curled combat fist: 4 articulated fingers + wrapped thumb!
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.023;
      const fingerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx, -0.042, -0.005),
        new THREE.Vector3(fx, -0.078, 0.022),
        new THREE.Vector3(fx, -0.052, 0.048),
        new THREE.Vector3(fx, -0.024, 0.036),
      ]);
      const finger = new THREE.Mesh(new THREE.TubeGeometry(fingerCurve, 10, 0.0125, 7, false), skinMat);
      finger.castShadow = true;
      grp.add(finger);
    }

    const thumbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.042, -0.015, 0.015),
      new THREE.Vector3(-side * 0.048, -0.045, 0.046),
      new THREE.Vector3(-side * 0.005, -0.055, 0.056),
    ]);
    const thumb = new THREE.Mesh(new THREE.TubeGeometry(thumbCurve, 10, 0.0135, 8, false), skinMat);
    grp.add(thumb);
  }

  grp.scale.setScalar(scale);
  return grp;
}

export function buildSculptedSneaker(
  upperMat: THREE.Material,
  soleMat: THREE.Material,
  trimMat: THREE.Material,
  scaleX = 1
): THREE.Group {
  const grp = new THREE.Group();

  // Contoured curved sole footprint (ExtrudeGeometry)
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.072, -0.11);
  soleShape.quadraticCurveTo(-0.085, 0.03, -0.074, 0.14);
  soleShape.quadraticCurveTo(0, 0.21, 0.074, 0.14);
  soleShape.quadraticCurveTo(0.085, 0.03, 0.072, -0.11);
  soleShape.quadraticCurveTo(0, -0.14, -0.072, -0.11);

  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.009,
    bevelThickness: 0.009,
  });
  soleGeo.rotateX(Math.PI / 2);
  soleGeo.center();
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.set(0, -0.025, 0.045);
  sole.castShadow = true;
  grp.add(sole);

  // Sculpted upper shoe body + toe box + ankle collar
  const upperShape = new THREE.Shape();
  upperShape.moveTo(-0.065, -0.1);
  upperShape.quadraticCurveTo(-0.075, 0.02, -0.065, 0.125);
  upperShape.quadraticCurveTo(0, 0.185, 0.065, 0.125);
  upperShape.quadraticCurveTo(0.075, 0.02, 0.065, -0.1);
  upperShape.closePath();

  const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.016,
    bevelThickness: 0.018,
  });
  upperGeo.rotateX(Math.PI / 2);
  upperGeo.center();
  const upper = new THREE.Mesh(upperGeo, upperMat);
  upper.position.set(0, 0.022, 0.042);
  upper.castShadow = true;
  grp.add(upper);

  // Ankle collar + tongue + lace straps
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.062, 0.024, 8, 16),
    trimMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(0.95, 1.25, 1);
  collar.position.set(0, 0.072, -0.02);
  grp.add(collar);

  const eyeletMat = new THREE.MeshPhysicalMaterial({
    color: 0xd1d5db,
    metalness: 0.92,
    roughness: 0.2,
    roughnessMap: getBrushedMetalRoughnessMap(),
    normalMap: getBrushedMetalNormalMap(),
    anisotropy: 0.78,
    envMapIntensity: 1.45,
  });

  for (let l = 0; l < 3; l++) {
    const ly = 0.062 - l * 0.008;
    const lz = 0.055 + l * 0.028;
    const lace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.088, 6),
      soleMat
    );
    lace.rotation.z = Math.PI / 2;
    lace.position.set(0, ly, lz);
    grp.add(lace);

    for (const sx of [-0.044, 0.044]) {
      const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.003, 6, 10), eyeletMat);
      eyelet.rotation.x = Math.PI / 2;
      eyelet.position.set(sx, ly, lz);
      grp.add(eyelet);
    }
  }

  grp.scale.set(scaleX, 1, 1);
  return grp;
}

// --- SCULPTED HEAD, FACE, EYES, HAIR & ACCESSORIES ---

export interface SculptedHeadRefs {
  lBrow: THREE.Object3D | null;
  rBrow: THREE.Object3D | null;
  lLid: THREE.Object3D | null;
  rLid: THREE.Object3D | null;
  mouthObj: THREE.Object3D | null;
}

export function buildSculptedHeadAndHair(
  headBone: THREE.Bone,
  partyId: PartyId,
  skinMat: THREE.MeshStandardMaterial,
  darkHairMat: THREE.MeshStandardMaterial,
  whiteMat: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshStandardMaterial,
  registerFlash: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial,
  skipBaseHair = false
): SculptedHeadRefs {
  const isPangu = partyId === 'pangu';
  const isDirty = partyId === 'tattiman';
  const isSukha = partyId === 'sukhaman';
  const isDoubleFire = partyId === 'doublefire';

  const headRadius = isSukha ? 0.238 : 0.234;

  // Anatomical neck with trapezius flare at base
  const neckGeo = createMuscularLimbGeometry(
    isSukha ? 0.11 : 0.132,
    isSukha ? 0.092 : 0.112,
    isSukha ? 0.086 : 0.105,
    0.22
  );
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, -0.09, -0.01);
  neck.castShadow = true;
  headBone.add(neck);

  // Deformed organic human cranium & jaw geometry
  const skull = new THREE.Mesh(createSculptedHeadGeometry(headRadius), skinMat);
  skull.castShadow = true;
  skull.receiveShadow = true;
  headBone.add(skull);

  // Realistic Sculpted Ears (Curved outer helix + inner lobe + Pangu AirPods)
  for (const side of [-1, 1]) {
    const earGrp = new THREE.Group();
    const outerHelix = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.012, 8, 14, Math.PI * 1.4),
      skinMat
    );
    outerHelix.rotation.z = side === 1 ? -Math.PI * 0.25 : Math.PI * 0.85;
    const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skinMat);
    innerEar.scale.set(0.4, 1.15, 0.75);
    earGrp.add(outerHelix, innerEar);
    earGrp.position.set(side * (headRadius * 0.94), -0.01, -0.015);
    earGrp.rotation.y = side * 0.35;
    headBone.add(earGrp);

    if (isPangu) {
      // Ergonomic White Wireless Earbuds (AirPods Pro gloss + metallic acoustic grille)
      const podMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.12,
        metalness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.45,
      });
      const podMetalRingMat = new THREE.MeshPhysicalMaterial({
        color: 0x94a3b8,
        metalness: 0.94,
        roughness: 0.18,
        anisotropy: 0.8,
        envMapIntensity: 1.5,
      });
      const podHead = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), podMat);
      podHead.position.set(side * (headRadius * 1.01), -0.008, 0.012);
      const podStemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * (headRadius * 1.02), -0.01, 0.012),
        new THREE.Vector3(side * (headRadius * 1.03), -0.048, 0.024),
      ]);
      const podStem = new THREE.Mesh(new THREE.TubeGeometry(podStemCurve, 6, 0.007, 6, false), podMat);
      const podTipRing = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 8), podMetalRingMat);
      podTipRing.position.set(side * (headRadius * 1.03), -0.05, 0.025);
      headBone.add(podHead, podStem, podTipRing);
    }
  }

  // Sculpted Nose Bridge + Tip + Nostril Wings (Lathe/Curve instead of floating sphere)
  const noseBridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.055, headRadius * 0.86),
    new THREE.Vector3(0, 0.012, headRadius * 0.99),
    new THREE.Vector3(0, -0.024, headRadius * 1.045),
    new THREE.Vector3(0, -0.04, headRadius * 0.96),
  ]);
  const noseBridge = new THREE.Mesh(
    new THREE.TubeGeometry(noseBridgeCurve, 12, 0.021, 8, false),
    skinMat
  );
  headBone.add(noseBridge);
  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), skinMat);
    nostril.position.set(side * 0.017, -0.032, headRadius * 0.965);
    headBone.add(nostril);
  }

  // Sculpted Curved Lips (Upper & Lower lip curves — moist clearcoat & micro-normal)
  const lipMat = registerFlash(
    new THREE.MeshPhysicalMaterial({
      color: 0x994a42,
      normalMap: getSkinNormalMap(),
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.28,
      metalness: 0.0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.24,
      sheen: 0.3,
      envMapIntensity: 1.15,
    })
  );
  const mouthGrp = new THREE.Group();
  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.042, 0.002, -0.008),
    new THREE.Vector3(-0.016, 0.008, 0.006),
    new THREE.Vector3(0, 0.005, 0.008),
    new THREE.Vector3(0.016, 0.008, 0.006),
    new THREE.Vector3(0.042, 0.002, -0.008),
  ]);
  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.036, -0.004, -0.006),
    new THREE.Vector3(0, -0.012, 0.008),
    new THREE.Vector3(0.036, -0.004, -0.006),
  ]);
  mouthGrp.add(
    new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 12, 0.0075, 7, false), lipMat),
    new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 12, 0.0085, 7, false), lipMat)
  );
  mouthGrp.position.set(0, -0.095, headRadius * 0.9);
  headBone.add(mouthGrp);

  // Curved Realistic Moustache matching Sukha Man, Double Fire & Dirty Man!
  if (isSukha || isDoubleFire || isDirty) {
    const stacheCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.048, -0.072, headRadius * 0.87),
      new THREE.Vector3(-0.02, -0.056, headRadius * 0.94),
      new THREE.Vector3(0, -0.06, headRadius * 0.955),
      new THREE.Vector3(0.02, -0.056, headRadius * 0.94),
      new THREE.Vector3(0.048, -0.072, headRadius * 0.87),
    ]);
    const stache = new THREE.Mesh(
      new THREE.TubeGeometry(stacheCurve, 14, 0.0095, 7, false),
      darkHairMat
    );
    headBone.add(stache);
  }

  let lBrow: THREE.Object3D | null = null;
  let rBrow: THREE.Object3D | null = null;
  let lLid: THREE.Object3D | null = null;
  let rLid: THREE.Object3D | null = null;

  // Expressive Photoreal Eyes + Wet Cornea Reflection + Eyelids + Curved Eyebrows
  if (partyId !== 'cockroach' && partyId !== 'wifi') {
    const irisHex = isDoubleFire ? '#3B2314' : isSukha ? '#4A2B18' : '#1E293B';
    const eyeMat = new THREE.MeshPhysicalMaterial({
      map: createRealisticEyeIrisTexture(irisHex),
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      ior: 1.44,
      reflectivity: 0.95,
      envMapIntensity: 1.55,
    });
    const browMat = registerFlash(
      new THREE.MeshPhysicalMaterial({
        color: partyId === 'bjp' ? 0xe2e8f0 : 0x111827,
        roughness: 0.56,
        normalMap: getBrushedMetalNormalMap(),
        normalScale: new THREE.Vector2(0.35, 0.35),
        sheen: 0.35,
        envMapIntensity: 1.0,
      })
    );

    for (const side of [-1, 1]) {
      const eyeX = side * 0.082;
      const eyeY = 0.042;
      const eyeZ = headRadius * 0.81;

      const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.036, 18, 14), eyeMat);
      eyeball.rotation.y = -Math.PI / 2; // Orient UV iris center forward (+Z)
      eyeball.scale.set(0.85, 0.92, 1.0);
      eyeball.position.set(eyeX, eyeY, eyeZ);
      headBone.add(eyeball);

      // Upper eyelid arch for natural thriller intensity & blink/wince expressions
      const upperLid = new THREE.Mesh(
        new THREE.SphereGeometry(0.039, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
        skinMat
      );
      upperLid.position.set(eyeX, eyeY + 0.004, eyeZ);
      upperLid.rotation.x = -0.22;
      headBone.add(upperLid);
      if (side === -1) lLid = upperLid;
      else rLid = upperLid;

      // Curved sculpted eyebrow
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.046, -0.004, -0.006),
        new THREE.Vector3(0, 0.008, 0.008),
        new THREE.Vector3(0.046, -0.003, -0.008),
      ]);
      const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 10, 0.011, 7, false), browMat);
      brow.position.set(eyeX, eyeY + 0.056, eyeZ + 0.025);
      brow.rotation.z = side * (isPangu ? -0.18 : isSukha ? 0.08 : -0.14);
      headBone.add(brow);
      if (side === -1) lBrow = brow;
      else rBrow = brow;
    }
  }

  // Sculpted Hair Locks with Anisotropic Hair Sheen & Strand Reflection
  const darkMat = registerFlash(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f1218,
      roughness: 0.44,
      metalness: 0.06,
      anisotropy: 0.68,
      normalMap: getBrushedMetalNormalMap(),
      normalScale: new THREE.Vector2(0.45, 0.45),
      sheen: 0.48,
      sheenColor: new THREE.Color(0x475569),
      sheenRoughness: 0.42,
      envMapIntensity: 1.15,
    })
  );

  if (isPangu && !skipBaseHair) {
    // PANGU MAN: Tapered undercut fade + thick swept-forward wavy hair top
    const fadeCap = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 1.025, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.46),
      darkMat
    );
    fadeCap.scale.set(0.99, 0.96, 1.08);
    fadeCap.position.set(0, 0.045, -0.01);
    headBone.add(fadeCap);

    for (let s = -3; s <= 3; s++) {
      const xOff = s * 0.038;
      const lockCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xOff * 0.7, 0.14, -0.14),
        new THREE.Vector3(xOff * 0.95, 0.255, 0.02),
        new THREE.Vector3(xOff + 0.02, 0.185, 0.185 - Math.abs(s) * 0.014),
      ]);
      const lock = new THREE.Mesh(new THREE.TubeGeometry(lockCurve, 12, 0.036, 8, false), darkMat);
      headBone.add(lock);
    }
  } else if (isDoubleFire && !skipBaseHair) {
    // DOUBLE FIRE: Thick wavy dark hair swept cleanly up off forehead matching his portrait!
    const baseCap = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 1.04, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      darkMat
    );
    baseCap.scale.set(1.02, 1.0, 1.06);
    baseCap.position.set(0, 0.042, -0.015);
    headBone.add(baseCap);

    for (let s = -4; s <= 4; s++) {
      const xOff = s * 0.036;
      const waveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xOff * 0.85, 0.13, -0.15),
        new THREE.Vector3(xOff, 0.265 - Math.abs(s) * 0.012, 0.01),
        new THREE.Vector3(xOff * 1.05, 0.215 - Math.abs(s) * 0.016, 0.155 - Math.abs(s) * 0.014),
      ]);
      const strand = new THREE.Mesh(new THREE.TubeGeometry(waveCurve, 12, 0.038, 8, false), darkMat);
      headBone.add(strand);
    }
  } else if (isDirty && !skipBaseHair) {
    // DIRTY MAN: Neat short textured hair with sculpted sideburns & front crop
    const baseCap = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 1.035, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      darkMat
    );
    baseCap.scale.set(1.0, 0.96, 1.04);
    baseCap.position.set(0, 0.042, -0.015);
    headBone.add(baseCap);

    for (let s = -3; s <= 3; s++) {
      const xOff = s * 0.036;
      const cropCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xOff * 0.75, 0.14, -0.14),
        new THREE.Vector3(xOff * 0.92, 0.235, 0.02),
        new THREE.Vector3(xOff, 0.165, 0.165 - Math.abs(s) * 0.012),
      ]);
      const strand = new THREE.Mesh(new THREE.TubeGeometry(cropCurve, 10, 0.032, 7, false), darkMat);
      headBone.add(strand);
    }
  } else if (isSukha && !skipBaseHair) {
    // SUKHA MAN: Voluminous curly/wavy black hair matching Korean-heart photo!
    const baseCap = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 1.055, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      darkMat
    );
    baseCap.scale.set(1.06, 1.04, 1.07);
    baseCap.position.set(0, 0.048, -0.01);
    headBone.add(baseCap);

    for (let s = -4; s <= 4; s++) {
      const xOff = s * 0.04;
      const curlCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xOff * 0.8, 0.14, -0.16),
        new THREE.Vector3(xOff * 1.02, 0.285 - Math.abs(s) * 0.014, 0.0),
        new THREE.Vector3(xOff * 1.08, 0.22 - Math.abs(s) * 0.018, 0.165 - Math.abs(s) * 0.015),
      ]);
      const curl = new THREE.Mesh(new THREE.TubeGeometry(curlCurve, 14, 0.042, 8, false), darkMat);
      headBone.add(curl);
    }
  } else if (partyId === 'bjp') {
    const silverMat = registerFlash(
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        roughness: 0.42,
        anisotropy: 0.55,
        normalMap: getBrushedMetalNormalMap(),
        normalScale: new THREE.Vector2(0.35, 0.35),
        sheen: 0.5,
        envMapIntensity: 1.1,
      })
    );
    if (!skipBaseHair) {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(headRadius * 1.03, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
        silverMat
      );
      hair.position.set(0, 0.04, -0.02);
      headBone.add(hair);
    }
    const beard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.125, 0.16, 18, 1, false, -Math.PI * 0.55, Math.PI * 1.1),
      silverMat
    );
    beard.position.set(0, -0.105, 0.042);
    headBone.add(beard);
  } else if (partyId === 'congress' && !skipBaseHair) {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 1.03, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
      darkMat
    );
    hair.position.set(0, 0.045, -0.02);
    headBone.add(hair);
  } else if (partyId === 'jhadu' && !skipBaseHair) {
    const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.225, 0.15, 20), whiteMat);
    topi.scale.set(0.84, 1, 1.18);
    topi.position.set(0, 0.22, 0);
    headBone.add(topi);
  } else if (partyId === 'wifi') {
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.245, 0.092, 22, 1, true, -Math.PI * 0.38, Math.PI * 0.76),
      new THREE.MeshPhysicalMaterial({
        color: 0x22d3ee,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.9,
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 1.0,
        ior: 1.52,
        envMapIntensity: 1.6,
      })
    );
    visor.position.set(0, 0.038, 0.02);
    headBone.add(visor);
  } else if (partyId === 'samosa') {
    if (!skipBaseHair) {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(headRadius * 1.02, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        darkMat
      );
      hair.position.set(0, 0.04, -0.02);
      headBone.add(hair);
    }
    const tilak = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.035, 4, 8), accentMat);
    tilak.position.set(0, 0.08, headRadius * 0.96);
    headBone.add(tilak);
  }

  return { lBrow, rBrow, lLid, rLid, mouthObj: mouthGrp };
}

// --- REALISTIC STAGE PROPS (GROUNDED ON ARENA FLOOR — ZERO BOXES!) ---

export function buildRealisticYellowChair(): THREE.Group {
  const grp = new THREE.Group();
  const chairMat = new THREE.MeshPhysicalMaterial({
    color: 0xd99226,
    roughness: 0.32,
    metalness: 0.04,
    normalMap: getSkinNormalMap(),
    normalScale: new THREE.Vector2(0.25, 0.25),
    clearcoat: 0.62,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.2,
  });

  // Ergonomic contoured plastic seat (beveled extrude + curved waterfall front)
  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.34, -0.26);
  seatShape.quadraticCurveTo(-0.37, 0.02, -0.33, 0.26);
  seatShape.quadraticCurveTo(0, 0.31, 0.33, 0.26);
  seatShape.quadraticCurveTo(0.37, 0.02, 0.34, -0.26);
  seatShape.closePath();

  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.022,
    bevelThickness: 0.018,
  });
  seatGeo.rotateX(Math.PI / 2);
  sanitizeGeometryNormals(seatGeo);
  const seat = new THREE.Mesh(seatGeo, chairMat);
  seat.position.set(0, 0.54, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  grp.add(seat);

  // Curved backrest upright side ribs + slatted horizontal plastic ribs
  for (const sx of [-0.31, 0.31]) {
    const postCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.54, -0.26),
      new THREE.Vector3(sx, 0.85, -0.32),
      new THREE.Vector3(sx * 0.94, 1.18, -0.36),
    ]);
    const post = new THREE.Mesh(new THREE.TubeGeometry(postCurve, 12, 0.028, 8, false), chairMat);
    post.castShadow = true;
    grp.add(post);
  }
  for (let r = 0; r < 5; r++) {
    const ry = 0.68 + r * 0.11;
    const rz = -0.29 - r * 0.016;
    const slatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.3, ry, rz),
      new THREE.Vector3(0, ry + 0.01, rz - 0.05),
      new THREE.Vector3(0.3, ry, rz),
    ]);
    const slat = new THREE.Mesh(new THREE.TubeGeometry(slatCurve, 10, 0.02, 6, false), chairMat);
    slat.castShadow = true;
    grp.add(slat);
  }

  // Sculpted curved armrests
  for (const sx of [-0.34, 0.34]) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.82, -0.3),
      new THREE.Vector3(sx * 1.03, 0.8, 0.02),
      new THREE.Vector3(sx * 1.02, 0.76, 0.24),
      new THREE.Vector3(sx, 0.54, 0.2),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.026, 8, false), chairMat);
    arm.castShadow = true;
    grp.add(arm);
  }

  // 4 splayed molded legs grounded cleanly at y = 0
  const legSpecs: [number, number, number, number][] = [
    [-0.31, 0.22, -0.38, 0.28],
    [0.31, 0.22, 0.38, 0.28],
    [-0.31, -0.24, -0.37, -0.31],
    [0.31, -0.24, 0.37, -0.31],
  ];
  for (const [tx, tz, bx, bz] of legSpecs) {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tx, 0.52, tz),
      new THREE.Vector3(bx, 0.0, bz),
    ]);
    const leg = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 6, 0.028, 8, false), chairMat);
    leg.castShadow = true;
    grp.add(leg);
  }

  return grp;
}

export function buildRealisticBlueScooty(): THREE.Group {
  const grp = new THREE.Group();

  const bluePaintMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.2,
    metalness: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.4,
  });
  const matteBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x111827,
    roughness: 0.72,
    metalness: 0.08,
    normalMap: getSmoothLeatherNormalMap(),
    normalScale: new THREE.Vector2(0.24, 0.24),
    envMapIntensity: 0.75,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.94,
    anisotropy: 0.65,
    normalMap: getSmoothMetalNormalMap(),
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap: getSmoothMetalRoughnessMap(),
    envMapIntensity: 1.25,
  });
  const seatLeatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.68,
    roughnessMap: getSmoothLeatherRoughnessMap(),
    normalMap: getSmoothLeatherNormalMap(),
    normalScale: new THREE.Vector2(0.28, 0.28),
    sheen: 0.2,
    envMapIntensity: 0.8,
  });
  const headlightMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.8,
    roughness: 0.06,
    clearcoat: 1.0,
    ior: 1.5,
    envMapIntensity: 1.6,
  });

  // Front & Rear rubber wheels + alloy rims grounded cleanly at y = 0.22 (radius 0.22 -> bottom y = 0)
  for (const wz of [0.52, -0.52]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.055, 10, 20), matteBlackMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(0, 0.22, wz);
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 12), chromeMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(0, 0.22, wz);
    grp.add(tire, rim);
  }

  // Floorboard step-through deck
  const deckShape = new THREE.Shape();
  deckShape.moveTo(-0.18, -0.24);
  deckShape.quadraticCurveTo(-0.2, 0.08, -0.16, 0.28);
  deckShape.lineTo(0.16, 0.28);
  deckShape.quadraticCurveTo(0.2, 0.08, 0.18, -0.24);
  deckShape.closePath();
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  deckGeo.rotateX(Math.PI / 2);
  sanitizeGeometryNormals(deckGeo);
  const deck = new THREE.Mesh(deckGeo, matteBlackMat);
  deck.position.set(0, 0.28, 0.04);
  grp.add(deck);

  // Curved aerodynamic front apron (sculpted Lathe/Extrude profile)
  const apronCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.28, 0.24),
    new THREE.Vector3(0, 0.56, 0.44),
    new THREE.Vector3(0, 0.84, 0.36),
  ]);
  const apron = new THREE.Mesh(new THREE.TubeGeometry(apronCurve, 12, 0.18, 12, false), bluePaintMat);
  apron.scale.set(1.05, 1, 0.62);
  apron.castShadow = true;
  grp.add(apron);

  // Front mudguard over front wheel
  const mudguard = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
    bluePaintMat
  );
  mudguard.position.set(0, 0.28, 0.52);
  mudguard.rotation.x = 0.25;
  grp.add(mudguard);

  // Sculpted Rear Body Panel & Cushioned Seat
  const rearShell = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.48, 8, 14), bluePaintMat);
  rearShell.rotation.x = Math.PI / 2;
  rearShell.scale.set(1.18, 1, 0.86);
  rearShell.position.set(0, 0.48, -0.34);
  rearShell.castShadow = true;
  grp.add(rearShell);

  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.42, 8, 12), seatLeatherMat);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1.15, 1, 0.65);
  seat.position.set(0, 0.66, -0.32);
  grp.add(seat);

  // Handlebar Cowl + Glowing Headlight + Twin Chrome Mirrors
  const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), bluePaintMat);
  cowl.scale.set(1.25, 0.8, 0.9);
  cowl.position.set(0, 0.94, 0.35);
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), headlightMat);
  headlight.scale.set(1.2, 0.85, 0.6);
  headlight.position.set(0, 0.94, 0.44);
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 10), matteBlackMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.94, 0.32);
  grp.add(cowl, headlight, handlebar);

  for (const side of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), chromeMat);
    stalk.position.set(side * 0.24, 1.02, 0.32);
    stalk.rotation.z = side * -0.35;
    const mirror = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.045, 4, 8), matteBlackMat);
    mirror.rotation.z = Math.PI / 2;
    mirror.position.set(side * 0.29, 1.1, 0.32);
    grp.add(stalk, mirror);
  }

  return grp;
}

// --- CONTINUOUS WEIGHTED SKINNED TORSO + SHOULDER/PELVIS/NECK ENVELOPE ---
// Bone order expected in Skeleton: [0: pelvis, 1: spine, 2: head, 3: lShoulder, 4: rShoulder, 5: lHip, 6: rHip]
export function createSkinnedTorsoGeometry(
  shoulderW: number,
  waistW: number,
  hipW: number,
  torsoH: number,
  depthScale: number,
  basePelvisY: number
): THREE.BufferGeometry {
  const height = torsoH + 0.22;
  const geo = new THREE.CylinderGeometry(1, 1, height, 36, 26, false);
  const pos = geo.attributes.position;
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];

  for (let i = 0; i < pos.count; i++) {
    const x0 = pos.getX(i);
    const rawY = pos.getY(i);
    const z0 = pos.getZ(i);
    const t = (rawY + height * 0.5) / height; // 0 = lower pelvis, 1 = neck flare

    let rad = hipW;
    if (t < 0.24) {
      rad = THREE.MathUtils.lerp(hipW * 0.9, hipW * 1.03, t / 0.24);
    } else if (t < 0.52) {
      rad = THREE.MathUtils.lerp(hipW * 1.03, waistW, (t - 0.24) / 0.28);
    } else if (t < 0.86) {
      rad = THREE.MathUtils.lerp(waistW, shoulderW, (t - 0.52) / 0.34);
    } else {
      rad = THREE.MathUtils.lerp(shoulderW, shoulderW * 0.36, (t - 0.86) / 0.14);
    }

    const angle = Math.atan2(z0, x0);
    const isFront = z0 > 0;
    const absCos = Math.abs(Math.cos(angle));
    let zScale = depthScale;
    if (t > 0.54 && t < 0.86) {
      if (isFront) zScale += Math.sin(absCos * Math.PI) * 0.15;
      else zScale += Math.sin(absCos * Math.PI) * 0.085;
    }
    const spineShiftZ = Math.sin(t * Math.PI * 1.35) * -0.028;

    const rXZ = Math.hypot(x0, z0);
    let nx = 0;
    let nz = spineShiftZ;
    if (rXZ > 0.001) {
      nx = (x0 / rXZ) * rad;
      nz = (z0 / rXZ) * rad * zScale + spineShiftZ;
    }
    // World bind y relative to bodyPivot origin (grounded feet at y=0, pelvis at basePelvisY)
    const worldY = basePelvisY - 0.06 + t * height;
    pos.setXYZ(i, nx, worldY, nz);

    // Smooth vertex bone skinning weights across pelvis/spine/shoulders/hips/neck
    const w = [0, 0, 0, 0, 0, 0, 0];
    if (t < 0.25) {
      const pelvisBlend = 1 - t / 0.25;
      w[0] = 0.65 * pelvisBlend + 0.2;
      w[1] = 1 - w[0];
      // Subtle hip socket follow on lower outer thighs
      if (nx < -hipW * 0.45 && t < 0.15) {
        w[5] = 0.28 * (1 - t / 0.15);
        w[0] = Math.max(0.1, w[0] - w[5]);
      } else if (nx > hipW * 0.45 && t < 0.15) {
        w[6] = 0.28 * (1 - t / 0.15);
        w[0] = Math.max(0.1, w[0] - w[6]);
      }
    } else if (t < 0.72) {
      const pWeight = Math.max(0, 1 - (t - 0.25) / 0.25) * 0.25;
      w[0] = pWeight;
      w[1] = 1 - pWeight;
    } else if (t < 0.9) {
      // Shoulder/deltoid blend near lateral chest top
      const lateral = Math.min(1, Math.max(0, (Math.abs(nx) - shoulderW * 0.55) / (shoulderW * 0.45)));
      const shoulderPull = lateral * 0.34;
      w[1] = 1 - shoulderPull;
      if (nx < 0) w[3] = shoulderPull;
      else w[4] = shoulderPull;
    } else {
      // Trapezius -> lower neck smooth follow to head
      const headBlend = ((t - 0.9) / 0.1) * 0.45;
      w[1] = 1 - headBlend;
      w[2] = headBlend;
    }

    // Pack top 4 influencing bones sorted descending
    const pairs = w
      .map((weight, boneIdx) => ({ boneIdx, weight }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 4);
    const sum = pairs.reduce((s, p) => s + p.weight, 0) || 1;
    skinIndices.push(pairs[0].boneIdx, pairs[1].boneIdx, pairs[2].boneIdx, pairs[3].boneIdx);
    skinWeights.push(
      pairs[0].weight / sum,
      pairs[1].weight / sum,
      pairs[2].weight / sum,
      pairs[3].weight / sum
    );
  }

  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.computeVertexNormals();
  return ensureSmoothTangents(geo);
}

// Sculpted curved beveled wing collar (eliminates boxy collar bricks across shirts)
export function buildSculptedCollarWingGeometry(
  width = 0.048,
  height = 0.032,
  depth = 0.006
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, hh * 0.85);
  shape.quadraticCurveTo(0, hh * 1.05, hw * 0.92, hh * 0.55);
  shape.quadraticCurveTo(hw * 1.05, -hh * 0.25, hw * 0.65, -hh * 0.95);
  shape.quadraticCurveTo(0, -hh * 0.55, -hw * 0.88, -hh * 0.72);
  shape.quadraticCurveTo(-hw * 1.04, 0, -hw, hh * 0.85);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.0022,
    bevelThickness: 0.0022,
  });
  geo.center();
  sanitizeGeometryNormals(geo);
  return ensureSmoothTangents(geo);
}

// --- 3D COSMETIC ATTACHMENTS FOR STORE & CUSTOMIZATION (Scaled to 1.88m Humanoid) ---

export function buildCosmeticGloveOverlay(
  visual: StoreItemVisual,
  side: -1 | 1,
  handScale: number,
  registerFlash: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
): THREE.Group {
  const grp = new THREE.Group();
  const isMetalGlove = Boolean(visual.metalness && visual.metalness > 0.5);
  const baseMat = registerFlash(
    createFabricMaterial({
      profile: visual.styleTag === 'wraps' ? 'woven' : isMetalGlove ? 'metal' : 'leather',
      color: visual.primaryColor || '#B91C1C',
      roughnessOverride: visual.roughness ?? (isMetalGlove ? 0.24 : 0.42),
      metalnessOverride: visual.metalness ?? (isMetalGlove ? 0.88 : 0.14),
      emissive: visual.emissiveColor || 0x000000,
      emissiveIntensity: visual.emissiveColor ? 0.65 : 0,
    })
  );
  const accentMat = registerFlash(
    createFabricMaterial({
      profile: 'metal',
      color: visual.accentColor || '#FACC15',
      roughnessOverride: 0.24,
      metalnessOverride: 0.82,
      emissive: visual.emissiveColor || 0x000000,
      emissiveIntensity: visual.emissiveColor ? 0.88 : 0,
    })
  );

  if (visual.styleTag === 'wraps') {
    for (let i = 0; i < 4; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0085, 8, 18), baseMat);
      band.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.08 : -0.08);
      band.position.set(0, 0.025 - i * 0.016, 0.004);
      grp.add(band);
    }
    const knuckleWrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.052, 4, 8), baseMat);
    knuckleWrap.rotation.z = Math.PI / 2;
    knuckleWrap.position.set(0, -0.024, 0.020);
    const tape = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.007, 8, 18), accentMat);
    tape.rotation.x = Math.PI / 2;
    tape.position.set(0, 0.038, 0.003);
    grp.add(knuckleWrap, tape);
  } else if (visual.styleTag === 'gauntlets' || visual.styleTag === 'plasma') {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.054, 18, 14), baseMat);
    shell.scale.set(0.96, 1.08, 1.14);
    shell.position.set(0, -0.01, 0.01);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.088, 18), baseMat);
    cuff.position.set(0, 0.048, 0);
    const forearmPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.042, 0.042, 16, 1, false, -Math.PI * 0.45, Math.PI * 0.9), accentMat);
    forearmPlate.position.set(0, 0.056, 0.008);
    const knuckleBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.056, 4, 10), accentMat);
    knuckleBar.rotation.z = Math.PI / 2;
    knuckleBar.position.set(0, -0.022, 0.044);
    grp.add(shell, cuff, forearmPlate, knuckleBar);
  } else {
    // Champion Boxing Glove profile with sculpted stitched wrist cuff & knuckle crest
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.062, 18, 16), baseMat);
    mitt.scale.set(0.96, 1.08, 1.18);
    mitt.position.set(0, -0.014, 0.012);
    const thumbPod = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), baseMat);
    thumbPod.position.set(-side * 0.044, -0.006, 0.03);
    const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.066, 18), accentMat);
    wristCuff.position.set(0, 0.044, 0);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.006, 8, 20), baseMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.048, 0);
    grp.add(mitt, thumbPod, wristCuff, strap);
  }

  grp.scale.setScalar(handScale);
  return grp;
}

export function buildCosmeticShoesMesh(
  visual: StoreItemVisual,
  scaleX: number,
  registerFlash: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
): THREE.Group {
  const upperMat = registerFlash(
    createFabricMaterial({
      profile: 'leather',
      color: visual.primaryColor || '#DC2626',
      roughnessOverride: visual.roughness ?? 0.42,
      metalnessOverride: visual.metalness ?? 0.16,
      emissive: visual.emissiveColor || 0x000000,
      emissiveIntensity: visual.emissiveColor ? 0.55 : 0,
    })
  );
  const soleMat = registerFlash(
    createFabricMaterial({
      profile: 'cotton',
      color: visual.secondaryColor || '#CBD5E1',
      roughnessOverride: 0.72,
      metalnessOverride: 0.04,
      emissive: visual.emissiveColor || 0x000000,
      emissiveIntensity: visual.emissiveColor ? 0.65 : 0,
    })
  );
  const trimMat = registerFlash(
    createFabricMaterial({
      profile: 'metal',
      color: visual.accentColor || '#FACC15',
      roughnessOverride: 0.24,
      metalnessOverride: 0.80,
    })
  );

  const grp = buildDetailedFootwear(
    upperMat,
    soleMat,
    trimMat,
    scaleX,
    visual.styleTag === 'royal_jutti' ? 'mojari' : 'sneaker'
  );

  if (visual.styleTag === 'combat_boot' || visual.styleTag === 'cyber_boot') {
    const bootShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.048, 0.115, 18),
      upperMat
    );
    bootShaft.position.set(0, 0.048, -0.008);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.0085, 8, 18), trimMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.068, -0.008);
    const heelClip = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.006, 6, 16, Math.PI), trimMat);
    heelClip.rotation.x = Math.PI / 2;
    heelClip.rotation.z = Math.PI * 0.5;
    heelClip.position.set(0, -0.036, -0.015);
    grp.add(bootShaft, strap, heelClip);
  } else if (visual.styleTag === 'royal_jutti') {
    const tipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.044, 0.148),
      new THREE.Vector3(0, -0.025, 0.168),
      new THREE.Vector3(0, -0.004, 0.156),
    ]);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(tipCurve, 10, 0.0085, 8, false), trimMat));
  }

  return grp;
}

export function buildCosmeticHairMesh(
  visual: StoreItemVisual,
  headRadius: number,
  registerFlash: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
): THREE.Group {
  const grp = new THREE.Group();
  const baseHex = visual.primaryColor || '#151922';
  const accentHex = visual.accentColor || '#F59E0B';
  const baseHairTex = createHairStrandTexture(baseHex, '#334155', '#090C12', true);
  const hairCardTex = getDarkHairCardTexture512();
  const hairAlpha = getHairCardAlphaMap512();
  const hairNorm = getHairStrandNormalMap();

  const baseGlow = visual.styleTag === 'golden_spikes' && Boolean(visual.emissiveColor);
  const baseMat = registerFlash(
    new THREE.MeshPhysicalMaterial({
      color: visual.styleTag === 'golden_spikes' ? baseHex : 0xffffff,
      map: baseHairTex,
      normalMap: hairNorm,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughness: 0.54,
      metalness: 0.03,
      anisotropy: 0.44,
      sheen: 0.30,
      sheenRoughness: 0.52,
      sheenColor: new THREE.Color(baseHex),
      emissive: baseGlow ? new THREE.Color(visual.emissiveColor) : new THREE.Color(0x000000),
      emissiveIntensity: baseGlow ? 0.38 : 0,
      envMapIntensity: 0.32,
    })
  );
  const cardMat = registerFlash(
    new THREE.MeshPhysicalMaterial({
      color: visual.styleTag === 'golden_spikes' ? baseHex : 0xffffff,
      map: hairCardTex,
      alphaMap: hairAlpha,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      normalMap: hairNorm,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughness: 0.58,
      metalness: 0.02,
      anisotropy: 0.46,
      sheen: 0.24,
      sheenRoughness: 0.56,
      sheenColor: new THREE.Color(baseHex),
      emissive: baseGlow ? new THREE.Color(visual.emissiveColor) : new THREE.Color(0x000000),
      emissiveIntensity: baseGlow ? 0.35 : 0,
      envMapIntensity: 0.28,
    })
  );
  const accentMat = registerFlash(
    new THREE.MeshPhysicalMaterial({
      color: accentHex,
      map: hairCardTex,
      normalMap: hairNorm,
      normalScale: new THREE.Vector2(0.52, 0.52),
      roughness: 0.40,
      metalness: 0.10,
      anisotropy: 0.48,
      sheen: 0.34,
      sheenRoughness: 0.48,
      sheenColor: new THREE.Color(accentHex),
      emissive: visual.emissiveColor ? new THREE.Color(visual.emissiveColor) : new THREE.Color(0x000000),
      emissiveIntensity: visual.emissiveColor ? 0.78 : 0,
      envMapIntensity: 0.48,
    })
  );

  // Align to headBone center (skull center sits around y = 0.068, z = 0.006 on faceGroup; relative to headBone)
  const hairPivot = new THREE.Group();
  hairPivot.position.set(0, 0.072, 0.006);
  grp.add(hairPivot);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius * 1.01, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.48),
    baseMat
  );
  cap.scale.set(0.99, 1.08, 1.08);
  cap.position.set(0, 0.020, -0.005);
  cap.rotation.x = -0.08;
  hairPivot.add(cap);

  const occiput = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius * 1.02, 24, 16, Math.PI * 0.94, Math.PI * 1.12, Math.PI * 0.14, Math.PI * 0.70),
    baseMat
  );
  occiput.scale.set(1.0, 1.06, 1.12);
  occiput.position.set(0, 0.012, -0.008);
  hairPivot.add(occiput);

  // Layered temple side-locks & behind-ear fade so cosmetic hair blends into skull hairline
  for (const side of [-1, 1]) {
    const templeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * headRadius * 0.74, 0.068, 0.032),
      new THREE.Vector3(side * headRadius * 0.91, 0.032, 0.018),
      new THREE.Vector3(side * headRadius * 0.89, -0.008, 0.008),
    ]);
    hairPivot.add(new THREE.Mesh(new THREE.TubeGeometry(templeCurve, 10, 0.011, 8, false), baseMat));
  }

  if (visual.styleTag === 'topknot') {
    for (let s = -3; s <= 3; s++) {
      const pullCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.020, 0.074, 0.066 - Math.abs(s) * 0.006),
        new THREE.Vector3(s * 0.014, 0.114, 0.014),
        new THREE.Vector3(s * 0.005, 0.128, -0.028),
      ]);
      hairPivot.add(new THREE.Mesh(new THREE.TubeGeometry(pullCurve, 10, 0.013, 8, false), cardMat));
    }
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.0065, 8, 18), accentMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.130, -0.028);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.038, 18, 14), baseMat);
    bun.scale.set(0.95, 1.12, 1.1);
    bun.position.set(0, 0.156, -0.036);
    hairPivot.add(band, bun);
  } else if (visual.styleTag === 'mohawk') {
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const finCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.092, 0.074 - t * 0.138),
        new THREE.Vector3(0, 0.150 + Math.sin(t * Math.PI) * 0.024, 0.066 - t * 0.138),
        new THREE.Vector3(0, 0.172 + Math.sin(t * Math.PI) * 0.020, 0.042 - t * 0.146),
      ]);
      const lock = new THREE.Mesh(
        new THREE.TubeGeometry(finCurve, 10, 0.014 - t * 0.002, 8, false),
        i % 2 === 0 ? accentMat : cardMat
      );
      hairPivot.add(lock);
    }
  } else if (visual.styleTag === 'neon_undercut') {
    for (let s = -4; s <= 4; s++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.014, 0.072, -0.068),
        new THREE.Vector3(s * 0.016, 0.126, 0.008),
        new THREE.Vector3(s * 0.018 + 0.010, 0.094, 0.078 - Math.abs(s) * 0.006),
      ]);
      const mat = Math.abs(s) % 2 === 1 ? accentMat : cardMat;
      hairPivot.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.013, 8, false), mat));
    }
  } else {
    // Layered swept fighter locks
    for (let s = -4; s <= 4; s++) {
      const xBase = s * 0.018;
      const lockCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xBase * 0.72, 0.086, -0.048),
        new THREE.Vector3(xBase * 0.92, 0.134 - Math.abs(s) * 0.005, 0.016),
        new THREE.Vector3(xBase * 1.12, 0.150 - Math.abs(s) * 0.009, 0.068 - Math.abs(s) * 0.007),
      ]);
      const mat = Math.abs(s) === 1 || Math.abs(s) === 3 ? accentMat : cardMat;
      hairPivot.add(new THREE.Mesh(new THREE.TubeGeometry(lockCurve, 10, 0.013, 8, false), mat));
    }
  }

  return grp;
}

export function buildCosmeticAccessoryMesh(
  visual: StoreItemVisual,
  headRadius: number,
  registerFlash: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
): THREE.Group {
  const grp = new THREE.Group();
  const accPivot = new THREE.Group();
  accPivot.position.set(0, 0.072, 0.006);
  grp.add(accPivot);

  const primaryMat = registerFlash(
    createFabricMaterial({
      profile: visual.styleTag === 'headband' ? 'cotton' : 'leather',
      color: visual.primaryColor || '#DC2626',
      roughnessOverride: visual.roughness ?? 0.40,
      metalnessOverride: visual.metalness ?? 0.25,
      emissive:
        visual.styleTag === 'carbon_mask'
          ? 0x000000
          : visual.emissiveColor || 0x000000,
      emissiveIntensity:
        visual.styleTag === 'carbon_mask'
          ? 0
          : visual.emissiveColor
          ? 0.42
          : 0,
    })
  );
  const accentMat = registerFlash(
    createFabricMaterial({
      profile: 'metal',
      color: visual.accentColor || '#FACC15',
      roughnessOverride: 0.22,
      metalnessOverride: 0.82,
      emissive: visual.emissiveColor || 0x000000,
      emissiveIntensity: visual.emissiveColor ? 0.90 : 0,
    })
  );

  if (visual.styleTag === 'headband') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(headRadius * 1.05, 0.013, 8, 28), primaryMat);
    band.rotation.x = Math.PI / 2;
    band.scale.set(0.96, 1.12, 1);
    band.position.set(0, 0.050, 0);
    accPivot.add(band);
    for (const side of [-1, 1]) {
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.02, 0.050, -headRadius * 1.08),
        new THREE.Vector3(side * 0.068, 0.02, -headRadius * 1.44),
        new THREE.Vector3(side * 0.095, -0.036, -headRadius * 1.62),
      ]);
      accPivot.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.009, 6, false), primaryMat));
    }
    const emblem = new THREE.Mesh(buildSculptedCollarWingGeometry(0.044, 0.022, 0.007), accentMat);
    emblem.position.set(0, 0.050, headRadius * 1.09);
    accPivot.add(emblem);
  } else if (visual.styleTag === 'aviators') {
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.05,
      metalness: 0.92,
      clearcoat: 1.0,
      envMapIntensity: 1.2,
    });
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0036, 8, 18), primaryMat);
      rim.position.set(side * 0.031, 0.013, headRadius * 1.03);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), lensMat);
      lens.position.set(side * 0.031, 0.013, headRadius * 1.032);
      accPivot.add(rim, lens);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.022, 6), primaryMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.020, headRadius * 1.035);
    accPivot.add(bridge);
  } else if (visual.styleTag === 'carbon_mask') {
    const mask = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 1.07, 22, 16, Math.PI * 0.12, Math.PI * 0.76, Math.PI * 0.46, Math.PI * 0.44),
      primaryMat
    );
    mask.position.set(0, -0.010, 0.010);
    accPivot.add(mask);
    for (const side of [-1, 1]) {
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.014, 12), accentMat);
      vent.rotation.z = Math.PI / 2;
      vent.position.set(side * 0.056, -0.032, headRadius * 0.84);
      accPivot.add(vent);
    }
  } else {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 1.08, 22, 16, Math.PI * 0.10, Math.PI * 0.80, Math.PI * 0.45, Math.PI * 0.46),
      primaryMat
    );
    shell.position.set(0, -0.010, 0.012);
    accPivot.add(shell);
    for (const side of [-1, 1]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.038, 8), accentMat);
      fang.position.set(side * 0.028, -0.028, headRadius * 1.04);
      fang.rotation.z = -side * 0.25;
      accPivot.add(fang);
    }
  }

  return grp;
}


