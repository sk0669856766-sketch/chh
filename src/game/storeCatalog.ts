import type {
  CosmeticCategory,
  FighterCustomization,
  MissionDef,
  StoreItem,
} from './progressionTypes.ts';

export const COIN_REWARDS = {
  MATCH_VICTORY: 100,
  MATCH_DEFEAT: 30,
  TOURNAMENT_VICTORY: 500,
  DAILY_LOGIN: 50,
  DAILY_MISSION: 150,
  WEEKLY_CHALLENGE: 500,
} as const;

export const XP_REWARDS = {
  MATCH_VICTORY: 120,
  MATCH_DEFEAT: 45,
  TOURNAMENT_VICTORY: 350,
  DAILY_MISSION: 100,
  WEEKLY_CHALLENGE: 300,
} as const;

export const CATEGORY_LABELS: Record<CosmeticCategory, string> = {
  outfit: 'Outfits',
  gloves: 'Gloves',
  shoes: 'Shoes',
  hairstyle: 'Hairstyles',
  accessory: 'Masks & Accessories',
  special_vfx: 'Special Attack Effects',
  victory_anim: 'Victory Animations',
};

export const STORE_CATEGORIES: CosmeticCategory[] = [
  'outfit',
  'gloves',
  'shoes',
  'hairstyle',
  'accessory',
  'special_vfx',
  'victory_anim',
];

