import * as THREE from 'three';
import {
  loadCharacterGLTFIfPresent,
  type LoadedGLTFCharacter,
} from './characterAssets';
import {
  buildCosmeticAccessoryMesh,
  buildCosmeticGloveOverlay,
  buildCosmeticHairMesh,
  buildCosmeticShoesMesh,
  buildRealisticBlueScooty,
  buildRealisticYellowChair,
  buildSculptedCollarWingGeometry,
  createDirtyShirtTexture,
  createJerseySleeveNumberTexture,
} from './characterSculpt';
import {
  buildAnatomicalHand,
  buildDetailedFootwear,
  buildDetailedHumanHead,
  createContinuousArmSkinnedGeometry,
  createContinuousLegSkinnedGeometry,
  createNeckSkinGeometry,
  createPelvisCrotchSaddleGeometry,
  createTailoredGarmentTorsoGeometry,
  getFighterProportions,
  sanitizeGeometryNormals,
} from './humanoidBuilder';
import {
  createCheckeredScarfTexture512,
  createChitinArmorTexture512,
  createCyberDangalTexture512,
  createCyberSuitTexture512,
  createDetailedBodySkinTexture,
  createFabricMaterial,
  createPinstripeJerseyTexture512,
  createPlaidShirtTexture512,
  createRoyalSherwaniTexture512,
  createSaffronWaistcoatTexture512,
  createStreetBomberTexture512,
  createStrikerGiTexture512,
  createTailoredClothTexture,
  createTailoredDenimTexture512,
  getChitinNormalMap,
  getHexBarrierTexture,
  getSmoothClothNormalMap,
  getSmoothLeatherNormalMap,
  getSmoothLeatherRoughnessMap,
  getSmoothMetalNormalMap,
  getSmoothMetalRoughnessMap,
  getSmoothSkinNormalMap,
  getSmoothSkinRoughnessMap,
  getVfxPillarGlowTexture,
  getVfxRadialGlowTexture,
} from './humanoidTextures';
import type { FighterCustomization } from './progressionTypes';
import { getFighterProfile } from './roster';
import { getStoreItem } from './storeCatalog';
import type { FighterActionState, FighterEntity, PartyId } from './types';

export interface FighterSkeletonBones {
  pelvis: THREE.Bone;
  spine: THREE.Bone;
  chest: THREE.Bone;
  neck: THREE.Bone;
  head: THREE.Bone;
  lClavicle: THREE.Bone;
  lShoulder: THREE.Bone;
  lElbow: THREE.Bone;
  lWrist: THREE.Bone;
  rClavicle: THREE.Bone;
  rShoulder: THREE.Bone;
  rElbow: THREE.Bone;
  rWrist: THREE.Bone;
  lHip: THREE.Bone;
  lKnee: THREE.Bone;
  lAnkle: THREE.Bone;
  rHip: THREE.Bone;
  rKnee: THREE.Bone;
  rAnkle: THREE.Bone;
}

export interface Fighter3DRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  bones: FighterSkeletonBones;
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  activeClipName: string;
  victoryClipName: string;
  gltfRig: {
    loaded: LoadedGLTFCharacter;
    mixer: THREE.AnimationMixer;
    actions: Record<string, THREE.AnimationAction>;
    activeClipName: string;
  } | null;
  specialVfxColors: { primary: number; accent: number };
  lBrow: THREE.Object3D | null;
  rBrow: THREE.Object3D | null;
  lLid: THREE.Object3D | null;
  rLid: THREE.Object3D | null;
  mouthOrLowerBeak: THREE.Object3D | null;
  lChargeOrb: THREE.Object3D | null;
  rChargeOrb: THREE.Object3D | null;
  specialFootAura: THREE.Object3D | null;
  stageProp: THREE.Group | null;
  stagePropHomeX: number;
  shieldMesh: THREE.Mesh;
  auraRing: THREE.Mesh;
  auraInnerRing: THREE.Mesh;
  specialPillar: THREE.Mesh;
  specialGlowDisc: THREE.Mesh;
  specialWaveRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  specialParts: THREE.Object3D[];
  materialsToFlash: THREE.MeshStandardMaterial[];
  baseEmissives: THREE.Color[];
  partyId: PartyId;
}

const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();

function makeMat(
  color: number | string,
  roughness = 0.62,
  metalness = 0.04,
  emissive: number | string = 0x000000,
  emissiveIntensity = 0,
  map?: THREE.Texture,
  opts?: {
    normalMap?: THREE.Texture;
    normalScale?: number;
    roughnessMap?: THREE.Texture;
    anisotropy?: number;
    clearcoat?: number;
    sheen?: number;
    sheenColor?: number;
    envMapIntensity?: number;
  }
): THREE.MeshPhysicalMaterial {
  const isMetal = metalness > 0.5;
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
    map: map ?? null,
    normalMap: opts?.normalMap ?? null,
    normalScale: opts?.normalScale
      ? new THREE.Vector2(opts.normalScale, opts.normalScale)
      : new THREE.Vector2(0.22, 0.22),
    roughnessMap: opts?.roughnessMap ?? null,
    anisotropy: opts?.anisotropy ?? (isMetal ? 0.65 : 0),
    clearcoat: opts?.clearcoat ?? 0,
    sheen: opts?.sheen ?? 0,
    sheenColor: new THREE.Color(opts?.sheenColor ?? color),
    envMapIntensity: opts?.envMapIntensity ?? (isMetal ? 1.1 : 0.52),
  });
}

