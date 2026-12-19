import {
  claimDailyLoginReward,
  claimMissionReward,
  createInitialProfile,
  equipCosmeticItem,
  awardMatchReward,
  purchaseStoreItem,
  resetFighterCustomization,
  rollMissionCycles,
} from './economy';
import type {
  CosmeticCategory,
  EconomyRewardResult,
  FighterCustomization,
  MatchCompletionPayload,
  PlayerProfileState,
} from './progressionTypes';
import type { PartyId } from './types';

const STORAGE_PROFILE_KEY = 'chunav_akhada_profile_v1';
const STORAGE_PROFILE_ID_KEY = 'chunav_akhada_profile_id_v1';

export function getOrCreateProfileId(): string {
  if (typeof window === 'undefined') return 'prof_local_default';
  let id = window.localStorage.getItem(STORAGE_PROFILE_ID_KEY);
  if (!id || !/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
    id = `prof_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    window.localStorage.setItem(STORAGE_PROFILE_ID_KEY, id);
  }
  return id;
}

export function loadLocalProfile(): PlayerProfileState {
  const profileId = getOrCreateProfileId();
  if (typeof window === 'undefined') {
    return createInitialProfile(profileId);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerProfileState;
      if (parsed && parsed.profileId) {
        return rollMissionCycles(parsed);
      }
    }
  } catch {
    // Corrupted storage falls back cleanly
  }
  const fresh = createInitialProfile(profileId);
  saveLocalProfile(fresh);
  return fresh;
}

export function saveLocalProfile(profile: PlayerProfileState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
}

export async function initAndSyncProfile(): Promise<{
  profile: PlayerProfileState;
  dailyLoginResult: EconomyRewardResult | null;
}> {
  let local = loadLocalProfile();
  try {
    const res = await fetch(`/api/profile/${encodeURIComponent(local.profileId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seedProfile: local }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ok: boolean;
        profile: PlayerProfileState;
        dailyLogin?: EconomyRewardResult | null;
      };
      if (data.ok && data.profile) {
        saveLocalProfile(data.profile);
        return {
          profile: data.profile,
          dailyLoginResult: data.dailyLogin || null,
        };
      }
    }
  } catch {
    // Offline fallback
  }

  const daily = claimDailyLoginReward(local);
  local = daily.profile;
  saveLocalProfile(local);
  return {
    profile: local,
    dailyLoginResult: daily.granted ? daily : null,
  };
}

export async function recordMatchCompletionClient(
  current: PlayerProfileState,
  payload: MatchCompletionPayload
): Promise<EconomyRewardResult> {
  const localRes = awardMatchReward(current, payload);
  saveLocalProfile(localRes.profile);

  try {
    const res = await fetch(
      `/api/profile/${encodeURIComponent(current.profileId)}/match-complete`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as EconomyRewardResult;
      if (data.profile) {
        saveLocalProfile(data.profile);
        return data;
      }
    }
  } catch {
    // Offline mode keeps validated local result
  }

  return localRes;
}

export async function purchaseItemClient(
  current: PlayerProfileState,
  itemId: string
): Promise<{ ok: boolean; error?: string; profile: PlayerProfileState }> {
  try {
    const res = await fetch(
      `/api/profile/${encodeURIComponent(current.profileId)}/purchase`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId }),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        profile: PlayerProfileState;
      };
      if (data.profile) {
        saveLocalProfile(data.profile);
      }
      return data;
    }
    const errData = (await res.json().catch(() => null)) as {
      error?: string;
      profile?: PlayerProfileState;
    } | null;
    if (errData?.error) {
      return { ok: false, error: errData.error, profile: errData.profile || current };
    }
  } catch {
    // Offline fallback
  }

  const localRes = purchaseStoreItem(current, itemId);
  if (localRes.ok) saveLocalProfile(localRes.profile);
  return localRes;
}

export async function equipCosmeticClient(
  current: PlayerProfileState,
  fighterId: PartyId,
  category: CosmeticCategory,
  itemId: string | null
): Promise<{ ok: boolean; error?: string; profile: PlayerProfileState }> {
  const localRes = equipCosmeticItem(current, fighterId, category, itemId);
  if (localRes.ok) saveLocalProfile(localRes.profile);

  try {
    const res = await fetch(
      `/api/profile/${encodeURIComponent(current.profileId)}/equip`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fighterId, category, itemId }),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        profile: PlayerProfileState;
      };
      if (data.profile) saveLocalProfile(data.profile);
      return data;
    }
  } catch {
    // Offline fallback
  }

  return localRes;
}

export async function saveFighterAppearanceClient(
  current: PlayerProfileState,
  fighterId: PartyId,
  customization: FighterCustomization
): Promise<PlayerProfileState> {
  const next: PlayerProfileState = {
    ...current,
    equippedByFighter: {
      ...current.equippedByFighter,
      [fighterId]: { ...customization },
    },
  };
  saveLocalProfile(next);

  try {
    const res = await fetch(
      `/api/profile/${encodeURIComponent(current.profileId)}/customize`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fighterId, customization }),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as { ok: boolean; profile: PlayerProfileState };
      if (data.profile) {
        saveLocalProfile(data.profile);
        return data.profile;
      }
    }
  } catch {
    // Offline fallback
  }
  return next;
}

export async function resetFighterAppearanceClient(
  current: PlayerProfileState,
  fighterId: PartyId
): Promise<PlayerProfileState> {
  const localNext = resetFighterCustomization(current, fighterId);
  saveLocalProfile(localNext);

  try {
    const res = await fetch(
      `/api/profile/${encodeURIComponent(current.profileId)}/reset-customization`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fighterId }),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as { ok: boolean; profile: PlayerProfileState };
      if (data.profile) {
        saveLocalProfile(data.profile);
        return data.profile;
      }
    }
  } catch {
    // Offline fallback
  }
  return localNext;
}

export async function claimMissionClient(
  current: PlayerProfileState,
  missionId: string
): Promise<EconomyRewardResult> {
  try {
    const res = await fetch(
      `/api/profile/${encodeURIComponent(current.profileId)}/claim-mission`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ missionId }),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as EconomyRewardResult;
      if (data.profile) saveLocalProfile(data.profile);
      return data;
    }
  } catch {
    // Offline fallback
  }

  const localRes = claimMissionReward(current, missionId);
  if (localRes.granted) saveLocalProfile(localRes.profile);
  return localRes;
}

export async function updateProfileSettingsClient(
  current: PlayerProfileState,
  updates: { playerName?: string; gameplayHints?: boolean }
): Promise<PlayerProfileState> {
  const next: PlayerProfileState = {
    ...current,
    playerName:
      typeof updates.playerName === 'string' && updates.playerName.trim()
        ? updates.playerName.trim().slice(0, 20)
        : current.playerName,
    settings: {
      gameplayHints:
        typeof updates.gameplayHints === 'boolean'
          ? updates.gameplayHints
          : current.settings.gameplayHints,
    },
  };
  saveLocalProfile(next);

  try {
    const res = await fetch(
      `/api/profile/${encodeURIComponent(current.profileId)}/settings`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as { ok: boolean; profile: PlayerProfileState };
      if (data.profile) {
        saveLocalProfile(data.profile);
        return data.profile;
      }
    }
  } catch {
    // Offline fallback
  }

  return next;
}
