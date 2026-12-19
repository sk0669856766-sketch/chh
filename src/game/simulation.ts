import { getFighterProfile } from './roster.ts';
import type {
  AIDifficulty,
  CombatEvent,
  FighterActionState,
  FighterEntity,
  InputState,
  MatchState,
  PartyId,
  StageId,
} from './types.ts';

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;
export const GROUND_Y = 590;
export const GRAVITY = 2150;
export const STAGE_LEFT = 80;
export const STAGE_RIGHT = 1200;

export const EMPTY_INPUT: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  block: false,
  light: false,
  heavy: false,
  special: false,
  superMove: false,
};

interface CharacterCombatConfig {
  specialCooldown: number;
  lightWindup: number;
  lightActive: number;
  lightDamage: number;
  heavyWindup: number;
  heavyActive: number;
  heavyDamage: number;
  comboActive: number;
  comboDamage: number;
  specialStart: number;
  specialCharge: number;
  specialActive: number;
  specialDamage: number;
}

export function getCharacterCombatConfig(profileId: PartyId): CharacterCombatConfig {
  const profile = getFighterProfile(profileId);
  const scale = 0.85 + (profile.stats.power / 100) * 0.35;

  if (profileId === 'pangu') {
    // Pangu Man: Heavy hitting, chair-boss poise, leg-launched Thunder Kick
    return {
      specialCooldown: 2.1,
      lightWindup: 0.08,
      lightActive: 0.18,
      lightDamage: 15,
      heavyWindup: 0.18,
      heavyActive: 0.25,
      heavyDamage: 26,
      comboActive: 0.28,
      comboDamage: 24,
      specialStart: 0.14,
      specialCharge: 0.26,
      specialActive: 0.36,
      specialDamage: 32,
    };
  }
  if (profileId === 'tattiman') {
    // Dirty Man: Nimble blue-scooty brawler with Scooty Rocket
    return {
      specialCooldown: 1.85,
      lightWindup: 0.06,
      lightActive: 0.15,
      lightDamage: 13,
      heavyWindup: 0.15,
      heavyActive: 0.22,
      heavyDamage: 22,
      comboActive: 0.26,
      comboDamage: 20,
      specialStart: 0.12,
      specialCharge: 0.24,
      specialActive: 0.34,
      specialDamage: 26,
    };
  }
  if (profileId === 'sukhaman') {
    // Sukha Man: Hyper-fast Korean-heart speedster with lowest cooldown Purple Energy Blast
    return {
      specialCooldown: 1.55,
      lightWindup: 0.04,
      lightActive: 0.12,
      lightDamage: 11,
      heavyWindup: 0.11,
      heavyActive: 0.18,
      heavyDamage: 20,
      comboActive: 0.24,
      comboDamage: 22,
      specialStart: 0.11,
      specialCharge: 0.22,
      specialActive: 0.3,
      specialDamage: 27,
    };
  }
  if (profileId === 'doublefire') {
    // Double Fire: Balanced twin-fireball martial artist
    return {
      specialCooldown: 2.25,
      lightWindup: 0.07,
      lightActive: 0.16,
      lightDamage: 14,
      heavyWindup: 0.16,
      heavyActive: 0.23,
      heavyDamage: 25,
      comboActive: 0.28,
      comboDamage: 23,
      specialStart: 0.13,
      specialCharge: 0.25,
      specialActive: 0.34,
      specialDamage: 38,
    };
  }

  return {
    specialCooldown: 1.75,
    lightWindup: 0.07,
    lightActive: 0.16,
    lightDamage: Math.round(12 * scale),
    heavyWindup: 0.16,
    heavyActive: 0.24,
    heavyDamage: Math.round(24 * scale),
    comboActive: 0.26,
    comboDamage: Math.round(20 * scale),
    specialStart: 0.11,
    specialCharge: 0.2,
    specialActive: 0.32,
    specialDamage: Math.round(26 * scale),
  };
}

function createFighter(slot: 1 | 2, profileId: PartyId, roundsWon = 0): FighterEntity {
  const profile = getFighterProfile(profileId);
  const cfg = getCharacterCombatConfig(profileId);
  const maxHp = Math.round(180 + (profile.stats.defense - 70) * 1.15);
  return {
    slot,
    profileId,
    x: slot === 1 ? 340 : 940,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: slot === 1 ? 1 : -1,
    hp: maxHp,
    maxHp,
    superMeter: 0,
    roundsWon,
    state: 'idle',
    stateTimer: 0,
    stateDuration: 0,
    hitDelivered: false,
    hitFlashTimer: 0,
    comboCount: 0,
    comboResetTimer: 0,
    specialCooldown: 0,
    maxSpecialCooldown: cfg.specialCooldown,
    invulnTimer: 0,
    moveHoldTime: 0,
    comboQueued: false,
    blockStartTick: 0,
  };
}

