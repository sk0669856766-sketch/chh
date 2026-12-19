import React, { useState } from 'react';
import { ArrowLeft, CalendarCheck, CheckCircle2, Coins, Flame } from 'lucide-react';
import {
  getMissionMetricValue,
  getUtcDayKey,
  isMissionClaimed,
} from '../game/economy';
import type { EconomyRewardResult, PlayerProfileState } from '../game/progressionTypes';
import {
  COIN_REWARDS,
  DAILY_MISSIONS,
  WEEKLY_CHALLENGES,
} from '../game/storeCatalog';

interface MissionsViewProps {
  profile: PlayerProfileState;
  onClaimMission: (missionId: string) => Promise<EconomyRewardResult>;
  onBack: () => void;
}

export const MissionsView: React.FC<MissionsViewProps> = ({
  profile,
  onClaimMission,
  onBack,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const todayKey = getUtcDayKey();
  const dailyLoginClaimed = profile.lastDailyLoginKey === todayKey;

  const handleClaim = async (missionId: string) => {
    setBusyId(missionId);
    const res = await onClaimMission(missionId);
    setBusyId(null);
    setNotice(
      res.granted
        ? `${res.reason} (+${res.coinsAwarded} Coins, +${res.xpAwarded} XP)`
        : res.reason
    );
  };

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
      {/* Header */}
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
            Daily Missions &amp; Weekly Challenges
          </h1>
          <p className="text-xs text-slate-400 truncate">
            Complete arena objectives to earn Fighter Coins and Level XP
          </p>
        </div>

        <div className="min-h-[40px] flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#121629] border border-amber-500/40 shrink-0">
          <Coins className="w-4 h-4 text-amber-400" />
          <span className="font-mono-num text-sm font-extrabold text-amber-300 tabular-nums">
            {profile.coins.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto py-4 space-y-5">
        {notice && (
          <div className="px-4 py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs font-semibold text-amber-200">
            {notice}
          </div>
        )}

        {/* Daily Login Status Card */}
        <div className="rounded-2xl border border-slate-800 bg-[#121629] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white">
                Daily Login Bonus · +{COIN_REWARDS.DAILY_LOGIN} Fighter Coins
              </h2>
              <p className="text-xs text-slate-400">
                Cycle Date: <span className="font-mono-num text-slate-300">{todayKey}</span> · Granted automatically once per day on sign-in
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            {dailyLoginClaimed ? 'Claimed Today' : 'Ready'}
          </div>
        </div>

        {/* Daily & Weekly Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Daily Missions */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
                Daily Missions
              </h2>
              <span className="text-xs text-slate-400 font-mono-num">
                Cycle {profile.dailyCycleKey}
              </span>
            </div>

            <div className="space-y-2.5">
              {DAILY_MISSIONS.map((m) => {
                const val = Math.min(
                  m.target,
                  getMissionMetricValue(profile, 'daily', m.metric)
                );
                const claimed = isMissionClaimed(profile, m);
                const ready = val >= m.target && !claimed;
                const pct = Math.min(100, Math.round((val / m.target) * 100));

                return (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-800 bg-[#121629] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-white">
                          {m.title}
                        </div>
                        <div className="text-xs text-slate-400">{m.description}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-xs font-extrabold text-amber-300 tabular-nums">
                          +{m.coinReward} Coins
                        </div>
                        <div className="font-mono-num text-[11px] text-sky-300 tabular-nums">
                          +{m.xpReward} XP
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between text-[11px] font-mono-num text-slate-300 tabular-nums">
                          <span>Progress</span>
                          <span>
                            {val} / {m.target}
                          </span>
                        </div>
                        <div className="h-2 rounded bg-[#0B0E1A] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              claimed ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!ready || busyId === m.id}
                        onClick={() => void handleClaim(m.id)}
                        className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap ${
                          claimed
                            ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 cursor-default'
                            : ready
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {claimed ? 'Claimed' : ready ? 'Claim Reward' : 'In Progress'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Weekly Challenges */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-400" />
                Weekly Challenges
              </h2>
              <span className="text-xs text-slate-400 font-mono-num">
                {profile.weeklyCycleKey}
              </span>
            </div>

            <div className="space-y-2.5">
              {WEEKLY_CHALLENGES.map((m) => {
                const val = Math.min(
                  m.target,
                  getMissionMetricValue(profile, 'weekly', m.metric)
                );
                const claimed = isMissionClaimed(profile, m);
                const ready = val >= m.target && !claimed;
                const pct = Math.min(100, Math.round((val / m.target) * 100));

                return (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-800 bg-[#121629] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-white">
                          {m.title}
                        </div>
                        <div className="text-xs text-slate-400">{m.description}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-xs font-extrabold text-amber-300 tabular-nums">
                          +{m.coinReward} Coins
                        </div>
                        <div className="font-mono-num text-[11px] text-sky-300 tabular-nums">
                          +{m.xpReward} XP
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between text-[11px] font-mono-num text-slate-300 tabular-nums">
                          <span>Progress</span>
                          <span>
                            {val} / {m.target}
                          </span>
                        </div>
                        <div className="h-2 rounded bg-[#0B0E1A] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              claimed ? 'bg-emerald-500' : 'bg-orange-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!ready || busyId === m.id}
                        onClick={() => void handleClaim(m.id)}
                        className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap ${
                          claimed
                            ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 cursor-default'
                            : ready
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {claimed ? 'Claimed' : ready ? 'Claim Reward' : 'In Progress'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
