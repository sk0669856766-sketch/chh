import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { FIGHTER_ROSTER } from './roster';
import type { PartyId } from './types';

export interface CharacterModelManifest {
  version: number;
  models: Partial<Record<PartyId, string>>;
}

export interface CharacterAssetEntry {
  partyId: PartyId;
  fighterName: string;
  expectedPath: string;
  status: 'missing' | 'registered';
  registeredUrl: string | null;
}

export type StandardFighterBoneKey =
  | 'pelvis'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | 'lClavicle'
  | 'lShoulder'
  | 'lElbow'
  | 'lWrist'
  | 'rClavicle'
  | 'rShoulder'
  | 'rElbow'
  | 'rWrist'
  | 'lHip'
  | 'lKnee'
  | 'lAnkle'
  | 'rHip'
  | 'rKnee'
  | 'rAnkle';

export interface LoadedGLTFCharacter {
  scene: THREE.Group;
  clips: Record<string, THREE.AnimationClip>;
  bones: Partial<Record<StandardFighterBoneKey, THREE.Bone>>;
  attachAccessoryToBone: (boneKey: StandardFighterBoneKey, obj: THREE.Object3D) => boolean;
  applyMaterialOverride: (matcher: RegExp, mat: THREE.Material) => void;
}

// Static manifest mirror so runtime never triggers 404 network requests when external GLBs are absent
const STATIC_MODEL_REGISTRY: Partial<Record<PartyId, string>> = {};

const BONE_NAME_ALIASES: Record<StandardFighterBoneKey, RegExp[]> = {
  pelvis: [/^pelvis$/i, /^hips$/i, /mixamorig:?hips/i, /^root$/i],
  spine: [/^spine$/i, /^spine1$/i, /mixamorig:?spine$/i, /^waist$/i],
  chest: [/^chest$/i, /^spine2$/i, /mixamorig:?spine2/i, /^torso$/i, /^upperchest$/i],
  neck: [/^neck$/i, /mixamorig:?neck/i],
  head: [/^head$/i, /mixamorig:?head/i],
  lClavicle: [/l_?clavicle/i, /leftshoulder/i, /clavicle\.l/i, /mixamorig:?leftshoulder/i],
  lShoulder: [/l_?shoulder/i, /leftarm/i, /left_?upper_?arm/i, /upperarm\.l/i, /mixamorig:?leftarm/i],
  lElbow: [/l_?elbow/i, /leftforearm/i, /left_?lower_?arm/i, /forearm\.l/i, /mixamorig:?leftforearm/i],
  lWrist: [/l_?wrist/i, /lefthand/i, /hand\.l/i, /mixamorig:?lefthand/i],
  rClavicle: [/r_?clavicle/i, /rightshoulder/i, /clavicle\.r/i, /mixamorig:?rightshoulder/i],
  rShoulder: [/r_?shoulder/i, /rightarm/i, /right_?upper_?arm/i, /upperarm\.r/i, /mixamorig:?rightarm/i],
  rElbow: [/r_?elbow/i, /rightforearm/i, /right_?lower_?arm/i, /forearm\.r/i, /mixamorig:?rightforearm/i],
  rWrist: [/r_?wrist/i, /righthand/i, /hand\.r/i, /mixamorig:?righthand/i],
  lHip: [/l_?hip/i, /leftupleg/i, /left_?thigh/i, /thigh\.l/i, /mixamorig:?leftupleg/i],
  lKnee: [/l_?knee/i, /leftleg/i, /left_?shin/i, /calf\.l/i, /mixamorig:?leftleg/i],
  lAnkle: [/l_?ankle/i, /leftfoot/i, /foot\.l/i, /mixamorig:?leftfoot/i],
  rHip: [/r_?hip/i, /rightupleg/i, /right_?thigh/i, /thigh\.r/i, /mixamorig:?rightupleg/i],
  rKnee: [/r_?knee/i, /rightleg/i, /right_?shin/i, /calf\.r/i, /mixamorig:?rightleg/i],
  rAnkle: [/r_?ankle/i, /rightfoot/i, /foot\.r/i, /mixamorig:?rightfoot/i],
};

