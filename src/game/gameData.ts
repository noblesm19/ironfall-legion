import {
  GameState,
  HeroDefinition,
  HeroId,
  PatrolMission,
  QuestProgress,
  RelicDefinition,
  RelicId,
  SynergyBonus,
  UpgradeDefinition,
  UpgradeId,
} from './types';
import { createInitialArenaState } from './arenaData';
import { createInitialChatMessages, createInitialGuildState } from './communityData';
import { computeGearBonuses } from './metaData';

export const HERO_LIST: HeroDefinition[] = [
  {
    id: 'valeria',
    name: 'Valeria',
    title: 'The Sunblade',
    role: 'Vanguard',
    rarity: 'Epic',
    portrait: './assets/heroes/hero_valeria.png',
    sprite: 'ally_knight',
    accentColor: '#f5b942',
    baseAtk: 42,
    baseHp: 420,
    range: 46,
    attackSpeed: 1.15,
    skillName: 'Solar Cleave',
    skillDesc: 'Unleashes a golden shockwave dealing 380% ATK AoE & shields nearby allies.',
    skillCooldown: 9,
    unlockShards: 10,
  },
  {
    id: 'kael',
    name: 'Kael',
    title: 'Stormbow Ranger',
    role: 'Ranger',
    rarity: 'Rare',
    portrait: './assets/heroes/hero_kael.png',
    sprite: 'ally_archer',
    accentColor: '#38bdf8',
    baseAtk: 36,
    baseHp: 260,
    range: 195,
    attackSpeed: 1.45,
    skillName: 'Tempest Volley',
    skillDesc: 'Fires 8 lightning arrows across enemy ranks for 260% ATK each.',
    skillCooldown: 8,
    unlockShards: 10,
  },
  {
    id: 'bjorn',
    name: 'Bjorn',
    title: 'Ironwall Guardian',
    role: 'Vanguard',
    rarity: 'Rare',
    portrait: './assets/heroes/hero_bjorn.png',
    sprite: 'ally_knight',
    accentColor: '#fb923c',
    baseAtk: 30,
    baseHp: 620,
    range: 44,
    attackSpeed: 0.9,
    skillName: 'Aegis Roar',
    skillDesc: 'Slams enemy frontline back & fortifies entire army with +45% defense.',
    skillCooldown: 10,
    unlockShards: 10,
  },
  {
    id: 'morgath',
    name: 'Morgath',
    title: 'Pyrelord Archmage',
    role: 'Arcane',
    rarity: 'Legendary',
    portrait: './assets/heroes/hero_morgath.png',
    sprite: 'ally_mage',
    accentColor: '#f97316',
    baseAtk: 64,
    baseHp: 280,
    range: 185,
    attackSpeed: 0.95,
    skillName: 'Meteor Barrage',
    skillDesc: 'Calls down blazing meteors for 520% ATK massive AoE devastation.',
    skillCooldown: 11,
    unlockShards: 20,
  },
  {
    id: 'nyx',
    name: 'Nyx',
    title: 'Shadowfang Blade',
    role: 'Ranger',
    rarity: 'Epic',
    portrait: './assets/heroes/hero_nyx.png',
    sprite: 'ally_archer',
    accentColor: '#c084fc',
    baseAtk: 56,
    baseHp: 270,
    range: 70,
    attackSpeed: 1.75,
    skillName: 'Phantom Flurry',
    skillDesc: 'Strikes the strongest foe or Boss 5 times for 600% critical damage.',
    skillCooldown: 8.5,
    unlockShards: 15,
  },
  {
    id: 'seraphina',
    name: 'Seraphina',
    title: 'Dawnweaver Cleric',
    role: 'Support',
    rarity: 'Legendary',
    portrait: './assets/heroes/hero_seraphina.png',
    sprite: 'ally_mage',
    accentColor: '#fde047',
    baseAtk: 44,
    baseHp: 390,
    range: 165,
    attackSpeed: 1.1,
    skillName: 'Divine Revival',
    skillDesc: 'Restores 35% HP to all allies & grants +40% War Haste for 5s.',
    skillCooldown: 12,
    unlockShards: 20,
  },
];

