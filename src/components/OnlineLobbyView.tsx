import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Check,
  RefreshCw,
  Swords,
  Globe,
  Users,
} from 'lucide-react';
import { FIGHTER_ROSTER, getFighterProfile } from '../game/roster';
import { STAGES } from '../game/stages';
import type {
  PartyId,
  RoomSnapshot,
  StageId,
} from '../game/types';
import { FighterAvatar } from './FighterAvatar';

interface OnlineLobbyViewProps {
  connected: boolean;
  room: RoomSnapshot | null;
  playerId: string | null;
  mySlot: 1 | 2 | null;
  error: string | null;
  initialJoinCode?: string;
  defaultPlayerName?: string;
  onCreateRoom: (playerName: string, roomName: string, fighterId: PartyId, stageId: StageId) => void;
  onJoinRoom: (roomCode: string, playerName: string, fighterId: PartyId) => void;
  onSelectFighter: (fighterId: PartyId) => void;
  onSelectStage: (stageId: StageId) => void;
  onSetReady: (ready: boolean) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onBack: () => void;
}

export const OnlineLobbyView: React.FC<OnlineLobbyViewProps> = ({
  connected,
  room,
  playerId,
  mySlot,
  error,
  initialJoinCode = '',
  defaultPlayerName,
  onCreateRoom,
  onJoinRoom,
  onSelectFighter,
  onSelectStage,
  onSetReady,
  onStartMatch,
  onLeaveRoom,
  onBack,
}) => {
  const [playerName, setPlayerName] = useState(defaultPlayerName || 'Neta Player');
  const [roomName, setRoomName] = useState('Sansad Localhost Arena');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [defaultFighter, setDefaultFighter] = useState<PartyId>('bjp');
  const [defaultStage, setDefaultStage] = useState<StageId>('sansad');
  const [openRooms, setOpenRooms] = useState<RoomSnapshot[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchOpenRooms = async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = (await res.json()) as { rooms: RoomSnapshot[] };
        setOpenRooms(data.rooms || []);
      }
    } catch {
      // Ignore fetch failure
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    if (!room) {
      void fetchOpenRooms();
    }
  }, [room]);

  const copyInviteLink = async () => {
    if (!room) return;
    const url = `${window.location.origin}?room=${room.roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some contexts
    }
  };

  const me = room?.players.find((p) => p.playerId === playerId) || null;
  const bothReady =
    room && room.players.length === 2 && room.players.every((p) => p.ready);

  if (room && me) {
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
        <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 pb-3 sm:pb-4 border-b border-slate-800">
          <button
            onClick={onLeaveRoom}
            className="min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Leave Room
          </button>

          <div className="order-last w-full text-left sm:order-none sm:w-auto sm:flex-1 sm:text-center min-w-0">
            <div className="text-xs font-semibold text-amber-400">
              ROOM CODE: <span className="font-mono-num text-base text-white ml-1">{room.roomCode}</span>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">
              {room.roomName}
            </h1>
          </div>

          <button
            onClick={() => void copyInviteLink()}
            className="min-h-[44px] flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-amber-400" />}
            {copied ? 'Link Copied' : 'Copy Invite Link'}
          </button>
        </div>

        {/* Main Room Content */}
        <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-5 py-3 sm:py-4">
          {/* Left: Players & Match Controls */}
          <div className="sm:col-span-5 flex flex-col gap-3.5">
            <div className="rounded-xl border border-slate-800 bg-[#121629] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>1v1 Matchup Slots</span>
                <span>{room.players.length} / 2 Connected</span>
              </div>

              {[1, 2].map((slotNum) => {
                const p = room.players.find((x) => x.slot === slotNum);
                const profile = p ? getFighterProfile(p.fighterId) : null;
                return (
                  <div
                    key={slotNum}
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                      p
                        ? p.ready
                          ? 'border-emerald-500/60 bg-emerald-500/10'
                          : 'border-slate-700 bg-[#171C33]'
                        : 'border-dashed border-slate-800 bg-[#0E1221]'
                    }`}
                  >
                    {p && profile ? (
                      <>
                        <div className="flex items-center gap-3 min-w-0">
                          <FighterAvatar partyId={p.fighterId} size={52} />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white truncate">
                              P{slotNum}: {p.name}{' '}
                              {p.playerId === playerId && (
                                <span className="text-amber-400 text-xs">(You)</span>
                              )}
                            </div>
                            <div className="text-xs text-slate-300 truncate">
                              {profile.fighterName} · {profile.partyShort}
                              {p.customization &&
                                Object.values(p.customization).some(Boolean) && (
                                  <span className="text-amber-300"> · Custom Loadout</span>
                                )}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-bold shrink-0 ${
                            p.ready ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          {p.ready ? 'READY' : 'SELECTING'}
                        </span>
                      </>
                    ) : (
                      <div className="py-3 text-sm text-slate-500 w-full text-center">
                        Waiting for Player 2 to join Room {room.roomCode}...
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Stage Selector (Host) */}
            <div className="rounded-xl border border-slate-800 bg-[#121629] p-4">
              <div className="text-xs font-semibold text-slate-400 mb-2.5">
                Arena Stage {mySlot !== 1 && '(Host Picks)'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {STAGES.map((st) => (
                  <button
                    key={st.id}
                    disabled={mySlot !== 1}
                    onClick={() => onSelectStage(st.id)}
                    className={`p-2 rounded-lg border text-left transition-colors ${
                      room.stageId === st.id
                        ? 'border-amber-400 bg-amber-500/15 text-white'
                        : 'border-slate-800 bg-[#0E1221] text-slate-400 hover:text-white'
                    } ${mySlot === 1 ? 'cursor-pointer' : 'cursor-default opacity-80'}`}
                  >
                    <div className="text-xs font-bold truncate">{st.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {st.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Ready / Start CTA */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => onSetReady(!me.ready)}
                className={`flex-1 min-h-[44px] py-3 px-4 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                  me.ready
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                {me.ready ? 'Cancel Ready' : 'Lock In Fighter (Ready)'}
              </button>

              {mySlot === 1 && (
                <button
                  disabled={!bothReady}
                  onClick={onStartMatch}
                  className={`flex-1 min-h-[44px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm transition-colors ${
                    bothReady
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Swords className="w-4 h-4" />
                  Start 1v1 Match
                </button>
              )}
            </div>

            <div className="text-xs text-slate-400">
              Share Room Code <span className="font-mono-num text-amber-300">{room.roomCode}</span> or open the invite link in another browser tab on localhost or online to play 1v1!
            </div>
          </div>

          {/* Right: Pick Your Fighter */}
          <div className="sm:col-span-7 rounded-xl border border-slate-800 bg-[#121629] p-4 sm:p-5">
            <h2 className="font-display text-lg font-bold text-white mb-3">
              Choose Your Party Fighter
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FIGHTER_ROSTER.map((fighter) => {
                const selected = me.fighterId === fighter.id;
                return (
                  <button
                    key={fighter.id}
                    onClick={() => onSelectFighter(fighter.id)}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-amber-400 bg-amber-500/10'
                        : 'border-slate-800 bg-[#0E1221] hover:border-slate-600'
                    }`}
                  >
                    <FighterAvatar partyId={fighter.id} size={58} />
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-white truncate">
                        {fighter.fighterName}
                      </div>
                      <div className="text-xs text-amber-300 truncate">
                        {fighter.partyName}
                      </div>
                      <div className="text-xs text-slate-400 mt-1 truncate">
                        Special: {fighter.moves.special}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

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
      <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 pb-3 sm:pb-4 border-b border-slate-800">
        <button
          onClick={onBack}
          className="min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Menu
        </button>

        <div className="order-last w-full text-left sm:order-none sm:w-auto sm:flex-1 sm:text-center min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white truncate">
            Online &amp; Localhost 1v1 Arena
          </h1>
          <p className="text-xs text-slate-400 truncate">
            Host a live WebSocket room on localhost or share the link online
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 whitespace-nowrap">
          <Globe className={`w-4 h-4 ${connected ? 'text-emerald-400' : 'text-amber-400'}`} />
          <span>{connected ? 'Server Connected' : 'Connecting...'}</span>
        </div>
      </div>

      {error && (
        <div className="max-w-5xl w-full mx-auto mt-4 px-4 py-2.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm">
          {error}
        </div>
      )}

      {/* Two-Column Host / Join Grid */}
      <div className="max-w-5xl w-full mx-auto flex-1 py-3 sm:py-5 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-stretch">
        {/* Host Room */}
        <div className="rounded-2xl border border-slate-800 bg-[#121629] p-4 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white mb-1">
              Host New 1v1 Room
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mb-4 sm:mb-5">
              Create a room code and invite a challenger on localhost or over the web.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Your Fighter Name Tag
                </label>
                <input
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={18}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#0B0E1A] border border-slate-700 text-base sm:text-sm text-white focus:outline-none focus:border-amber-400"
                  placeholder="Enter your name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Room Title
                </label>
                <input
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  maxLength={28}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#0B0E1A] border border-slate-700 text-base sm:text-sm text-white focus:outline-none focus:border-amber-400"
                  placeholder="Akhada Room Name"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Starting Party
                  </label>
                  <select
                    value={defaultFighter}
                    onChange={(e) => setDefaultFighter(e.target.value as PartyId)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-[#0B0E1A] border border-slate-700 text-base sm:text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    {FIGHTER_ROSTER.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.partyShort} · {f.fighterName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Arena Stage
                  </label>
                  <select
                    value={defaultStage}
                    onChange={(e) => setDefaultStage(e.target.value as StageId)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-[#0B0E1A] border border-slate-700 text-base sm:text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    {STAGES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <button
            disabled={!connected}
            onClick={() =>
              onCreateRoom(playerName, roomName, defaultFighter, defaultStage)
            }
            className="w-full min-h-[44px] py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
          >
            Create Room &amp; Get Code
          </button>
        </div>

        {/* Join Room / Open Rooms */}
        <div className="rounded-2xl border border-slate-800 bg-[#121629] p-4 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white mb-1">
              Join Existing Room
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mb-4">
              Enter a 4-character Room Code or click an open room below.
            </p>

            <div className="flex gap-2 mb-5">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="CODE (e.g. A7K2)"
                className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#0B0E1A] border border-slate-700 text-base sm:text-sm font-mono-num uppercase text-white focus:outline-none focus:border-amber-400"
              />
              <button
                disabled={!connected || joinCode.trim().length < 3}
                onClick={() => onJoinRoom(joinCode, playerName, defaultFighter)}
                className="min-h-[44px] px-4 sm:px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Join Room
              </button>
            </div>

            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-400" />
                Open Localhost / Online Rooms
              </span>
              <button
                onClick={() => void fetchOpenRooms()}
                className="min-h-[36px] flex items-center gap-1 text-xs text-slate-400 hover:text-white cursor-pointer px-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {openRooms.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
                  No open rooms waiting right now. Host one!
                </div>
              ) : (
                openRooms.map((r) => (
                  <div
                    key={r.roomCode}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-800 bg-[#0E1221]"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {r.roomName}
                      </div>
                      <div className="text-xs text-slate-400">
                        Code: <span className="font-mono-num text-amber-300">{r.roomCode}</span> · Host: {r.players[0]?.name}
                      </div>
                    </div>
                    <button
                      onClick={() => onJoinRoom(r.roomCode, playerName, defaultFighter)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
                    >
                      Join
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="text-xs text-slate-400 border-t border-slate-800 pt-3">
            Tip: Run locally at <span className="font-mono-num text-slate-200">{window.location.origin}</span> in two tabs or on two devices on the same network!
          </div>
        </div>
      </div>
    </div>
  );
};
