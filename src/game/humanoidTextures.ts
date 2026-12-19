import * as THREE from 'three';

// Multi-scale, artifact-free procedural PBR textures (sRGB albedo, linear data maps)

let _smoothSkinNormal: THREE.DataTexture | null = null;
let _smoothSkinRoughness: THREE.DataTexture | null = null;
let _smoothClothNormal: THREE.DataTexture | null = null;
let _smoothClothRoughness: THREE.DataTexture | null = null;
let _smoothLeatherNormal: THREE.DataTexture | null = null;
let _smoothLeatherRoughness: THREE.DataTexture | null = null;
let _smoothMetalNormal: THREE.DataTexture | null = null;
let _smoothMetalRoughness: THREE.DataTexture | null = null;
let _hairStrandNormal: THREE.DataTexture | null = null;
let _chitinNormal: THREE.DataTexture | null = null;
let _shieldHexTex: THREE.CanvasTexture | null = null;
let _vfxPillarGlowTex: THREE.CanvasTexture | null = null;
let _vfxRadialGlowTex: THREE.CanvasTexture | null = null;
const _canvasTexCache = new Map<string, THREE.CanvasTexture>();

function hash2D(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number, period: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const n00 = hash2D(x0, y0, seed);
  const n10 = hash2D(x1, y0, seed);
  const n01 = hash2D(x0, y1, seed);
  const n11 = hash2D(x1, y1, seed);

  const nx0 = n00 + (n10 - n00) * u;
  const nx1 = n01 + (n11 - n01) * u;
  return nx0 + (nx1 - nx0) * v;
}

function buildNormalTexture(
  heights: Float32Array,
  size: number,
  strength: number,
  repeatX: number,
  repeatY = repeatX
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const len = Math.hypot(dx, dy, 1);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function getSmoothSkinNormalMap(): THREE.DataTexture {
  if (_smoothSkinNormal) return _smoothSkinNormal;
  const size = 512;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      // Multi-octave dermal micro-relief + crisp visible micro-pores
      const dermis = valueNoise2D(u * 10, v * 10, 10, 11) * 0.44;
      const midGrain = valueNoise2D(u * 32, v * 32, 32, 37) * 0.34;
      const microLines = valueNoise2D(u * 76, v * 64, 76, 73) * 0.28;
      const poreGrid = valueNoise2D(u * 144, v * 144, 144, 149);
      // Slight dimple dip at fine pore peaks for authentic 32-bit skin surface texture
      const poreDimple = poreGrid > 0.64 ? -(poreGrid - 0.64) * 0.58 : poreGrid * 0.14;
      h[y * size + x] = (dermis + midGrain + microLines + poreDimple) / 1.48;
    }
  }
  _smoothSkinNormal = buildNormalTexture(h, size, 0.72, 3);
  return _smoothSkinNormal;
}

export function getSmoothSkinRoughnessMap(): THREE.DataTexture {
  if (_smoothSkinRoughness) return _smoothSkinRoughness;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n =
        valueNoise2D((x / size) * 8, (y / size) * 8, 8, 19) * 0.50 +
        valueNoise2D((x / size) * 24, (y / size) * 24, 24, 53) * 0.32 +
        valueNoise2D((x / size) * 64, (y / size) * 64, 64, 107) * 0.18;
      // Natural portrait epidermis roughness (0.58..0.76, soft natural skin sheen without waxy plastic look)
      const rough = Math.round((0.67 + (n - 0.5) * 0.18) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = rough;
      data[idx + 1] = rough;
      data[idx + 2] = rough;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  _smoothSkinRoughness = tex;
  return _smoothSkinRoughness;
}

export function getSmoothClothNormalMap(): THREE.DataTexture {
  if (_smoothClothNormal) return _smoothClothNormal;
  const size = 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = Math.sin((x / size) * Math.PI * 64) * 0.18;
      const weft = Math.sin((y / size) * Math.PI * 64) * 0.18;
      const fbm =
        valueNoise2D((x / size) * 10, (y / size) * 10, 10, 101) * 0.52 +
        valueNoise2D((x / size) * 28, (y / size) * 28, 28, 211) * 0.28 +
        (warp + weft) * 0.5;
      h[y * size + x] = fbm;
    }
  }
  _smoothClothNormal = buildNormalTexture(h, size, 0.38, 3);
  return _smoothClothNormal;
}

export function getSmoothClothRoughnessMap(): THREE.DataTexture {
  if (_smoothClothRoughness) return _smoothClothRoughness;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n =
        valueNoise2D((x / size) * 12, (y / size) * 12, 12, 41) * 0.65 +
        valueNoise2D((x / size) * 36, (y / size) * 36, 36, 89) * 0.35;
      const rough = Math.round((0.80 + (n - 0.5) * 0.14) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = rough;
      data[idx + 1] = rough;
      data[idx + 2] = rough;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _smoothClothRoughness = tex;
  return _smoothClothRoughness;
}

export function getSmoothLeatherNormalMap(): THREE.DataTexture {
  if (_smoothLeatherNormal) return _smoothLeatherNormal;
  const size = 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const pebble =
        valueNoise2D((x / size) * 22, (y / size) * 22, 22, 17) * 0.62 +
        valueNoise2D((x / size) * 48, (y / size) * 48, 48, 67) * 0.38;
      h[y * size + x] = pebble;
    }
  }
  _smoothLeatherNormal = buildNormalTexture(h, size, 0.52, 2);
  return _smoothLeatherNormal;
}

export function getSmoothLeatherRoughnessMap(): THREE.DataTexture {
  if (_smoothLeatherRoughness) return _smoothLeatherRoughness;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = valueNoise2D((x / size) * 18, (y / size) * 18, 18, 31);
      const rough = Math.round((0.40 + (n - 0.5) * 0.18) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = rough;
      data[idx + 1] = rough;
      data[idx + 2] = rough;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _smoothLeatherRoughness = tex;
  return _smoothLeatherRoughness;
}

export function getSmoothMetalNormalMap(): THREE.DataTexture {
  if (_smoothMetalNormal) return _smoothMetalNormal;
  const size = 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const streak = valueNoise2D((x / size) * 4, (y / size) * 32, 32, 97);
      const micro = valueNoise2D((x / size) * 16, (y / size) * 16, 16, 131) * 0.25;
      h[y * size + x] = streak * 0.75 + micro;
    }
  }
  _smoothMetalNormal = buildNormalTexture(h, size, 0.28, 2);
  return _smoothMetalNormal;
}

export function getSmoothMetalRoughnessMap(): THREE.DataTexture {
  if (_smoothMetalRoughness) return _smoothMetalRoughness;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = valueNoise2D((x / size) * 4, (y / size) * 24, 24, 59);
      const rough = Math.round((0.2 + n * 0.12) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = rough;
      data[idx + 1] = rough;
      data[idx + 2] = rough;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _smoothMetalRoughness = tex;
  return _smoothMetalRoughness;
}

// Fine anisotropic hair/beard strand normal map (directional fiber grooves along UV)
export function getHairStrandNormalMap(): THREE.DataTexture {
  if (_hairStrandNormal) return _hairStrandNormal;
  const size = 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const s1 = valueNoise2D((x / size) * 44, (y / size) * 4, 44, 151);
      const s2 = valueNoise2D((x / size) * 88, (y / size) * 8, 88, 263) * 0.55;
      const clump = valueNoise2D((x / size) * 14, (y / size) * 4, 14, 317) * 0.45;
      h[y * size + x] = (s1 + s2 + clump) / 2.0;
    }
  }
  _hairStrandNormal = buildNormalTexture(h, size, 0.72, 2, 1);
  return _hairStrandNormal;
}

export function getChitinNormalMap(): THREE.DataTexture {
  if (_chitinNormal) return _chitinNormal;
  const size = 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const rib = Math.sin((y / size) * Math.PI * 10) * 0.35;
      const cell = valueNoise2D((x / size) * 20, (y / size) * 20, 20, 409) * 0.5;
      h[y * size + x] = 0.5 + rib * 0.35 + cell * 0.3;
    }
  }
  _chitinNormal = buildNormalTexture(h, size, 0.65, 2);
  return _chitinNormal;
}

