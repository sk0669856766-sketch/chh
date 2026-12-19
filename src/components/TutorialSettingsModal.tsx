import React, { useState } from 'react';
import { BookOpen, Gamepad2, Settings, Shield, X } from 'lucide-react';
import type { PlayerProfileState } from '../game/progressionTypes';
import { COIN_REWARDS } from '../game/storeCatalog';

interface TutorialSettingsModalProps {
  profile: PlayerProfileState;
  onUpdateSettings: (updates: {
    playerName?: string;
    gameplayHints?: boolean;
  }) => Promise<void>;
  onClose: () => void;
}

export const TutorialSettingsModal: React.FC<TutorialSettingsModalProps> = ({
  profile,
  onUpdateSettings,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(profile.playerName);
  const [saving, setSaving] = useState(false);

  const handleSaveName = async () => {
    setSaving(true);
    await onUpdateSettings({ playerName: nameInput });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#121629] p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
                Combat Guide &amp; Settings
              </h2>
              <p className="text-xs text-slate-400">
                Optional controls tutorial, combat mechanics, and HUD preferences
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Tutorial & Settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Settings */}
        <div className="rounded-xl border border-slate-800 bg-[#0E1221] p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
            <Settings className="w-4 h-4" />
            Player &amp; HUD Preferences
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-white">
                In-Match Gameplay Hints
              </div>
              <div className="text-xs text-slate-400">
                Show or hide keyboard shortcut strip inside the arena
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                void onUpdateSettings({
                  gameplayHints: !profile.settings.gameplayHints,
                })
              }
              className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                profile.settings.gameplayHints
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
              }`}
            >
              {profile.settings.gameplayHints ? 'Hints: ON' : 'Hints: OFF'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-800/80">
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={20}
              placeholder="Challenger Name"
              className="flex-1 min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0E1A] border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              disabled={saving || !nameInput.trim()}
              onClick={() => void handleSaveName()}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
            >
              {saving ? 'Saving...' : 'Update Name'}
            </button>
          </div>
        </div>

        {/* Combat Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="rounded-xl border border-slate-800 bg-[#0E1221] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
              <Gamepad2 className="w-4 h-4" />
              Desktop &amp; Local 2P Controls
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5">
              <li>
                <span className="font-mono-num text-amber-300">A / D</span> — Walk &amp; Hold to Sprint
              </li>
              <li>
                <span className="font-mono-num text-amber-300">W</span> Jump ·{' '}
                <span className="font-mono-num text-amber-300">C</span> Crouch ·{' '}
                <span className="font-mono-num text-amber-300">S</span> Block
              </li>
              <li>
                <span className="font-mono-num text-amber-300">F</span> Light Punch (tap twice for Combo)
              </li>
              <li>
                <span className="font-mono-num text-amber-300">G</span> Heavy Strike ·{' '}
                <span className="font-mono-num text-amber-300">H</span> Special ·{' '}
                <span className="font-mono-num text-amber-300">R</span> Super
              </li>
              <li className="text-slate-400 pt-1">
                Local 2P P2 Keys: Arrows + J / K / L / U
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0E1221] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <Shield className="w-4 h-4" />
              Combat Mechanics &amp; Economy
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5">
              <li>
                <span className="font-bold text-white">Perfect Block:</span> Press Block right before impact for zero chip damage + stagger + bonus Super.
              </li>
              <li>
                <span className="font-bold text-white">Mobile Touch:</span> Virtual joystick (drag up to jump) + multi-touch Punch/Heavy/Block/Special/Super buttons.
              </li>
              <li>
                <span className="font-bold text-white">Match Payouts:</span> +{COIN_REWARDS.MATCH_VICTORY} Victory · +{COIN_REWARDS.MATCH_DEFEAT} Defeat · +{COIN_REWARDS.TOURNAMENT_VICTORY} Tournament Bonus.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
