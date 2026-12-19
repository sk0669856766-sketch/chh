import type { PartyId, PlayMode } from './types.ts';

export type CosmeticCategory =
  | 'outfit'
  | 'gloves'
  | 'shoes'
  | 'hairstyle'
  | 'accessory'
  | 'special_vfx'
  | 'victory_anim';

export type RarityTier = 'Common' | 'Rare' | 'Epic' | 'Legendary';

export interface FighterCustomization {
  outfitId?: string;
  glovesId?: string;
  shoesId?: string;
  hairstyleId?: string;
  accessoryId?: string;
  specialVfxId?: string;
  victoryAnimId?: string;
}

export interface StoreItemVisual {
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  emissiveColor?: string;
  metalness?: number;
  roughness?: number;
  styleTag: string;
}

export interface StoreItem {
  id: string;
  name: string;
  category: CosmeticCategory;
  price: number;
  rarity: RarityTier;
  description: string;
  visual: StoreItemVisual;
}

export interface CoinTransaction {
  id: string;
  amount: number;
  type: 'earn' | 'spend';
  reason: string;
  balanceAfter: number;
  timestamp: number;
  refKey?: string;
}

export type MissionMetric =
  | 'wins'
  | 'matches'
  | 'punches'
  | 'heavies'
  | 'specials'
  | 'perfectBlocks'
  | 'tournamentMatches'
  | 'tournamentWins'
  | 'onlineMatches';

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  cycle: 'daily' | 'weekly';
  metric: MissionMetric;
  target: number;
  coinReward: number;
  xpReward: number;
}

export interface DailyCycleStats {
  matches: number;
  wins: number;
  punches: number;
  heavies: number;
  specials: number;
  perfectBlocks: number;
  tournamentMatches: number;
  onlineMatches: number;
}

export interface WeeklyCycleStats {
  matches: number;
  wins: number;
  tournamentWins: number;
  onlineMatches: number;
  perfectBlocks: number;
  heavies: number;
}

export interface PlayerCareerStats {
  totalMatches: number;
  wins: number;
  losses: number;
  tournamentWins: number;
  onlineMatches: number;
  punchesLanded: number;
  heavyLanded: number;
  perfectBlocks: number;
  specialsLanded: number;
}

export interface PlayerProfileState {
  profileId: string;
  playerName: string;
  coins: number;
  totalCoinsEarned: number;
  xp: number;
  level: number;
  stats: PlayerCareerStats;
  unlockedCharacters: PartyId[];
  ownedCosmetics: string[];
  equippedByFighter: Partial<Record<PartyId, FighterCustomization>>;
  claimedRewardKeys: string[];
  lastDailyLoginKey: string | null;
  dailyCycleKey: string;
  weeklyCycleKey: string;
  missionStatsDaily: DailyCycleStats;
  missionStatsWeekly: WeeklyCycleStats;
  transactions: CoinTransaction[];
  settings: {
    gameplayHints: boolean;
  };
}

export interface MatchCompletionPayload {
  matchId: string;
  mode: PlayMode;
  outcome: 'win' | 'loss';
  valid: boolean;
  tournamentChampion?: boolean;
  tournamentId?: string;
  punchesLanded: number;
  heavyLanded: number;
  specialsLanded: number;
  perfectBlocks: number;
}

export interface EconomyRewardResult {
  granted: boolean;
  duplicate?: boolean;
  reason: string;
  coinsAwarded: number;
  xpAwarded: number;
  leveledUp: boolean;
  profile: PlayerProfileState;
}
