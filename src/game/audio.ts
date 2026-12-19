import { DEFAULT_CUSTOM_AUDIO } from './defaultCustomAudio';
import type {
  PartyId,
  SoundSlotId,
  SpecialSoundSlotId,
  VictorySoundSlotId,
} from './types';

export interface CustomSoundEntry {
  slotId: SoundSlotId;
  fileName: string;
  mimeType: string;
  volume: number;
  data: ArrayBuffer;
  isBuiltInDefault?: boolean;
}

export interface SoundSlotInfo {
  hasCustom: boolean;
  fileName: string | null;
  volume: number;
}

const DB_NAME = 'chunav_akhada_sfx_v2';
const STORE_NAME = 'custom_sounds';
const DB_VERSION = 1;

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open audio DB'));
  });
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function saveToIndexedDb(entry: CustomSoundEntry): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Keep in-memory entry even if persistence fails
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  private customEntries = new Map<SoundSlotId, CustomSoundEntry>();
  private decodedBuffers = new Map<SoundSlotId, AudioBuffer>();
  private objectUrls = new Map<SoundSlotId, string>();

  private activeVictorySource: AudioBufferSourceNode | null = null;
  private activeVictoryHtmlAudio: HTMLAudioElement | null = null;
  private activeSpecialSource: AudioBufferSourceNode | null = null;
  private activeSpecialHtmlAudio: HTMLAudioElement | null = null;

  private async uploadSlotToServer(entry: CustomSoundEntry): Promise<void> {
    if (typeof fetch === 'undefined') return;
    try {
      await fetch(`/api/custom-audio/${encodeURIComponent(entry.slotId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: entry.fileName,
          mimeType: entry.mimeType,
          volume: entry.volume,
          dataBase64: arrayBufferToBase64(entry.data),
        }),
      });
    } catch {
      // Ignore offline/network sync failures cleanly
    }
  }

  private async syncWithServer(): Promise<void> {
    if (typeof fetch === 'undefined') return;
    try {
      const res = await fetch('/api/custom-audio');
      if (!res.ok) return;
      const payload = (await res.json()) as {
        ok?: boolean;
        slots?: Array<{
          slotId: SoundSlotId;
          fileName: string;
          mimeType: string;
          volume: number;
          dataBase64: string;
        }>;
      };
      const serverSlots = payload.slots || [];
      const serverIds = new Set<string>();

      for (const s of serverSlots) {
        if (!s || !s.slotId || !s.dataBase64) continue;
        serverIds.add(s.slotId);
        if (!this.customEntries.has(s.slotId)) {
          const entry: CustomSoundEntry = {
            slotId: s.slotId,
            fileName: s.fileName || `${s.slotId}.mp3`,
            mimeType: s.mimeType || 'audio/mpeg',
            volume: typeof s.volume === 'number' ? s.volume : 1,
            data: base64ToArrayBuffer(s.dataBase64),
          };
          this.customEntries.set(s.slotId, entry);
          await saveToIndexedDb(entry);
        }
      }

      for (const [slotId, localEntry] of this.customEntries.entries()) {
        if (!localEntry.isBuiltInDefault && !serverIds.has(slotId)) {
          void this.uploadSlotToServer(localEntry);
        }
      }
    } catch {
      // Ignore offline sync errors
    }
  }

  private async loadBuiltInDefaults(): Promise<void> {
    if (typeof fetch === 'undefined') return;
    await Promise.all(
      DEFAULT_CUSTOM_AUDIO.map(async (item) => {
        try {
          const res = await fetch(item.url);
          if (!res.ok) return;
          const data = await res.arrayBuffer();
          this.customEntries.set(item.slotId, {
            slotId: item.slotId,
            fileName: item.fileName,
            mimeType: item.mimeType,
            volume: item.volume,
            data,
            isBuiltInDefault: true,
          });
        } catch {
          // Ignore single clip fetch failure cleanly
        }
      })
    );
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      await this.loadBuiltInDefaults();

      try {
        const db = await openAudioDb();
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.getAll();
          req.onsuccess = () => {
            const items = (req.result || []) as CustomSoundEntry[];
            for (const item of items) {
              if (item && item.slotId && item.data && !this.customEntries.has(item.slotId)) {
                this.customEntries.set(item.slotId, item);
              }
            }
            resolve();
          };
          req.onerror = () => resolve();
        });
        db.close();
      } catch {
        // Ignore IndexedDB unavailability; built-in synth continues working
      }

      await this.syncWithServer();
      this.initialized = true;
      if (this.ctx && this.ctx.state === 'running') {
        void this.preloadCustomBuffers();
      }
    })();

    return this.initPromise;
  }

  private silentUnlocked = false;
  private preloadingBuffers = false;

  private createOrGetContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.ctx.onstatechange = () => {
          if (this.ctx && this.ctx.state !== 'running') {
            this.silentUnlocked = false;
          } else if (this.ctx && this.ctx.state === 'running') {
            this.silentUnlocked = true;
            void this.preloadCustomBuffers();
          }
        };
      }
    }
    return this.ctx;
  }

  private async preloadCustomBuffers(): Promise<void> {
    if (this.preloadingBuffers || !this.ctx || this.ctx.state !== 'running') return;
    if (this.customEntries.size === 0) return;
    this.preloadingBuffers = true;
    try {
      for (const [slotId, entry] of this.customEntries.entries()) {
        if (!this.decodedBuffers.has(slotId)) {
          try {
            const copy = entry.data.slice(0);
            const buf = await this.ctx.decodeAudioData(copy);
            this.decodedBuffers.set(slotId, buf);
          } catch {
            // Keep HTML5 fallback if WebAudio cannot decode format
          }
        }
      }
    } finally {
      this.preloadingBuffers = false;
    }
  }

  unlockSync(): AudioContext | null {
    const ctx = this.createOrGetContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      try {
        void ctx.resume().then(() => {
          if (ctx.state === 'running') {
            this.silentUnlocked = true;
            void this.preloadCustomBuffers();
          }
        }).catch(() => {});
      } catch {
        // Ignore browser autoplay rejection outside user gesture
      }
    }
    if (!this.silentUnlocked || ctx.state !== 'running') {
      try {
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
        if (ctx.state === 'running') {
          this.silentUnlocked = true;
          void this.preloadCustomBuffers();
        }
      } catch {
        // Ignore
      }
    }
    return ctx;
  }

  async unlock(): Promise<void> {
    const ctx = this.unlockSync();
    if (!ctx) return;
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      try {
        await ctx.resume();
      } catch {
        // Ignore browser autoplay rejection outside user gesture
      }
    }
    if (ctx.state === 'running') {
      this.silentUnlocked = true;
      void this.preloadCustomBuffers();
    }
  }

  private async ensureRunningContext(): Promise<AudioContext | null> {
    const ctx = this.unlockSync();
    if (!ctx) return null;
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      try {
        await ctx.resume();
      } catch {
        // Ignore if browser blocks resume before gesture
      }
    }
    if (ctx.state === 'running') {
      this.silentUnlocked = true;
    }
    return ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(val: boolean): void {
    this.muted = val;
    if (val) {
      this.stopAllCustomVoices();
    }
  }

  stopVictorySound(): void {
    if (this.activeVictorySource) {
      try {
        this.activeVictorySource.stop();
      } catch {
        // Already stopped
      }
      this.activeVictorySource = null;
    }
    if (this.activeVictoryHtmlAudio) {
      try {
        this.activeVictoryHtmlAudio.pause();
        this.activeVictoryHtmlAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeVictoryHtmlAudio = null;
    }
  }

  stopSpecialSound(): void {
    if (this.activeSpecialSource) {
      try {
        this.activeSpecialSource.stop();
      } catch {
        // Already stopped
      }
      this.activeSpecialSource = null;
    }
    if (this.activeSpecialHtmlAudio) {
      try {
        this.activeSpecialHtmlAudio.pause();
        this.activeSpecialHtmlAudio.currentTime = 0;
      } catch {
        // Ignore
      }
      this.activeSpecialHtmlAudio = null;
    }
  }

  stopTauntSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis errors in restricted browsers
      }
    }
  }

  speakTaunt(text: string, partyId: PartyId): void {
    if (this.muted || !text.trim()) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      const wasBusy = synth.speaking || synth.pending;
      if (wasBusy) {
        synth.cancel();
      }

      const startSpeak = () => {
        try {
          const utter = new SpeechSynthesisUtterance(text.trim());
          const voices = synth.getVoices();
          const preferred =
            voices.find((v) => /hi[-_]IN/i.test(v.lang)) ||
            voices.find((v) => /en[-_]IN/i.test(v.lang)) ||
            voices.find((v) => /en/i.test(v.lang));
          if (preferred) {
            utter.voice = preferred;
            utter.lang = preferred.lang;
          } else {
            utter.lang = 'en-IN';
          }

          const pitchMap: Record<PartyId, number> = {
            pangu: 0.88,
            tattiman: 1.04,
            doublefire: 1.08,
            sukhaman: 1.18,
            bjp: 0.85,
            congress: 0.96,
            cockroach: 1.25,
            jhadu: 1.05,
            samosa: 0.8,
            wifi: 1.15,
          };
          utter.pitch = pitchMap[partyId] ?? 1.0;
          utter.rate = partyId === 'sukhaman' || partyId === 'wifi' ? 1.16 : 1.08;
          utter.volume = 0.95;
          synth.speak(utter);
        } catch {
          // Ignore
        }
      };

      // Android Chromium drops utter if speak() runs in same tick after cancel()
      if (wasBusy) {
        window.setTimeout(startSpeak, 30);
      } else {
        startSpeak();
      }
    } catch {
      // Ignore Web Speech API unavailability
    }
  }

  stopAllCustomVoices(): void {
    this.stopVictorySound();
    this.stopSpecialSound();
    this.stopTauntSpeech();
  }

  hasCustomSlot(slotId: SoundSlotId): boolean {
    return this.customEntries.has(slotId);
  }

  getSlotInfo(slotId: SoundSlotId): SoundSlotInfo {
    const entry = this.customEntries.get(slotId);
    if (!entry) {
      return { hasCustom: false, fileName: null, volume: 1 };
    }
    return {
      hasCustom: true,
      fileName: entry.fileName,
      volume: typeof entry.volume === 'number' ? entry.volume : 1,
    };
  }

  async setCustomSound(slotId: SoundSlotId, file: File): Promise<void> {
    await this.init();
    const arrayBuf = await file.arrayBuffer();
    const existing = this.customEntries.get(slotId);
    const entry: CustomSoundEntry = {
      slotId,
      fileName: file.name,
      mimeType: file.type || 'audio/mpeg',
      volume: existing?.volume ?? 1,
      data: arrayBuf,
    };

    this.customEntries.set(slotId, entry);
    this.decodedBuffers.delete(slotId);

    const oldUrl = this.objectUrls.get(slotId);
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
      this.objectUrls.delete(slotId);
    }

    await saveToIndexedDb(entry);
    void this.uploadSlotToServer(entry);

    if (this.ctx && this.ctx.state === 'running') {
      void this.preloadCustomBuffers();
    }
  }

  async setSlotVolume(slotId: SoundSlotId, volume: number): Promise<void> {
    await this.init();
    const entry = this.customEntries.get(slotId);
    if (!entry) return;
    entry.volume = Math.max(0.1, Math.min(1.5, volume));
    this.customEntries.set(slotId, entry);

    await saveToIndexedDb(entry);
    void this.uploadSlotToServer(entry);
  }

  async clearCustomSound(slotId: SoundSlotId): Promise<void> {
    await this.init();
    this.customEntries.delete(slotId);
    this.decodedBuffers.delete(slotId);

    const oldUrl = this.objectUrls.get(slotId);
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
      this.objectUrls.delete(slotId);
    }

    try {
      const db = await openAudioDb();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(slotId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      db.close();
    } catch {
      // Ignore
    }

    if (typeof fetch !== 'undefined') {
      void fetch(`/api/custom-audio/${encodeURIComponent(slotId)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
  }

  async playVictoryForParty(partyId: PartyId): Promise<void> {
    const slotId = `victory_${partyId}` as VictorySoundSlotId;
    await this.playSlot(slotId);
  }

  async playSpecialForParty(partyId: PartyId): Promise<void> {
    const slotId = `special_${partyId}` as SpecialSoundSlotId;
    await this.playSlot(slotId);
  }

  async playSpecialStartForParty(partyId: PartyId): Promise<void> {
    if (this.muted) return;
    const syncCtx = this.unlockSync();
    if (!this.initialized) await this.init();
    const ctx =
      syncCtx && syncCtx.state === 'running'
        ? syncCtx
        : await this.ensureRunningContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (partyId === 'tattiman') {
      // Dirty Man: Comical Scooty Horn "Peep-Peep!" + engine rev windup
      [0, 0.12].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(idx === 0 ? 640 : 720, now + offset);
        osc.frequency.exponentialRampToValueAtTime(590, now + offset + 0.08);
        gain.gain.setValueAtTime(0.2, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.1);
      });
      return;
    }

    const baseFreq =
      partyId === 'pangu'
        ? 140
        : partyId === 'doublefire'
        ? 280
        : partyId === 'sukhaman'
        ? 440
        : 240;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = partyId === 'sukhaman' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.1, now + 0.25);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  async playProjectileImpactForParty(partyId: PartyId): Promise<void> {
    if (this.muted) return;
    const syncCtx = this.unlockSync();
    const ctx =
      syncCtx && syncCtx.state === 'running'
        ? syncCtx
        : await this.ensureRunningContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playNoiseBurst(
      ctx,
      partyId === 'doublefire' ? 0.34 : 0.38,
      0.42,
      partyId === 'sukhaman' ? 1400 : 520
    );
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = partyId === 'sukhaman' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(partyId === 'tattiman' ? 210 : 175, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.32);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  private getOrCreateObjectUrl(entry: CustomSoundEntry): string {
    const existing = this.objectUrls.get(entry.slotId);
    if (existing) return existing;
    const blob = new Blob([entry.data], { type: entry.mimeType || 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    this.objectUrls.set(entry.slotId, url);
    return url;
  }

  private async playViaHtmlAudio(entry: CustomSoundEntry): Promise<boolean> {
    if (typeof Audio === 'undefined') return false;
    try {
      const url = this.getOrCreateObjectUrl(entry);
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, entry.volume ?? 1));
      if (entry.slotId.startsWith('victory')) {
        this.stopVictorySound();
        this.activeVictoryHtmlAudio = audio;
      } else if (entry.slotId.startsWith('special_')) {
        this.stopSpecialSound();
        this.activeSpecialHtmlAudio = audio;
      }
      await audio.play();
      return true;
    } catch {
      return false;
    }
  }

  private startDecodedBuffer(
    ctx: AudioContext,
    slotId: SoundSlotId,
    buf: AudioBuffer,
    volume: number
  ): void {
    if (slotId.startsWith('victory')) {
      this.stopVictorySound();
    } else if (slotId.startsWith('special_')) {
      this.stopSpecialSound();
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0.05, Math.min(1.5, volume));
    src.connect(gain);
    gain.connect(ctx.destination);

    if (slotId.startsWith('victory')) {
      this.activeVictorySource = src;
      src.onended = () => {
        if (this.activeVictorySource === src) {
          this.activeVictorySource = null;
        }
      };
    } else if (slotId.startsWith('special_')) {
      this.activeSpecialSource = src;
      src.onended = () => {
        if (this.activeSpecialSource === src) {
          this.activeSpecialSource = null;
        }
      };
    }

    src.start(0);
  }

  async playSlot(slotId: SoundSlotId): Promise<void> {
    if (this.muted) return;
    const syncCtx = this.unlockSync();

    // Fast synchronous path if already initialized & decoded (zero latency on mobile)
    const fastCustom = this.customEntries.get(slotId);
    const fastBuf = this.decodedBuffers.get(slotId);
    if (fastCustom && fastBuf && syncCtx && syncCtx.state === 'running') {
      this.startDecodedBuffer(syncCtx, slotId, fastBuf, fastCustom.volume ?? 1);
      return;
    }

    if (!this.initialized) {
      await this.init();
    }

    const custom = this.customEntries.get(slotId);
    if (custom) {
      const ctx =
        syncCtx && syncCtx.state === 'running'
          ? syncCtx
          : await this.ensureRunningContext();
      if (ctx) {
        try {
          let buf = this.decodedBuffers.get(slotId);
          if (!buf) {
            const copy = custom.data.slice(0);
            buf = await ctx.decodeAudioData(copy);
            this.decodedBuffers.set(slotId, buf);
          }
          this.startDecodedBuffer(ctx, slotId, buf, custom.volume ?? 1);
          return;
        } catch {
          // Fall through to HTML5 Audio element fallback
        }
      }

      const played = await this.playViaHtmlAudio(custom);
      if (played) return;
    }

    const ctx =
      syncCtx && syncCtx.state === 'running'
        ? syncCtx
        : await this.ensureRunningContext();
    if (!ctx) return;
    this.playSynth(ctx, slotId);
  }

  private playNoiseBurst(
    ctx: AudioContext,
    duration: number,
    volume: number,
    filterFreq: number,
    delay = 0
  ): void {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buf = ctx.createBuffer(1, length, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const startAt = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(startAt);
  }

  private playSynth(ctx: AudioContext, slotId: SoundSlotId): void {
    const now = ctx.currentTime;

    if (slotId === 'light_hit') {
      this.playNoiseBurst(ctx, 0.09, 0.36, 1650);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340 + Math.random() * 55, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
      return;
    }

    if (slotId === 'heavy_hit') {
      this.playNoiseBurst(ctx, 0.16, 0.48, 1050);
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      sub.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.24);
      sub.frequency.setValueAtTime(155, now);
      sub.frequency.exponentialRampToValueAtTime(52, now + 0.26);
      gain.gain.setValueAtTime(0.48, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      sub.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      sub.start(now);
      osc.stop(now + 0.29);
      sub.stop(now + 0.29);
      return;
    }

    if (slotId === 'block') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(330, now + 0.09);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
      return;
    }

    if (slotId === 'jump_dash') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.11);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
      return;
    }

    if (slotId === 'round_bell') {
      [587, 880, 1174].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.75);
      });
      return;
    }

    if (slotId === 'ko_impact') {
      this.playNoiseBurst(ctx, 0.45, 0.44, 600);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
      return;
    }

    if (slotId === 'super_finisher') {
      this.playNoiseBurst(ctx, 0.28, 0.3, 1200);
      [260, 390, 520, 780].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        osc.frequency.exponentialRampToValueAtTime(
          freq * 1.5,
          now + idx * 0.045 + 0.24
        );
        gain.gain.setValueAtTime(0.24, now + idx * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.3);
      });
      return;
    }

    // Character-tuned Special Attack synths when no custom dialogue is uploaded
    if (slotId === 'special_pangu') {
      // Pangu Man Thunder Kick: deep thunder crack + foot cannon boom
      this.playNoiseBurst(ctx, 0.26, 0.4, 420);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.34);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
      return;
    }

    if (slotId === 'special_doublefire') {
      // Double Fire: twin roaring flame bursts
      this.playNoiseBurst(ctx, 0.2, 0.32, 950, 0);
      this.playNoiseBurst(ctx, 0.22, 0.34, 1300, 0.08);
      [320, 460].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + i * 0.07);
        osc.frequency.exponentialRampToValueAtTime(f * 2.2, now + i * 0.07 + 0.18);
        gain.gain.setValueAtTime(0.24, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.24);
      });
      return;
    }

    if (slotId === 'special_tattiman') {
      // Dirty Man Scooty Rocket: turbo scooter rev + ascending rocket whistle
      this.playNoiseBurst(ctx, 0.22, 0.28, 1600);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.3);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
      return;
    }

    if (slotId === 'special_sukhaman') {
      // Sukha Man Purple Energy Blast: electric laser-orb sweep
      this.playNoiseBurst(ctx, 0.26, 0.26, 2200);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.32);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.37);
      return;
    }

    if (slotId === 'special' || slotId.startsWith('special_')) {
      const baseMap: Record<string, number> = {
        special_bjp: 310,
        special_congress: 260,
        special_cockroach: 520,
        special_jhadu: 390,
        special_samosa: 210,
        special_wifi: 640,
      };
      const base = baseMap[slotId] ?? 260;
      this.playNoiseBurst(ctx, 0.14, 0.22, 1100);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 2.6, now + 0.15);
      osc.frequency.exponentialRampToValueAtTime(base * 1.1, now + 0.32);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
      return;
    }

    // Celebratory Victory Fanfare (Default when no custom victory audio uploaded)
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.52, 1567.98];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.09;
      osc.type = 'triangle';
      sub.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      sub.frequency.setValueAtTime(freq * 0.5, t);
      const dur = i === notes.length - 1 ? 0.75 : 0.34;
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      sub.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      sub.start(t);
      osc.stop(t + dur + 0.03);
      sub.stop(t + dur + 0.03);
    });
  }
}

export const soundEngine = new SoundEngine();