export const HERO_MAP: Record<HeroId, HeroDefinition> = HERO_LIST.reduce(
  (acc, h) => {
    acc[h.id] = h;
    return acc;
  },
  {} as Record<HeroId, HeroDefinition>
);

export function getUpgradeMilestoneMult(level: number): number {
  return Math.pow(1.5, Math.floor(level / 10));
}

export function getLegionTierInfo(attackLevel: number): {
  tier: number;
  roman: string;
  name: string;
  color: string;
} {
  if (attackLevel >= 30) return { tier: 4, roman: 'IV', name: 'Mythic Immortals', color: '#fb7185' };
  if (attackLevel >= 20) return { tier: 3, roman: 'III', name: 'Royal Crusaders', color: '#facc15' };
  if (attackLevel >= 10) return { tier: 2, roman: 'II', name: 'Silver Paladins', color: '#38bdf8' };
  return { tier: 1, roman: 'I', name: 'Iron Vanguard', color: '#cbd5e1' };
}

export const UPGRADE_LIST: UpgradeDefinition[] = [
  {
    id: 'legionSize',
    name: 'Legion Size',
    subtitle: 'Deploy more troops per clash',
    baseCost: 45,
    costScale: 1.58,
    maxLevel: 35,
    effectText: (lvl) => `${Math.min(64, 10 + lvl * 2)} Soldiers`,
  },
  {
    id: 'attackPower',
    name: 'Forged Blades',
    subtitle: 'Army ATK · 1.5x Milestone every 10 Lvls',
    baseCost: 25,
    costScale: 1.38,
    effectText: (lvl) => {
      const total = Math.round(((1 + lvl * 0.18) * getUpgradeMilestoneMult(lvl) - 1) * 100);
      const nextMs = (Math.floor(lvl / 10) + 1) * 10;
      return `+${total}% ATK · Next 1.5x @ Lv.${nextMs}`;
    },
  },
  {
    id: 'armorHealth',
    name: 'Ironclad Armor',
    subtitle: 'Army HP · 1.5x Milestone every 10 Lvls',
    baseCost: 25,
    costScale: 1.38,
    effectText: (lvl) => {
      const total = Math.round(((1 + lvl * 0.20) * getUpgradeMilestoneMult(lvl) - 1) * 100);
      const nextMs = (Math.floor(lvl / 10) + 1) * 10;
      return `+${total}% HP · Next 1.5x @ Lv.${nextMs}`;
    },
  },
  {
    id: 'warDrums',
    name: 'War Drums',
    subtitle: 'Boost attack speed & crit rate',
    baseCost: 60,
    costScale: 1.44,
    maxLevel: 40,
    effectText: (lvl) => `+${(lvl * 3).toFixed(0)}% SPD · ${Math.min(65, 8 + lvl * 1.2).toFixed(0)}% CRIT`,
  },
  {
    id: 'plunderMastery',
    name: 'Plunder Mastery',
    subtitle: 'Extra gold from every fallen unit',
    baseCost: 45,
    costScale: 1.42,
    effectText: (lvl) => `+${lvl * 15}% Gold`,
  },
  {
    id: 'commanderSmite',
    name: 'Arcane Smite',
    subtitle: 'Tap battlefield for AoE damage & rally',
    baseCost: 30,
    costScale: 1.36,
    effectText: (lvl) => `${Math.floor(28 * Math.pow(1.28, lvl))} Tap DMG`,
  },
];