export const STORE_CATALOG: StoreItem[] = [
  // 1. OUTFITS
  {
    id: 'outfit_striker_gi',
    name: 'Classic Striker Gi',
    category: 'outfit',
    price: 120,
    rarity: 'Common',
    description: 'Sleeveless ivory Akhada martial gi with crimson sash belt.',
    visual: {
      primaryColor: '#F1F5F9',
      secondaryColor: '#DC2626',
      accentColor: '#F59E0B',
      metalness: 0.08,
      roughness: 0.72,
      styleTag: 'gi_martial',
    },
  },
  {
    id: 'outfit_street_bomber',
    name: 'Street-Brawler Bomber',
    category: 'outfit',
    price: 240,
    rarity: 'Rare',
    description: 'Charcoal & cobalt tactical jacket with neon piped lapels.',
    visual: {
      primaryColor: '#1E293B',
      secondaryColor: '#0F172A',
      accentColor: '#38BDF8',
      metalness: 0.25,
      roughness: 0.45,
      styleTag: 'street_bomber',
    },
  },
  {
    id: 'outfit_royal_sherwani',
    name: 'Royal Akhada Sherwani',
    category: 'outfit',
    price: 420,
    rarity: 'Epic',
    description: 'Deep burgundy embroidered tunic with metallic gold trim & shoulders.',
    visual: {
      primaryColor: '#7F1D1D',
      secondaryColor: '#450A0A',
      accentColor: '#FACC15',
      metalness: 0.35,
      roughness: 0.48,
      styleTag: 'royal_sherwani',
    },
  },
  {
    id: 'outfit_cyber_dangal',
    name: 'Cyber-Dangal Armor',
    category: 'outfit',
    price: 750,
    rarity: 'Legendary',
    description: 'Titanium carbon chest plate with glowing cyan reactor conduits.',
    visual: {
      primaryColor: '#0F172A',
      secondaryColor: '#1E1B4B',
      accentColor: '#22D3EE',
      emissiveColor: '#06B6D4',
      metalness: 0.88,
      roughness: 0.2,
      styleTag: 'cyber_armor',
    },
  },

  // 2. GLOVES
  {
    id: 'gloves_saffron_wraps',
    name: 'Saffron Power Wraps',
    category: 'gloves',
    price: 90,
    rarity: 'Common',
    description: 'Tightly bound saffron-gold cloth hand wraps for bare-knuckle impact.',
    visual: {
      primaryColor: '#EA580C',
      accentColor: '#FDE047',
      metalness: 0.05,
      roughness: 0.8,
      styleTag: 'wraps',
    },
  },
  {
    id: 'gloves_gold_boxing',
    name: 'Champion Leather Gloves',
    category: 'gloves',
    price: 210,
    rarity: 'Rare',
    description: 'Padded crimson leather fight gloves with gold wrist cuffs.',
    visual: {
      primaryColor: '#B91C1C',
      accentColor: '#FACC15',
      metalness: 0.22,
      roughness: 0.32,
      styleTag: 'boxing',
    },
  },
  {
    id: 'gloves_titan_gauntlets',
    name: 'Titan Steel Gauntlets',
    category: 'gloves',
    price: 380,
    rarity: 'Epic',
    description: 'Armored brushed-titanium forearm guards & knuckle plates.',
    visual: {
      primaryColor: '#94A3B8',
      accentColor: '#F59E0B',
      metalness: 0.92,
      roughness: 0.18,
      styleTag: 'gauntlets',
    },
  },
  {
    id: 'gloves_plasma_knuckles',
    name: 'Plasma Neon Knuckles',
    category: 'gloves',
    price: 620,
    rarity: 'Legendary',
    description: 'Superheated cyber-knuckles crackling with electric violet energy.',
    visual: {
      primaryColor: '#1E1B4B',
      accentColor: '#C084FC',
      emissiveColor: '#A855F7',
      metalness: 0.85,
      roughness: 0.2,
      styleTag: 'plasma',
    },
  },

  // 3. SHOES
  {
    id: 'shoes_crimson_hightops',
    name: 'Crimson Sprint High-Tops',
    category: 'shoes',
    price: 95,
    rarity: 'Common',
    description: 'Lightweight red & white arena sneakers engineered for fast footwork.',
    visual: {
      primaryColor: '#DC2626',
      secondaryColor: '#F8FAFC',
      accentColor: '#111827',
      styleTag: 'hightop',
    },
  },
  {
    id: 'shoes_obsidian_boots',
    name: 'Obsidian Combat Boots',
    category: 'shoes',
    price: 200,
    rarity: 'Rare',
    description: 'Heavy-tread matte black tactical boots with steel toe caps.',
    visual: {
      primaryColor: '#111827',
      secondaryColor: '#334155',
      accentColor: '#94A3B8',
      metalness: 0.45,
      styleTag: 'combat_boot',
    },
  },
  {
    id: 'shoes_aerovolt_cyber',
    name: 'Aero-Volt Cyber Boots',
    category: 'shoes',
    price: 360,
    rarity: 'Epic',
    description: 'Sleek futuristic thrusters with glowing cyan sole strips.',
    visual: {
      primaryColor: '#0F172A',
      secondaryColor: '#22D3EE',
      accentColor: '#38BDF8',
      emissiveColor: '#06B6D4',
      metalness: 0.72,
      styleTag: 'cyber_boot',
    },
  },
  {
    id: 'shoes_maharaja_juttis',
    name: 'Maharaja Gold Juttis',
    category: 'shoes',
    price: 540,
    rarity: 'Legendary',
    description: 'Royal curved golden footwear crafted for undisputed champions.',
    visual: {
      primaryColor: '#F59E0B',
      secondaryColor: '#7F1D1D',
      accentColor: '#FEF08A',
      metalness: 0.88,
      roughness: 0.2,
      styleTag: 'royal_jutti',
    },
  },

  // 4. HAIRSTYLES
  {
    id: 'hair_champion_topknot',
    name: 'Champion Top-Knot',
    category: 'hairstyle',
    price: 110,
    rarity: 'Common',
    description: 'Clean undercut sides with a tightly tied warrior top-knot bun.',
    visual: {
      primaryColor: '#0F172A',
      accentColor: '#F59E0B',
      styleTag: 'topknot',
    },
  },
  {
    id: 'hair_blaze_mohawk',
    name: 'Blaze Spiked Mohawk',
    category: 'hairstyle',
    price: 220,
    rarity: 'Rare',
    description: 'Fierce spiked center crest tipped with fiery amber highlights.',
    visual: {
      primaryColor: '#18181B',
      accentColor: '#F97316',
      styleTag: 'mohawk',
    },
  },
  {
    id: 'hair_neon_undercut',
    name: 'Neon-Edge Undercut',
    category: 'hairstyle',
    price: 350,
    rarity: 'Epic',
    description: 'Sculpted cyber-swept hair with electric cyan neon tips.',
    visual: {
      primaryColor: '#090D16',
      accentColor: '#22D3EE',
      emissiveColor: '#06B6D4',
      styleTag: 'neon_undercut',
    },
  },
  {
    id: 'hair_golden_crown',
    name: 'Golden Super-Awakened Hair',
    category: 'hairstyle',
    price: 600,
    rarity: 'Legendary',
    description: 'Radiant golden spiked aura hair surging with championship energy.',
    visual: {
      primaryColor: '#FACC15',
      accentColor: '#FEF08A',
      emissiveColor: '#EAB308',
      styleTag: 'golden_spikes',
    },
  },

  // 5. MASKS & ACCESSORIES
  {
    id: 'acc_headband',
    name: 'Akhada Champion Headband',
    category: 'accessory',
    price: 85,
    rarity: 'Common',
    description: 'Crimson martial headband with trailing fabric tails behind the skull.',
    visual: {
      primaryColor: '#DC2626',
      accentColor: '#FDE047',
      styleTag: 'headband',
    },
  },
  {
    id: 'acc_gold_aviators',
    name: 'Maharaja Gold Aviators',
    category: 'accessory',
    price: 190,
    rarity: 'Rare',
    description: 'Reflective gold-rimmed combat sunglasses with swagger.',
    visual: {
      primaryColor: '#FACC15',
      secondaryColor: '#0F172A',
      accentColor: '#FEF08A',
      metalness: 0.92,
      roughness: 0.12,
      styleTag: 'aviators',
    },
  },
  {
    id: 'acc_carbon_mask',
    name: 'Tactical Carbon Half-Mask',
    category: 'accessory',
    price: 340,
    rarity: 'Epic',
    description: 'Stealth breather mask with glowing cyan side vents.',
    visual: {
      primaryColor: '#111827',
      accentColor: '#22D3EE',
      emissiveColor: '#06B6D4',
      metalness: 0.65,
      roughness: 0.3,
      styleTag: 'carbon_mask',
    },
  },
  {
    id: 'acc_oni_mask',
    name: 'Oni Arena Demon Mask',
    category: 'accessory',
    price: 580,
    rarity: 'Legendary',
    description: 'Fierce gold-fanged crimson battle mask radiating boss intimidation.',
    visual: {
      primaryColor: '#991B1B',
      accentColor: '#FACC15',
      emissiveColor: '#DC2626',
      metalness: 0.55,
      roughness: 0.25,
      styleTag: 'oni_mask',
    },
  },

  // 6. SPECIAL ATTACK EFFECTS
  {
    id: 'vfx_solar_gold',
    name: 'Solar Gold Shockwave',
    category: 'special_vfx',
    price: 180,
    rarity: 'Rare',
    description: 'Transforms special & hit waves into radiant molten gold bursts.',
    visual: {
      primaryColor: '#FACC15',
      accentColor: '#FEF08A',
      emissiveColor: '#F59E0B',
      styleTag: 'solar_gold',
    },
  },
  {
    id: 'vfx_void_violet',
    name: 'Void Violet Nova',
    category: 'special_vfx',
    price: 320,
    rarity: 'Epic',
    description: 'Wraps specials and finishers in crackling dark-violet plasma rings.',
    visual: {
      primaryColor: '#A855F7',
      accentColor: '#E879F9',
      emissiveColor: '#9333EA',
      styleTag: 'void_violet',
    },
  },
  {
    id: 'vfx_emerald_dragon',
    name: 'Emerald Dragon Surge',
    category: 'special_vfx',
    price: 340,
    rarity: 'Epic',
    description: 'High-contrast toxic-emerald storm sparks & emerald aura ring.',
    visual: {
      primaryColor: '#10B981',
      accentColor: '#6EE7B7',
      emissiveColor: '#059669',
      styleTag: 'emerald_dragon',
    },
  },
  {
    id: 'vfx_supernova_plasma',
    name: 'Supernova Crimson Plasma',
    category: 'special_vfx',
    price: 650,
    rarity: 'Legendary',
    description: 'Blinding crimson-cyan supernova shockwaves and dual-tone sparks.',
    visual: {
      primaryColor: '#F43F5E',
      accentColor: '#22D3EE',
      emissiveColor: '#E11D48',
      styleTag: 'supernova_plasma',
    },
  },

  // 7. VICTORY ANIMATIONS
  {
    id: 'victory_thunder_uppercut',
    name: 'Thunder Fist Uppercut',
    category: 'victory_anim',
    price: 150,
    rarity: 'Common',
    description: 'Snaps a skyward uppercut salute then locks into a champion flex.',
    visual: {
      primaryColor: '#F59E0B',
      styleTag: 'victory_thunder_uppercut',
    },
  },
  {
    id: 'victory_royal_salute',
    name: 'Royal Crown Salute',
    category: 'victory_anim',
    price: 260,
    rarity: 'Rare',
    description: 'Crisp chest-bow salute followed by a commanding arm sweep.',
    visual: {
      primaryColor: '#FACC15',
      styleTag: 'victory_royal_salute',
    },
  },
  {
    id: 'victory_champion_backflip',
    name: 'Acrobatic Victory Leap',
    category: 'victory_anim',
    price: 400,
    rarity: 'Epic',
    description: 'Explosive aerial leap into a low martial-arts landing stance.',
    visual: {
      primaryColor: '#38BDF8',
      styleTag: 'victory_champion_backflip',
    },
  },
  {
    id: 'victory_trophy_raise',
    name: 'Legend Dual-Fist Ascend',
    category: 'victory_anim',
    price: 620,
    rarity: 'Legendary',
    description: 'Levitating power-surge celebration raising twin fists to the arena.',
    visual: {
      primaryColor: '#C084FC',
      styleTag: 'victory_trophy_raise',
    },
  },
];