export function createMatchState(
  p1Id: PartyId,
  p2Id: PartyId,
  stageId: StageId
): MatchState {
  return {
    matchId: `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    stageId,
    roundNumber: 1,
    roundPhase: 'INTRO',
    phaseTimer: 1.4,
    roundTimer: 60,
    hitstopTimer: 0,
    winnerSlot: null,
    p1: createFighter(1, p1Id, 0),
    p2: createFighter(2, p2Id, 0),
    projectiles: [],
    nextProjectileId: 1,
    tick: 0,
    telemetry: {
      p1: { punchesLanded: 0, heavyLanded: 0, specialsLanded: 0, perfectBlocks: 0 },
      p2: { punchesLanded: 0, heavyLanded: 0, specialsLanded: 0, perfectBlocks: 0 },
    },
  };
}

function resetRound(state: MatchState): void {
  const p1Wins = state.p1.roundsWon;
  const p2Wins = state.p2.roundsWon;
  const p1Super = Math.min(100, state.p1.superMeter);
  const p2Super = Math.min(100, state.p2.superMeter);

  state.p1 = createFighter(1, state.p1.profileId, p1Wins);
  state.p2 = createFighter(2, state.p2.profileId, p2Wins);
  state.p1.superMeter = p1Super;
  state.p2.superMeter = p2Super;

  state.roundNumber += 1;
  state.roundPhase = 'INTRO';
  state.phaseTimer = 1.4;
  state.roundTimer = 60;
  state.hitstopTimer = 0;
  state.projectiles = [];
}

function isAttackOrWindup(s: FighterActionState): boolean {
  return (
    s === 'windup_light' ||
    s === 'attack_light' ||
    s === 'windup_heavy' ||
    s === 'attack_heavy' ||
    s === 'attack_combo' ||
    s === 'special_start' ||
    s === 'special_charge' ||
    s === 'windup_special' ||
    s === 'attack_special' ||
    s === 'windup_super' ||
    s === 'attack_super'
  );
}

function canAct(f: FighterEntity): boolean {
  return (
    f.state === 'idle' ||
    f.state === 'walk' ||
    f.state === 'run' ||
    f.state === 'jump' ||
    f.state === 'crouch' ||
    f.state === 'block'
  );
}

interface AttackSpec {
  windup: number;
  active: number;
  range: number;
  height: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  callout: string;
  isHeavy: boolean;
  isSuper: boolean;
}

function getAttackSpec(
  profileId: PartyId,
  kind: 'light' | 'heavy' | 'combo' | 'special' | 'super'
): AttackSpec {
  const profile = getFighterProfile(profileId);
  const cfg = getCharacterCombatConfig(profileId);
  const powerScale = 0.85 + (profile.stats.power / 100) * 0.35;

  if (kind === 'light') {
    return {
      windup: cfg.lightWindup,
      active: cfg.lightActive,
      range: profileId === 'pangu' ? 122 : 108,
      height: 112,
      damage: cfg.lightDamage,
      knockbackX: profileId === 'pangu' ? 280 : 210,
      knockbackY: -115,
      callout: profile.moves.light.toUpperCase() + '!',
      isHeavy: false,
      isSuper: false,
    };
  }
  if (kind === 'heavy') {
    return {
      windup: cfg.heavyWindup,
      active: cfg.heavyActive,
      range: profileId === 'pangu' ? 148 : 134,
      height: 126,
      damage: cfg.heavyDamage,
      knockbackX: profileId === 'pangu' ? 490 : 420,
      knockbackY: -360,
      callout: profile.moves.heavy.toUpperCase() + '!',
      isHeavy: true,
      isSuper: false,
    };
  }
  if (kind === 'combo') {
    return {
      windup: 0.05,
      active: cfg.comboActive,
      range: 142,
      height: 128,
      damage: cfg.comboDamage,
      knockbackX: 460,
      knockbackY: -310,
      callout:
        profileId === 'pangu'
          ? 'CHAIR SLAM!'
          : profileId === 'tattiman'
          ? 'SCOOTY DRIFT!'
          : profileId === 'sukhaman'
          ? 'RAPID FLURRY!'
          : profileId === 'doublefire'
          ? 'FIRE BURST!'
          : 'TRIPLE COMBO!',
      isHeavy: true,
      isSuper: false,
    };
  }
  if (kind === 'special') {
    return {
      windup: cfg.specialStart + cfg.specialCharge,
      active: cfg.specialActive,
      range: profileId === 'pangu' ? 175 : 145,
      height: 140,
      damage: cfg.specialDamage,
      knockbackX: profileId === 'pangu' ? 660 : 510,
      knockbackY: profileId === 'pangu' ? -380 : -320,
      callout: profile.moves.special.toUpperCase() + '!',
      isHeavy: true,
      isSuper: false,
    };
  }
  return {
    windup: 0.26,
    active: 0.34,
    range: 188,
    height: 162,
    damage: Math.round(48 * powerScale),
    knockbackX: 690,
    knockbackY: -540,
    callout: profile.moves.superMove.toUpperCase() + '!',
    isHeavy: true,
    isSuper: true,
  };
}

function applyHit(
  state: MatchState,
  attacker: FighterEntity,
  defender: FighterEntity,
  damage: number,
  knockbackX: number,
  knockbackY: number,
  direction: 1 | -1,
  isHeavy: boolean,
  isSuper: boolean,
  callout: string,
  events: CombatEvent[],
  isCombo = false,
  attackKind?: 'light' | 'heavy' | 'combo' | 'special' | 'super'
): void {
  if (defender.state === 'ko' || defender.invulnTimer > 0) return;

  const isBlocking =
    defender.state === 'block' &&
    defender.facing !== direction &&
    !isSuper;

  const impactX = (attacker.x + defender.x) / 2;
  const impactY = defender.y - 90;

  if (isBlocking) {
    const isPerfectBlock = state.tick - defender.blockStartTick <= 14;
    if (isPerfectBlock) {
      defender.state = 'perfect_block';
      defender.stateTimer = 0;
      defender.stateDuration = 0.22;
      defender.vx = direction * (knockbackX * 0.14);
      defender.superMeter = Math.min(100, defender.superMeter + 14);
      attacker.state = 'hurt';
      attacker.stateTimer = 0;
      attacker.stateDuration = 0.16;
      attacker.vx = -direction * 140;
      state.hitstopTimer = 0.065;
      const defStats =
        defender.slot === 1 ? state.telemetry.p1 : state.telemetry.p2;
      defStats.perfectBlocks += 1;
      events.push({
        type: 'perfect_block',
        slot: defender.slot,
        x: impactX,
        y: impactY,
        damage: 0,
        callout: 'PERFECT BLOCK!',
      });
      return;
    }

    const chipDamage = Math.max(2, Math.round(damage * 0.18));
    defender.hp = Math.max(1, defender.hp - chipDamage);
    defender.vx = direction * (knockbackX * 0.45);
    defender.superMeter = Math.min(100, defender.superMeter + 6);
    attacker.superMeter = Math.min(100, attacker.superMeter + 4);
    state.hitstopTimer = 0.035;
    events.push({
      type: 'block',
      slot: defender.slot,
      x: impactX,
      y: impactY,
      damage: chipDamage,
      callout: 'BLOCKED!',
    });
    return;
  }

  const atkStats = attacker.slot === 1 ? state.telemetry.p1 : state.telemetry.p2;
  if (attackKind === 'light') {
    atkStats.punchesLanded += 1;
  } else if (attackKind === 'heavy' || attackKind === 'combo') {
    atkStats.heavyLanded += 1;
  } else if (attackKind === 'special' || attackKind === 'super') {
    atkStats.specialsLanded += 1;
  }

  defender.hp = Math.max(0, defender.hp - damage);
  defender.vx = direction * knockbackX;
  defender.vy = knockbackY;
  defender.hitFlashTimer = 0.18;
  defender.comboResetTimer = 1.6;
  defender.comboQueued = false;
  defender.moveHoldTime = 0;

  attacker.comboCount += 1;
  attacker.comboResetTimer = 1.6;
  attacker.superMeter = Math.min(100, attacker.superMeter + (isHeavy ? 18 : 10));
  defender.superMeter = Math.min(100, defender.superMeter + 12);

  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.stateTimer = 0;
    defender.stateDuration = 2.0;
    defender.vx = direction * 640;
    defender.vy = -560;
    state.hitstopTimer = 0.09;
    events.push({
      type: 'ko_impact',
      slot: defender.slot,
      x: impactX,
      y: impactY,
      damage,
      callout: 'K.O.!!',
    });
  } else if (isHeavy || isSuper || knockbackX >= 380) {
    // Distinct Knockback -> Recovery pipeline with punchy hitstop!
    defender.state = 'knockback';
    defender.stateTimer = 0;
    defender.stateDuration = isSuper ? 0.45 : 0.34;
    state.hitstopTimer = isSuper ? 0.09 : 0.065;
    events.push({
      type: isSuper ? 'super_finisher' : isCombo ? 'attack_combo' : 'heavy_hit',
      slot: defender.slot,
      profileId: attacker.profileId,
      x: impactX,
      y: impactY,
      damage,
      callout,
    });
  } else {
    defender.state = 'hurt';
    defender.stateTimer = 0;
    defender.stateDuration = 0.24;
    state.hitstopTimer = 0.042;
    events.push({
      type: isCombo ? 'attack_combo' : 'light_hit',
      slot: defender.slot,
      profileId: attacker.profileId,
      x: impactX,
      y: impactY,
      damage,
      callout,
    });
  }
}

function stepFighterInput(
  state: MatchState,
  f: FighterEntity,
  opp: FighterEntity,
  input: InputState,
  dt: number,
  events: CombatEvent[]
): void {
  const profile = getFighterProfile(f.profileId);
  const cfg = getCharacterCombatConfig(f.profileId);
  const baseSpeed = 290 + (profile.stats.speed - 70) * 3.8;
  const isGrounded = f.y >= GROUND_Y - 1;

  if (f.specialCooldown > 0) f.specialCooldown = Math.max(0, f.specialCooldown - dt);
  if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
  if (f.hitFlashTimer > 0) f.hitFlashTimer = Math.max(0, f.hitFlashTimer - dt);
  if (f.comboResetTimer > 0) {
    f.comboResetTimer -= dt;
    if (f.comboResetTimer <= 0) f.comboCount = 0;
  }

  // Queue combo follow-up if Light is tapped mid light attack
  if (f.state === 'attack_light' && input.light && f.stateTimer > 0.03) {
    f.comboQueued = true;
  }

  // Auto-face opponent when grounded and acting
  if (isGrounded && canAct(f)) {
    f.facing = opp.x >= f.x ? 1 : -1;
  }

  if (canAct(f) && state.roundPhase === 'FIGHT') {
    if (input.superMove && f.superMeter >= 100 && isGrounded) {
      const spec = getAttackSpec(f.profileId, 'super');
      f.superMeter = 0;
      f.moveHoldTime = 0;
      f.state = 'windup_super';
      f.stateTimer = 0;
      f.stateDuration = spec.windup;
      f.hitDelivered = false;
      f.invulnTimer = 0.45;
      f.vx = 0;
      events.push({
        type: 'super_finisher',
        slot: f.slot,
        x: f.x,
        y: f.y - 110,
        callout: profile.moves.superMove.toUpperCase() + '!',
        profileId: f.profileId,
      });
      return;
    }

    if (input.special && f.specialCooldown <= 0) {
      f.specialCooldown = cfg.specialCooldown;
      f.maxSpecialCooldown = cfg.specialCooldown;
      f.moveHoldTime = 0;
      f.state = 'special_start';
      f.stateTimer = 0;
      f.stateDuration = cfg.specialStart;
      f.hitDelivered = false;
      f.vx *= 0.2;
      events.push({
        type: 'special_start',
        slot: f.slot,
        profileId: f.profileId,
        x: f.x,
        y: f.y - 84,
        callout: profile.moves.special.toUpperCase() + '!',
      });
      return;
    }

    if (input.heavy) {
      const spec = getAttackSpec(f.profileId, 'heavy');
      f.moveHoldTime = 0;
      f.state = 'windup_heavy';
      f.stateTimer = 0;
      f.stateDuration = spec.windup;
      f.hitDelivered = false;
      f.vx *= 0.25;
      return;
    }

    if (input.light) {
      const spec = getAttackSpec(f.profileId, 'light');
      f.moveHoldTime = 0;
      f.comboQueued = false;
      f.state = 'windup_light';
      f.stateTimer = 0;
      f.stateDuration = spec.windup;
      f.hitDelivered = false;
      f.vx *= 0.35;
      return;
    }

    if (input.block && isGrounded) {
      f.moveHoldTime = 0;
      if (f.state !== 'block') {
        f.blockStartTick = state.tick;
      }
      f.state = 'block';
      f.vx *= Math.pow(0.7, dt * 60);
      return;
    }

    if (input.up && isGrounded) {
      f.moveHoldTime = 0;
      f.vy = -820;
      f.y = GROUND_Y - 2;
      f.state = 'jump';
      const jumpTargetVx = (input.right ? 1 : input.left ? -1 : 0) * baseSpeed * 1.1;
      f.vx =
        jumpTargetVx !== 0
          ? f.vx * 0.35 + jumpTargetVx * 0.65
          : f.vx * 0.65;
      events.push({ type: 'jump_dash', slot: f.slot, x: f.x, y: GROUND_Y });
      return;
    }

    if (input.down && isGrounded) {
      f.moveHoldTime = 0;
      f.state = 'crouch';
      f.vx *= Math.pow(0.65, dt * 60);
      return;
    }

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) {
      f.moveHoldTime += dt;
      const isRunning = f.moveHoldTime >= 0.26;
      const targetVx = dir * (isRunning ? baseSpeed * 1.38 : baseSpeed);
      const reversing = f.vx !== 0 && Math.sign(f.vx) !== dir;
      const accelRate = isGrounded
        ? reversing
          ? 3400
          : isRunning
          ? 2350
          : 2800
        : 1350;
      const maxStep = accelRate * dt;
      const diff = targetVx - f.vx;
      f.vx =
        Math.abs(diff) <= maxStep
          ? targetVx
          : f.vx + Math.sign(diff) * maxStep;
      if (isGrounded) f.state = isRunning ? 'run' : 'walk';
    } else {
      f.moveHoldTime = 0;
      const brakeFactor = isGrounded
        ? Math.pow(0.72, dt * 60)
        : Math.pow(0.965, dt * 60);
      f.vx *= brakeFactor;
      if (Math.abs(f.vx) < 10) f.vx = 0;
      if (isGrounded) f.state = 'idle';
    }
  }
}

function executeSpecialMove(
  state: MatchState,
  f: FighterEntity,
  events: CombatEvent[]
): void {
  const profile = getFighterProfile(f.profileId);
  const spec = getAttackSpec(f.profileId, 'special');
  f.state = 'attack_special';
  f.stateTimer = 0;
  f.stateDuration = spec.active;
  f.hitDelivered = false;

  if (f.profileId === 'pangu') {
    // PANGU MAN: THUNDER KICK — raises leg & blasts a golden foot-cannon bolt + forward kick!
    f.vx = f.facing * 320;
    f.vy = -190;
    f.y = Math.min(f.y, GROUND_Y - 2);
    state.projectiles.push({
      id: state.nextProjectileId++,
      ownerSlot: f.slot,
      profileId: f.profileId,
      x: f.x + f.facing * 54,
      y: f.y - 68,
      vx: f.facing * 720,
      vy: 0,
      radius: 30,
      damage: spec.damage,
      knockbackX: spec.knockbackX,
      knockbackY: spec.knockbackY,
      color: '#FACC15',
      life: 1.5,
      isSuper: false,
    });
    events.push({
      type: 'special',
      slot: f.slot,
      profileId: f.profileId,
      x: f.x + f.facing * 54,
      y: GROUND_Y - 24,
      callout: 'THUNDER KICK!',
    });
    f.hitDelivered = true;
  } else if (f.profileId === 'tattiman') {
    // DIRTY MAN: SCOOTY ROCKET — blue scooty turbo rocket with green smoke trail + recoil!
    f.vx = -f.facing * 260;
    f.vy = -160;
    state.projectiles.push({
      id: state.nextProjectileId++,
      ownerSlot: f.slot,
      profileId: f.profileId,
      x: f.x + f.facing * 52,
      y: f.y - 78,
      vx: f.facing * 630,
      vy: 0,
      radius: 30,
      damage: spec.damage,
      knockbackX: spec.knockbackX,
      knockbackY: spec.knockbackY,
      color: '#4ADE80',
      life: 1.65,
      isSuper: false,
    });
    events.push({
      type: 'special',
      slot: f.slot,
      profileId: f.profileId,
      x: f.x - f.facing * 35,
      y: f.y - 76,
      callout: 'SCOOTY ROCKET!',
    });
    f.hitDelivered = true;
  } else if (f.profileId === 'sukhaman') {
    // SUKHA MAN: PURPLE ENERGY BLAST — powerful glowing purple projectile!
    f.vx = -f.facing * 110;
    state.projectiles.push({
      id: state.nextProjectileId++,
      ownerSlot: f.slot,
      profileId: f.profileId,
      x: f.x + f.facing * 68,
      y: f.y - 86,
      vx: f.facing * 740,
      vy: 0,
      radius: 32,
      damage: spec.damage,
      knockbackX: spec.knockbackX,
      knockbackY: spec.knockbackY,
      color: '#A855F7',
      life: 1.5,
      isSuper: false,
    });
    events.push({
      type: 'special',
      slot: f.slot,
      profileId: f.profileId,
      x: f.x + f.facing * 54,
      y: f.y - 86,
      callout: 'PURPLE ENERGY BLAST!',
    });
    f.hitDelivered = true;
  } else if (f.profileId === 'doublefire') {
    // DOUBLE FIRE: simultaneously launches TWO large fireballs!
    for (const offset of [
      { dy: -118, speed: 650 },
      { dy: -66, speed: 600 },
    ]) {
      state.projectiles.push({
        id: state.nextProjectileId++,
        ownerSlot: f.slot,
        profileId: f.profileId,
        x: f.x + f.facing * 68,
        y: f.y + offset.dy,
        vx: f.facing * offset.speed,
        vy: 0,
        radius: 28,
        damage: Math.round(spec.damage * 0.55),
        knockbackX: spec.knockbackX * 0.85,
        knockbackY: spec.knockbackY,
        color: '#F97316',
        life: 1.6,
        isSuper: false,
      });
    }
    events.push({
      type: 'special',
      slot: f.slot,
      profileId: f.profileId,
      x: f.x + f.facing * 52,
      y: f.y - 88,
      callout: 'DOUBLE FIREBALL!',
    });
    f.hitDelivered = true;
  } else if (f.profileId === 'cockroach' || f.profileId === 'jhadu') {
    f.vx = f.facing * 640;
    events.push({
      type: 'special',
      slot: f.slot,
      profileId: f.profileId,
      x: f.x,
      y: f.y - 70,
      callout: profile.moves.special.toUpperCase() + '!',
    });
  } else {
    state.projectiles.push({
      id: state.nextProjectileId++,
      ownerSlot: f.slot,
      profileId: f.profileId,
      x: f.x + f.facing * 64,
      y: f.y - 84,
      vx: f.facing * 590,
      vy: 0,
      radius: 28,
      damage: spec.damage,
      knockbackX: spec.knockbackX,
      knockbackY: spec.knockbackY,
      color: profile.palette.primary,
      life: 1.5,
      isSuper: false,
    });
    events.push({
      type: 'special',
      slot: f.slot,
      profileId: f.profileId,
      x: f.x + f.facing * 50,
      y: f.y - 84,
      callout: profile.moves.special.toUpperCase() + '!',
    });
    f.hitDelivered = true;
  }
}

function stepFighterStateTimers(
  state: MatchState,
  f: FighterEntity,
  opp: FighterEntity,
  dt: number,
  events: CombatEvent[]
): void {
  const cfg = getCharacterCombatConfig(f.profileId);

  if (f.state === 'ko' || f.state === 'victory' || f.state === 'defeat') {
    f.stateTimer += dt;
    return;
  }

  if (f.state === 'perfect_block') {
    f.stateTimer += dt;
    if (f.stateTimer >= f.stateDuration) {
      f.state = 'idle';
      f.stateTimer = 0;
    }
    return;
  }

  if (f.state === 'hurt') {
    f.stateTimer += dt;
    if (f.stateTimer >= f.stateDuration && f.y >= GROUND_Y - 1) {
      f.state = 'recovery';
      f.stateTimer = 0;
      f.stateDuration = 0.14;
    }
    return;
  }

  if (f.state === 'knockback') {
    f.stateTimer += dt;
    if (f.stateTimer >= f.stateDuration && f.y >= GROUND_Y - 1) {
      f.state = 'recovery';
      f.stateTimer = 0;
      f.stateDuration = 0.24;
    }
    return;
  }

  if (f.state === 'recovery') {
    f.stateTimer += dt;
    if (f.stateTimer >= f.stateDuration) {
      f.state = 'idle';
      f.stateTimer = 0;
    }
    return;
  }

  if (!isAttackOrWindup(f.state)) {
    f.stateTimer += dt;
    return;
  }

  f.stateTimer += dt;
  if (f.stateTimer < f.stateDuration) return;

  if (f.state === 'windup_light') {
    const spec = getAttackSpec(f.profileId, 'light');
    f.state = 'attack_light';
    f.stateTimer = 0;
    f.stateDuration = spec.active;
    f.vx = f.facing * (f.profileId === 'sukhaman' ? 190 : 130);
  } else if (f.state === 'attack_light' && f.comboQueued) {
    const spec = getAttackSpec(f.profileId, 'combo');
    f.comboQueued = false;
    f.state = 'attack_combo';
    f.stateTimer = 0;
    f.stateDuration = spec.active;
    f.hitDelivered = false;
    f.vx = f.facing * (f.profileId === 'pangu' ? 420 : 280);
    if (f.profileId === 'tattiman') {
      f.vy = -340;
      f.y = Math.min(f.y, GROUND_Y - 2);
    }
  } else if (f.state === 'windup_heavy') {
    const spec = getAttackSpec(f.profileId, 'heavy');
    f.state = 'attack_heavy';
    f.stateTimer = 0;
    f.stateDuration = spec.active;
    f.vx = f.facing * 240;
  } else if (f.state === 'special_start') {
    f.state = 'special_charge';
    f.stateTimer = 0;
    f.stateDuration = cfg.specialCharge;
    f.vx *= 0.2;
  } else if (f.state === 'special_charge' || f.state === 'windup_special') {
    executeSpecialMove(state, f, events);
  } else if (f.state === 'windup_super') {
    const profile = getFighterProfile(f.profileId);
    const spec = getAttackSpec(f.profileId, 'super');
    f.state = 'attack_super';
    f.stateTimer = 0;
    f.stateDuration = spec.active;
    f.vx =
      f.facing *
      (f.profileId === 'sukhaman'
        ? 860
        : f.profileId === 'tattiman'
        ? 810
        : f.profileId === 'pangu'
        ? 640
        : 720);

    if (f.profileId === 'doublefire') {
      for (const offset of [
        { dy: -124, speed: 780 },
        { dy: -66, speed: 730 },
      ]) {
        state.projectiles.push({
          id: state.nextProjectileId++,
          ownerSlot: f.slot,
          profileId: f.profileId,
          x: f.x + f.facing * 75,
          y: f.y + offset.dy,
          vx: f.facing * offset.speed,
          vy: 0,
          radius: 42,
          damage: Math.round(spec.damage * 0.48),
          knockbackX: spec.knockbackX,
          knockbackY: spec.knockbackY,
          color: '#F97316',
          life: 1.5,
          isSuper: true,
        });
      }
    } else {
      state.projectiles.push({
        id: state.nextProjectileId++,
        ownerSlot: f.slot,
        profileId: f.profileId,
        x: f.x + f.facing * 75,
        y: f.y - 90,
        vx: f.facing * (f.profileId === 'pangu' ? 800 : 740),
        vy: 0,
        radius: f.profileId === 'pangu' ? 48 : 44,
        damage: Math.round(spec.damage * 0.72),
        knockbackX: spec.knockbackX,
        knockbackY: spec.knockbackY,
        color:
          f.profileId === 'tattiman'
            ? '#4ADE80'
            : f.profileId === 'sukhaman'
            ? '#A855F7'
            : profile.palette.accent,
        life: 1.4,
        isSuper: true,
      });
    }
  } else {
    f.comboQueued = false;
    f.state = f.y < GROUND_Y - 1 ? 'jump' : 'idle';
    f.stateTimer = 0;
    f.hitDelivered = false;
  }

  void opp;
}

export interface FighterBox2D {
  minX: number;
  maxX: number;
  topY: number;
  bottomY: number;
}

export function getFighterHurtbox(f: FighterEntity): FighterBox2D {
  const halfWidth =
    f.profileId === 'samosa' ? 34 : f.profileId === 'sukhaman' ? 26 : 30;
  const height =
    f.state === 'crouch' ? 102 : f.state === 'ko' ? 56 : 156;
  return {
    minX: f.x - halfWidth,
    maxX: f.x + halfWidth,
    topY: f.y - height,
    bottomY: f.y,
  };
}

export function getActiveAttackHitbox(f: FighterEntity): FighterBox2D | null {
  let kind: 'light' | 'heavy' | 'combo' | 'special' | 'super' | null = null;
  if (f.state === 'attack_light') kind = 'light';
  else if (f.state === 'attack_heavy') kind = 'heavy';
  else if (f.state === 'attack_combo') kind = 'combo';
  else if (f.state === 'attack_special') kind = 'special';
  else if (f.state === 'attack_super') kind = 'super';

  if (!kind) return null;

  const spec = getAttackSpec(f.profileId, kind);
  const progress = spec.active > 0 ? f.stateTimer / spec.active : 1;

  // Match active hit window to visual limb extension in Fighter3DRig animations
  const minProg =
    kind === 'light' ? 0.2 : kind === 'heavy' ? 0.25 : kind === 'combo' ? 0.18 : 0.12;
  const maxProg = 0.88;
  if (progress < minProg || progress > maxProg) return null;

  const isPangu = f.profileId === 'pangu';
  const startOffset = 10;
  const reach =
    kind === 'light'
      ? isPangu
        ? 86
        : 78
      : kind === 'heavy'
      ? isPangu
        ? 106
        : 96
      : kind === 'combo'
      ? 96
      : kind === 'special'
      ? 106
      : 118;

  const topOffset =
    kind === 'light'
      ? 136
      : kind === 'heavy'
      ? 122
      : kind === 'combo'
      ? 136
      : 144;
  const bottomOffset =
    kind === 'light'
      ? 72
      : kind === 'heavy'
      ? 26
      : kind === 'combo'
      ? 36
      : 24;

  const xA = f.x + f.facing * startOffset;
  const xB = f.x + f.facing * reach;
  return {
    minX: Math.min(xA, xB),
    maxX: Math.max(xA, xB),
    topY: f.y - topOffset,
    bottomY: f.y - bottomOffset,
  };
}

function boxesOverlap(a: FighterBox2D, b: FighterBox2D): boolean {
  return (
    a.minX <= b.maxX &&
    a.maxX >= b.minX &&
    a.topY <= b.bottomY &&
    a.bottomY >= b.topY
  );
}

function checkMeleeHits(
  state: MatchState,
  attacker: FighterEntity,
  defender: FighterEntity,
  events: CombatEvent[]
): void {
  if (attacker.hitDelivered) return;

  const hitbox = getActiveAttackHitbox(attacker);
  if (!hitbox) return;

  const hurtbox = getFighterHurtbox(defender);
  if (!boxesOverlap(hitbox, hurtbox)) return;

  const kind: 'light' | 'heavy' | 'combo' | 'special' | 'super' =
    attacker.state === 'attack_light'
      ? 'light'
      : attacker.state === 'attack_heavy'
      ? 'heavy'
      : attacker.state === 'attack_combo'
      ? 'combo'
      : attacker.state === 'attack_special'
      ? 'special'
      : 'super';

  const spec = getAttackSpec(attacker.profileId, kind);
  attacker.hitDelivered = true;
  applyHit(
    state,
    attacker,
    defender,
    spec.damage,
    spec.knockbackX,
    spec.knockbackY,
    attacker.facing,
    spec.isHeavy,
    spec.isSuper,
    spec.callout,
    events,
    kind === 'combo',
    kind
  );
}

function stepPhysics(f: FighterEntity, dt: number): void {
  f.x += f.vx * dt;
  f.y += f.vy * dt;

  if (f.y < GROUND_Y) {
    f.vy += GRAVITY * dt;
  }

  if (f.y >= GROUND_Y) {
    f.y = GROUND_Y;
    f.vy = 0;
    if (f.state === 'jump') {
      f.state = 'idle';
      f.stateTimer = 0;
    }
  }

  if (
    f.state === 'hurt' ||
    f.state === 'knockback' ||
    f.state === 'recovery' ||
    f.state === 'perfect_block' ||
    f.state === 'defeat' ||
    f.state === 'ko' ||
    isAttackOrWindup(f.state)
  ) {
    const drag = f.y >= GROUND_Y - 1 ? 0.88 : 0.985;
    f.vx *= Math.pow(drag, dt * 60);
  }

  f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
}

function resolveBodyPush(p1: FighterEntity, p2: FighterEntity): void {
  if (p1.state === 'ko' || p2.state === 'ko') return;
  const minDist = 56;
  const dx = p2.x - p1.x;
  const dy = Math.abs(p2.y - p1.y);
  if (dy < 90 && Math.abs(dx) < minDist) {
    const push = (minDist - Math.abs(dx)) * 0.5;
    const dir = dx >= 0 ? 1 : -1;
    p1.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, p1.x - dir * push));
    p2.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, p2.x + dir * push));
  }
}

export function stepMatchState(
  state: MatchState,
  p1Input: InputState,
  p2Input: InputState,
  rawDt: number
): CombatEvent[] {
  const dt = Math.min(rawDt, 0.05);
  const events: CombatEvent[] = [];
  state.tick += 1;

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return events;
  }

  if (state.roundPhase === 'INTRO') {
    const prev = state.phaseTimer;
    state.phaseTimer -= dt;
    if (prev === 1.4) {
      events.push({ type: 'round_start', callout: `ROUND ${state.roundNumber}` });
    }
    if (state.phaseTimer <= 0) {
      state.roundPhase = 'FIGHT';
      events.push({ type: 'fight_call', callout: 'DANGAL SHURU!' });
    }
    return events;
  }

  if (state.roundPhase === 'ROUND_END') {
    stepPhysics(state.p1, dt);
    stepPhysics(state.p2, dt);
    state.p1.stateTimer += dt;
    state.p2.stateTimer += dt;
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      if (state.p1.roundsWon >= 2 || state.p2.roundsWon >= 2) {
        state.roundPhase = 'MATCH_END';
        state.winnerSlot = state.p1.roundsWon >= 2 ? 1 : 2;
        const winFighter = state.winnerSlot === 1 ? state.p1 : state.p2;
        const loseFighter = state.winnerSlot === 1 ? state.p2 : state.p1;
        winFighter.state = 'victory';
        if (loseFighter.hp > 0) {
          loseFighter.state = 'defeat';
          loseFighter.stateTimer = 0;
        }
        events.push({
          type: 'match_over',
          slot: state.winnerSlot,
          profileId: winFighter.profileId,
          callout: 'JEET GAYE!',
        });
      } else {
        resetRound(state);
        events.push({ type: 'round_start', callout: `ROUND ${state.roundNumber}` });
      }
    }
    return events;
  }

  if (state.roundPhase === 'MATCH_END') {
    stepPhysics(state.p1, dt);
    stepPhysics(state.p2, dt);
    state.p1.stateTimer += dt;
    state.p2.stateTimer += dt;
    return events;
  }

  // FIGHT PHASE
  state.roundTimer = Math.max(0, state.roundTimer - dt);

  stepFighterInput(state, state.p1, state.p2, p1Input, dt, events);
  stepFighterInput(state, state.p2, state.p1, p2Input, dt, events);

  stepFighterStateTimers(state, state.p1, state.p2, dt, events);
  stepFighterStateTimers(state, state.p2, state.p1, dt, events);

  stepPhysics(state.p1, dt);
  stepPhysics(state.p2, dt);
  resolveBodyPush(state.p1, state.p2);

  checkMeleeHits(state, state.p1, state.p2, events);
  checkMeleeHits(state, state.p2, state.p1, events);

  // Step projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const proj = state.projectiles[i];
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.life -= dt;

    const target = proj.ownerSlot === 1 ? state.p2 : state.p1;
    const owner = proj.ownerSlot === 1 ? state.p1 : state.p2;
    const hb = getFighterHurtbox(target);
    const closestX = Math.max(hb.minX, Math.min(proj.x, hb.maxX));
    const closestY = Math.max(hb.topY, Math.min(proj.y, hb.bottomY));
    const distSq = (proj.x - closestX) ** 2 + (proj.y - closestY) ** 2;

    if (distSq <= proj.radius * proj.radius && target.state !== 'ko') {
      const dir: 1 | -1 = proj.vx >= 0 ? 1 : -1;
      events.push({
        type: 'projectile_impact',
        slot: target.slot,
        profileId: proj.profileId,
        x: proj.x,
        y: proj.y,
        damage: proj.damage,
      });
      applyHit(
        state,
        owner,
        target,
        proj.damage,
        proj.knockbackX,
        proj.knockbackY,
        dir,
        true,
        proj.isSuper,
          proj.isSuper
            ? 'MEGA IMPACT!'
            : proj.profileId === 'pangu'
            ? 'THUNDER IMPACT!'
            : proj.profileId === 'tattiman'
            ? 'KABOOM!'
            : proj.profileId === 'doublefire'
            ? 'FIRE BLAST!'
            : proj.profileId === 'sukhaman'
            ? 'ENERGY BURST!'
            : 'ZAPPED!',
        events,
        false,
        proj.isSuper ? 'super' : 'special'
      );
      state.projectiles.splice(i, 1);
      continue;
    }

    if (proj.life <= 0 || proj.x < 0 || proj.x > ARENA_WIDTH) {
      state.projectiles.splice(i, 1);
    }
  }

  // Check KO or Time Over
  if (state.p1.hp <= 0 || state.p2.hp <= 0 || state.roundTimer <= 0) {
    let roundWinner: 1 | 2;
    if (state.p1.hp <= 0 && state.p2.hp <= 0) {
      roundWinner = 1;
    } else if (state.p2.hp <= 0) {
      roundWinner = 1;
    } else if (state.p1.hp <= 0) {
      roundWinner = 2;
    } else {
      const p1Ratio = state.p1.hp / state.p1.maxHp;
      const p2Ratio = state.p2.hp / state.p2.maxHp;
      roundWinner = p1Ratio >= p2Ratio ? 1 : 2;
    }

    if (roundWinner === 1) {
      state.p1.roundsWon += 1;
      state.p1.state = 'victory';
      if (state.p2.hp > 0) state.p2.state = 'hurt';
    } else {
      state.p2.roundsWon += 1;
      state.p2.state = 'victory';
      if (state.p1.hp > 0) state.p1.state = 'hurt';
    }

    state.roundPhase = 'ROUND_END';
    state.phaseTimer = 2.2;
    events.push({
      type: 'round_over',
      slot: roundWinner,
      callout: roundWinner === 1 ? 'P1 WINS ROUND!' : 'P2 WINS ROUND!',
    });
  }

  return events;
}

export function computeAIInput(
  state: MatchState,
  aiSlot: 1 | 2,
  difficulty: AIDifficulty
): InputState {
  if (state.roundPhase !== 'FIGHT') return { ...EMPTY_INPUT };

  const self = aiSlot === 1 ? state.p1 : state.p2;
  const opp = aiSlot === 1 ? state.p2 : state.p1;
  const dx = opp.x - self.x;
  const dist = Math.abs(dx);
  const t = state.tick;

  const reactionGate =
    difficulty === 'easy' ? 14 : difficulty === 'normal' ? 7 : 3;
  const aggression =
    difficulty === 'easy' ? 0.35 : difficulty === 'normal' ? 0.65 : 0.88;

  const input: InputState = { ...EMPTY_INPUT };

  const incomingProj = state.projectiles.find(
    (p) => p.ownerSlot !== aiSlot && Math.abs(p.x - self.x) < 220
  );
  if (incomingProj && self.y >= GROUND_Y - 1 && difficulty !== 'easy') {
    if (t % 5 === 0) input.up = true;
    else input.block = true;
    return input;
  }

  if (
    dist < 175 &&
    (opp.state === 'windup_heavy' ||
      opp.state === 'special_start' ||
      opp.state === 'special_charge' ||
      opp.state === 'windup_super')
  ) {
    if (difficulty === 'pro' || (difficulty === 'normal' && t % 2 === 0)) {
      input.block = true;
      return input;
    }
  }

  if (self.superMeter >= 100 && dist < 240 && t % reactionGate === 0) {
    input.superMove = true;
    return input;
  }

  if (
    self.specialCooldown <= 0 &&
    dist > 165 &&
    dist < 620 &&
    t % (reactionGate * 3) === 0
  ) {
    if (Math.sin(t * 0.7 + aiSlot) < aggression) {
      input.special = true;
      return input;
    }
  }

  if (dist <= 130) {
    if (t % reactionGate === 0) {
      const roll = Math.abs(Math.sin(t * 1.37 + aiSlot * 3));
      if (roll < 0.5 * aggression || self.state === 'attack_light') {
        input.light = true;
      } else if (roll < 0.84 * aggression) {
        input.heavy = true;
      } else if (self.specialCooldown <= 0) {
        input.special = true;
      }
    }
    return input;
  }

  if (dist > 115) {
    if (dx > 0) input.right = true;
    else input.left = true;
  }

  if (difficulty === 'pro' && dist > 260 && t % 45 === 0) {
    input.up = true;
  }

  return input;
}
