import { HeroId } from './types';

export interface GuildMember {
  id: string;
  name: string;
  role: 'Leader' | 'Officer' | 'Veteran' | 'Member';
  power: number;
  raidDamage: number;
  online: boolean;
  vipLevel: number;
  avatarHero: HeroId;
}

export interface ChatMessage {
  id: string;
  channel: 'world' | 'guild';
  sender: string;
  guildTag: string;
  vipLevel: number;
  titleBadge?: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  isGiftChest?: boolean;
  giftClaimed?: boolean;
  giftGems?: number;
}

export interface GuildState {
  joined: boolean;
  name: string;
  tag: string;
  level: number;
  xp: number;
  coins: number;
  raidAttemptsLeft: number;
  raidBossHp: number;
  raidBossMaxHp: number;
  raidBossLevel: number;
  playerRaidDamage: number;
  claimedRaidMilestones: number[];
  members: GuildMember[];
}

export interface RiftBlessing {
  id: string;
  name: string;
  desc: string;
  atkBonus: number;
  hpBonus: number;
  critBonus: number;
  speedBonus: number;
  accent: string;
}

export const RIFT_BLESSINGS: RiftBlessing[] = [
  {
    id: 'lightning_crits',
    name: 'Stormcaller Crits',
    desc: '+45% ATK & +18% Crit Chance for this Rift run',
    atkBonus: 0.45,
    hpBonus: 0,
    critBonus: 0.18,
    speedBonus: 0.1,
    accent: '#38bdf8',
  },
  {
    id: 'titan_aegis',
    name: "Titan's Undying Aegis",
    desc: '+85% Army Max HP & +20% ATK for this Rift run',
    atkBonus: 0.2,
    hpBonus: 0.85,
    critBonus: 0,
    speedBonus: 0,
    accent: '#60a5fa',
  },
  {
    id: 'bloodlust_haste',
    name: 'Berserker War Drums',
    desc: '+55% Attack Speed & +35% ATK for this Rift run',
    atkBonus: 0.35,
    hpBonus: 0.15,
    critBonus: 0.1,
    speedBonus: 0.55,
    accent: '#f97316',
  },
  {
    id: 'executioner_edge',
    name: 'Giant Slayer Edge',
    desc: '+75% ATK & +12% Crit Chance for this Rift run',
    atkBonus: 0.75,
    hpBonus: 0,
    critBonus: 0.12,
    speedBonus: 0,
    accent: '#c084fc',
  },
  {
    id: 'solar_blessing',
    name: 'Sunblade Crusade',
    desc: '+40% All Stats (ATK, HP, Speed) for this Rift run',
    atkBonus: 0.4,
    hpBonus: 0.4,
    critBonus: 0.1,
    speedBonus: 0.4,
    accent: '#facc15',
  },
];

export interface GrowthFundMilestone {
  stage: number;
  gems: number;
}

export const GROWTH_FUND_MILESTONES: GrowthFundMilestone[] = [
  { stage: 3, gems: 350 },
  { stage: 8, gems: 550 },
  { stage: 15, gems: 800 },
  { stage: 25, gems: 1200 },
  { stage: 40, gems: 1600 },
  { stage: 60, gems: 2200 },
];

export interface VipTier {
  level: number;
  minSpentUsd: number;
  title: string;
  perkSummary: string;
  atkBonusPct: number;
  goldBonusPct: number;
  chatColor: string;
}

export const VIP_TIERS: VipTier[] = [
  { level: 0, minSpentUsd: 0, title: 'Recruit', perkSummary: 'Base Legion Perks', atkBonusPct: 0, goldBonusPct: 0, chatColor: '#cbd5e1' },
  { level: 1, minSpentUsd: 2.99, title: 'Iron Baron', perkSummary: '+10% Gold & +10% ATK · Silver Chat Badge', atkBonusPct: 10, goldBonusPct: 10, chatColor: '#38bdf8' },
  { level: 2, minSpentUsd: 9.99, title: 'Warlord Count', perkSummary: '+20% Gold & +20% ATK · +1 Guild Raid Attempt', atkBonusPct: 20, goldBonusPct: 20, chatColor: '#c084fc' },
  { level: 3, minSpentUsd: 24.99, title: 'High Duke', perkSummary: '+35% Gold & +35% ATK · Gold Chat Nameplate', atkBonusPct: 35, goldBonusPct: 35, chatColor: '#facc15' },
  { level: 4, minSpentUsd: 49.99, title: 'Imperial Sovereign', perkSummary: '+60% Gold & +55% ATK · Sovereign Crown Aura', atkBonusPct: 55, goldBonusPct: 60, chatColor: '#fb7185' },
];

export function getVipTier(totalSpentUsd: number): VipTier {
  let cur = VIP_TIERS[0];
  for (const t of VIP_TIERS) {
    if (totalSpentUsd >= t.minSpentUsd) cur = t;
  }
  return cur;
}