export function createHairStrandTexture(
  baseHex: string,
  highlightHex: string,
  shadowHex: string,
  detailedStrands = false
): THREE.CanvasTexture {
  const key = `hair:${baseHex}:${highlightHex}:${shadowHex}:${detailedStrands ? 1 : 0}`;
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Organic hair strand clusters + natural specular highlight band
    const count = detailedStrands ? 680 : 420;
    for (let i = 0; i < count; i++) {
      const x = (hash2D(i, 1, 7) * 512) | 0;
      const w = detailedStrands ? 1 + ((hash2D(i, 2, 13) * 2.2) | 0) : 1 + ((hash2D(i, 2, 13) * 3) | 0);
      ctx.fillStyle = i % 3 === 0 ? highlightHex : shadowHex;
      ctx.globalAlpha = (detailedStrands ? 0.24 : 0.15) + hash2D(i, 3, 29) * (detailedStrands ? 0.30 : 0.20);
      if (detailedStrands) {
        const y0 = hash2D(i, 5, 43) * 90;
        const h = 340 + hash2D(i, 8, 71) * 180;
        ctx.fillRect(x, y0, w, h);
      } else {
        ctx.fillRect(x, 0, w, 512);
      }
    }
    ctx.globalAlpha = 1;

    // Root-to-tip tonal depth
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, detailedStrands ? 'rgba(0,0,0,0.40)' : 'rgba(0,0,0,0.28)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.08)');
    grad.addColorStop(1, detailedStrands ? 'rgba(0,0,0,0.24)' : 'rgba(0,0,0,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

let _hairCardAlpha: THREE.CanvasTexture | null = null;
let _bjpHairCardColor: THREE.CanvasTexture | null = null;
let _darkHairCardColor: THREE.CanvasTexture | null = null;
let _espressoHairCardColor: THREE.CanvasTexture | null = null;

// Feathered 512x512 alpha mask for curved hair & beard cards (serrated root hairline -> dense body -> serrated strand tips)
export function getHairCardAlphaMap512(): THREE.CanvasTexture {
  if (_hairCardAlpha) return _hairCardAlpha;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 512, 512);

    // Paint 46 overlapping tapered hair locks with staggered feathered roots, soft side fade, and serrated tips
    for (let i = 0; i < 46; i++) {
      const tX = i / 45;
      const cx = 36 + tX * 440 + (hash2D(i, 3, 19) - 0.5) * 14;
      const edgeArch = Math.sin(tX * Math.PI);
      const rootW = (12 + hash2D(i, 7, 31) * 11) * (0.55 + 0.45 * edgeArch);
      const rootY = 18 + (1 - edgeArch) * 76 + hash2D(i, 5, 17) * 44;
      const midY = rootY + 92 + hash2D(i, 9, 23) * 48;
      const tipY = 290 + edgeArch * 120 + hash2D(i, 11, 53) * 95;
      const bright = Math.round(78 + edgeArch * 177);
      ctx.fillStyle = `rgb(${bright},${bright},${bright})`;
      ctx.beginPath();
      ctx.moveTo(cx + (hash2D(i, 1, 13) - 0.5) * 5, rootY);
      ctx.quadraticCurveTo(cx + rootW * 0.58, midY, cx + (hash2D(i, 2, 71) - 0.5) * 8, tipY);
      ctx.quadraticCurveTo(cx - rootW * 0.58, midY, cx + (hash2D(i, 1, 13) - 0.5) * 5, rootY);
      ctx.closePath();
      ctx.fill();
    }

    // Fine individual feathered hair bristles along roots, outer edges, and tips
    for (let i = 0; i < 210; i++) {
      const tS = hash2D(i, 4, 89);
      const sx = 18 + tS * 476;
      const edgeArch = Math.sin(tS * Math.PI);
      const y0 = 6 + (1 - edgeArch) * 40 + hash2D(i, 1, 31) * 42;
      const y1 = 240 + edgeArch * 105 + hash2D(i, 6, 97) * 160;
      const tone = Math.round(135 + edgeArch * 115);
      ctx.strokeStyle = `rgb(${tone},${tone},${tone})`;
      ctx.lineWidth = 1.0 + hash2D(i, 8, 41) * 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, y0);
      ctx.quadraticCurveTo(
        sx + (hash2D(i, 9, 13) - 0.5) * 16,
        (y0 + y1) * 0.52,
        sx + (hash2D(i, 10, 29) - 0.5) * 14,
        y1
      );
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  _hairCardAlpha = tex;
  return _hairCardAlpha;
}

function buildHairCardColorTexture512(
  stops: [string, string, string, string],
  strands: [string, string, string, string, string]
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rootGrad = ctx.createLinearGradient(0, 0, 0, 512);
    rootGrad.addColorStop(0, stops[0]);
    rootGrad.addColorStop(0.28, stops[1]);
    rootGrad.addColorStop(0.65, stops[2]);
    rootGrad.addColorStop(1, stops[3]);
    ctx.fillStyle = rootGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle Marschner-style mid-shaft hair sheen highlight band across locks
    const sheenBand = ctx.createLinearGradient(0, 140, 0, 355);
    sheenBand.addColorStop(0, 'rgba(255,255,255,0)');
    sheenBand.addColorStop(0.45, 'rgba(255,248,236,0.12)');
    sheenBand.addColorStop(0.65, 'rgba(255,248,236,0.06)');
    sheenBand.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheenBand;
    ctx.fillRect(0, 140, 512, 215);

    for (let i = 0; i < 680; i++) {
      const sx = hash2D(i, 1, 17) * 512;
      const tone = i % 5;
      ctx.strokeStyle = strands[tone];
      ctx.globalAlpha = 0.28 + hash2D(i, 2, 37) * 0.46;
      ctx.lineWidth = 0.8 + hash2D(i, 3, 61) * 1.9;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.quadraticCurveTo(
        sx + (hash2D(i, 4, 83) - 0.5) * 14,
        256,
        sx + (hash2D(i, 5, 107) - 0.5) * 12,
        512
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  return tex;
}

export function getBjpSilverHairCardTexture512(): THREE.CanvasTexture {
  if (_bjpHairCardColor) return _bjpHairCardColor;
  _bjpHairCardColor = buildHairCardColorTexture512(
    ['#364152', '#5D6A7D', '#96A3B4', '#CBD5E1'],
    ['#F1F5F9', '#DCE3EC', '#27303D', '#475569', '#A3B0C0']
  );
  return _bjpHairCardColor;
}

export function getDarkHairCardTexture512(): THREE.CanvasTexture {
  if (_darkHairCardColor) return _darkHairCardColor;
  _darkHairCardColor = buildHairCardColorTexture512(
    ['#090C12', '#131824', '#1E2738', '#2C364B'],
    ['#3F4B63', '#2B3548', '#06080D', '#161C28', '#333F54']
  );
  return _darkHairCardColor;
}

export function getEspressoHairCardTexture512(): THREE.CanvasTexture {
  if (_espressoHairCardColor) return _espressoHairCardColor;
  _espressoHairCardColor = buildHairCardColorTexture512(
    ['#100B0A', '#1E1614', '#2F231E', '#41312A'],
    ['#5A443A', '#3E2E27', '#0B0807', '#201714', '#4B3930']
  );
  return _espressoHairCardColor;
}

export type FabricProfileId =
  | 'cotton'
  | 'woven'
  | 'silk'
  | 'sportswear'
  | 'leather'
  | 'denim'
  | 'metal'
  | 'chitin';

export interface FabricProfileMaps {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  roughness: number;
  metalness: number;
  sheen: number;
  sheenRoughness: number;
  clearcoat: number;
  envMapIntensity: number;
  normalScale: number;
}

let _wovenClothNormal: THREE.DataTexture | null = null;
let _wovenClothRoughness: THREE.DataTexture | null = null;
let _silkNormal: THREE.DataTexture | null = null;
let _silkRoughness: THREE.DataTexture | null = null;
let _sportswearNormal: THREE.DataTexture | null = null;
let _sportswearRoughness: THREE.DataTexture | null = null;
let _denimNormal: THREE.DataTexture | null = null;
let _denimRoughness: THREE.DataTexture | null = null;

function getWovenClothNormalMap(): THREE.DataTexture {
  if (_wovenClothNormal) return _wovenClothNormal;
  const size = 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Rich irregular khadi / basket slub weave + soft drape noise
      const slubX = valueNoise2D((x / size) * 4, (y / size) * 42, 42, 311) * 0.42;
      const slubY = valueNoise2D((x / size) * 42, (y / size) * 4, 42, 419) * 0.42;
      const macro = valueNoise2D((x / size) * 9, (y / size) * 9, 9, 503) * 0.35;
      h[y * size + x] = slubX + slubY + macro;
    }
  }
  _wovenClothNormal = buildNormalTexture(h, size, 0.56, 3);
  return _wovenClothNormal;
}