const CLIP_NAME_ALIASES: Record<string, RegExp[]> = {
  idle: [/^idle$/i, /breath/i, /stand/i],
  combat_stance: [/stance/i, /combat_?idle/i, /guard_?idle/i],
  walk: [/walk_?forward/i, /^walk$/i, /advance/i],
  walk_back: [/walk_?back/i, /retreat/i, /step_?back/i],
  run: [/run/i, /sprint/i, /dash/i],
  strafe_left: [/strafe_?left/i, /sidestep_?l/i],
  strafe_right: [/strafe_?right/i, /sidestep_?r/i],
  jump: [/jump/i, /leap/i],
  crouch: [/crouch/i, /duck/i],
  block: [/block/i, /guard/i],
  perfect_block: [/parry/i, /perfect_?block/i, /deflect/i],
  attack_light: [/light_?punch/i, /jab/i, /punch/i, /light/i],
  attack_heavy: [/heavy_?punch/i, /heavy/i, /haymaker/i, /uppercut/i],
  attack_kick: [/kick/i, /roundhouse/i],
  attack_combo: [/combo/i, /flurry/i],
  special_start: [/special_?start/i, /windup/i],
  special_charge: [/special_?charge/i, /charge/i],
  attack_special: [/special_?attack/i, /^special$/i, /blast/i],
  attack_super: [/super/i, /finisher/i, /ultimate/i],
  hurt: [/hit_?reaction/i, /hurt/i, /^hit$/i, /react/i],
  knockback: [/knockback/i, /knockdown/i, /launch/i],
  ko: [/^ko$/i, /fall/i, /die/i],
  recovery: [/get_?up/i, /getting_?up/i, /stand_?up/i, /recovery/i],
  victory: [/victory/i, /win/i, /celebrate/i],
  defeat: [/defeat/i, /lose/i],
};

const gltfCache = new Map<string, Promise<GLTF>>();
const sharedLoader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('/draco/');
sharedLoader.setDRACOLoader(dracoLoader);

export function getCharacterAssetAvailabilityReport(): CharacterAssetEntry[] {
  return FIGHTER_ROSTER.map((fighter) => {
    const url = STATIC_MODEL_REGISTRY[fighter.id] ?? null;
    return {
      partyId: fighter.id,
      fighterName: fighter.fighterName,
      expectedPath: `/public/assets/models/${fighter.id}.glb`,
      status: url ? 'registered' : 'missing',
      registeredUrl: url,
    };
  });
}

export function retargetGLTFRig(gltf: GLTF): LoadedGLTFCharacter {
  // Clone skinned hierarchy properly via SkeletonUtils so cached GLBs can be instanced for P1 vs P2
  const clonedScene = SkeletonUtils.clone(gltf.scene) as THREE.Group;

  clonedScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && 'wireframe' in m) {
          m.wireframe = false;
        }
        if (m instanceof THREE.MeshStandardMaterial && m.map) {
          m.map.colorSpace = THREE.SRGBColorSpace;
        }
      }
    }
  });

  // Ground normalize lowest bounding vertex to y = 0 and scale to 1.88m realistic fighting stature
  const box = new THREE.Box3().setFromObject(clonedScene);
  if (!box.isEmpty()) {
    const height = Math.max(0.01, box.max.y - box.min.y);
    const scaleFactor = 1.88 / height;
    clonedScene.scale.multiplyScalar(scaleFactor);
    const scaledBox = new THREE.Box3().setFromObject(clonedScene);
    clonedScene.position.y -= scaledBox.min.y;
  }

  const bones: Partial<Record<StandardFighterBoneKey, THREE.Bone>> = {};
  clonedScene.traverse((obj) => {
    if (!(obj instanceof THREE.Bone)) return;
    for (const key of Object.keys(BONE_NAME_ALIASES) as StandardFighterBoneKey[]) {
      if (bones[key]) continue;
      if (BONE_NAME_ALIASES[key].some((re) => re.test(obj.name))) {
        bones[key] = obj;
      }
    }
  });

  const clips: Record<string, THREE.AnimationClip> = {};
  for (const clip of gltf.animations) {
    const clonedClip = clip.clone();
    for (const [targetName, matchers] of Object.entries(CLIP_NAME_ALIASES)) {
      if (!clips[targetName] && matchers.some((re) => re.test(clonedClip.name))) {
        clips[targetName] = clonedClip;
      }
    }
  }

  const attachAccessoryToBone = (boneKey: StandardFighterBoneKey, obj: THREE.Object3D): boolean => {
    const bone = bones[boneKey];
    if (!bone) return false;
    bone.add(obj);
    return true;
  };

  const applyMaterialOverride = (matcher: RegExp, mat: THREE.Material): void => {
    clonedScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && matcher.test(obj.name)) {
        obj.material = mat;
      }
    });
  };

  return {
    scene: clonedScene,
    clips,
    bones,
    attachAccessoryToBone,
    applyMaterialOverride,
  };
}

export async function loadCharacterGLTFIfPresent(
  partyId: PartyId
): Promise<LoadedGLTFCharacter | null> {
  const url = STATIC_MODEL_REGISTRY[partyId];
  if (!url) return null;

  let pending = gltfCache.get(url);
  if (!pending) {
    pending = sharedLoader.loadAsync(url);
    gltfCache.set(url, pending);
  }
  const gltf = await pending;
  return retargetGLTFRig(gltf);
}
