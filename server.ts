import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  awardMatchReward,
  claimDailyLoginReward,
  claimMissionReward,
  cloneProfile,
  createInitialProfile,
  equipCosmeticItem,
  purchaseStoreItem,
  resetFighterCustomization,
  rollMissionCycles,
} from './src/game/economy.ts';
import type {
  CosmeticCategory,
  FighterCustomization,
  MatchCompletionPayload,
  PlayerProfileState,
} from './src/game/progressionTypes.ts';
import {
  createMatchState,
  EMPTY_INPUT,
  stepMatchState,
} from './src/game/simulation.ts';
import type {
  ClientWsMessage,
  CombatEvent,
  InputState,
  MatchState,
  PartyId,
  RoomSnapshot,
  ServerWsMessage,
  StageId,
} from './src/game/types.ts';

const VALID_PARTIES = new Set<PartyId>([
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
]);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface PlayerConn {
  playerId: string;
  playerProfileId?: string;
  slot: 1 | 2;
  name: string;
  fighterId: PartyId;
  customization?: FighterCustomization;
  ready: boolean;
  input: InputState;
  ws: WebSocket;
}

interface GameRoom {
  roomCode: string;
  roomName: string;
  stageId: StageId;
  status: 'WAITING' | 'PLAYING' | 'FINISHED';
  players: PlayerConn[];
  matchState: MatchState | null;
  intervalId: ReturnType<typeof setInterval> | null;
}

const PROFILE_DIR = path.join(__dirname, 'player-profiles');
const VALID_PROFILE_ID_RE = /^[a-zA-Z0-9_-]{4,64}$/;

function getSafeProfilePath(profileId: string): string | null {
  if (!VALID_PROFILE_ID_RE.test(profileId)) return null;
  return path.join(PROFILE_DIR, `${profileId}.json`);
}

function readServerProfile(
  profileId: string,
  seedProfile?: PlayerProfileState
): PlayerProfileState {
  const filePath = getSafeProfilePath(profileId);
  if (filePath && fs.existsSync(filePath)) {
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw) as PlayerProfileState;
      if (parsed && parsed.profileId === profileId) {
        return rollMissionCycles(parsed);
      }
    } catch {
      // Fallback cleanly on corrupt file
    }
  }
  if (seedProfile && seedProfile.profileId === profileId) {
    return rollMissionCycles(cloneProfile(seedProfile));
  }
  return createInitialProfile(profileId);
}

function writeServerProfile(profile: PlayerProfileState): void {
  const filePath = getSafeProfilePath(profile.profileId);
  if (!filePath) return;
  try {
    fs.mkdirSync(PROFILE_DIR, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(profile), 'utf8');
  } catch {
    // Ignore transient disk write errors
  }
}

const rooms = new Map<string, GameRoom>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function generatePlayerId(): string {
  return 'p_' + Math.random().toString(36).slice(2, 10);
}

function sendMsg(ws: WebSocket, msg: ServerWsMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function toSnapshot(room: GameRoom): RoomSnapshot {
  return {
    roomCode: room.roomCode,
    roomName: room.roomName,
    stageId: room.stageId,
    status: room.status,
    players: room.players.map((p) => ({
      playerId: p.playerId,
      slot: p.slot,
      name: p.name,
      fighterId: p.fighterId,
      customization: p.customization,
      ready: p.ready,
    })),
  };
}

function broadcastToRoom(room: GameRoom, msg: ServerWsMessage): void {
  const payload = JSON.stringify(msg);
  for (const p of room.players) {
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(payload);
    }
  }
}

function stopRoomLoop(room: GameRoom): void {
  if (room.intervalId) {
    clearInterval(room.intervalId);
    room.intervalId = null;
  }
}