export interface WheelReward {
  id: string;
  label: string;
  kind: 'gold' | 'gems' | 'iron' | 'shards' | 'hero_seraphina' | 'gear_legendary';
  amount: number;
  weight: number;
  color: string;
}

export const LUCKY_WHEEL_REWARDS: WheelReward[] = [
  { id: 'w_gold', label: '1,200 Gold', kind: 'gold', amount: 1200, weight: 28, color: '#eab308' },
  { id: 'w_iron', label: '55 Forge Iron', kind: 'iron', amount: 55, weight: 24, color: '#fb923c' },
  { id: 'w_gems_50', label: '60 Gems', kind: 'gems', amount: 60, weight: 20, color: '#38bdf8' },
  { id: 'w_shards', label: '18 Relic Shards', kind: 'shards', amount: 18, weight: 15, color: '#c084fc' },
  { id: 'w_hero', label: '6 Seraphina Shards', kind: 'hero_seraphina', amount: 6, weight: 8, color: '#fde047' },
  { id: 'w_jackpot', label: '350 GEM JACKPOT!', kind: 'gems', amount: 350, weight: 3, color: '#f43f5e' },
  { id: 'w_leg_gear', label: 'LEGENDARY GEAR!', kind: 'gear_legendary', amount: 1, weight: 2, color: '#22c55e' },
];

export interface GuildShopItem {
  id: string;
  name: string;
  desc: string;
  costCoins: number;
  rewardKind: 'gems' | 'iron' | 'shards' | 'hero_nyx';
  amount: number;
}

export const GUILD_SHOP_ITEMS: GuildShopItem[] = [
  {
    id: 'gshop_iron',
    name: 'Guild Armory Ingots',
    desc: '+50 Forge Iron for War Forge crafting',
    costCoins: 75,
    rewardKind: 'iron',
    amount: 50,
  },
  {
    id: 'gshop_shards',
    name: 'Relic Vault Cache',
    desc: '+18 Ancient Relic Shards',
    costCoins: 90,
    rewardKind: 'shards',
    amount: 18,
  },
  {
    id: 'gshop_nyx',
    name: 'Nyx Shadowfang Shards',
    desc: '+6 Hero Shards for Epic Assassin Nyx',
    costCoins: 110,
    rewardKind: 'hero_nyx',
    amount: 6,
  },
  {
    id: 'gshop_gems',
    name: 'Alliance Treasury Gems',
    desc: '+90 Imperial Gems',
    costCoins: 140,
    rewardKind: 'gems',
    amount: 90,
  },
];

export function createInitialGuildState(): GuildState {
  return {
    joined: true,
    name: 'Vanguard of Dawn',
    tag: 'IRON',
    level: 3,
    xp: 420,
    coins: 120,
    raidAttemptsLeft: 3,
    raidBossHp: 42000,
    raidBossMaxHp: 65000,
    raidBossLevel: 1,
    playerRaidDamage: 0,
    claimedRaidMilestones: [],
    members: [
      { id: 'm1', name: 'Lady Astrida', role: 'Leader', power: 18400, raidDamage: 11200, online: true, vipLevel: 3, avatarHero: 'valeria' },
      { id: 'm2', name: 'SunforgeRex', role: 'Officer', power: 12600, raidDamage: 7400, online: true, vipLevel: 2, avatarHero: 'morgath' },
      { id: 'm3', name: 'Kaelen_99', role: 'Veteran', power: 8900, raidDamage: 4400, online: false, vipLevel: 1, avatarHero: 'kael' },
      { id: 'm4', name: 'AegisQueen', role: 'Member', power: 6200, raidDamage: 0, online: true, vipLevel: 0, avatarHero: 'bjorn' },
    ],
  };
}

export function createInitialChatMessages(): ChatMessage[] {
  const now = Date.now();
  return [
    {
      id: 'c1',
      channel: 'world',
      sender: 'SunforgeRex',
      guildTag: 'IRON',
      vipLevel: 2,
      text: 'Just cleared Stage 20 Boss with Valeria + Morgath synergy! Meteor Barrage melts!',
      timestamp: now - 180000,
    },
    {
      id: 'c2',
      channel: 'world',
      sender: 'ShadowValkyrie',
      guildTag: 'APEX',
      vipLevel: 3,
      text: 'Anyone pushing Diamond League in Colosseum tonight? Watch out for Nyx backline!',
      timestamp: now - 95000,
    },
    {
      id: 'c3',
      channel: 'guild',
      sender: 'Lady Astrida',
      guildTag: 'IRON',
      vipLevel: 3,
      text: 'Welcome to Vanguard of Dawn! Hit Ignis the Molten Wyrm in Guild Raid so we unlock the 50% Boss Chest!',
      timestamp: now - 140000,
    },
    {
      id: 'c4',
      channel: 'guild',
      sender: 'SunforgeRex',
      guildTag: 'IRON',
      vipLevel: 2,
      text: 'Dropped an Alliance Feast Chest for everyone — claim your free Gems!',
      timestamp: now - 40000,
      isGiftChest: true,
      giftClaimed: false,
      giftGems: 35,
    },
  ];
}