function getWovenClothRoughnessMap(): THREE.DataTexture {
  if (_wovenClothRoughness) return _wovenClothRoughness;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n =
        valueNoise2D((x / size) * 14, (y / size) * 14, 14, 223) * 0.6 +
        valueNoise2D((x / size) * 38, (y / size) * 38, 38, 359) * 0.4;
      const rough = Math.round((0.86 + (n - 0.5) * 0.14) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = rough;
      data[idx + 1] = rough;
      data[idx + 2] = rough;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _wovenClothRoughness = tex;
  return _wovenClothRoughness;
}

function getSilkNormalMap(): THREE.DataTexture {
  if (_silkNormal) return _silkNormal;
  const size = 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const softFold = valueNoise2D((x / size) * 6, (y / size) * 12, 12, 607) * 0.72;
      const microWeft = valueNoise2D((x / size) * 48, (y / size) * 18, 48, 701) * 0.28;
      h[y * size + x] = softFold + microWeft;
    }
  }
  _silkNormal = buildNormalTexture(h, size, 0.28, 2);
  return _silkNormal;
}

function getSilkRoughnessMap(): THREE.DataTexture {
  if (_silkRoughness) return _silkRoughness;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = valueNoise2D((x / size) * 10, (y / size) * 16, 16, 733);
      const rough = Math.round((0.52 + (n - 0.5) * 0.18) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = rough;
      data[idx + 1] = rough;
      data[idx + 2] = rough;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _silkRoughness = tex;
  return _silkRoughness;
}

function getSportswearNormalMap(): THREE.DataTexture {
  if (_sportswearNormal) return _sportswearNormal;
  const size = 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Fine organic knit rib (no grid artifacts)
      const knit = valueNoise2D((x / size) * 32, (y / size) * 20, 32, 809) * 0.6;
      const drape = valueNoise2D((x / size) * 8, (y / size) * 8, 8, 823) * 0.4;
      h[y * size + x] = knit + drape;
    }
  }
  _sportswearNormal = buildNormalTexture(h, size, 0.36, 3);
  return _sportswearNormal;
}

function getSportswearRoughnessMap(): THREE.DataTexture {
  if (_sportswearRoughness) return _sportswearRoughness;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = valueNoise2D((x / size) * 16, (y / size) * 16, 16, 857);
      const rough = Math.round((0.76 + (n - 0.5) * 0.16) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = rough;
      data[idx + 1] = rough;
      data[idx + 2] = rough;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _sportswearRoughness = tex;
  return _sportswearRoughness;
}

function getDenimNormalMap(): THREE.DataTexture {
  if (_denimNormal) return _denimNormal;
  const size = 256;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const twillCoord = ((x + y) / size) * 28;
      const twill = valueNoise2D(twillCoord, (y / size) * 18, 28, 907) * 0.62;
      const grain = valueNoise2D((x / size) * 12, (y / size) * 12, 12, 919) * 0.38;
      h[y * size + x] = twill + grain;
    }
  }
  _denimNormal = buildNormalTexture(h, size, 0.52, 3);
  return _denimNormal;
}