export const RELIC_LIST: RelicDefinition[] = [
  {
    id: 'crownOfMidas',
    name: 'Crown of Midas',
    description: 'Permanently increases Gold earned from all battles & offline loot.',
    baseShardCost: 12,
    bonusPerLevel: 25,
    accent: '#facc15',
  },
  {
    id: 'sunfireBanner',
    name: 'Sunfire Banner',
    description: 'Permanently boosts Army & Hero Attack Power across all resets.',
    baseShardCost: 12,
    bonusPerLevel: 20,
    accent: '#fb923c',
  },
  {
    id: 'titansBulwark',
    name: "Titan's Bulwark",
    description: 'Permanently strengthens Army & Hero Max Health.',
    baseShardCost: 12,
    bonusPerLevel: 22,
    accent: '#60a5fa',
  },
  {
    id: 'hourglassOfWar',
    name: 'Hourglass of War',
    description: 'Increases Idle / Offline Gold generation speed.',
    baseShardCost: 15,
    bonusPerLevel: 30,
    accent: '#a78bfa',
  },
  {
    id: 'chronicleOfValor',
    name: 'Chronicle of Valor',
    description: 'Boosts Legendary Hero active skill damage & healing.',
    baseShardCost: 18,
    bonusPerLevel: 25,
    accent: '#f472b6',
  },
  {
    id: 'warlordsSignet',
    name: "Warlord's Signet",
    description: 'Increases Imperial Crowns gained on Royal Decree Prestige.',
    baseShardCost: 20,
    bonusPerLevel: 20,
    accent: '#34d399',
  },
];

export const PATROL_MISSIONS: PatrolMission[] = [
  {
    id: 'border_scout',
    name: 'Border Watch',
    durationSec: 120,
    rewardShards: 8,
    rewardGems: 15,
    rewardGoldMult: 18,
    difficulty: 'Scout',
  },
  {
    id: 'ruins_raider',
    name: 'Sunken Ruins Raid',
    durationSec: 480,
    rewardShards: 22,
    rewardGems: 40,
    rewardGoldMult: 65,
    difficulty: 'Skirmish',
  },
  {
    id: 'citadel_siege',
    name: 'Obsidian Keep Expedition',
    durationSec: 1500,
    rewardShards: 55,
    rewardGems: 95,
    rewardGoldMult: 180,
    difficulty: 'Expedition',
  },
];

export const FORMATION_SLOT_UNLOCK_STAGES = [1, 4, 10, 20];

export function getUpgradeCost(def: UpgradeDefinition, currentLevel: number): number {
  return Math.floor(def.baseCost * Math.pow(def.costScale, currentLevel));
}

export function getBulkUpgradeCost(
  def: UpgradeDefinition,
  currentLevel: number,
  count: number
): { levels: number; totalCost: number } {
  let total = 0;
  let levels = 0;
  const max = def.maxLevel ?? 9999;
  for (let i = 0; i < count; i++) {
    if (currentLevel + i >= max) break;
    total += getUpgradeCost(def, currentLevel + i);
    levels++;
  }
  return { levels, totalCost: total };
}

export function getMaxAffordableUpgrade(
  def: UpgradeDefinition,
  currentLevel: number,
  gold: number
): { levels: number; totalCost: number } {
  let total = 0;
  let levels = 0;
  const max = def.maxLevel ?? 9999;
  while (currentLevel + levels < max && levels < 100) {
    const next = getUpgradeCost(def, currentLevel + levels);
    if (total + next > gold) break;
    total += next;
    levels++;
  }
  return { levels, totalCost: total };
}

export function getRelicUpgradeCost(def: RelicDefinition, level: number): number {
  return Math.floor(def.baseShardCost * Math.pow(1.45, level));
}

export function getHeroUpgradeGoldCost(level: number): number {
  return Math.floor(100 * Math.pow(1.42, level - 1));
}