export interface SuitBundle {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
  itemIds: string[];
  customization: FighterCustomization;
}

export const SUIT_BUNDLES: SuitBundle[] = [
  {
    id: 'bundle_dojo_master',
    name: 'Dojo Master',
    subtitle: 'Woven Gi · Wraps · Top-Knot',
    accentColor: '#F59E0B',
    itemIds: [
      'outfit_striker_gi',
      'gloves_saffron_wraps',
      'shoes_crimson_hightops',
      'hair_champion_topknot',
      'acc_headband',
    ],
    customization: {
      outfitId: 'outfit_striker_gi',
      glovesId: 'gloves_saffron_wraps',
      shoesId: 'shoes_crimson_hightops',
      hairstyleId: 'hair_champion_topknot',
      accessoryId: 'acc_headband',
    },
  },
  {
    id: 'bundle_street_brawler',
    name: 'Street Brawler',
    subtitle: 'Bomber Jacket · Boxing · Aviators',
    accentColor: '#38BDF8',
    itemIds: [
      'outfit_street_bomber',
      'gloves_gold_boxing',
      'shoes_obsidian_boots',
      'hair_blaze_mohawk',
      'acc_gold_aviators',
    ],
    customization: {
      outfitId: 'outfit_street_bomber',
      glovesId: 'gloves_gold_boxing',
      shoesId: 'shoes_obsidian_boots',
      hairstyleId: 'hair_blaze_mohawk',
      accessoryId: 'acc_gold_aviators',
    },
  },
  {
    id: 'bundle_maharaja_royal',
    name: 'Maharaja Royal',
    subtitle: 'Silk Sherwani · Juttis · Gauntlets',
    accentColor: '#FACC15',
    itemIds: [
      'outfit_royal_sherwani',
      'gloves_titan_gauntlets',
      'shoes_maharaja_juttis',
      'hair_golden_crown',
      'acc_oni_mask',
    ],
    customization: {
      outfitId: 'outfit_royal_sherwani',
      glovesId: 'gloves_titan_gauntlets',
      shoesId: 'shoes_maharaja_juttis',
      hairstyleId: 'hair_golden_crown',
      accessoryId: 'acc_oni_mask',
    },
  },
  {
    id: 'bundle_cyber_dangal',
    name: 'Cyber-Dangal',
    subtitle: 'Titanium Armor · Plasma · Carbon',
    accentColor: '#22D3EE',
    itemIds: [
      'outfit_cyber_dangal',
      'gloves_plasma_knuckles',
      'shoes_aerovolt_cyber',
      'hair_neon_undercut',
      'acc_carbon_mask',
    ],
    customization: {
      outfitId: 'outfit_cyber_dangal',
      glovesId: 'gloves_plasma_knuckles',
      shoesId: 'shoes_aerovolt_cyber',
      hairstyleId: 'hair_neon_undercut',
      accessoryId: 'acc_carbon_mask',
    },
  },
];

