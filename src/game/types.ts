import type { FighterCustomization } from './progressionTypes.ts';

export type PartyId =
  | 'bjp'
  | 'congress'
  | 'cockroach'
  | 'jhadu'
  | 'samosa'
  | 'wifi'
  | 'pangu'
  | 'doublefire'
  | 'tattiman'
  | 'sukhaman';

export type StageId = 'sansad' | 'chowk' | 'bunker';

export type GameScreen =
  | 'INTRO_SPLASH'
  | 'TITLE_MENU'
  | 'CHARACTER_SELECT'
  | 'TOURNAMENT_BRACKET'
  | 'ONLINE_LOBBY'
  | 'FIGHTER_STORE'
  | 'CHARACTER_CUSTOMIZE'
  | 'PLAYER_PROFILE'
  | 'MISSIONS'
  | 'PLAYING';

export type PlayMode =
  | 'VERSUS_AI'
  | 'LOCAL_2P'
  | 'TOURNAMENT'
  | 'ONLINE';

export type AIDifficulty = 'easy' | 'normal' | 'pro';

export type FighterActionState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'crouch'
  | 'block'
  | 'perfect_block'
  | 'windup_light'
  | 'attack_light'
  | 'windup_heavy'
  | 'attack_heavy'
  | 'attack_combo'
  | 'special_start'
  | 'special_charge'
  | 'windup_special'
  | 'attack_special'
  | 'windup_super'
  | 'attack_super'
  | 'hurt'
  | 'knockback'
  | 'recovery'
  | 'ko'
  | 'defeat'
  | 'victory';

export interface MoveNames {
  light: string;
  heavy: string;
  special: string;
  superMove: string;
}

export interface FighterPalette {
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  aura: string;
}

export interface FighterProfile {
  id: PartyId;
  partyName: string;
  partyShort: string;
  fighterName: string;
  crazyTitle: string;
  tagline: string;
  symbolName: string;
  propType:
    | 'kettle'
    | 'panja'
    | 'antennae'
    | 'broom'
    | 'samosa'
    | 'router'
    | 'chair'
    | 'fire'
    | 'scooty'
    | 'heart';
  palette: FighterPalette;
  stats: {
    power: number;
    speed: number;
    defense: number;
  };
  moves: MoveNames;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  block: boolean;
  light: boolean;
  heavy: boolean;
  special: boolean;
  superMove: boolean;
}

export interface FighterEntity {
  slot: 1 | 2;
  profileId: PartyId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  superMeter: number;
  roundsWon: number;
  state: FighterActionState;
  stateTimer: number;
  stateDuration: number;
  hitDelivered: boolean;
  hitFlashTimer: number;
  comboCount: number;
  comboResetTimer: number;
  specialCooldown: number;
  maxSpecialCooldown: number;
  invulnTimer: number;
  moveHoldTime: number;
  comboQueued: boolean;
  blockStartTick: number;
}

export interface ProjectileEntity {
  id: number;
  ownerSlot: 1 | 2;
  profileId: PartyId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  color: string;
  life: number;
  isSuper: boolean;
}

export type CombatEventType =
  | 'round_start'
  | 'fight_call'
  | 'light_hit'
  | 'heavy_hit'
  | 'attack_combo'
  | 'block'
  | 'perfect_block'
  | 'special_start'
  | 'special'
  | 'projectile_impact'
  | 'super_finisher'
  | 'jump_dash'
  | 'ko_impact'
  | 'round_over'
  | 'match_over';

export interface CombatEvent {
  type: CombatEventType;
  slot?: 1 | 2;
  x?: number;
  y?: number;
  damage?: number;
  callout?: string;
  profileId?: PartyId;
}

export type RoundPhase = 'INTRO' | 'FIGHT' | 'ROUND_END' | 'MATCH_END';

export interface MatchTelemetrySlot {
  punchesLanded: number;
  heavyLanded: number;
  specialsLanded: number;
  perfectBlocks: number;
}

export interface MatchState {
  matchId: string;
  stageId: StageId;
  roundNumber: number;
  roundPhase: RoundPhase;
  phaseTimer: number;
  roundTimer: number;
  hitstopTimer: number;
  winnerSlot: 1 | 2 | null;
  p1: FighterEntity;
  p2: FighterEntity;
  projectiles: ProjectileEntity[];
  nextProjectileId: number;
  tick: number;
  telemetry: {
    p1: MatchTelemetrySlot;
    p2: MatchTelemetrySlot;
  };
}

export interface TournamentMatch {
  id: string;
  roundLabel: string;
  p1Id: PartyId | null;
  p2Id: PartyId | null;
  winnerId: PartyId | null;
  stageId: StageId;
  isPlayerInvolved: boolean;
}

export interface TournamentState {
  tournamentId: string;
  playerPartyId: PartyId;
  matches: TournamentMatch[];
  currentMatchIndex: number;
  championId: PartyId | null;
}

export type VictorySoundSlotId =
  | 'victory_bjp'
  | 'victory_congress'
  | 'victory_cockroach'
  | 'victory_jhadu'
  | 'victory_samosa'
  | 'victory_wifi'
  | 'victory_pangu'
  | 'victory_doublefire'
  | 'victory_tattiman'
  | 'victory_sukhaman';

export type SpecialSoundSlotId =
  | 'special_bjp'
  | 'special_congress'
  | 'special_cockroach'
  | 'special_jhadu'
  | 'special_samosa'
  | 'special_wifi'
  | 'special_pangu'
  | 'special_doublefire'
  | 'special_tattiman'
  | 'special_sukhaman';

export type SoundSlotId =
  | 'light_hit'
  | 'heavy_hit'
  | 'block'
  | 'special'
  | 'super_finisher'
  | 'jump_dash'
  | 'round_bell'
  | 'ko_impact'
  | 'victory'
  | VictorySoundSlotId
  | SpecialSoundSlotId;

export interface LobbyPlayerInfo {
  playerId: string;
  slot: 1 | 2;
  name: string;
  fighterId: PartyId;
  customization?: FighterCustomization;
  ready: boolean;
}

export interface RoomSnapshot {
  roomCode: string;
  roomName: string;
  stageId: StageId;
  status: 'WAITING' | 'PLAYING' | 'FINISHED';
  players: LobbyPlayerInfo[];
}

export type ClientWsMessage =
  | {
      type: 'create_room';
      playerName: string;
      roomName: string;
      fighterId: PartyId;
      stageId: StageId;
      playerProfileId?: string;
      customization?: FighterCustomization;
    }
  | {
      type: 'join_room';
      roomCode: string;
      playerName: string;
      fighterId: PartyId;
      playerProfileId?: string;
      customization?: FighterCustomization;
    }
  | {
      type: 'select_fighter';
      fighterId: PartyId;
      customization?: FighterCustomization;
    }
  | { type: 'select_stage'; stageId: StageId }
  | { type: 'set_ready'; ready: boolean }
  | { type: 'start_match' }
  | { type: 'input'; input: InputState }
  | { type: 'rematch' }
  | { type: 'leave_room' };

export type ServerWsMessage =
  | { type: 'joined'; roomCode: string; playerId: string; slot: 1 | 2; room: RoomSnapshot }
  | { type: 'room_update'; room: RoomSnapshot }
  | { type: 'match_start'; state: MatchState; room: RoomSnapshot }
  | { type: 'state'; state: MatchState; events: CombatEvent[] }
  | {
      type: 'reward_granted';
      matchId: string;
      outcome: 'win' | 'loss';
      coinsAwarded: number;
      xpAwarded: number;
      newBalance: number;
      level: number;
    }
  | { type: 'error'; message: string };
