import type {
  CoinTransaction,
  CosmeticCategory,
  EconomyRewardResult,
  FighterCustomization,
  MatchCompletionPayload,
  MissionDef,
  MissionMetric,
  PlayerProfileState,
} from './progressionTypes.ts';
import {
  ALL_MISSIONS,
  COIN_REWARDS,
  STORE_ITEM_MAP,
  XP_REWARDS,
  categoryToSlotKey,
  computeLevelFromXp,
} from './storeCatalog.ts';
import type { PartyId } from './types.ts';

export const ALL_PARTY_IDS: PartyId[] = [
  'bjp',
  'congress',
  'cockroach',
  'jhadu',
  'samosa',
  'wifi',
  'pangu',
  'doublefire',
  'tattiman',
  'sukhaman',
];

export function getUtcDayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getUtcWeekKey(now = new Date()): string {
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createInitialProfile(
  profileId: string,
  playerName = 'Akhada Challenger',
  now = new Date()
): PlayerProfileState {
  const dayKey = getUtcDayKey(now);
  const weekKey = getUtcWeekKey(now);
  return {
    profileId,
    playerName,
    coins: 0,
    totalCoinsEarned: 0,
    xp: 0,
    level: 1,
    stats: {
      totalMatches: 0,
      wins: 0,
      losses: 0,
      tournamentWins: 0,
      onlineMatches: 0,
      punchesLanded: 0,
      heavyLanded: 0,
      perfectBlocks: 0,
      specialsLanded: 0,
    },
    unlockedCharacters: [...ALL_PARTY_IDS],
    ownedCosmetics: [],
    equippedByFighter: {},
    claimedRewardKeys: [],
    lastDailyLoginKey: null,
    dailyCycleKey: dayKey,
    weeklyCycleKey: weekKey,
    missionStatsDaily: {
      matches: 0,
      wins: 0,
      punches: 0,
      heavies: 0,
      specials: 0,
      perfectBlocks: 0,
      tournamentMatches: 0,
      onlineMatches: 0,
    },
    missionStatsWeekly: {
      matches: 0,
      wins: 0,
      tournamentWins: 0,
      onlineMatches: 0,
      perfectBlocks: 0,
      heavies: 0,
    },
    transactions: [],
    settings: {
      gameplayHints: true,
    },
  };
}

export function cloneProfile(profile: PlayerProfileState): PlayerProfileState {
  return JSON.parse(JSON.stringify(profile)) as PlayerProfileState;
}

export function rollMissionCycles(
  profile: PlayerProfileState,
  now = new Date()
): PlayerProfileState {
  const next = cloneProfile(profile);
  const dayKey = getUtcDayKey(now);
  const weekKey = getUtcWeekKey(now);

  if (next.dailyCycleKey !== dayKey) {
    next.dailyCycleKey = dayKey;
    next.missionStatsDaily = {
      matches: 0,
      wins: 0,
      punches: 0,
      heavies: 0,
      specials: 0,
      perfectBlocks: 0,
      tournamentMatches: 0,
      onlineMatches: 0,
    };
  }
  if (next.weeklyCycleKey !== weekKey) {
    next.weeklyCycleKey = weekKey;
    next.missionStatsWeekly = {
      matches: 0,
      wins: 0,
      tournamentWins: 0,
      onlineMatches: 0,
      perfectBlocks: 0,
      heavies: 0,
    };
  }
  if (!Array.isArray(next.unlockedCharacters) || next.unlockedCharacters.length === 0) {
    next.unlockedCharacters = [...ALL_PARTY_IDS];
  }
  if (!next.settings) {
    next.settings = { gameplayHints: true };
  }
  return next;
}

function appendTransaction(
  profile: PlayerProfileState,
  tx: Omit<CoinTransaction, 'id' | 'balanceAfter' | 'timestamp'>,
  nowMs = Date.now()
): void {
  const entry: CoinTransaction = {
    id: `tx_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
    amount: tx.amount,
    type: tx.type,
    reason: tx.reason,
    balanceAfter: profile.coins,
    timestamp: nowMs,
    refKey: tx.refKey,
  };
  profile.transactions = [entry, ...profile.transactions].slice(0, 80);
}

function pushClaimKey(profile: PlayerProfileState, key: string): void {
  profile.claimedRewardKeys.push(key);
  if (profile.claimedRewardKeys.length > 500) {
    profile.claimedRewardKeys = profile.claimedRewardKeys.slice(-400);
  }
}

export function claimDailyLoginReward(
  inputProfile: PlayerProfileState,
  now = new Date()
): EconomyRewardResult {
  const profile = rollMissionCycles(inputProfile, now);
  const dayKey = getUtcDayKey(now);
  const rewardKey = `daily_login:${dayKey}`;

  if (profile.lastDailyLoginKey === dayKey || profile.claimedRewardKeys.includes(rewardKey)) {
    return {
      granted: false,
      duplicate: true,
      reason: 'Daily login bonus already claimed today.',
      coinsAwarded: 0,
      xpAwarded: 0,
      leveledUp: false,
      profile,
    };
  }

  profile.lastDailyLoginKey = dayKey;
  pushClaimKey(profile, rewardKey);
  profile.coins += COIN_REWARDS.DAILY_LOGIN;
  profile.totalCoinsEarned += COIN_REWARDS.DAILY_LOGIN;
  appendTransaction(
    profile,
    {
      amount: COIN_REWARDS.DAILY_LOGIN,
      type: 'earn',
      reason: `Daily Login Bonus (${dayKey})`,
      refKey: rewardKey,
    },
    now.getTime()
  );

  return {
    granted: true,
    reason: 'Daily Login Bonus granted!',
    coinsAwarded: COIN_REWARDS.DAILY_LOGIN,
    xpAwarded: 0,
    leveledUp: false,
    profile,
  };
}

export function awardMatchReward(
  inputProfile: PlayerProfileState,
  payload: MatchCompletionPayload,
  now = new Date()
): EconomyRewardResult {
  const profile = rollMissionCycles(inputProfile, now);

  if (!payload.valid || !payload.matchId || payload.matchId.trim().length < 4) {
    return {
      granted: false,
      reason: 'Abandoned or invalid match — no rewards awarded.',
      coinsAwarded: 0,
      xpAwarded: 0,
      leveledUp: false,
      profile,
    };
  }

  const matchKey = `match:${payload.matchId}`;
  if (profile.claimedRewardKeys.includes(matchKey)) {
    return {
      granted: false,
      duplicate: true,
      reason: 'Match reward already claimed.',
      coinsAwarded: 0,
      xpAwarded: 0,
      leveledUp: false,
      profile,
    };
  }

  pushClaimKey(profile, matchKey);

  const isWin = payload.outcome === 'win';
  let coinsAwarded = isWin ? COIN_REWARDS.MATCH_VICTORY : COIN_REWARDS.MATCH_DEFEAT;
  let xpAwarded = isWin ? XP_REWARDS.MATCH_VICTORY : XP_REWARDS.MATCH_DEFEAT;

  // Sanitize combat telemetry increments cleanly
  const punches = Math.max(0, Math.min(200, Math.round(payload.punchesLanded || 0)));
  const heavies = Math.max(0, Math.min(150, Math.round(payload.heavyLanded || 0)));
  const specials = Math.max(0, Math.min(80, Math.round(payload.specialsLanded || 0)));
  const perfectBlocks = Math.max(0, Math.min(80, Math.round(payload.perfectBlocks || 0)));

  // Update career stats
  profile.stats.totalMatches += 1;
  if (isWin) profile.stats.wins += 1;
  else profile.stats.losses += 1;
  if (payload.mode === 'ONLINE') profile.stats.onlineMatches += 1;
  profile.stats.punchesLanded += punches;
  profile.stats.heavyLanded += heavies;
  profile.stats.specialsLanded += specials;
  profile.stats.perfectBlocks += perfectBlocks;

  // Update daily & weekly mission counters
  profile.missionStatsDaily.matches += 1;
  profile.missionStatsWeekly.matches += 1;
  if (isWin) {
    profile.missionStatsDaily.wins += 1;
    profile.missionStatsWeekly.wins += 1;
  }
  if (payload.mode === 'TOURNAMENT') {
    profile.missionStatsDaily.tournamentMatches += 1;
  }
  if (payload.mode === 'ONLINE') {
    profile.missionStatsDaily.onlineMatches += 1;
    profile.missionStatsWeekly.onlineMatches += 1;
  }
  profile.missionStatsDaily.punches += punches;
  profile.missionStatsDaily.heavies += heavies;
  profile.missionStatsDaily.specials += specials;
  profile.missionStatsDaily.perfectBlocks += perfectBlocks;
  profile.missionStatsWeekly.heavies += heavies;
  profile.missionStatsWeekly.perfectBlocks += perfectBlocks;

  // Tournament Grand Finale Victory Bonus (deduped by tournamentId)
  let tournamentBonusGranted = false;
  if (payload.mode === 'TOURNAMENT' && isWin && payload.tournamentChampion) {
    const tId = payload.tournamentId || `t_${payload.matchId}`;
    const tKey = `tournament:${tId}`;
    if (!profile.claimedRewardKeys.includes(tKey)) {
      pushClaimKey(profile, tKey);
      coinsAwarded += COIN_REWARDS.TOURNAMENT_VICTORY;
      xpAwarded += XP_REWARDS.TOURNAMENT_VICTORY;
      profile.stats.tournamentWins += 1;
      profile.missionStatsWeekly.tournamentWins += 1;
      tournamentBonusGranted = true;
    }
  }

  const prevLevel = profile.level;
  profile.coins += coinsAwarded;
  profile.totalCoinsEarned += coinsAwarded;
  profile.xp += xpAwarded;
  profile.level = computeLevelFromXp(profile.xp);
  const leveledUp = profile.level > prevLevel;

  const reason = tournamentBonusGranted
    ? `Tournament Champion Victory (+${COIN_REWARDS.MATCH_VICTORY} + ${COIN_REWARDS.TOURNAMENT_VICTORY} Trophy Bonus)`
    : isWin
    ? `Match Victory (${payload.mode})`
    : `Match Defeat Participation (${payload.mode})`;

  appendTransaction(
    profile,
    {
      amount: coinsAwarded,
      type: 'earn',
      reason,
      refKey: matchKey,
    },
    now.getTime()
  );

  return {
    granted: true,
    reason,
    coinsAwarded,
    xpAwarded,
    leveledUp,
    profile,
  };
}

export interface PurchaseResult {
  ok: boolean;
  error?: string;
  profile: PlayerProfileState;
}

export function purchaseStoreItem(
  inputProfile: PlayerProfileState,
  itemId: string,
  now = new Date()
): PurchaseResult {
  const profile = cloneProfile(inputProfile);
  const item = STORE_ITEM_MAP[itemId];
  if (!item) {
    return { ok: false, error: 'Store item not found.', profile };
  }
  if (profile.ownedCosmetics.includes(item.id)) {
    return { ok: false, error: 'You already own this item.', profile };
  }
  if (item.price < 0 || !Number.isFinite(item.price)) {
    return { ok: false, error: 'Invalid item price.', profile };
  }
  if (profile.coins < item.price) {
    return {
      ok: false,
      error: `Need ${item.price - profile.coins} more Fighter Coins.`,
      profile,
    };
  }

  const nextBalance = profile.coins - item.price;
  if (nextBalance < 0) {
    return { ok: false, error: 'Insufficient Fighter Coins.', profile };
  }

  // Atomic deduction + permanent unlock
  profile.coins = nextBalance;
  profile.ownedCosmetics.push(item.id);
  appendTransaction(
    profile,
    {
      amount: item.price,
      type: 'spend',
      reason: `Purchased ${item.name}`,
      refKey: `buy:${item.id}`,
    },
    now.getTime()
  );

  return { ok: true, profile };
}

export function equipCosmeticItem(
  inputProfile: PlayerProfileState,
  fighterId: PartyId,
  category: CosmeticCategory,
  itemId: string | null
): { ok: boolean; error?: string; profile: PlayerProfileState } {
  const profile = cloneProfile(inputProfile);
  const slotKey = categoryToSlotKey(category);
  const current: FighterCustomization = { ...(profile.equippedByFighter[fighterId] || {}) };

  if (itemId === null) {
    delete current[slotKey];
    profile.equippedByFighter[fighterId] = current;
    return { ok: true, profile };
  }

  const item = STORE_ITEM_MAP[itemId];
  if (!item) {
    return { ok: false, error: 'Cosmetic item not found.', profile };
  }
  if (item.category !== category) {
    return { ok: false, error: 'Item category mismatch.', profile };
  }
  if (!profile.ownedCosmetics.includes(itemId)) {
    return { ok: false, error: 'Unlock this item in the Fighter Store first.', profile };
  }

  current[slotKey] = itemId;
  profile.equippedByFighter[fighterId] = current;
  return { ok: true, profile };
}

export function resetFighterCustomization(
  inputProfile: PlayerProfileState,
  fighterId: PartyId
): PlayerProfileState {
  const profile = cloneProfile(inputProfile);
  profile.equippedByFighter[fighterId] = {};
  return profile;
}

export function getMissionMetricValue(
  profile: PlayerProfileState,
  cycle: 'daily' | 'weekly',
  metric: MissionMetric
): number {
  if (cycle === 'daily') {
    const d = profile.missionStatsDaily;
    switch (metric) {
      case 'wins':
        return d.wins;
      case 'matches':
        return d.matches;
      case 'punches':
        return d.punches;
      case 'heavies':
        return d.heavies;
      case 'specials':
        return d.specials;
      case 'perfectBlocks':
        return d.perfectBlocks;
      case 'tournamentMatches':
        return d.tournamentMatches;
      case 'onlineMatches':
        return d.onlineMatches;
      default:
        return 0;
    }
  }
  const w = profile.missionStatsWeekly;
  switch (metric) {
    case 'wins':
      return w.wins;
    case 'matches':
      return w.matches;
    case 'heavies':
      return w.heavies;
    case 'tournamentWins':
      return w.tournamentWins;
    case 'onlineMatches':
      return w.onlineMatches;
    case 'perfectBlocks':
      return w.perfectBlocks;
    default:
      return 0;
  }
}

export function getMissionClaimKey(
  profile: PlayerProfileState,
  mission: MissionDef
): string {
  const cycleKey =
    mission.cycle === 'daily' ? profile.dailyCycleKey : profile.weeklyCycleKey;
  return `mission:${cycleKey}:${mission.id}`;
}

export function isMissionClaimed(
  profile: PlayerProfileState,
  mission: MissionDef
): boolean {
  return profile.claimedRewardKeys.includes(getMissionClaimKey(profile, mission));
}

export function claimMissionReward(
  inputProfile: PlayerProfileState,
  missionId: string,
  now = new Date()
): EconomyRewardResult {
  const profile = rollMissionCycles(inputProfile, now);
  const mission = ALL_MISSIONS.find((m) => m.id === missionId);
  if (!mission) {
    return {
      granted: false,
      reason: 'Mission not found.',
      coinsAwarded: 0,
      xpAwarded: 0,
      leveledUp: false,
      profile,
    };
  }

  const claimKey = getMissionClaimKey(profile, mission);
  if (profile.claimedRewardKeys.includes(claimKey)) {
    return {
      granted: false,
      duplicate: true,
      reason: 'Mission reward already claimed this cycle.',
      coinsAwarded: 0,
      xpAwarded: 0,
      leveledUp: false,
      profile,
    };
  }

  const currentVal = getMissionMetricValue(profile, mission.cycle, mission.metric);
  if (currentVal < mission.target) {
    return {
      granted: false,
      reason: `Mission incomplete (${currentVal}/${mission.target}).`,
      coinsAwarded: 0,
      xpAwarded: 0,
      leveledUp: false,
      profile,
    };
  }

  pushClaimKey(profile, claimKey);
  const prevLevel = profile.level;
  profile.coins += mission.coinReward;
  profile.totalCoinsEarned += mission.coinReward;
  profile.xp += mission.xpReward;
  profile.level = computeLevelFromXp(profile.xp);
  const leveledUp = profile.level > prevLevel;

  const reason = `${mission.cycle === 'daily' ? 'Daily Mission' : 'Weekly Challenge'}: ${mission.title}`;
  appendTransaction(
    profile,
    {
      amount: mission.coinReward,
      type: 'earn',
      reason,
      refKey: claimKey,
    },
    now.getTime()
  );

  return {
    granted: true,
    reason,
    coinsAwarded: mission.coinReward,
    xpAwarded: mission.xpReward,
    leveledUp,
    profile,
  };
}