export const STORE_ITEM_MAP: Record<string, StoreItem> = STORE_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, StoreItem>
);

export function getStoreItem(itemId?: string | null): StoreItem | null {
  if (!itemId) return null;
  return STORE_ITEM_MAP[itemId] || null;
}

export function categoryToSlotKey(category: CosmeticCategory): keyof FighterCustomization {
  switch (category) {
    case 'outfit':
      return 'outfitId';
    case 'gloves':
      return 'glovesId';
    case 'shoes':
      return 'shoesId';
    case 'hairstyle':
      return 'hairstyleId';
    case 'accessory':
      return 'accessoryId';
    case 'special_vfx':
      return 'specialVfxId';
    case 'victory_anim':
      return 'victoryAnimId';
  }
}

export const DAILY_MISSIONS: MissionDef[] = [
  {
    id: 'daily_win_2',
    title: 'Akhada Victor',
    description: 'Win 2 matches in any mode (CPU, Tournament, or Online).',
    cycle: 'daily',
    metric: 'wins',
    target: 2,
    coinReward: COIN_REWARDS.DAILY_MISSION,
    xpReward: XP_REWARDS.DAILY_MISSION,
  },
  {
    id: 'daily_punches_10',
    title: 'Rapid Hands',
    description: 'Land 10 punches in live combat.',
    cycle: 'daily',
    metric: 'punches',
    target: 10,
    coinReward: COIN_REWARDS.DAILY_MISSION,
    xpReward: XP_REWARDS.DAILY_MISSION,
  },
  {
    id: 'daily_heavy_5',
    title: 'Heavy Impact',
    description: 'Land 5 heavy attacks on opponents.',
    cycle: 'daily',
    metric: 'heavies',
    target: 5,
    coinReward: COIN_REWARDS.DAILY_MISSION,
    xpReward: XP_REWARDS.DAILY_MISSION,
  },
  {
    id: 'daily_tournament_1',
    title: 'Bracket Contender',
    description: 'Complete 1 Tournament Bracket match.',
    cycle: 'daily',
    metric: 'tournamentMatches',
    target: 1,
    coinReward: COIN_REWARDS.DAILY_MISSION,
    xpReward: XP_REWARDS.DAILY_MISSION,
  },
  {
    id: 'daily_online_1',
    title: 'Arena Challenger',
    description: 'Complete 1 Online Multiplayer match.',
    cycle: 'daily',
    metric: 'onlineMatches',
    target: 1,
    coinReward: COIN_REWARDS.DAILY_MISSION,
    xpReward: XP_REWARDS.DAILY_MISSION,
  },
];

