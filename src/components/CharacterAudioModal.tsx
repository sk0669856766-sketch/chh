import React, { useEffect, useState } from 'react';
import {
  X,
  Upload,
  Play,
  RotateCcw,
  Volume2,
  Sparkles,
  Trophy,
  Square,
  Zap,
  Shield,
  Flame,
  Bell,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { FIGHTER_ROSTER } from '../game/roster';
import type {
  SoundSlotId,
  SpecialSoundSlotId,
  VictorySoundSlotId,
} from '../game/types';
import { FighterAvatar } from './FighterAvatar';

interface CharacterAudioModalProps {
  open: boolean;
  onClose: () => void;
}

interface SlotRowProps {
  slotId: SoundSlotId;
  label: string;
  sublabel: string;
  accentClass: string;
  icon: React.ReactNode;
  revision: number;
  onUpdated: () => void;
}

const COMBAT_SFX_SLOTS: Array<{
  slotId: SoundSlotId;
  label: string;
  sublabel: string;
  accentClass: string;
  icon: React.ReactNode;
}> = [
  {
    slotId: 'light_hit',
    label: 'Light Punch / Hit',
    sublabel: 'Plays on fast jab & light hit impact (F)',
    accentClass: 'text-sky-400',
    icon: <Zap className="w-4 h-4" />,
  },
  {
    slotId: 'heavy_hit',
    label: 'Heavy Strike / Smash',
    sublabel: 'Plays on heavy attack & slam impact (G)',
    accentClass: 'text-orange-400',
    icon: <Flame className="w-4 h-4" />,
  },
  {
    slotId: 'block',
    label: 'Block / Parry Deflect',
    sublabel: 'Plays when blocking or landing a Perfect Block (S)',
    accentClass: 'text-cyan-400',
    icon: <Shield className="w-4 h-4" />,
  },
  {
    slotId: 'special',
    label: 'Default Special Blast',
    sublabel: 'Fallback sound when fighter has no custom Special clip (H)',
    accentClass: 'text-amber-400',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    slotId: 'super_finisher',
    label: 'Super Move Finisher',
    sublabel: 'Plays on 100% Super gauge activation (R)',
    accentClass: 'text-rose-400',
    icon: <Flame className="w-4 h-4" />,
  },
  {
    slotId: 'jump_dash',
    label: 'Jump / Air Dash',
    sublabel: 'Plays on fighter jump & dodge hop (W)',
    accentClass: 'text-emerald-400',
    icon: <Zap className="w-4 h-4" />,
  },
  {
    slotId: 'round_bell',
    label: 'Round Start Bell',
    sublabel: 'Plays at Round 1/2/3 start & Splash screen',
    accentClass: 'text-amber-300',
    icon: <Bell className="w-4 h-4" />,
  },
  {
    slotId: 'ko_impact',
    label: 'K.O. Knockout Impact',
    sublabel: 'Plays on round knockout hit',
    accentClass: 'text-rose-500',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    slotId: 'victory',
    label: 'Default Victory Fanfare',
    sublabel: 'Fallback sound when winner has no custom Victory clip',
    accentClass: 'text-yellow-400',
    icon: <Trophy className="w-4 h-4" />,
  },
];

const AudioSlotControl: React.FC<SlotRowProps> = ({
  slotId,
  label,
  sublabel,
  accentClass,
  icon,
  revision,
  onUpdated,
}) => {
  void revision;
  const info = soundEngine.getSlotInfo(slotId);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setErrMsg(null);
    try {
      await soundEngine.unlock();
      await soundEngine.setCustomSound(slotId, file);
      onUpdated();
    } catch {
      setErrMsg('Audio file save karne mein dikkat aayi');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl bg-[#0D1120] border border-slate-800 p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className={accentClass}>{icon}</span>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">{label}</div>
            <div className="text-[11px] text-slate-400 truncate">{sublabel}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              void soundEngine.unlock().then(() => soundEngine.playSlot(slotId));
            }}
            className="min-h-[38px] flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-semibold cursor-pointer"
            title="Test Sound"
          >
            <Play className="w-3 h-3" />
            Test
          </button>

          <label className="min-h-[38px] flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer">
            <Upload className="w-3 h-3" />
            {busy ? 'Saving...' : info.hasCustom ? 'Change' : 'Upload'}
            <input
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.m4a"
              onChange={(e) => void handleUpload(e)}
              className="hidden"
            />
          </label>

          {info.hasCustom && (
            <button
              type="button"
              onClick={() => {
                void soundEngine.clearCustomSound(slotId).then(onUpdated);
              }}
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 cursor-pointer"
              title="Reset to Built-in Sound"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
        <span className="text-[11px] text-slate-400 truncate">
          {errMsg ? (
            <span className="text-rose-400 font-medium">{errMsg}</span>
          ) : info.hasCustom ? (
            <span className="text-emerald-400 font-medium">
              Custom: {info.fileName}
            </span>
          ) : (
            <span className="text-amber-300/80">
              Empty (Built-in sound active)
            </span>
          )}
        </span>

        {info.hasCustom && (
          <div className="flex items-center gap-2 shrink-0">
            <Volume2 className="w-3 h-3 text-slate-400" />
            <input
              type="range"
              min={0.2}
              max={1.5}
              step={0.05}
              value={info.volume}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                void soundEngine.setSlotVolume(slotId, v).then(onUpdated);
              }}
              className="w-20 accent-amber-400 cursor-pointer"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export const CharacterAudioModal: React.FC<CharacterAudioModalProps> = ({
  open,
  onClose,
}) => {
  const [revision, setRevision] = useState(0);
  const [filter, setFilter] = useState<'all' | 'new' | 'missing' | 'sfx'>('all');

  useEffect(() => {
    if (!open) return;
    void soundEngine.init().then(() => setRevision((r) => r + 1));
  }, [open]);

  if (!open) return null;

  const newIds = new Set(['pangu', 'doublefire', 'tattiman', 'sukhaman']);
  const missingFighters = FIGHTER_ROSTER.filter((f) => {
    const hasSp = soundEngine.hasCustomSlot(`special_${f.id}` as SpecialSoundSlotId);
    const hasVic = soundEngine.hasCustomSlot(`victory_${f.id}` as VictorySoundSlotId);
    return !hasSp || !hasVic;
  });

  const uploadedFighterSlots = FIGHTER_ROSTER.reduce((sum, f) => {
    return (
      sum +
      (soundEngine.hasCustomSlot(`special_${f.id}` as SpecialSoundSlotId) ? 1 : 0) +
      (soundEngine.hasCustomSlot(`victory_${f.id}` as VictorySoundSlotId) ? 1 : 0)
    );
  }, 0);
  const uploadedSfxSlots = COMBAT_SFX_SLOTS.filter((s) =>
    soundEngine.hasCustomSlot(s.slotId)
  ).length;

  const fighters =
    filter === 'new'
      ? FIGHTER_ROSTER.filter((f) => newIds.has(f.id))
      : filter === 'missing'
      ? missingFighters
      : FIGHTER_ROSTER;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060811]/88 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Character Audio and Sound Effects Studio"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-2xl border border-slate-700 bg-[#121629] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5 sm:py-4 border-b border-slate-800 bg-[#0E1222]">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base sm:text-lg md:text-xl font-extrabold text-white truncate">
              Character Audio &amp; Sound FX Studio
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate">
              {uploadedFighterSlots}/20 Fighter Victory &amp; Special clips · {uploadedSfxSlots}/{COMBAT_SFX_SLOTS.length} Combat SFX active (auto-saved)
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => soundEngine.stopAllCustomVoices()}
              className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              Stop Audio
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Close Audio Modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-800/80 flex flex-wrap items-center gap-2 bg-[#101425]">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              filter === 'all'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            All 10 Fighters
          </button>
          <button
            type="button"
            onClick={() => setFilter('new')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              filter === 'new'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            New Fighters (4)
          </button>
          <button
            type="button"
            onClick={() => setFilter('missing')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              filter === 'missing'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Remaining Missing ({missingFighters.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('sfx')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              filter === 'sfx'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Combat &amp; Arena SFX ({COMBAT_SFX_SLOTS.length})
          </button>
        </div>

        {/* Scrollable Content */}
        {filter === 'sfx' ? (
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
            {COMBAT_SFX_SLOTS.map((slot) => (
              <AudioSlotControl
                key={slot.slotId}
                slotId={slot.slotId}
                label={slot.label}
                sublabel={slot.sublabel}
                accentClass={slot.accentClass}
                icon={slot.icon}
                revision={revision}
                onUpdated={() => setRevision((r) => r + 1)}
              />
            ))}
          </div>
        ) : fighters.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <Trophy className="w-10 h-10 text-emerald-400 mb-2" />
            <div className="font-display text-base font-extrabold text-white">
              All 10 Fighters Have Both Special &amp; Victory Sounds!
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Switch to All 10 Fighters or Combat &amp; Arena SFX to edit or replace any sound.
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {fighters.map((fighter) => {
              const specialSlot = `special_${fighter.id}` as SpecialSoundSlotId;
              const victorySlot = `victory_${fighter.id}` as VictorySoundSlotId;

              return (
                <div
                  key={fighter.id}
                  className="rounded-2xl border border-slate-800 bg-[#161B31] p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center gap-3">
                    <FighterAvatar partyId={fighter.id} size={52} />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm font-extrabold text-white truncate">
                        {fighter.fighterName}
                      </div>
                      <div className="text-xs text-amber-300 font-semibold truncate">
                        {fighter.partyName} ({fighter.partyShort})
                      </div>
                    </div>
                  </div>

                  <AudioSlotControl
                    slotId={specialSlot}
                    label="Special Attack Dialogue"
                    sublabel={`Plays on "${fighter.moves.special}" (H)`}
                    accentClass="text-orange-400"
                    icon={<Sparkles className="w-4 h-4" />}
                    revision={revision}
                    onUpdated={() => setRevision((r) => r + 1)}
                  />

                  <AudioSlotControl
                    slotId={victorySlot}
                    label="Victory Sound"
                    sublabel={`Plays when ${fighter.fighterName} wins`}
                    accentClass="text-amber-400"
                    icon={<Trophy className="w-4 h-4" />}
                    revision={revision}
                    onUpdated={() => setRevision((r) => r + 1)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
