export type TalentId =
  | 'tacticalCooldowns'
  | 'siegeSlayer'
  | 'midasTreasury'
  | 'masterSmith'
  | 'colosseumGlory'
  | 'royalCrit';

export interface TalentDefinition {
  id: TalentId;
  name: string;
  desc: string;
  maxRank: number;
  bonusPerRank: number; // percentage
  accent: string;
}

export const IMPERIAL_TALENTS: TalentDefinition[] = [
  {
    id: 'tacticalCooldowns',
    name: 'Tactical Mastery',
    desc: 'Reduces all Legendary Hero Ultimate cooldowns',
    maxRank: 5,
    bonusPerRank: 8,
    accent: '#38bdf8',
  },
  {
    id: 'siegeSlayer',
    name: 'Boss & Dragon Slayer',
    desc: 'Bonus damage against Stage Bosses, Warlords & Raid Dragon',
    maxRank: 5,
    bonusPerRank: 18,
    accent: '#fb7185',
  },
  {
    id: 'midasTreasury',
    name: 'Midas Treasury',
    desc: 'Increases all Gold earned from fallen units & offline loot',
    maxRank: 5,
    bonusPerRank: 15,
    accent: '#facc15',
  },
  {
    id: 'royalCrit',
    name: 'Executioner Precision',
    desc: 'Boosts Army & Hero Critical Hit Chance',
    maxRank: 5,
    bonusPerRank: 4,
    accent: '#fb923c',
  },
  {
    id: 'masterSmith',
    name: 'Masterwork Forging',
    desc: 'Boosts War Forge Epic/Legendary luck & Iron from stages',
    maxRank: 5,
    bonusPerRank: 12,
    accent: '#c084fc',
  },
  {
    id: 'colosseumGlory',
    name: 'Colosseum Glory',
    desc: 'Bonus Arena Honor Tokens & Season Battle Pass XP',
    maxRank: 5,
    bonusPerRank: 15,
    accent: '#4ade80',
  },
];

export type HeroAuraSkinId = 'default' | 'sunfire' | 'obsidian';

export interface HeroAuraSkin {
  id: HeroAuraSkinId;
  name: string;
  desc: string;
  gemCost: number;
  auraColor: string;
  atkBonusPct: number;
}

export const HERO_AURA_SKINS: HeroAuraSkin[] = [
  {
    id: 'default',
    name: 'Royal Vanguard',
    desc: 'Classic Ironfall Legion hero aura',
    gemCost: 0,
    auraColor: '',
    atkBonusPct: 0,
  },
  {
    id: 'sunfire',
    name: 'Sunfire Aureole',
    desc: 'Radiant golden-flame battlefield aura +8% Hero ATK',
    gemCost: 220,
    auraColor: '#fde047',
    atkBonusPct: 8,
  },
  {
    id: 'obsidian',
    name: 'Obsidian Sovereign',
    desc: 'Mythic crimson-violet battlefield aura +15% Hero ATK',
    gemCost: 450,
    auraColor: '#e879f9',
    atkBonusPct: 15,
  },
];

export function computeTotalTalentPoints(highestStage: number, crowns: number): number {
  // Earned from Stage milestones (1 point every 5 stages) + Prestige Crowns (1 per 15 crowns)
  return Math.floor(highestStage / 5) + Math.floor(crowns / 15) + 1;
}

export interface HeroCollectionPassive {
  heroId: 'valeria' | 'kael' | 'morgath' | 'bjorn' | 'nyx' | 'seraphina';
  unlockLevel: number;
  label: string;
}

export const HERO_COLLECTION_PASSIVES: Record<
  'valeria' | 'kael' | 'morgath' | 'bjorn' | 'nyx' | 'seraphina',
  HeroCollectionPassive
> = {
  valeria: { heroId: 'valeria', unlockLevel: 5, label: '+12% All Army HP (Account-Wide)' },
  kael: { heroId: 'kael', unlockLevel: 5, label: '+12% All Army ATK (Account-Wide)' },
  bjorn: { heroId: 'bjorn', unlockLevel: 5, label: '+15% All Army HP (Account-Wide)' },
  morgath: { heroId: 'morgath', unlockLevel: 5, label: '+18% All Army ATK (Account-Wide)' },
  nyx: { heroId: 'nyx', unlockLevel: 5, label: '+6% Army Crit Chance (Account-Wide)' },
  seraphina: { heroId: 'seraphina', unlockLevel: 5, label: '+20% Battle Gold (Account-Wide)' },
};
