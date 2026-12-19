import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flame,
  Hand,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import type { InputState } from '../game/types';

interface VirtualControlsProps {
  touchInputRef: React.MutableRefObject<InputState>;
  specialCooldown: number;
  maxSpecialCooldown: number;
  superMeter: number;
  visible: boolean;
  dimmed?: boolean;
}

type ActionKey = 'light' | 'heavy' | 'special' | 'block' | 'up' | 'superMove';

function triggerHaptic(ms: number): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported browsers
  }
}

export const VirtualControls: React.FC<VirtualControlsProps> = ({
  touchInputRef,
  specialCooldown,
  maxSpecialCooldown,
  superMeter,
  visible,
  dimmed = false,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const joyActiveKeysRef = useRef<{
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
  }>({ left: false, right: false, up: false, down: false });

  // Maps pointerId -> ActionKey (so right-side multi-touch holds & releases never collide)
  const actionPointersRef = useRef<Map<number, ActionKey>>(new Map());

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [joyActive, setJoyActive] = useState(false);
  const [pressedActions, setPressedActions] = useState<Record<ActionKey, boolean>>({
    light: false,
    heavy: false,
    special: false,
    block: false,
    up: false,
    superMove: false,
  });

  const syncCompositeUp = () => {
    const anyButtonUp = Array.from(actionPointersRef.current.values()).includes('up');
    touchInputRef.current.up = joyActiveKeysRef.current.up || anyButtonUp;
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    joyActiveKeysRef.current = { left: false, right: false, up: false, down: false };
    touchInputRef.current.left = false;
    touchInputRef.current.right = false;
    touchInputRef.current.down = false;
    syncCompositeUp();
    setKnobOffset({ x: 0, y: 0 });
    setJoyActive(false);
  };

  const recomputeActionButtons = () => {
    const next: Record<ActionKey, boolean> = {
      light: false,
      heavy: false,
      special: false,
      block: false,
      up: false,
      superMove: false,
    };
    for (const k of actionPointersRef.current.values()) {
      next[k] = true;
    }
    touchInputRef.current.light = next.light;
    touchInputRef.current.heavy = next.heavy;
    touchInputRef.current.special = next.special;
    touchInputRef.current.block = next.block;
    touchInputRef.current.superMove = next.superMove;
    syncCompositeUp();
    setPressedActions(next);
  };

  // Clear all touch inputs on unmount, blur, or when hidden
  useEffect(() => {
    if (!visible) {
      actionPointersRef.current.clear();
      resetJoystick();
      recomputeActionButtons();
    }
    const onGlobalReset = () => {
      actionPointersRef.current.clear();
      resetJoystick();
      recomputeActionButtons();
    };
    window.addEventListener('blur', onGlobalReset);
    return () => {
      window.removeEventListener('blur', onGlobalReset);
      onGlobalReset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.36;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius && dist > 0) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });

    const horizDead = maxRadius * 0.24;
    const vertThreshold = maxRadius * 0.48;

    const left = dx < -horizDead;
    const right = dx > horizDead;
    const up = dy < -vertThreshold;
    const down = dy > vertThreshold;

    joyActiveKeysRef.current = { left, right, up, down };
    touchInputRef.current.left = left;
    touchInputRef.current.right = right;
    touchInputRef.current.down = down;
    syncCompositeUp();
  };

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    soundEngine.unlockSync();
    void soundEngine.unlock();
    if (joyPointerIdRef.current !== null) return;
    joyPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
    setJoyActive(true);
    triggerHaptic(8);
    updateJoystickFromClient(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystickFromClient(e.clientX, e.clientY);
  };

  const handleJoyPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetJoystick();
  };

  const handleActionDown =
    (action: ActionKey) => (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      soundEngine.unlockSync();
      void soundEngine.unlock();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events
      }
      if (action === 'special' || action === 'superMove') triggerHaptic(22);
      else if (action === 'heavy') triggerHaptic(15);
      else triggerHaptic(10);
      actionPointersRef.current.set(e.pointerId, action);
      recomputeActionButtons();
    };

  const handleActionUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!actionPointersRef.current.has(e.pointerId)) return;
    e.preventDefault();
    actionPointersRef.current.delete(e.pointerId);
    recomputeActionButtons();
  };

  const specialReady = specialCooldown <= 0.05;
  const superReady = superMeter >= 100;
  const specialPct =
    maxSpecialCooldown > 0
      ? Math.max(0, Math.min(1, 1 - specialCooldown / maxSpecialCooldown))
      : 1;

  return (
    <div
      className={`touch-arena pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between transition-opacity duration-200 ${
        dimmed ? 'opacity-70' : 'opacity-100'
      }`}
      style={{
        paddingLeft: 'max(0.6rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.6rem, env(safe-area-inset-right, 0px))',
        paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* LEFT SIDE: Virtual Directional Joystick */}
      <div className="pointer-events-auto flex flex-col items-center gap-1 select-none">
        <div
          ref={padRef}
          onPointerDown={handleJoyPointerDown}
          onPointerMove={handleJoyPointerMove}
          onPointerUp={handleJoyPointerEnd}
          onPointerCancel={handleJoyPointerEnd}
          onLostPointerCapture={handleJoyPointerEnd}
          aria-label="Movement Joystick"
          className={`touch-arena relative w-[104px] h-[104px] min-[380px]:w-28 min-[380px]:h-28 md:w-36 md:h-36 rounded-full border-2 transition-colors flex items-center justify-center ${
            joyActive
              ? 'border-sky-400/90 bg-[#0B1224]/55 shadow-[0_0_24px_rgba(56,189,248,0.28)]'
              : 'border-slate-300/35 bg-[#090D1B]/45'
          }`}
        >
          {/* Outer guide ring */}
          <div className="pointer-events-none absolute inset-2.5 rounded-full border border-white/10" />

          {/* Directional chevrons */}
          <ChevronUp
            className={`pointer-events-none absolute top-1.5 w-4 h-4 transition-colors ${
              joyActiveKeysRef.current.up ? 'text-amber-300 scale-125' : 'text-sky-200/60'
            }`}
          />
          <ChevronDown
            className={`pointer-events-none absolute bottom-1.5 w-4 h-4 transition-colors ${
              joyActiveKeysRef.current.down ? 'text-amber-300 scale-125' : 'text-sky-200/60'
            }`}
          />
          <ChevronLeft
            className={`pointer-events-none absolute left-1.5 w-4 h-4 transition-colors ${
              joyActiveKeysRef.current.left ? 'text-sky-300 scale-125' : 'text-sky-200/60'
            }`}
          />
          <ChevronRight
            className={`pointer-events-none absolute right-1.5 w-4 h-4 transition-colors ${
              joyActiveKeysRef.current.right ? 'text-sky-300 scale-125' : 'text-sky-200/60'
            }`}
          />

          {/* Movable thumbstick knob */}
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className={`pointer-events-none w-12 h-12 md:w-14 md:h-14 rounded-full border-2 shadow-lg transition-[border-color,background-color] ${
              joyActive
                ? 'bg-sky-300/85 border-white shadow-[0_0_16px_rgba(56,189,248,0.65)]'
                : 'bg-slate-200/45 border-white/60'
            }`}
          />
        </div>
      </div>

      {/* RIGHT SIDE: Ergonomic Fighting-Game Action Arc */}
      <div className="pointer-events-auto relative w-[196px] h-[156px] min-[380px]:w-[208px] min-[380px]:h-[162px] md:w-[244px] md:h-[188px] select-none">
        {/* SUPER FINISHER (Appears ready / charged in upper-left of right cluster) */}
        {superReady && (
          <button
            type="button"
            onPointerDown={handleActionDown('superMove')}
            onPointerUp={handleActionUp}
            onPointerCancel={handleActionUp}
            onLostPointerCapture={handleActionUp}
            aria-label="Super Finisher"
            className={`touch-arena absolute left-0 top-1 w-14 h-14 md:w-16 md:h-16 rounded-full border-2 flex flex-col items-center justify-center shadow-xl transition-transform cursor-pointer ${
              pressedActions.superMove
                ? 'scale-90 bg-amber-400 border-white text-slate-950'
                : 'bg-gradient-to-br from-amber-400 to-orange-600 border-amber-200 text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.75)]'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            <span className="text-[9px] font-extrabold leading-none mt-0.5">SUPER</span>
          </button>
        )}

        {/* JUMP BUTTON (Top-right above Heavy/Punch) */}
        <button
          type="button"
          onPointerDown={handleActionDown('up')}
          onPointerUp={handleActionUp}
          onPointerCancel={handleActionUp}
          onLostPointerCapture={handleActionUp}
          aria-label="Jump"
          className={`touch-arena absolute right-2 top-0 w-12 h-12 md:w-13 md:h-13 rounded-full border-2 flex flex-col items-center justify-center transition-transform cursor-pointer ${
            pressedActions.up
              ? 'scale-90 bg-emerald-400/80 border-white text-slate-950'
              : 'bg-[#0C1326]/70 border-emerald-300/60 text-emerald-200'
          }`}
        >
          <ArrowUp className="w-4 h-4" />
          <span className="text-[9px] font-bold leading-none mt-0.5">JUMP</span>
        </button>

        {/* BLOCK / DEFEND BUTTON (Lower-left of right cluster, easy thumb reach) */}
        <button
          type="button"
          onPointerDown={handleActionDown('block')}
          onPointerUp={handleActionUp}
          onPointerCancel={handleActionUp}
          onLostPointerCapture={handleActionUp}
          aria-label="Block"
          className={`touch-arena absolute left-2 bottom-2 w-13 h-13 md:w-14 md:h-14 rounded-full border-2 flex flex-col items-center justify-center transition-transform cursor-pointer ${
            pressedActions.block
              ? 'scale-90 bg-sky-400/85 border-white text-slate-950'
              : 'bg-[#0C1326]/75 border-sky-400/70 text-sky-200'
          }`}
        >
          <Shield className="w-5 h-5" />
          <span className="text-[9px] font-bold leading-none mt-0.5">BLOCK</span>
        </button>

        {/* SPECIAL MOVE BUTTON (Glowing center-arc position) */}
        <button
          type="button"
          onPointerDown={handleActionDown('special')}
          onPointerUp={handleActionUp}
          onPointerCancel={handleActionUp}
          onLostPointerCapture={handleActionUp}
          aria-label="Special Attack"
          className={`touch-arena absolute left-[64px] md:left-[74px] top-[32px] md:top-[38px] w-14 h-14 md:w-16 md:h-16 rounded-full border-2 flex flex-col items-center justify-center transition-transform cursor-pointer ${
            pressedActions.special
              ? 'scale-90 bg-cyan-400 border-white text-slate-950'
              : specialReady
              ? 'bg-[#10263B]/85 border-cyan-300 text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.42)]'
              : 'bg-[#0B1020]/75 border-slate-600/70 text-slate-400'
          }`}
        >
          {specialReady ? (
            <>
              <Zap className="w-5 h-5" />
              <span className="text-[9px] font-extrabold leading-none mt-0.5">SPECIAL</span>
            </>
          ) : (
            <>
              <span className="font-mono-num text-xs font-extrabold text-amber-300 leading-none">
                {specialCooldown.toFixed(1)}s
              </span>
              <div className="w-8 h-1 rounded-full bg-slate-800 overflow-hidden mt-1">
                <div
                  className="h-full bg-cyan-400"
                  style={{ width: `${Math.round(specialPct * 100)}%` }}
                />
              </div>
            </>
          )}
        </button>

        {/* HEAVY / KICK BUTTON (Bottom-center-right arc) */}
        <button
          type="button"
          onPointerDown={handleActionDown('heavy')}
          onPointerUp={handleActionUp}
          onPointerCancel={handleActionUp}
          onLostPointerCapture={handleActionUp}
          aria-label="Heavy Attack"
          className={`touch-arena absolute left-[72px] md:left-[86px] bottom-0 w-14 h-14 md:w-16 md:h-16 rounded-full border-2 flex flex-col items-center justify-center transition-transform cursor-pointer ${
            pressedActions.heavy
              ? 'scale-90 bg-orange-400 border-white text-slate-950'
              : 'bg-[#1B1312]/80 border-orange-400/80 text-orange-200 shadow-[0_0_14px_rgba(249,115,22,0.3)]'
          }`}
        >
          <Flame className="w-5 h-5" />
          <span className="text-[9px] font-extrabold leading-none mt-0.5">HEAVY</span>
        </button>

        {/* PUNCH / LIGHT ATTACK BUTTON (Primary bottom-right thumb anchor) */}
        <button
          type="button"
          onPointerDown={handleActionDown('light')}
          onPointerUp={handleActionUp}
          onPointerCancel={handleActionUp}
          onLostPointerCapture={handleActionUp}
          aria-label="Punch Attack"
          className={`touch-arena absolute right-0 bottom-3 w-16 h-16 md:w-[70px] md:h-[70px] rounded-full border-2 flex flex-col items-center justify-center transition-transform cursor-pointer ${
            pressedActions.light
              ? 'scale-90 bg-amber-400 border-white text-slate-950'
              : 'bg-[#1C1710]/85 border-amber-300/90 text-amber-100 shadow-[0_0_18px_rgba(250,204,21,0.35)]'
          }`}
        >
          <Hand className="w-6 h-6" />
          <span className="text-[10px] font-extrabold leading-none mt-0.5">PUNCH</span>
        </button>
      </div>
    </div>
  );
};