function startRoomMatch(room: GameRoom): void {
  if (room.players.length < 2) return;
  stopRoomLoop(room);

  const p1 = room.players.find((p) => p.slot === 1) || room.players[0];
  const p2 = room.players.find((p) => p.slot === 2) || room.players[1];
  p1.input = { ...EMPTY_INPUT };
  p2.input = { ...EMPTY_INPUT };

  room.status = 'PLAYING';
  room.matchState = createMatchState(p1.fighterId, p2.fighterId, room.stageId);

  broadcastToRoom(room, {
    type: 'match_start',
    state: room.matchState,
    room: toSnapshot(room),
  });

  let pendingEvents: CombatEvent[] = [];
  let frameCounter = 0;

  room.intervalId = setInterval(() => {
    if (!room.matchState) return;
    const events = stepMatchState(
      room.matchState,
      p1.input,
      p2.input,
      1 / 60
    );
    if (events.length > 0) {
      pendingEvents.push(...events);
    }
    frameCounter += 1;

    if (room.matchState.roundPhase === 'MATCH_END' && room.status !== 'FINISHED') {
      room.status = 'FINISHED';
      const winnerSlot = room.matchState.winnerSlot;
      const matchId = room.matchState.matchId;
      for (const p of room.players) {
        if (!p.playerProfileId || !winnerSlot) continue;
        const outcome: 'win' | 'loss' = p.slot === winnerSlot ? 'win' : 'loss';
        const stats =
          p.slot === 1 ? room.matchState.telemetry.p1 : room.matchState.telemetry.p2;
        const currentProf = readServerProfile(p.playerProfileId);
        const reward = awardMatchReward(currentProf, {
          matchId,
          mode: 'ONLINE',
          outcome,
          valid: true,
          punchesLanded: stats.punchesLanded,
          heavyLanded: stats.heavyLanded,
          specialsLanded: stats.specialsLanded,
          perfectBlocks: stats.perfectBlocks,
        });
        if (reward.granted) {
          writeServerProfile(reward.profile);
          sendMsg(p.ws, {
            type: 'reward_granted',
            matchId,
            outcome,
            coinsAwarded: reward.coinsAwarded,
            xpAwarded: reward.xpAwarded,
            newBalance: reward.profile.coins,
            level: reward.profile.level,
          });
        }
      }
      broadcastToRoom(room, {
        type: 'room_update',
        room: toSnapshot(room),
      });
    }

    // Broadcast at 30Hz or immediately on combat events
    if (frameCounter % 2 === 0 || pendingEvents.length > 0) {
      broadcastToRoom(room, {
        type: 'state',
        state: room.matchState,
        events: pendingEvents,
      });
      pendingEvents = [];
    }
  }, 1000 / 60);
}

function removePlayerFromRoom(ws: WebSocket): void {
  for (const [code, room] of rooms.entries()) {
    const idx = room.players.findIndex((p) => p.ws === ws);
    if (idx === -1) continue;

    room.players.splice(idx, 1);
    stopRoomLoop(room);

    if (room.players.length === 0) {
      rooms.delete(code);
      return;
    }

    // Reassign remaining player to slot 1 and reset room to WAITING
    room.players[0].slot = 1;
    room.players[0].ready = false;
    room.status = 'WAITING';
    room.matchState = null;

    broadcastToRoom(room, {
      type: 'room_update',
      room: toSnapshot(room),
    });
    return;
  }
}

const CUSTOM_AUDIO_DIR = path.join(__dirname, 'custom-audio');
const VALID_SLOT_RE = /^[a-z0-9_]{2,48}$/;

interface StoredCustomAudio {
  slotId: string;
  fileName: string;
  mimeType: string;
  volume: number;
  dataBase64: string;
}

