import React from 'react';
import {
  ArrowLeft,
  Award,
  Coins,
  Palette,
  ShoppingBag,
  Swords,
  Trophy,
} from 'lucide-react';
import type { PlayerProfileState } from '../game/progressionTypes';
import { getFighterProfile } from '../game/roster';
import {
  STORE_CATEGORIES,
  CATEGORY_LABELS,
  categoryToSlotKey,
  getStoreItem,
  xpThresholdForLevel,
} from '../game/storeCatalog';
import type { PartyId } from '../game/types';
import { FighterAvatar } from './FighterAvatar';

interface PlayerProfileViewProps {
  profile: PlayerProfileState;
  activeFighterId: PartyId;
  onOpenStore: () => void;
  onOpenCustomize: () => void;
  onBack: () => void;
}

export const PlayerProfileView: React.FC<PlayerProfileViewProps> = ({
  profile,
  activeFighterId,
  onOpenStore,
  onOpenCustomize,
  onBack,
}) => {
  const currentFloor = xpThresholdForLevel(profile.level);
  const nextFloor = xpThresholdForLevel(profile.level + 1);
  const xpSpan = Math.max(1, nextFloor - currentFloor);
  const xpIntoLevel = Math.max(0, profile.xp - currentFloor);
  const xpPct = Math.min(100, Math.round((xpIntoLevel / xpSpan) * 100));

  const winRate =
    profile.stats.totalMatches > 0
      ? Math.round((profile.stats.wins / profile.stats.totalMatches) * 100)
      : 0;

  const activeFighter = getFighterProfile(activeFighterId);
  const activeCustomization = profile.equippedByFighter[activeFighterId] || {};

  return (
    <div
      className="h-[100dvh] w-full bg-[#0B0E1A] flex flex-col overflow-y-auto overflow-x-hidden"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right, 0px))',
      }}
    >
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="min-w-0 flex-1 text-left sm:text-center">
          <h1 className="font-display text-lg sm:text-2xl font-extrabold text-white truncate">
            Fighter Profile &amp; Progression
          </h1>
          <p className="text-xs text-slate-400 truncate">
            Level, XP progress, career record, equipped loadout, and transaction ledger
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCustomize}
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 bg-[#121629] hover:border-slate-500 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <Palette className="w-3.5 h-3.5 text-sky-400" />
            Customize
          </button>
          <button
            type="button"
            onClick={onOpenStore}
            className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Store
          </button>
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto py-4 space-y-5">
        {/* Hero Level & XP Card */}
        <div className="rounded-2xl border border-slate-800 bg-[#121629] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <FighterAvatar partyId={activeFighterId} size={68} />
            <div className="min-w-0">
              <div className="text-xs font-bold text-amber-400">
                LEVEL {profile.level} CHALLENGER
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white truncate">
                {profile.playerName}
              </h2>
              <div className="text-xs text-slate-400 mt-0.5 truncate">
                {profile.unlockedCharacters.length} Fighters Unlocked ·{' '}
                {profile.ownedCosmetics.length} Cosmetics Owned
              </div>
            </div>
          </div>

          <div className="w-full sm:w-80 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">
                Total XP: <span className="font-mono-num text-white tabular-nums">{profile.xp.toLocaleString()}</span>
              </span>
              <span className="font-mono-num text-amber-300 tabular-nums">
                {xpIntoLevel} / {xpSpan} to Lv {profile.level + 1}
              </span>
            </div>
            <div className="h-3 w-full rounded-lg bg-[#0B0E1A] border border-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Career Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Current Balance', value: `${profile.coins.toLocaleString()} Coins`, accent: 'text-amber-300' },
            { label: 'Total Coins Earned', value: `${profile.totalCoinsEarned.toLocaleString()}`, accent: 'text-emerald-300' },
            { label: 'Total Matches', value: String(profile.stats.totalMatches), accent: 'text-white' },
            { label: 'Wins / Losses', value: `${profile.stats.wins}W / ${profile.stats.losses}L`, accent: 'text-sky-300' },
            { label: 'Win Rate', value: `${winRate}%`, accent: 'text-amber-300' },
            { label: 'Tournament Titles', value: String(profile.stats.tournamentWins), accent: 'text-violet-300' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-800 bg-[#121629] p-3.5"
            >
              <div className="text-[11px] text-slate-400">{stat.label}</div>
              <div className={`font-mono-num text-base sm:text-lg font-extrabold mt-1 tabular-nums ${stat.accent}`}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Loadout Summary + Transaction History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Active Fighter Equipped Outfit Summary */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#121629] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Equipped Loadout: {activeFighter.fighterName}
                </h3>
                <p className="text-xs text-slate-400">
                  Active appearance used in matches &amp; online rooms
                </p>
              </div>
              <Award className="w-5 h-5 text-amber-400 shrink-0" />
            </div>

            <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl overflow-hidden">
              {STORE_CATEGORIES.map((cat) => {
                const equippedId = activeCustomization[categoryToSlotKey(cat)];
                const item = getStoreItem(equippedId);
                return (
                  <div
                    key={cat}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#0E1221] text-xs"
                  >
                    <span className="text-slate-400">{CATEGORY_LABELS[cat]}</span>
                    <span className={item ? 'font-bold text-amber-300' : 'text-slate-500'}>
                      {item ? item.name : 'Default'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-1 flex items-center justify-between text-xs text-slate-400 font-mono-num tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Swords className="w-3.5 h-3.5 text-amber-400" />
                Hits: {profile.stats.punchesLanded} Light · {profile.stats.heavyLanded} Heavy
              </span>
              <span className="inline-flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-sky-400" />
                Parries: {profile.stats.perfectBlocks}
              </span>
            </div>
          </div>

          {/* Transaction History */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#121629] p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-white">
                Coin Transaction History
              </h3>
              <span className="text-xs text-slate-400 font-mono-num tabular-nums">
                Last {profile.transactions.length} entries
              </span>
            </div>

            {profile.transactions.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                <Coins className="w-6 h-6 text-slate-600 mb-2" />
                Complete matches, login bonuses, or store purchases to see ledger entries.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl overflow-y-auto max-h-72">
                {profile.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#0E1221] text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{tx.reason}</div>
                      <div className="text-[11px] text-slate-500 font-mono-num">
                        {new Date(tx.timestamp).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-mono-num font-extrabold tabular-nums ${
                          tx.type === 'earn' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {tx.type === 'earn' ? '+' : '-'}
                        {tx.amount}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono-num tabular-nums">
                        Bal {tx.balanceAfter}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