export function getActiveSynergies(formation: (HeroId | null)[]): SynergyBonus[] {
  const activeHeroes = formation
    .filter((id): id is HeroId => id !== null)
    .map((id) => HERO_MAP[id]);

  const synergies: SynergyBonus[] = [];
  const roles = activeHeroes.map((h) => h.role);
  const vanguardCount = roles.filter((r) => r === 'Vanguard').length;
  const rangedCount = roles.filter((r) => r === 'Ranger' || r === 'Arcane').length;
  const supportCount = roles.filter((r) => r === 'Support').length;

  if (vanguardCount >= 2) {
    synergies.push({
      id: 'iron_wall',
      name: 'Iron Vanguard',
      description: '2+ Vanguards: +30% Army HP',
      atkMult: 1,
      hpMult: 1.3,
      goldMult: 1,
    });
  }
  if (rangedCount >= 2) {
    synergies.push({
      id: 'arcane_tempest',
      name: 'Arcane Tempest',
      description: '2+ Rangers/Arcane: +30% Army ATK',
      atkMult: 1.3,
      hpMult: 1,
      goldMult: 1,
    });
  }
  if (supportCount >= 1 && vanguardCount >= 1) {
    synergies.push({
      id: 'divine_crusade',
      name: 'Divine Crusade',
      description: 'Support + Vanguard: +25% Gold & +15% ATK',
      atkMult: 1.15,
      hpMult: 1,
      goldMult: 1.25,
    });
  }
  if (activeHeroes.length >= 3) {
    synergies.push({
      id: 'war_council',
      name: 'War Council',
      description: '3+ Deployed Heroes: +20% All Stats',
      atkMult: 1.2,
      hpMult: 1.2,
      goldMult: 1.15,
    });
  }
  return synergies;
}

export function computePrestigeCrowns(highestStage: number, relicLevel: number): number {
  if (highestStage < 10) return 0;
  const base = Math.floor(Math.pow(highestStage - 7, 1.25) * 1.4);
  const relicMult = 1 + relicLevel * 0.2;
  return Math.max(4, Math.floor(base * relicMult));
}

export function createInitialQuests(): QuestProgress[] {
  return [
    {
      id: 'q_kills_30',
      title: 'Slay 30 Enemy Soldiers',
      target: 30,
      progress: 0,
      rewardGems: 50,
      claimed: false,
    },
    {
      id: 'q_upgrades_8',
      title: 'Purchase 8 Army Upgrades',
      target: 8,
      progress: 0,
      rewardGems: 40,
      claimed: false,
    },
    {
      id: 'q_stage_5',
      title: 'Conquer Stage 5 Boss',
      target: 5,
      progress: 1,
      rewardGems: 100,
      claimed: false,
    },
    {
      id: 'q_skills_5',
      title: 'Unleash 5 Hero Ultimates',
      target: 5,
      progress: 0,
      rewardGems: 60,
      claimed: false,
    },
    {
      id: 'q_stage_12',
      title: 'Reach Stage 12 (Ashen Wastes)',
      target: 12,
      progress: 1,
      rewardGems: 150,
      claimed: false,
    },
  ];
}

export function computePlayerPower(state: GameState): number {
  const soldiers = Math.min(64, 10 + state.upgrades.legionSize * 2);
  const gear = computeGearBonuses(state.equippedGear);
  const crownPower = 1 + state.crowns * 0.14;
  const atkMult =
    (1 + state.upgrades.attackPower * 0.18) *
    getUpgradeMilestoneMult(state.upgrades.attackPower) *
    (1 + gear.atkPct / 100) *
    crownPower *
    (1 + state.relics.sunfireBanner * 0.25);
  const hpMult =
    (1 + state.upgrades.armorHealth * 0.20) *
    getUpgradeMilestoneMult(state.upgrades.armorHealth) *
    (1 + gear.hpPct / 100) *
    crownPower *
    (1 + state.relics.titansBulwark * 0.25);

  const heroPower = state.formation.reduce((sum, id) => {
    if (!id || !state.heroes[id]?.unlocked) return sum;
    const h = state.heroes[id];
    return sum + 220 * Math.pow(1.15, h.level - 1) * (1 + (h.stars - 1) * 0.55);
  }, 0);

  return Math.round((soldiers * 38 + heroPower) * Math.sqrt(atkMult * hpMult));
}