export const WEEKLY_CHALLENGES: MissionDef[] = [
  {
    id: 'weekly_wins_5',
    title: 'Undisputed Weekly Champion',
    description: 'Win 5 matches this week.',
    cycle: 'weekly',
    metric: 'wins',
    target: 5,
    coinReward: COIN_REWARDS.WEEKLY_CHALLENGE,
    xpReward: XP_REWARDS.WEEKLY_CHALLENGE,
  },
  {
    id: 'weekly_tournament_1',
    title: 'Sansad Trophy Conqueror',
    description: 'Win a complete Tournament Grand Finale.',
    cycle: 'weekly',
    metric: 'tournamentWins',
    target: 1,
    coinReward: COIN_REWARDS.WEEKLY_CHALLENGE,
    xpReward: XP_REWARDS.WEEKLY_CHALLENGE,
  },
  {
    id: 'weekly_heavy_25',
    title: 'Knockout Powerhouse',
    description: 'Land 25 heavy attacks this week.',
    cycle: 'weekly',
    metric: 'heavies',
    target: 25,
    coinReward: COIN_REWARDS.WEEKLY_CHALLENGE,
    xpReward: XP_REWARDS.WEEKLY_CHALLENGE,
  },
];

export const ALL_MISSIONS: MissionDef[] = [...DAILY_MISSIONS, ...WEEKLY_CHALLENGES];

// XP Curve: Level 1 -> 0 XP, Level 2 -> 250 XP, Level N -> cumulative 250 * N * (N - 1) / 2
export function xpThresholdForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round((250 * level * (level - 1)) / 2);
}

export function computeLevelFromXp(xp: number): number {
  let lvl = 1;
  while (xp >= xpThresholdForLevel(lvl + 1) && lvl < 99) {
    lvl += 1;
  }
  return lvl;
}
