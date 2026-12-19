import type { PartyId, StageId } from './types';
import titleKeyArtUrl from '../assets/images/title_key_art_1794567071156.jpg';
import portraitBjp from '../assets/images/portrait_bjp_1794568595546.jpg';
import portraitCongress from '../assets/images/portrait_congress_1794568595261.jpg';
import portraitCockroach from '../assets/images/portrait_cockroach_1794568596690.jpg';
import portraitJhadu from '../assets/images/portrait_jhadu_1794568598132.jpg';
import portraitSamosa from '../assets/images/portrait_samosa_1794568598265.jpg';
import portraitWifi from '../assets/images/portrait_wifi_1794568598897.jpg';
import portraitPangu from '../assets/images/portrait_pangu_1794569584657.jpg';
import portraitDoublefire from '../assets/images/portrait_doublefire_1794569585313.jpg';
import portraitTattiman from '../assets/images/portrait_tattiman_1794569585922.jpg';
import portraitSukhaman from '../assets/images/portrait_sukhaman_1794569585697.jpg';
import arenaSansad from '../assets/images/arena_sansad_akhada_1794567072130.jpg';
import arenaChowk from '../assets/images/arena_chai_chowk_1794567072542.jpg';
import arenaBunker from '../assets/images/arena_cockroach_bunker_1794567072148.jpg';

export const TITLE_KEY_ART_URL = titleKeyArtUrl;

export const FIGHTER_PORTRAITS: Record<PartyId, string> = {
  bjp: portraitBjp,
  congress: portraitCongress,
  cockroach: portraitCockroach,
  jhadu: portraitJhadu,
  samosa: portraitSamosa,
  wifi: portraitWifi,
  pangu: portraitPangu,
  doublefire: portraitDoublefire,
  tattiman: portraitTattiman,
  sukhaman: portraitSukhaman,
};

export interface StageDefinition {
  id: StageId;
  name: string;
  subtitle: string;
  imageUrl: string;
  floorTint: string;
  skyFallback: string;
}

export const STAGES: StageDefinition[] = [
  {
    id: 'sansad',
    name: 'Sansad Akhada',
    subtitle: 'Grand Marigold Courtyard',
    imageUrl: arenaSansad,
    floorTint: '#3B2B1E',
    skyFallback: 'linear-gradient(180deg, #2A193D 0%, #9E4B28 65%, #3B2B1E 100%)',
  },
  {
    id: 'chowk',
    name: 'Chai Chowk',
    subtitle: 'Twilight Rally Street',
    imageUrl: arenaChowk,
    floorTint: '#1F2430',
    skyFallback: 'linear-gradient(180deg, #131B2E 0%, #3E2F42 65%, #1F2430 100%)',
  },
  {
    id: 'bunker',
    name: 'Cockroach Bunker',
    subtitle: 'Secret Drain-Drome HQ',
    imageUrl: arenaBunker,
    floorTint: '#1C221E',
    skyFallback: 'linear-gradient(180deg, #0E1713 0%, #24382A 65%, #1C221E 100%)',
  },
];

export function getStageDef(id: StageId): StageDefinition {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}
