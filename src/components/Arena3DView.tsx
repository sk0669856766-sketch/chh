import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  RotateCcw,
  LogOut,
  Trophy,
  Gamepad2,
  Coins,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  getBrushedMetalNormalMap,
  getBrushedMetalRoughnessMap,
  getLeatherNormalMap,
  getLeatherRoughnessMap,
} from '../game/characterSculpt';
import {
  animateFighter3D,
  buildFighter3D,
  simXToWorld,
  simYToWorld,
} from '../game/fighter3d';
import {
  createArenaSkyGradientTexture,
  getVfxPillarGlowTexture,
  getVfxRadialGlowTexture,
} from '../game/humanoidTextures';

const ARENA_DSLR_OPTICAL_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    vignetteStrength: { value: 0.19 },
    clarity: { value: 1.03 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float vignetteStrength;
    uniform float clarity;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec2 centered = (vUv - 0.5) * vec2(1.12, 1.0);
      float vig = smoothstep(0.36, 0.96, dot(centered, centered));
      vec3 col = tex.rgb * (1.0 - vig * vignetteStrength);
      col = mix(col, col * col * (3.0 - 2.0 * clamp(col, 0.0, 1.0)), 0.05) * clarity;
      gl_FragColor = vec4(max(col, vec3(0.0)), tex.a);
    }
  `,
};
import type {
  EconomyRewardResult,
  FighterCustomization,
} from '../game/progressionTypes';
import { getFighterProfile } from '../game/roster';
import {
  computeAIInput,
  createMatchState,
  EMPTY_INPUT,
  stepMatchState,
} from '../game/simulation';
import { getStageDef } from '../game/stages';
import type {
  AIDifficulty,
  CombatEvent,
  InputState,
  MatchState,
  PartyId,
  PlayMode,
  StageId,
} from '../game/types';
import { FighterAvatar } from './FighterAvatar';
import { VirtualControls } from './VirtualControls';

interface Arena3DViewProps {
  mode: PlayMode;
  p1Id: PartyId;
  p2Id: PartyId;
  p1Customization?: FighterCustomization;
  p2Customization?: FighterCustomization;
  stageId: StageId;
  difficulty: AIDifficulty;
  watchAI?: boolean;
  gameplayHints?: boolean;
  lastReward?: EconomyRewardResult | null;
  myOnlineSlot?: 1 | 2 | null;
  onlineStateRef?: React.MutableRefObject<MatchState | null>;
  onlineEventsRef?: React.MutableRefObject<CombatEvent[]>;
  onSendOnlineInput?: (input: InputState) => void;
  onOnlineRematch?: () => void;
  onMatchComplete?: (
    winnerSlot: 1 | 2,
    winnerId: PartyId,
    matchState: MatchState
  ) => void;
  onOpenAudioStudio?: () => void;
  onExitArena: () => void;
}

interface SpecialBannerSnapshot {
  partyId: PartyId;
  moveName: string;
  isSuper: boolean;
}

interface HudSnapshot {
  p1Hp: number;
  p1MaxHp: number;
  p1Super: number;
  p1Rounds: number;
  p1Combo: number;
  p1SpecialCd: number;
  p1MaxSpecialCd: number;
  p2Hp: number;
  p2MaxHp: number;
  p2Super: number;
  p2Rounds: number;
  p2Combo: number;
  p2SpecialCd: number;
  p2MaxSpecialCd: number;
  roundNumber: number;
  roundTimer: number;
  roundPhase: MatchState['roundPhase'];
  winnerSlot: 1 | 2 | null;
  calloutText: string | null;
  calloutColor: string;
  specialBanner: SpecialBannerSnapshot | null;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  growSpeed: number;
  life: number;
}

interface Shockwave3D {
  mesh: THREE.Mesh;
  scaleSpeed: number;
  life: number;
  maxLife: number;
}

function createProjectileObject(proj: MatchState['projectiles'][number]): THREE.Object3D {
  const metalNorm = getBrushedMetalNormalMap();
  const metalRough = getBrushedMetalRoughnessMap();

  if (proj.profileId === 'pangu') {
    // PANGU MAN: 3D Golden Thunder Foot-Bolt (metallic spear tip + glowing ring)
    const grp = new THREE.Group();
    const dir = proj.vx >= 0 ? 1 : -1;
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(proj.isSuper ? 0.36 : 0.25, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    const spear = new THREE.Mesh(
      new THREE.ConeGeometry(proj.isSuper ? 0.3 : 0.21, proj.isSuper ? 0.85 : 0.62, 10),
      new THREE.MeshPhysicalMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 1.35,
        normalMap: metalNorm,
        roughnessMap: metalRough,
        roughness: 1.0,
        metalness: 0.85,
        clearcoat: 1.0,
        envMapIntensity: 1.45,
      })
    );
    spear.rotation.z = (-dir * Math.PI) / 2;
    spear.position.x = dir * 0.16;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(proj.isSuper ? 0.44 : 0.33, 0.05, 8, 20),
      new THREE.MeshPhysicalMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 1.1,
        metalness: 0.85,
        roughness: 0.16,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.92,
        envMapIntensity: 1.45,
      })
    );
    ring.rotation.y = Math.PI / 2;
    grp.add(core, spear, ring);
    return grp;
  }

  if (proj.profileId === 'tattiman') {
    // DIRTY MAN: 3D Metallic Blue-and-Red Scooty Rocket pointing along velocity direction
    const grp = new THREE.Group();
    const dir = proj.vx >= 0 ? 1 : -1;

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.16, 0.62, 14),
      new THREE.MeshPhysicalMaterial({
        color: 0x1d4ed8,
        normalMap: metalNorm,
        roughnessMap: metalRough,
        roughness: 1.0,
        metalness: 0.85,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.45,
      })
    );
    body.rotation.z = (-dir * Math.PI) / 2;

    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.158, 0.158, 0.14, 14),
      new THREE.MeshPhysicalMaterial({
        color: 0xfef08a,
        roughness: 0.22,
        metalness: 0.75,
        clearcoat: 0.9,
        envMapIntensity: 1.45,
      })
    );
    stripe.rotation.z = (-dir * Math.PI) / 2;
    stripe.position.x = dir * 0.08;

    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.165, 0.32, 14),
      new THREE.MeshPhysicalMaterial({
        color: 0xef4444,
        emissive: 0x991b1b,
        emissiveIntensity: 0.35,
        roughness: 0.18,
        metalness: 0.85,
        clearcoat: 1.0,
        envMapIntensity: 1.45,
      })
    );
    nose.rotation.z = (-dir * Math.PI) / 2;
    nose.position.x = dir * 0.46;

    const exhaust = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x4ade80 })
    );
    exhaust.position.x = -dir * 0.36;

    const finMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      normalMap: metalNorm,
      roughnessMap: metalRough,
      roughness: 1.0,
      metalness: 0.88,
      clearcoat: 0.85,
      envMapIntensity: 1.45,
    });
    for (let f = 0; f < 3; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.04), finMat);
      const angle = (f * Math.PI * 2) / 3;
      fin.position.set(-dir * 0.24, Math.cos(angle) * 0.16, Math.sin(angle) * 0.16);
      fin.rotation.x = angle;
      grp.add(fin);
    }

    grp.add(body, stripe, nose, exhaust);
    return grp;
  }

  if (proj.profileId === 'doublefire') {
    // DOUBLE FIRE: Blazing Fireball with incandescent core, outer flame shell & additive glow halo
    const grp = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(proj.isSuper ? 0.44 : 0.31, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    const flame = new THREE.Mesh(
      new THREE.DodecahedronGeometry(proj.isSuper ? 0.62 : 0.45, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.35,
        roughness: 0.18,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.88,
        envMapIntensity: 1.4,
      })
    );
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(proj.isSuper ? 0.56 : 0.4, 0.06, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.78 })
    );
    const glowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(proj.isSuper ? 2.1 : 1.5, proj.isSuper ? 2.1 : 1.5),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        map: getVfxRadialGlowTexture(),
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    grp.add(core, flame, halo, glowPlane);
    return grp;
  }

  if (proj.profileId === 'sukhaman') {
    // SUKHA MAN: Glowing Purple Energy Blast orb + crystalline plasma ring + additive halo
    const grp = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(proj.isSuper ? 0.4 : 0.26, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xf5d0fe })
    );
    const aura = new THREE.Mesh(
      new THREE.IcosahedronGeometry(proj.isSuper ? 0.54 : 0.39, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0xa855f7,
        emissive: 0x9333ea,
        emissiveIntensity: 1.45,
        roughness: 0.16,
        metalness: 0.35,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.84,
        envMapIntensity: 1.45,
      })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(proj.isSuper ? 0.52 : 0.38, 0.045, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xc084fc })
    );
    ring.rotation.x = Math.PI / 3;
    const glowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(proj.isSuper ? 2.0 : 1.45, proj.isSuper ? 2.0 : 1.45),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        map: getVfxRadialGlowTexture(),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    grp.add(core, aura, ring, glowPlane);
    return grp;
  }

  // Hero & Classic Fighters (BJP Saffron Cyclone, Congress Emerald Chakra, Jhadu Swirl, Samosa Spice Blast, Wifi Cyber Pulse, Cockroach Bio-Orb)
  const grp = new THREE.Group();
  const dir = proj.vx >= 0 ? 1 : -1;
  const primaryColor = new THREE.Color(proj.color);
  const coreGeo =
    proj.profileId === 'samosa'
      ? new THREE.TetrahedronGeometry(proj.isSuper ? 0.54 : 0.38)
      : new THREE.OctahedronGeometry(proj.isSuper ? 0.48 : 0.34, 1);

  const coreMesh = new THREE.Mesh(
    coreGeo,
    new THREE.MeshPhysicalMaterial({
      color: primaryColor,
      emissive: primaryColor,
      emissiveIntensity: 1.25,
      normalMap: metalNorm,
      roughness: 0.18,
      metalness: 0.78,
      clearcoat: 0.9,
      envMapIntensity: 1.45,
    })
  );
  const spinRing = new THREE.Mesh(
    new THREE.TorusGeometry(proj.isSuper ? 0.58 : 0.42, 0.045, 8, 22),
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  spinRing.rotation.x = Math.PI / 3;
  const tailCone = new THREE.Mesh(
    new THREE.ConeGeometry(proj.isSuper ? 0.32 : 0.22, proj.isSuper ? 0.95 : 0.68, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  tailCone.rotation.z = (dir * Math.PI) / 2;
  tailCone.position.x = -dir * (proj.isSuper ? 0.42 : 0.30);

  const glowHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(proj.isSuper ? 2.1 : 1.5, proj.isSuper ? 2.1 : 1.5),
    new THREE.MeshBasicMaterial({
      color: primaryColor,
      map: getVfxRadialGlowTexture(),
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  grp.add(coreMesh, spinRing, tailCone, glowHalo);
  return grp;
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
  });
}

function createArenaFloorTexture(stageId: StageId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle =
      stageId === 'sansad'
        ? '#453224'
        : stageId === 'chowk'
        ? '#262C3B'
        : '#1E2922';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Center Akhada ring circle
    ctx.strokeStyle =
      stageId === 'sansad'
        ? 'rgba(250, 204, 21, 0.35)'
        : stageId === 'chowk'
        ? 'rgba(56, 189, 248, 0.35)'
        : 'rgba(163, 230, 53, 0.35)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(256, 256, 175, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export const Arena3DView: React.FC<Arena3DViewProps> = ({
  mode,
  p1Id,
  p2Id,
  p1Customization,
  p2Customization,
  stageId,
  difficulty,
  watchAI = false,
  gameplayHints = true,
  lastReward = null,
  myOnlineSlot = null,
  onlineStateRef,
  onlineEventsRef,
  onSendOnlineInput,
  onOnlineRematch,
  onMatchComplete,
  onExitArena,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const localStateRef = useRef<MatchState>(createMatchState(p1Id, p2Id, stageId));
  const keysHeldRef = useRef<Set<string>>(new Set());
  const touchInputRef = useRef<InputState>({ ...EMPTY_INPUT });
  const pausedRef = useRef(false);
  const completedReportedRef = useRef(false);
  const victorySoundPlayedRef = useRef(false);
  const restartCounterRef = useRef(0);

  const onSendOnlineInputRef = useRef(onSendOnlineInput);
  const onMatchCompleteRef = useRef(onMatchComplete);
  useEffect(() => {
    onSendOnlineInputRef.current = onSendOnlineInput;
  }, [onSendOnlineInput]);
  useEffect(() => {
    onMatchCompleteRef.current = onMatchComplete;
  }, [onMatchComplete]);

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [touchControlsEnabled, setTouchControlsEnabled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 960
    );
  });
  const [webglLost, setWebglLost] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const s = localStateRef.current;
    return {
      p1Hp: s.p1.hp,
      p1MaxHp: s.p1.maxHp,
      p1Super: s.p1.superMeter,
      p1Rounds: s.p1.roundsWon,
      p1Combo: s.p1.comboCount,
      p1SpecialCd: s.p1.specialCooldown,
      p1MaxSpecialCd: s.p1.maxSpecialCooldown,
      p2Hp: s.p2.hp,
      p2MaxHp: s.p2.maxHp,
      p2Super: s.p2.superMeter,
      p2Rounds: s.p2.roundsWon,
      p2Combo: s.p2.comboCount,
      p2SpecialCd: s.p2.specialCooldown,
      p2MaxSpecialCd: s.p2.maxSpecialCooldown,
      roundNumber: s.roundNumber,
      roundTimer: s.roundTimer,
      roundPhase: s.roundPhase,
      winnerSlot: s.winnerSlot,
      calloutText: null,
      calloutColor: '#FACC15',
      specialBanner: null,
    };
  });

  const p1CustomKey = JSON.stringify(p1Customization || {});
  const p2CustomKey = JSON.stringify(p2Customization || {});

  const p1Profile = getFighterProfile(p1Id);
  const p2Profile = getFighterProfile(p2Id);

  const restartLocalMatch = () => {
    soundEngine.stopAllCustomVoices();
    localStateRef.current = createMatchState(p1Id, p2Id, stageId);
    completedReportedRef.current = false;
    victorySoundPlayedRef.current = false;
    pausedRef.current = false;
    restartCounterRef.current += 1;
    setPaused(false);
    void soundEngine.unlock().then(() => soundEngine.playSlot('round_bell'));
  };

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    void soundEngine.init().then(() => soundEngine.unlock()).then(() => soundEngine.playSlot('round_bell'));
    return () => {
      soundEngine.stopAllCustomVoices();
    };
  }, []);

  // Keyboard bindings + blur safety
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      void soundEngine.unlock();
      if (e.key === 'Escape' && mode !== 'ONLINE') {
        setPaused((p) => !p);
        return;
      }
      keysHeldRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };
    const onBlur = () => {
      keysHeldRef.current.clear();
      touchInputRef.current = { ...EMPTY_INPUT };
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [mode]);

  // Three.js WebGL 3D Scene & 60fps Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const isCompactMobile =
      window.matchMedia('(pointer: coarse)').matches ||
      Math.min(window.innerWidth, window.innerHeight) < 768;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : isCompactMobile
        ? Math.min(window.devicePixelRatio, 1.35)
        : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(container.clientWidth, Math.max(1, container.clientHeight));
    renderer.domElement.className = 'block w-full h-full touch-arena';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const fogColor =
      stageId === 'sansad'
        ? 0x1b1228
        : stageId === 'chowk'
        ? 0x111728
        : 0x0b1410;
    scene.background = createArenaSkyGradientTexture(stageId);
    scene.fog = new THREE.FogExp2(fogColor, 0.021);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.52;
    pmrem.dispose();

    const initAspect = container.clientWidth / Math.max(1, container.clientHeight);
    const initFov =
      initAspect < 1.2
        ? THREE.MathUtils.clamp(42 + (1.2 - initAspect) * 20, 42, 58)
        : 42;
    const camera = new THREE.PerspectiveCamera(initFov, initAspect, 0.1, 140);
    camera.position.set(0, initAspect < 0.85 ? 2.85 : 2.32, initAspect < 0.85 ? 21.5 : 10.2);

    // Cinematic Thriller 3-Point + Front Fill + Dual Rim Arena Lighting
    const hemi = new THREE.HemisphereLight(0x7dd3fc, 0x1e1612, 0.46);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffebd2, 1.50);
    keyLight.position.set(5.5, 10.5, 7.5);
    keyLight.castShadow = !isSoftwareGl;
    const shadowSize = isCompactMobile ? 512 : 1536;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.camera.left = -7.5;
    keyLight.shadow.camera.right = 7.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -1.5;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.radius = 2.0;
    keyLight.shadow.bias = -0.00015;
    keyLight.shadow.normalBias = 0.032;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.46);
    fillLight.position.set(-5.5, 4.0, 8.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.76);
    rimLight.position.set(-6.5, 5.5, -5.5);
    scene.add(rimLight);

    const counterRim = new THREE.DirectionalLight(0xf97316, 0.68);
    counterRim.position.set(6.5, 4.5, -5.5);
    scene.add(counterRim);

    // Tracking Character Rim/Focus SpotLights (castShadow=false to keep WebGL texture units fast)
    const p1Spot = new THREE.SpotLight(0xffedd5, 1.05, 10, Math.PI / 6, 0.65, 1.5);
    p1Spot.castShadow = false;
    scene.add(p1Spot);
    scene.add(p1Spot.target);

    const p2Spot = new THREE.SpotLight(0xbae6fd, 1.05, 10, Math.PI / 6, 0.65, 1.5);
    p2Spot.castShadow = false;
    scene.add(p2Spot);
    scene.add(p2Spot.target);

    // Arena Stage Floor Platform (PBR textured stone/mat + clearcoat sheen)
    const floorTex = createArenaFloorTexture(stageId);
    floorTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const floorMat = new THREE.MeshPhysicalMaterial({
      map: floorTex,
      normalMap: getLeatherNormalMap(),
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughnessMap: getLeatherRoughnessMap(),
      roughness: 0.92,
      metalness: 0.12,
      clearcoat: 0.06,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.55,
    });
    const stageDeck = new THREE.Mesh(
      new THREE.BoxGeometry(19, 0.6, 8.5),
      floorMat
    );
    stageDeck.position.set(0, -0.3, 0);
    stageDeck.receiveShadow = true;
    scene.add(stageDeck);

    // Brushed Bronze/Steel Trim border & Pillars around Akhada stage
    const trimMat = new THREE.MeshPhysicalMaterial({
      color: stageId === 'bunker' ? 0x65a30d : 0xd97706,
      normalMap: getBrushedMetalNormalMap(),
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughnessMap: getBrushedMetalRoughnessMap(),
      roughness: 1.0,
      metalness: 0.88,
      anisotropy: 0.78,
      clearcoat: 0.2,
      envMapIntensity: 0.85,
    });
    const frontTrim = new THREE.Mesh(
      new THREE.BoxGeometry(19.2, 0.22, 0.25),
      trimMat
    );
    frontTrim.position.set(0, -0.06, 4.25);
    scene.add(frontTrim);

    // 4 Corner Arena Pillars
    const pillarPositions = [
      [-8.5, -3.5],
      [8.5, -3.5],
      [-8.5, 3.5],
      [8.5, 3.5],
    ];
    for (const [px, pz] of pillarPositions) {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 3.2, 12),
        trimMat
      );
      pillar.position.set(px, 1.5, pz);
      pillar.castShadow = true;
      scene.add(pillar);

      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 10),
        new THREE.MeshBasicMaterial({
          color: stageId === 'bunker' ? 0xa3e635 : 0xfacc15,
        })
      );
      lantern.position.set(px, 3.2, pz);
      scene.add(lantern);
    }

    // Illustrated Stage Backdrop Curve behind the 3D Arena (gradient sky immediate on Frame 0, stage JPEG swaps on decode)
    const stageDef = getStageDef(stageId);
    const skyFallbackTex = createArenaSkyGradientTexture(stageId);
    const backdropGeo = new THREE.CylinderGeometry(24, 24, 18, 36, 1, true, Math.PI * 0.52, Math.PI * 0.96);
    const backdropMat = new THREE.MeshBasicMaterial({
      map: skyFallbackTex,
      side: THREE.BackSide,
    });
    const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
    backdropMesh.position.set(0, 5.8, 2);
    scene.add(backdropMesh);

    let loadedStageBgTex: THREE.Texture | null = null;
    const texLoader = new THREE.TextureLoader();
    texLoader.load(stageDef.imageUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      loadedStageBgTex = tex;
      backdropMat.map = tex;
      backdropMat.needsUpdate = true;
    });

    // Build 3D Fighter Rigs with equipped customizations
    const parsedP1Custom = p1CustomKey ? (JSON.parse(p1CustomKey) as FighterCustomization) : undefined;
    const parsedP2Custom = p2CustomKey ? (JSON.parse(p2CustomKey) as FighterCustomization) : undefined;
    const p1Rig = buildFighter3D(p1Id, 1, parsedP1Custom);
    const p2Rig = buildFighter3D(p2Id, 2, parsedP2Custom);
    scene.add(p1Rig.root, p2Rig.root);

    // Projectile, Shockwave & Particle Pools
    const projectileMeshes = new Map<number, THREE.Object3D>();
    const particles3D: Particle3D[] = [];
    const shockwaves3D: Shockwave3D[] = [];
    const particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.04);
    const smokeGeo = new THREE.SphereGeometry(0.13, 8, 8);
    const shockwaveRingGeo = new THREE.RingGeometry(0.42, 0.72, 28);
    const explosionSphereGeo = new THREE.SphereGeometry(0.45, 14, 12);
    const plasmaPillarGeo = new THREE.CylinderGeometry(0.48, 0.84, 2.9, 20, 1, true);
    const radialFlashGeo = new THREE.PlaneGeometry(2.4, 2.4);

    const spawnBurst = (
      wx: number,
      wy: number,
      count: number,
      colorHex: number,
      confetti = false,
      options?: {
        smoke?: boolean;
        gravity?: number;
        spread?: number;
        upSpeed?: number;
        life?: number;
        growSpeed?: number;
      }
    ) => {
      const useSmoke = options?.smoke ?? false;
      const gravity = options?.gravity ?? 12;
      const spread = options?.spread ?? (confetti ? 7 : 9);
      const upBase = options?.upSpeed ?? (confetti ? 3.5 : 1.5);
      const baseLife = options?.life ?? (confetti ? 1.8 : 0.45);
      const growSpeed = options?.growSpeed ?? 0;
      const effectiveCount = isCompactMobile
        ? Math.max(4, Math.round(count * 0.65))
        : count;

      for (let i = 0; i < effectiveCount; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: confetti
            ? [0xfacc15, 0xf97316, 0x38bdf8, 0x22c55e, 0xffffff][i % 5]
            : colorHex,
          transparent: useSmoke,
          opacity: useSmoke ? 0.75 : 1,
        });
        const m = new THREE.Mesh(useSmoke ? smokeGeo : particleGeo, mat);
        m.position.set(wx, wy, (Math.random() - 0.5) * 0.6);
        scene.add(m);
        particles3D.push({
          mesh: m,
          vx: (Math.random() - 0.5) * spread,
          vy: upBase + Math.random() * (useSmoke ? 2.2 : 5.5),
          vz: (Math.random() - 0.5) * (useSmoke ? 1.8 : 4),
          gravity,
          growSpeed,
          life: baseLife + Math.random() * 0.25,
        });
      }
    };

    const spawnShockwave = (
      wx: number,
      wy: number,
      colorHex: number,
      flatGround: boolean,
      scaleSpeed = 8.5,
      maxLife = 0.4,
      withFlash = false
    ) => {
      const ringMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(shockwaveRingGeo, ringMat);
      ring.position.set(wx, wy, 0.05);
      if (flatGround) {
        ring.rotation.x = -Math.PI / 2;
      }
      scene.add(ring);
      shockwaves3D.push({
        mesh: ring,
        scaleSpeed,
        life: maxLife,
        maxLife,
      });

      if (withFlash) {
        const flashMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const flash = new THREE.Mesh(explosionSphereGeo, flashMat);
        flash.position.set(wx, wy, 0.1);
        scene.add(flash);
        shockwaves3D.push({
          mesh: flash,
          scaleSpeed: scaleSpeed * 0.65,
          life: maxLife * 0.65,
          maxLife: maxLife * 0.65,
        });

        const glowMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          map: getVfxRadialGlowTexture(),
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const radialGlow = new THREE.Mesh(radialFlashGeo, glowMat);
        radialGlow.position.set(wx, wy, 0.14);
        scene.add(radialGlow);
        shockwaves3D.push({
          mesh: radialGlow,
          scaleSpeed: scaleSpeed * 0.42,
          life: maxLife * 0.8,
          maxLife: maxLife * 0.8,
        });
      }
    };

    const spawnVerticalFlash = (wx: number, colorHex: number, maxLife = 0.46) => {
      const pillarMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        map: getVfxPillarGlowTexture(),
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const pillar = new THREE.Mesh(plasmaPillarGeo, pillarMat);
      pillar.position.set(wx, 1.45, 0.02);
      scene.add(pillar);
      shockwaves3D.push({
        mesh: pillar,
        scaleSpeed: 2.2,
        life: maxLife,
        maxLife,
      });
    };

    const readP1Input = (): InputState => {
      const k = keysHeldRef.current;
      const t = touchInputRef.current;
      const solo = mode !== 'LOCAL_2P';
      return {
        left: k.has('KeyA') || (solo && k.has('ArrowLeft')) || t.left,
        right: k.has('KeyD') || (solo && k.has('ArrowRight')) || t.right,
        up: k.has('KeyW') || (solo && k.has('ArrowUp')) || t.up,
        down: k.has('KeyC') || t.down,
        block: k.has('KeyS') || k.has('KeyE') || (solo && k.has('ArrowDown')) || t.block,
        light: k.has('KeyF') || (solo && k.has('Space')) || t.light,
        heavy: k.has('KeyG') || t.heavy,
        special: k.has('KeyH') || t.special,
        superMove: k.has('KeyR') || t.superMove,
      };
    };

    const readP2Input = (): InputState => {
      const k = keysHeldRef.current;
      return {
        left: k.has('ArrowLeft'),
        right: k.has('ArrowRight'),
        up: k.has('ArrowUp'),
        down: false,
        block: k.has('ArrowDown'),
        light: k.has('KeyJ'),
        heavy: k.has('KeyK'),
        special: k.has('KeyL'),
        superMove: k.has('KeyU'),
      };
    };

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let hudSyncAccum = 0;
    let cameraShake = 0;
    let cameraFovPunch = 0;
    let calloutText: string | null = null;
    let calloutColor = '#FACC15';
    let calloutTimer = 0;
    let specialBanner: SpecialBannerSnapshot | null = null;
    let specialBannerTimer = 0;
    let confettiTimer = 0;
    let lastOnlineJson = '';
    let lastRestartSeen = restartCounterRef.current;
    let lastPhaseSeen: MatchState['roundPhase'] = localStateRef.current.roundPhase;

    // Desktop uses multi-pass Bloom + subtle DSLR optical grade; mobile uses single-pass 32-bit MSAA
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let dslrPass: ShaderPass | null = null;
    if (!isSoftwareGl && !isCompactMobile) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(1, container.clientWidth),
          Math.max(1, container.clientHeight)
        ),
        0.30,
        0.32,
        0.86
      );
      composer.addPass(bloomPass);
      dslrPass = new ShaderPass(ARENA_DSLR_OPTICAL_SHADER);
      composer.addPass(dslrPass);
      composer.addPass(new OutputPass());
    }

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov =
        aspect < 1.2
          ? THREE.MathUtils.clamp(42 + (1.2 - aspect) * 20, 42, 58)
          : 42;
      camera.updateProjectionMatrix();
      const mobileNow =
        window.matchMedia('(pointer: coarse)').matches ||
        Math.min(window.innerWidth, window.innerHeight) < 768;
      const pr = isSoftwareGl
        ? 1
        : mobileNow
        ? Math.min(window.devicePixelRatio, 1.35)
        : Math.min(window.devicePixelRatio, 2);
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h);
      composer?.setSize(w, h);
      composer?.setPixelRatio(pr);
      bloomPass?.resolution.set(w, h);
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => handleResize())
        : null;
    resizeObserver?.observe(container);
    const onVisibilityChange = () => {
      lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const resolveEventActorId = (
      ev: CombatEvent,
      state: MatchState
    ): PartyId | undefined =>
      ev.profileId ??
      (ev.slot === 1
        ? state.p1.profileId
        : ev.slot === 2
        ? state.p2.profileId
        : undefined);

    const getRigForSlot = (slot?: 1 | 2) => (slot === 2 ? p2Rig : p1Rig);
    const hasCustomVfxForSlot = (slot?: 1 | 2) =>
      slot === 2 ? Boolean(parsedP2Custom?.specialVfxId) : Boolean(parsedP1Custom?.specialVfxId);

    const handleEvents = (events: CombatEvent[], state: MatchState) => {
      if (events.length === 0) return;

      for (const ev of events) {
        const wx = simXToWorld(ev.x ?? 640);
        const wy =
          ev.type === 'projectile_impact'
            ? simYToWorld(ev.y ?? 512)
            : simYToWorld(ev.y ?? 500) + 0.25;

        if (ev.type === 'round_start') {
          void soundEngine.playSlot('round_bell');
        } else if (ev.type === 'light_hit') {
          void soundEngine.playSlot('light_hit');
          cameraShake = Math.max(cameraShake, 0.16);
          spawnBurst(wx, wy, 8, 0xfacc15);
        } else if (ev.type === 'heavy_hit') {
          void soundEngine.playSlot('heavy_hit');
          cameraShake = Math.max(cameraShake, 0.34);
          spawnBurst(wx, wy, 18, 0xfb923c);
          if (ev.profileId === 'pangu') {
            spawnShockwave(wx, 0.06, 0xd6d3d1, true, 6.5, 0.36);
            spawnBurst(wx, 0.28, 12, 0xa8a29e, false, { smoke: true, gravity: 4 });
          }
        } else if (ev.type === 'attack_combo') {
          void soundEngine.playSlot('heavy_hit');
          cameraShake = Math.max(cameraShake, 0.36);
          const actorId = resolveEventActorId(ev, state);
          if (actorId === 'pangu') {
            spawnShockwave(wx, 0.06, 0xfacc15, true, 7.2, 0.38);
            spawnBurst(wx, 0.35, 18, 0xd6d3d1, false, { smoke: true, gravity: 4 });
          } else if (actorId === 'doublefire') {
            spawnShockwave(wx, wy, 0xf97316, false, 7.0, 0.34, true);
            spawnBurst(wx, wy, 18, 0xf97316);
            spawnBurst(wx, wy, 10, 0xfacc15);
          } else if (actorId === 'sukhaman') {
            spawnBurst(wx, wy, 18, 0xc084fc);
            spawnBurst(wx, wy, 10, 0xa855f7);
          } else if (actorId === 'tattiman') {
            spawnBurst(wx, wy, 16, 0xfde047);
          } else {
            spawnBurst(wx, wy, 16, 0xfacc15);
          }
        } else if (ev.type === 'perfect_block') {
          void soundEngine.playSlot('block');
          cameraShake = Math.max(cameraShake, 0.24);
          spawnShockwave(wx, wy, 0xfacc15, false, 8.4, 0.34, true);
          spawnBurst(wx, wy, 16, 0x38bdf8);
          spawnBurst(wx, wy, 10, 0xfef08a);
        } else if (ev.type === 'block') {
          void soundEngine.playSlot('block');
          cameraShake = Math.max(cameraShake, 0.1);
          spawnBurst(wx, wy, 7, 0x38bdf8);
        } else if (ev.type === 'jump_dash') {
          void soundEngine.playSlot('jump_dash');
        } else if (ev.type === 'special_start') {
          const actorId = resolveEventActorId(ev, state);
          const casterRig = getRigForSlot(ev.slot);
          const customVfx = hasCustomVfxForSlot(ev.slot);
          if (actorId) {
            void soundEngine.playSpecialForParty(actorId);
            void soundEngine.playSpecialStartForParty(actorId);
            const prof = getFighterProfile(actorId);
            specialBanner = {
              partyId: actorId,
              moveName: ev.callout || prof.moves.special.toUpperCase(),
              isSuper: false,
            };
            specialBannerTimer = 1.25;

            const startColor = customVfx
              ? casterRig.specialVfxColors.primary
              : new THREE.Color(prof.palette.aura).getHex();
            spawnVerticalFlash(wx, startColor, 0.42);
            spawnShockwave(wx, 0.06, startColor, true, 7.6, 0.36);

            if (customVfx) {
              spawnShockwave(wx, wy, casterRig.specialVfxColors.primary, false, 6.8, 0.34, true);
              spawnBurst(wx, wy, 18, casterRig.specialVfxColors.accent);
            } else if (actorId === 'pangu') {
              spawnShockwave(wx, 0.06, 0xfacc15, true, 6.2, 0.34);
              spawnBurst(wx, 0.3, 12, 0xfde047, false, { gravity: 6, spread: 5 });
            } else if (actorId === 'tattiman') {
              spawnBurst(wx, wy, 12, 0x4ade80, false, {
                smoke: true,
                gravity: -2.2,
                spread: 4,
                upSpeed: 1.8,
                growSpeed: 1.6,
              });
            } else if (actorId === 'sukhaman') {
              spawnBurst(wx, wy + 0.1, 14, 0xc084fc, false, { gravity: 0, spread: 5, upSpeed: 0.5 });
            } else if (actorId === 'doublefire') {
              spawnBurst(wx, wy + 0.1, 14, 0xf97316, false, { gravity: -2, spread: 5, upSpeed: 2.2 });
            } else {
              spawnShockwave(wx, wy, startColor, false, 6.4, 0.32, true);
              spawnBurst(wx, wy, 14, startColor);
            }
          } else {
            void soundEngine.playSlot('special');
          }
          cameraShake = Math.max(cameraShake, 0.20);
          cameraFovPunch = Math.max(cameraFovPunch, 2.2);
        } else if (ev.type === 'special') {
          const actorId = resolveEventActorId(ev, state);
          const casterRig = getRigForSlot(ev.slot);
          const customVfx = hasCustomVfxForSlot(ev.slot);
          if (customVfx) {
            spawnShockwave(wx, wy, casterRig.specialVfxColors.primary, false, 9.2, 0.40, true);
            spawnShockwave(wx, 0.06, casterRig.specialVfxColors.accent, true, 8.8, 0.38);
            spawnVerticalFlash(wx, casterRig.specialVfxColors.primary, 0.44);
            spawnBurst(wx, wy, 22, casterRig.specialVfxColors.accent);
            cameraShake = Math.max(cameraShake, 0.34);
          } else if (actorId === 'pangu') {
            spawnShockwave(wx, 0.06, 0xfacc15, true, 10.2, 0.46);
            spawnShockwave(wx, wy, 0xfde047, false, 7.6, 0.34, true);
            spawnBurst(wx, 0.35, 16, 0xd6d3d1, false, {
              smoke: true,
              gravity: 2.5,
              spread: 9,
              upSpeed: 2.8,
              life: 0.55,
              growSpeed: 2.0,
            });
            spawnBurst(wx, wy, 18, 0xfacc15);
            cameraShake = Math.max(cameraShake, 0.38);
          } else if (actorId === 'tattiman') {
            spawnShockwave(wx, wy, 0x4ade80, false, 7.5, 0.34, true);
            spawnBurst(wx, wy, 16, 0x4ade80, false, {
              smoke: true,
              gravity: -2.4,
              spread: 5.5,
              upSpeed: 1.6,
              life: 0.6,
              growSpeed: 1.8,
            });
            cameraShake = Math.max(cameraShake, 0.28);
          } else if (actorId === 'sukhaman') {
            spawnShockwave(wx, wy, 0xa855f7, false, 8.2, 0.34, true);
            spawnBurst(wx, wy, 20, 0xc084fc, false, { gravity: 2, spread: 8 });
            cameraShake = Math.max(cameraShake, 0.30);
          } else if (actorId === 'doublefire') {
            spawnShockwave(wx, wy, 0xf97316, false, 8.4, 0.36, true);
            spawnBurst(wx, wy + 0.28, 16, 0xf97316);
            spawnBurst(wx, wy - 0.24, 16, 0xfacc15);
            cameraShake = Math.max(cameraShake, 0.32);
          } else if (actorId) {
            const prof = getFighterProfile(actorId);
            const auraHex = new THREE.Color(prof.palette.aura).getHex();
            spawnShockwave(wx, wy, auraHex, false, 8.4, 0.36, true);
            spawnShockwave(wx, 0.06, auraHex, true, 8.2, 0.36);
            spawnBurst(wx, wy, 18, auraHex);
            cameraShake = Math.max(cameraShake, 0.26);
          }
          cameraFovPunch = Math.max(cameraFovPunch, 2.8);
        } else if (ev.type === 'projectile_impact') {
          const projOwner = ev.profileId ?? 'pangu';
          const atkSlot: 1 | 2 = ev.slot === 1 ? 2 : 1;
          const casterRig = getRigForSlot(atkSlot);
          const customVfx = hasCustomVfxForSlot(atkSlot);
          void soundEngine.playProjectileImpactForParty(projOwner);
          if (customVfx) {
            spawnShockwave(wx, wy, casterRig.specialVfxColors.primary, false, 9.6, 0.42, true);
            spawnBurst(wx, wy, 22, casterRig.specialVfxColors.accent);
          } else if (projOwner === 'pangu') {
            spawnShockwave(wx, wy, 0xfacc15, false, 9.8, 0.42, true);
            spawnShockwave(wx, 0.06, 0xfde047, true, 7.5, 0.36);
            spawnBurst(wx, wy, 20, 0xfacc15);
            spawnBurst(wx, wy, 12, 0xfef08a);
          } else if (projOwner === 'tattiman') {
            spawnShockwave(wx, wy, 0x4ade80, false, 9.2, 0.4, true);
            spawnBurst(wx, wy, 18, 0x4ade80, false, {
              smoke: true,
              gravity: -1.8,
              spread: 8.5,
              life: 0.65,
              growSpeed: 2.0,
            });
            spawnBurst(wx, wy, 14, 0xf97316);
          } else if (projOwner === 'sukhaman') {
            spawnShockwave(wx, wy, 0xa855f7, false, 8.8, 0.36, true);
            spawnBurst(wx, wy, 20, 0xc084fc);
            spawnBurst(wx, wy, 10, 0xf5d0fe);
          } else if (projOwner === 'doublefire') {
            spawnShockwave(wx, wy, 0xf97316, false, 9.6, 0.42, true);
            spawnBurst(wx, wy, 18, 0xf97316);
            spawnBurst(wx, wy, 14, 0xfacc15);
          } else {
            const prof = getFighterProfile(projOwner);
            const impactHex = new THREE.Color(prof.palette.aura).getHex();
            spawnShockwave(wx, wy, impactHex, false, 8.6, 0.38, true);
            spawnBurst(wx, wy, 18, impactHex);
          }
          cameraShake = Math.max(cameraShake, 0.38);
          cameraFovPunch = Math.max(cameraFovPunch, 2.5);
        } else if (ev.type === 'super_finisher') {
          const casterRig = getRigForSlot(ev.slot);
          const customVfx = hasCustomVfxForSlot(ev.slot);
          void soundEngine.playSlot('super_finisher');
          if (ev.profileId) {
            void soundEngine.playSpecialForParty(ev.profileId);
            const prof = getFighterProfile(ev.profileId);
            specialBanner = {
              partyId: ev.profileId,
              moveName: ev.callout || prof.moves.superMove.toUpperCase(),
              isSuper: true,
            };
            specialBannerTimer = 1.4;
          }
          const superColor = customVfx ? casterRig.specialVfxColors.primary : 0xfb923c;
          const superAccent = customVfx ? casterRig.specialVfxColors.accent : 0xfacc15;
          cameraShake = Math.max(cameraShake, 0.46);
          cameraFovPunch = Math.max(cameraFovPunch, 4.2);
          spawnVerticalFlash(wx, superColor, 0.56);
          spawnShockwave(wx, 0.06, superAccent, true, 11.5, 0.46);
          spawnShockwave(wx, wy, superColor, false, 10.6, 0.44, true);
          spawnBurst(wx, wy, 26, superAccent);
        } else if (ev.type === 'ko_impact') {
          void soundEngine.playSlot('ko_impact');
          cameraShake = Math.max(cameraShake, 0.55);
          cameraFovPunch = Math.max(cameraFovPunch, 4.5);
          spawnVerticalFlash(wx, 0xef4444, 0.55);
          spawnShockwave(wx, wy, 0xef4444, false, 11.5, 0.48, true);
          spawnBurst(wx, wy, 28, 0xef4444);
        } else if (ev.type === 'match_over' && ev.slot) {
          const winner = ev.slot === 1 ? state.p1 : state.p2;
          const winnerId = ev.profileId ?? winner.profileId;
          if (!victorySoundPlayedRef.current) {
            victorySoundPlayedRef.current = true;
            void soundEngine.playVictoryForParty(winnerId);
          }
          spawnBurst(simXToWorld(winner.x), 3.4, 42, 0xfacc15, true);
        }

        if (ev.callout) {
          calloutText = ev.callout;
          calloutColor =
            ev.type === 'ko_impact'
              ? '#EF4444'
              : ev.type === 'perfect_block'
              ? '#FACC15'
              : ev.type === 'block'
              ? '#38BDF8'
              : '#FACC15';
          calloutTimer = 0.9;
        }
      }
    };

    const tick = () => {
      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;

      if (restartCounterRef.current !== lastRestartSeen) {
        lastRestartSeen = restartCounterRef.current;
        calloutText = null;
        calloutTimer = 0;
        specialBanner = null;
        specialBannerTimer = 0;
      }

      let activeState: MatchState;

      if (mode === 'ONLINE' && onlineStateRef?.current) {
        activeState = onlineStateRef.current;
        const localInput = readP1Input();
        const serialized = JSON.stringify(localInput);
        if (serialized !== lastOnlineJson) {
          lastOnlineJson = serialized;
          onSendOnlineInputRef.current?.(localInput);
        }
        if (onlineEventsRef && onlineEventsRef.current.length > 0) {
          const evs = onlineEventsRef.current.splice(0);
          handleEvents(evs, activeState);
        }
      } else {
        activeState = localStateRef.current;
        if (!pausedRef.current) {
          const p1In = watchAI
            ? computeAIInput(activeState, 1, 'normal')
            : readP1Input();
          const p2In =
            mode === 'LOCAL_2P'
              ? readP2Input()
              : computeAIInput(activeState, 2, difficulty);
          const evs = stepMatchState(activeState, p1In, p2In, dt);
          handleEvents(evs, activeState);
        }
      }

      // Animate 3D Fighters with smooth skeletal crossfade
      animateFighter3D(p1Rig, activeState.p1, elapsed, dt, false);
      animateFighter3D(p2Rig, activeState.p2, elapsed, dt, false);

      // Track fighters smoothly with zero allocations
      const p1WorldX = p1Rig.root.position.x;
      const p2WorldX = p2Rig.root.position.x;
      p1Spot.position.set(p1WorldX - 1.2, 3.6, 2.2);
      p1Spot.target.position.set(p1WorldX, 1.05, 0);
      p2Spot.position.set(p2WorldX + 1.2, 3.6, 2.2);
      p2Spot.target.position.set(p2WorldX, 1.05, 0);

      // Sync 3D Projectiles + Continuous Character-Themed Trails
      const seenIds = new Set<number>();
      for (const proj of activeState.projectiles) {
        seenIds.add(proj.id);
        let mesh = projectileMeshes.get(proj.id);
        if (!mesh) {
          mesh = createProjectileObject(proj);
          scene.add(mesh);
          projectileMeshes.set(proj.id, mesh);
        }
        const px = simXToWorld(proj.x);
        const py = simYToWorld(proj.y);
        mesh.position.set(px, py, 0);

        if (proj.profileId === 'pangu') {
          // Golden Thunder Foot-Bolt spins & leaves electric gold sparks
          mesh.rotation.x += dt * 16;
          if (Math.random() < 0.72) {
            spawnBurst(px, py, 1, 0xfacc15, false, {
              gravity: 0,
              spread: 2.8,
              upSpeed: 0.4,
              life: 0.24,
            });
          }
        } else if (proj.profileId === 'tattiman') {
          // Scooty Rocket spins axially & leaves green smoke puffs!
          mesh.rotation.x += dt * 10;
          if (Math.random() < 0.72) {
            const tailX = px - (proj.vx >= 0 ? 0.42 : -0.42);
            spawnBurst(tailX, py, 1, 0x4ade80, false, {
              smoke: true,
              gravity: -2.6,
              spread: 1.8,
              upSpeed: 0.7,
              life: 0.42,
              growSpeed: 1.9,
            });
          }
        } else if (proj.profileId === 'sukhaman') {
          mesh.rotation.z += dt * 12;
          mesh.rotation.y += dt * 10;
          if (Math.random() < 0.65) {
            spawnBurst(px, py, 1, 0xc084fc, false, {
              gravity: 0,
              spread: 2.5,
              upSpeed: 0.3,
              life: 0.25,
            });
          }
        } else if (proj.profileId === 'doublefire') {
          mesh.rotation.z += dt * 14;
          mesh.rotation.y += dt * 11;
          if (Math.random() < 0.7) {
            spawnBurst(px, py, 1, Math.random() < 0.5 ? 0xf97316 : 0xfacc15, false, {
              gravity: -3.2,
              spread: 2.6,
              upSpeed: 1.4,
              life: 0.28,
            });
          }
        } else {
          mesh.rotation.z += dt * 10;
          mesh.rotation.y += dt * 8;
        }
      }
      for (const [id, mesh] of projectileMeshes.entries()) {
        if (!seenIds.has(id)) {
          scene.remove(mesh);
          disposeObject3D(mesh);
          projectileMeshes.delete(id);
        }
      }

      // Step 3D Shockwaves
      for (let i = shockwaves3D.length - 1; i >= 0; i--) {
        const sw = shockwaves3D[i];
        sw.life -= dt;
        sw.mesh.scale.addScalar(sw.scaleSpeed * dt);
        const mat = sw.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, (sw.life / sw.maxLife) * 0.9);
        if (sw.life <= 0) {
          scene.remove(sw.mesh);
          mat.dispose();
          shockwaves3D.splice(i, 1);
        }
      }

      // Step 3D Particles + Victory Confetti Shower
      if (activeState.roundPhase === 'MATCH_END' && activeState.winnerSlot) {
        confettiTimer -= dt;
        if (confettiTimer <= 0) {
          confettiTimer = 0.22;
          const winner = activeState.winnerSlot === 1 ? activeState.p1 : activeState.p2;
          spawnBurst(simXToWorld(winner.x), 3.6, 8, 0xfacc15, true);
        }
      }

      for (let i = particles3D.length - 1; i >= 0; i--) {
        const pt = particles3D[i];
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.vy -= pt.gravity * dt;
        if (pt.growSpeed > 0) {
          pt.mesh.scale.addScalar(pt.growSpeed * dt);
        }
        pt.mesh.rotation.x += dt * 7;
        pt.mesh.rotation.y += dt * 9;
        pt.life -= dt;
        if (pt.life <= 0 || pt.mesh.position.y < -0.2) {
          scene.remove(pt.mesh);
          (pt.mesh.material as THREE.Material).dispose();
          particles3D.splice(i, 1);
        }
      }

      // Dynamic Broadcast Camera + Impact FOV Punch + Victory Zoom-In
      cameraShake = Math.max(0, cameraShake - dt * 1.8);
      if (cameraFovPunch > 0.01) {
        cameraFovPunch = THREE.MathUtils.damp(cameraFovPunch, 0, 10, dt);
      } else {
        cameraFovPunch = 0;
      }
      const curAspect = Math.max(0.42, container.clientWidth / Math.max(1, container.clientHeight));
      const baseFov =
        curAspect < 1.2
          ? THREE.MathUtils.clamp(42 + (1.2 - curAspect) * 20, 42, 58)
          : 42;
      if (Math.abs(camera.fov - (baseFov + cameraFovPunch)) > 0.05) {
        camera.fov = baseFov + cameraFovPunch;
        camera.updateProjectionMatrix();
      }
      const sx = (Math.random() - 0.5) * cameraShake;
      const sy = (Math.random() - 0.5) * cameraShake;

      if (activeState.roundPhase === 'MATCH_END' && activeState.winnerSlot) {
        const winner = activeState.winnerSlot === 1 ? activeState.p1 : activeState.p2;
        const wx = simXToWorld(winner.x);
        const victoryZ = curAspect < 1 ? 8.2 : 4.9;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, wx + 0.65, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 2.05, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, victoryZ, 4.5, dt);
        camera.lookAt(wx + 0.35, 1.4, 0);
      } else {
        const p1x = simXToWorld(activeState.p1.x);
        const p2x = simXToWorld(activeState.p2.x);
        const midX = (p1x + p2x) * 0.5;
        const span = Math.abs(p1x - p2x);
        const horizTan = Math.max(0.18, Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * curAspect);
        const requiredHalfWidth = Math.max(3.4, span * 0.5 + 1.65);
        const frustumZ = requiredHalfWidth / horizTan;
        const baseZ = 5.6 + span * 0.52;
        const targetZ = THREE.MathUtils.clamp(Math.max(baseZ, frustumZ), 6.6, 26.0);
        const camY = curAspect < 0.85 ? 2.85 : 2.28;
        const lookY = curAspect < 0.85 ? 1.05 : 1.24;

        camera.position.x = THREE.MathUtils.damp(camera.position.x, midX, 8, dt) + sx;
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camY, 8, dt) + sy;
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 6, dt);
        camera.lookAt(midX, lookY, 0);
      }

      if (calloutTimer > 0) {
        calloutTimer -= dt;
        if (calloutTimer <= 0) calloutText = null;
      }

      if (specialBannerTimer > 0) {
        specialBannerTimer -= dt;
        if (specialBannerTimer <= 0) specialBanner = null;
      }

      // Fallback safeguard: ensure victory sound & tournament winner reporting always trigger once on MATCH_END
      if (activeState.roundPhase === 'MATCH_END' && activeState.winnerSlot) {
        const winId =
          activeState.winnerSlot === 1
            ? activeState.p1.profileId
            : activeState.p2.profileId;

        if (!victorySoundPlayedRef.current) {
          victorySoundPlayedRef.current = true;
          void soundEngine.playVictoryForParty(winId);
        }

        if (!completedReportedRef.current) {
          completedReportedRef.current = true;
          onMatchCompleteRef.current?.(activeState.winnerSlot, winId, activeState);
        }
      }

      // Sync lightweight React HUD
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.06 || activeState.roundPhase !== lastPhaseSeen) {
        hudSyncAccum = 0;
        lastPhaseSeen = activeState.roundPhase;
        setHud({
          p1Hp: activeState.p1.hp,
          p1MaxHp: activeState.p1.maxHp,
          p1Super: activeState.p1.superMeter,
          p1Rounds: activeState.p1.roundsWon,
          p1Combo: activeState.p1.comboCount,
          p1SpecialCd: activeState.p1.specialCooldown,
          p1MaxSpecialCd: activeState.p1.maxSpecialCooldown,
          p2Hp: activeState.p2.hp,
          p2MaxHp: activeState.p2.maxHp,
          p2Super: activeState.p2.superMeter,
          p2Rounds: activeState.p2.roundsWon,
          p2Combo: activeState.p2.comboCount,
          p2SpecialCd: activeState.p2.specialCooldown,
          p2MaxSpecialCd: activeState.p2.maxSpecialCooldown,
          roundNumber: activeState.roundNumber,
          roundTimer: activeState.roundTimer,
          roundPhase: activeState.roundPhase,
          winnerSlot: activeState.winnerSlot,
          calloutText,
          calloutColor,
          specialBanner,
        });
      }

      if (isSoftwareGl || !composer) renderer.render(scene, camera);
      else composer.render();

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    // Snap Frame 0 positions & combat stances so software WebGL renders separated fighters immediately
    const initialState =
      mode === 'ONLINE' && onlineStateRef?.current
        ? onlineStateRef.current
        : localStateRef.current;
    p1Rig.root.position.set(
      simXToWorld(initialState.p1.x),
      simYToWorld(initialState.p1.y),
      0
    );
    p2Rig.root.position.set(
      simXToWorld(initialState.p2.x),
      simYToWorld(initialState.p2.y),
      0
    );
    animateFighter3D(p1Rig, initialState.p1, 0, 0.016, false);
    animateFighter3D(p2Rig, initialState.p2, 0, 0.016, false);
    p1Spot.position.set(p1Rig.root.position.x - 1.2, 3.6, 2.2);
    p1Spot.target.position.set(p1Rig.root.position.x, 1.05, 0);
    p2Spot.position.set(p2Rig.root.position.x + 1.2, 3.6, 2.2);
    p2Spot.target.position.set(p2Rig.root.position.x, 1.05, 0);
    camera.lookAt(0, initAspect < 0.85 ? 1.05 : 1.32, 0);

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      p1Rig.mixer.stopAllAction();
      p2Rig.mixer.stopAllAction();
      particleGeo.dispose();
      smokeGeo.dispose();
      shockwaveRingGeo.dispose();
      explosionSphereGeo.dispose();
      plasmaPillarGeo.dispose();
      radialFlashGeo.dispose();
      floorTex.dispose();
      loadedStageBgTex?.dispose();
      envTarget.dispose();
      bloomPass?.dispose();
      dslrPass?.dispose();
      composer?.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [p1Id, p2Id, p1CustomKey, p2CustomKey, stageId, mode, difficulty, watchAI, onlineStateRef, onlineEventsRef]);

  const p1Pct = Math.max(0, Math.round((hud.p1Hp / hud.p1MaxHp) * 100));
  const p2Pct = Math.max(0, Math.round((hud.p2Hp / hud.p2MaxHp) * 100));
  const winnerProfile =
    hud.winnerSlot === 1 ? p1Profile : hud.winnerSlot === 2 ? p2Profile : null;

  const activePlayerSpecialCd =
    mode === 'ONLINE' && myOnlineSlot === 2 ? hud.p2SpecialCd : hud.p1SpecialCd;
  const activePlayerMaxSpecialCd =
    mode === 'ONLINE' && myOnlineSlot === 2
      ? hud.p2MaxSpecialCd
      : hud.p1MaxSpecialCd;
  const activePlayerSuper =
    mode === 'ONLINE' && myOnlineSlot === 2 ? hud.p2Super : hud.p1Super;

  return (
    <div className="touch-arena relative h-[100dvh] w-full bg-[#070912] overflow-hidden">
      {/* Isolated WebGL 3D Canvas Mount */}
      <div ref={mountRef} className="w-full h-full touch-arena" />

      {webglLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#070912]/90 p-4 text-center">
          <div className="rounded-2xl border border-amber-400/50 bg-[#121629] px-6 py-4 text-sm text-slate-200">
            Restoring 3D Arena graphics context...
          </div>
        </div>
      )}

      {/* Low-Occlusion Top Combat HUD (No backdrop-filter over WebGL!) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 py-2 sm:py-3"
        style={{
          paddingTop: 'max(0.45rem, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(0.6rem, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(0.6rem, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="max-w-6xl mx-auto grid grid-cols-[1fr_auto_1fr] items-start gap-2 sm:gap-4">
          {/* P1 HUD */}
          <div className="min-w-0 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <FighterAvatar
                  partyId={p1Id}
                  size={34}
                  className="sm:w-10 sm:h-10"
                />
                <div className="min-w-0">
                  <div className="font-display text-xs sm:text-sm md:text-base font-extrabold text-white truncate">
                    {p1Profile.fighterName}
                    {mode === 'ONLINE' && myOnlineSlot === 1 && (
                      <span className="ml-1 text-[10px] sm:text-xs text-amber-400">
                        (YOU)
                      </span>
                    )}
                  </div>
                  <div className="font-mono-num text-[10px] sm:text-[11px] text-amber-300 font-semibold truncate">
                    {p1Profile.partyShort} · {hud.p1Hp}/{hud.p1MaxHp}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {[0, 1].map((idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border ${
                      hud.p1Rounds > idx
                        ? 'bg-amber-400 border-amber-200'
                        : 'bg-slate-900 border-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="h-2.5 sm:h-3.5 md:h-4 w-full rounded bg-[#0B0E1A]/90 border border-slate-700 overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${p1Pct}%`,
                  backgroundColor: p1Pct > 30 ? p1Profile.palette.primary : '#EF4444',
                }}
              />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="h-1.5 sm:h-2 flex-1 rounded bg-[#0B0E1A]/90 border border-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-100"
                  style={{ width: `${Math.min(100, Math.round(hud.p1Super))}%` }}
                />
              </div>
              <span className="font-mono-num text-[9px] sm:text-[10px] font-bold text-amber-300 shrink-0">
                {hud.p1Super >= 100 ? 'SUPER' : `${Math.round(hud.p1Super)}%`}
              </span>
            </div>
          </div>

          {/* Center Clock */}
          <div className="flex flex-col items-center shrink-0">
            <div className="min-w-[54px] sm:min-w-[68px] px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-[#0B0E1A]/92 border border-slate-700 text-center">
              <div className="text-[9px] sm:text-[10px] font-bold text-amber-400 leading-tight">
                R{hud.roundNumber}
              </div>
              <div className="font-mono-num text-lg sm:text-2xl font-extrabold text-white leading-none">
                {Math.ceil(hud.roundTimer)}
              </div>
            </div>
          </div>

          {/* P2 HUD */}
          <div className="min-w-0 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1.5 flex-row-reverse">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-row-reverse text-right">
                <FighterAvatar
                  partyId={p2Id}
                  size={34}
                  className="sm:w-10 sm:h-10"
                />
                <div className="min-w-0">
                  <div className="font-display text-xs sm:text-sm md:text-base font-extrabold text-white truncate">
                    {mode === 'ONLINE' && myOnlineSlot === 2 && (
                      <span className="mr-1 text-[10px] sm:text-xs text-amber-400">
                        (YOU)
                      </span>
                    )}
                    {p2Profile.fighterName}
                  </div>
                  <div className="font-mono-num text-[10px] sm:text-[11px] text-sky-300 font-semibold truncate">
                    {hud.p2Hp}/{hud.p2MaxHp} · {p2Profile.partyShort}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {[0, 1].map((idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border ${
                      hud.p2Rounds > idx
                        ? 'bg-sky-400 border-sky-200'
                        : 'bg-slate-900 border-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="h-2.5 sm:h-3.5 md:h-4 w-full rounded bg-[#0B0E1A]/90 border border-slate-700 overflow-hidden flex justify-end">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${p2Pct}%`,
                  backgroundColor: p2Pct > 30 ? p2Profile.palette.primary : '#EF4444',
                }}
              />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-row-reverse">
              <div className="h-1.5 sm:h-2 flex-1 rounded bg-[#0B0E1A]/90 border border-slate-800 overflow-hidden flex justify-end">
                <div
                  className="h-full bg-sky-400 transition-all duration-100"
                  style={{ width: `${Math.min(100, Math.round(hud.p2Super))}%` }}
                />
              </div>
              <span className="font-mono-num text-[9px] sm:text-[10px] font-bold text-sky-300 shrink-0">
                {hud.p2Super >= 100 ? 'SUPER' : `${Math.round(hud.p2Super)}%`}
              </span>
            </div>
          </div>
        </div>

        {/* Centered Quick Utility Strip (never collides with P1/P2 health bars) */}
        <div className="mt-1.5 flex justify-center">
          <div className="pointer-events-auto inline-flex items-center gap-1.5">
            {mode !== 'ONLINE' && (
              <button
                onClick={() => setPaused((p) => !p)}
                className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#0B0E1A]/92 border border-slate-700 text-slate-200 hover:text-white cursor-pointer"
                aria-label="Pause Game"
                title="Pause"
              >
                {paused ? (
                  <Play className="w-3.5 h-3.5" />
                ) : (
                  <Pause className="w-3.5 h-3.5" />
                )}
              </button>
            )}
            <button
              onClick={() => {
                const next = !muted;
                soundEngine.setMuted(next);
                setMuted(next);
              }}
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#0B0E1A]/92 border border-slate-700 text-slate-200 hover:text-white cursor-pointer"
              aria-label="Toggle Mute"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            {!watchAI && (
              <button
                onClick={() => setTouchControlsEnabled((v) => !v)}
                className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-[#0B0E1A]/92 border border-slate-700 text-slate-200 hover:text-white cursor-pointer"
                aria-label="Toggle On-Screen Touch Controls"
                title={
                  touchControlsEnabled
                    ? 'Hide Touch Controls'
                    : 'Show Touch Controls'
                }
              >
                <Gamepad2
                  className={`w-3.5 h-3.5 ${
                    touchControlsEnabled ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Combo Counter HUD (Left / Right) */}
      {hud.roundPhase === 'FIGHT' && hud.p1Combo >= 2 && (
        <div className="pointer-events-none absolute top-24 left-3 sm:left-6 z-10">
          <div className="font-display text-xl sm:text-3xl font-extrabold text-amber-400 drop-shadow-[0_2px_0_#000] tabular-nums">
            {hud.p1Combo} HIT COMBO!
          </div>
        </div>
      )}
      {hud.roundPhase === 'FIGHT' && hud.p2Combo >= 2 && (
        <div className="pointer-events-none absolute top-24 right-3 sm:right-6 z-10 text-right">
          <div className="font-display text-xl sm:text-3xl font-extrabold text-sky-400 drop-shadow-[0_2px_0_#000] tabular-nums">
            {hud.p2Combo} HIT COMBO!
          </div>
        </div>
      )}

      {/* Round Intro / Action Callouts */}
      {hud.roundPhase === 'INTRO' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="-translate-y-12 sm:translate-y-0 px-7 py-3.5 sm:px-8 sm:py-4 rounded-2xl bg-[#0B0E1A]/92 border-2 border-amber-400 text-center">
            <div className="text-xs font-bold text-amber-400">
              {p1Profile.partyShort} VS {p2Profile.partyShort}
            </div>
            <div className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-1">
              ROUND {hud.roundNumber}
            </div>
          </div>
        </div>
      )}

      {/* Special Attack Cut-In Banner */}
      {hud.specialBanner && hud.roundPhase === 'FIGHT' && (
        <div className="pointer-events-none absolute inset-x-0 top-24 sm:top-28 flex justify-center px-4 z-10">
          <div
            className={`flex items-center gap-2.5 sm:gap-3 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-2xl border-2 bg-[#090C18]/92 shadow-2xl ${
              hud.specialBanner.isSuper ? 'border-rose-500' : 'border-amber-400'
            }`}
          >
            <FighterAvatar partyId={hud.specialBanner.partyId} size={36} className="sm:w-[42px] sm:h-[42px]" />
            <div>
              <div className="text-[9px] sm:text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                {getFighterProfile(hud.specialBanner.partyId).fighterName} ·{' '}
                {hud.specialBanner.isSuper ? 'SUPER FINISHER' : 'SPECIAL ATTACK'}
              </div>
              <div className="font-display text-base sm:text-lg md:text-xl font-extrabold text-white leading-tight">
                {hud.specialBanner.moveName}
              </div>
            </div>
          </div>
        </div>
      )}

      {hud.calloutText && hud.roundPhase === 'FIGHT' && !hud.specialBanner && (
        <div className="pointer-events-none absolute inset-x-0 top-28 sm:top-32 flex justify-center z-10">
          <div
            className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight drop-shadow-[0_3px_0_#000]"
            style={{ color: hud.calloutColor }}
          >
            {hud.calloutText}
          </div>
        </div>
      )}

      {/* Mobile / Touch Virtual Joystick + Action Arc (always shown during INTRO & FIGHT) */}
      <VirtualControls
        touchInputRef={touchInputRef}
        specialCooldown={activePlayerSpecialCd}
        maxSpecialCooldown={activePlayerMaxSpecialCd}
        superMeter={activePlayerSuper}
        visible={!watchAI && (hud.roundPhase === 'FIGHT' || hud.roundPhase === 'INTRO') && !paused && touchControlsEnabled}
        dimmed={hud.roundPhase === 'INTRO'}
      />

      {/* Desktop Keyboard Hint Strip (respects gameplayHints setting & hides when touch controls active) */}
      {gameplayHints && !watchAI && hud.roundPhase === 'FIGHT' && !paused && !touchControlsEnabled && (
        <div className="pointer-events-none hidden lg:flex absolute inset-x-0 bottom-3 justify-center">
          <div className="text-xs text-slate-300 bg-[#0B0E1A]/85 px-3.5 py-1.5 rounded-lg border border-slate-800">
            {mode === 'LOCAL_2P'
              ? 'P1: WASD + F/G/H/R  ·  P2: Arrows + J/K/L/U'
              : 'A/D Move · W Jump · C Crouch · S Block · F Light · G Heavy · H Special · R Super'}
          </div>
        </div>
      )}

      {/* Pause Modal (Responsive for short landscape phones) */}
      {paused && hud.roundPhase !== 'MATCH_END' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070912]/85 p-3 sm:p-4">
          <div className="w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#121629] p-4 sm:p-6 text-center space-y-3 sm:space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              Match Paused
            </h2>
            <div className="space-y-2">
              <button
                onClick={() => setPaused(false)}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
              >
                Resume Fight
              </button>
              <button
                onClick={restartLocalMatch}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restart Match
              </button>
              <button
                onClick={() => {
                  soundEngine.stopAllCustomVoices();
                  onExitArena();
                }}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 font-semibold text-sm cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Exit Arena
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grand Victory Celebration Overlay (Scroll-safe on short landscape phones, keeps 3D Fighter visible!) */}
      {hud.roundPhase === 'MATCH_END' && winnerProfile && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center sm:justify-end p-3 sm:p-6 md:p-10 pointer-events-none"
          style={{
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <div className="pointer-events-auto w-full max-w-xs sm:max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl border-2 border-amber-400 bg-[#0E1222]/95 p-4 sm:p-6 text-center shadow-2xl">
            <Trophy className="w-7 h-7 sm:w-10 sm:h-10 text-amber-400 mx-auto mb-1" />
            <div className="text-[11px] sm:text-xs font-bold text-amber-400 tracking-wider">
              GRAND VICTORY
            </div>
            <div className="my-2.5 sm:my-4 flex justify-center">
              <FighterAvatar
                partyId={winnerProfile.id}
                size={76}
                className="sm:w-[108px] sm:h-[108px]"
              />
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              {winnerProfile.fighterName}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5 sm:mt-1">
              {winnerProfile.partyName} wins {hud.p1Rounds} – {hud.p2Rounds}
            </p>

            {lastReward && lastReward.granted && (
              <div className="mt-2.5 rounded-xl border border-amber-500/40 bg-[#121629] px-3 py-2 text-xs space-y-0.5">
                <div className="inline-flex items-center gap-1.5 font-mono-num font-extrabold text-amber-300 tabular-nums">
                  <Coins className="w-3.5 h-3.5" />
                  +{lastReward.coinsAwarded} Fighter Coins · +{lastReward.xpAwarded} XP
                </div>
                <div className="text-[11px] text-slate-400">
                  {lastReward.leveledUp
                    ? `Level Up! Reached Level ${lastReward.profile.level}`
                    : lastReward.reason}
                </div>
              </div>
            )}

            <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() =>
                  void soundEngine
                    .unlock()
                    .then(() => soundEngine.playVictoryForParty(winnerProfile.id))
                }
                className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Replay Victory Sound
              </button>
            </div>

            <div className="mt-3.5 sm:mt-5 flex flex-col gap-2">
              {mode === 'TOURNAMENT' ? (
                <button
                  onClick={() => {
                    soundEngine.stopVictorySound();
                    onExitArena();
                  }}
                  className="w-full min-h-[44px] py-2.5 sm:py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  Continue Tournament Bracket
                </button>
              ) : mode === 'ONLINE' ? (
                <>
                  <button
                    onClick={() => {
                      soundEngine.stopVictorySound();
                      onOnlineRematch?.();
                    }}
                    className="w-full min-h-[44px] py-2.5 sm:py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
                  >
                    Return to Room Lobby (Rematch)
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.stopVictorySound();
                      onExitArena();
                    }}
                    className="w-full min-h-[44px] py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm cursor-pointer"
                  >
                    Leave Online Arena
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={restartLocalMatch}
                    className="w-full min-h-[44px] py-2.5 sm:py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
                  >
                    Play Again
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.stopVictorySound();
                      onExitArena();
                    }}
                    className="w-full min-h-[44px] py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm cursor-pointer"
                  >
                    Back to Menu
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