export function createInitialGameState(): GameState {
  return {
    version: 2,
    gold: 65,
    gems: 160,
    relicShards: 15,
    forgeIron: 45,
    crowns: 0,
    stage: 1,
    highestStage: 1,
    towerFloor: 1,
    totalKills: 0,
    totalUpgradesBought: 0,
    totalSkillsCast: 0,
    totalPrestiges: 0,
    autoAdvance: true,
    autoCastSkills: true,
    battleSpeed: 1,
    soundMuted: false,
    musicEnabled: false,
    battleStance: 'balanced',
    screenShakeEnabled: true,
    upgrades: {
      legionSize: 0,
      attackPower: 0,
      armorHealth: 0,
      warDrums: 0,
      plunderMastery: 0,
      commanderSmite: 0,
    },
    troopMix: {
      knights: 3,
      archers: 2,
      mages: 1,
    },
    heroes: {
      valeria: { unlocked: true, level: 1, stars: 1, shards: 0 },
      kael: { unlocked: false, level: 1, stars: 1, shards: 4 },
      bjorn: { unlocked: false, level: 1, stars: 1, shards: 2 },
      morgath: { unlocked: false, level: 1, stars: 1, shards: 0 },
      nyx: { unlocked: false, level: 1, stars: 1, shards: 0 },
      seraphina: { unlocked: false, level: 1, stars: 1, shards: 0 },
    },
    formation: ['valeria', null, null, null],
    relics: {
      crownOfMidas: 0,
      sunfireBanner: 0,
      titansBulwark: 0,
      hourglassOfWar: 0,
      chronicleOfValor: 0,
      warlordsSignet: 0,
    },
    talents: {
      tacticalCooldowns: 0,
      siegeSlayer: 0,
      midasTreasury: 0,
      royalCrit: 0,
      masterSmith: 0,
      colosseumGlory: 0,
    },
    heroSkins: {
      valeria: { equipped: 'default', owned: ['default'] },
      kael: { equipped: 'default', owned: ['default'] },
      bjorn: { equipped: 'default', owned: ['default'] },
      morgath: { equipped: 'default', owned: ['default'] },
      nyx: { equipped: 'default', owned: ['default'] },
      seraphina: { equipped: 'default', owned: ['default'] },
    },
    activePatrols: [],
    quests: createInitialQuests(),
    conqueredTerritories: [],
    lastTributeClaimAt: Date.now() - 15 * 60 * 1000,
    arena: createInitialArenaState(),
    equippedGear: {
      banner: null,
      weapon: null,
      armor: null,
      signet: null,
    },
    gearInventory: [],
    battlePass: {
      xp: 35,
      premiumUnlocked: false,
      claimedFreeTiers: [],
      claimedPremiumTiers: [],
    },
    loginCalendar: {
      claimedDays: [],
      lastClaimDate: '',
    },
    commanderName: 'Commander',
    guild: createInitialGuildState(),
    chatMessages: createInitialChatMessages(),
    growthFundUnlocked: false,
    claimedGrowthStages: [],
    claimedEventMilestones: [],
    claimedAchievements: [],
    redeemedCodes: [],
    grandQuestChestClaimed: false,
    nextSupplyChestAt: 0,
    freeWheelSpinDate: '',
    riftBestWave: 0,
    entitlements: {
      noAdsPass: false,
      starterBundleClaimed: false,
      vipWarlordPass: false,
      permanentGold2x: false,
      totalSpentUsd: 0,
      lastVipDailyClaim: 0,
    },
    boosts: {
      goldFrenzyUntil: 0,
      speed3xUntil: 0,
    },
    pityCounter: 0,
    lastSavedAt: Date.now(),
  };
}