function getDenimRoughnessMap(): THREE.DataTexture {
  if (_denimRoughness) return _denimRoughness;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = valueNoise2D((x / size) * 14, (y / size) * 14, 14, 941);
      const rough = Math.round((0.88 + (n - 0.5) * 0.14) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = rough;
      data[idx + 1] = rough;
      data[idx + 2] = rough;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _denimRoughness = tex;
  return _denimRoughness;
}

export function getFabricProfileMaps(profile: FabricProfileId): FabricProfileMaps {
  switch (profile) {
    case 'cotton':
      return {
        normalMap: getSmoothClothNormalMap(),
        roughnessMap: getSmoothClothRoughnessMap(),
        roughness: 0.92,
        metalness: 0.01,
        sheen: 0.22,
        sheenRoughness: 0.74,
        clearcoat: 0.0,
        envMapIntensity: 0.28,
        normalScale: 0.34,
      };
    case 'woven':
      return {
        normalMap: getWovenClothNormalMap(),
        roughnessMap: getWovenClothRoughnessMap(),
        roughness: 0.88,
        metalness: 0.02,
        sheen: 0.28,
        sheenRoughness: 0.68,
        clearcoat: 0.0,
        envMapIntensity: 0.30,
        normalScale: 0.42,
      };
    case 'silk':
      return {
        normalMap: getSilkNormalMap(),
        roughnessMap: getSilkRoughnessMap(),
        roughness: 0.50,
        metalness: 0.06,
        sheen: 0.58,
        sheenRoughness: 0.38,
        clearcoat: 0.06,
        envMapIntensity: 0.46,
        normalScale: 0.24,
      };
    case 'sportswear':
      return {
        normalMap: getSportswearNormalMap(),
        roughnessMap: getSportswearRoughnessMap(),
        roughness: 0.76,
        metalness: 0.03,
        sheen: 0.24,
        sheenRoughness: 0.58,
        clearcoat: 0.0,
        envMapIntensity: 0.34,
        normalScale: 0.30,
      };
    case 'leather':
      return {
        normalMap: getSmoothLeatherNormalMap(),
        roughnessMap: getSmoothLeatherRoughnessMap(),
        roughness: 0.46,
        metalness: 0.08,
        sheen: 0.10,
        sheenRoughness: 0.55,
        clearcoat: 0.18,
        envMapIntensity: 0.52,
        normalScale: 0.34,
      };
    case 'denim':
      return {
        normalMap: getDenimNormalMap(),
        roughnessMap: getDenimRoughnessMap(),
        roughness: 0.89,
        metalness: 0.02,
        sheen: 0.18,
        sheenRoughness: 0.76,
        clearcoat: 0.0,
        envMapIntensity: 0.30,
        normalScale: 0.38,
      };
    case 'metal':
      return {
        normalMap: getSmoothMetalNormalMap(),
        roughnessMap: getSmoothMetalRoughnessMap(),
        roughness: 0.24,
        metalness: 0.88,
        sheen: 0.0,
        sheenRoughness: 0.48,
        clearcoat: 0.28,
        envMapIntensity: 0.92,
        normalScale: 0.22,
      };
    case 'chitin':
      return {
        normalMap: getChitinNormalMap(),
        roughnessMap: getSmoothLeatherRoughnessMap(),
        roughness: 0.22,
        metalness: 0.28,
        sheen: 0.12,
        sheenRoughness: 0.38,
        clearcoat: 0.82,
        envMapIntensity: 0.82,
        normalScale: 0.38,
      };
  }
}

export function createFabricMaterial(options: {
  profile: FabricProfileId;
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  sheenColor?: THREE.ColorRepresentation;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  roughnessOverride?: number;
  metalnessOverride?: number;
  envMapIntensityOverride?: number;
}): THREE.MeshPhysicalMaterial {
  const spec = getFabricProfileMaps(options.profile);
  const baseColor = options.color ?? 0xffffff;
  return new THREE.MeshPhysicalMaterial({
    color: baseColor,
    map: options.map ?? null,
    normalMap: spec.normalMap,
    normalScale: new THREE.Vector2(spec.normalScale, spec.normalScale),
    roughnessMap: spec.roughnessMap,
    roughness: options.roughnessOverride ?? spec.roughness,
    metalness: options.metalnessOverride ?? spec.metalness,
    sheen: spec.sheen,
    sheenRoughness: spec.sheenRoughness,
    sheenColor: new THREE.Color(options.sheenColor ?? (options.map ? 0xdbe2ea : baseColor)),
    clearcoat: spec.clearcoat,
    clearcoatRoughness: options.profile === 'chitin' ? 0.18 : 0.32,
    iridescence: options.profile === 'chitin' ? 0.85 : 0,
    iridescenceIOR: options.profile === 'chitin' ? 1.42 : 1.3,
    anisotropy: options.profile === 'metal' ? 0.72 : 0,
    emissive: new THREE.Color(options.emissive ?? 0x000000),
    emissiveIntensity: options.emissiveIntensity ?? 0,
    envMapIntensity: options.envMapIntensityOverride ?? spec.envMapIntensity,
  });
}

export function createSaffronWaistcoatTexture512(): THREE.CanvasTexture {
  const key = 'saffronWaistcoat512';
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich deep saffron-khadi gradient so orange stays saturated & sculptural (never washed-out plastic)
    const base = ctx.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0, '#CC4A07');
    base.addColorStop(0.32, '#E05209');
    base.addColorStop(0.76, '#CA4706');
    base.addColorStop(1, '#A63704');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    // Non-repeating vertical drape folds & woven slub variations
    for (let i = 0; i < 9; i++) {
      const x = 18 + i * 58 + (hash2D(i, 4, 17) - 0.5) * 14;
      const g = ctx.createLinearGradient(x - 24, 0, x + 24, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(67, 20, 7, 0.16)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 24, 0, 48, 512);
    }

    // Subtle slub weft lines (irregular organic lengths)
    for (let i = 0; i < 420; i++) {
      const sx = hash2D(i, 2, 71) * 512;
      const sy = hash2D(i, 5, 93) * 512;
      const sw = 10 + hash2D(i, 9, 43) * 34;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 214, 165, 0.065)' : 'rgba(67, 20, 7, 0.08)';
      ctx.fillRect(sx, sy, sw, 1.5);
    }

    // Tailored front dart & princess-seam stitching
    ctx.strokeStyle = 'rgba(253, 186, 116, 0.44)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(168, 85);
    ctx.quadraticCurveTo(178, 256, 162, 496);
    ctx.moveTo(344, 85);
    ctx.quadraticCurveTo(334, 256, 350, 496);
    ctx.stroke();
    ctx.setLineDash([]);

    // Center waistcoat overlap placket shadow + golden double topstitch + stitched buttonholes
    ctx.fillStyle = 'rgba(67, 20, 7, 0.22)';
    ctx.fillRect(238, 0, 36, 512);
    ctx.fillStyle = '#D84E06';
    ctx.fillRect(241, 0, 30, 512);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.58)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.8;
    ctx.strokeRect(243, 0, 26, 512);
    ctx.setLineDash([]);

    for (let bh = 0; bh < 4; bh++) {
      const by = 138 + bh * 72;
      ctx.strokeStyle = 'rgba(67, 20, 7, 0.68)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(256, by - 7);
      ctx.lineTo(256, by + 7);
      ctx.stroke();

      // Subtle diagonal fabric tension creases radiating from each waistcoat button
      ctx.strokeStyle = 'rgba(67, 20, 7, 0.14)';
      ctx.lineWidth = 2.2;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(256 + dir * 14, by);
        ctx.quadraticCurveTo(256 + dir * 48, by + 8, 256 + dir * 78, by + 18);
        ctx.stroke();
      }
    }

    // Subtle shoulder & armhole tailored topstitching
    ctx.strokeStyle = 'rgba(253, 186, 116, 0.40)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(96, 12);
    ctx.quadraticCurveTo(132, 92, 118, 178);
    ctx.moveTo(416, 12);
    ctx.quadraticCurveTo(380, 92, 394, 178);
    ctx.stroke();
    ctx.setLineDash([]);

    // Tailored welt chest pocket (left breast) + lower waist pockets
    ctx.fillStyle = 'rgba(67, 20, 7, 0.24)';
    ctx.fillRect(300, 166, 62, 11);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.62)';
    ctx.lineWidth = 2;
    ctx.strokeRect(300, 166, 62, 11);

    for (const px of [144, 306]) {
      ctx.fillStyle = 'rgba(67, 20, 7, 0.20)';
      ctx.fillRect(px, 342, 62, 14);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.44)';
      ctx.strokeRect(px, 342, 62, 14);
    }

    // Woven antique-gold lower vest hem border
    ctx.fillStyle = 'rgba(124, 45, 18, 0.58)';
    ctx.fillRect(0, 482, 512, 30);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.68)';
    ctx.fillRect(0, 482, 512, 4);
    ctx.fillRect(0, 502, 512, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createChitinArmorTexture512(): THREE.CanvasTexture {
  const key = 'chitinArmor512';
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#451A09');
    bg.addColorStop(0.5, '#2E1106');
    bg.addColorStop(1, '#1E0B1A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Organic curved chitin plates with natural micro-speckling + thin bio-circuit veins
    for (let i = 0; i < 240; i++) {
      const px = hash2D(i, 3, 19) * 512;
      const py = hash2D(i, 8, 53) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(163, 230, 53, 0.08)' : 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(px, py, 2 + hash2D(i, 1, 11) * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let y = 52; y < 512; y += 76) {
      ctx.strokeStyle = 'rgba(0,0,0,0.48)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(256, y + 22, 512, y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(163, 230, 53, 0.24)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, y + 6);
      ctx.quadraticCurveTo(256, y + 28, 512, y + 6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(163, 230, 53, 0.24)';
    ctx.fillRect(253, 0, 6, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createCyberSuitTexture512(): THREE.CanvasTexture {
  const key = 'cyberSuit512';
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#3730A3');
    grad.addColorStop(0.55, '#272478');
    grad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Charcoal tactical ballistic side gussets + diagonal shoulder seam
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 92, 512);
    ctx.fillRect(420, 0, 92, 512);

    // Panel stitching & refined cyan fiber piping
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(92, 0);
    ctx.lineTo(92, 512);
    ctx.moveTo(420, 0);
    ctx.lineTo(420, 512);
    ctx.moveTo(160, 0);
    ctx.lineTo(205, 512);
    ctx.moveTo(352, 0);
    ctx.lineTo(307, 512);
    ctx.stroke();

    // Fine stitched seam dashes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(102, 20, 308, 472);
    ctx.setLineDash([]);

    // 5G chest arc lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.lineWidth = 3;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.arc(256, 280, 30 + r * 24, -Math.PI * 0.72, -Math.PI * 0.28);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function getVfxPillarGlowTexture(): THREE.CanvasTexture {
  if (_vfxPillarGlowTex) return _vfxPillarGlowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
    vGrad.addColorStop(0, 'rgba(255,255,255,0)');
    vGrad.addColorStop(0.28, 'rgba(255,255,255,0.45)');
    vGrad.addColorStop(0.75, 'rgba(255,255,255,0.88)');
    vGrad.addColorStop(1, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, 256, 256);

    // Crisp energetic plasma streaks rising upward
    for (let i = 0; i < 42; i++) {
      const sx = hash2D(i, 2, 13) * 256;
      const w = 1.5 + hash2D(i, 5, 29) * 3.5;
      ctx.fillStyle = `rgba(255,255,255,${0.25 + hash2D(i, 7, 43) * 0.45})`;
      ctx.fillRect(sx, 24, w, 210);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  _vfxPillarGlowTex = tex;
  return _vfxPillarGlowTex;
}

export function getVfxRadialGlowTexture(): THREE.CanvasTexture {
  if (_vfxRadialGlowTex) return _vfxRadialGlowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.26, 'rgba(255,255,255,0.82)');
    grad.addColorStop(0.58, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  _vfxRadialGlowTex = tex;
  return _vfxRadialGlowTex;
}

export function getHexBarrierTexture(): THREE.CanvasTexture {
  if (_shieldHexTex) return _shieldHexTex;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 256);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
    grad.addColorStop(0.65, 'rgba(56, 189, 248, 0.22)');
    grad.addColorStop(0.92, 'rgba(125, 211, 252, 0.55)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.32)';
    ctx.lineWidth = 2;
    const r = 28;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let col = -1; col < 15; col++) {
      for (let row = -1; row < 14; row++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 ? dy * 0.5 : 0);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _shieldHexTex = tex;
  return tex;
}

// --- HIGH-RES 512x512 HUMAN FACE / SKIN ALBEDO TEXTURE (Cached, crisp visible dermal pores & organic skin grain) ---
export function createFacialSkinTexture(
  baseHex: string,
  options?: { withStubble?: boolean; cheekFlush?: number; bjpDetailed?: boolean; detailedFace?: boolean }
): THREE.CanvasTexture {
  const key = `faceSkin:${baseHex}:${options?.withStubble ? 1 : 0}:${options?.cheekFlush ?? 0.15}:${options?.bjpDetailed ? 1 : 0}:${options?.detailedFace ?? true ? 1 : 0}`;
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    const isDetailed = options?.detailedFace ?? true;
    const isBjp = Boolean(options?.bjpDetailed);

    // Multi-layered DSLR portrait skin warmth & organic undertone variation (warm dermis + translucent flush)
    for (let i = 0; i < 140; i++) {
      const mx = hash2D(i, 3, 17) * 512;
      const my = hash2D(i, 9, 53) * 512;
      const mr = 10 + hash2D(i, 12, 79) * 22;
      const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
      const tone =
        i % 4 === 0
          ? 'rgba(92, 34, 20, 0.052)'
          : i % 4 === 1
          ? 'rgba(208, 86, 54, 0.056)'
          : i % 4 === 2
          ? 'rgba(255, 224, 198, 0.048)'
          : 'rgba(154, 78, 44, 0.040)';
      mg.addColorStop(0, tone);
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }

    // Crisp 32-bit dermal pores & micro-texture across forehead, nose bridge & cheeks
    for (let i = 0; i < (isDetailed ? 3200 : 1600); i++) {
      const px = hash2D(i, 7, 19) * 512;
      const py = hash2D(i, 13, 41) * 512;
      const inFace = px > 175 && px < 337 && py > 125 && py < 395;
      const sz = i % 6 === 0 ? 2.1 : 1.35;
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(74, 26, 15, ${inFace ? 0.088 : 0.060})`
          : i % 3 === 1
          ? `rgba(255, 228, 206, ${inFace ? 0.058 : 0.040})`
          : `rgba(186, 72, 48, ${inFace ? 0.052 : 0.036})`;
      ctx.fillRect(px, py, sz, sz);
    }

    // Soft forehead & T-zone natural specular warmth inside front face hemisphere (u = 0.36..0.64 -> x = 185..327)
    const foreheadGrad = ctx.createRadialGradient(256, 174, 8, 256, 174, 62);
    foreheadGrad.addColorStop(0, 'rgba(255, 228, 208, 0.16)');
    foreheadGrad.addColorStop(0.65, 'rgba(255, 214, 192, 0.06)');
    foreheadGrad.addColorStop(1, 'rgba(255, 224, 204, 0)');
    ctx.fillStyle = foreheadGrad;
    ctx.fillRect(184, 108, 144, 138);

    // Subtle temporal hollow sculpting near outer brow temples & natural cheek specular highlights
    for (const tx of [196, 316]) {
      const tg = ctx.createRadialGradient(tx, 212, 4, tx, 212, 26);
      tg.addColorStop(0, 'rgba(48, 22, 16, 0.15)');
      tg.addColorStop(1, 'rgba(48, 22, 16, 0)');
      ctx.fillStyle = tg;
      ctx.fillRect(tx - 28, 184, 56, 56);
    }

    // Warm subsurface hemoglobin cheek flush + high cheekbone sheen aligned to UV angles
    const flush = Math.min(0.21, (options?.cheekFlush ?? 0.15) * 1.15);
    for (const cx of [214, 298]) {
      const cg = ctx.createRadialGradient(cx, 282, 5, cx, 282, 40);
      cg.addColorStop(0, `rgba(210, 76, 54, ${flush})`);
      cg.addColorStop(0.58, `rgba(188, 68, 48, ${flush * 0.48})`);
      cg.addColorStop(1, 'rgba(204, 78, 56, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(cx - 42, 240, 84, 84);

      const boneSheen = ctx.createRadialGradient(cx + (cx < 256 ? 4 : -4), 266, 2, cx, 266, 18);
      boneSheen.addColorStop(0, 'rgba(255, 232, 216, 0.12)');
      boneSheen.addColorStop(1, 'rgba(255, 232, 216, 0)');
      ctx.fillStyle = boneSheen;
      ctx.fillRect(cx - 20, 246, 40, 40);
    }

    // Natural soft orbital ambient occlusion & upper-lid crease shadow aligned to eye UVs
    for (const ex of [228, 284]) {
      const eg = ctx.createRadialGradient(ex, 236, 4, ex, 236, isDetailed ? 26 : 22);
      eg.addColorStop(0, isDetailed ? 'rgba(42, 18, 12, 0.16)' : 'rgba(38, 16, 10, 0.12)');
      eg.addColorStop(0.58, isDetailed ? 'rgba(54, 24, 16, 0.07)' : 'rgba(38, 16, 10, 0.05)');
      eg.addColorStop(1, 'rgba(38, 16, 10, 0)');
      ctx.fillStyle = eg;
      ctx.fillRect(ex - 28, 208, 56, 56);

      // Subtle under-eye tear-trough crescent
      ctx.strokeStyle = 'rgba(72, 32, 26, 0.07)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ex, 240, 14, Math.PI * 0.16, Math.PI * 0.84);
      ctx.stroke();
    }

    // Subtle facial structural depth across all human fighters + veteran details for BJP
    if (isDetailed) {
      const faceWarmth = ctx.createRadialGradient(256, 252, 18, 256, 252, 86);
      faceWarmth.addColorStop(0, 'rgba(176, 86, 46, 0.08)');
      faceWarmth.addColorStop(0.7, 'rgba(140, 66, 34, 0.08)');
      faceWarmth.addColorStop(1, 'rgba(140, 66, 34, 0)');
      ctx.fillStyle = faceWarmth;
      ctx.fillRect(180, 160, 152, 190);

      // Soft nasolabial fold & cheek hollow sculpting
      ctx.strokeStyle = isBjp ? 'rgba(62, 22, 12, 0.14)' : 'rgba(62, 22, 12, 0.09)';
      ctx.lineWidth = isBjp ? 2.6 : 2.0;
      ctx.beginPath();
      ctx.moveTo(240, 276);
      ctx.quadraticCurveTo(227, 304, 225, 328);
      ctx.moveTo(272, 276);
      ctx.quadraticCurveTo(285, 304, 287, 328);
      ctx.stroke();

      // Philtrum dimple & subtle mentolabial (lower-lip-to-chin) shadow
      const philtrum = ctx.createLinearGradient(250, 294, 262, 314);
      philtrum.addColorStop(0, 'rgba(56, 22, 14, 0.12)');
      philtrum.addColorStop(0.5, 'rgba(255, 224, 200, 0.08)');
      philtrum.addColorStop(1, 'rgba(56, 22, 14, 0.12)');
      ctx.fillStyle = philtrum;
      ctx.fillRect(250, 296, 12, 18);

      const mento = ctx.createRadialGradient(256, 354, 2, 256, 354, 18);
      mento.addColorStop(0, 'rgba(42, 16, 10, 0.18)');
      mento.addColorStop(1, 'rgba(42, 16, 10, 0)');
      ctx.fillStyle = mento;
      ctx.fillRect(236, 338, 40, 32);

      // Soft hairline temple/forehead follicle feathering for realistic scalp blend
      for (let i = 0; i < 190; i++) {
        const hx = 202 + hash2D(i, 2, 131) * 108;
        const hy = 135 + hash2D(i, 5, 167) * 20;
        ctx.fillStyle = isBjp
          ? i % 2 === 0
            ? 'rgba(203, 213, 225, 0.26)'
            : 'rgba(55, 65, 81, 0.24)'
          : 'rgba(20, 24, 34, 0.20)';
        ctx.fillRect(hx, hy, 1.4, 2.4);
      }
    }

    if (isBjp) {
      // Forehead character lines & glabella furrow lines
      ctx.strokeStyle = 'rgba(72, 28, 14, 0.17)';
      ctx.lineWidth = 1.5;
      for (const fy of [162, 174]) {
        ctx.beginPath();
        ctx.moveTo(222, fy);
        ctx.quadraticCurveTo(256, fy + 2.5, 290, fy);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(251, 198);
      ctx.lineTo(252, 214);
      ctx.moveTo(261, 198);
      ctx.lineTo(260, 214);
      ctx.stroke();

      // Natural salt-and-pepper cheek-to-jawline stubble follicle fade (prevents hard beard edge!)
      for (let i = 0; i < 660; i++) {
        const ang = hash2D(i, 4, 73) * Math.PI;
        const rad = 22 + hash2D(i, 7, 109) * 52;
        const sx = 256 + Math.cos(ang) * rad * 0.98;
        const sy = 314 + Math.sin(ang) * rad * 1.15;
        const nearMouth = Math.abs(sx - 256) < 22 && sy > 318 && sy < 352;
        if (!nearMouth && sy > 316 && sy < 416 && Math.abs(sx - 256) < 66) {
          ctx.fillStyle = i % 3 === 0 ? 'rgba(226, 232, 240, 0.28)' : 'rgba(48, 56, 70, 0.24)';
          ctx.fillRect(sx, sy, 1.4, 2.2);
        }
      }
    }

    // Subtle nose bridge sheen & warm tip flush
    const noseGrad = ctx.createRadialGradient(256, 260, 3, 256, 260, 20);
    noseGrad.addColorStop(0, 'rgba(255, 224, 200, 0.15)');
    noseGrad.addColorStop(1, 'rgba(255, 224, 200, 0)');
    ctx.fillStyle = noseGrad;
    ctx.fillRect(232, 236, 48, 50);

    const noseTipWarmth = ctx.createRadialGradient(256, 282, 2, 256, 282, 14);
    noseTipWarmth.addColorStop(0, 'rgba(196, 82, 58, 0.12)');
    noseTipWarmth.addColorStop(1, 'rgba(196, 82, 58, 0)');
    ctx.fillStyle = noseTipWarmth;
    ctx.fillRect(240, 268, 32, 28);

    // Strictly front-localized sub-chin shadow (never full-width, zero back-of-head wrap!)
    const chinShadow = ctx.createRadialGradient(256, 455, 8, 256, 455, 68);
    chinShadow.addColorStop(0, 'rgba(22, 10, 8, 0.24)');
    chinShadow.addColorStop(0.65, 'rgba(22, 10, 8, 0.11)');
    chinShadow.addColorStop(1, 'rgba(22, 10, 8, 0)');
    ctx.fillStyle = chinShadow;
    ctx.fillRect(184, 385, 144, 127);

    // Light, natural 5-o'clock jaw tint only (no dark mud patch over chin!)
    if (options?.withStubble) {
      const stub = ctx.createRadialGradient(256, 368, 12, 256, 368, 58);
      stub.addColorStop(0, 'rgba(20, 22, 28, 0.08)');
      stub.addColorStop(0.75, 'rgba(20, 22, 28, 0.045)');
      stub.addColorStop(1, 'rgba(20, 22, 28, 0)');
      ctx.fillStyle = stub;
      ctx.fillRect(194, 310, 124, 114);

      ctx.fillStyle = 'rgba(18, 20, 26, 0.12)';
      for (let i = 0; i < 460; i++) {
        const ang = hash2D(i, 3, 61) * Math.PI;
        const rad = 14 + hash2D(i, 5, 83) * 44;
        const sx = 256 + Math.cos(ang) * rad * 0.92;
        const sy = 342 + Math.sin(ang) * rad * 0.85;
        if (sy > 346 && sy < 412 && Math.abs(sx - 256) < 48) {
          ctx.fillRect(sx, sy, 1.2, 1.2);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createDetailedBodySkinTexture(baseHex: string): THREE.CanvasTexture {
  const key = `bodySkin:${baseHex}`;
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Soft natural dermal pigment variation
    for (let i = 0; i < 95; i++) {
      const mx = hash2D(i, 3, 23) * 512;
      const my = hash2D(i, 7, 47) * 512;
      const mr = 10 + hash2D(i, 11, 71) * 20;
      const mg = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
      mg.addColorStop(
        0,
        i % 2 === 0 ? 'rgba(84, 30, 18, 0.055)' : 'rgba(190, 82, 48, 0.045)'
      );
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }

    // Crisp visible skin pore grain & natural vascular warmth
    for (let i = 0; i < 1850; i++) {
      const px = hash2D(i, 4, 17) * 512;
      const py = hash2D(i, 9, 31) * 512;
      const sz = i % 5 === 0 ? 2.6 : 1.7;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(64, 22, 12, 0.095)'
          : i % 3 === 1
          ? 'rgba(255, 224, 200, 0.055)'
          : 'rgba(182, 72, 48, 0.050)';
      ctx.fillRect(px, py, sz, sz);
    }

    // Natural muscular vertical & side-contour tonal depth
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, 'rgba(255, 220, 200, 0.08)');
    grad.addColorStop(0.42, 'rgba(180, 74, 48, 0.05)');
    grad.addColorStop(0.75, 'rgba(0, 0, 0, 0.04)');
    grad.addColorStop(1, 'rgba(30, 12, 8, 0.20)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Soft side-cylinder AO for forearm/neck/hand/finger volume separation
    const sideAO = ctx.createLinearGradient(0, 0, 512, 0);
    sideAO.addColorStop(0, 'rgba(42, 16, 10, 0.14)');
    sideAO.addColorStop(0.5, 'rgba(255, 226, 204, 0.04)');
    sideAO.addColorStop(1, 'rgba(42, 16, 10, 0.14)');
    ctx.fillStyle = sideAO;
    ctx.fillRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createEyeIrisTexture512(irisHex: string): THREE.CanvasTexture {
  const key = `eyeIris:${irisHex}`;
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Natural warm shaded sclera with subtle corner vascular warmth
    const scleraGrad = ctx.createRadialGradient(256, 256, 30, 256, 256, 212);
    scleraGrad.addColorStop(0, '#EFEAE3');
    scleraGrad.addColorStop(0.55, '#E4DDD4');
    scleraGrad.addColorStop(0.84, '#CFC4BC');
    scleraGrad.addColorStop(1, '#B8A89E');
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle delicate scleral capillaries near inner/outer corners
    for (const dir of [-1, 1]) {
      ctx.strokeStyle = 'rgba(190, 86, 82, 0.18)';
      ctx.lineWidth = 1.2;
      for (let v = 0; v < 4; v++) {
        const y0 = 242 + (v - 1.5) * 14;
        ctx.beginPath();
        ctx.moveTo(256 + dir * 102, y0);
        ctx.quadraticCurveTo(256 + dir * 78, y0 + (v % 2 === 0 ? -5 : 5), 256 + dir * 56, 256 + (v - 1.5) * 8);
        ctx.stroke();
      }
    }

    // Subtle upper eyelid ambient occlusion across top edge of sclera
    const topLidAO = ctx.createLinearGradient(0, 148, 0, 242);
    topLidAO.addColorStop(0, 'rgba(28, 16, 16, 0.34)');
    topLidAO.addColorStop(1, 'rgba(28, 16, 16, 0)');
    ctx.fillStyle = topLidAO;
    ctx.fillRect(0, 148, 512, 94);

    // Equirectangular projection fix: scaling X by 0.5 around (256, 256) maps circular iris cleanly onto SphereGeometry
    ctx.save();
    ctx.translate(256, 256);
    ctx.scale(0.5, 1.0);

    const irisRadius = 96;
    const irisGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, irisRadius);
    irisGrad.addColorStop(0, '#020305');
    irisGrad.addColorStop(0.32, '#020305');
    irisGrad.addColorStop(0.38, irisHex);
    irisGrad.addColorStop(0.70, irisHex);
    irisGrad.addColorStop(0.89, '#090D16');
    irisGrad.addColorStop(0.96, 'rgba(12,16,24,0.72)');
    irisGrad.addColorStop(1, 'rgba(7,10,16,0)');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(0, 0, irisRadius, 0, Math.PI * 2);
    ctx.fill();

    // Inner amber/hazel collarette ring around pupil for lifelike eye depth
    ctx.strokeStyle = 'rgba(245, 178, 102, 0.34)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.stroke();

    // Multi-tone radial iris stroma fibers & crypts
    for (let a = 0; a < 54; a++) {
      const ang = (a * Math.PI * 2) / 54 + (hash2D(a, 1, 7) - 0.5) * 0.05;
      ctx.strokeStyle =
        a % 3 === 0
          ? 'rgba(255, 228, 186, 0.32)'
          : a % 3 === 1
          ? 'rgba(255, 255, 255, 0.14)'
          : 'rgba(10, 12, 20, 0.28)';
      ctx.lineWidth = a % 2 === 0 ? 2.0 : 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 35, Math.sin(ang) * 35);
      ctx.lineTo(Math.cos(ang) * (80 + (a % 4) * 2.5), Math.sin(ang) * (80 + (a % 4) * 2.5));
      ctx.stroke();
    }

    // Crisp dual corneal catchlights
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath();
    ctx.arc(-24, -26, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.beginPath();
    ctx.arc(28, 24, 5.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createTailoredClothTexture(
  baseHex: string,
  options?: {
    placket?: boolean;
    stitchHex?: string;
    foldShadow?: number;
    accentStripeHex?: string;
    chestPocket?: boolean;
    trouserCrease?: boolean;
    bjpTailored?: boolean;
    tailoredDrape?: boolean;
  }
): THREE.CanvasTexture {
  const key = `cloth:${baseHex}:${JSON.stringify(options ?? {})}`;
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Organic irregular woven cotton thread slub variation
    for (let i = 0; i < 320; i++) {
      const sx = hash2D(i, 3, 29) * 512;
      const sy = hash2D(i, 7, 59) * 512;
      const sw = 12 + hash2D(i, 11, 83) * 32;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.028)' : 'rgba(255,255,255,0.028)';
      ctx.fillRect(sx, sy, sw, 1.5);
    }

    // Soft tailored garment drape shading (no harsh vertical stripes!)
    const foldAlpha = Math.min(0.042, (options?.foldShadow ?? 0.04) * 0.45);
    for (let i = 0; i < 6; i++) {
      const x = 42 + i * 86 + (hash2D(i, 2, 11) - 0.5) * 18;
      const w = 36 + hash2D(i, 6, 47) * 18;
      const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, `rgba(15, 23, 42, ${foldAlpha})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - w, 0, w * 2, 512);
    }

    // Diagonal natural elbow/knee/hip cloth tension folds & hem double-stitch border
    if (options?.bjpTailored || options?.tailoredDrape) {
      for (const cy of [155, 250, 355, 425]) {
        const fg = ctx.createLinearGradient(120, cy - 12, 392, cy + 16);
        fg.addColorStop(0, 'rgba(0,0,0,0)');
        fg.addColorStop(0.35, 'rgba(15, 23, 42, 0.065)');
        fg.addColorStop(0.52, 'rgba(255, 252, 245, 0.070)');
        fg.addColorStop(0.70, 'rgba(15, 23, 42, 0.055)');
        fg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fg;
        ctx.fillRect(96, cy - 14, 320, 30);
      }
      ctx.strokeStyle = options?.stitchHex || 'rgba(71, 85, 105, 0.32)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 488);
      ctx.lineTo(512, 488);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Center pressed trouser crease highlight & knee shadow band
    if (options?.trouserCrease) {
      const crease = ctx.createLinearGradient(244, 0, 268, 0);
      crease.addColorStop(0, 'rgba(0,0,0,0)');
      crease.addColorStop(0.5, 'rgba(255,255,255,0.10)');
      crease.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = crease;
      ctx.fillRect(244, 0, 24, 512);

      for (const ky of [240, 266]) {
        const kg = ctx.createLinearGradient(0, ky - 14, 0, ky + 14);
        kg.addColorStop(0, 'rgba(0,0,0,0)');
        kg.addColorStop(0.5, 'rgba(15,23,42,0.08)');
        kg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = kg;
        ctx.fillRect(100, ky - 14, 312, 28);
      }
    }

    // Shoulder-to-hem gradient AO so garments clearly separate layers
    const hemGrad = ctx.createLinearGradient(0, 0, 0, 512);
    hemGrad.addColorStop(0, 'rgba(15,23,42,0.14)');
    hemGrad.addColorStop(0.22, 'rgba(255,255,255,0.03)');
    hemGrad.addColorStop(0.76, 'rgba(0,0,0,0.02)');
    hemGrad.addColorStop(1, 'rgba(15,23,42,0.24)');
    ctx.fillStyle = hemGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Tailored vertical side seam topstitching
    ctx.strokeStyle = options?.stitchHex || 'rgba(15,23,42,0.22)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(124, 0);
    ctx.lineTo(124, 512);
    ctx.moveTo(388, 0);
    ctx.lineTo(388, 512);
    ctx.stroke();
    ctx.setLineDash([]);

    if (options?.accentStripeHex) {
      ctx.fillStyle = options.accentStripeHex;
      ctx.fillRect(0, 468, 512, 16);
    }

    if (options?.chestPocket) {
      ctx.fillStyle = 'rgba(15,23,42,0.09)';
      ctx.fillRect(300, 152, 54, 58);
      ctx.strokeStyle = options?.stitchHex || 'rgba(30,41,59,0.34)';
      ctx.lineWidth = 2;
      ctx.strokeRect(300, 152, 54, 58);
      ctx.fillStyle = 'rgba(15,23,42,0.14)';
      ctx.fillRect(300, 152, 54, 10);
    }

    if (options?.placket) {
      ctx.fillStyle = 'rgba(15,23,42,0.11)';
      ctx.fillRect(241, 0, 30, 512);
      ctx.strokeStyle = options?.stitchHex || 'rgba(30,41,59,0.32)';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.strokeRect(243, 0, 26, 512);
      ctx.setLineDash([]);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createTailoredDenimTexture512(): THREE.CanvasTexture {
  const key = 'tailoredDenim512';
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#193157';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle organic indigo twill streaks
    for (let i = 0; i < 320; i++) {
      const sx = hash2D(i, 4, 17) * 512;
      const sy = hash2D(i, 9, 43) * 512;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(191, 219, 254, 0.05)' : 'rgba(8, 15, 32, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 24, sy + 24);
      ctx.stroke();
    }

    // Washed thigh center fade & inseam/outseam depth
    const wash = ctx.createLinearGradient(0, 0, 512, 0);
    wash.addColorStop(0, 'rgba(8, 15, 32, 0.36)');
    wash.addColorStop(0.5, 'rgba(147, 197, 253, 0.20)');
    wash.addColorStop(1, 'rgba(8, 15, 32, 0.36)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 512, 512);

    // Horizontal thigh/knee whisker creases
    for (const ky of [118, 138, 232, 254, 278]) {
      ctx.strokeStyle = 'rgba(219, 234, 254, 0.11)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(148, ky);
      ctx.quadraticCurveTo(256, ky + 8, 364, ky);
      ctx.stroke();
    }

    // Copper-gold denim topstitching outseams & hem turnover stitch
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.72)';
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(28, 512);
    ctx.moveTo(484, 0);
    ctx.lineTo(484, 512);
    ctx.moveTo(0, 488);
    ctx.lineTo(512, 488);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createPinstripeJerseyTexture512(): THREE.CanvasTexture {
  const key = 'pinstripeJersey512';
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Natural athletic off-white knit (prevents overexposed highlights!)
    const base = ctx.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0, '#C8D1DC');
    base.addColorStop(0.5, '#D2DAE4');
    base.addColorStop(1, '#BCC6D4');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    for (let x = 0; x < 512; x += 48) {
      const g = ctx.createLinearGradient(x - 16, 0, x + 16, 0);
      g.addColorStop(0, 'rgba(15, 23, 42, 0)');
      g.addColorStop(0.5, 'rgba(15, 23, 42, 0.09)');
      g.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 16, 0, 32, 512);
    }

    // Crisp navy athletic pinstripes
    ctx.fillStyle = '#1E293B';
    for (let x = 16; x < 512; x += 32) {
      ctx.fillRect(x, 0, 3.5, 512);
    }

    // Center tailored button placket with realistic stitched buttons
    ctx.fillStyle = '#C4CEDB';
    ctx.fillRect(243, 0, 26, 512);
    ctx.strokeStyle = '#334155';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeRect(245, 0, 22, 512);
    ctx.setLineDash([]);
    for (let by = 180; by <= 440; by += 68) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(256, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp classic baseball script placed right over chest sternum (cleanly below V-neck piping)
    ctx.save();
    ctx.translate(256, 268);
    ctx.rotate(-0.05);
    ctx.font = 'italic bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#D7DFEA';
    ctx.strokeText('Crazy01', 0, 0);
    ctx.fillStyle = '#0F172A';
    ctx.fillText('Crazy01', 0, 0);
    ctx.restore();

    // Lower navy & gold jersey hem trim stripe
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 488, 512, 10);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(0, 498, 512, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createPlaidShirtTexture512(): THREE.CanvasTexture {
  const key = 'plaidShirt512';
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#646C66';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = 'rgba(218, 224, 232, 0.34)';
    for (let i = 0; i < 512; i += 64) {
      ctx.fillRect(0, i + 12, 512, 10);
      ctx.fillRect(i + 12, 0, 10, 512);
    }
    ctx.fillStyle = 'rgba(241, 245, 249, 0.42)';
    for (let i = 0; i < 512; i += 64) {
      ctx.fillRect(0, i + 34, 512, 3);
      ctx.fillRect(i + 34, 0, 3, 512);
    }
    ctx.fillStyle = 'rgba(17, 24, 30, 0.50)';
    for (let i = 0; i < 512; i += 64) {
      ctx.fillRect(0, i + 50, 512, 5);
      ctx.fillRect(i + 50, 0, 5, 512);
    }

    // Center button placket + soft cloth folds
    const foldGrad = ctx.createLinearGradient(0, 0, 512, 0);
    foldGrad.addColorStop(0, 'rgba(0,0,0,0.18)');
    foldGrad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    foldGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeRect(243, 0, 26, 512);
    ctx.setLineDash([]);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createCheckeredScarfTexture512(): THREE.CanvasTexture {
  const key = 'checkeredScarf512';
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich woven winter-muffler tartan rather than harsh flat squares
    ctx.fillStyle = '#881313';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#1E293B';
    for (let y = 0; y < 512; y += 64) {
      ctx.fillRect(0, y + 10, 512, 24);
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    for (let x = 0; x < 512; x += 64) {
      ctx.fillRect(x + 10, 0, 24, 512);
    }
    // Fine woven gold & slate cross-threads
    ctx.fillStyle = 'rgba(248, 250, 252, 0.24)';
    for (let i = 0; i < 512; i += 64) {
      ctx.fillRect(0, i + 44, 512, 3);
      ctx.fillRect(i + 44, 0, 3, 512);
    }
    // Wool fiber grain streaks
    for (let i = 0; i < 260; i++) {
      const fx = hash2D(i, 2, 31) * 512;
      const fy = hash2D(i, 6, 67) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(fx, fy, 18, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = 4;
  _canvasTexCache.set(key, tex);
  return tex;
}

// --- HIGH-RES 512x512 TAILORED STORE SUIT & BUNDLE TEXTURES ---

export function createStrikerGiTexture512(
  primaryHex = '#F1F5F9',
  secondaryHex = '#DC2626',
  accentHex = '#F59E0B'
): THREE.CanvasTexture {
  const key = `strikerGi512:${primaryHex}:${secondaryHex}:${accentHex}`;
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = ctx.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0, primaryHex);
    base.addColorStop(0.6, '#E2E8F0');
    base.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    // Heavyweight sashiko diamond gi weave texture
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.lineWidth = 1.1;
    for (let y = 0; y < 512; y += 16) {
      for (let x = 0; x < 512; x += 16) {
        ctx.strokeRect(x + 2, y + 2, 12, 12);
      }
    }

    // Overlapped martial Gi kimono V-wrap shadow & stitched chest placket
    const wrapGrad = ctx.createLinearGradient(165, 20, 345, 340);
    wrapGrad.addColorStop(0, 'rgba(15,23,42,0.16)');
    wrapGrad.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    wrapGrad.addColorStop(1, 'rgba(15,23,42,0.14)');
    ctx.fillStyle = wrapGrad;
    ctx.fillRect(150, 0, 212, 390);

    // Crisp martial lapel band trim
    ctx.strokeStyle = secondaryHex;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(164, 0);
    ctx.lineTo(278, 340);
    ctx.moveTo(348, 0);
    ctx.lineTo(234, 340);
    ctx.stroke();

    // Embroidered Akhada gold chest crest
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(336, 176, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = secondaryHex;
    ctx.beginPath();
    ctx.arc(336, 176, 12, 0, Math.PI * 2);
    ctx.fill();

    // Double-stitched lower gi hem & tension creases
    ctx.fillStyle = 'rgba(15,23,42,0.18)';
    ctx.fillRect(0, 480, 512, 32);
    ctx.strokeStyle = secondaryHex;
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 482, 512, 26);
    ctx.setLineDash([]);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createStreetBomberTexture512(
  primaryHex = '#1E293B',
  secondaryHex = '#0F172A',
  accentHex = '#38BDF8'
): THREE.CanvasTexture {
  const key = `streetBomber512:${primaryHex}:${secondaryHex}:${accentHex}`;
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, primaryHex);
    grad.addColorStop(0.5, '#273549');
    grad.addColorStop(1, secondaryHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Tactical quilted diagonal chevron baffles across chest & flanks
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.lineWidth = 3;
    for (let y = 70; y < 440; y += 52) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + 26);
      ctx.lineTo(512, y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y + 4);
      ctx.lineTo(256, y + 30);
      ctx.lineTo(512, y + 4);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.lineWidth = 3;
    }

    // Matte ballistic side gusset panels
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(0, 0, 88, 512);
    ctx.fillRect(424, 0, 88, 512);

    // Metallic silver center zipper track + accent piping
    ctx.fillStyle = '#0B1120';
    ctx.fillRect(244, 0, 24, 512);
    ctx.fillStyle = '#CBD5E1';
    for (let zy = 14; zy < 498; zy += 10) {
      ctx.fillRect(251, zy, 10, 4);
    }
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(240, 0);
    ctx.lineTo(240, 512);
    ctx.moveTo(272, 0);
    ctx.lineTo(272, 512);
    ctx.stroke();

    // Ribbed athletic waistband stripes
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(0, 466, 512, 46);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 478, 512, 5);
    ctx.fillRect(0, 492, 512, 5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createRoyalSherwaniTexture512(
  primaryHex = '#7F1D1D',
  secondaryHex = '#450A0A',
  accentHex = '#FACC15'
): THREE.CanvasTexture {
  const key = `royalSherwani512:${primaryHex}:${secondaryHex}:${accentHex}`;
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = ctx.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0, primaryHex);
    base.addColorStop(0.55, '#681414');
    base.addColorStop(1, secondaryHex);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle royal zari jacquard floral diamond brocade pattern
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.lineWidth = 1.6;
    for (let y = 32; y < 480; y += 48) {
      for (let x = 32; x < 480; x += 48) {
        const ox = (y / 48) % 2 === 0 ? 0 : 24;
        ctx.beginPath();
        ctx.moveTo(x + ox, y - 14);
        ctx.lineTo(x + ox + 12, y);
        ctx.lineTo(x + ox, y + 14);
        ctx.lineTo(x + ox - 12, y);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
        ctx.beginPath();
        ctx.arc(x + ox, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Center embroidered royal placket & gold filigree framing
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(236, 0, 40, 512);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(237, 0, 38, 512);

    // Ornate gold cuff/hem zari border
    ctx.fillStyle = secondaryHex;
    ctx.fillRect(0, 464, 512, 48);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 464, 512, 5);
    ctx.fillRect(0, 498, 512, 4);
    for (let x = 16; x < 512; x += 32) {
      ctx.beginPath();
      ctx.arc(x, 483, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createCyberDangalTexture512(
  primaryHex = '#0F172A',
  secondaryHex = '#1E1B4B',
  accentHex = '#22D3EE'
): THREE.CanvasTexture {
  const key = `cyberDangal512:${primaryHex}:${secondaryHex}:${accentHex}`;
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#1E293B');
    grad.addColorStop(0.5, primaryHex);
    grad.addColorStop(1, secondaryHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Hexagonal carbon-titanium nano-weave micro grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1.4;
    const r = 14;
    for (let row = 0; row < 32; row++) {
      for (let col = 0; col < 24; col++) {
        const cx = col * r * 1.65;
        const cy = row * r * 1.5 + (col % 2 ? r * 0.75 : 0);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k;
          const px = cx + Math.cos(a) * r * 0.65;
          const py = cy + Math.sin(a) * r * 0.65;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }

    // Precision armored chest plate seams & illuminated cyan conduits
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(118, 0);
    ctx.lineTo(186, 260);
    ctx.lineTo(164, 512);
    ctx.moveTo(394, 0);
    ctx.lineTo(326, 260);
    ctx.lineTo(348, 512);
    ctx.stroke();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(124, 0);
    ctx.lineTo(190, 260);
    ctx.lineTo(168, 512);
    ctx.moveTo(388, 0);
    ctx.lineTo(322, 260);
    ctx.lineTo(344, 512);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  _canvasTexCache.set(key, tex);
  return tex;
}

// --- DSLR GRADIENT ("INGREDIENT") LIGHTING STUDIO & ARENA ATMOSPHERE TEXTURES ---

export function createDSLRStudioGradientTexture(): THREE.CanvasTexture {
  const key = 'dslrStudioGradient1024_v2';
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const vGrad = ctx.createLinearGradient(0, 0, 0, 512);
    vGrad.addColorStop(0, '#04070F');
    vGrad.addColorStop(0.32, '#0B1325');
    vGrad.addColorStop(0.50, '#1B2B4B');
    vGrad.addColorStop(0.66, '#141E36');
    vGrad.addColorStop(1, '#060911');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, 1024, 512);

    // Rich equatorial DSLR key backlight directly behind the preview camera sightline
    const keyGlow = ctx.createRadialGradient(512, 256, 16, 512, 256, 260);
    keyGlow.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
    keyGlow.addColorStop(0.38, 'rgba(56, 189, 248, 0.18)');
    keyGlow.addColorStop(0.76, 'rgba(30, 58, 138, 0.10)');
    keyGlow.addColorStop(1, 'rgba(11, 19, 37, 0)');
    ctx.fillStyle = keyGlow;
    ctx.fillRect(0, 0, 1024, 512);

    // Asymmetric cyan & warm tungsten side-rim backdrop depth
    const leftRim = ctx.createRadialGradient(340, 248, 12, 340, 248, 190);
    leftRim.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
    leftRim.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = leftRim;
    ctx.fillRect(0, 0, 620, 512);

    const rightRim = ctx.createRadialGradient(684, 256, 12, 684, 256, 190);
    rightRim.addColorStop(0, 'rgba(249, 115, 22, 0.17)');
    rightRim.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rightRim;
    ctx.fillRect(420, 0, 604, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createDSLRPedestalGradientTexture(): THREE.CanvasTexture {
  const key = 'dslrPedestalFloor512';
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rad = ctx.createRadialGradient(256, 256, 16, 256, 256, 256);
    rad.addColorStop(0, '#2B3654');
    rad.addColorStop(0.55, '#19223A');
    rad.addColorStop(0.88, '#0E1426');
    rad.addColorStop(1, '#090D19');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 512, 512);

    // Brushed radial studio platform concentric rings
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 2;
    for (let r = 64; r <= 236; r += 44) {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  _canvasTexCache.set(key, tex);
  return tex;
}

export function createArenaSkyGradientTexture(stageId: string): THREE.CanvasTexture {
  const key = `arenaSky:${stageId}`;
  const cached = _canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const topHex = stageId === 'sansad' ? '#120C22' : stageId === 'chowk' ? '#091124' : '#08140E';
    const midHex = stageId === 'sansad' ? '#2A1B3D' : stageId === 'chowk' ? '#152544' : '#122A1E';
    const glowHex =
      stageId === 'sansad'
        ? 'rgba(245, 158, 11, 0.24)'
        : stageId === 'chowk'
        ? 'rgba(56, 189, 248, 0.22)'
        : 'rgba(132, 204, 22, 0.20)';

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.48, midHex);
    grad.addColorStop(0.76, '#141B2D');
    grad.addColorStop(1, '#070A12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    const halo = ctx.createRadialGradient(512, 280, 24, 512, 280, 400);
    halo.addColorStop(0, glowHex);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 1024, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  _canvasTexCache.set(key, tex);
  return tex;
}
