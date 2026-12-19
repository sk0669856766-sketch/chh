import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { animateFighter3D, buildFighter3D, type Fighter3DRig } from '../game/fighter3d';
import {
  createDSLRPedestalGradientTexture,
  createDSLRStudioGradientTexture,
} from '../game/humanoidTextures';
import type { FighterCustomization } from '../game/progressionTypes';
import type { FighterActionState, FighterEntity, PartyId } from '../game/types';

const DSLR_OPTICAL_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    vignetteStrength: { value: 0.24 },
    clarity: { value: 1.04 },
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
      vec2 centered = (vUv - 0.5) * vec2(1.18, 1.0);
      float vig = smoothstep(0.32, 0.92, dot(centered, centered));
      vec3 col = tex.rgb * (1.0 - vig * vignetteStrength);
      col = mix(col, col * col * (3.0 - 2.0 * clamp(col, 0.0, 1.0)), 0.06) * clarity;
      gl_FragColor = vec4(max(col, vec3(0.0)), tex.a);
    }
  `,
};

export type PreviewPoseMode = 'idle' | 'special' | 'victory';

interface FighterPreviewCanvasProps {
  partyId: PartyId;
  customization?: FighterCustomization;
  poseMode?: PreviewPoseMode;
  onPoseModeChange?: (mode: PreviewPoseMode) => void;
  className?: string;
}

function disposeRigMeshesOnly(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      // Dispose per-rig materials only; shared procedural Canvas/DataTextures stay cached in module maps.
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}

function createPreviewEntity(partyId: PartyId): FighterEntity {
  return {
    slot: 1,
    profileId: partyId,
    x: 640,
    y: 590,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: 200,
    maxHp: 200,
    superMeter: 0,
    roundsWon: 0,
    state: 'idle',
    stateTimer: 0,
    stateDuration: 0,
    hitDelivered: false,
    hitFlashTimer: 0,
    comboCount: 0,
    comboResetTimer: 0,
    specialCooldown: 0,
    maxSpecialCooldown: 1.8,
    invulnTimer: 0,
    moveHoldTime: 0,
    comboQueued: false,
    blockStartTick: 0,
  };
}

export const FighterPreviewCanvas: React.FC<FighterPreviewCanvasProps> = ({
  partyId,
  customization,
  poseMode = 'idle',
  onPoseModeChange,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const yawRef = useRef<number>(-0.26);
  const currentYawRef = useRef<number>(-0.26);
  const zoomRef = useRef<number>(3.38);
  const autoSpinRef = useRef<boolean>(true);
  const draggingRef = useRef<{ active: boolean; lastX: number }>({
    active: false,
    lastX: 0,
  });
  const poseModeRef = useRef<PreviewPoseMode>(poseMode);
  const prevPartyIdRef = useRef<PartyId>(partyId);
  const [webglLost, setWebglLost] = useState(false);

  // Persistent WebGL context refs so switching fighters or Store items NEVER recreates WebGL/PMREM/Shaders
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const isSoftwareGlRef = useRef<boolean>(false);
  const rigRef = useRef<Fighter3DRig | null>(null);
  const previewEntityRef = useRef<FighterEntity>(createPreviewEntity(partyId));
  const initialPartyRef = useRef<PartyId>(partyId);
  const initialCustomRef = useRef<FighterCustomization | undefined>(customization);

  useEffect(() => {
    poseModeRef.current = poseMode;
  }, [poseMode]);

  const customizationKey = JSON.stringify(customization || {});

  // Mount-once WebGLRenderer, Scene, PMREM environment, Studio Lighting & Loop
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
    isSoftwareGlRef.current = isSoftwareGl;

    const isCompact =
      window.matchMedia('(pointer: coarse)').matches ||
      Math.min(window.innerWidth, window.innerHeight) < 768;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : isCompact
        ? Math.min(window.devicePixelRatio, 1.35)
        : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight)
    );
    renderer.domElement.className = 'block w-full h-full touch-none select-none cursor-grab active:cursor-grabbing';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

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
    const studioBgTex = createDSLRStudioGradientTexture();
    scene.background = studioBgTex;
    scene.fog = new THREE.FogExp2(0x0c1120, 0.028);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.56;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(0.5, container.clientWidth / Math.max(1, container.clientHeight)),
      0.1,
      60
    );
    camera.position.set(0, 1.15, zoomRef.current);
    camera.lookAt(0, 0.96, 0);
    cameraRef.current = camera;

    const hemi = new THREE.HemisphereLight(0xa5d8ff, 0x261a14, 0.52);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.56);
    keyLight.position.set(3.6, 5.8, 5.4);
    keyLight.castShadow = !isSoftwareGl;
    const shadowSize = isCompact ? 512 : 1024;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.camera.left = -1.45;
    keyLight.shadow.camera.right = 1.45;
    keyLight.shadow.camera.top = 2.35;
    keyLight.shadow.camera.bottom = -0.35;
    keyLight.shadow.camera.near = 1.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.radius = 2.4;
    keyLight.shadow.bias = -0.00015;
    keyLight.shadow.normalBias = 0.022;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.52);
    fillLight.position.set(-3.4, 2.5, 4.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.84);
    rimLight.position.set(-4.4, 4.2, -3.8);
    scene.add(rimLight);

    const accentRim = new THREE.DirectionalLight(0xfbbf24, 0.62);
    accentRim.position.set(4.4, 3.2, -3.5);
    scene.add(accentRim);

    const heroSpot = new THREE.SpotLight(0xfffbeb, 1.25, 9, Math.PI / 5, 0.65, 1.4);
    heroSpot.castShadow = false;
    heroSpot.position.set(1.6, 3.3, -2.6);
    heroSpot.target.position.set(0, 1.1, 0);
    scene.add(heroSpot);
    scene.add(heroSpot.target);

    // Sculpted DSLR Gradient Turn-Table Pedestal Disc
    const pedestalTex = createDSLRPedestalGradientTexture();
    pedestalTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const pedestalMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: pedestalTex,
      roughness: 0.34,
      metalness: 0.58,
      clearcoat: 0.38,
      clearcoatRoughness: 0.24,
      envMapIntensity: 1.35,
    });
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.34, 0.22, 32),
      pedestalMat
    );
    pedestal.position.y = -0.11;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.6,
      metalness: 0.85,
      roughness: 0.25,
    });
    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.025, 10, 44),
      ringMat
    );
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.005;
    scene.add(trimRing);

    const initialRig = buildFighter3D(initialPartyRef.current, 1, initialCustomRef.current);
    scene.add(initialRig.root);
    rigRef.current = initialRig;

    // Desktop gets multi-pass bloom + subtle DSLR optical lens grade; mobile gets single-pass 32-bit MSAA
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let dslrPass: ShaderPass | null = null;
    if (!isSoftwareGl && !isCompact) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(1, container.clientWidth),
          Math.max(1, container.clientHeight)
        ),
        0.22,
        0.28,
        0.88
      );
      composer.addPass(bloomPass);
      dslrPass = new ShaderPass(DSLR_OPTICAL_SHADER);
      composer.addPass(dslrPass);
      composer.addPass(new OutputPass());
    }
    composerRef.current = composer;

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
      composer?.setPixelRatio(renderer.getPixelRatio());
      bloomPass?.resolution.set(w, h);
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => handleResize())
        : null;
    resizeObserver?.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let disposed = false;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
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

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.15);
      const dt = Math.min(rawDt, 0.05);
      lastTime = now;
      elapsed += dt;

      const activeRig = rigRef.current;
      const entity = previewEntityRef.current;
      if (activeRig) {
        const mode = poseModeRef.current;
        let targetState: FighterActionState = 'idle';
        if (mode === 'victory') {
          targetState = 'victory';
        } else if (mode === 'special') {
          const phase = elapsed % 1.45;
          targetState = phase < 0.65 ? 'special_charge' : 'attack_special';
        }
        entity.state = targetState;
        entity.stateTimer = elapsed % 1.2;
        entity.superMeter = mode === 'special' ? 100 : 0;

        animateFighter3D(activeRig, entity, elapsed, dt, false);

        if (!draggingRef.current.active && autoSpinRef.current && mode === 'idle') {
          yawRef.current += dt * 0.25;
        }
        currentYawRef.current = THREE.MathUtils.damp(currentYawRef.current, yawRef.current, 20, rawDt);
        if (!draggingRef.current.active && !autoSpinRef.current && Math.abs(yawRef.current - currentYawRef.current) < 0.02) {
          currentYawRef.current = yawRef.current;
        }
        activeRig.root.rotation.y = currentYawRef.current;
        activeRig.bodyPivot.rotation.y = 0;
      }

      camera.position.z = THREE.MathUtils.damp(camera.position.z, zoomRef.current, 16, rawDt);
      if (Math.abs(zoomRef.current - camera.position.z) < 0.015) {
        camera.position.z = zoomRef.current;
      }
      const lookY = THREE.MathUtils.lerp(
        1.30,
        0.96,
        THREE.MathUtils.clamp((camera.position.z - 1.55) / 1.5, 0, 1)
      );
      camera.position.y = THREE.MathUtils.lerp(
        1.42,
        1.15,
        THREE.MathUtils.clamp((camera.position.z - 1.55) / 1.5, 0, 1)
      );
      camera.lookAt(0, lookY, 0);

      if (isSoftwareGl || !composer) renderer.render(scene, camera);
      else composer.render();
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    // Pose Frame 0 before immediate software WebGL render
    animateFighter3D(initialRig, previewEntityRef.current, 0, 0.016, false);
    initialRig.root.rotation.y = currentYawRef.current;
    initialRig.bodyPivot.rotation.y = 0;

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (rigRef.current) {
        rigRef.current.mixer.stopAllAction();
        rigRef.current.gltfRig?.mixer.stopAllAction();
        rigRef.current = null;
      }
      envTarget.dispose();
      bloomPass?.dispose();
      dslrPass?.dispose();
      composer?.dispose();
      composerRef.current = null;
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
    };
  }, []);

  // Ultra-fast fighter/cosmetic rig swap inside existing WebGL context (eliminates click freeze)
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (!scene || !renderer || !camera) return;

    const isSameRigAlreadyMounted =
      rigRef.current &&
      rigRef.current.partyId === partyId &&
      JSON.stringify(initialCustomRef.current || {}) === customizationKey &&
      prevPartyIdRef.current === partyId;

    if (isSameRigAlreadyMounted) return;
    initialCustomRef.current = customization;

    if (prevPartyIdRef.current !== partyId) {
      prevPartyIdRef.current = partyId;
      yawRef.current = -0.26;
      currentYawRef.current = -0.26;
      autoSpinRef.current = false;
    }

    const oldRig = rigRef.current;
    if (oldRig) {
      oldRig.mixer.stopAllAction();
      oldRig.gltfRig?.mixer.stopAllAction();
      scene.remove(oldRig.root);
      disposeRigMeshesOnly(oldRig.root);
    }

    let parsedCustomization: FighterCustomization | undefined;
    try {
      parsedCustomization = JSON.parse(customizationKey) as FighterCustomization;
    } catch {
      parsedCustomization = customization;
    }

    const nextRig = buildFighter3D(partyId, 1, parsedCustomization);
    scene.add(nextRig.root);
    rigRef.current = nextRig;
    previewEntityRef.current.profileId = partyId;

    animateFighter3D(nextRig, previewEntityRef.current, 0, 0.016, false);
    nextRig.root.rotation.y = currentYawRef.current;
    nextRig.bodyPivot.rotation.y = 0;

    if (isSoftwareGlRef.current) {
      renderer.render(scene, camera);
    }
  }, [partyId, customizationKey]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    autoSpinRef.current = false;
    draggingRef.current = { active: true, lastX: e.clientX };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.lastX;
    draggingRef.current.lastX = e.clientX;
    yawRef.current += dx * 0.012;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const setQuickAngle = (yaw: number) => {
    autoSpinRef.current = false;
    yawRef.current = yaw;
  };

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0C1120] ${className}`}>
      <div
        ref={mountRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="w-full h-full"
      />

      {webglLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0C1120]/90 text-xs text-slate-300 p-4 text-center">
          Restoring 3D Fighter Preview...
        </div>
      )}

      {/* Top-Left Quick Camera Angles & Drag Hint */}
      <div className="absolute top-2 left-2 flex flex-col gap-1">
        <div className="flex items-center gap-1">
          {([
            { label: 'Front', yaw: 0 },
            { label: 'Side', yaw: -Math.PI * 0.42 },
            { label: 'Rear', yaw: Math.PI },
          ] as const).map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setQuickAngle(preset.yaw)}
              className="min-h-[28px] px-2 py-0.5 rounded-lg bg-[#121629]/90 border border-slate-700 hover:border-amber-500/70 text-[11px] font-semibold text-slate-200 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
        <span className="pointer-events-none pl-0.5 text-[10px] text-slate-400">
          Drag to rotate 360°
        </span>
      </div>

      {/* Top-Right Zoom & Reset Controls */}
      <div className="absolute top-2 right-2 flex items-center gap-1">
        <button
          type="button"
          onClick={() => {
            zoomRef.current = Math.max(1.45, zoomRef.current - 0.4);
          }}
          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#121629]/90 border border-slate-700 hover:border-slate-500 text-slate-200 cursor-pointer"
          title="Zoom In"
          aria-label="Zoom In"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            zoomRef.current = Math.min(5.0, zoomRef.current + 0.4);
          }}
          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#121629]/90 border border-slate-700 hover:border-slate-500 text-slate-200 cursor-pointer"
          title="Zoom Out"
          aria-label="Zoom Out"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            autoSpinRef.current = true;
            yawRef.current = -0.26;
            zoomRef.current = 3.38;
          }}
          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#121629]/90 border border-slate-700 hover:border-slate-500 text-slate-200 cursor-pointer"
          title="Reset View"
          aria-label="Reset View"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom Animation Preview Switcher */}
      {onPoseModeChange && (
        <div className="absolute inset-x-0 bottom-2.5 flex justify-center px-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B0E1A]/95 border border-slate-700">
            {([
              { id: 'idle', label: 'Stance' },
              { id: 'special', label: 'Special VFX' },
              { id: 'victory', label: 'Victory' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onPoseModeChange(tab.id)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  poseMode === tab.id
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
