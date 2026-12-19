import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Swords,
  Trophy,
  Users,
  Globe,
  Volume2,
  VolumeX,
  ArrowRight,
  Play,
  ShoppingBag,
  Palette,
  Target,
  Coins,
  BookOpen,
  X,
} from 'lucide-react';
import { Arena3DView } from './components/Arena3DView';
import { CharacterCustomizationView } from './components/CharacterCustomizationView';
import { CharacterSelectView } from './components/CharacterSelectView';
import { FighterAvatar } from './components/FighterAvatar';
import { FighterStoreView } from './components/FighterStoreView';
import { MissionsView } from './components/MissionsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OnlineLobbyView } from './components/OnlineLobbyView';
import { PlayerProfileView } from './components/PlayerProfileView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TournamentBracketView } from './components/TournamentBracketView';
import { TutorialSettingsModal } from './components/TutorialSettingsModal';
import { soundEngine } from './game/audio';
import {
  claimMissionClient,
  equipCosmeticClient,
  initAndSyncProfile,
  loadLocalProfile,
  purchaseItemClient,
  recordMatchCompletionClient,
  resetFighterAppearanceClient,
  saveFighterAppearanceClient,
  saveLocalProfile,
  updateProfileSettingsClient,
} from './game/profileSync';
import type {
  EconomyRewardResult,
  PlayerProfileState,
} from './game/progressionTypes';
import { FIGHTER_ROSTER, getFighterProfile } from './game/roster';
import { TITLE_KEY_ART_URL } from './game/stages';
import type {
  AIDifficulty,
  ClientWsMessage,
  CombatEvent,
  GameScreen,
  InputState,
  MatchState,
  PartyId,
  PlayMode,
  RoomSnapshot,
  ServerWsMessage,
  StageId,
  TournamentState,
} from './game/types';

