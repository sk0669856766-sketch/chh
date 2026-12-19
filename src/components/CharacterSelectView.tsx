import React from 'react';
import { ArrowLeft, Palette, Swords, Volume2, Sparkles } from 'lucide-react';
import { soundEngine } from '../game/audio';
import type { PlayerProfileState } from '../game/progressionTypes';
import { FIGHTER_ROSTER, getFighterProfile } from '../game/roster';
import { STAGES } from '../game/stages';
import type { AIDifficulty, PartyId, PlayMode, StageId } from '../game/types';
import { FighterAvatar } from './FighterAvatar';
import { FighterPreviewCanvas } from './FighterPreviewCanvas';

interface CharacterSelectViewProps {
  mode: PlayMode;
  p1Id: PartyId;
  p2Id: PartyId;
  stageId: StageId;
  difficulty: AIDifficulty;
  profile?: PlayerProfileState;
  onSelectP1: (id: PartyId) => void;
  onSelectP2: (id: PartyId) => void;
  onSelectStage: (id: StageId) => void;
  onSelectDifficulty: (d: AIDifficulty) => void;
  onOpenCustomize?: (fighterId: PartyId) => void;
  onStart: () => void;
  onBack: () => void;
}

export const CharacterSelectView: React.FC<CharacterSelectViewProps> = ({
  mode,
  p1Id,
  p2Id,
  stageId,
  difficulty,
  profile,
  onSelectP1,
  onSelectP2,
  onSelectStage,
  onSelectDifficulty,
  onOpenCustomize,
  onStart,
  onBack,
}) => {
  const [selectingSlot, setSelectingSlot] = React.useState<1 | 2>(1);
  const p1 = getFighterProfile(p1Id);
  const p2 = getFighterProfile(p2Id);
  const p1Custom = profile?.equippedByFighter[p1.id];
  const p1CustomCount = p1Custom ? Object.values(p1Custom).filter(Boolean).length : 0;

  const handleCardClick = (id: PartyId) => {
    if (mode === 'TOURNAMENT') {
      onSelectP1(id);
      return;
    }
    if (selectingSlot === 1) {
      onSelectP1(id);
    } else {
      onSelectP2(id);
    }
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
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 pb-3 sm:pb-4 border-b border-slate-800">
        <button
          onClick={onBack}
          className="min-h-[44px] flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="order-last w-full text-left sm:order-none sm:w-auto sm:flex-1 sm:text-center min-w-0">
          <h1 className="font-display text-lg sm:text-xl md:text-2xl font-extrabold text-white truncate">
            {mode === 'TOURNAMENT'
              ? 'Select Your Party for Tournament'
              : mode === 'LOCAL_2P'
              ? 'Local 2-Player Party Select'
              : '1v1 Quick Duel Setup'}
          </h1>
          <p className="text-xs text-slate-400 truncate">
            {mode === 'TOURNAMENT'
              ? 'Pick your fighter — rivals await in the 1v1 bracket'
              : 'Choose fighters, arena stage, and difficulty'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onStart}
            className="min-h-[44px] flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Swords className="w-4 h-4" />
            {mode === 'TOURNAMENT' ? 'Build Bracket' : 'Start 1v1'}
          </button>
        </div>
      </div>

      {/* Main Content (2-column 16:9 widescreen layout on landscape phones & desktop) */}
      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 py-3 sm:py-4 items-start">
        {/* Roster Grid */}
        <div className="sm:col-span-7 space-y-3 sm:space-y-4">
          {mode !== 'TOURNAMENT' && (
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                <button
                  onClick={() => setSelectingSlot(1)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                    selectingSlot === 1
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Picking: P1
                </button>
                <button
                  onClick={() => setSelectingSlot(2)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                    selectingSlot === 2
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Picking: {mode === 'LOCAL_2P' ? 'P2' : 'CPU'}
                </button>
              </div>

              {mode === 'VERSUS_AI' && (
                <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                  {(['easy', 'normal', 'pro'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => onSelectDifficulty(lvl)}
                      className={`min-h-[38px] px-2.5 py-1 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                        difficulty === lvl
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            {FIGHTER_ROSTER.map((fighter) => {
              const isP1 = p1Id === fighter.id;
              const isP2 = mode !== 'TOURNAMENT' && p2Id === fighter.id;

              return (
                <button
                  key={fighter.id}
                  onClick={() => handleCardClick(fighter.id)}
                  className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    isP1
                      ? 'border-amber-400 bg-amber-500/10'
                      : isP2
                      ? 'border-sky-400 bg-sky-500/10'
                      : 'border-slate-800 bg-[#121629] hover:border-slate-600'
                  }`}
                >
                  <FighterAvatar partyId={fighter.id} size={60} className="sm:w-[68px] sm:h-[68px] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-extrabold text-white truncate">
                        {fighter.fighterName}
                      </span>
                      {(isP1 || isP2) && (
                        <span
                          className={`text-[11px] font-bold shrink-0 ${
                            isP1 ? 'text-amber-400' : 'text-sky-400'
                          }`}
                        >
                          {isP1 && isP2 ? 'P1 & P2' : isP1 ? 'P1' : 'P2'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-amber-300 truncate">
                      {fighter.partyName}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 truncate">
                      {fighter.crazyTitle}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2.5 font-mono-num text-[11px] text-slate-300">
                      <span>PWR {fighter.stats.power}</span>
                      <span>SPD {fighter.stats.speed}</span>
                      <span>DEF {fighter.stats.defense}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Preview & Stage Selector */}
        <div className="sm:col-span-5 space-y-3.5 sm:space-y-4">
          {/* Active Matchup Card */}
          <div className="rounded-2xl border border-slate-800 bg-[#121629] p-4 sm:p-5 space-y-3.5">
            <FighterPreviewCanvas
              partyId={p1.id}
              customization={p1Custom}
              className="h-[185px] sm:h-[210px] w-full"
            />

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <FighterAvatar partyId={p1.id} size={48} className="sm:w-12 sm:h-12" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-amber-400">
                    PLAYER 1{p1CustomCount > 0 ? ` · ${p1CustomCount} Customized` : ''}
                  </div>
                  <div className="font-display text-sm sm:text-base font-extrabold text-white truncate">
                    {p1.fighterName}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {p1.partyName}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onOpenCustomize && (
                  <button
                    onClick={() => onOpenCustomize(p1.id)}
                    className="min-h-[40px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-sky-300 cursor-pointer whitespace-nowrap"
                    title="Customize Player 1 Appearance"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">Customize</span>
                  </button>
                )}
                <button
                  onClick={() => void soundEngine.unlock().then(() => soundEngine.playSpecialForParty(p1.id))}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-orange-400 cursor-pointer"
                  title="Test Special Sound"
                  aria-label="Test Player 1 Special Sound"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
                <button
                  onClick={() => void soundEngine.unlock().then(() => soundEngine.playVictoryForParty(p1.id))}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 cursor-pointer"
                  title="Test Victory Sound"
                  aria-label="Test Player 1 Victory Sound"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-xs text-slate-300 space-y-1 border-t border-slate-800 pt-3">
              <div>
                <span className="text-slate-400">Special (H):</span> {p1.moves.special}
              </div>
              <div>
                <span className="text-slate-400">Super Finisher (R):</span> {p1.moves.superMove}
              </div>
            </div>

            {mode !== 'TOURNAMENT' && (
              <div className="flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <div className="flex items-center gap-3 min-w-0">
                  <FighterAvatar partyId={p2.id} size={56} className="sm:w-16 sm:h-16" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-sky-400">
                      {mode === 'LOCAL_2P' ? 'PLAYER 2' : 'OPPONENT'}
                    </div>
                    <div className="font-display text-sm sm:text-base font-extrabold text-white truncate">
                      {p2.fighterName}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {p2.partyName}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => void soundEngine.unlock().then(() => soundEngine.playSpecialForParty(p2.id))}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-orange-400 cursor-pointer"
                    title="Test Special Dialogue"
                    aria-label="Test Player 2 Special Dialogue"
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => void soundEngine.unlock().then(() => soundEngine.playVictoryForParty(p2.id))}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 cursor-pointer"
                    title="Test Victory Sound"
                    aria-label="Test Player 2 Victory Sound"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Stage Selector */}
          {mode !== 'TOURNAMENT' && (
            <div className="rounded-2xl border border-slate-800 bg-[#121629] p-4 sm:p-5">
              <div className="text-xs font-bold text-slate-300 mb-3">
                Select Battle Stage
              </div>
              <div className="grid grid-cols-3 gap-2">
                {STAGES.map((st) => (
                  <button
                    key={st.id}
                    onClick={() => onSelectStage(st.id)}
                    className={`rounded-xl border overflow-hidden text-left transition-colors cursor-pointer ${
                      stageId === st.id
                        ? 'border-amber-400 ring-1 ring-amber-400'
                        : 'border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <img
                      src={st.imageUrl}
                      alt={st.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-14 sm:h-16 object-cover"
                    />
                    <div className="p-1.5 sm:p-2 bg-[#0E1221]">
                      <div className="text-[11px] sm:text-xs font-bold text-white truncate">
                        {st.name}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {st.subtitle}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mobile Convenience Start CTA at bottom of scroll */}
          <button
            onClick={onStart}
            className="sm:hidden w-full min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            {mode === 'TOURNAMENT' ? 'Build Bracket' : 'Start 1v1 Fight'}
          </button>
        </div>
      </div>
    </div>
  );
};
