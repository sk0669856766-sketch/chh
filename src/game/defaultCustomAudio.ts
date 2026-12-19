import type { SoundSlotId } from './types';

export interface BuiltInDefaultAudio {
  slotId: SoundSlotId;
  url: string;
  fileName: string;
  mimeType: string;
  volume: number;
}

export const DEFAULT_CUSTOM_AUDIO: BuiltInDefaultAudio[] = [
  { slotId: 'special_bjp', url: '/assets/sfx/special_bjp.mp3', fileName: 'chodu-cid-chut.mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'special_cockroach', url: '/assets/sfx/special_cockroach.mp3', fileName: 'chodu-cid-chut.mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'special_congress', url: '/assets/sfx/special_congress.mp3', fileName: 'chodu-cid-chut.mp3', mimeType: 'audio/mpeg', volume: 1 },
  { slotId: 'special_doublefire', url: '/assets/sfx/special_doublefire.mp3', fileName: 'chodu-cid-chut.mp3', mimeType: 'audio/mpeg', volume: 1 },
  { slotId: 'special_jhadu', url: '/assets/sfx/special_jhadu.mp3', fileName: 'chodu-cid-chut.mp3', mimeType: 'audio/mpeg', volume: 1 },
  { slotId: 'special_pangu', url: '/assets/sfx/special_pangu.mp3', fileName: 'chodu-cid-chut.mp3', mimeType: 'audio/mpeg', volume: 1 },
  { slotId: 'special_samosa', url: '/assets/sfx/special_samosa.mp3', fileName: 'chodu-cid-chut.mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'special_sukhaman', url: '/assets/sfx/special_sukhaman.mp3', fileName: 'chodu-cid-chut.mp3', mimeType: 'audio/mpeg', volume: 1 },
  { slotId: 'special_tattiman', url: '/assets/sfx/special_tattiman.mp3', fileName: 'chodu-cid-chut.mp3', mimeType: 'audio/mpeg', volume: 1 },
  { slotId: 'special_wifi', url: '/assets/sfx/special_wifi.mp3', fileName: 'chodu-cid-chut.mp3', mimeType: 'audio/mpeg', volume: 1 },
  { slotId: 'super_finisher', url: '/assets/sfx/super_finisher.mp3', fileName: 'yes daddy  meme template  doja cat  copyright free meme.mp3', mimeType: 'audio/mpeg', volume: 1 },
  { slotId: 'victory_bjp', url: '/assets/sfx/victory_bjp.mp3', fileName: 'amrish poori 3 .mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'victory_cockroach', url: '/assets/sfx/victory_cockroach.mp3', fileName: 'BC Cid.mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'victory_congress', url: '/assets/sfx/victory_congress.mp3', fileName: 'Kitna bhola baccha ye CID audio [vocals].mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'victory_doublefire', url: '/assets/sfx/victory_doublefire.mp3', fileName: 'srk22i.mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'victory_jhadu', url: '/assets/sfx/victory_jhadu.mp3', fileName: 'cid bak chodi mat kr.mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'victory_pangu', url: '/assets/sfx/victory_pangu.mp3', fileName: 'srk 1 .mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'victory_samosa', url: '/assets/sfx/victory_samosa.mp3', fileName: 'MC tum ho CID.mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'victory_sukhaman', url: '/assets/sfx/victory_sukhaman.mp3', fileName: 'Baap hu tera baap.mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'victory_tattiman', url: '/assets/sfx/victory_tattiman.mp3', fileName: 'abe tu thoda sa BKL.mp3', mimeType: 'audio/mpeg', volume: 1.5 },
  { slotId: 'victory_wifi', url: '/assets/sfx/victory_wifi.mp3', fileName: 'lund-pakad-ke-tarazu-ki-tarah-cid.mp3', mimeType: 'audio/mpeg', volume: 1.5 },
];
