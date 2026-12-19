import { GearItem, GearSlot, Rarity } from './types';

// --- War Forge Equipment ---
const GEAR_NAMES: Record<GearSlot, Record<Rarity, string>> = {
  banner: {
    Common: 'Cloth Pennant',
    Rare: 'Silver Lion Standard',
    Epic: 'Sunfire War Banner',
    Legendary: 'Imperial Dragon Standard',
  },
  weapon: {
    Common: 'Tempered Broadsword',
    Rare: 'Runed Claymore',
    Epic: 'Stormforged Halberd',
    Legendary: 'Dawnbreaker Greatsword',
  },
  armor: {
    Common: 'Riveted Brigandine',
    Rare: 'Vanguard Plate',
    Epic: 'Aegis Runemail',
    Legendary: 'Titanforged Cuirass',
  },
  signet: {
    Common: 'Bronze War Ring',
    Rare: 'Sapphire Signet',
    Epic: 'Crownbearer Seal',
    Legendary: 'Emperor Midas Signet',
  },
};

export function rollForgedGear(stage: number, forcedMinRarity?: Rarity): GearItem {
  const slots: GearSlot[] = ['banner', 'weapon', 'armor', 'signet'];
  const slot = slots[Math.floor(Math.random() * slots.length)];

  const r = Math.random();
  let rarity: Rarity =
    r < 0.12 ? 'Legendary' : r < 0.36 ? 'Epic' : r < 0.72 ? 'Rare' : 'Common';

  if (forcedMinRarity === 'Epic' && (rarity === 'Common' || rarity === 'Rare')) {
    rarity = 'Epic';
  } else if (forcedMinRarity === 'Legendary') {
    rarity = 'Legendary';
  }

  const mult = rarity === 'Legendary' ? 3.2 : rarity === 'Epic' ? 2.1 : rarity === 'Rare' ? 1.45 : 1.0;
  const tierScale = 1 + Math.floor(stage / 4) * 0.22;

  return {
    id: `gear_${Date.now()}_${Math.floor(Math.random() * 99999)}`,
    name: GEAR_NAMES[slot][rarity],
    slot,
    rarity,
    level: Math.max(1, Math.floor(stage / 2) + 1),
    atkPct: slot === 'weapon' || slot === 'banner' ? Math.round(14 * mult * tierScale) : Math.round(5 * mult),
    hpPct: slot === 'armor' || slot === 'banner' ? Math.round(16 * mult * tierScale) : Math.round(6 * mult),
    critPct: slot === 'weapon' || slot === 'signet' ? Math.round(3 * mult) : 0,
    goldPct: slot === 'signet' || slot === 'banner' ? Math.round(12 * mult * tierScale) : 0,
  };
}

export function computeGearBonuses(equipped: Record<GearSlot, GearItem | null>) {
  let atkPct = 0;
  let hpPct = 0;
  let critPct = 0;
  let goldPct = 0;
  Object.values(equipped).forEach((item) => {
    if (!item) return;
    atkPct += item.atkPct;
    hpPct += item.hpPct;
    critPct += item.critPct;
    goldPct += item.goldPct;
  });
  return { atkPct, hpPct, critPct, goldPct };
}

// --- 12-Tier Season Battle Pass ---
export interface BattlePassTier {
  tier: number;
  xpReq: number;
  freeLabel: string;
  freeKind: 'gold' | 'gems' | 'iron' | 'shards';
  freeAmount: number;
  premLabel: string;
  premKind: 'gems' | 'iron' | 'shards' | 'gear_epic' | 'hero_seraphina';
  premAmount: number;
}

export const BATTLE_PASS_TIERS: BattlePassTier[] = [
  { tier: 1, xpReq: 50, freeLabel: '250 Gold', freeKind: 'gold', freeAmount: 250, premLabel: '120 Gems', premKind: 'gems', premAmount: 120 },
  { tier: 2, xpReq: 120, freeLabel: '35 Forge Iron', freeKind: 'iron', freeAmount: 35, premLabel: '100 Forge Iron', premKind: 'iron', premAmount: 100 },
  { tier: 3, xpReq: 220, freeLabel: '40 Gems', freeKind: 'gems', freeAmount: 40, premLabel: '25 Relic Shards', premKind: 'shards', premAmount: 25 },
  { tier: 4, xpReq: 350, freeLabel: '12 Relic Shards', freeKind: 'shards', freeAmount: 12, premLabel: 'Epic War Gear', premKind: 'gear_epic', premAmount: 1 },
  { tier: 5, xpReq: 500, freeLabel: '60 Gems', freeKind: 'gems', freeAmount: 60, premLabel: '200 Gems', premKind: 'gems', premAmount: 200 },
  { tier: 6, xpReq: 700, freeLabel: '70 Forge Iron', freeKind: 'iron', freeAmount: 70, premLabel: '10 Seraphina Shards', premKind: 'hero_seraphina', premAmount: 10 },
  { tier: 7, xpReq: 950, freeLabel: '20 Relic Shards', freeKind: 'shards', freeAmount: 20, premLabel: '260 Gems', premKind: 'gems', premAmount: 260 },
  { tier: 8, xpReq: 1250, freeLabel: '90 Gems', freeKind: 'gems', freeAmount: 90, premLabel: 'Epic War Gear', premKind: 'gear_epic', premAmount: 1 },
  { tier: 9, xpReq: 1600, freeLabel: '120 Forge Iron', freeKind: 'iron', freeAmount: 120, premLabel: '50 Relic Shards', premKind: 'shards', premAmount: 50 },
  { tier: 10, xpReq: 2000, freeLabel: '150 Gems', freeKind: 'gems', freeAmount: 150, premLabel: '15 Seraphina Shards', premKind: 'hero_seraphina', premAmount: 15 },
];

// --- 7-Day Daily Login Rewards ---
export interface LoginRewardDay {
  day: number;
  label: string;
  kind: 'gold' | 'gems' | 'iron' | 'shards' | 'gear_epic' | 'hero_morgath';
  amount: number;
}

export const LOGIN_CALENDAR_DAYS: LoginRewardDay[] = [
  { day: 1, label: '500 Gold', kind: 'gold', amount: 500 },
  { day: 2, label: '100 Gems', kind: 'gems', amount: 100 },
  { day: 3, label: '80 Forge Iron', kind: 'iron', amount: 80 },
  { day: 4, label: '25 Relic Shards', kind: 'shards', amount: 25 },
  { day: 5, label: 'Epic Gear Chest', kind: 'gear_epic', amount: 1 },
  { day: 6, label: '250 Gems', kind: 'gems', amount: 250 },
  { day: 7, label: '12 Morgath Shards', kind: 'hero_morgath', amount: 12 },
];