// --- SKELETAL ANIMATION CLIP BUILDERS ---
function makeQuatTrack(
  boneName: string,
  times: number[],
  eulers: [number, number, number][]
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  for (const [rx, ry, rz] of eulers) {
    _tmpEuler.set(rx, ry, rz, 'XYZ');
    _tmpQuat.setFromEuler(_tmpEuler);
    values.push(_tmpQuat.x, _tmpQuat.y, _tmpQuat.z, _tmpQuat.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

function makePosTrack(
  boneName: string,
  times: number[],
  positions: [number, number, number][]
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  for (const [px, py, pz] of positions) {
    values.push(px, py, pz);
  }
  return new THREE.VectorKeyframeTrack(
    `${boneName}.position`,
    times,
    values,
    times.length >= 2 ? THREE.InterpolateSmooth : THREE.InterpolateLinear
  );
}

interface PoseFrame {
  pelvisY?: number;
  pelvisRot?: [number, number, number];
  spine?: [number, number, number];
  chest?: [number, number, number];
  neck?: [number, number, number];
  head?: [number, number, number];
  lClavicle?: [number, number, number];
  lShoulder?: [number, number, number];
  lElbow?: [number, number, number];
  lWrist?: [number, number, number];
  rClavicle?: [number, number, number];
  rShoulder?: [number, number, number];
  rElbow?: [number, number, number];
  rWrist?: [number, number, number];
  lHip?: [number, number, number];
  lKnee?: [number, number, number];
  lAnkle?: [number, number, number];
  rHip?: [number, number, number];
  rKnee?: [number, number, number];
  rAnkle?: [number, number, number];
}

function catmullScalar(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function samplePoseSpline(
  frames: PoseFrame[],
  times: number[],
  loop: boolean,
  subSteps = 3
): { times: number[]; frames: PoseFrame[] } {
  if (frames.length < 2 || subSteps <= 1) {
    return { times, frames };
  }
  const n = frames.length;
  const getVec = (idx: number, key: Exclude<keyof PoseFrame, 'pelvisY'>): [number, number, number] => {
    let resolved = idx;
    if (loop && n >= 3) {
      if (idx < 0) resolved = n - 2;
      else if (idx >= n) resolved = 1;
    } else {
      resolved = Math.max(0, Math.min(n - 1, idx));
    }
    return frames[resolved][key] ?? [0, 0, 0];
  };
  const getY = (idx: number): number => {
    let resolved = idx;
    if (loop && n >= 3) {
      if (idx < 0) resolved = n - 2;
      else if (idx >= n) resolved = 1;
    } else {
      resolved = Math.max(0, Math.min(n - 1, idx));
    }
    return frames[resolved].pelvisY ?? 0;
  };

  const vecKeys: Exclude<keyof PoseFrame, 'pelvisY'>[] = [
    'pelvisRot',
    'spine',
    'chest',
    'neck',
    'head',
    'lClavicle',
    'lShoulder',
    'lElbow',
    'lWrist',
    'rClavicle',
    'rShoulder',
    'rElbow',
    'rWrist',
    'lHip',
    'lKnee',
    'lAnkle',
    'rHip',
    'rKnee',
    'rAnkle',
  ];

  const outTimes: number[] = [];
  const outFrames: PoseFrame[] = [];

  for (let i = 0; i < n - 1; i++) {
    const t0 = times[i];
    const t1 = times[i + 1];
    const steps = i === n - 2 ? subSteps + 1 : subSteps;
    for (let s = 0; s < steps; s++) {
      const u = i === n - 2 ? s / subSteps : s / subSteps;
      outTimes.push(t0 + (t1 - t0) * u);
      const sampled: PoseFrame = {
        pelvisY: catmullScalar(getY(i - 1), getY(i), getY(i + 1), getY(i + 2), u),
      };
      for (const key of vecKeys) {
        const p0 = getVec(i - 1, key);
        const p1 = getVec(i, key);
        const p2 = getVec(i + 1, key);
        const p3 = getVec(i + 2, key);
        sampled[key] = [
          catmullScalar(p0[0], p1[0], p2[0], p3[0], u),
          catmullScalar(p0[1], p1[1], p2[1], p3[1], u),
          catmullScalar(p0[2], p1[2], p2[2], p3[2], u),
        ];
      }
      outFrames.push(sampled);
    }
  }

  return { times: outTimes, frames: outFrames };
}

function buildClipFromKeyframes(
  name: string,
  times: number[],
  frames: PoseFrame[],
  basePelvisY: number,
  options?: { loop?: boolean; subSteps?: number }
): THREE.AnimationClip {
  const sampled = samplePoseSpline(
    frames,
    times,
    options?.loop ?? true,
    options?.subSteps ?? 3
  );
  const sTimes = sampled.times;
  const sFrames = sampled.frames;
  const z: [number, number, number] = [0, 0, 0];
  const tracks: THREE.KeyframeTrack[] = [
    makePosTrack(
      'pelvis',
      sTimes,
      sFrames.map((f) => [0, basePelvisY + (f.pelvisY ?? 0), 0])
    ),
    makeQuatTrack('pelvis', sTimes, sFrames.map((f) => f.pelvisRot ?? z)),
    makeQuatTrack('spine', sTimes, sFrames.map((f) => f.spine ?? z)),
    makeQuatTrack('chest', sTimes, sFrames.map((f) => f.chest ?? z)),
    makeQuatTrack('neck', sTimes, sFrames.map((f) => f.neck ?? z)),
    makeQuatTrack('head', sTimes, sFrames.map((f) => f.head ?? z)),
    makeQuatTrack('lClavicle', sTimes, sFrames.map((f) => f.lClavicle ?? z)),
    makeQuatTrack('lShoulder', sTimes, sFrames.map((f) => f.lShoulder ?? z)),
    makeQuatTrack('lElbow', sTimes, sFrames.map((f) => f.lElbow ?? z)),
    makeQuatTrack('lWrist', sTimes, sFrames.map((f) => f.lWrist ?? z)),
    makeQuatTrack('rClavicle', sTimes, sFrames.map((f) => f.rClavicle ?? z)),
    makeQuatTrack('rShoulder', sTimes, sFrames.map((f) => f.rShoulder ?? z)),
    makeQuatTrack('rElbow', sTimes, sFrames.map((f) => f.rElbow ?? z)),
    makeQuatTrack('rWrist', sTimes, sFrames.map((f) => f.rWrist ?? z)),
    makeQuatTrack('lHip', sTimes, sFrames.map((f) => f.lHip ?? z)),
    makeQuatTrack('lKnee', sTimes, sFrames.map((f) => f.lKnee ?? z)),
    makeQuatTrack('lAnkle', sTimes, sFrames.map((f) => f.lAnkle ?? z)),
    makeQuatTrack('rHip', sTimes, sFrames.map((f) => f.rHip ?? z)),
    makeQuatTrack('rKnee', sTimes, sFrames.map((f) => f.rKnee ?? z)),
    makeQuatTrack('rAnkle', sTimes, sFrames.map((f) => f.rAnkle ?? z)),
  ];
  const clip = new THREE.AnimationClip(name, sTimes[sTimes.length - 1], tracks);
  clip.optimize();
  return clip;
}

function createCharacterClips(
  partyId: PartyId,
  basePelvisY: number
): Record<string, THREE.AnimationClip> {
  const isPangu = partyId === 'pangu';
  const isDirty = partyId === 'tattiman';
  const isSukha = partyId === 'sukhaman';
  const isDoubleFire = partyId === 'doublefire';

  // 1. IDLE (Balanced athletic boxing/akhada guard, natural weight shift & breathing rhythm)
  const idleFrames: PoseFrame[] = isPangu
    ? [
        { pelvisY: 0, pelvisRot: [0, 0.20, 0], spine: [0.03, 0.06, 0], chest: [0.02, 0.08, 0], neck: [-0.01, -0.06, 0], head: [0.02, -0.15, 0], lClavicle: [0, 0, 0.06], rClavicle: [0, 0, -0.06], lShoulder: [-0.42, 0.14, -0.28], lElbow: [-1.14, 0, 0.18], rShoulder: [-0.56, -0.14, 0.28], rElbow: [-1.20, 0, -0.18], lHip: [-0.16, 0.08, -0.10], lKnee: [0.28, 0, 0], lAnkle: [-0.10, 0, 0], rHip: [0.05, -0.08, 0.10], rKnee: [0.20, 0, 0], rAnkle: [-0.12, 0, 0] },
        { pelvisY: -0.032, pelvisRot: [0, 0.14, 0.02], spine: [0.05, -0.03, -0.01], chest: [0.04, -0.03, 0], neck: [-0.02, 0, 0], head: [0.02, -0.10, 0], lClavicle: [0.02, 0, 0.08], rClavicle: [0.02, 0, -0.08], lShoulder: [-0.52, 0.16, -0.30], lElbow: [-1.22, 0, 0.20], rShoulder: [-0.46, -0.12, 0.28], rElbow: [-1.08, 0, -0.18], lHip: [-0.22, 0.08, -0.10], lKnee: [0.38, 0, 0], lAnkle: [-0.14, 0, 0], rHip: [0.01, -0.08, 0.10], rKnee: [0.30, 0, 0], rAnkle: [-0.14, 0, 0] },
        { pelvisY: 0.012, pelvisRot: [0, 0.22, -0.02], spine: [-0.01, -0.06, 0.01], chest: [-0.01, -0.05, 0], neck: [0, 0.04, 0], head: [0.01, -0.10, 0], lClavicle: [-0.02, 0, 0.05], rClavicle: [-0.02, 0, -0.05], lShoulder: [-0.38, 0.14, -0.26], lElbow: [-1.08, 0, 0.17], rShoulder: [-0.60, -0.16, 0.30], rElbow: [-1.24, 0, -0.20], lHip: [-0.12, 0.08, -0.10], lKnee: [0.22, 0, 0], lAnkle: [-0.08, 0, 0], rHip: [0.07, -0.08, 0.10], rKnee: [0.18, 0, 0], rAnkle: [-0.10, 0, 0] },
        { pelvisY: -0.024, pelvisRot: [0, 0.16, 0.01], spine: [0.04, 0.04, 0], chest: [0.03, 0.04, 0], neck: [-0.01, -0.04, 0], head: [0.02, -0.14, 0], lClavicle: [0.01, 0, 0.07], rClavicle: [0.01, 0, -0.07], lShoulder: [-0.48, 0.14, -0.29], lElbow: [-1.18, 0, 0.18], rShoulder: [-0.50, -0.14, 0.28], rElbow: [-1.14, 0, -0.18], lHip: [-0.20, 0.08, -0.10], lKnee: [0.34, 0, 0], lAnkle: [-0.12, 0, 0], rHip: [0.03, -0.08, 0.10], rKnee: [0.27, 0, 0], rAnkle: [-0.12, 0, 0] },
        { pelvisY: 0, pelvisRot: [0, 0.20, 0], spine: [0.03, 0.06, 0], chest: [0.02, 0.08, 0], neck: [-0.01, -0.06, 0], head: [0.02, -0.15, 0], lClavicle: [0, 0, 0.06], rClavicle: [0, 0, -0.06], lShoulder: [-0.42, 0.14, -0.28], lElbow: [-1.14, 0, 0.18], rShoulder: [-0.56, -0.14, 0.28], rElbow: [-1.20, 0, -0.18], lHip: [-0.16, 0.08, -0.10], lKnee: [0.28, 0, 0], lAnkle: [-0.10, 0, 0], rHip: [0.05, -0.08, 0.10], rKnee: [0.20, 0, 0], rAnkle: [-0.12, 0, 0] },
      ]
    : isSukha
    ? [
        { pelvisY: 0, pelvisRot: [0, 0.18, 0], spine: [0.04, 0.06, 0], chest: [0.03, 0.06, 0], head: [-0.02, -0.16, 0.02], lClavicle: [0, 0, 0.06], rClavicle: [0, 0, -0.04], lShoulder: [-0.44, 0.12, -0.26], lElbow: [-1.16, 0, 0.16], rShoulder: [-0.82, -0.14, 0.18], rElbow: [-1.34, 0, -0.10], rWrist: [-0.12, 0.14, 0], lHip: [-0.16, 0.08, -0.09], lKnee: [0.28, 0, 0], lAnkle: [-0.10, 0, 0], rHip: [0.05, -0.08, 0.09], rKnee: [0.22, 0, 0], rAnkle: [-0.11, 0, 0] },
        { pelvisY: 0.028, pelvisRot: [0, 0.10, -0.02], spine: [-0.01, -0.04, 0], chest: [-0.01, -0.04, 0], head: [0.02, -0.04, -0.02], lClavicle: [0, 0, 0.07], rClavicle: [0, 0, -0.05], lShoulder: [-0.58, 0.14, -0.28], lElbow: [-1.10, 0, 0.18], rShoulder: [-0.90, -0.16, 0.20], rElbow: [-1.30, 0, -0.12], rWrist: [-0.10, 0.14, 0], lHip: [-0.10, 0.08, -0.09], lKnee: [0.18, 0, 0], lAnkle: [-0.07, 0, 0], rHip: [0.09, -0.08, 0.09], rKnee: [0.16, 0, 0], rAnkle: [-0.09, 0, 0] },
        { pelvisY: -0.02, pelvisRot: [0, 0.16, 0.02], spine: [0.05, 0.04, 0.02], chest: [0.04, 0.04, 0], head: [-0.02, -0.12, 0.02], lClavicle: [0, 0, 0.06], rClavicle: [0, 0, -0.04], lShoulder: [-0.50, 0.12, -0.26], lElbow: [-1.18, 0, 0.16], rShoulder: [-0.80, -0.14, 0.16], rElbow: [-1.36, 0, -0.10], rWrist: [-0.12, 0.14, 0], lHip: [-0.21, 0.08, -0.09], lKnee: [0.36, 0, 0], lAnkle: [-0.13, 0, 0], rHip: [0.01, -0.08, 0.09], rKnee: [0.27, 0, 0], rAnkle: [-0.13, 0, 0] },
        { pelvisY: 0.022, pelvisRot: [0, 0.12, 0], spine: [0.0, -0.04, -0.02], chest: [0.0, -0.04, 0], head: [0.01, -0.06, -0.02], lClavicle: [0, 0, 0.07], rClavicle: [0, 0, -0.05], lShoulder: [-0.56, 0.14, -0.26], lElbow: [-1.12, 0, 0.16], rShoulder: [-0.86, -0.16, 0.18], rElbow: [-1.32, 0, -0.10], rWrist: [-0.10, 0.14, 0], lHip: [-0.12, 0.08, -0.09], lKnee: [0.20, 0, 0], lAnkle: [-0.08, 0, 0], rHip: [0.07, -0.08, 0.09], rKnee: [0.18, 0, 0], rAnkle: [-0.10, 0, 0] },
        { pelvisY: 0, pelvisRot: [0, 0.18, 0], spine: [0.04, 0.06, 0], chest: [0.03, 0.06, 0], head: [-0.02, -0.16, 0.02], lClavicle: [0, 0, 0.06], rClavicle: [0, 0, -0.04], lShoulder: [-0.44, 0.12, -0.26], lElbow: [-1.16, 0, 0.16], rShoulder: [-0.82, -0.14, 0.18], rElbow: [-1.34, 0, -0.10], rWrist: [-0.12, 0.14, 0], lHip: [-0.16, 0.08, -0.09], lKnee: [0.28, 0, 0], lAnkle: [-0.10, 0, 0], rHip: [0.05, -0.08, 0.09], rKnee: [0.22, 0, 0], rAnkle: [-0.11, 0, 0] },
      ]
    : [
        { pelvisY: 0, pelvisRot: [0, 0.18, 0], spine: [0.03, 0.06, 0], chest: [0.03, 0.06, 0], neck: [-0.01, -0.05, 0], head: [0.02, -0.14, 0], lClavicle: [0, 0, 0.06], rClavicle: [0, 0, -0.06], lShoulder: [-0.48, 0.14, -0.28], lElbow: [-1.12, 0, 0.18], rShoulder: [-0.60, -0.14, 0.28], rElbow: [-1.20, 0, -0.18], lHip: [-0.16, 0.08, -0.10], lKnee: [0.27, 0, 0], lAnkle: [-0.10, 0, 0], rHip: [0.05, -0.08, 0.10], rKnee: [0.20, 0, 0], rAnkle: [-0.11, 0, 0] },
        { pelvisY: -0.030, pelvisRot: [0, 0.12, 0.02], spine: [0.06, -0.04, -0.01], chest: [0.05, -0.04, 0], neck: [-0.02, 0, 0], head: [0.01, -0.08, 0], lClavicle: [0.02, 0, 0.07], rClavicle: [0.02, 0, -0.07], lShoulder: [-0.58, 0.16, -0.30], lElbow: [-1.06, 0, 0.20], rShoulder: [-0.48, -0.12, 0.28], rElbow: [-1.22, 0, -0.18], lHip: [-0.22, 0.08, -0.10], lKnee: [0.38, 0, 0], lAnkle: [-0.14, 0, 0], rHip: [-0.01, -0.08, 0.10], rKnee: [0.30, 0, 0], rAnkle: [-0.13, 0, 0] },
        { pelvisY: 0.012, pelvisRot: [0, 0.20, -0.02], spine: [0.01, 0.04, 0.01], chest: [0.01, 0.04, 0], neck: [0, 0, 0], head: [0.03, -0.14, 0], lClavicle: [-0.02, 0, 0.05], rClavicle: [-0.02, 0, -0.05], lShoulder: [-0.42, 0.14, -0.26], lElbow: [-1.14, 0, 0.17], rShoulder: [-0.64, -0.16, 0.28], rElbow: [-1.10, 0, -0.20], lHip: [-0.13, 0.08, -0.10], lKnee: [0.22, 0, 0], lAnkle: [-0.08, 0, 0], rHip: [0.07, -0.08, 0.10], rKnee: [0.17, 0, 0], rAnkle: [-0.09, 0, 0] },
        { pelvisY: -0.024, pelvisRot: [0, 0.14, 0.01], spine: [0.05, -0.02, 0], chest: [0.04, -0.02, 0], neck: [-0.01, 0, 0], head: [0.02, -0.10, 0], lClavicle: [0.01, 0, 0.06], rClavicle: [0.01, 0, -0.06], lShoulder: [-0.54, 0.14, -0.29], lElbow: [-1.10, 0, 0.18], rShoulder: [-0.54, -0.14, 0.28], rElbow: [-1.16, 0, -0.18], lHip: [-0.19, 0.08, -0.10], lKnee: [0.33, 0, 0], lAnkle: [-0.12, 0, 0], rHip: [0.03, -0.08, 0.10], rKnee: [0.26, 0, 0], rAnkle: [-0.12, 0, 0] },
        { pelvisY: 0, pelvisRot: [0, 0.18, 0], spine: [0.03, 0.06, 0], chest: [0.03, 0.06, 0], neck: [-0.01, -0.05, 0], head: [0.02, -0.14, 0], lClavicle: [0, 0, 0.06], rClavicle: [0, 0, -0.06], lShoulder: [-0.48, 0.14, -0.28], lElbow: [-1.12, 0, 0.18], rShoulder: [-0.60, -0.14, 0.28], rElbow: [-1.20, 0, -0.18], lHip: [-0.16, 0.08, -0.10], lKnee: [0.27, 0, 0], lAnkle: [-0.10, 0, 0], rHip: [0.05, -0.08, 0.10], rKnee: [0.20, 0, 0], rAnkle: [-0.11, 0, 0] },
      ];

  // 2. COMBAT STANCE (Taut active Akhada guard with balanced weight transfer & rhythmic bob)
  const combatStanceFrames: PoseFrame[] = [
    { pelvisY: -0.025, pelvisRot: [0, 0.28, 0], spine: [0.05, 0.05, 0], chest: [0.05, 0.06, 0], head: [-0.02, -0.26, 0], lClavicle: [0, 0, 0.06], rClavicle: [0, 0, -0.06], lShoulder: [-0.64, 0.16, -0.28], lElbow: [-1.22, 0, 0.18], rShoulder: [-0.76, -0.16, 0.28], rElbow: [-1.28, 0, -0.18], lHip: [-0.22, 0.08, -0.10], lKnee: [0.36, 0, 0], lAnkle: [-0.13, 0, 0], rHip: [0.07, -0.08, 0.10], rKnee: [0.24, 0, 0], rAnkle: [-0.13, 0, 0] },
    { pelvisY: -0.058, pelvisRot: [0, 0.22, 0.02], spine: [0.08, 0.02, 0], chest: [0.07, 0.02, 0], head: [-0.02, -0.20, 0], lClavicle: [0.02, 0, 0.07], rClavicle: [0.02, 0, -0.07], lShoulder: [-0.74, 0.16, -0.30], lElbow: [-1.14, 0, 0.20], rShoulder: [-0.68, -0.16, 0.30], rElbow: [-1.32, 0, -0.20], lHip: [-0.28, 0.08, -0.10], lKnee: [0.46, 0, 0], lAnkle: [-0.17, 0, 0], rHip: [0.03, -0.08, 0.10], rKnee: [0.32, 0, 0], rAnkle: [-0.16, 0, 0] },
    { pelvisY: -0.025, pelvisRot: [0, 0.28, 0], spine: [0.05, 0.05, 0], chest: [0.05, 0.06, 0], head: [-0.02, -0.26, 0], lClavicle: [0, 0, 0.06], rClavicle: [0, 0, -0.06], lShoulder: [-0.64, 0.16, -0.28], lElbow: [-1.22, 0, 0.18], rShoulder: [-0.76, -0.16, 0.28], rElbow: [-1.28, 0, -0.18], lHip: [-0.22, 0.08, -0.10], lKnee: [0.36, 0, 0], lAnkle: [-0.13, 0, 0], rHip: [0.07, -0.08, 0.10], rKnee: [0.24, 0, 0], rAnkle: [-0.13, 0, 0] },
  ];

  // 3. WALK FORWARD (8-phase biomechanical gait cycle: Heel Strike -> Weight Accept -> Mid-Stance -> Push-Off)
  const walkFrames: PoseFrame[] = isSukha
    ? [
        // 0: Left heel strike, right push-off
        { pelvisY: -0.012, pelvisRot: [0, 0.09, -0.02], spine: [0.05, -0.05, 0.02], chest: [0.04, -0.07, 0], head: [-0.02, 0.04, 0], lClavicle: [0, -0.06, 0.05], rClavicle: [0, 0.06, -0.04], lHip: [-0.52, 0, -0.04], lKnee: [0.14, 0, 0], lAnkle: [-0.18, 0, 0], rHip: [0.44, 0, 0.04], rKnee: [0.22, 0, 0], rAnkle: [0.26, 0, 0], rShoulder: [-1.05, 0, 0.16], rElbow: [-1.25, 0, 0], lShoulder: [0.24, 0, -0.18], lElbow: [-0.75, 0, 0] },
        // 1: Left loading response (dip & knee cushion), right toe-off
        { pelvisY: -0.032, pelvisRot: [0, 0.06, 0.02], spine: [0.06, -0.03, 0], chest: [0.04, -0.04, 0], head: [-0.02, 0.02, 0], lHip: [-0.34, 0, -0.04], lKnee: [0.34, 0, 0], lAnkle: [0.02, 0, 0], rHip: [0.28, 0, 0.04], rKnee: [0.68, 0, 0], rAnkle: [0.22, 0, 0], rShoulder: [-1.08, 0, 0.16], rElbow: [-1.24, 0, 0], lShoulder: [0.02, 0, -0.18], lElbow: [-0.82, 0, 0] },
        // 2: Left mid-stance (pelvis crest), right knee swinging forward
        { pelvisY: 0.022, pelvisRot: [0, 0.0, 0.03], spine: [0.04, 0.0, -0.02], chest: [0.02, 0.0, 0], head: [-0.01, 0, 0], lHip: [-0.06, 0, -0.03], lKnee: [0.12, 0, 0], lAnkle: [-0.04, 0, 0], rHip: [-0.22, 0, 0.03], rKnee: [0.84, 0, 0], rAnkle: [0.04, 0, 0], rShoulder: [-1.10, 0, 0.16], rElbow: [-1.26, 0, 0], lShoulder: [-0.26, 0, -0.18], lElbow: [-0.90, 0, 0] },
        // 3: Left terminal stance push, right swing extending
        { pelvisY: 0.008, pelvisRot: [0, -0.06, 0.02], spine: [0.05, 0.04, 0], chest: [0.03, 0.05, 0], head: [-0.02, -0.02, 0], lHip: [0.22, 0, -0.04], lKnee: [0.14, 0, 0], lAnkle: [0.12, 0, 0], rHip: [-0.48, 0, 0.04], rKnee: [0.46, 0, 0], rAnkle: [-0.14, 0, 0], rShoulder: [-1.06, 0, 0.16], rElbow: [-1.25, 0, 0], lShoulder: [-0.52, 0, -0.18], lElbow: [-0.95, 0, 0] },
        // 4: Right heel strike, left push-off
        { pelvisY: -0.012, pelvisRot: [0, -0.09, 0.02], spine: [0.05, 0.05, -0.02], chest: [0.04, 0.07, 0], head: [-0.02, -0.04, 0], lClavicle: [0, 0.06, 0.05], rClavicle: [0, -0.06, -0.04], lHip: [0.44, 0, -0.04], lKnee: [0.22, 0, 0], lAnkle: [0.26, 0, 0], rHip: [-0.52, 0, 0.04], rKnee: [0.14, 0, 0], rAnkle: [-0.18, 0, 0], rShoulder: [-1.05, 0, 0.16], rElbow: [-1.25, 0, 0], lShoulder: [-0.64, 0, -0.18], lElbow: [-0.88, 0, 0] },
        // 5: Right loading response, left toe-off
        { pelvisY: -0.032, pelvisRot: [0, -0.06, -0.02], spine: [0.06, 0.03, 0], chest: [0.04, 0.04, 0], head: [-0.02, -0.02, 0], lHip: [0.28, 0, -0.04], lKnee: [0.68, 0, 0], lAnkle: [0.22, 0, 0], rHip: [-0.34, 0, 0.04], rKnee: [0.34, 0, 0], rAnkle: [0.02, 0, 0], rShoulder: [-1.08, 0, 0.16], rElbow: [-1.24, 0, 0], lShoulder: [-0.38, 0, -0.18], lElbow: [-0.88, 0, 0] },
        // 6: Right mid-stance crest, left swinging forward
        { pelvisY: 0.022, pelvisRot: [0, 0.0, -0.03], spine: [0.04, 0.0, 0.02], chest: [0.02, 0.0, 0], head: [-0.01, 0, 0], lHip: [-0.22, 0, -0.03], lKnee: [0.84, 0, 0], lAnkle: [0.04, 0, 0], rHip: [-0.06, 0, 0.03], rKnee: [0.12, 0, 0], rAnkle: [-0.04, 0, 0], rShoulder: [-1.10, 0, 0.16], rElbow: [-1.26, 0, 0], lShoulder: [-0.08, 0, -0.18], lElbow: [-0.82, 0, 0] },
        // 7: Right terminal stance, left extending to strike
        { pelvisY: 0.008, pelvisRot: [0, 0.06, -0.02], spine: [0.05, -0.04, 0], chest: [0.03, -0.05, 0], head: [-0.02, 0.02, 0], lHip: [-0.48, 0, -0.04], lKnee: [0.46, 0, 0], lAnkle: [-0.14, 0, 0], rHip: [0.22, 0, 0.04], rKnee: [0.14, 0, 0], rAnkle: [0.12, 0, 0], rShoulder: [-1.06, 0, 0.16], rElbow: [-1.25, 0, 0], lShoulder: [0.14, 0, -0.18], lElbow: [-0.78, 0, 0] },
        // 8: Loop close
        { pelvisY: -0.012, pelvisRot: [0, 0.09, -0.02], spine: [0.05, -0.05, 0.02], chest: [0.04, -0.07, 0], head: [-0.02, 0.04, 0], lClavicle: [0, -0.06, 0.05], rClavicle: [0, 0.06, -0.04], lHip: [-0.52, 0, -0.04], lKnee: [0.14, 0, 0], lAnkle: [-0.18, 0, 0], rHip: [0.44, 0, 0.04], rKnee: [0.22, 0, 0], rAnkle: [0.26, 0, 0], rShoulder: [-1.05, 0, 0.16], rElbow: [-1.25, 0, 0], lShoulder: [0.24, 0, -0.18], lElbow: [-0.75, 0, 0] },
      ]
    : [
        // 0: Left heel strike, right toe push-off (opposite right arm forward)
        { pelvisY: -0.010, pelvisRot: [0, 0.09, -0.02], spine: [0.06, -0.06, 0.02], chest: [0.04, -0.08, 0], head: [-0.03, 0.04, 0], lClavicle: [0, -0.07, 0.05], rClavicle: [0, 0.07, -0.05], lHip: [-0.48, 0, -0.04], lKnee: [0.13, 0, 0], lAnkle: [-0.18, 0, 0], rHip: [0.42, 0, 0.04], rKnee: [0.20, 0, 0], rAnkle: [0.25, 0, 0], rShoulder: [-0.62, 0, 0.18], rElbow: [-0.92, 0, 0], lShoulder: [0.22, 0, -0.18], lElbow: [-0.58, 0, 0] },
        // 1: Left weight accept dip, right knee breaking into swing
        { pelvisY: -0.030, pelvisRot: [0, 0.06, 0.02], spine: [0.07, -0.04, 0], chest: [0.05, -0.05, 0], head: [-0.03, 0.02, 0], lHip: [-0.32, 0, -0.04], lKnee: [0.33, 0, 0], lAnkle: [0.02, 0, 0], rHip: [0.26, 0, 0.04], rKnee: [0.66, 0, 0], rAnkle: [0.20, 0, 0], rShoulder: [-0.44, 0, 0.18], rElbow: [-0.88, 0, 0], lShoulder: [0.02, 0, -0.18], lElbow: [-0.70, 0, 0] },
        // 2: Left mid-stance high point, right shin clearing ground
        { pelvisY: 0.020, pelvisRot: [0, 0.0, 0.03], spine: [0.05, 0.0, -0.02], chest: [0.03, 0.0, 0], head: [-0.02, 0, 0], lHip: [-0.05, 0, -0.03], lKnee: [0.12, 0, 0], lAnkle: [-0.04, 0, 0], rHip: [-0.20, 0, 0.03], rKnee: [0.80, 0, 0], rAnkle: [0.04, 0, 0], rShoulder: [-0.22, 0, 0.18], rElbow: [-0.78, 0, 0], lShoulder: [-0.24, 0, -0.18], lElbow: [-0.84, 0, 0] },
        // 3: Left push-off, right leg reaching out for strike
        { pelvisY: 0.008, pelvisRot: [0, -0.06, 0.02], spine: [0.06, 0.04, 0], chest: [0.04, 0.06, 0], head: [-0.03, -0.02, 0], lHip: [0.22, 0, -0.04], lKnee: [0.13, 0, 0], lAnkle: [0.12, 0, 0], rHip: [-0.46, 0, 0.04], rKnee: [0.42, 0, 0], rAnkle: [-0.14, 0, 0], rShoulder: [0.06, 0, 0.18], rElbow: [-0.66, 0, 0], lShoulder: [-0.48, 0, -0.18], lElbow: [-0.90, 0, 0] },
        // 4: Right heel strike, left toe push-off
        { pelvisY: -0.010, pelvisRot: [0, -0.09, 0.02], spine: [0.06, 0.06, -0.02], chest: [0.04, 0.08, 0], head: [-0.03, -0.04, 0], lClavicle: [0, 0.07, 0.05], rClavicle: [0, -0.07, -0.05], lHip: [0.42, 0, -0.04], lKnee: [0.20, 0, 0], lAnkle: [0.25, 0, 0], rHip: [-0.48, 0, 0.04], rKnee: [0.13, 0, 0], rAnkle: [-0.18, 0, 0], rShoulder: [0.22, 0, 0.18], rElbow: [-0.58, 0, 0], lShoulder: [-0.62, 0, -0.18], lElbow: [-0.92, 0, 0] },
        // 5: Right weight accept dip, left knee breaking into swing
        { pelvisY: -0.030, pelvisRot: [0, -0.06, -0.02], spine: [0.07, 0.04, 0], chest: [0.05, 0.05, 0], head: [-0.03, -0.02, 0], lHip: [0.26, 0, -0.04], lKnee: [0.66, 0, 0], lAnkle: [0.20, 0, 0], rHip: [-0.32, 0, 0.04], rKnee: [0.33, 0, 0], rAnkle: [0.02, 0, 0], rShoulder: [0.02, 0, 0.18], rElbow: [-0.70, 0, 0], lShoulder: [-0.44, 0, -0.18], lElbow: [-0.88, 0, 0] },
        // 6: Right mid-stance high point, left shin clearing ground
        { pelvisY: 0.020, pelvisRot: [0, 0.0, -0.03], spine: [0.05, 0.0, 0.02], chest: [0.03, 0.0, 0], head: [-0.02, 0, 0], lHip: [-0.20, 0, -0.03], lKnee: [0.80, 0, 0], lAnkle: [0.04, 0, 0], rHip: [-0.05, 0, 0.03], rKnee: [0.12, 0, 0], rAnkle: [-0.04, 0, 0], rShoulder: [-0.24, 0, 0.18], rElbow: [-0.84, 0, 0], lShoulder: [-0.22, 0, -0.18], lElbow: [-0.78, 0, 0] },
        // 7: Right push-off, left leg reaching out for strike
        { pelvisY: 0.008, pelvisRot: [0, 0.06, -0.02], spine: [0.06, -0.04, 0], chest: [0.04, -0.06, 0], head: [-0.03, 0.02, 0], lHip: [-0.46, 0, -0.04], lKnee: [0.42, 0, 0], lAnkle: [-0.14, 0, 0], rHip: [0.22, 0, 0.04], rKnee: [0.13, 0, 0], rAnkle: [0.12, 0, 0], rShoulder: [-0.48, 0, 0.18], rElbow: [-0.90, 0, 0], lShoulder: [0.06, 0, -0.18], lElbow: [-0.66, 0, 0] },
        // 8: Loop close
        { pelvisY: -0.010, pelvisRot: [0, 0.09, -0.02], spine: [0.06, -0.06, 0.02], chest: [0.04, -0.08, 0], head: [-0.03, 0.04, 0], lClavicle: [0, -0.07, 0.05], rClavicle: [0, 0.07, -0.05], lHip: [-0.48, 0, -0.04], lKnee: [0.13, 0, 0], lAnkle: [-0.18, 0, 0], rHip: [0.42, 0, 0.04], rKnee: [0.20, 0, 0], rAnkle: [0.25, 0, 0], rShoulder: [-0.62, 0, 0.18], rElbow: [-0.92, 0, 0], lShoulder: [0.22, 0, -0.18], lElbow: [-0.58, 0, 0] },
      ];

  // 4. WALK BACKWARD (6-phase defensive boxer retreat with taut active guard)
  const walkBackFrames: PoseFrame[] = [
    { pelvisY: -0.018, pelvisRot: [0, 0.22, 0], spine: [-0.02, 0.06, 0], chest: [0.03, 0.06, 0], head: [0.02, -0.22, 0], lShoulder: [-1.02, 0, -0.24], lElbow: [-1.25, 0, 0], rShoulder: [-1.14, 0, 0.24], rElbow: [-1.28, 0, 0], lHip: [0.38, 0, -0.06], lKnee: [0.24, 0, 0], lAnkle: [0.16, 0, 0], rHip: [-0.36, 0, 0.06], rKnee: [0.36, 0, 0], rAnkle: [-0.12, 0, 0] },
    { pelvisY: -0.038, pelvisRot: [0, 0.18, 0], spine: [0.01, 0.02, 0], chest: [0.04, 0.02, 0], head: [0.01, -0.18, 0], lShoulder: [-1.06, 0, -0.25], lElbow: [-1.26, 0, 0], rShoulder: [-1.12, 0, 0.25], rElbow: [-1.28, 0, 0], lHip: [0.18, 0, -0.06], lKnee: [0.34, 0, 0], lAnkle: [-0.04, 0, 0], rHip: [-0.18, 0, 0.06], rKnee: [0.58, 0, 0], rAnkle: [0.08, 0, 0] },
    { pelvisY: -0.008, pelvisRot: [0, 0.14, 0], spine: [-0.03, -0.02, 0], chest: [0.02, -0.02, 0], head: [0.03, -0.14, 0], lShoulder: [-1.05, 0, -0.24], lElbow: [-1.25, 0, 0], rShoulder: [-1.15, 0, 0.24], rElbow: [-1.28, 0, 0], lHip: [-0.10, 0, -0.06], lKnee: [0.46, 0, 0], lAnkle: [0.06, 0, 0], rHip: [0.22, 0, 0.06], rKnee: [0.20, 0, 0], rAnkle: [-0.12, 0, 0] },
    { pelvisY: -0.018, pelvisRot: [0, 0.18, 0], spine: [-0.02, -0.06, 0], chest: [0.03, -0.06, 0], head: [0.02, -0.18, 0], lShoulder: [-1.02, 0, -0.24], lElbow: [-1.25, 0, 0], rShoulder: [-1.14, 0, 0.24], rElbow: [-1.28, 0, 0], lHip: [-0.36, 0, -0.06], lKnee: [0.36, 0, 0], lAnkle: [-0.12, 0, 0], rHip: [0.38, 0, 0.06], rKnee: [0.24, 0, 0], rAnkle: [0.16, 0, 0] },
    { pelvisY: -0.036, pelvisRot: [0, 0.20, 0], spine: [0.01, 0, 0], chest: [0.04, 0, 0], head: [0.01, -0.20, 0], lShoulder: [-1.06, 0, -0.25], lElbow: [-1.26, 0, 0], rShoulder: [-1.12, 0, 0.25], rElbow: [-1.28, 0, 0], lHip: [-0.18, 0, -0.06], lKnee: [0.58, 0, 0], lAnkle: [0.08, 0, 0], rHip: [0.18, 0, 0.06], rKnee: [0.34, 0, 0], rAnkle: [-0.04, 0, 0] },
    { pelvisY: -0.018, pelvisRot: [0, 0.22, 0], spine: [-0.02, 0.06, 0], chest: [0.03, 0.06, 0], head: [0.02, -0.22, 0], lShoulder: [-1.02, 0, -0.24], lElbow: [-1.25, 0, 0], rShoulder: [-1.14, 0, 0.24], rElbow: [-1.28, 0, 0], lHip: [0.38, 0, -0.06], lKnee: [0.24, 0, 0], lAnkle: [0.16, 0, 0], rHip: [-0.36, 0, 0.06], rKnee: [0.36, 0, 0], rAnkle: [-0.12, 0, 0] },
  ];

  // 5. STRAFE LEFT & RIGHT (Side-step footwork)
  const strafeLeftFrames: PoseFrame[] = [
    { pelvisY: -0.02, spine: [0.04, 0, 0.06], chest: [0.04, 0, 0.04], lHip: [-0.18, 0, -0.22], lKnee: [0.3, 0, 0], rHip: [-0.16, 0, 0.05], rKnee: [0.28, 0, 0], lShoulder: [-0.9, 0, -0.22], lElbow: [-1.15, 0, 0], rShoulder: [-0.95, 0, 0.22], rElbow: [-1.15, 0, 0] },
    { pelvisY: -0.055, spine: [0.05, 0, -0.04], chest: [0.04, 0, -0.02], lHip: [-0.18, 0, -0.08], lKnee: [0.36, 0, 0], rHip: [-0.18, 0, 0.16], rKnee: [0.36, 0, 0], lShoulder: [-0.95, 0, -0.24], lElbow: [-1.18, 0, 0], rShoulder: [-0.9, 0, 0.24], rElbow: [-1.18, 0, 0] },
    { pelvisY: -0.02, spine: [0.04, 0, 0.06], chest: [0.04, 0, 0.04], lHip: [-0.18, 0, -0.22], lKnee: [0.3, 0, 0], rHip: [-0.16, 0, 0.05], rKnee: [0.28, 0, 0], lShoulder: [-0.9, 0, -0.22], lElbow: [-1.15, 0, 0], rShoulder: [-0.95, 0, 0.22], rElbow: [-1.15, 0, 0] },
  ];
  const strafeRightFrames: PoseFrame[] = [
    { pelvisY: -0.02, spine: [0.04, 0, -0.06], chest: [0.04, 0, -0.04], lHip: [-0.16, 0, -0.05], lKnee: [0.28, 0, 0], rHip: [-0.18, 0, 0.22], rKnee: [0.3, 0, 0], lShoulder: [-0.95, 0, -0.22], lElbow: [-1.15, 0, 0], rShoulder: [-0.9, 0, 0.22], rElbow: [-1.15, 0, 0] },
    { pelvisY: -0.055, spine: [0.05, 0, 0.04], chest: [0.04, 0, 0.02], lHip: [-0.18, 0, -0.16], lKnee: [0.36, 0, 0], rHip: [-0.18, 0, 0.08], rKnee: [0.36, 0, 0], lShoulder: [-0.9, 0, -0.24], lElbow: [-1.18, 0, 0], rShoulder: [-0.95, 0, 0.24], rElbow: [-1.18, 0, 0] },
    { pelvisY: -0.02, spine: [0.04, 0, -0.06], chest: [0.04, 0, -0.04], lHip: [-0.16, 0, -0.05], lKnee: [0.28, 0, 0], rHip: [-0.18, 0, 0.22], rKnee: [0.3, 0, 0], lShoulder: [-0.95, 0, -0.22], lElbow: [-1.15, 0, 0], rShoulder: [-0.9, 0, 0.22], rElbow: [-1.15, 0, 0] },
  ];

  // 6. RUN / SPRINT DASH (6-phase sprint with flight apex, cushioned drive, high-knee swing & counter-torque)
  const runFrames: PoseFrame[] = isSukha
    ? [
        // 0: Left foot drive launch / right knee high
        { pelvisY: 0.045, pelvisRot: [0, 0.14, 0], spine: [0.26, -0.12, 0], chest: [0.18, -0.12, 0], head: [-0.28, 0, 0], lClavicle: [0, -0.10, 0], rClavicle: [0, 0.10, 0], lHip: [0.76, 0, 0], lKnee: [0.32, 0, 0], lAnkle: [0.24, 0, 0], rHip: [-0.98, 0, 0], rKnee: [1.18, 0, 0], rAnkle: [-0.14, 0, 0], rShoulder: [-1.12, 0, 0.15], rElbow: [-1.32, 0, 0], lShoulder: [-0.98, 0, -0.16], lElbow: [-1.25, 0, 0] },
        // 1: Right stance weight cushion
        { pelvisY: -0.042, pelvisRot: [0, 0.05, 0], spine: [0.28, -0.04, 0], chest: [0.19, -0.04, 0], head: [-0.28, 0, 0], lHip: [0.58, 0, 0], lKnee: [1.26, 0, 0], lAnkle: [0.20, 0, 0], rHip: [-0.46, 0, 0], rKnee: [0.46, 0, 0], rAnkle: [0.0, 0, 0], rShoulder: [-1.15, 0, 0.15], rElbow: [-1.30, 0, 0], lShoulder: [0.28, 0, -0.16], lElbow: [-1.12, 0, 0] },
        // 2: Right flight launch / left knee high
        { pelvisY: 0.045, pelvisRot: [0, -0.14, 0], spine: [0.26, 0.12, 0], chest: [0.18, 0.12, 0], head: [-0.28, 0, 0], lClavicle: [0, 0.10, 0], rClavicle: [0, -0.10, 0], lHip: [-0.98, 0, 0], lKnee: [1.18, 0, 0], lAnkle: [-0.14, 0, 0], rHip: [0.76, 0, 0], rKnee: [0.32, 0, 0], rAnkle: [0.24, 0, 0], rShoulder: [-1.12, 0, 0.15], rElbow: [-1.32, 0, 0], lShoulder: [0.78, 0, -0.15], lElbow: [-1.10, 0, 0] },
        // 3: Left stance weight cushion
        { pelvisY: -0.042, pelvisRot: [0, -0.05, 0], spine: [0.28, 0.04, 0], chest: [0.19, 0.04, 0], head: [-0.28, 0, 0], lHip: [-0.46, 0, 0], lKnee: [0.46, 0, 0], lAnkle: [0.0, 0, 0], rHip: [0.58, 0, 0], rKnee: [1.26, 0, 0], rAnkle: [0.20, 0, 0], rShoulder: [-1.15, 0, 0.15], rElbow: [-1.30, 0, 0], lShoulder: [-0.30, 0, -0.16], lElbow: [-1.16, 0, 0] },
        // 4: Loop close
        { pelvisY: 0.045, pelvisRot: [0, 0.14, 0], spine: [0.26, -0.12, 0], chest: [0.18, -0.12, 0], head: [-0.28, 0, 0], lClavicle: [0, -0.10, 0], rClavicle: [0, 0.10, 0], lHip: [0.76, 0, 0], lKnee: [0.32, 0, 0], lAnkle: [0.24, 0, 0], rHip: [-0.98, 0, 0], rKnee: [1.18, 0, 0], rAnkle: [-0.14, 0, 0], rShoulder: [-1.12, 0, 0.15], rElbow: [-1.32, 0, 0], lShoulder: [-0.98, 0, -0.16], lElbow: [-1.25, 0, 0] },
      ]
    : [
        // 0: Left leg push-off, right knee driving high, left arm driving forward
        { pelvisY: 0.048, pelvisRot: [0, 0.14, 0], spine: [0.22, -0.12, 0], chest: [0.15, -0.12, 0], head: [-0.22, 0, 0], lClavicle: [0, -0.11, 0], rClavicle: [0, 0.11, 0], lHip: [0.74, 0, 0], lKnee: [0.28, 0, 0], lAnkle: [0.26, 0, 0], rHip: [-0.92, 0, 0], rKnee: [1.12, 0, 0], rAnkle: [-0.14, 0, 0], rShoulder: [0.64, 0, 0.16], rElbow: [-1.12, 0, 0], lShoulder: [-1.10, 0, -0.15], lElbow: [-1.28, 0, 0] },
        // 1: Right foot landing cushion, left heel kicking behind
        { pelvisY: -0.042, pelvisRot: [0, 0.04, 0], spine: [0.25, -0.04, 0], chest: [0.16, -0.04, 0], head: [-0.22, 0, 0], lHip: [0.54, 0, 0], lKnee: [1.22, 0, 0], lAnkle: [0.20, 0, 0], rHip: [-0.44, 0, 0], rKnee: [0.42, 0, 0], rAnkle: [0.0, 0, 0], rShoulder: [-0.28, 0, 0.16], rElbow: [-1.16, 0, 0], lShoulder: [-0.34, 0, -0.15], lElbow: [-1.18, 0, 0] },
        // 2: Right leg push-off, left knee driving high, right arm driving forward
        { pelvisY: 0.048, pelvisRot: [0, -0.14, 0], spine: [0.22, 0.12, 0], chest: [0.15, 0.12, 0], head: [-0.22, 0, 0], lClavicle: [0, 0.11, 0], rClavicle: [0, -0.11, 0], lHip: [-0.92, 0, 0], lKnee: [1.12, 0, 0], lAnkle: [-0.14, 0, 0], rHip: [0.74, 0, 0], rKnee: [0.28, 0, 0], rAnkle: [0.26, 0, 0], rShoulder: [-1.10, 0, 0.15], rElbow: [-1.28, 0, 0], lShoulder: [0.64, 0, -0.16], lElbow: [-1.12, 0, 0] },
        // 3: Left foot landing cushion, right heel kicking behind
        { pelvisY: -0.042, pelvisRot: [0, -0.04, 0], spine: [0.25, 0.04, 0], chest: [0.16, 0.04, 0], head: [-0.22, 0, 0], lHip: [-0.44, 0, 0], lKnee: [0.42, 0, 0], lAnkle: [0.0, 0, 0], rHip: [0.54, 0, 0], rKnee: [1.22, 0, 0], rAnkle: [0.20, 0, 0], rShoulder: [-0.34, 0, 0.15], rElbow: [-1.18, 0, 0], lShoulder: [-0.28, 0, -0.16], lElbow: [-1.16, 0, 0] },
        // 4: Loop close
        { pelvisY: 0.048, pelvisRot: [0, 0.14, 0], spine: [0.22, -0.12, 0], chest: [0.15, -0.12, 0], head: [-0.22, 0, 0], lClavicle: [0, -0.11, 0], rClavicle: [0, 0.11, 0], lHip: [0.74, 0, 0], lKnee: [0.28, 0, 0], lAnkle: [0.26, 0, 0], rHip: [-0.92, 0, 0], rKnee: [1.12, 0, 0], rAnkle: [-0.14, 0, 0], rShoulder: [0.64, 0, 0.16], rElbow: [-1.12, 0, 0], lShoulder: [-1.10, 0, -0.15], lElbow: [-1.28, 0, 0] },
      ];

  // 7. JUMP & 8. CROUCH (Dynamic multi-frame athletic poses, never frozen 1-frame statues)
  const jumpFrames: PoseFrame[] = [
    { pelvisY: 0.05, spine: [0.12, 0.05, 0], chest: [0.08, 0.04, 0], head: [-0.08, -0.05, 0], lHip: [-0.66, 0, -0.08], lKnee: [1.14, 0, 0], lAnkle: [0.22, 0, 0], rHip: [0.12, 0, 0.08], rKnee: [0.58, 0, 0], rAnkle: [0.26, 0, 0], lShoulder: [-1.28, 0, -0.34], lElbow: [-0.98, 0, 0], rShoulder: [-1.42, 0, 0.34], rElbow: [-0.88, 0, 0] },
    { pelvisY: 0.02, spine: [0.16, -0.04, 0], chest: [0.11, -0.03, 0], head: [-0.10, 0.04, 0], lHip: [-0.52, 0, -0.08], lKnee: [0.92, 0, 0], lAnkle: [0.14, 0, 0], rHip: [-0.26, 0, 0.08], rKnee: [0.74, 0, 0], rAnkle: [0.18, 0, 0], lShoulder: [-1.12, 0, -0.38], lElbow: [-1.05, 0, 0], rShoulder: [-1.18, 0, 0.38], rElbow: [-1.02, 0, 0] },
    { pelvisY: 0.05, spine: [0.12, 0.05, 0], chest: [0.08, 0.04, 0], head: [-0.08, -0.05, 0], lHip: [-0.66, 0, -0.08], lKnee: [1.14, 0, 0], lAnkle: [0.22, 0, 0], rHip: [0.12, 0, 0.08], rKnee: [0.58, 0, 0], rAnkle: [0.26, 0, 0], lShoulder: [-1.28, 0, -0.34], lElbow: [-0.98, 0, 0], rShoulder: [-1.42, 0, 0.34], rElbow: [-0.88, 0, 0] },
  ];
  const crouchFrames: PoseFrame[] = [
    { pelvisY: -0.25, pelvisRot: [0, 0.16, 0], spine: [0.22, 0.04, 0], chest: [0.12, 0.04, 0], head: [-0.22, -0.14, 0], lHip: [-0.85, 0, -0.09], lKnee: [1.44, 0, 0], lAnkle: [-0.44, 0, 0], rHip: [-0.82, 0, 0.09], rKnee: [1.42, 0, 0], rAnkle: [-0.44, 0, 0], lShoulder: [-0.86, 0, -0.22], lElbow: [-1.22, 0, 0], rShoulder: [-0.92, 0, 0.22], rElbow: [-1.22, 0, 0] },
    { pelvisY: -0.275, pelvisRot: [0, 0.14, 0], spine: [0.25, 0.02, 0], chest: [0.14, 0.02, 0], head: [-0.24, -0.12, 0], lHip: [-0.90, 0, -0.09], lKnee: [1.50, 0, 0], lAnkle: [-0.46, 0, 0], rHip: [-0.86, 0, 0.09], rKnee: [1.48, 0, 0], rAnkle: [-0.46, 0, 0], lShoulder: [-0.92, 0, -0.24], lElbow: [-1.26, 0, 0], rShoulder: [-0.96, 0, 0.24], rElbow: [-1.26, 0, 0] },
    { pelvisY: -0.25, pelvisRot: [0, 0.16, 0], spine: [0.22, 0.04, 0], chest: [0.12, 0.04, 0], head: [-0.22, -0.14, 0], lHip: [-0.85, 0, -0.09], lKnee: [1.44, 0, 0], lAnkle: [-0.44, 0, 0], rHip: [-0.82, 0, 0.09], rKnee: [1.42, 0, 0], rAnkle: [-0.44, 0, 0], lShoulder: [-0.86, 0, -0.22], lElbow: [-1.22, 0, 0], rShoulder: [-0.92, 0, 0.22], rElbow: [-1.22, 0, 0] },
  ];

  // 9. BLOCK & PERFECT BLOCK (Coiled braced stance with active forearm peek)
  const blockFrames: PoseFrame[] = [
    { pelvisY: -0.068, pelvisRot: [0, 0.18, 0], spine: [0.10, 0.12, 0], chest: [0.08, 0.08, 0], head: [0.06, -0.18, 0], lClavicle: [0.05, 0.08, 0.08], rClavicle: [0.05, -0.08, -0.08], lShoulder: [-1.34, 0, 0.40], lElbow: [-1.36, 0, 0], rShoulder: [-1.36, 0, -0.40], rElbow: [-1.36, 0, 0], lHip: [-0.24, 0, -0.08], lKnee: [0.42, 0, 0], lAnkle: [-0.16, 0, 0], rHip: [-0.18, 0, 0.08], rKnee: [0.34, 0, 0], rAnkle: [-0.14, 0, 0] },
    { pelvisY: -0.084, pelvisRot: [0, 0.15, 0], spine: [0.13, 0.10, 0], chest: [0.10, 0.06, 0], head: [0.08, -0.16, 0], lClavicle: [0.06, 0.10, 0.09], rClavicle: [0.06, -0.10, -0.09], lShoulder: [-1.38, 0, 0.43], lElbow: [-1.40, 0, 0], rShoulder: [-1.40, 0, -0.43], rElbow: [-1.40, 0, 0], lHip: [-0.28, 0, -0.08], lKnee: [0.48, 0, 0], lAnkle: [-0.18, 0, 0], rHip: [-0.22, 0, 0.08], rKnee: [0.40, 0, 0], rAnkle: [-0.16, 0, 0] },
    { pelvisY: -0.068, pelvisRot: [0, 0.18, 0], spine: [0.10, 0.12, 0], chest: [0.08, 0.08, 0], head: [0.06, -0.18, 0], lClavicle: [0.05, 0.08, 0.08], rClavicle: [0.05, -0.08, -0.08], lShoulder: [-1.34, 0, 0.40], lElbow: [-1.36, 0, 0], rShoulder: [-1.36, 0, -0.40], rElbow: [-1.36, 0, 0], lHip: [-0.24, 0, -0.08], lKnee: [0.42, 0, 0], lAnkle: [-0.16, 0, 0], rHip: [-0.18, 0, 0.08], rKnee: [0.34, 0, 0], rAnkle: [-0.14, 0, 0] },
  ];
  const perfectBlockFrames: PoseFrame[] = [
    { pelvisY: -0.05, pelvisRot: [0, -0.12, 0], spine: [-0.06, -0.22, 0], chest: [-0.04, -0.16, 0], lShoulder: [-1.45, 0, -0.52], lElbow: [-0.85, 0, 0], rShoulder: [-1.55, 0, 0.52], rElbow: [-0.70, 0, 0], lHip: [-0.20, 0, -0.08], lKnee: [0.36, 0, 0], rHip: [0.06, 0, 0.08], rKnee: [0.22, 0, 0] },
    { pelvisY: 0.03, pelvisRot: [0, 0.16, 0], spine: [0.06, 0.25, 0], chest: [0.06, 0.20, 0], lShoulder: [-1.60, 0, -0.72], lElbow: [-0.35, 0, 0], rShoulder: [-1.60, 0, 0.72], rElbow: [-0.35, 0, 0], lHip: [-0.12, 0, -0.08], lKnee: [0.22, 0, 0], rHip: [0.08, 0, 0.08], rKnee: [0.18, 0, 0] },
  ];

  // 10. LIGHT PUNCH (4-phase whip: hip/shoulder coil -> snap through -> recoil)
  const lightFrames: PoseFrame[] = [
    { pelvisY: -0.02, pelvisRot: [0, -0.10, 0], spine: [0.08, -0.22, 0], chest: [0.06, -0.24, 0], head: [0, 0.18, 0], rClavicle: [0, -0.14, 0], rShoulder: [0.42, 0, 0.2], rElbow: [-1.02, 0, 0], lShoulder: [-0.75, 0, -0.22], lElbow: [-1.12, 0, 0], lHip: [-0.18, 0, -0.08], lKnee: [0.32, 0, 0], rHip: [0.06, 0, 0.08], rKnee: [0.22, 0, 0] },
    { pelvisY: 0.01, pelvisRot: [0, 0.22, 0], spine: [0.16, 0.34, 0], chest: [0.14, 0.38, 0], head: [0.02, -0.28, 0], rClavicle: [0, 0.26, 0], rShoulder: [-1.65, 0, 0.04], rElbow: [-0.06, 0, 0], rWrist: [0, 0, -0.3], lShoulder: [0.22, 0, -0.26], lElbow: [-0.95, 0, 0], lHip: [-0.24, 0, -0.08], lKnee: [0.38, 0, 0], rHip: [0.12, 0, 0.08], rKnee: [0.18, 0, 0] },
    { pelvisY: -0.01, pelvisRot: [0, 0.26, 0], spine: [0.18, 0.40, 0], chest: [0.15, 0.42, 0], head: [0.02, -0.32, 0], rClavicle: [0, 0.28, 0], rShoulder: [-1.68, 0, 0.05], rElbow: [-0.10, 0, 0], lShoulder: [0.14, 0, -0.24], lElbow: [-0.96, 0, 0], lHip: [-0.20, 0, -0.08], lKnee: [0.32, 0, 0], rHip: [0.08, 0, 0.08], rKnee: [0.22, 0, 0] },
    { pelvisY: 0, pelvisRot: [0, 0.14, 0], spine: [0.06, 0.08, 0], chest: [0.04, 0.06, 0], head: [0, -0.12, 0], rShoulder: [-0.75, 0, 0.2], rElbow: [-0.98, 0, 0], lShoulder: [-0.6, 0, -0.2], lElbow: [-1.04, 0, 0], lHip: [-0.16, 0, -0.08], lKnee: [0.28, 0, 0], rHip: [0.04, 0, 0.08], rKnee: [0.20, 0, 0] },
  ];

  // 11. HEAVY ATTACK / HAYMAKER OR KICK (4-phase weight load -> whip -> impact follow-through -> re-center)
  const heavyFrames: PoseFrame[] = isPangu
    ? [
        { pelvisY: -0.04, pelvisRot: [0, 0.08, 0], spine: [-0.06, 0, 0], chest: [-0.04, 0, 0], lHip: [-0.25, 0, -0.1], lKnee: [0.45, 0, 0], rHip: [-0.85, 0, 0.16], rKnee: [1.10, 0, 0], lShoulder: [-1.05, 0, -0.4], rShoulder: [-1.05, 0, 0.4] },
        { pelvisY: 0.05, pelvisRot: [0, 0.16, 0], spine: [-0.12, 0, 0], chest: [-0.09, 0, 0], rHip: [-1.34, 0, 0.18], rKnee: [1.28, 0, 0], lShoulder: [-1.18, 0, -0.48], rShoulder: [-1.18, 0, 0.48] },
        { pelvisY: -0.10, pelvisRot: [0, 0.06, 0], spine: [0.20, 0, 0], chest: [0.16, 0, 0], rHip: [-0.35, 0, 0.2], rKnee: [0.42, 0, 0], lHip: [-0.25, 0, -0.2], lKnee: [0.45, 0, 0], lShoulder: [0.25, 0, -0.55], rShoulder: [0.25, 0, 0.55] },
        { pelvisY: 0, pelvisRot: [0, 0.14, 0], spine: [0.04, 0, 0], lHip: [-0.16, 0, -0.08], lKnee: [0.28, 0, 0], rHip: [0.04, 0, 0.08], rKnee: [0.20, 0, 0] },
      ]
    : [
        { pelvisY: -0.05, pelvisRot: [0, -0.18, 0], spine: [-0.08, -0.32, 0], chest: [-0.06, -0.28, 0], head: [0, 0.24, 0], rClavicle: [0, -0.20, 0], rShoulder: [0.58, 0, 0.52], rElbow: [-0.92, 0, 0], lShoulder: [-0.75, 0, -0.35], lElbow: [-1.04, 0, 0], lHip: [-0.26, 0, -0.1], lKnee: [0.44, 0, 0], rHip: [0.06, 0, 0.1], rKnee: [0.28, 0, 0] },
        { pelvisY: 0.03, pelvisRot: [0, 0.26, 0], spine: [0.22, 0.44, -0.08], chest: [0.18, 0.38, -0.06], head: [0.02, -0.34, 0], rClavicle: [0, 0.28, 0], rShoulder: [-1.62, 0.2, 0.08], rElbow: [-0.12, 0, 0], lShoulder: [0.35, 0, -0.4], lElbow: [-0.9, 0, 0], lHip: [-0.28, 0, -0.1], lKnee: [0.42, 0, 0], rHip: [0.16, 0, 0.1], rKnee: [0.18, 0, 0] },
        { pelvisY: 0.01, pelvisRot: [0, 0.32, 0], spine: [0.26, 0.54, -0.10], chest: [0.22, 0.46, -0.08], head: [0.02, -0.38, 0], rClavicle: [0, 0.30, 0], rShoulder: [-1.58, 0.32, 0.12], rElbow: [-0.22, 0, 0], lShoulder: [0.28, 0, -0.36], lElbow: [-0.95, 0, 0] },
        { pelvisY: 0, pelvisRot: [0, 0.16, 0], spine: [0.06, 0.06, 0], head: [0, -0.12, 0], rShoulder: [-0.75, 0, 0.2], rElbow: [-0.95, 0, 0], lShoulder: [-0.58, 0, -0.22], lElbow: [-1.05, 0, 0] },
      ];

  // 12. KICK & COMBO
  const kickFrames: PoseFrame[] = [
    { pelvisY: -0.03, spine: [-0.15, -0.22, 0], chest: [-0.1, -0.16, 0], rHip: [-0.62, 0, 0], rKnee: [1.26, 0, 0], lHip: [-0.16, 0, -0.06], lKnee: [0.28, 0, 0], lShoulder: [-0.85, 0, -0.35], rShoulder: [-0.85, 0, 0.35] },
    { pelvisY: 0.05, spine: [-0.22, 0.32, -0.12], chest: [-0.14, 0.22, -0.08], rHip: [-1.64, 0, 0.14], rKnee: [0.06, 0, 0], rAnkle: [0.35, 0, 0], lHip: [-0.04, 0, -0.06], lKnee: [0.12, 0, 0], lShoulder: [-0.9, 0, -0.48], rShoulder: [0.35, 0, 0.45] },
    { pelvisY: 0.02, spine: [-0.14, 0.18, -0.06], chest: [-0.10, 0.12, -0.04], rHip: [-0.82, 0, 0.10], rKnee: [1.10, 0, 0], lShoulder: [-0.75, 0, -0.32], rShoulder: [-0.65, 0, 0.32] },
    { pelvisY: 0, spine: [0.04, 0, 0], rHip: [0, 0, 0], rKnee: [0.18, 0, 0], lHip: [-0.12, 0, -0.06], lKnee: [0.22, 0, 0] },
  ];
  const comboFrames: PoseFrame[] = isPangu
    ? [
        { pelvisY: -0.08, pelvisRot: [0, -0.15, 0], spine: [0.28, -0.35, 0], chest: [0.2, -0.28, 0], lShoulder: [-0.9, 0, -0.45], rShoulder: [-0.4, 0, 0.55], lElbow: [-1.15, 0, 0], rElbow: [-1.25, 0, 0] },
        { pelvisY: -0.04, pelvisRot: [0, 0.22, 0], spine: [0.38, 0.32, 0], chest: [0.26, 0.24, 0], lShoulder: [0.25, 0, -0.35], rShoulder: [-1.25, 0, 0.4], rElbow: [-1.15, 0, 0], rHip: [0.45, 0, 0], lHip: [-0.38, 0, 0] },
        { pelvisY: 0, pelvisRot: [0, 0.12, 0], spine: [0.06, 0, 0] },
      ]
    : [
        { pelvisY: -0.02, pelvisRot: [0, -0.14, 0], spine: [0.14, -0.28, 0], chest: [0.12, -0.28, 0], lShoulder: [-1.62, 0, -0.05], lElbow: [-0.08, 0, 0], rShoulder: [0.35, 0, 0.15] },
        { pelvisY: 0.01, pelvisRot: [0, 0.20, 0], spine: [0.16, 0.32, 0], chest: [0.14, 0.3, 0], rShoulder: [-1.68, 0, 0.05], rElbow: [-0.08, 0, 0], lShoulder: [0.35, 0, -0.15] },
        { pelvisY: 0.02, pelvisRot: [0, -0.16, 0], spine: [0.18, -0.26, 0], chest: [0.16, -0.24, 0], lShoulder: [-1.68, 0, -0.05], rShoulder: [-1.48, 0, 0.05] },
        { pelvisY: 0, pelvisRot: [0, 0.12, 0], spine: [0.04, 0, 0] },
      ];

  // 13. SPECIAL START / CHARGE / EXECUTE
  const specialStartFrames: PoseFrame[] = isPangu
    ? [
        { pelvisY: -0.04, spine: [-0.14, -0.06, 0], chest: [-0.1, -0.05, 0], rHip: [-0.82, 0, 0.14], rKnee: [1.08, 0, 0], lClavicle: [0, 0, 0.12], lShoulder: [-1.05, 0, -0.52], rClavicle: [0, 0, -0.12], rShoulder: [-0.62, 0, 0.48] },
        { pelvisY: -0.02, spine: [-0.28, -0.18, 0], chest: [-0.2, -0.14, 0], head: [0.16, 0.14, 0], rHip: [-1.34, 0, 0.16], rKnee: [1.38, 0, 0], lShoulder: [-1.32, 0, -0.72], rShoulder: [0.34, 0, 0.54], lWrist: [0, 0, 0.2], rWrist: [0, 0, -0.2] },
      ]
    : isDirty
    ? [
        { pelvisY: -0.12, spine: [0.18, 0, 0], chest: [0.14, 0, 0], lHip: [-0.46, 0, -0.08], lKnee: [0.88, 0, 0], rHip: [-0.46, 0, 0.08], rKnee: [0.88, 0, 0] },
        { pelvisY: -0.22, spine: [0.36, -0.08, 0], chest: [0.24, -0.06, 0], head: [-0.28, 0.08, 0], lShoulder: [-1.24, 0, -0.42], rShoulder: [-1.24, 0, 0.42], lHip: [-0.72, 0, -0.14], lKnee: [1.32, 0, 0], rHip: [-0.72, 0, 0.14], rKnee: [1.32, 0, 0] },
      ]
    : [
        { pelvisY: -0.08, pelvisRot: [0, -0.12, 0], spine: [0.14, -0.18, 0], chest: [0.12, -0.18, 0], lClavicle: [0, 0, 0.15], lShoulder: [-1.42, 0, -0.55], lElbow: [-1.15, 0, 0], rClavicle: [0, 0, -0.15], rShoulder: [-1.42, 0, 0.55], rElbow: [-1.15, 0, 0], lHip: [-0.38, 0, -0.1], lKnee: [0.74, 0, 0], rHip: [-0.38, 0, 0.1], rKnee: [0.74, 0, 0] },
        { pelvisY: -0.14, pelvisRot: [0, -0.22, 0], spine: [-0.16, -0.24, 0], chest: [-0.14, -0.2, 0], head: [-0.14, 0.18, 0], lClavicle: [0, 0, 0.22], lShoulder: [-2.45, 0, -0.45], lElbow: [-0.42, 0, 0], rClavicle: [0, 0, -0.22], rShoulder: [-2.45, 0, 0.45], rElbow: [-0.42, 0, 0], lHip: [-0.52, 0, -0.12], lKnee: [0.98, 0, 0], rHip: [-0.52, 0, 0.12], rKnee: [0.98, 0, 0] },
      ];

  const specialChargeFrames: PoseFrame[] = isPangu
    ? [
        { pelvisY: 0.03, spine: [-0.28, -0.18, 0], chest: [-0.2, -0.14, 0], rHip: [-1.4, 0, 0.14], rKnee: [1.44, 0, 0], lShoulder: [-1.36, 0, -0.78], rShoulder: [0.42, 0, 0.58] },
        { pelvisY: -0.04, spine: [-0.36, -0.24, 0], chest: [-0.26, -0.18, 0], head: [-0.14, 0.16, 0], rHip: [-1.52, 0, 0.14], rKnee: [1.56, 0, 0], lShoulder: [-1.48, 0, -0.88], rShoulder: [0.54, 0, 0.66] },
        { pelvisY: 0.03, spine: [-0.28, -0.18, 0], chest: [-0.2, -0.14, 0], rHip: [-1.4, 0, 0.14], rKnee: [1.44, 0, 0], lShoulder: [-1.36, 0, -0.78], rShoulder: [0.42, 0, 0.58] },
      ]
    : isDoubleFire || isSukha
    ? [
        { pelvisY: -0.10, spine: [0.14, 0, -0.05], chest: [0.12, 0, 0], lShoulder: [-1.22, 0, 0.42], lElbow: [-1.18, 0, 0], rShoulder: [-1.22, 0, -0.42], rElbow: [-1.18, 0, 0], lHip: [-0.4, 0, -0.16], lKnee: [0.75, 0, 0], rHip: [-0.4, 0, 0.16], rKnee: [0.75, 0, 0] },
        { pelvisY: -0.16, spine: [0.22, 0, 0.06], chest: [0.18, 0, 0], head: [-0.18, 0, 0], lClavicle: [0, 0, 0.16], lShoulder: [-1.34, 0, 0.52], lElbow: [-1.24, 0, 0], rClavicle: [0, 0, -0.16], rShoulder: [-1.34, 0, -0.52], rElbow: [-1.24, 0, 0], lHip: [-0.46, 0, -0.18], lKnee: [0.85, 0, 0], rHip: [-0.46, 0, 0.18], rKnee: [0.85, 0, 0] },
        { pelvisY: -0.10, spine: [0.14, 0, -0.05], chest: [0.12, 0, 0], lShoulder: [-1.22, 0, 0.42], lElbow: [-1.18, 0, 0], rShoulder: [-1.22, 0, -0.42], rElbow: [-1.18, 0, 0], lHip: [-0.4, 0, -0.16], lKnee: [0.75, 0, 0], rHip: [-0.4, 0, 0.16], rKnee: [0.75, 0, 0] },
      ]
    : [
        { pelvisY: -0.16, pelvisRot: [0, -0.14, 0], spine: [0.30, -0.16, -0.08], chest: [0.24, -0.14, 0], head: [-0.26, 0.12, 0.1], lClavicle: [0, 0, 0.14], lShoulder: [-1.38, 0, -0.48], lElbow: [-0.62, 0, 0], rClavicle: [0, 0, -0.14], rShoulder: [-1.22, 0, 0.48], rElbow: [-0.62, 0, 0], lHip: [-0.66, 0, -0.14], lKnee: [1.24, 0, 0], rHip: [-0.66, 0, 0.14], rKnee: [1.24, 0, 0] },
        { pelvisY: -0.20, pelvisRot: [0, 0.14, 0], spine: [0.34, 0.16, 0.08], chest: [0.26, 0.14, 0], head: [-0.28, -0.12, -0.1], lClavicle: [0, 0, 0.18], lShoulder: [-1.24, 0, -0.52], lElbow: [-0.55, 0, 0], rClavicle: [0, 0, -0.18], rShoulder: [-1.38, 0, 0.52], rElbow: [-0.55, 0, 0], lHip: [-0.68, 0, -0.14], lKnee: [1.28, 0, 0], rHip: [-0.68, 0, 0.14], rKnee: [1.28, 0, 0] },
        { pelvisY: -0.16, pelvisRot: [0, -0.14, 0], spine: [0.30, -0.16, -0.08], chest: [0.24, -0.14, 0], head: [-0.26, 0.12, 0.1], lClavicle: [0, 0, 0.14], lShoulder: [-1.38, 0, -0.48], lElbow: [-0.62, 0, 0], rClavicle: [0, 0, -0.14], rShoulder: [-1.22, 0, 0.48], rElbow: [-0.62, 0, 0], lHip: [-0.66, 0, -0.14], lKnee: [1.24, 0, 0], rHip: [-0.66, 0, 0.14], rKnee: [1.24, 0, 0] },
      ];

  const specialExecFrames: PoseFrame[] = isPangu
    ? [
        { pelvisY: 0.16, pelvisRot: [0, 0.18, 0], spine: [-0.28, 0.22, 0], chest: [-0.18, 0.18, 0], rHip: [-1.76, 0, 0.12], rKnee: [0.05, 0, 0], rAnkle: [0.38, 0, 0], lHip: [0.46, 0, 0], lKnee: [0.42, 0, 0], lShoulder: [-1.12, 0, -0.62], rShoulder: [0.58, 0, 0.52] },
        { pelvisY: 0.08, pelvisRot: [0, 0.12, 0], spine: [-0.2, 0.18, 0], chest: [-0.12, 0.14, 0], rHip: [-1.72, 0, 0.1], rKnee: [0.05, 0, 0], rAnkle: [0.35, 0, 0], lHip: [0.38, 0, 0], lKnee: [0.34, 0, 0], lShoulder: [-0.88, 0, -0.48], rShoulder: [0.42, 0, 0.38] },
      ]
    : [
        { pelvisY: 0.08, pelvisRot: [0, 0.26, 0], spine: [0.28, 0.28, 0], chest: [0.22, 0.24, 0], head: [-0.22, -0.18, 0], lClavicle: [0, -0.16, 0], lShoulder: [-1.68, 0, -0.08], lElbow: [-0.04, 0, 0], lWrist: [0.18, 0, 0], rClavicle: [0, 0.16, 0], rShoulder: [-1.68, 0, 0.08], rElbow: [-0.04, 0, 0], rWrist: [0.18, 0, 0], lHip: [-0.42, 0, -0.08], lKnee: [0.68, 0, 0], rHip: [0.32, 0, 0.08], rKnee: [0.28, 0, 0] },
        { pelvisY: 0.02, pelvisRot: [0, 0.14, 0], spine: [0.16, 0.12, 0], chest: [0.12, 0.12, 0], lShoulder: [-1.54, 0, -0.16], rShoulder: [-1.54, 0, 0.16], lHip: [-0.2, 0, -0.06], lKnee: [0.36, 0, 0], rHip: [0.14, 0, 0.06] },
      ];

  const superFrames: PoseFrame[] = [
    { pelvisY: -0.14, pelvisRot: [0, -0.28, 0], spine: [-0.22, -0.34, 0], chest: [-0.18, -0.28, 0], head: [-0.12, 0.22, 0], lClavicle: [0, 0, 0.24], lShoulder: [-2.48, 0, -0.58], rClavicle: [0, 0, -0.24], rShoulder: [-2.48, 0, 0.58], lHip: [-0.36, 0, -0.14], lKnee: [0.68, 0, 0], rHip: [-0.36, 0, 0.14], rKnee: [0.68, 0, 0] },
    { pelvisY: 0.26, pelvisRot: [0, 0.16, 0], spine: [-0.12, 0.18, 0], chest: [-0.08, 0.14, 0], head: [-0.18, 0, 0], lShoulder: [-2.78, 0, -0.34], lElbow: [-0.12, 0, 0], rShoulder: [-2.78, 0, 0.34], rElbow: [-0.12, 0, 0], lHip: [-0.52, 0, -0.08], lKnee: [0.95, 0, 0], rHip: [-0.28, 0, 0.08], rKnee: [0.62, 0, 0] },
    { pelvisY: 0.09, pelvisRot: [0, 0.38, 0], spine: [0.30, 0.38, 0], chest: [0.24, 0.30, 0], head: [-0.22, -0.24, 0], lClavicle: [0, -0.2, 0], lShoulder: [-1.66, 0, -0.12], lElbow: [-0.04, 0, 0], rClavicle: [0, 0.2, 0], rShoulder: [-1.66, 0, 0.12], rElbow: [-0.04, 0, 0], lHip: [-0.48, 0, -0.1], lKnee: [0.78, 0, 0], rHip: [0.36, 0, 0.1], rKnee: [0.3, 0, 0] },
    { pelvisY: -0.02, pelvisRot: [0, 0.14, 0], spine: [0.12, 0.12, 0], chest: [0.1, 0.1, 0], lShoulder: [-1.38, 0, -0.18], rShoulder: [-1.38, 0, 0.18] },
  ];

  // 14. HURT / KNOCKBACK / KO / RECOVERY
  const hurtFrames: PoseFrame[] = [
    { pelvisY: -0.07, spine: [-0.3, -0.16, 0.12], chest: [-0.26, -0.14, 0.1], neck: [-0.2, 0.1, 0], head: [-0.34, 0.2, 0.18], lShoulder: [0.4, 0, -0.7], lElbow: [-0.28, 0, 0], rShoulder: [0.4, 0, 0.7], rElbow: [-0.28, 0, 0], lHip: [-0.2, 0, -0.1], lKnee: [0.44, 0, 0], rHip: [-0.14, 0, 0.1], rKnee: [0.34, 0, 0] },
    { pelvisY: -0.09, spine: [-0.22, 0.12, -0.1], chest: [-0.18, 0.1, -0.08], head: [-0.28, -0.18, -0.12], lShoulder: [0.25, 0, -0.52], lElbow: [-0.62, 0, 0], rShoulder: [0.25, 0, 0.52], rElbow: [-0.62, 0, 0], lHip: [-0.26, 0, -0.08], lKnee: [0.5, 0, 0], rHip: [-0.16, 0, 0.08], rKnee: [0.4, 0, 0] },
    { pelvisY: -0.04, spine: [0.16, 0.06, 0], chest: [0.12, 0.04, 0], head: [0.14, 0, 0], lShoulder: [-0.55, 0, 0.3], lElbow: [-1.15, 0, 0], rShoulder: [-0.55, 0, -0.3], rElbow: [-1.15, 0, 0] },
    { pelvisY: 0, spine: [0.04, 0, 0], lShoulder: [-0.7, 0, -0.2], rShoulder: [-0.7, 0, 0.2] },
  ];

  const knockbackFrames: PoseFrame[] = [
    { pelvisY: 0.12, pelvisRot: [0, 0, 0.62], spine: [-0.34, -0.14, 0], chest: [-0.24, -0.1, 0], head: [-0.38, 0.16, 0], lShoulder: [-1.6, 0, -0.82], rShoulder: [-1.6, 0, 0.82], lHip: [-0.54, 0, 0], lKnee: [0.9, 0, 0], rHip: [-0.24, 0, 0], rKnee: [0.7, 0, 0] },
    { pelvisY: 0.04, pelvisRot: [0, 0, 1.02], spine: [-0.26, 0.1, 0], chest: [-0.2, 0.08, 0], head: [-0.3, -0.12, 0], lShoulder: [-1.85, 0, -0.9], rShoulder: [-1.85, 0, 0.9] },
    { pelvisY: 0, pelvisRot: [0, 0, 1.2], spine: [-0.18, 0, 0], lShoulder: [-1.6, 0, -0.8], rShoulder: [-1.6, 0, 0.8] },
  ];

  const koFrames: PoseFrame[] = [
    { pelvisY: -0.16, pelvisRot: [0, 0, 0.65], spine: [-0.24, 0, 0], chest: [-0.16, 0, 0], head: [-0.22, 0, 0], lShoulder: [-1.45, 0, -0.85], rShoulder: [-1.45, 0, 0.85], lKnee: [0.35, 0, 0], rKnee: [0.42, 0, 0] },
    { pelvisY: -0.42, pelvisRot: [0, 0, 1.15], spine: [-0.12, 0, 0], chest: [-0.08, 0, 0], lShoulder: [-0.9, 0, -0.82], rShoulder: [-0.9, 0, 0.82], lKnee: [0.28, 0, 0], rKnee: [0.38, 0, 0] },
    { pelvisY: -0.68, pelvisRot: [0, 0, Math.PI * 0.48], spine: [0.04, 0, 0], lShoulder: [-0.4, 0, -0.75], rShoulder: [-0.4, 0, 0.75], lKnee: [0.22, 0, 0], rKnee: [0.35, 0, 0] },
  ];

  const recoveryFrames: PoseFrame[] = [
    { pelvisY: -0.28, pelvisRot: [0, 0, 0.35], spine: [0.36, 0, 0], chest: [0.24, 0, 0], lHip: [-0.75, 0, 0], lKnee: [1.25, 0, 0], rHip: [-0.48, 0, 0], rKnee: [0.98, 0, 0], lShoulder: [-0.95, 0, -0.35], rShoulder: [-0.95, 0, 0.35] },
    { pelvisY: -0.10, pelvisRot: [0, 0, 0.12], spine: [0.18, 0, 0], chest: [0.12, 0, 0], lHip: [-0.36, 0, -0.06], lKnee: [0.68, 0, 0], rHip: [-0.24, 0, 0.06], rKnee: [0.54, 0, 0] },
    { pelvisY: 0, pelvisRot: [0, 0, 0], spine: [0.04, 0, 0], lHip: [-0.12, 0, 0], lKnee: [0.22, 0, 0], rHip: [-0.12, 0, 0], rKnee: [0.22, 0, 0] },
  ];

  // 15. VICTORY & DEFEAT
  const defeatFrames: PoseFrame[] = [
    { pelvisY: -0.12, spine: [0.22, 0, 0], chest: [0.16, 0, 0], head: [0.32, 0, 0], lShoulder: [-0.22, 0, -0.16], lElbow: [-0.35, 0, 0], rShoulder: [-0.22, 0, 0.16], rElbow: [-0.35, 0, 0], lHip: [-0.16, 0, -0.08], lKnee: [0.28, 0, 0], rHip: [-0.16, 0, 0.08], rKnee: [0.28, 0, 0] },
    { pelvisY: -0.15, spine: [0.28, -0.05, 0], chest: [0.2, -0.04, 0], head: [0.38, 0.06, 0], lShoulder: [-0.18, 0, -0.14], rShoulder: [-0.18, 0, 0.14], lHip: [-0.22, 0, -0.08], lKnee: [0.38, 0, 0], rHip: [-0.22, 0, 0.08], rKnee: [0.38, 0, 0] },
  ];

  const victoryFrames: PoseFrame[] = isPangu
    ? [
        { pelvisY: 0, spine: [-0.08, 0.1, 0], chest: [-0.06, 0.08, 0], head: [0.04, 0, -0.04], rHip: [-0.88, 0, 0.12], rKnee: [0.88, 0, 0], lShoulder: [-1.3, 0, -0.68], rShoulder: [-2.35, 0, 0.32], rElbow: [-0.38, 0, 0] },
        { pelvisY: 0.12, spine: [-0.14, -0.06, 0], chest: [-0.1, -0.05, 0], head: [-0.06, 0, 0.05], rHip: [-1.3, 0, 0.1], rKnee: [0.14, 0, 0], lShoulder: [-1.4, 0, -0.78], rShoulder: [-2.65, 0, 0.42], rElbow: [-0.18, 0, 0] },
        { pelvisY: 0, spine: [-0.08, 0.1, 0], chest: [-0.06, 0.08, 0], head: [0.04, 0, -0.04], rHip: [-0.88, 0, 0.12], rKnee: [0.88, 0, 0], lShoulder: [-1.3, 0, -0.68], rShoulder: [-2.35, 0, 0.32], rElbow: [-0.38, 0, 0] },
      ]
    : isSukha
    ? [
        { pelvisY: 0.03, spine: [-0.04, 0.06, 0], chest: [-0.03, 0.06, 0], head: [-0.04, 0, 0.06], rShoulder: [-1.35, 0, 0.12], rElbow: [-1.15, 0, 0], lShoulder: [0.2, 0, -0.32], lElbow: [-0.7, 0, 0] },
        { pelvisY: 0.14, spine: [-0.08, -0.06, 0], chest: [-0.06, -0.06, 0], head: [0.04, 0, -0.06], rShoulder: [-1.5, 0, 0.18], rElbow: [-1.05, 0, 0], lShoulder: [-2.35, 0, -0.42], lElbow: [-0.28, 0, 0] },
        { pelvisY: 0.03, spine: [-0.04, 0.06, 0], chest: [-0.03, 0.06, 0], head: [-0.04, 0, 0.06], rShoulder: [-1.35, 0, 0.12], rElbow: [-1.15, 0, 0], lShoulder: [0.2, 0, -0.32], lElbow: [-0.7, 0, 0] },
      ]
    : [
        { pelvisY: 0, spine: [-0.06, 0, 0], chest: [-0.06, 0, 0], lShoulder: [-2.55, 0, -0.42], lElbow: [-0.2, 0, 0], rShoulder: [-2.55, 0, 0.42], rElbow: [-0.2, 0, 0] },
        { pelvisY: 0.16, spine: [-0.1, 0, 0.05], chest: [-0.08, 0, 0.04], lShoulder: [-2.75, 0, -0.52], lElbow: [-0.1, 0, 0], rShoulder: [-2.35, 0, 0.34], rElbow: [-0.3, 0, 0] },
        { pelvisY: 0, spine: [-0.06, 0, 0], chest: [-0.06, 0, 0], lShoulder: [-2.55, 0, -0.42], lElbow: [-0.2, 0, 0], rShoulder: [-2.55, 0, 0.42], rElbow: [-0.2, 0, 0] },
      ];

  const victoryThunderUppercutFrames: PoseFrame[] = [
    { pelvisY: -0.06, spine: [0.1, -0.25, 0], chest: [0.08, -0.22, 0], rShoulder: [0.35, 0, 0.22], rElbow: [-1.15, 0, 0], lShoulder: [-0.7, 0, -0.22] },
    { pelvisY: 0.14, spine: [-0.12, 0.22, 0], chest: [-0.1, 0.18, 0], head: [-0.1, 0, 0], rShoulder: [-2.9, 0, 0.18], rElbow: [-0.08, 0, 0], lShoulder: [-0.88, 0, -0.42], rHip: [-0.2, 0, 0.08], lHip: [0.14, 0, -0.08] },
    { pelvisY: 0.04, spine: [-0.06, 0.1, 0], rShoulder: [-2.4, 0, 0.32], rElbow: [-0.82, 0, 0], lShoulder: [-1.05, 0, -0.38], lElbow: [-0.95, 0, 0] },
  ];
  const victoryRoyalSaluteFrames: PoseFrame[] = [
    { pelvisY: 0, spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [0.15, 0, 0], rShoulder: [-1.35, 0, -0.5], rElbow: [-1.42, 0, 0], lShoulder: [0.22, 0, -0.2] },
    { pelvisY: 0.05, spine: [-0.08, 0.12, 0], chest: [-0.06, 0.1, 0], head: [-0.08, -0.1, 0], rShoulder: [-2.5, 0, 0.5], rElbow: [-0.15, 0, 0], lShoulder: [-1.0, 0, -0.42], lElbow: [-0.82, 0, 0] },
    { pelvisY: 0, spine: [-0.04, 0.08, 0], rShoulder: [-2.3, 0, 0.42], rElbow: [-0.25, 0, 0], lShoulder: [-0.82, 0, -0.32] },
  ];
  const victoryBackflipFrames: PoseFrame[] = [
    { pelvisY: -0.18, spine: [0.24, 0, 0], chest: [0.18, 0, 0], lHip: [-0.68, 0, 0], lKnee: [1.28, 0, 0], rHip: [-0.68, 0, 0], rKnee: [1.28, 0, 0] },
    { pelvisY: 0.42, pelvisRot: [-Math.PI, 0, 0], spine: [-0.3, 0, 0], chest: [-0.2, 0, 0], lShoulder: [-2.15, 0, -0.45], rShoulder: [-2.15, 0, 0.45], lHip: [-1.05, 0, 0], lKnee: [1.45, 0, 0], rHip: [-1.05, 0, 0], rKnee: [1.45, 0, 0] },
    { pelvisY: -0.04, pelvisRot: [-Math.PI * 2, 0, 0], spine: [0.08, 0, 0], lShoulder: [-1.55, 0, -0.6], rShoulder: [-1.55, 0, 0.6], lHip: [-0.32, 0, -0.12], lKnee: [0.6, 0, 0], rHip: [-0.32, 0, 0.12], rKnee: [0.6, 0, 0] },
  ];
  const victoryTrophyRaiseFrames: PoseFrame[] = [
    { pelvisY: 0.04, spine: [-0.06, 0, 0], lShoulder: [-2.7, 0, -0.32], lElbow: [-0.2, 0, 0], rShoulder: [-2.7, 0, 0.32], rElbow: [-0.2, 0, 0] },
    { pelvisY: 0.24, spine: [-0.1, 0, 0], chest: [-0.08, 0, 0], head: [-0.14, 0, 0], lShoulder: [-2.98, 0, -0.22], lElbow: [-0.08, 0, 0], rShoulder: [-2.98, 0, 0.22], rElbow: [-0.08, 0, 0] },
    { pelvisY: 0.1, spine: [-0.06, 0, 0], lShoulder: [-2.76, 0, -0.32], lElbow: [-0.18, 0, 0], rShoulder: [-2.76, 0, 0.32], rElbow: [-0.18, 0, 0] },
  ];

  return {
    idle: buildClipFromKeyframes('idle', [0, 0.40, 0.80, 1.20, 1.60], idleFrames, basePelvisY, { loop: true, subSteps: 3 }),
    combat_stance: buildClipFromKeyframes('combat_stance', [0, 0.38, 0.76], combatStanceFrames, basePelvisY, { loop: true, subSteps: 3 }),
    walk: buildClipFromKeyframes('walk', [0, 0.11, 0.22, 0.33, 0.44, 0.55, 0.66, 0.77, 0.88], walkFrames, basePelvisY, { loop: true, subSteps: 2 }),
    walk_back: buildClipFromKeyframes('walk_back', [0, 0.14, 0.28, 0.42, 0.56, 0.70], walkBackFrames, basePelvisY, { loop: true, subSteps: 2 }),
    strafe_left: buildClipFromKeyframes('strafe_left', [0, 0.22, 0.44], strafeLeftFrames, basePelvisY, { loop: true, subSteps: 3 }),
    strafe_right: buildClipFromKeyframes('strafe_right', [0, 0.22, 0.44], strafeRightFrames, basePelvisY, { loop: true, subSteps: 3 }),
    run: buildClipFromKeyframes('run', [0, 0.125, 0.25, 0.375, 0.50], runFrames, basePelvisY, { loop: true, subSteps: 3 }),
    jump: buildClipFromKeyframes('jump', [0, 0.26, 0.52], jumpFrames, basePelvisY, { loop: true, subSteps: 2 }),
    crouch: buildClipFromKeyframes('crouch', [0, 0.45, 0.90], crouchFrames, basePelvisY, { loop: true, subSteps: 2 }),
    block: buildClipFromKeyframes('block', [0, 0.35, 0.70], blockFrames, basePelvisY, { loop: true, subSteps: 2 }),
    perfect_block: buildClipFromKeyframes('perfect_block', [0, 0.20], perfectBlockFrames, basePelvisY, { loop: false, subSteps: 3 }),
    attack_light: buildClipFromKeyframes('attack_light', [0, 0.06, 0.12, 0.24], lightFrames, basePelvisY, { loop: false, subSteps: 2 }),
    attack_heavy: buildClipFromKeyframes('attack_heavy', [0, 0.14, 0.24, 0.42], heavyFrames, basePelvisY, { loop: false, subSteps: 2 }),
    attack_kick: buildClipFromKeyframes('attack_kick', [0, 0.12, 0.26, 0.38], kickFrames, basePelvisY, { loop: false, subSteps: 2 }),
    attack_combo: buildClipFromKeyframes(
      'attack_combo',
      comboFrames.length === 4 ? [0, 0.08, 0.16, 0.28] : [0, 0.14, 0.30],
      comboFrames,
      basePelvisY,
      { loop: false, subSteps: 2 }
    ),
    special_start: buildClipFromKeyframes('special_start', [0, 0.16], specialStartFrames, basePelvisY, { loop: false, subSteps: 3 }),
    special_charge: buildClipFromKeyframes('special_charge', [0, 0.15, 0.30], specialChargeFrames, basePelvisY, { loop: true, subSteps: 2 }),
    attack_special: buildClipFromKeyframes('attack_special', [0, 0.32], specialExecFrames, basePelvisY, { loop: false, subSteps: 3 }),
    attack_super: buildClipFromKeyframes('attack_super', [0, 0.12, 0.24, 0.38], superFrames, basePelvisY, { loop: false, subSteps: 3 }),
    hurt: buildClipFromKeyframes('hurt', [0, 0.06, 0.15, 0.26], hurtFrames, basePelvisY, { loop: false, subSteps: 2 }),
    knockback: buildClipFromKeyframes('knockback', [0, 0.15, 0.34], knockbackFrames, basePelvisY, { loop: false, subSteps: 2 }),
    recovery: buildClipFromKeyframes('recovery', [0, 0.12, 0.26], recoveryFrames, basePelvisY, { loop: false, subSteps: 2 }),
    ko: buildClipFromKeyframes('ko', [0, 0.16, 0.38], koFrames, basePelvisY, { loop: false, subSteps: 2 }),
    defeat: buildClipFromKeyframes('defeat', [0, 0.55], defeatFrames, basePelvisY, { loop: false, subSteps: 3 }),
    victory: buildClipFromKeyframes('victory', [0, 0.38, 0.76], victoryFrames, basePelvisY, { loop: true, subSteps: 3 }),
    victory_thunder_uppercut: buildClipFromKeyframes('victory_thunder_uppercut', [0, 0.26, 0.68], victoryThunderUppercutFrames, basePelvisY, { loop: true, subSteps: 2 }),
    victory_royal_salute: buildClipFromKeyframes('victory_royal_salute', [0, 0.34, 0.74], victoryRoyalSaluteFrames, basePelvisY, { loop: true, subSteps: 2 }),
    victory_champion_backflip: buildClipFromKeyframes('victory_champion_backflip', [0, 0.34, 0.74], victoryBackflipFrames, basePelvisY, { loop: false, subSteps: 3 }),
    victory_trophy_raise: buildClipFromKeyframes('victory_trophy_raise', [0, 0.38, 0.78], victoryTrophyRaiseFrames, basePelvisY, { loop: true, subSteps: 2 }),
  };
}

export function buildFighter3D(
  partyId: PartyId,
  slot: 1 | 2 = 1,
  customization?: FighterCustomization
): Fighter3DRig {
  const profile = getFighterProfile(partyId);
  const pal = profile.palette;
  const outfitItem = getStoreItem(customization?.outfitId);
  const glovesItem = getStoreItem(customization?.glovesId);
  const shoesItem = getStoreItem(customization?.shoesId);
  const hairItem = getStoreItem(customization?.hairstyleId);
  const accItem = getStoreItem(customization?.accessoryId);
  const vfxItem = getStoreItem(customization?.specialVfxId);
  const victoryItem = getStoreItem(customization?.victoryAnimId);

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const materialsToFlash: THREE.MeshStandardMaterial[] = [];
  const baseEmissives: THREE.Color[] = [];
  const specialParts: THREE.Object3D[] = [];

  const registerFlash = (mat: THREE.MeshStandardMaterial) => {
    materialsToFlash.push(mat);
    baseEmissives.push(mat.emissive.clone());
    return mat;
  };

  const p = getFighterProportions(partyId);
  const isPangu = partyId === 'pangu';
  const isDirty = partyId === 'tattiman';
  const isSukha = partyId === 'sukhaman';
  const isDoubleFire = partyId === 'doublefire';

  // Contact shadow disc grounded at y = 0.015
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(partyId === 'samosa' ? 0.56 : 0.46, 28),
    shadowMat
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  // Smooth artifact-free PBR DataTextures (zero checkerboard or periodic stripes)
  const skinNormal = getSmoothSkinNormalMap();
  const skinRough = getSmoothSkinRoughnessMap();
  const clothNormal = getSmoothClothNormalMap();
  const leatherNormal = getSmoothLeatherNormalMap();
  const leatherRough = getSmoothLeatherRoughnessMap();
  const metalNormal = getSmoothMetalNormalMap();
  const metalRough = getSmoothMetalRoughnessMap();

  const skinTex = createDetailedBodySkinTexture(pal.skin);
  const primaryTex = createTailoredClothTexture(pal.primary, {
    placket: partyId === 'jhadu' || partyId === 'doublefire',
    foldShadow: 0.12,
    tailoredDrape: true,
  });
  const whiteClothTex = createTailoredClothTexture(
    partyId === 'bjp' ? '#EAE1D3' : '#CFD8E3',
    {
      placket: partyId === 'bjp' || partyId === 'congress' || partyId === 'tattiman',
      chestPocket: partyId === 'bjp' || partyId === 'tattiman',
      stitchHex: partyId === 'bjp' ? 'rgba(107,87,68,0.30)' : 'rgba(71,85,105,0.32)',
      foldShadow: partyId === 'bjp' ? 0.08 : 0.12,
      bjpTailored: partyId === 'bjp',
      tailoredDrape: true,
    }
  );
  const saffronVestMat =
    partyId === 'bjp'
      ? registerFlash(
          createFabricMaterial({
            profile: 'woven',
            map: createSaffronWaistcoatTexture512(),
            sheenColor: 0xfdba74,
          })
        )
      : null;

  const chitinTorsoMat =
    partyId === 'cockroach'
      ? registerFlash(
          createFabricMaterial({
            profile: 'chitin',
            map: createChitinArmorTexture512(),
            sheenColor: 0x84cc16,
          })
        )
      : null;

  const cyberSuitMat =
    partyId === 'wifi'
      ? registerFlash(
          createFabricMaterial({
            profile: 'sportswear',
            map: createCyberSuitTexture512(),
            sheenColor: 0x06b6d4,
            metalnessOverride: 0.18,
            roughnessOverride: 0.62,
          })
        )
      : null;

  const skinMat = registerFlash(
    new THREE.MeshPhysicalMaterial({
      map: skinTex,
      normalMap: skinNormal,
      normalScale: new THREE.Vector2(0.52, 0.52),
      roughnessMap: skinRough,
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

  const primaryMat = registerFlash(
    createFabricMaterial({
      profile: isDoubleFire ? 'sportswear' : 'cotton',
      map: primaryTex,
      sheenColor: pal.primary,
    })
  );

  const whiteMat = registerFlash(
    createFabricMaterial({
      profile: 'cotton',
      map: whiteClothTex,
      sheenColor: 0xcbd5e1,
    })
  );

  const accentMat = registerFlash(
    createFabricMaterial({
      profile: 'metal',
      color: pal.accent,
      roughnessOverride: 0.32,
      metalnessOverride: 0.84,
    })
  );

  const darkClothMat = registerFlash(
    createFabricMaterial({
      profile: 'cotton',
      color: 0x161e2e,
      sheenColor: 0x334155,
      roughnessOverride: 0.86,
    })
  );

  const denimMat = registerFlash(
    createFabricMaterial({
      profile: 'denim',
      map: createTailoredDenimTexture512(),
      sheenColor: 0x3b82f6,
    })
  );

  const plaidMat = registerFlash(
    createFabricMaterial({
      profile: 'cotton',
      map: createPlaidShirtTexture512(),
      sheenColor: 0x94a3b8,
    })
  );

  const pinstripeMat = registerFlash(
    createFabricMaterial({
      profile: 'sportswear',
      map: createPinstripeJerseyTexture512(),
      sheenColor: 0xcbd5e1,
    })
  );

  const dirtyShirtMat = registerFlash(
    createFabricMaterial({
      profile: 'cotton',
      map: createDirtyShirtTexture(),
      sheenColor: 0x93c5fd,
    })
  );

  const sleeve01Mat = registerFlash(
    createFabricMaterial({
      profile: 'sportswear',
      map: createJerseySleeveNumberTexture(),
      sheenColor: 0x475569,
    })
  );

  const kalavaRedMat = createFabricMaterial({
    profile: 'woven',
    color: 0xb91c1c,
    sheenColor: 0xfacc15,
  });

  // --- 19-BONE FULL HUMANOID SKELETON (Matches humanoidBuilder bind-pose coords exactly) ---
  const pelvis = new THREE.Bone();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, p.pelvisY, 0);
  bodyPivot.add(pelvis);

  const spine = new THREE.Bone();
  spine.name = 'spine';
  spine.position.set(0, p.spineLen, 0);
  pelvis.add(spine);

  const chest = new THREE.Bone();
  chest.name = 'chest';
  chest.position.set(0, p.chestLen * 0.35, 0);
  spine.add(chest);

  const neck = new THREE.Bone();
  neck.name = 'neck';
  neck.position.set(0, p.chestLen * 0.65, 0);
  chest.add(neck);

  const head = new THREE.Bone();
  head.name = 'head';
  head.position.set(0, p.neckLen, 0);
  neck.add(head);

  const lClavicle = new THREE.Bone();
  lClavicle.name = 'lClavicle';
  lClavicle.position.set(-p.shoulderHalfW * 0.32, p.chestLen * 0.65 - 0.03, 0);
  chest.add(lClavicle);

  const lShoulder = new THREE.Bone();
  lShoulder.name = 'lShoulder';
  lShoulder.position.set(-p.shoulderHalfW * 0.68, 0, 0);
  lClavicle.add(lShoulder);

  const lElbow = new THREE.Bone();
  lElbow.name = 'lElbow';
  lElbow.position.set(0, -p.upperArmLen, 0);
  lShoulder.add(lElbow);

  const lWrist = new THREE.Bone();
  lWrist.name = 'lWrist';
  lWrist.position.set(0, -p.foreArmLen, 0);
  lElbow.add(lWrist);

  const rClavicle = new THREE.Bone();
  rClavicle.name = 'rClavicle';
  rClavicle.position.set(p.shoulderHalfW * 0.32, p.chestLen * 0.65 - 0.03, 0);
  chest.add(rClavicle);

  const rShoulder = new THREE.Bone();
  rShoulder.name = 'rShoulder';
  rShoulder.position.set(p.shoulderHalfW * 0.68, 0, 0);
  rClavicle.add(rShoulder);

  const rElbow = new THREE.Bone();
  rElbow.name = 'rElbow';
  rElbow.position.set(0, -p.upperArmLen, 0);
  rShoulder.add(rElbow);

  const rWrist = new THREE.Bone();
  rWrist.name = 'rWrist';
  rWrist.position.set(0, -p.foreArmLen, 0);
  rElbow.add(rWrist);

  const lHip = new THREE.Bone();
  lHip.name = 'lHip';
  lHip.position.set(-p.legHipX, 0, 0);
  pelvis.add(lHip);

  const lKnee = new THREE.Bone();
  lKnee.name = 'lKnee';
  lKnee.position.set(0, -p.thighLen, 0);
  lHip.add(lKnee);

  const lAnkle = new THREE.Bone();
  lAnkle.name = 'lAnkle';
  lAnkle.position.set(0, -p.shinLen, 0);
  lKnee.add(lAnkle);

  const rHip = new THREE.Bone();
  rHip.name = 'rHip';
  rHip.position.set(p.legHipX, 0, 0);
  pelvis.add(rHip);

  const rKnee = new THREE.Bone();
  rKnee.name = 'rKnee';
  rKnee.position.set(0, -p.thighLen, 0);
  rHip.add(rKnee);

  const rAnkle = new THREE.Bone();
  rAnkle.name = 'rAnkle';
  rAnkle.position.set(0, -p.shinLen, 0);
  rKnee.add(rAnkle);

  const bones: FighterSkeletonBones = {
    pelvis,
    spine,
    chest,
    neck,
    head,
    lClavicle,
    lShoulder,
    lElbow,
    lWrist,
    rClavicle,
    rShoulder,
    rElbow,
    rWrist,
    lHip,
    lKnee,
    lAnkle,
    rHip,
    rKnee,
    rAnkle,
  };

  const boneList = [
    pelvis,
    spine,
    chest,
    neck,
    head,
    lClavicle,
    lShoulder,
    lElbow,
    lWrist,
    rClavicle,
    rShoulder,
    rElbow,
    rWrist,
    lHip,
    lKnee,
    lAnkle,
    rHip,
    rKnee,
    rAnkle,
  ];

  bodyPivot.scale.setScalar(p.statureScale);
  const ankleLocalY = p.pelvisY - p.thighLen - p.shinLen;
  bodyPivot.position.y = (0.085 - ankleLocalY) * p.statureScale;
  bodyPivot.updateMatrixWorld(true);
  const sharedSkeleton = new THREE.Skeleton(boneList);

  const bindSkinned = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const mesh = new THREE.SkinnedMesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    bodyPivot.add(mesh);
    mesh.updateMatrixWorld(true);
    mesh.bind(sharedSkeleton, mesh.matrixWorld);
    return mesh;
  };

  // --- 1. ANATOMICAL NECK SKIN ---
  bindSkinned(createNeckSkinGeometry(p), skinMat);

  // --- 2. TAILORED GARMENT TORSO ---
  const garmentStyle =
    outfitItem?.visual.styleTag === 'royal_sherwani'
      ? 'kurta_long'
      : outfitItem
      ? 'shirt_tucked'
      : partyId === 'bjp' || partyId === 'congress'
      ? 'kurta_long'
      : isPangu
      ? 'jersey'
      : 'shirt_tucked';

  const baseTorsoMat = isPangu
    ? pinstripeMat
    : isSukha
    ? plaidMat
    : isDirty
    ? dirtyShirtMat
    : isDoubleFire
    ? primaryMat
    : partyId === 'cockroach' && chitinTorsoMat
    ? chitinTorsoMat
    : partyId === 'wifi' && cyberSuitMat
    ? cyberSuitMat
    : partyId === 'bjp' || partyId === 'congress'
    ? whiteMat
    : primaryMat;

  const outfitMap = outfitItem
    ? outfitItem.visual.styleTag === 'gi_martial'
      ? createStrikerGiTexture512(
          outfitItem.visual.primaryColor,
          outfitItem.visual.secondaryColor,
          outfitItem.visual.accentColor
        )
      : outfitItem.visual.styleTag === 'street_bomber'
      ? createStreetBomberTexture512(
          outfitItem.visual.primaryColor,
          outfitItem.visual.secondaryColor,
          outfitItem.visual.accentColor
        )
      : outfitItem.visual.styleTag === 'royal_sherwani'
      ? createRoyalSherwaniTexture512(
          outfitItem.visual.primaryColor,
          outfitItem.visual.secondaryColor,
          outfitItem.visual.accentColor
        )
      : outfitItem.visual.styleTag === 'cyber_armor'
      ? createCyberDangalTexture512(
          outfitItem.visual.primaryColor,
          outfitItem.visual.secondaryColor,
          outfitItem.visual.accentColor
        )
      : null
    : null;

  const torsoMat = outfitItem
    ? registerFlash(
        createFabricMaterial({
          profile:
            outfitItem.visual.styleTag === 'royal_sherwani'
              ? 'silk'
              : outfitItem.visual.styleTag === 'street_bomber'
              ? 'leather'
              : outfitItem.visual.styleTag === 'cyber_armor'
              ? 'metal'
              : 'woven',
          color: outfitMap ? 0xffffff : outfitItem.visual.primaryColor || '#1E293B',
          map: outfitMap,
          sheenColor: outfitItem.visual.accentColor || outfitItem.visual.primaryColor || '#cbd5e1',
          roughnessOverride:
            outfitItem.visual.styleTag === 'cyber_armor'
              ? 0.34
              : outfitItem.visual.roughness ?? 0.62,
          metalnessOverride:
            outfitItem.visual.styleTag === 'cyber_armor'
              ? 0.62
              : outfitItem.visual.metalness ?? 0.14,
          emissive: 0x000000,
          emissiveIntensity: 0,
        })
      )
    : baseTorsoMat;

  bindSkinned(createTailoredGarmentTorsoGeometry(p, garmentStyle, true), torsoMat);

  // --- 3. LEATHER BELT, BELT LOOPS & CHAMFERED BUCKLE ---
  if (garmentStyle !== 'kurta_long' && !outfitItem) {
    const beltMat = registerFlash(
      createFabricMaterial({
        profile: 'leather',
        color: 0x181c24,
      })
    );
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(p.hipHalfW * 1.032, p.hipHalfW * 1.038, 0.036, 32),
      beltMat
    );
    belt.scale.set(1, 1, p.torsoDepthRatio * 1.06);
    belt.position.set(0, 0.014, -0.004);
    pelvis.add(belt);

    // 5 tailored trouser belt loops around waist
    const loopAngles = [-2.4, -1.1, 0.75, 1.85, 2.75];
    for (const ang of loopAngles) {
      const loop = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.044, 0.012), darkClothMat);
      loop.position.set(
        Math.sin(ang) * p.hipHalfW * 1.035,
        0,
        Math.cos(ang) * p.hipHalfW * 1.035
      );
      loop.rotation.y = ang;
      belt.add(loop);
    }

    const buckleMat = registerFlash(
      createFabricMaterial({
        profile: 'metal',
        color: 0xe2e8f0,
        roughnessOverride: 0.22,
        metalnessOverride: 0.90,
      })
    );
    const buckleFrame = new THREE.Group();
    buckleFrame.position.set(0, 0, p.hipHalfW * 1.045);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.007, 0.013), buckleMat);
    topBar.position.y = 0.015;
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.007, 0.013), buckleMat);
    botBar.position.y = -0.015;
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.036, 0.013), buckleMat);
    leftBar.position.x = -0.023;
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.036, 0.013), buckleMat);
    rightBar.position.x = 0.023;
    const tonguePin = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.005, 0.015), buckleMat);
    tonguePin.position.x = -0.010;
    buckleFrame.add(topBar, botBar, leftBar, rightBar, tonguePin);
    belt.add(buckleFrame);
  }

  // --- 4. CHARACTER-SPECIFIC TAILORED COSTUMES, COLLARS & ACCESSORIES ON CHEST ---
  const chestTopY = p.chestLen * 0.65;
  const chestFrontZ = p.ribHalfW * p.torsoDepthRatio * 1.13 + 0.028;
  const torsoPad = garmentStyle === 'jersey' ? 1.045 : 1.032;
  const neckCollarR = THREE.MathUtils.clamp(p.shoulderHalfW * 0.335, 0.064, 0.080);
  const torsoFrontZAt = (yLocal: number, extraPad = 1.0): number => {
    const d = p.torsoDepthRatio;
    const pad = torsoPad * extraPad;
    const tWorld = (yLocal + p.chestLen * 0.35) / p.chestLen;
    if (tWorld >= 0.87) {
      const k = THREE.MathUtils.clamp((tWorld - 0.87) / 0.13, 0, 1);
      const zLow = p.ribHalfW * d * 0.84 * pad + 0.012;
      const zHigh = neckCollarR * 1.14 + 0.005;
      return THREE.MathUtils.lerp(zLow, zHigh, k);
    }
    if (tWorld >= 0.68) {
      const k = (tWorld - 0.68) / 0.19;
      const zLow = p.ribHalfW * d * pad * 1.07 + 0.027;
      const zHigh = p.ribHalfW * d * 0.84 * pad + 0.012;
      return THREE.MathUtils.lerp(zLow, zHigh, k);
    }
    if (tWorld >= 0.36) {
      const k = (tWorld - 0.36) / 0.32;
      const zLow = THREE.MathUtils.lerp(p.waistHalfW, p.ribHalfW, 0.78) * d * pad * 1.08 + 0.026;
      const zHigh = p.ribHalfW * d * pad * 1.07 + 0.027;
      return THREE.MathUtils.lerp(zLow, zHigh, k);
    }
    const k = THREE.MathUtils.clamp(tWorld / 0.36, 0, 1);
    const zWaist = p.waistHalfW * d * pad * 1.04 - 0.010;
    const zMid = THREE.MathUtils.lerp(p.waistHalfW, p.ribHalfW, 0.78) * d * pad * 1.08 + 0.026;
    return THREE.MathUtils.lerp(zWaist, zMid, k);
  };

  if (outfitItem) {
    const outfitSecondaryMat = registerFlash(
      createFabricMaterial({
        profile: outfitItem.visual.styleTag === 'royal_sherwani' ? 'silk' : 'woven',
        color: outfitItem.visual.secondaryColor || '#DC2626',
        sheenColor: outfitItem.visual.accentColor || '#e2e8f0',
      })
    );
    const outfitAccentMat = registerFlash(
      createFabricMaterial({
        profile: 'metal',
        color: outfitItem.visual.accentColor || '#FACC15',
        roughnessOverride: 0.22,
        metalnessOverride: Math.max(0.75, outfitItem.visual.metalness ?? 0.78),
        emissive: outfitItem.visual.emissiveColor || 0x000000,
        emissiveIntensity: outfitItem.visual.emissiveColor ? 0.78 : 0,
      })
    );
    if (outfitItem.visual.styleTag === 'gi_martial') {
      // Sculpted Akhada Gi sash belt + knot + dual hanging belt tails + crossed lapels
      const sash = new THREE.Mesh(
        new THREE.TorusGeometry(p.waistHalfW * 1.045, 0.021, 10, 32),
        outfitSecondaryMat
      );
      sash.rotation.x = Math.PI / 2;
      sash.scale.set(1, p.torsoDepthRatio * 1.07, 1);
      sash.position.set(0, 0.012, -0.004);
      spine.add(sash);

      const beltKnot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), outfitSecondaryMat);
      beltKnot.scale.set(1.15, 0.9, 0.8);
      beltKnot.position.set(0.018, 0.012, p.waistHalfW * p.torsoDepthRatio * 1.09);
      spine.add(beltKnot);

      for (const s of [-1, 1]) {
        const tailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.018, 0.006, p.waistHalfW * p.torsoDepthRatio * 1.09),
          new THREE.Vector3(0.018 + s * 0.036, -0.068, p.waistHalfW * p.torsoDepthRatio * 1.12),
          new THREE.Vector3(0.018 + s * 0.056, -0.148, p.waistHalfW * p.torsoDepthRatio * 1.04),
        ]);
        spine.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.012, 8, false), outfitSecondaryMat));
      }

      const lapelCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.078, chestTopY + 0.014, 0.028),
        new THREE.Vector3(-0.026, chestTopY * 0.65, torsoFrontZAt(chestTopY * 0.65) + 0.008),
        new THREE.Vector3(0.012, chestTopY * 0.34, torsoFrontZAt(chestTopY * 0.34) + 0.008),
        new THREE.Vector3(0.078, chestTopY + 0.014, 0.028),
      ]);
      chest.add(new THREE.Mesh(new THREE.TubeGeometry(lapelCurve, 18, 0.014, 8, false), outfitSecondaryMat));
    } else if (outfitItem.visual.styleTag === 'cyber_armor') {
      // Sculpted armored collar rim + clavicular energy conduits + faceted chest core
      const armorCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(neckCollarR * 1.14, neckCollarR * 1.24, 0.034, 26, 1, true, -Math.PI * 0.85, Math.PI * 1.7),
        outfitSecondaryMat
      );
      armorCollar.position.set(0, chestTopY + 0.010, 0.005);
      chest.add(armorCollar);

      const reactorRim = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.007, 8, 20), outfitSecondaryMat);
      reactorRim.position.set(0, chestTopY * 0.45, torsoFrontZAt(chestTopY * 0.45) + 0.008);
      const reactor = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), outfitAccentMat);
      reactor.position.set(0, chestTopY * 0.45, torsoFrontZAt(chestTopY * 0.45) + 0.010);
      chest.add(reactorRim, reactor);

      for (const s of [-1, 1]) {
        const conduit = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * p.shoulderHalfW * 0.62, chestTopY - 0.015, 0.018),
          new THREE.Vector3(s * 0.054, chestTopY * 0.56, torsoFrontZAt(chestTopY * 0.56) + 0.009),
          new THREE.Vector3(s * 0.036, chestTopY * 0.45, torsoFrontZAt(chestTopY * 0.45) + 0.009),
        ]);
        chest.add(new THREE.Mesh(new THREE.TubeGeometry(conduit, 10, 0.006, 6, false), outfitAccentMat));
      }
    } else if (outfitItem.visual.styleTag === 'royal_sherwani') {
      // Gold-piped mandarin collar + 6 embossed buttons + royal chest brooch & square
      const sherwaniCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(neckCollarR * 1.12, neckCollarR * 1.22, 0.040, 28, 1, true, -Math.PI * 0.84, Math.PI * 1.68),
        torsoMat
      );
      sherwaniCollar.position.set(0, chestTopY + 0.014, 0.005);
      const collarGoldRim = new THREE.Mesh(
        new THREE.TorusGeometry(neckCollarR * 1.12, 0.0055, 8, 28, Math.PI * 1.68),
        outfitAccentMat
      );
      collarGoldRim.rotation.x = Math.PI / 2;
      collarGoldRim.rotation.z = Math.PI * 0.66;
      collarGoldRim.position.set(0, chestTopY + 0.033, 0.005);
      chest.add(sherwaniCollar, collarGoldRim);

      for (let b = 0; b < 5; b++) {
        const btnY = chestTopY - 0.024 - b * 0.052;
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.006, 12), outfitAccentMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(0, btnY, torsoFrontZAt(btnY) + 0.004);
        chest.add(btn);
      }

      const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), outfitAccentMat);
      const broY = chestTopY * 0.60;
      brooch.position.set(0.068, broY, torsoFrontZAt(broY) * 0.92 + 0.005);
      chest.add(brooch);

      for (const s of [-1, 1]) {
        const epaulet = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.068, 4, 10), outfitAccentMat);
        epaulet.rotation.z = Math.PI / 2;
        epaulet.position.set(s * p.shoulderHalfW * 0.78, chestTopY - 0.008, 0);
        chest.add(epaulet);
      }
    } else {
      // Street-Brawler Bomber: ribbed stand collar, piped front V-zipper & sculpted shoulder pads
      const standCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(neckCollarR * 1.10, neckCollarR * 1.22, 0.036, 26, 1, true, -Math.PI * 0.84, Math.PI * 1.68),
        outfitSecondaryMat
      );
      standCollar.position.set(0, chestTopY + 0.010, 0.005);
      chest.add(standCollar);

      const trimCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.078, chestTopY + 0.012, 0.025),
        new THREE.Vector3(0, chestTopY * 0.25, torsoFrontZAt(chestTopY * 0.25) + 0.008),
        new THREE.Vector3(0.078, chestTopY + 0.012, 0.025),
      ]);
      chest.add(new THREE.Mesh(new THREE.TubeGeometry(trimCurve, 16, 0.009, 8, false), outfitAccentMat));
      for (const s of [-1, 1]) {
        const shoulderPatch = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.064, 4, 10), outfitAccentMat);
        shoulderPatch.rotation.z = Math.PI / 2;
        shoulderPatch.position.set(s * p.shoulderHalfW * 0.78, chestTopY - 0.010, 0);
        chest.add(shoulderPatch);
      }
    }
  } else if (partyId === 'bjp') {
    // BJP: Tailored woven khadi saffron Modi waistcoat over crisp kurta + rolled collar piping + placket + lotus pin
    const vestMat = saffronVestMat ?? primaryMat;
    bindSkinned(createTailoredGarmentTorsoGeometry(p, 'vest_layer', true), vestMat);

    // Inner ivory kurta band collar + rolled rim piping (prevents paper-thin cylinder edge)
    const innerKurtaCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(neckCollarR * 1.05, neckCollarR * 1.13, 0.028, 26, 1, true, -Math.PI * 0.88, Math.PI * 1.76),
      whiteMat
    );
    innerKurtaCollar.position.set(0, chestTopY + 0.018, 0.005);
    chest.add(innerKurtaCollar);

    const innerCollarPiping = new THREE.Mesh(
      new THREE.TorusGeometry(neckCollarR * 1.05, 0.007, 8, 26, Math.PI * 1.76),
      whiteMat
    );
    innerCollarPiping.rotation.x = Math.PI / 2;
    innerCollarPiping.rotation.z = -Math.PI * 0.38;
    innerCollarPiping.position.set(0, chestTopY + 0.031, 0.005);
    chest.add(innerCollarPiping);

    const collarRing = new THREE.Mesh(
      new THREE.CylinderGeometry(neckCollarR * 1.15, neckCollarR * 1.25, 0.038, 28, 1, true, -Math.PI * 0.80, Math.PI * 1.60),
      vestMat
    );
    collarRing.rotation.y = Math.PI; // Open front notch at +Z so ivory kurta chest V peeks cleanly!
    collarRing.position.set(0, chestTopY + 0.008, 0.005);
    chest.add(collarRing);

    const vestCollarPiping = new THREE.Mesh(
      new THREE.TorusGeometry(neckCollarR * 1.15, 0.009, 8, 28, Math.PI * 1.60),
      vestMat
    );
    vestCollarPiping.rotation.x = Math.PI / 2;
    vestCollarPiping.rotation.z = Math.PI * 0.70;
    vestCollarPiping.position.set(0, chestTopY + 0.026, 0.005);
    chest.add(vestCollarPiping);

    const d = p.torsoDepthRatio;
    const vestPad = 1.07;
    const vestFrontZAt = (yLocal: number): number => {
      const tWorld = (yLocal + p.chestLen * 0.35) / p.chestLen;
      if (tWorld >= 0.87) {
        const k = THREE.MathUtils.clamp((tWorld - 0.87) / 0.13, 0, 1);
        const zLow = p.ribHalfW * d * 0.84 * vestPad + 0.012;
        const zHigh = neckCollarR * 1.12 + 0.005;
        return THREE.MathUtils.lerp(zLow, zHigh, k);
      }
      if (tWorld >= 0.68) {
        const k = (tWorld - 0.68) / 0.19;
        const zLow = p.ribHalfW * d * vestPad * 1.07 + 0.027;
        const zHigh = p.ribHalfW * d * 0.84 * vestPad + 0.012;
        return THREE.MathUtils.lerp(zLow, zHigh, k);
      }
      if (tWorld >= 0.36) {
        const k = (tWorld - 0.36) / 0.32;
        const zLow = THREE.MathUtils.lerp(p.waistHalfW, p.ribHalfW, 0.78) * d * vestPad * 1.08 + 0.026;
        const zHigh = p.ribHalfW * d * vestPad * 1.07 + 0.027;
        return THREE.MathUtils.lerp(zLow, zHigh, k);
      }
      const k = THREE.MathUtils.clamp(tWorld / 0.36, 0, 1);
      const zWaist = p.waistHalfW * d * vestPad * 1.04 - 0.010;
      const zMid = THREE.MathUtils.lerp(p.waistHalfW, p.ribHalfW, 0.78) * d * vestPad * 1.08 + 0.026;
      return THREE.MathUtils.lerp(zWaist, zMid, k);
    };

    const slitTopY = chestTopY + 0.012;
    const slitBotY = chestTopY * 0.74;
    const vSlitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.022, slitTopY, vestFrontZAt(slitTopY) + 0.001),
      new THREE.Vector3(-0.011, THREE.MathUtils.lerp(slitTopY, slitBotY, 0.5), vestFrontZAt(THREE.MathUtils.lerp(slitTopY, slitBotY, 0.5)) + 0.002),
      new THREE.Vector3(0, slitBotY, vestFrontZAt(slitBotY) + 0.002),
      new THREE.Vector3(0.011, THREE.MathUtils.lerp(slitTopY, slitBotY, 0.5), vestFrontZAt(THREE.MathUtils.lerp(slitTopY, slitBotY, 0.5)) + 0.002),
      new THREE.Vector3(0.022, slitTopY, vestFrontZAt(slitTopY) + 0.001),
    ]);
    chest.add(new THREE.Mesh(new THREE.TubeGeometry(vSlitCurve, 14, 0.0036, 6, false), whiteMat));

    const placketPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 5; s++) {
      const py = THREE.MathUtils.lerp(slitBotY, -0.045, s / 5);
      placketPts.push(new THREE.Vector3(0, py, vestFrontZAt(py) + 0.001));
    }
    const placketCurve = new THREE.CatmullRomCurve3(placketPts);
    chest.add(new THREE.Mesh(new THREE.TubeGeometry(placketCurve, 14, 0.0042, 8, false), vestMat));

    const pocketY = chestTopY * 0.52;
    const pocketZ = vestFrontZAt(pocketY) * 0.95 + 0.002;
    const pocketSq = new THREE.Mesh(buildSculptedCollarWingGeometry(0.032, 0.015, 0.005), whiteMat);
    pocketSq.position.set(0.068, pocketY, pocketZ);
    pocketSq.rotation.set(0, 0.34, 0.08);
    chest.add(pocketSq);

    const goldBtnMat = registerFlash(
      createFabricMaterial({
        profile: 'metal',
        color: 0xfbbf24,
        roughnessOverride: 0.24,
        metalnessOverride: 0.88,
      })
    );
    const lotusY = chestTopY * 0.63;
    const lotusPin = new THREE.Mesh(new THREE.OctahedronGeometry(0.010, 0), goldBtnMat);
    lotusPin.position.set(0.066, lotusY, vestFrontZAt(lotusY) * 0.92 + 0.004);
    chest.add(lotusPin);

    for (let b = 0; b < 4; b++) {
      const btnY = slitBotY - b * 0.056;
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.005, 12), goldBtnMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, btnY, vestFrontZAt(btnY) + 0.003);
      chest.add(btn);
    }
  } else if (isPangu) {
    // PANGU MAN: Contour-hugging V-neck jersey piping cleanly clear of chest curvature
    const vBotY = chestTopY * 0.74;
    const neckPiping = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.068, chestTopY + 0.012, 0.022),
      new THREE.Vector3(-0.036, chestTopY * 0.90, torsoFrontZAt(chestTopY * 0.90) * 0.92 + 0.004),
      new THREE.Vector3(0, vBotY, torsoFrontZAt(vBotY) + 0.004),
      new THREE.Vector3(0.036, chestTopY * 0.90, torsoFrontZAt(chestTopY * 0.90) * 0.92 + 0.004),
      new THREE.Vector3(0.068, chestTopY + 0.012, 0.022),
    ]);
    chest.add(new THREE.Mesh(new THREE.TubeGeometry(neckPiping, 18, 0.0085, 8, false), darkClothMat));
  } else if (isDirty) {
    // DIRTY MAN: Tailored folded open wing collar + contour-matched orange contrast lapel
    const collarY = chestTopY + 0.002;
    const collarZ = torsoFrontZAt(collarY) * 0.80;
    const wingGeo = buildSculptedCollarWingGeometry(0.048, 0.032, 0.006);
    for (const side of [-1, 1]) {
      const wingCollar = new THREE.Mesh(wingGeo, dirtyShirtMat);
      wingCollar.position.set(side * 0.048, collarY, collarZ);
      wingCollar.rotation.set(0.32, side * -0.48, side * 0.22);
      chest.add(wingCollar);
    }
    const lapelBotY = chestTopY * 0.52;
    const collarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.056, chestTopY - 0.002, torsoFrontZAt(chestTopY - 0.002) * 0.72),
      new THREE.Vector3(-0.044, chestTopY - 0.024, torsoFrontZAt(chestTopY - 0.024) * 0.90 + 0.004),
      new THREE.Vector3(0, lapelBotY, torsoFrontZAt(lapelBotY) + 0.005),
      new THREE.Vector3(0.044, chestTopY - 0.024, torsoFrontZAt(chestTopY - 0.024) * 0.90 + 0.004),
      new THREE.Vector3(0.056, chestTopY - 0.002, torsoFrontZAt(chestTopY - 0.002) * 0.72),
    ]);
    chest.add(new THREE.Mesh(new THREE.TubeGeometry(collarCurve, 18, 0.0085, 8, false), accentMat));
  } else if (isSukha) {
    // SUKHA MAN: Crisp tailored plaid wing collar flaps + contour-matched button line
    const collarY = chestTopY + 0.002;
    const collarZ = torsoFrontZAt(collarY) * 0.80;
    const flapGeo = buildSculptedCollarWingGeometry(0.046, 0.032, 0.006);
    for (const side of [-1, 1]) {
      const collarFlap = new THREE.Mesh(flapGeo, plaidMat);
      collarFlap.position.set(side * 0.044, collarY, collarZ);
      collarFlap.rotation.set(0.30, side * -0.46, side * 0.20);
      chest.add(collarFlap);
    }
    const vY = chestTopY - 0.045;
    const collarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.066, chestTopY + 0.012, -0.018),
      new THREE.Vector3(-0.064, chestTopY - 0.005, torsoFrontZAt(chestTopY - 0.005) * 0.86),
      new THREE.Vector3(-0.016, vY, torsoFrontZAt(vY) + 0.003),
      new THREE.Vector3(0.016, vY, torsoFrontZAt(vY) + 0.003),
      new THREE.Vector3(0.064, chestTopY - 0.005, torsoFrontZAt(chestTopY - 0.005) * 0.86),
      new THREE.Vector3(0.066, chestTopY + 0.012, -0.018),
    ]);
    chest.add(new THREE.Mesh(new THREE.TubeGeometry(collarCurve, 20, 0.010, 8, false), plaidMat));
    for (let b = 0; b < 3; b++) {
      const btnY = chestTopY - 0.06 - b * 0.068;
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), darkClothMat);
      btn.position.set(0, btnY, torsoFrontZAt(btnY) + 0.004);
      chest.add(btn);
    }
  } else if (isDoubleFire) {
    // DOUBLE FIRE: Fitted matte ribbed athletic crew neck + contour-hugged collar trim
    const crewMat = registerFlash(
      createFabricMaterial({
        profile: 'cotton',
        color: 0xc2410c,
        roughnessOverride: 0.78,
      })
    );
    const crew = new THREE.Mesh(
      new THREE.CylinderGeometry(neckCollarR * 1.07, neckCollarR * 1.24, 0.022, 26, 1, true),
      crewMat
    );
    crew.position.set(0, chestTopY + 0.004, 0.005);
    chest.add(crew);
    const cordMidY = chestTopY * 0.64;
    const cord = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.048, chestTopY - 0.004, torsoFrontZAt(chestTopY - 0.004) * 0.76),
      new THREE.Vector3(0, cordMidY, torsoFrontZAt(cordMidY) + 0.004),
      new THREE.Vector3(0.048, chestTopY - 0.004, torsoFrontZAt(chestTopY - 0.004) * 0.76),
    ]);
    chest.add(new THREE.Mesh(new THREE.TubeGeometry(cord, 14, 0.0045, 6, false), darkClothMat));
  } else if (partyId === 'congress') {
    // CONGRESS: Tailored white mandarin kurta collar + contour-matched silk tricolor shoulder sash + placket buttons
    const kurtaCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(neckCollarR * 1.08, neckCollarR * 1.16, 0.030, 26, 1, true, -Math.PI * 0.85, Math.PI * 1.7),
      whiteMat
    );
    kurtaCollar.position.set(0, chestTopY + 0.012, 0.005);
    chest.add(kurtaCollar);

    const buttonMat = registerFlash(
      createFabricMaterial({
        profile: 'metal',
        color: 0xe2e8f0,
        roughnessOverride: 0.30,
        metalnessOverride: 0.65,
      })
    );
    for (let b = 0; b < 3; b++) {
      const btnY = chestTopY - 0.035 - b * 0.052;
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.004, 10), buttonMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, btnY, torsoFrontZAt(btnY) + 0.003);
      chest.add(btn);
    }

    const saffronSilkMat = registerFlash(createFabricMaterial({ profile: 'silk', color: 0xea580c }));
    const royalSilkMat = registerFlash(createFabricMaterial({ profile: 'silk', color: pal.primary }));
    const greenSilkMat = registerFlash(createFabricMaterial({ profile: 'silk', color: 0x15803d }));
    const sashOffsets = [
      { dy: 0.018, r: 0.0070, mat: saffronSilkMat },
      { dy: 0, r: 0.017, mat: royalSilkMat },
      { dy: -0.018, r: 0.0070, mat: greenSilkMat },
    ];
    for (const s of sashOffsets) {
      const midY = chestTopY * 0.36 + s.dy;
      const lowY = -0.09 + s.dy;
      const sashCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-p.shoulderHalfW * 0.46, chestTopY - 0.036 + s.dy * 0.4, -0.046),
        new THREE.Vector3(-p.shoulderHalfW * 0.44, chestTopY - 0.014 + s.dy * 0.5, 0.022),
        new THREE.Vector3(-0.01, midY, torsoFrontZAt(midY) + 0.009),
        new THREE.Vector3(p.hipHalfW * 0.66, lowY, torsoFrontZAt(lowY) * 0.72 + 0.006),
      ]);
      chest.add(new THREE.Mesh(new THREE.TubeGeometry(sashCurve, 22, s.r, 10, false), s.mat));
    }
  } else if (partyId === 'cockroach') {
    const carapaceMat = chitinTorsoMat ?? registerFlash(
      createFabricMaterial({
        profile: 'chitin',
        color: 0x3b180a,
        sheenColor: 0x84cc16,
      })
    );
    const sternumRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.13, 6, 12), carapaceMat);
    sternumRidge.position.set(0, chestTopY * 0.42, torsoFrontZAt(chestTopY * 0.42) + 0.002);
    chest.add(sternumRidge);
    for (const side of [-1, 1]) {
      const wingShell = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 14), carapaceMat);
      wingShell.scale.set(0.68, 1.55, 0.42);
      wingShell.position.set(side * 0.055, chestTopY * 0.18, -0.108);
      wingShell.rotation.z = side * -0.08;
      chest.add(wingShell);
    }
    for (const [s, bone] of [[-1, lShoulder], [1, rShoulder]] as const) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(p.armRadius * 1.36, 16, 12), carapaceMat);
      pauldron.scale.set(1.18, 0.56, 1.08);
      pauldron.position.set(s * 0.014, 0.020, 0);
      pauldron.rotation.z = s * -0.22;
      bone.add(pauldron);
    }
    for (const [s, bone] of [[-1, lElbow], [1, rElbow]] as const) {
      const spur = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.14, 8), carapaceMat);
      spur.position.set(s * 0.052, -p.foreArmLen * 0.45, -0.015);
      spur.rotation.set(0, 0, s * -0.45);
      bone.add(spur);
    }
  } else if (partyId === 'jhadu') {
    // Crisp sculpted folded shirt collar beneath checkered wool muffler scarf hugging chest contour
    const collarY = chestTopY + 0.002;
    const collarZ = torsoFrontZAt(collarY) * 0.80;
    const jhaduWingGeo = buildSculptedCollarWingGeometry(0.046, 0.030, 0.006);
    for (const side of [-1, 1]) {
      const wingCollar = new THREE.Mesh(jhaduWingGeo, primaryMat);
      wingCollar.position.set(side * 0.045, collarY, collarZ);
      wingCollar.rotation.set(0.30, side * -0.46, side * 0.20);
      chest.add(wingCollar);
    }

    const scarfMat = registerFlash(
      createFabricMaterial({
        profile: 'woven',
        map: createCheckeredScarfTexture512(),
        sheenColor: 0x991b1b,
      })
    );
    const scarfMidY = chestTopY * 0.42;
    const scarfLowY = -0.01;
    const scarfCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.068, chestTopY - 0.008, 0.044),
      new THREE.Vector3(-0.072, chestTopY + 0.010, -0.044),
      new THREE.Vector3(0, chestTopY + 0.016, -0.065),
      new THREE.Vector3(0.072, chestTopY + 0.010, -0.044),
      new THREE.Vector3(0.056, chestTopY - 0.016, torsoFrontZAt(chestTopY - 0.016) * 0.90 + 0.006),
      new THREE.Vector3(0.030, scarfMidY, torsoFrontZAt(scarfMidY) + 0.008),
      new THREE.Vector3(0.022, scarfLowY, torsoFrontZAt(scarfLowY) + 0.008),
    ]);
    chest.add(new THREE.Mesh(new THREE.TubeGeometry(scarfCurve, 26, 0.020, 10, false), scarfMat));

    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.026, 0.07);
    tailShape.lineTo(0.026, 0.07);
    tailShape.lineTo(0.032, -0.07);
    tailShape.lineTo(-0.032, -0.07);
    tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.009,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.003,
      bevelThickness: 0.003,
    });
    tailGeo.center();
    const scarfTail = new THREE.Mesh(tailGeo, scarfMat);
    scarfTail.position.set(0.022, -0.062, torsoFrontZAt(-0.062) + 0.008);
    scarfTail.rotation.z = -0.06;
    chest.add(scarfTail);
  } else if (partyId === 'samosa') {
    // Crimson sculpted shirt collar flaps + contour-hugged marigold garland + snug waist silk kamarbandh
    const collarY = chestTopY + 0.002;
    const collarZ = torsoFrontZAt(collarY) * 0.80;
    const samosaWingGeo = buildSculptedCollarWingGeometry(0.048, 0.030, 0.006);
    for (const side of [-1, 1]) {
      const collarFlap = new THREE.Mesh(samosaWingGeo, primaryMat);
      collarFlap.position.set(side * 0.048, collarY, collarZ);
      collarFlap.rotation.set(0.32, side * -0.46, side * 0.22);
      chest.add(collarFlap);
    }

    const garMidY = chestTopY * 0.55;
    const garBotY = chestTopY * 0.16;
    const garlandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.084, chestTopY + 0.006, -0.024),
      new THREE.Vector3(-0.090, garMidY, torsoFrontZAt(garMidY) * 0.88 + 0.008),
      new THREE.Vector3(0, garBotY, torsoFrontZAt(garBotY) + 0.010),
      new THREE.Vector3(0.090, garMidY, torsoFrontZAt(garMidY) * 0.88 + 0.008),
      new THREE.Vector3(0.084, chestTopY + 0.006, -0.024),
    ]);
    const marigoldMat = registerFlash(createFabricMaterial({ profile: 'cotton', color: 0xd97706 }));
    const orangeFlowerMat = registerFlash(createFabricMaterial({ profile: 'cotton', color: 0xea580c }));
    const leafMat = registerFlash(createFabricMaterial({ profile: 'cotton', color: 0x16a34a }));
    for (let g = 0; g <= 16; g++) {
      const pt = garlandCurve.getPoint(g / 16);
      const mat = g % 4 === 0 ? leafMat : g % 2 === 0 ? marigoldMat : orangeFlowerMat;
      const flower = new THREE.Mesh(
        new THREE.DodecahedronGeometry(g % 4 === 0 ? 0.018 : 0.024, 0),
        mat
      );
      flower.position.copy(pt);
      flower.scale.set(1.0, 0.9, 0.82);
      chest.add(flower);
    }
    const kamarbandhMat = registerFlash(
      createFabricMaterial({
        profile: 'silk',
        color: pal.accent,
        sheenColor: 0xfef08a,
      })
    );
    const kamarbandh = new THREE.Mesh(
      new THREE.TorusGeometry(p.waistHalfW * 1.055, 0.016, 10, 36),
      kamarbandhMat
    );
    kamarbandh.rotation.x = Math.PI / 2;
    kamarbandh.scale.set(1, p.torsoDepthRatio * 1.09, 1);
    kamarbandh.position.set(0, 0.010, -0.006);
    spine.add(kamarbandh);
  } else if (partyId === 'wifi') {
    // WIFI MAN: High tech collar + contour-matched diagonal cyber straps + glowing 5G chest core
    const techCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(neckCollarR * 1.12, neckCollarR * 1.22, 0.038, 26, 1, true, -Math.PI * 0.85, Math.PI * 1.7),
      darkClothMat
    );
    techCollar.position.set(0, chestTopY + 0.012, 0.005);
    chest.add(techCollar);
    const strapMidY = chestTopY * 0.45;
    for (const s of [-1, 1]) {
      const strap = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * p.shoulderHalfW * 0.50, chestTopY - 0.022, 0.026),
        new THREE.Vector3(s * 0.055, strapMidY, torsoFrontZAt(strapMidY) + 0.011),
        new THREE.Vector3(s * p.waistHalfW * 0.64, -0.03, torsoFrontZAt(-0.03) * 0.84 + 0.011),
      ]);
      chest.add(new THREE.Mesh(new THREE.TubeGeometry(strap, 14, 0.0095, 6, false), darkClothMat));
    }
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.044, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.9,
        roughness: 0.14,
        metalness: 0.75,
        clearcoat: 0.9,
      })
    );
    core.position.set(0, strapMidY, torsoFrontZAt(strapMidY) + 0.006);
    chest.add(core);
  }

  // --- 5. CONTINUOUS SKINNED TROUSERS / LEGS + PELVIS CROTCH SADDLE + DETAILED FOOTWEAR ---
  const legStyle =
    outfitItem?.visual.styleTag === 'royal_sherwani'
      ? 'kurta_pajama'
      : outfitItem?.visual.styleTag === 'street_bomber'
      ? 'denim'
      : outfitItem
      ? 'slim_trouser'
      : isPangu || isDirty
      ? 'denim'
      : partyId === 'bjp' || partyId === 'congress'
      ? 'kurta_pajama'
      : 'slim_trouser';

  const outfitPantMat = outfitItem
    ? registerFlash(
        createFabricMaterial({
          profile:
            outfitItem.visual.styleTag === 'royal_sherwani'
              ? 'silk'
              : outfitItem.visual.styleTag === 'street_bomber'
              ? 'denim'
              : outfitItem.visual.styleTag === 'cyber_armor'
              ? 'sportswear'
              : 'woven',
          color:
            outfitItem.visual.styleTag === 'cyber_armor'
              ? 0x0f172a
              : outfitItem.visual.styleTag === 'street_bomber'
              ? 0x111827
              : outfitItem.visual.styleTag === 'royal_sherwani'
              ? 0xefe6d2
              : 0xf1f5f9,
          sheenColor: outfitItem.visual.accentColor || '#cbd5e1',
          roughnessOverride:
            outfitItem.visual.styleTag === 'cyber_armor' ? 0.42 : undefined,
          metalnessOverride:
            outfitItem.visual.styleTag === 'cyber_armor' ? 0.34 : undefined,
        })
      )
    : null;

  const pantMat =
    outfitPantMat ??
    (legStyle === 'denim'
      ? denimMat
      : legStyle === 'kurta_pajama'
      ? whiteMat
      : darkClothMat);

  if (garmentStyle !== 'kurta_long') {
    bindSkinned(createPelvisCrotchSaddleGeometry(p), pantMat);
  }

  bindSkinned(createContinuousLegSkinnedGeometry(p, -1, legStyle, true), pantMat);
  bindSkinned(createContinuousLegSkinnedGeometry(p, 1, legStyle, true), pantMat);

  const attachAnkleFootwear = (ankleBone: THREE.Bone) => {
    const shoeUpperMat = registerFlash(
      createFabricMaterial({
        profile: 'leather',
        color: isDirty
          ? 0x0284c7
          : isPangu
          ? 0x1e293b
          : isDoubleFire
          ? 0x111827
          : isSukha
          ? 0x18181b
          : partyId === 'bjp'
          ? 0x3b2314
          : partyId === 'jhadu'
          ? 0x1e293b
          : pal.accent,
      })
    );
    const soleMat = registerFlash(
      createFabricMaterial({
        profile: partyId === 'bjp' ? 'leather' : 'cotton',
        color: partyId === 'bjp' ? 0x22130b : 0xcbd5e1,
        roughnessOverride: partyId === 'bjp' ? 0.58 : 0.76,
        metalnessOverride: 0.03,
      })
    );
    const shoeTrimMat = registerFlash(
      createFabricMaterial({
        profile: 'metal',
        color: isDirty ? 0x14b8a6 : partyId === 'bjp' ? 0xd97706 : pal.accent,
        roughnessOverride: 0.34,
        metalnessOverride: 0.55,
      })
    );

    const shoe = shoesItem
      ? buildCosmeticShoesMesh(shoesItem.visual, isSukha ? 0.94 : 1.04, registerFlash)
      : buildDetailedFootwear(
          shoeUpperMat,
          soleMat,
          shoeTrimMat,
          isSukha ? 0.94 : 1.04,
          partyId === 'bjp' ? 'mojari' : 'sneaker'
        );
    shoe.position.set(0, 0, 0);
    ankleBone.add(shoe);
  };

  attachAnkleFootwear(lAnkle);
  attachAnkleFootwear(rAnkle);

  let specialFootAura: THREE.Object3D | null = null;
  if (isPangu) {
    const aura = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.025, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 })
    );
    aura.rotation.x = Math.PI / 2;
    aura.position.set(0, 0.02, 0.04);
    aura.visible = false;
    rAnkle.add(aura);
    specialFootAura = aura;
  }

  // --- 6. CONTINUOUS SKINNED ARMS + SLEEVES + 5-FINGER ANATOMICAL HANDS ---
  let lChargeOrb: THREE.Object3D | null = null;
  let rChargeOrb: THREE.Object3D | null = null;

  const isShortSleeve = isPangu || isDirty || isDoubleFire || partyId === 'samosa';
  const sleeveMat = outfitItem
    ? torsoMat
    : isPangu
    ? sleeve01Mat
    : isSukha
    ? plaidMat
    : isDirty
    ? dirtyShirtMat
    : isDoubleFire
    ? primaryMat
    : partyId === 'cockroach' && chitinTorsoMat
    ? chitinTorsoMat
    : partyId === 'wifi' && cyberSuitMat
    ? cyberSuitMat
    : partyId === 'bjp' || partyId === 'congress'
    ? whiteMat
    : primaryMat;

  const buildArmSide = (side: -1 | 1, wristBone: THREE.Bone) => {
    bindSkinned(createContinuousArmSkinnedGeometry(p, side, 'skin_full'), skinMat);
    const sleevePart =
      outfitItem && outfitItem.visual.styleTag !== 'gi_martial'
        ? 'sleeve_long'
        : isShortSleeve
        ? 'sleeve_short'
        : 'sleeve_long';
    bindSkinned(createContinuousArmSkinnedGeometry(p, side, sleevePart, true), sleeveMat);

    // Braided red Kalava thread & fighter wrist wraps
    if ((isPangu && side === 1) || (isDirty && side === -1)) {
      const kalava = new THREE.Mesh(
        new THREE.TorusGeometry(p.armRadius * 0.65, 0.008, 8, 16),
        kalavaRedMat
      );
      kalava.rotation.x = Math.PI / 2;
      kalava.position.y = 0.022;
      wristBone.add(kalava);
    } else if (isDoubleFire) {
      const wrap = new THREE.Mesh(
        new THREE.CylinderGeometry(p.armRadius * 0.74, p.armRadius * 0.68, 0.075, 16),
        darkClothMat
      );
      wrap.position.y = 0.028;
      wristBone.add(wrap);
    } else if (partyId === 'wifi') {
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(p.armRadius * 0.72, 0.009, 8, 18),
        accentMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.026;
      wristBone.add(cuff);
    }

    const hand = buildAnatomicalHand(skinMat, 1.0, side, isSukha, true);
    hand.position.set(0, -0.015, 0.004);
    wristBone.add(hand);

    if (glovesItem) {
      const gloveOverlay = buildCosmeticGloveOverlay(glovesItem.visual, side, 1.0, registerFlash);
      gloveOverlay.position.set(0, -0.018, 0.006);
      wristBone.add(gloveOverlay);
    }

    if (isSukha || isDoubleFire) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(isDoubleFire ? 0.11 : 0.095, 14, 12),
        new THREE.MeshStandardMaterial({
          color: isSukha ? 0xa855f7 : 0xf97316,
          emissive: isSukha ? 0xc084fc : 0xfacc15,
          emissiveIntensity: 1.4,
          transparent: true,
          opacity: 0.9,
        })
      );
      orb.position.set(0, -0.075, 0.045);
      orb.visible = false;
      wristBone.add(orb);
      if (side === -1) lChargeOrb = orb;
      else rChargeOrb = orb;
    }

    if (side === 1) {
      if (partyId === 'jhadu') {
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.014, 0.015, 0.68, 12),
          makeMat(0x78350f, 0.58, 0.06)
        );
        handle.position.set(0, -0.04, 0.14);
        handle.rotation.x = Math.PI * 0.35;
        wristBone.add(handle);

        const bindingBand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.024, 0.07, 12),
          kalavaRedMat
        );
        bindingBand.position.set(0, 0.045, 0.27);
        bindingBand.rotation.x = -Math.PI * 0.65;
        wristBone.add(bindingBand);

        const strawMat = makeMat(0xeab308, 0.88, 0.02, 0x000000, 0, undefined, {
          normalMap: clothNormal,
          normalScale: 0.28,
        });
        const bristles = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.21, 14), strawMat);
        bristles.position.set(0, 0.11, 0.37);
        bristles.rotation.x = -Math.PI * 0.65;
        wristBone.add(bristles);

        for (let b = 0; b < 6; b++) {
          const ang = (b * Math.PI * 2) / 6;
          const tuft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.018, 0.16, 6), strawMat);
          tuft.position.set(Math.cos(ang) * 0.042, 0.13 + Math.sin(ang) * 0.022, 0.40);
          tuft.rotation.x = -Math.PI * 0.65;
          wristBone.add(tuft);
        }
      } else if (partyId === 'samosa') {
        const samosaShape = new THREE.Shape();
        samosaShape.moveTo(0, 0.082);
        samosaShape.quadraticCurveTo(0.072, 0.01, 0.066, -0.054);
        samosaShape.quadraticCurveTo(0, -0.065, -0.066, -0.054);
        samosaShape.quadraticCurveTo(-0.072, 0.01, 0, 0.082);
        const samosaGeo = new THREE.ExtrudeGeometry(samosaShape, {
          depth: 0.038,
          bevelEnabled: true,
          bevelSegments: 3,
          bevelSize: 0.009,
          bevelThickness: 0.012,
        });
        samosaGeo.center();
        const samosaProp = new THREE.Mesh(
          samosaGeo,
          makeMat(0xd97706, 0.64, 0.04, 0x000000, 0, undefined, {
            normalMap: leatherNormal,
            normalScale: 0.30,
          })
        );
        samosaProp.position.set(0, -0.055, 0.048);
        samosaProp.rotation.x = 0.28;
        const crustEdge = new THREE.Mesh(
          new THREE.BoxGeometry(0.115, 0.012, 0.048),
          makeMat(0xb45309, 0.7, 0.03)
        );
        crustEdge.position.set(0, -0.052, 0);
        samosaProp.add(crustEdge);
        wristBone.add(samosaProp);
      }
    }
  };

  buildArmSide(-1, lWrist);
  buildArmSide(1, rWrist);

  // --- 7. SCULPTED ANATOMICAL HUMAN HEAD & FACE ---
  const headRefs = buildDetailedHumanHead(
    head,
    partyId,
    p,
    pal.skin,
    accentMat,
    whiteMat,
    registerFlash,
    Boolean(hairItem)
  );
  const lBrow = headRefs.lBrow;
  const rBrow = headRefs.rBrow;
  const lLid = headRefs.lLid;
  const rLid = headRefs.rLid;
  const mouthOrLowerBeak = headRefs.mouthObj;

  if (partyId === 'cockroach') {
    for (const side of [-1, 1]) {
      const antCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.036, 0.18, 0.02),
        new THREE.Vector3(side * 0.1, 0.3, 0.05),
        new THREE.Vector3(side * 0.16, 0.37, 0.08),
      ]);
      const ant = new THREE.Mesh(new THREE.TubeGeometry(antCurve, 8, 0.006, 6, false), accentMat);
      head.add(ant);
      specialParts.push(ant);
    }
  }

  const headRadius = 0.095;
  if (hairItem) {
    const hairMesh = buildCosmeticHairMesh(hairItem.visual, headRadius, registerFlash);
    hairMesh.scale.set(p.headScaleX, p.headScaleY, p.headScaleZ);
    head.add(hairMesh);
  }
  if (accItem) {
    const accMesh = buildCosmeticAccessoryMesh(accItem.visual, headRadius, registerFlash);
    accMesh.scale.set(p.headScaleX, p.headScaleY, p.headScaleZ);
    head.add(accMesh);
  }

  // --- 8. GROUNDED CORNER STAGE PROPS ---
  let stageProp: THREE.Group | null = null;
  const stagePropHomeX = slot === 1 ? -4.2 : 4.2;
  if (isPangu) {
    stageProp = buildRealisticYellowChair();
    stageProp.scale.setScalar(1.05);
    stageProp.rotation.y = slot === 1 ? 0.55 : -0.55;
    stageProp.position.set(stagePropHomeX, 0, -1.75);
    root.add(stageProp);
  } else if (isDirty) {
    stageProp = buildRealisticBlueScooty();
    stageProp.scale.setScalar(1.08);
    stageProp.rotation.y = slot === 1 ? 0.95 : -0.95;
    stageProp.position.set(stagePropHomeX, 0, -1.85);
    root.add(stageProp);
  }

  // --- 9. SMOOTH TRANSLUCENT ENERGY SHIELD (ZERO WIREFRAME!), SUPER AURA & BURST RING ---
  const vfxPrimaryColor = new THREE.Color(vfxItem?.visual.primaryColor || pal.accent);
  const vfxAuraColor = new THREE.Color(vfxItem?.visual.emissiveColor || vfxItem?.visual.primaryColor || pal.aura);
  const vfxAccentColor = new THREE.Color(vfxItem?.visual.accentColor || pal.accent);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.04, 28, 20),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      map: getHexBarrierTexture(),
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      wireframe: false,
    })
  );
  shieldMesh.position.y = 1.02;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.048, 10, 34),
    new THREE.MeshBasicMaterial({
      color: vfxPrimaryColor,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.045;
  auraRing.visible = false;
  root.add(auraRing);

  const auraInnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.032, 8, 28),
    new THREE.MeshBasicMaterial({
      color: vfxAccentColor,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  auraInnerRing.rotation.x = Math.PI / 2;
  auraInnerRing.position.y = 0.065;
  auraInnerRing.visible = false;
  root.add(auraInnerRing);

  const specialPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.76, 2.35, 22, 1, true),
    new THREE.MeshBasicMaterial({
      color: vfxAuraColor,
      map: getVfxPillarGlowTexture(),
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  specialPillar.position.y = 1.18;
  specialPillar.visible = false;
  root.add(specialPillar);

  const specialGlowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.65, 1.65),
    new THREE.MeshBasicMaterial({
      color: vfxPrimaryColor,
      map: getVfxRadialGlowTexture(),
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  specialGlowDisc.position.set(0, 1.08, -0.22);
  specialGlowDisc.visible = false;
  root.add(specialGlowDisc);

  const specialWaveRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.042, 10, 32),
    new THREE.MeshBasicMaterial({
      color: vfxAuraColor,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  specialWaveRing.position.set(0, 1.04, 0.12);
  specialWaveRing.visible = false;
  bodyPivot.add(specialWaveRing);

  // --- 10. ANIMATION MIXER & CLIPS ---
  const mixer = new THREE.AnimationMixer(bodyPivot);
  const clips = createCharacterClips(partyId, p.pelvisY);
  const actions: Record<string, THREE.AnimationAction> = {};

  for (const [clipName, clip] of Object.entries(clips)) {
    const action = mixer.clipAction(clip);
    const isOneShot =
      clipName === 'perfect_block' ||
      clipName === 'attack_light' ||
      clipName === 'attack_heavy' ||
      clipName === 'attack_kick' ||
      clipName === 'attack_combo' ||
      clipName === 'special_start' ||
      clipName === 'attack_special' ||
      clipName === 'attack_super' ||
      clipName === 'hurt' ||
      clipName === 'knockback' ||
      clipName === 'recovery' ||
      clipName === 'ko' ||
      clipName === 'defeat';
    action.loop = isOneShot ? THREE.LoopOnce : THREE.LoopRepeat;
    action.clampWhenFinished = isOneShot;
    actions[clipName] = action;
  }

  actions.idle.play();
  const victoryClipName =
    victoryItem && actions[victoryItem.visual.styleTag]
      ? victoryItem.visual.styleTag
      : 'victory';

  const rig: Fighter3DRig = {
    root,
    bodyPivot,
    bones,
    mixer,
    actions,
    activeClipName: 'idle',
    victoryClipName,
    gltfRig: null,
    specialVfxColors: {
      primary: vfxAuraColor.getHex(),
      accent: vfxAccentColor.getHex(),
    },
    lBrow,
    rBrow,
    lLid,
    rLid,
    mouthOrLowerBeak,
    lChargeOrb,
    rChargeOrb,
    specialFootAura,
    stageProp,
    stagePropHomeX,
    shieldMesh,
    auraRing,
    auraInnerRing,
    specialPillar,
    specialGlowDisc,
    specialWaveRing,
    contactShadow,
    specialParts,
    materialsToFlash,
    baseEmissives,
    partyId,
  };

  // Optional External GLTF Character Integration Hook (if registered in manifest)
  void loadCharacterGLTFIfPresent(partyId).then((loaded) => {
    if (!loaded) return;
    bodyPivot.visible = false;
    const gltfMixer = new THREE.AnimationMixer(loaded.scene);
    const gltfActions: Record<string, THREE.AnimationAction> = {};
    for (const [name, clip] of Object.entries(loaded.clips)) {
      gltfActions[name] = gltfMixer.clipAction(clip);
    }
    if (gltfActions.idle) gltfActions.idle.play();
    root.add(loaded.scene);
    rig.gltfRig = {
      loaded,
      mixer: gltfMixer,
      actions: gltfActions,
      activeClipName: 'idle',
    };
  });

  // Defense-in-depth: guarantee every procedural/cosmetic mesh has finite non-zero normals before bloom passes
  rig.root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.geometry) {
        sanitizeGeometryNormals(m.geometry);
      }
    }
  });

  return rig;
}

export function simXToWorld(x: number): number {
  return (x - 640) / 80;
}

export function simYToWorld(y: number): number {
  return Math.max(0, (590 - y) / 80);
}

function mapActionStateToClipName(
  st: FighterActionState,
  vx = 0,
  facing: 1 | -1 = 1,
  victoryClipName = 'victory'
): string {
  switch (st) {
    case 'idle':
      return 'idle';
    case 'walk':
      return vx * facing < -15 ? 'walk_back' : 'walk';
    case 'run':
      return 'run';
    case 'jump':
      return 'jump';
    case 'crouch':
      return 'crouch';
    case 'block':
      return 'block';
    case 'perfect_block':
      return 'perfect_block';
    case 'windup_light':
    case 'attack_light':
      return 'attack_light';
    case 'windup_heavy':
    case 'attack_heavy':
      return 'attack_heavy';
    case 'attack_combo':
      return 'attack_combo';
    case 'special_start':
      return 'special_start';
    case 'special_charge':
    case 'windup_special':
      return 'special_charge';
    case 'attack_special':
      return 'attack_special';
    case 'windup_super':
    case 'attack_super':
      return 'attack_super';
    case 'hurt':
      return 'hurt';
    case 'knockback':
      return 'knockback';
    case 'recovery':
      return 'recovery';
    case 'ko':
      return 'ko';
    case 'defeat':
      return 'defeat';
    case 'victory':
      return victoryClipName;
    default:
      return 'idle';
  }
}

interface RigBiomechState {
  prevGrounded: boolean;
  landSpring: number;
  landVel: number;
  smoothVx: number;
  prevVx: number;
  nextBlinkAt: number;
  blinkEndAt: number;
}

const rigBiomechStates = new WeakMap<Fighter3DRig, RigBiomechState>();

function getRigBiomechState(rig: Fighter3DRig, slot: number, grounded: boolean): RigBiomechState {
  let st = rigBiomechStates.get(rig);
  if (!st) {
    st = {
      prevGrounded: grounded,
      landSpring: 0,
      landVel: 0,
      smoothVx: 0,
      prevVx: 0,
      nextBlinkAt: 1.4 + (slot % 2) * 1.1,
      blinkEndAt: -1,
    };
    rigBiomechStates.set(rig, st);
  }
  return st;
}

export function animateFighter3D(
  rig: Fighter3DRig,
  f: FighterEntity,
  elapsed: number,
  dt: number,
  isSpeaking = false
): void {
  const targetX = simXToWorld(f.x);
  const targetY = simYToWorld(f.y);
  const grounded = f.y >= 588;
  const bState = getRigBiomechState(rig, f.slot, grounded);

  rig.root.position.x = THREE.MathUtils.damp(rig.root.position.x, targetX, 24, dt);
  rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, targetY, 24, dt);

  const targetRotY =
    f.state === 'victory'
      ? 0
      : f.facing === 1
      ? Math.PI * 0.42
      : -Math.PI * 0.42;

  rig.bodyPivot.rotation.y = THREE.MathUtils.damp(
    rig.bodyPivot.rotation.y,
    targetRotY,
    18,
    dt
  );

  const airRatio = Math.max(0.35, 1 - targetY / 4.5);
  rig.contactShadow.scale.setScalar(airRatio);
  rig.contactShadow.position.y = -rig.root.position.y + 0.015;

  if (rig.stageProp) {
    rig.stageProp.position.x = rig.stagePropHomeX - rig.root.position.x;
    rig.stageProp.position.y = -rig.root.position.y;
  }

  const nextClip = mapActionStateToClipName(
    f.state,
    f.vx,
    f.facing,
    rig.victoryClipName
  );
  if (nextClip !== rig.activeClipName && rig.actions[nextClip]) {
    const prevAction = rig.actions[rig.activeClipName];
    const nextAction = rig.actions[nextClip];
    nextAction.reset();
    nextAction.enabled = true;
    nextAction.setEffectiveTimeScale(1);
    nextAction.setEffectiveWeight(1);
    nextAction.play();
    if (prevAction && prevAction !== nextAction) {
      const fadeTime =
        nextClip.startsWith('attack') ||
        nextClip.startsWith('special') ||
        nextClip === 'hurt' ||
        nextClip === 'perfect_block'
          ? 0.08
          : 0.14;
      prevAction.crossFadeTo(nextAction, fadeTime, false);
    }
    rig.activeClipName = nextClip;
  }

  // Velocity-coupled gait speed prevents foot skating & adjusts stride cadence naturally
  const activeAction = rig.actions[rig.activeClipName];
  if (activeAction) {
    if (
      rig.activeClipName === 'walk' ||
      rig.activeClipName === 'walk_back' ||
      rig.activeClipName === 'run'
    ) {
      const refSpeed = rig.activeClipName === 'run' ? 390 : 270;
      const absVx = Math.abs(f.vx);
      const targetScale =
        absVx > 25 ? THREE.MathUtils.clamp(absVx / refSpeed, 0.68, 1.42) : 1;
      activeAction.setEffectiveTimeScale(
        THREE.MathUtils.damp(activeAction.getEffectiveTimeScale(), targetScale, 14, dt)
      );
    } else if (activeAction.getEffectiveTimeScale() !== 1) {
      activeAction.setEffectiveTimeScale(1);
    }
  }

  rig.mixer.update(dt);

  if (rig.gltfRig) {
    rig.gltfRig.loaded.scene.rotation.y = rig.bodyPivot.rotation.y;
    const gltfNext = rig.gltfRig.actions[nextClip]
      ? nextClip
      : rig.gltfRig.actions.idle
      ? 'idle'
      : '';
    if (gltfNext && gltfNext !== rig.gltfRig.activeClipName) {
      const prevG = rig.gltfRig.actions[rig.gltfRig.activeClipName];
      const nextG = rig.gltfRig.actions[gltfNext];
      nextG.reset().play();
      if (prevG && prevG !== nextG) prevG.crossFadeTo(nextG, 0.14, false);
      rig.gltfRig.activeClipName = gltfNext;
    }
    rig.gltfRig.mixer.update(dt);
  }

  // Spring-damper landing knee/pelvis impact absorption
  if (!bState.prevGrounded && grounded) {
    bState.landVel -= 1.55;
    bState.landSpring = Math.min(bState.landSpring, 0);
  }
  bState.prevGrounded = grounded;

  const sDt = Math.min(dt, 0.04);
  if (sDt > 0) {
    const acc = -180 * bState.landSpring - 22 * bState.landVel;
    bState.landVel += acc * sDt;
    bState.landSpring = THREE.MathUtils.clamp(
      bState.landSpring + bState.landVel * sDt,
      -0.18,
      0.05
    );
  }
  const landSink = Math.max(0, -bState.landSpring);
  if (landSink > 0.001) {
    rig.bones.pelvis.position.y -= landSink * 0.72;
    rig.bones.lHip.rotation.x -= landSink * 2.1;
    rig.bones.rHip.rotation.x -= landSink * 2.1;
    rig.bones.lKnee.rotation.x += landSink * 4.2;
    rig.bones.rKnee.rotation.x += landSink * 4.2;
    rig.bones.lAnkle.rotation.x -= landSink * 1.9;
    rig.bones.rAnkle.rotation.x -= landSink * 1.9;
    rig.bones.spine.rotation.x += landSink * 1.1;
    rig.bones.head.rotation.x -= landSink * 0.85;
  }

  // Dynamic 3-phase jump arc (rising knee drive -> apex float -> landing-brace extension)
  if (!grounded && f.state === 'jump') {
    const fallBlend = THREE.MathUtils.clamp(f.vy / 650, -1, 1);
    if (fallBlend < 0) {
      const rise = -fallBlend;
      rig.bones.lHip.rotation.x -= rise * 0.24;
      rig.bones.lKnee.rotation.x += rise * 0.28;
      rig.bones.spine.rotation.x -= rise * 0.08;
    } else {
      rig.bones.lHip.rotation.x += fallBlend * 0.34;
      rig.bones.lKnee.rotation.x -= fallBlend * 0.42;
      rig.bones.rHip.rotation.x += fallBlend * 0.14;
      rig.bones.rKnee.rotation.x -= fallBlend * 0.22;
      rig.bones.lAnkle.rotation.x += fallBlend * 0.22;
      rig.bones.rAnkle.rotation.x += fallBlend * 0.22;
      rig.bones.lShoulder.rotation.z -= fallBlend * 0.18;
      rig.bones.rShoulder.rotation.z += fallBlend * 0.18;
      rig.bones.spine.rotation.x += fallBlend * 0.10;
    }
  }

  // Inertial locomotion lean & counter-head eye lock
  bState.smoothVx = THREE.MathUtils.damp(bState.smoothVx, f.vx, 14, dt);
  const forwardSpeed = bState.smoothVx * f.facing;
  const forwardAccel = THREE.MathUtils.clamp(
    ((bState.smoothVx - bState.prevVx) / Math.max(dt, 0.008)) * f.facing,
    -1600,
    1600
  );
  bState.prevVx = bState.smoothVx;
  if (
    grounded &&
    (f.state === 'walk' || f.state === 'run' || f.state === 'idle')
  ) {
    const velLean = THREE.MathUtils.clamp(forwardSpeed / 480, -0.35, 0.45) * 0.10;
    const accelLean = (forwardAccel / 1600) * 0.08;
    const leanAngle = velLean + accelLean;
    rig.bones.spine.rotation.x += leanAngle * 0.65;
    rig.bones.chest.rotation.x += leanAngle * 0.35;
    rig.bones.neck.rotation.x -= leanAngle * 0.45;
    rig.bones.head.rotation.x -= leanAngle * 0.55;
  }

  // Living chest breathing, shoulder micro-lift, opponent look & combat recoil
  const isMeleeStrike =
    f.state === 'attack_light' ||
    f.state === 'attack_heavy' ||
    f.state === 'attack_combo';

  const breath = Math.sin(elapsed * 3.1 + f.slot * 1.4);
  const breathAmp =
    f.state === 'idle'
      ? 1.0
      : f.state === 'crouch' || f.state === 'block' || f.state === 'special_charge'
      ? 0.72
      : 0;

  if (breathAmp > 0) {
    rig.bones.chest.scale.set(
      1 + breath * 0.015 * breathAmp,
      1 + breath * 0.008 * breathAmp,
      1 + breath * 0.024 * breathAmp
    );
    rig.bones.lClavicle.rotation.z -= breath * 0.018 * breathAmp;
    rig.bones.rClavicle.rotation.z += breath * 0.018 * breathAmp;
    rig.bones.chest.rotation.x -= breath * 0.014 * breathAmp;
    rig.bones.head.rotation.y +=
      Math.sin(elapsed * 1.3 + f.slot * 2.1) * 0.025 * breathAmp;
    rig.bodyPivot.position.z = THREE.MathUtils.damp(rig.bodyPivot.position.z, 0, 18, dt);
    rig.bodyPivot.position.x = THREE.MathUtils.damp(rig.bodyPivot.position.x, 0, 18, dt);
  } else {
    rig.bones.chest.scale.set(1, 1, 1);
    if (f.hitFlashTimer > 0) {
      const shudder = Math.sin(elapsed * 95) * (f.hitFlashTimer / 0.18) * 0.045;
      rig.bodyPivot.position.z = shudder;
      rig.bodyPivot.position.x = -f.facing * 0.06;
      rig.bones.head.rotation.x -= 0.2;
      rig.bones.chest.rotation.x -= 0.12;
    } else if (isMeleeStrike && f.hitDelivered && f.stateTimer < 0.18) {
      const impactSnap = Math.sin((f.stateTimer / 0.18) * Math.PI) * 0.07;
      rig.bodyPivot.position.x = f.facing * impactSnap;
      rig.bodyPivot.position.z = 0;
    } else {
      rig.bodyPivot.position.z = THREE.MathUtils.damp(rig.bodyPivot.position.z, 0, 18, dt);
      rig.bodyPivot.position.x = THREE.MathUtils.damp(rig.bodyPivot.position.x, 0, 18, dt);
    }
  }

  // Facial expressions + automatic physiological eyelid blink
  const isChargingOrAttacking =
    f.state === 'attack_light' ||
    f.state === 'attack_heavy' ||
    f.state === 'attack_combo' ||
    f.state === 'special_start' ||
    f.state === 'special_charge' ||
    f.state === 'attack_special' ||
    f.state === 'attack_super';
  const isHurtOrKo =
    f.state === 'hurt' || f.state === 'knockback' || f.state === 'ko' || f.hitFlashTimer > 0;
  const isVictory = f.state === 'victory';

  if (elapsed >= bState.nextBlinkAt) {
    bState.blinkEndAt = elapsed + 0.14;
    bState.nextBlinkAt =
      elapsed + 2.5 + (Math.sin(elapsed * 7.3 + f.slot * 2.1) * 0.5 + 0.5) * 2.1;
  }
  const blinkWeight =
    elapsed < bState.blinkEndAt && !isHurtOrKo && f.state !== 'ko'
      ? Math.sin((Math.PI * (bState.blinkEndAt - elapsed)) / 0.14)
      : 0;

  if (rig.lBrow && rig.rBrow) {
    const targetAng = isHurtOrKo
      ? -0.34
      : isChargingOrAttacking
      ? 0.30
      : isVictory
      ? -0.06
      : 0.10;
    rig.lBrow.rotation.z = THREE.MathUtils.damp(rig.lBrow.rotation.z, targetAng, 20, dt);
    rig.rBrow.rotation.z = THREE.MathUtils.damp(rig.rBrow.rotation.z, -targetAng, 20, dt);
  }

  if (rig.lLid && rig.rLid) {
    const baseLidX = isHurtOrKo
      ? 0.08
      : isChargingOrAttacking
      ? -0.22
      : isVictory
      ? -0.18
      : -0.16;
    const targetLidX = THREE.MathUtils.lerp(baseLidX, 0.20, blinkWeight);
    const lidDamp = blinkWeight > 0.02 ? 44 : 22;
    rig.lLid.rotation.x = THREE.MathUtils.damp(rig.lLid.rotation.x, targetLidX, lidDamp, dt);
    rig.rLid.rotation.x = THREE.MathUtils.damp(rig.rLid.rotation.x, targetLidX, lidDamp, dt);
  }

  if (rig.mouthOrLowerBeak) {
    const targetMouthY = isHurtOrKo
      ? 1.95
      : isChargingOrAttacking
      ? 1.55
      : isVictory
      ? 1.24
      : isSpeaking
      ? 1.15 + Math.abs(Math.sin(elapsed * 22)) * 0.85
      : 1.0;
    const targetMouthX = isVictory ? 1.16 : isHurtOrKo ? 0.92 : 1.0;
    rig.mouthOrLowerBeak.scale.y = THREE.MathUtils.damp(
      rig.mouthOrLowerBeak.scale.y,
      targetMouthY,
      20,
      dt
    );
    rig.mouthOrLowerBeak.scale.x = THREE.MathUtils.damp(
      rig.mouthOrLowerBeak.scale.x,
      targetMouthX,
      20,
      dt
    );
  }

  const showPalmOrbs =
    f.state === 'special_start' ||
    f.state === 'special_charge' ||
    f.state === 'attack_special';
  if (rig.lChargeOrb && rig.rChargeOrb) {
    rig.lChargeOrb.visible = showPalmOrbs;
    rig.rChargeOrb.visible = showPalmOrbs;
    if (showPalmOrbs) {
      const orbScale =
        f.state === 'special_charge'
          ? 1.25 + Math.sin(elapsed * 26) * 0.22
          : 0.92;
      rig.lChargeOrb.scale.setScalar(orbScale);
      rig.rChargeOrb.scale.setScalar(orbScale);
    }
  }

  if (rig.specialFootAura) {
    rig.specialFootAura.visible = showPalmOrbs;
    if (showPalmOrbs) {
      rig.specialFootAura.rotation.z += dt * 12;
      rig.specialFootAura.scale.setScalar(1 + Math.sin(elapsed * 20) * 0.2);
    }
  }

  rig.specialParts.forEach((part, idx) => {
    part.rotation.z = Math.sin(elapsed * 7 + idx) * 0.14;
  });

  rig.shieldMesh.visible = f.state === 'block';
  if (rig.shieldMesh.visible) {
    rig.shieldMesh.rotation.y += dt * 2.5;
  }

  const isSpecialAuraState =
    f.state === 'special_start' ||
    f.state === 'special_charge' ||
    f.state === 'attack_special' ||
    f.state === 'windup_super' ||
    f.state === 'attack_super';

  const showAura = f.superMeter >= 100 || isSpecialAuraState;
  rig.auraRing.visible = showAura;
  rig.auraInnerRing.visible = showAura;
  if (showAura) {
    rig.auraRing.rotation.z += dt * (isSpecialAuraState ? 6.5 : 3.5);
    rig.auraRing.scale.setScalar(1 + Math.sin(elapsed * 11) * (isSpecialAuraState ? 0.14 : 0.07));
    rig.auraInnerRing.rotation.z -= dt * 8.5;
    rig.auraInnerRing.scale.setScalar(1 + Math.cos(elapsed * 14) * 0.12);
  }

  rig.specialPillar.visible = isSpecialAuraState;
  rig.specialGlowDisc.visible = isSpecialAuraState;
  if (isSpecialAuraState) {
    rig.specialPillar.rotation.y += dt * 3.8;
    const pillarPulse = 0.92 + Math.sin(elapsed * 18) * 0.12;
    rig.specialPillar.scale.set(pillarPulse, 1 + Math.sin(elapsed * 12) * 0.08, pillarPulse);
    rig.specialGlowDisc.rotation.z -= dt * 4.5;
    rig.specialGlowDisc.scale.setScalar(1.0 + Math.sin(elapsed * 20) * 0.18);
  }

  const showSpecialRing =
    f.state === 'special_charge' ||
    f.state === 'attack_special' ||
    f.state === 'attack_super';
  rig.specialWaveRing.visible = showSpecialRing;
  if (showSpecialRing) {
    rig.specialWaveRing.rotation.z += dt * 11;
    rig.specialWaveRing.scale.setScalar(1 + Math.sin(elapsed * 24) * 0.30);
  }

  const flashing = f.hitFlashTimer > 0;
  for (let i = 0; i < rig.materialsToFlash.length; i++) {
    const mat = rig.materialsToFlash[i];
    if (flashing) {
      mat.emissive.setHex(0xffffff);
      mat.emissiveIntensity = 0.72;
    } else {
      mat.emissive.copy(rig.baseEmissives[i]);
      mat.emissiveIntensity = mat.emissive.getHex() === 0 ? 0 : 0.75;
    }
  }
}
