import React from 'react';
import { Trophy, Swords, Eye, FastForward, ArrowLeft } from 'lucide-react';
import { getFighterProfile } from '../game/roster';
import type { PartyId, TournamentMatch, TournamentState } from '../game/types';
import { FighterAvatar } from './FighterAvatar';

interface TournamentBracketViewProps {
  tournament: TournamentState;
  onPlayMatch: (matchIndex: number, watchAI: boolean) => void;
  onSimulateMatch: (matchIndex: number) => void;
  onRestartTournament: () => void;
  onBack: () => void;
}

export const TournamentBracketView: React.FC<TournamentBracketViewProps> = ({
  tournament,
  onPlayMatch,
  onSimulateMatch,
  onRestartTournament,
  onBack,
}) => {
  const semiA = tournament.matches[0];
  const semiB = tournament.matches[1];
  const finale = tournament.matches[2];
  const currentMatch = tournament.matches[tournament.currentMatchIndex];
  const champion = tournament.championId
    ? getFighterProfile(tournament.championId)
    : null;

  const renderMatchCard = (m: TournamentMatch, idx: number) => {
    const p1 = m.p1Id ? getFighterProfile(m.p1Id) : null;
    const p2 = m.p2Id ? getFighterProfile(m.p2Id) : null;
    const isActive = idx === tournament.currentMatchIndex && !tournament.championId;
    const isDone = m.winnerId !== null;

    return (
      <div
        key={m.id}
        className={`rounded-xl border p-4 transition-colors ${
          isActive
            ? 'border-amber-400 bg-[#1A203A] shadow-lg'
            : isDone
            ? 'border-slate-700/70 bg-[#13172B]'
            : 'border-slate-800 bg-[#101425] opacity-80'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-3 text-xs text-slate-400">
          <span className="font-semibold text-amber-400">{m.roundLabel}</span>
          <span>
            {isDone
              ? `Winner: ${getFighterProfile(m.winnerId as PartyId).partyShort}`
              : isActive
              ? m.isPlayerInvolved
                ? 'Your Turn to Fight'
                : 'CPU vs CPU Showdown'
              : 'Waiting'}
          </span>
        </div>

        <div className="space-y-2">
          {[p1, p2].map((fighter, slotIdx) => {
            const isWinner = fighter && m.winnerId === fighter.id;
            const isEliminated = fighter && m.winnerId && m.winnerId !== fighter.id;
            const isPlayer = fighter && fighter.id === tournament.playerPartyId;
            return (
              <div
                key={slotIdx}
                className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border ${
                  isWinner
                    ? 'border-emerald-500/60 bg-emerald-500/10'
                    : isEliminated
                    ? 'border-slate-800 bg-slate-900/50 opacity-50'
                    : 'border-slate-800 bg-[#0D101E]'
                }`}
              >
                {fighter ? (
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FighterAvatar partyId={fighter.id} size={36} />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {fighter.fighterName}
                        {isPlayer && (
                          <span className="ml-1.5 text-xs font-semibold text-amber-400">
                            (YOU)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {fighter.partyName}
                      </div>
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-slate-500 py-2">
                    Winner of Previous 1v1
                  </span>
                )}

                {isWinner && (
                  <span className="text-xs font-bold text-emerald-400 shrink-0">
                    ADVANCES
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {isActive && m.p1Id && m.p2Id && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {m.isPlayerInvolved ? (
              <button
                onClick={() => onPlayMatch(idx, false)}
                className="flex-1 min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Swords className="w-4 h-4" />
                Fight 1v1 Now
              </button>
            ) : (
              <>
                <button
                  onClick={() => onPlayMatch(idx, true)}
                  className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-4 h-4" />
                  Watch Live 1v1
                </button>
                <button
                  onClick={() => onSimulateMatch(idx)}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FastForward className="w-4 h-4" />
                  Quick Sim
                </button>
              </>
            )}
          </div>
        )}
      </div>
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
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 pb-3 border-b border-slate-800">
        <button
          onClick={onBack}
          className="min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Menu
        </button>

        <div className="order-last w-full text-left sm:order-none sm:w-auto sm:flex-1 sm:text-center min-w-0">
          <h1 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-white truncate">
            Chunav Dangal Knockout Bracket
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 truncate">
            Semi-Final 1v1 Showdowns leading to the Sansad Trophy Grand Finale
          </p>
        </div>

        <button
          onClick={onRestartTournament}
          className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          New Bracket
        </button>
      </div>

      {/* Bracket Grid */}
      <div className="max-w-6xl w-full mx-auto flex-1 py-3 sm:py-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4 lg:gap-6 items-center">
        {/* Semi-Finals Column */}
        <div className="space-y-3 sm:space-y-4">
          {renderMatchCard(semiA, 0)}
          {renderMatchCard(semiB, 1)}
        </div>

        {/* Grand Finale Column */}
        <div>{renderMatchCard(finale, 2)}</div>

        {/* Sansad Trophy / Champion Panel */}
        <div className="rounded-2xl border border-slate-800 bg-[#12162A] p-4 sm:p-5 text-center flex flex-col items-center justify-center min-h-[200px] sm:min-h-[240px]">
          {champion ? (
            <>
              <Trophy className="w-9 h-9 text-amber-400 mb-2.5" />
              <div className="text-xs font-semibold text-amber-400 mb-1.5">
                PARLIAMENT CHAMPION
              </div>
              <FighterAvatar partyId={champion.id} size={84} className="sm:w-[96px] sm:h-[96px] mb-2.5" />
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                {champion.fighterName}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {champion.partyName} · {champion.crazyTitle}
              </p>
              <button
                onClick={onRestartTournament}
                className="mt-4 min-h-[44px] px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition-colors cursor-pointer"
              >
                Play New Tournament
              </button>
            </>
          ) : (
            <>
              <Trophy className="w-9 h-9 text-slate-600 mb-2.5" />
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-200">
                Sansad Championship Trophy
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-1.5 max-w-xs">
                {currentMatch
                  ? `Next up: ${currentMatch.roundLabel} — winners of both 1v1 bouts clash in the Grand Finale.`
                  : 'Complete both 1v1 bouts to crown the ultimate party champion.'}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto text-center text-xs text-slate-500 pt-1">
        Best of 3 Rounds per 1v1 Match · Super Meter carries over between rounds
      </div>
    </div>
  );
};