function buildTournamentBracket(playerPartyId: PartyId): TournamentState {
  const coreOrder: PartyId[] = ['bjp', 'congress', 'cockroach', 'jhadu', 'samosa', 'wifi'];
  const others = coreOrder.filter((id) => id !== playerPartyId);
  const r1 = others[0];
  const r2 = others[1];
  const r3 = others[2];

  return {
    tournamentId: `tour_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    playerPartyId,
    currentMatchIndex: 0,
    championId: null,
    matches: [
      {
        id: 'semi-a',
        roundLabel: 'Semi-Final 1 (1v1)',
        p1Id: playerPartyId,
        p2Id: r1,
        winnerId: null,
        stageId: 'sansad',
        isPlayerInvolved: true,
      },
      {
        id: 'semi-b',
        roundLabel: 'Semi-Final 2 (1v1)',
        p1Id: r2,
        p2Id: r3,
        winnerId: null,
        stageId: r2 === 'cockroach' || r3 === 'cockroach' ? 'bunker' : 'chowk',
        isPlayerInvolved: false,
      },
      {
        id: 'finale',
        roundLabel: 'Grand Finale (1v1)',
        p1Id: null,
        p2Id: null,
        winnerId: null,
        stageId: 'sansad',
        isPlayerInvolved: true,
      },
    ],
  };
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('INTRO_SPLASH');
  const [playMode, setPlayMode] = useState<PlayMode>('TOURNAMENT');
  const [p1Id, setP1Id] = useState<PartyId>('bjp');
  const [p2Id, setP2Id] = useState<PartyId>('congress');
  const [stageId, setStageId] = useState<StageId>('sansad');
  const [difficulty, setDifficulty] = useState<AIDifficulty>('normal');
  const [watchAI, setWatchAI] = useState(false);

  const [profile, setProfile] = useState<PlayerProfileState>(() => loadLocalProfile());
  const [dailyBanner, setDailyBanner] = useState<string | null>(null);
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [lastReward, setLastReward] = useState<EconomyRewardResult | null>(null);
  const [customizeReturnScreen, setCustomizeReturnScreen] =
    useState<GameScreen>('TITLE_MENU');

  const [tournament, setTournament] = useState<TournamentState>(() =>
    buildTournamentBracket('bjp')
  );
  const [activeTournamentMatchIdx, setActiveTournamentMatchIdx] = useState<number>(0);

  const [muted, setMuted] = useState(false);

  // Online / Localhost WebSocket state
  const wsRef = useRef<WebSocket | null>(null);
  const onlineStateRef = useRef<MatchState | null>(null);
  const onlineEventsRef = useRef<CombatEvent[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineRoom, setOnlineRoom] = useState<RoomSnapshot | null>(null);
  const [onlinePlayerId, setOnlinePlayerId] = useState<string | null>(null);
  const [onlineSlot, setOnlineSlot] = useState<1 | 2 | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [isTouchDevice] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 960
    );
  });

  const profileIdRef = useRef(profile.profileId);
  profileIdRef.current = profile.profileId;

  // Initialize and sync persistent Player Profile + Daily Login bonus
  useEffect(() => {
    let active = true;
    void initAndSyncProfile().then(({ profile: synced, dailyLoginResult }) => {
      if (!active) return;
      setProfile(synced);
      if (dailyLoginResult?.granted) {
        setDailyBanner(
          `Daily Login Bonus: +${dailyLoginResult.coinsAwarded} Fighter Coins · +${dailyLoginResult.xpAwarded} XP`
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const enterWidescreenLandscape = useCallback(async () => {
    soundEngine.unlockSync();
    void soundEngine.unlock();
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen restriction on unsupported browsers (e.g. iOS Safari)
    }
    try {
      const orient = window.screen.orientation as {
        lock?: (mode: string) => Promise<void>;
      };
      await orient?.lock?.('landscape');
    } catch {
      // Ignore orientation lock restriction when fullscreen unavailable
    }
  }, []);

  useEffect(() => {
    void soundEngine.init();
    try {
      const orient = window.screen.orientation as {
        lock?: (mode: string) => Promise<void>;
      };
      void orient?.lock?.('landscape')?.catch?.(() => {});
    } catch {
      // Ignore until first user tap
    }

    const unlockAudio = () => {
      soundEngine.unlockSync();
      void soundEngine.unlock();
    };
    const onVisChange = () => {
      if (document.visibilityState === 'visible') {
        unlockAudio();
      }
    };
    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'touchstart',
      'touchend',
      'click',
      'keydown',
    ];
    for (const ev of events) {
      window.addEventListener(ev, unlockAudio, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      for (const ev of events) {
        window.removeEventListener(ev, unlockAudio, { capture: true });
      }
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setInviteCode(roomParam.toUpperCase());
      setPlayMode('ONLINE');
    }
  }, []);

  const handleStartFromSplash = useCallback(() => {
    soundEngine.unlockSync();
    void soundEngine.playSlot('round_bell');
    if (isTouchDevice) {
      void enterWidescreenLandscape();
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('room')) {
      setScreen('ONLINE_LOBBY');
    } else {
      setScreen('TITLE_MENU');
    }
  }, [enterWidescreenLandscape, isTouchDevice]);

  useEffect(() => {
    if (screen !== 'INTRO_SPLASH') return;

    const timer = !isTouchDevice
      ? setTimeout(() => {
          const params = new URLSearchParams(window.location.search);
          setScreen(params.get('room') ? 'ONLINE_LOBBY' : 'TITLE_MENU');
        }, 2000)
      : null;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleStartFromSplash();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [screen, isTouchDevice, handleStartFromSplash]);

  useEffect(() => {
    if (screen !== 'TITLE_MENU' || showTutorialModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setPlayMode('TOURNAMENT');
        setScreen('CHARACTER_SELECT');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, showTutorialModal]);

  // Connect WebSocket when entering ONLINE_LOBBY or PLAYING in ONLINE mode
  useEffect(() => {
    const needsWs =
      screen === 'ONLINE_LOBBY' || (screen === 'PLAYING' && playMode === 'ONLINE');

    if (!needsWs) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
        setWsConnected(false);
      }
      return;
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
      setOnlineError(null);
    };

    ws.onclose = () => {
      setWsConnected(false);
    };

    ws.onmessage = (ev) => {
      let msg: ServerWsMessage;
      try {
        msg = JSON.parse(ev.data as string) as ServerWsMessage;
      } catch {
        return;
      }

      if (msg.type === 'error') {
        setOnlineError(msg.message);
      } else if (msg.type === 'joined') {
        setOnlineError(null);
        setOnlinePlayerId(msg.playerId);
        setOnlineSlot(msg.slot);
        setOnlineRoom(msg.room);
      } else if (msg.type === 'room_update') {
        setOnlineRoom(msg.room);
        if (msg.room.status === 'WAITING') {
          onlineStateRef.current = null;
          setScreen((prev) => (prev === 'PLAYING' ? 'ONLINE_LOBBY' : prev));
        }
      } else if (msg.type === 'match_start') {
        setOnlineRoom(msg.room);
        onlineStateRef.current = msg.state;
        onlineEventsRef.current = [];
        setLastReward(null);
        setP1Id(msg.state.p1.profileId);
        setP2Id(msg.state.p2.profileId);
        setStageId(msg.state.stageId);
        setPlayMode('ONLINE');
        setWatchAI(false);
        setScreen('PLAYING');
      } else if (msg.type === 'state') {
        onlineStateRef.current = msg.state;
        if (msg.events.length > 0) {
          onlineEventsRef.current.push(...msg.events);
        }
      } else if (msg.type === 'reward_granted') {
        const currentPid = profileIdRef.current;
        void fetch(`/api/profile/${encodeURIComponent(currentPid)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { ok?: boolean; profile?: PlayerProfileState } | null) => {
            if (data?.ok && data.profile) {
              saveLocalProfile(data.profile);
              setProfile(data.profile);
              setLastReward({
                granted: true,
                reason: msg.outcome === 'win' ? 'Online Match Victory' : 'Online Match Completed',
                coinsAwarded: msg.coinsAwarded,
                xpAwarded: msg.xpAwarded,
                leveledUp: msg.level > profile.level,
                profile: data.profile,
              });
            }
          })
          .catch(() => {});
      }
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    };
  }, [screen, playMode]);

  const sendWs = useCallback((msg: ClientWsMessage) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const handleSendOnlineInput = useCallback(
    (input: InputState) => {
      sendWs({ type: 'input', input });
    },
    [sendWs]
  );

  const advanceTournamentWinner = useCallback(
    (matchIndex: number, winnerId: PartyId) => {
      setTournament((prev) => {
        const matches = prev.matches.map((m) => ({ ...m }));
        matches[matchIndex].winnerId = winnerId;

        if (matchIndex === 0) {
          matches[2].p1Id = winnerId;
        } else if (matchIndex === 1) {
          matches[2].p2Id = winnerId;
        }

        if (matches[2].p1Id && matches[2].p2Id) {
          matches[2].isPlayerInvolved =
            matches[2].p1Id === prev.playerPartyId ||
            matches[2].p2Id === prev.playerPartyId;
        }

        let nextIdx = prev.currentMatchIndex;
        let championId = prev.championId;
        if (matchIndex === 0) nextIdx = 1;
        else if (matchIndex === 1) nextIdx = 2;
        else if (matchIndex === 2) championId = winnerId;

        return {
          ...prev,
          matches,
          currentMatchIndex: nextIdx,
          championId,
        };
      });
    },
    []
  );

  const handleSimulateBracketMatch = (matchIndex: number) => {
    const m = tournament.matches[matchIndex];
    if (!m || !m.p1Id || !m.p2Id) return;
    const f1 = getFighterProfile(m.p1Id);
    const f2 = getFighterProfile(m.p2Id);
    const s1 = f1.stats.power + f1.stats.speed + f1.stats.defense + Math.random() * 45;
    const s2 = f2.stats.power + f2.stats.speed + f2.stats.defense + Math.random() * 45;
    const winnerId = s1 >= s2 ? f1.id : f2.id;
    void soundEngine.playVictoryForParty(winnerId);
    advanceTournamentWinner(matchIndex, winnerId);
  };

  const handlePlayBracketMatch = (matchIndex: number, isWatchAI: boolean) => {
    const m = tournament.matches[matchIndex];
    if (!m || !m.p1Id || !m.p2Id) return;

    let leftId = m.p1Id;
    let rightId = m.p2Id;
    if (!isWatchAI && m.p2Id === tournament.playerPartyId) {
      leftId = m.p2Id;
      rightId = m.p1Id;
    }

    setLastReward(null);
    setActiveTournamentMatchIdx(matchIndex);
    setP1Id(leftId);
    setP2Id(rightId);
    setStageId(m.stageId);
    setWatchAI(isWatchAI);
    setPlayMode('TOURNAMENT');
    setScreen('PLAYING');
  };

  const launchMode = (mode: PlayMode) => {
    setPlayMode(mode);
    setWatchAI(false);
    setLastReward(null);
    if (mode === 'ONLINE') {
      setScreen('ONLINE_LOBBY');
    } else {
      setScreen('CHARACTER_SELECT');
    }
  };

  const toggleMute = () => {
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
  };

  // Resolve equipped customizations for P1 & P2 in Arena3DView
  const onlineP1Custom = onlineRoom?.players.find((p) => p.slot === 1)?.customization;
  const onlineP2Custom = onlineRoom?.players.find((p) => p.slot === 2)?.customization;
  const arenaP1Customization =
    playMode === 'ONLINE' ? onlineP1Custom : profile.equippedByFighter[p1Id];
  const arenaP2Customization =
    playMode === 'ONLINE'
      ? onlineP2Custom
      : playMode === 'LOCAL_2P'
      ? profile.equippedByFighter[p2Id]
      : undefined;

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#0B0E1A]">
      {/* Intro Splash Screen */}
      {screen === 'INTRO_SPLASH' && (
        <div
          onClick={handleStartFromSplash}
          className="relative h-[100dvh] w-full overflow-y-auto bg-[#070912] flex flex-col items-center justify-center p-5 safe-px safe-py cursor-pointer"
        >
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="text-center max-w-xl"
          >
            <div className="text-xs font-mono-num tracking-[0.25em] text-amber-400 font-bold mb-2 sm:mb-3">
              PRESENTING
            </div>
            <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight">
              DEVELOPER SANJAY
            </h1>
            <div className="w-24 h-1 bg-amber-500 mx-auto my-4 sm:my-5 rounded-full" />
            <p className="text-sm sm:text-base md:text-lg text-slate-300 font-medium">
              Chunav Akhada 3D · Designed by <span className="text-amber-300 font-bold">Sanjay</span>
            </p>

            <div className="mt-6 sm:mt-8 flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStartFromSplash();
                }}
                className="min-h-[50px] inline-flex items-center gap-2.5 px-7 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-extrabold text-sm sm:text-base shadow-[0_0_24px_rgba(245,158,11,0.35)] transition-all cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                START GAME
              </button>
              <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                {isTouchDevice ? 'Tap to Start' : 'Click or press Enter'}
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </motion.div>
        </div>
      )}

      {/* Main Title Menu */}
      {screen === 'TITLE_MENU' && (
        <div className="relative h-[100dvh] w-full overflow-y-auto overflow-x-hidden">
          <img
            src={TITLE_KEY_ART_URL}
            alt="Chunav Akhada 3D 1v1 Wrestling Arena"
            referrerPolicy="no-referrer"
            className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
          <div className="fixed inset-0 bg-gradient-to-r from-[#090C18] via-[#090C18]/90 to-[#090C18]/50 pointer-events-none" />

          <div
            className="relative z-10 min-h-[100dvh] w-full max-w-6xl mx-auto flex flex-col justify-between py-2.5 sm:py-4 px-4 sm:px-6 md:px-10"
            style={{
              paddingTop: 'max(0.65rem, env(safe-area-inset-top, 0px))',
              paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))',
              paddingLeft: 'max(1rem, env(safe-area-inset-left, 0px))',
              paddingRight: 'max(1rem, env(safe-area-inset-right, 0px))',
            }}
          >
            {/* Top Utility Bar */}
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={() => setScreen('PLAYER_PROFILE')}
                  className="min-h-[40px] flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#121629]/95 border border-slate-700 hover:border-amber-400 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                >
                  <span className="text-amber-300 font-mono-num tabular-nums">
                    Lv {profile.level}
                  </span>
                  <span className="text-slate-600">·</span>
                  <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="font-mono-num tabular-nums text-amber-300">
                    {profile.coins}
                  </span>
                  <span className="hidden sm:inline text-slate-300 truncate max-w-[110px]">
                    · {profile.playerName}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  onClick={() => setScreen('FIGHTER_STORE')}
                  className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121629]/95 border border-amber-500/40 hover:border-amber-400 text-xs font-bold text-amber-300 cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Store
                </button>
                <button
                  onClick={() => {
                    setCustomizeReturnScreen('TITLE_MENU');
                    setScreen('CHARACTER_CUSTOMIZE');
                  }}
                  className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121629]/95 border border-slate-700 hover:border-sky-400 text-xs font-bold text-slate-100 cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-3.5 h-3.5 text-sky-400" />
                  Customize
                </button>
                <button
                  onClick={() => setScreen('MISSIONS')}
                  className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121629]/95 border border-slate-700 hover:border-emerald-400 text-xs font-bold text-slate-100 cursor-pointer whitespace-nowrap"
                >
                  <Target className="w-3.5 h-3.5 text-emerald-400" />
                  Missions
                </button>
                <button
                  onClick={() => setShowTutorialModal(true)}
                  className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121629]/95 border border-slate-700 hover:border-slate-500 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                  aria-label="Combat Guide and Settings"
                >
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Guide</span>
                </button>
                <PWAInstallButton />
                <button
                  onClick={toggleMute}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#121629]/95 border border-slate-700 hover:border-slate-500 text-slate-100 transition-colors cursor-pointer"
                  aria-label="Toggle Mute"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-amber-400" />
                  )}
                </button>
              </div>
            </div>

            {dailyBanner && (
              <div className="mt-2 flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/50 text-xs font-semibold text-amber-200">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{dailyBanner}</span>
                </div>
                <button
                  onClick={() => setDailyBanner(null)}
                  className="p-1 text-amber-200 hover:text-white cursor-pointer"
                  aria-label="Dismiss Daily Bonus"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* 16:9 Widescreen 2-Column Content */}
            <div className="my-auto grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 items-center py-2">
              <div className="sm:col-span-6 lg:col-span-7 flex flex-col items-start gap-2.5 sm:gap-4">
                <div>
                  <svg
                    viewBox="0 0 420 112"
                    className="w-full max-w-[260px] sm:max-w-[300px] lg:max-w-[400px] h-auto"
                    aria-label="Chunav Akhada 3D: Party 1v1 Dangal"
                  >
                    <defs>
                      <linearGradient id="titleGold" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#FDE047" />
                        <stop offset="55%" stopColor="#F59E0B" />
                        <stop offset="100%" stopColor="#EA580C" />
                      </linearGradient>
                    </defs>
                    <text
                      x="2"
                      y="44"
                      fontFamily="Bricolage Grotesque, sans-serif"
                      fontWeight="800"
                      fontSize="44"
                      fill="url(#titleGold)"
                      letterSpacing="-1"
                    >
                      CHUNAV AKHADA
                    </text>
                    <rect x="2" y="56" width="128" height="4" rx="2" fill="#F59E0B" />
                    <text
                      x="2"
                      y="88"
                      fontFamily="Bricolage Grotesque, sans-serif"
                      fontWeight="700"
                      fontSize="24"
                      fill="#F8FAFC"
                      letterSpacing="2"
                    >
                      3D PARTY 1V1 DANGAL
                    </text>
                  </svg>

                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-md leading-snug">
                    10 3D rigged fighters clash 1v1 in Knockout Tournaments, Local 2P, and Online Rooms.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-md">
                  {FIGHTER_ROSTER.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => {
                        setP1Id(f.id);
                        launchMode('TOURNAMENT');
                      }}
                      title={`${f.fighterName} (${f.partyShort})`}
                      className="group transition-transform hover:-translate-y-1 active:scale-95 cursor-pointer"
                    >
                      <FighterAvatar partyId={f.id} size={36} className="lg:w-11 lg:h-11" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-6 lg:col-span-5 w-full space-y-2.5 sm:space-y-3">
                <button
                  onClick={() => launchMode('TOURNAMENT')}
                  className="w-full min-h-[48px] flex items-center justify-between px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Trophy className="w-5 h-5 shrink-0" />
                    <span>Start 1v1 Tournament</span>
                  </span>
                  <span className="hidden lg:inline font-mono-num text-xs opacity-80">ENTER</span>
                </button>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => launchMode('VERSUS_AI')}
                    className="min-h-[58px] flex flex-col items-start justify-center gap-1 p-2.5 sm:p-3 rounded-xl bg-[#121629]/95 border border-slate-700 hover:border-amber-400 text-left transition-colors cursor-pointer"
                  >
                    <Swords className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-white leading-tight">
                      1v1 vs CPU
                    </span>
                  </button>

                  <button
                    onClick={() => launchMode('LOCAL_2P')}
                    className="min-h-[58px] flex flex-col items-start justify-center gap-1 p-2.5 sm:p-3 rounded-xl bg-[#121629]/95 border border-slate-700 hover:border-sky-400 text-left transition-colors cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-sky-400 shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-white leading-tight">
                      Local 2P
                    </span>
                  </button>

                  <button
                    onClick={() => launchMode('ONLINE')}
                    className="min-h-[58px] flex flex-col items-start justify-center gap-1 p-2.5 sm:p-3 rounded-xl bg-[#121629]/95 border border-slate-700 hover:border-emerald-400 text-left transition-colors cursor-pointer"
                  >
                    <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-[11px] sm:text-xs font-bold text-white leading-tight">
                      Online / Host
                    </span>
                  </button>
                </div>

                {profile.settings.gameplayHints && (
                  <div className="text-[11px] font-mono-num text-slate-300/90 pt-0.5">
                    <span className="hidden lg:inline">
                      A/D Move · W Jump · S Block/Parry · F Light · G Heavy · H Special · R Super
                    </span>
                    <span className="lg:hidden">
                      Touch Controls: Left Joystick Move/Jump · Right Punch/Heavy/Block/Special
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Designed &amp; Developed by Sanjay</span>
              <span>Win +100 Coins · Defeat +30 · Tournament +500</span>
            </div>
          </div>
        </div>
      )}

      {screen === 'CHARACTER_SELECT' && (
        <CharacterSelectView
          mode={playMode}
          p1Id={p1Id}
          p2Id={p2Id}
          stageId={stageId}
          difficulty={difficulty}
          profile={profile}
          onSelectP1={setP1Id}
          onSelectP2={setP2Id}
          onSelectStage={setStageId}
          onSelectDifficulty={setDifficulty}
          onOpenCustomize={(fighterId) => {
            setP1Id(fighterId);
            setCustomizeReturnScreen('CHARACTER_SELECT');
            setScreen('CHARACTER_CUSTOMIZE');
          }}
          onStart={() => {
            setLastReward(null);
            if (isTouchDevice) {
              void enterWidescreenLandscape();
            }
            if (playMode === 'TOURNAMENT') {
              setTournament(buildTournamentBracket(p1Id));
              setScreen('TOURNAMENT_BRACKET');
            } else {
              setWatchAI(false);
              setScreen('PLAYING');
            }
          }}
          onBack={() => setScreen('TITLE_MENU')}
        />
      )}

      {screen === 'TOURNAMENT_BRACKET' && (
        <TournamentBracketView
          tournament={tournament}
          onPlayMatch={handlePlayBracketMatch}
          onSimulateMatch={handleSimulateBracketMatch}
          onRestartTournament={() => setTournament(buildTournamentBracket(p1Id))}
          onBack={() => setScreen('TITLE_MENU')}
        />
      )}

      {screen === 'FIGHTER_STORE' && (
        <FighterStoreView
          profile={profile}
          initialFighterId={p1Id}
          onPurchaseItem={async (itemId) => {
            const res = await purchaseItemClient(profile, itemId);
            setProfile(res.profile);
            return { ok: res.ok, error: res.error };
          }}
          onEquipItem={async (fighterId, category, itemId) => {
            const res = await equipCosmeticClient(profile, fighterId, category, itemId);
            setProfile(res.profile);
            return { ok: res.ok, error: res.error };
          }}
          onBack={() => setScreen('TITLE_MENU')}
        />
      )}

      {screen === 'CHARACTER_CUSTOMIZE' && (
        <CharacterCustomizationView
          profile={profile}
          initialFighterId={p1Id}
          onSaveCustomization={async (fighterId, customization) => {
            const next = await saveFighterAppearanceClient(
              profile,
              fighterId,
              customization
            );
            setProfile(next);
          }}
          onResetCustomization={async (fighterId) => {
            const next = await resetFighterAppearanceClient(profile, fighterId);
            setProfile(next);
          }}
          onOpenStore={() => setScreen('FIGHTER_STORE')}
          onBack={() => setScreen(customizeReturnScreen)}
        />
      )}

      {screen === 'PLAYER_PROFILE' && (
        <PlayerProfileView
          profile={profile}
          activeFighterId={p1Id}
          onOpenStore={() => setScreen('FIGHTER_STORE')}
          onOpenCustomize={() => {
            setCustomizeReturnScreen('PLAYER_PROFILE');
            setScreen('CHARACTER_CUSTOMIZE');
          }}
          onBack={() => setScreen('TITLE_MENU')}
        />
      )}

      {screen === 'MISSIONS' && (
        <MissionsView
          profile={profile}
          onClaimMission={async (missionId) => {
            const res = await claimMissionClient(profile, missionId);
            setProfile(res.profile);
            return res;
          }}
          onBack={() => setScreen('TITLE_MENU')}
        />
      )}

      {screen === 'ONLINE_LOBBY' && (
        <OnlineLobbyView
          connected={wsConnected}
          room={onlineRoom}
          playerId={onlinePlayerId}
          mySlot={onlineSlot}
          error={onlineError}
          initialJoinCode={inviteCode}
          defaultPlayerName={profile.playerName}
          onCreateRoom={(playerName, roomName, fighterId, stId) =>
            sendWs({
              type: 'create_room',
              playerName,
              roomName,
              fighterId,
              stageId: stId,
              playerProfileId: profile.profileId,
              customization: profile.equippedByFighter[fighterId],
            })
          }
          onJoinRoom={(roomCode, playerName, fighterId) =>
            sendWs({
              type: 'join_room',
              roomCode,
              playerName,
              fighterId,
              playerProfileId: profile.profileId,
              customization: profile.equippedByFighter[fighterId],
            })
          }
          onSelectFighter={(fighterId) =>
            sendWs({
              type: 'select_fighter',
              fighterId,
              customization: profile.equippedByFighter[fighterId],
            })
          }
          onSelectStage={(stId) => sendWs({ type: 'select_stage', stageId: stId })}
          onSetReady={(ready) => sendWs({ type: 'set_ready', ready })}
          onStartMatch={() => sendWs({ type: 'start_match' })}
          onLeaveRoom={() => {
            sendWs({ type: 'leave_room' });
            setOnlineRoom(null);
            setOnlinePlayerId(null);
            setOnlineSlot(null);
          }}
          onBack={() => {
            sendWs({ type: 'leave_room' });
            setOnlineRoom(null);
            setScreen('TITLE_MENU');
          }}
        />
      )}

      {screen === 'PLAYING' && (
        <Arena3DView
          mode={playMode}
          p1Id={p1Id}
          p2Id={p2Id}
          p1Customization={arenaP1Customization}
          p2Customization={arenaP2Customization}
          stageId={stageId}
          difficulty={difficulty}
          watchAI={watchAI}
          gameplayHints={profile.settings.gameplayHints}
          lastReward={lastReward}
          myOnlineSlot={onlineSlot}
          onlineStateRef={onlineStateRef}
          onlineEventsRef={onlineEventsRef}
          onSendOnlineInput={handleSendOnlineInput}
          onOnlineRematch={() => {
            setLastReward(null);
            sendWs({ type: 'rematch' });
          }}
          onMatchComplete={(winnerSlot, winnerId, matchState) => {
            if (playMode === 'TOURNAMENT') {
              const activeMatch = tournament.matches[activeTournamentMatchIdx];
              const isPlayerMatch = Boolean(activeMatch?.isPlayerInvolved && !watchAI);
              const isPlayerWin = isPlayerMatch && winnerId === tournament.playerPartyId;
              const isTournamentFinaleWin =
                isPlayerWin && activeTournamentMatchIdx === 2;
              advanceTournamentWinner(activeTournamentMatchIdx, winnerId);

              if (isPlayerMatch) {
                const playerSlot =
                  matchState.p1.profileId === tournament.playerPartyId ? 'p1' : 'p2';
                const t = matchState.telemetry[playerSlot];
                void recordMatchCompletionClient(profile, {
                  matchId: matchState.matchId,
                  mode: 'TOURNAMENT',
                  outcome: isPlayerWin ? 'win' : 'loss',
                  valid: true,
                  tournamentChampion: isTournamentFinaleWin,
                  tournamentId: tournament.tournamentId,
                  punchesLanded: t.punchesLanded,
                  heavyLanded: t.heavyLanded,
                  specialsLanded: t.specialsLanded,
                  perfectBlocks: t.perfectBlocks,
                }).then((res) => {
                  setProfile(res.profile);
                  setLastReward(res);
                });
              }
            } else if (
              (playMode === 'VERSUS_AI' && !watchAI) ||
              playMode === 'LOCAL_2P'
            ) {
              const t = matchState.telemetry.p1;
              void recordMatchCompletionClient(profile, {
                matchId: matchState.matchId,
                mode: playMode,
                outcome: winnerSlot === 1 ? 'win' : 'loss',
                valid: true,
                punchesLanded: t.punchesLanded,
                heavyLanded: t.heavyLanded,
                specialsLanded: t.specialsLanded,
                perfectBlocks: t.perfectBlocks,
              }).then((res) => {
                setProfile(res.profile);
                setLastReward(res);
              });
            }
          }}
          onExitArena={() => {
            setLastReward(null);
            if (playMode === 'TOURNAMENT') {
              setScreen('TOURNAMENT_BRACKET');
            } else if (playMode === 'ONLINE') {
              sendWs({ type: 'leave_room' });
              setOnlineRoom(null);
              setScreen('ONLINE_LOBBY');
            } else {
              setScreen('TITLE_MENU');
            }
          }}
        />
      )}

      {showTutorialModal && (
        <TutorialSettingsModal
          profile={profile}
          onUpdateSettings={async (updates) => {
            const next = await updateProfileSettingsClient(profile, updates);
            setProfile(next);
          }}
          onClose={() => setShowTutorialModal(false)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