function readAllServerAudio(): StoredCustomAudio[] {
  if (!fs.existsSync(CUSTOM_AUDIO_DIR)) return [];
  const items: StoredCustomAudio[] = [];
  for (const name of fs.readdirSync(CUSTOM_AUDIO_DIR)) {
    if (!name.endsWith('.json')) continue;
    try {
      const raw = fs.readFileSync(path.join(CUSTOM_AUDIO_DIR, name), 'utf8');
      const parsed = JSON.parse(raw) as StoredCustomAudio;
      if (parsed && parsed.slotId && parsed.dataBase64) {
        items.push(parsed);
      }
    } catch {
      // Skip malformed entry
    }
  }
  return items;
}

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/custom-audio', (_req, res) => {
    res.json({ ok: true, slots: readAllServerAudio() });
  });

  app.put('/api/custom-audio/:slotId', (req, res) => {
    const slotId = req.params.slotId || '';
    if (!VALID_SLOT_RE.test(slotId)) {
      res.status(400).json({ ok: false, error: 'Invalid slotId' });
      return;
    }
    const body = (req.body || {}) as Partial<StoredCustomAudio>;
    if (!body.dataBase64 || typeof body.dataBase64 !== 'string') {
      res.status(400).json({ ok: false, error: 'Missing dataBase64' });
      return;
    }
    try {
      fs.mkdirSync(CUSTOM_AUDIO_DIR, { recursive: true });
      const payload: StoredCustomAudio = {
        slotId,
        fileName: typeof body.fileName === 'string' ? body.fileName : `${slotId}.mp3`,
        mimeType: typeof body.mimeType === 'string' ? body.mimeType : 'audio/mpeg',
        volume: typeof body.volume === 'number' ? body.volume : 1,
        dataBase64: body.dataBase64,
      };
      fs.writeFileSync(
        path.join(CUSTOM_AUDIO_DIR, `${slotId}.json`),
        JSON.stringify(payload),
        'utf8'
      );
      res.json({ ok: true, slotId });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to save audio',
      });
    }
  });

  app.delete('/api/custom-audio/:slotId', (req, res) => {
    const slotId = req.params.slotId || '';
    if (!VALID_SLOT_RE.test(slotId)) {
      res.status(400).json({ ok: false, error: 'Invalid slotId' });
      return;
    }
    try {
      const target = path.join(CUSTOM_AUDIO_DIR, `${slotId}.json`);
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to delete audio',
      });
    }
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values())
      .filter((r) => r.status === 'WAITING' && r.players.length < 2)
      .map((r) => toSnapshot(r));
    res.json({ rooms: list });
  });

  app.get('/api/download-project.zip', (_req, res) => {
    try {
      const zipBuf = buildProjectZipBuffer(__dirname);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="chunav-akhada-mobile-ready.zip"'
      );
      res.setHeader('Content-Length', String(zipBuf.length));
      res.send(zipBuf);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to build ZIP',
      });
    }
  });

  app.post('/api/profile/:profileId', (req, res) => {
    const profileId = req.params.profileId || '';
    if (!VALID_PROFILE_ID_RE.test(profileId)) {
      res.status(400).json({ ok: false, error: 'Invalid profileId' });
      return;
    }
    const seed = (req.body?.seedProfile || undefined) as PlayerProfileState | undefined;
    const loaded = readServerProfile(profileId, seed);
    const dailyLogin = claimDailyLoginReward(loaded);
    writeServerProfile(dailyLogin.profile);
    res.json({
      ok: true,
      profile: dailyLogin.profile,
      dailyLogin: dailyLogin.granted ? dailyLogin : null,
    });
  });

  app.get('/api/profile/:profileId', (req, res) => {
    const profileId = req.params.profileId || '';
    if (!VALID_PROFILE_ID_RE.test(profileId)) {
      res.status(400).json({ ok: false, error: 'Invalid profileId' });
      return;
    }
    const profile = readServerProfile(profileId);
    writeServerProfile(profile);
    res.json({ ok: true, profile });
  });

  app.post('/api/profile/:profileId/match-complete', (req, res) => {
    const profileId = req.params.profileId || '';
    if (!VALID_PROFILE_ID_RE.test(profileId)) {
      res.status(400).json({ ok: false, error: 'Invalid profileId' });
      return;
    }
    const payload = (req.body || {}) as MatchCompletionPayload;
    const profile = readServerProfile(profileId);
    const result = awardMatchReward(profile, payload);
    if (result.granted) {
      writeServerProfile(result.profile);
    }
    res.json(result);
  });

  app.post('/api/profile/:profileId/purchase', (req, res) => {
    const profileId = req.params.profileId || '';
    if (!VALID_PROFILE_ID_RE.test(profileId)) {
      res.status(400).json({ ok: false, error: 'Invalid profileId' });
      return;
    }
    const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId : '';
    const profile = readServerProfile(profileId);
    const result = purchaseStoreItem(profile, itemId);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    writeServerProfile(result.profile);
    res.json(result);
  });

  app.post('/api/profile/:profileId/equip', (req, res) => {
    const profileId = req.params.profileId || '';
    if (!VALID_PROFILE_ID_RE.test(profileId)) {
      res.status(400).json({ ok: false, error: 'Invalid profileId' });
      return;
    }
    const fighterId = req.body?.fighterId as PartyId;
    const category = req.body?.category as CosmeticCategory;
    const itemId =
      req.body?.itemId === null
        ? null
        : typeof req.body?.itemId === 'string'
        ? req.body.itemId
        : null;
    if (!VALID_PARTIES.has(fighterId)) {
      res.status(400).json({ ok: false, error: 'Invalid fighterId' });
      return;
    }
    const profile = readServerProfile(profileId);
    const result = equipCosmeticItem(profile, fighterId, category, itemId);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    writeServerProfile(result.profile);
    res.json(result);
  });

  app.post('/api/profile/:profileId/customize', (req, res) => {
    const profileId = req.params.profileId || '';
    if (!VALID_PROFILE_ID_RE.test(profileId)) {
      res.status(400).json({ ok: false, error: 'Invalid profileId' });
      return;
    }
    const fighterId = req.body?.fighterId as PartyId;
    const customization = (req.body?.customization || {}) as FighterCustomization;
    if (!VALID_PARTIES.has(fighterId)) {
      res.status(400).json({ ok: false, error: 'Invalid fighterId' });
      return;
    }
    let profile = readServerProfile(profileId);
    const sanitized: FighterCustomization = {};
    const slotMapping: Array<[keyof FighterCustomization, CosmeticCategory]> = [
      ['outfitId', 'outfit'],
      ['glovesId', 'gloves'],
      ['shoesId', 'shoes'],
      ['hairstyleId', 'hairstyle'],
      ['accessoryId', 'accessory'],
      ['specialVfxId', 'special_vfx'],
      ['victoryAnimId', 'victory_anim'],
    ];
    for (const [slotKey, category] of slotMapping) {
      const candidate = customization[slotKey] ?? null;
      const step = equipCosmeticItem(profile, fighterId, category, candidate);
      if (step.ok) {
        profile = step.profile;
        if (candidate) sanitized[slotKey] = candidate;
      }
    }
    profile.equippedByFighter[fighterId] = sanitized;
    writeServerProfile(profile);
    res.json({ ok: true, profile });
  });

  app.post('/api/profile/:profileId/reset-customization', (req, res) => {
    const profileId = req.params.profileId || '';
    if (!VALID_PROFILE_ID_RE.test(profileId)) {
      res.status(400).json({ ok: false, error: 'Invalid profileId' });
      return;
    }
    const fighterId = req.body?.fighterId as PartyId;
    if (!VALID_PARTIES.has(fighterId)) {
      res.status(400).json({ ok: false, error: 'Invalid fighterId' });
      return;
    }
    const profile = resetFighterCustomization(readServerProfile(profileId), fighterId);
    writeServerProfile(profile);
    res.json({ ok: true, profile });
  });

  app.post('/api/profile/:profileId/claim-mission', (req, res) => {
    const profileId = req.params.profileId || '';
    if (!VALID_PROFILE_ID_RE.test(profileId)) {
      res.status(400).json({ ok: false, error: 'Invalid profileId' });
      return;
    }
    const missionId = typeof req.body?.missionId === 'string' ? req.body.missionId : '';
    const profile = readServerProfile(profileId);
    const result = claimMissionReward(profile, missionId);
    if (result.granted) {
      writeServerProfile(result.profile);
    }
    res.json(result);
  });

  app.post('/api/profile/:profileId/settings', (req, res) => {
    const profileId = req.params.profileId || '';
    if (!VALID_PROFILE_ID_RE.test(profileId)) {
      res.status(400).json({ ok: false, error: 'Invalid profileId' });
      return;
    }
    const profile = readServerProfile(profileId);
    if (typeof req.body?.playerName === 'string' && req.body.playerName.trim()) {
      profile.playerName = req.body.playerName.trim().slice(0, 20);
    }
    if (typeof req.body?.gameplayHints === 'boolean') {
      profile.settings = { gameplayHints: req.body.gameplayHints };
    }
    writeServerProfile(profile);
    res.json({ ok: true, profile });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    let pathname = '/';
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname;
    } catch {
      socket.destroy();
      return;
    }
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } else if (process.env.NODE_ENV === 'production' || pathname !== '/__vite_hmr') {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    let activeRoomCode: string | null = null;
    let activePlayerId: string | null = null;

    ws.on('message', (raw) => {
      let msg: ClientWsMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientWsMessage;
      } catch {
        sendMsg(ws, { type: 'error', message: 'Invalid packet format.' });
        return;
      }

      if (msg.type === 'create_room') {
        removePlayerFromRoom(ws);
        const roomCode = generateRoomCode();
        const playerId = generatePlayerId();
        const player: PlayerConn = {
          playerId,
          playerProfileId: msg.playerProfileId,
          slot: 1,
          name: (msg.playerName || 'Neta 1').slice(0, 18),
          fighterId: msg.fighterId || 'bjp',
          customization: msg.customization,
          ready: false,
          input: { ...EMPTY_INPUT },
          ws,
        };
        const room: GameRoom = {
          roomCode,
          roomName: (msg.roomName || `${player.name}'s Akhada`).slice(0, 28),
          stageId: msg.stageId || 'sansad',
          status: 'WAITING',
          players: [player],
          matchState: null,
          intervalId: null,
        };
        rooms.set(roomCode, room);
        activeRoomCode = roomCode;
        activePlayerId = playerId;

        sendMsg(ws, {
          type: 'joined',
          roomCode,
          playerId,
          slot: 1,
          room: toSnapshot(room),
        });
        return;
      }

      if (msg.type === 'join_room') {
        const code = (msg.roomCode || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendMsg(ws, { type: 'error', message: `Room "${code}" not found.` });
          return;
        }
        if (room.players.length >= 2) {
          sendMsg(ws, { type: 'error', message: `Room "${code}" is already full.` });
          return;
        }

        removePlayerFromRoom(ws);
        const playerId = generatePlayerId();
        const slot: 1 | 2 = room.players.some((p) => p.slot === 1) ? 2 : 1;
        const player: PlayerConn = {
          playerId,
          playerProfileId: msg.playerProfileId,
          slot,
          name: (msg.playerName || 'Neta 2').slice(0, 18),
          fighterId: msg.fighterId || 'congress',
          customization: msg.customization,
          ready: false,
          input: { ...EMPTY_INPUT },
          ws,
        };
        room.players.push(player);
        activeRoomCode = code;
        activePlayerId = playerId;

        sendMsg(ws, {
          type: 'joined',
          roomCode: code,
          playerId,
          slot,
          room: toSnapshot(room),
        });
        broadcastToRoom(room, {
          type: 'room_update',
          room: toSnapshot(room),
        });
        return;
      }

      if (msg.type === 'leave_room') {
        removePlayerFromRoom(ws);
        activeRoomCode = null;
        activePlayerId = null;
        return;
      }

      if (!activeRoomCode || !activePlayerId) return;
      const room = rooms.get(activeRoomCode);
      if (!room) return;
      const player = room.players.find((p) => p.playerId === activePlayerId);
      if (!player) return;

      if (msg.type === 'select_fighter') {
        player.fighterId = msg.fighterId;
        if (msg.customization !== undefined) {
          player.customization = msg.customization;
        }
        broadcastToRoom(room, { type: 'room_update', room: toSnapshot(room) });
      } else if (msg.type === 'select_stage' && player.slot === 1) {
        room.stageId = msg.stageId;
        broadcastToRoom(room, { type: 'room_update', room: toSnapshot(room) });
      } else if (msg.type === 'set_ready') {
        player.ready = msg.ready;
        broadcastToRoom(room, { type: 'room_update', room: toSnapshot(room) });
      } else if (msg.type === 'start_match') {
        if (room.players.length === 2 && room.players.every((p) => p.ready)) {
          startRoomMatch(room);
        }
      } else if (msg.type === 'rematch') {
        stopRoomLoop(room);
        room.status = 'WAITING';
        room.matchState = null;
        for (const p of room.players) p.ready = false;
        broadcastToRoom(room, { type: 'room_update', room: toSnapshot(room) });
      } else if (msg.type === 'input') {
        player.input = {
          left: Boolean(msg.input.left),
          right: Boolean(msg.input.right),
          up: Boolean(msg.input.up),
          down: Boolean(msg.input.down),
          block: Boolean(msg.input.block),
          light: Boolean(msg.input.light),
          heavy: Boolean(msg.input.heavy),
          special: Boolean(msg.input.special),
          superMove: Boolean(msg.input.superMove),
        };
      }
    });

    ws.on('close', () => {
      removePlayerFromRoom(ws);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    if (!process.env.DISABLE_HMR) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
        ws: { server, path: '/__vite_hmr' },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Chunav Akhada server listening on http://localhost:${PORT}`);
  });
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function collectSafeProjectFiles(rootDir: string): Array<{ relPath: string; fullPath: string }> {
  const out: Array<{ relPath: string; fullPath: string }> = [];
  const rootFiles = [
    'index.html',
    'package.json',
    'package-lock.json',
    'tsconfig.json',
    'vite.config.ts',
    'server.ts',
    'metadata.json',
    '.env.example',
  ];
  for (const name of rootFiles) {
    const full = path.join(rootDir, name);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      out.push({ relPath: name, fullPath: full });
    }
  }
  const walk = (dirRel: string) => {
    const dirFull = path.join(rootDir, dirRel);
    if (!fs.existsSync(dirFull)) return;
    for (const entry of fs.readdirSync(dirFull, { withFileTypes: true })) {
      if (entry.name.startsWith('.env')) continue;
      const rel = `${dirRel}/${entry.name}`;
      const full = path.join(rootDir, rel);
      if (entry.isDirectory()) {
        walk(rel);
      } else if (entry.isFile()) {
        if (rel.startsWith('public/assets/aistudio/') && entry.name.endsWith('.png')) {
          continue;
        }
        out.push({ relPath: rel, fullPath: full });
      }
    }
  };
  walk('src');
  walk('public');
  walk('custom-audio');
  return out;
}

function buildProjectZipBuffer(rootDir: string): Buffer {
  const files = collectSafeProjectFiles(rootDir);
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const f of files) {
    const raw = fs.readFileSync(f.fullPath);
    const compressed = zlib.deflateRawSync(raw, { level: 6 });
    const nameBuf = Buffer.from(f.relPath.replace(/\\/g, '/'), 'utf8');
    const crc = crc32(raw);

    const localHdr = Buffer.alloc(30);
    localHdr.writeUInt32LE(0x04034b50, 0);
    localHdr.writeUInt16LE(20, 4);
    localHdr.writeUInt16LE(0x0800, 6);
    localHdr.writeUInt16LE(8, 8);
    localHdr.writeUInt16LE(0, 10);
    localHdr.writeUInt16LE(0, 12);
    localHdr.writeUInt32LE(crc, 14);
    localHdr.writeUInt32LE(compressed.length, 18);
    localHdr.writeUInt32LE(raw.length, 22);
    localHdr.writeUInt16LE(nameBuf.length, 26);
    localHdr.writeUInt16LE(0, 28);

    localParts.push(localHdr, nameBuf, compressed);

    const centralHdr = Buffer.alloc(46);
    centralHdr.writeUInt32LE(0x02014b50, 0);
    centralHdr.writeUInt16LE(20, 4);
    centralHdr.writeUInt16LE(20, 6);
    centralHdr.writeUInt16LE(0x0800, 8);
    centralHdr.writeUInt16LE(8, 10);
    centralHdr.writeUInt16LE(0, 12);
    centralHdr.writeUInt16LE(0, 14);
    centralHdr.writeUInt32LE(crc, 16);
    centralHdr.writeUInt32LE(compressed.length, 20);
    centralHdr.writeUInt32LE(raw.length, 24);
    centralHdr.writeUInt16LE(nameBuf.length, 28);
    centralHdr.writeUInt16LE(0, 30);
    centralHdr.writeUInt16LE(0, 32);
    centralHdr.writeUInt16LE(0, 34);
    centralHdr.writeUInt16LE(0, 36);
    centralHdr.writeUInt32LE(0, 38);
    centralHdr.writeUInt32LE(offset, 42);

    centralParts.push(centralHdr, nameBuf);
    offset += localHdr.length + nameBuf.length + compressed.length;
  }

  const centralSize = centralParts.reduce((sum, b) => sum + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

bootstrap();
