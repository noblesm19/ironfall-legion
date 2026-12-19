export type UnitKind =
  | 'ally_knight'
  | 'ally_archer'
  | 'ally_mage'
  | 'enemy_goblin'
  | 'enemy_orc'
  | 'enemy_boss'
  | 'raid_dragon'
  | 'hero';

export type HeroId =
  | 'valeria'
  | 'kael'
  | 'morgath'
  | 'bjorn'
  | 'nyx'
  | 'seraphina';

export type HeroRole = 'Vanguard' | 'Ranger' | 'Arcane' | 'Support';
export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';

export interface HeroDefinition {
  id: HeroId;
  name: string;
  title: string;
  role: HeroRole;
  rarity: 'Rare' | 'Epic' | 'Legendary';
  portrait: string;
  sprite: UnitKind;
  accentColor: string;
  baseAtk: number;
  baseHp: number;
  range: number;
  attackSpeed: number;
  skillName: string;
  skillDesc: string;
  skillCooldown: number; // seconds
  unlockShards: number;
  unlockStageHint?: number;
}

export interface HeroProgress {
  unlocked: boolean;
  level: number;
  stars: number;
  shards: number;
}

export type UpgradeId =
  | 'legionSize'
  | 'attackPower'
  | 'armorHealth'
  | 'warDrums'
  | 'plunderMastery'
  | 'commanderSmite';

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  subtitle: string;
  baseCost: number;
  costScale: number;
  maxLevel?: number;
  effectText: (level: number) => string;
}

export type RelicId =
  | 'crownOfMidas'
  | 'sunfireBanner'
  | 'titansBulwark'
  | 'hourglassOfWar'
  | 'chronicleOfValor'
  | 'warlordsSignet';

export interface RelicDefinition {
  id: RelicId;
  name: string;
  description: string;
  baseShardCost: number;
  bonusPerLevel: number; // percentage
  accent: string;
}

export interface PatrolMission {
  id: string;
  name: string;
  durationSec: number;
  rewardShards: number;
  rewardGems: number;
  rewardGoldMult: number;
  difficulty: 'Scout' | 'Skirmish' | 'Expedition';
}

export interface ActivePatrol {
  missionId: string;
  heroId: HeroId;
  startedAt: number;
  endsAt: number;
}

export interface QuestProgress {
  id: string;
  title: string;
  target: number;
  progress: number;
  rewardGems: number;
  claimed: boolean;
}

export interface TroopMix {
  knights: number;
  archers: number;
  mages: number;
}

// --- NEW: World Map & Territory Conquest ---
export type BiomeId =
  | 'bg_highlands'
  | 'bg_emerald_fen'
  | 'bg_ashen_wastes'
  | 'bg_frozen_citadel'
  | 'bg_obsidian_throne'
  | 'bg_arena_colosseum';

export interface TerritoryNode {
  id: string;
  name: string;
  kingdom: string;
  biome: BiomeId;
  xPct: number; // 0..100 on world_map.png
  yPct: number; // 0..100 on world_map.png
  powerReq: number;
  enemyStageEquiv: number;
  warlordName: string;
  goldPerHour: number;
  ironPerHour: number;
  gemsPerHour: number;
  firstClearGems: number;
  firstClearIron: number;
  requires?: string;
}

// --- NEW: Asynchronous PvP Arena ---
export interface ArenaRival {
  id: string;
  commanderName: string;
  guildTag: string;
  elo: number;
  power: number;
  heroes: HeroId[];
  troopCount: number;
  stageEquiv: number;
  rewardElo: number;
  rewardHonor: number;
}

export interface ArenaBattleLogEntry {
  id: string;
  opponentName: string;
  won: boolean;
  eloDelta: number;
  honorGained: number;
  timestamp: number;
}

export interface ArenaState {
  elo: number;
  highestElo: number;
  honorTokens: number;
  tickets: number;
  maxTickets: number;
  lastTicketRegenAt: number;
  wins: number;
  losses: number;
  defenseBannerText: string;
  rivals: ArenaRival[];
  battleLog: ArenaBattleLogEntry[];
}

// --- NEW: War Forge Equipment ---
export type GearSlot = 'banner' | 'weapon' | 'armor' | 'signet';

export interface GearItem {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: Rarity;
  level: number;
  atkPct: number;
  hpPct: number;
  critPct: number;
  goldPct: number;
}

import type { ChatMessage, GuildState, RiftBlessing } from './communityData';
import type { HeroAuraSkinId, TalentId } from './talentsData';

export type BattleStance = 'balanced' | 'charge' | 'shieldwall';

// --- NEW: Battle Mode for Live Canvas ---
export type ActiveBattleMode =
  | { kind: 'campaign' }
  | { kind: 'territory'; territoryId: string }
  | { kind: 'tower'; floor: number }
  | { kind: 'pvp'; rival: ArenaRival }
  | { kind: 'raid_boss' }
  | { kind: 'crimson_rift'; wave: number; blessings: RiftBlessing[] };

// --- NEW: Season Battle Pass & 7-Day Login ---
export interface BattlePassState {
  xp: number;
  premiumUnlocked: boolean;
  claimedFreeTiers: number[];
  claimedPremiumTiers: number[];
}

export interface LoginCalendarState {
  claimedDays: number[]; // 1..7
  lastClaimDate: string; // YYYY-MM-DD
}

export interface MonetizationEntitlements {
  noAdsPass: boolean;
  starterBundleClaimed: boolean;
  vipWarlordPass: boolean;
  permanentGold2x: boolean;
  totalSpentUsd: number;
  lastVipDailyClaim: number;
}

export interface ActiveBoosts {
  goldFrenzyUntil: number;
  speed3xUntil: number;
}

export interface GameState {
  version: number;
  gold: number;
  gems: number;
  relicShards: number;
  forgeIron: number;
  crowns: number;
  stage: number;
  highestStage: number;
  towerFloor: number;
  totalKills: number;
  totalUpgradesBought: number;
  totalSkillsCast: number;
  totalPrestiges: number;
  autoAdvance: boolean;
  autoCastSkills: boolean;
  battleSpeed: 1 | 2 | 3;
  soundMuted: boolean;
  musicEnabled: boolean;
  battleStance: BattleStance;
  screenShakeEnabled: boolean;
  upgrades: Record<UpgradeId, number>;
  troopMix: TroopMix;
  heroes: Record<HeroId, HeroProgress>;
  formation: (HeroId | null)[];
  relics: Record<RelicId, number>;
  talents: Record<TalentId, number>;
  heroSkins: Record<HeroId, { equipped: HeroAuraSkinId; owned: HeroAuraSkinId[] }>;
  activePatrols: ActivePatrol[];
  quests: QuestProgress[];
  conqueredTerritories: string[];
  lastTributeClaimAt: number;
  arena: ArenaState;
  equippedGear: Record<GearSlot, GearItem | null>;
  gearInventory: GearItem[];
  battlePass: BattlePassState;
  loginCalendar: LoginCalendarState;
  commanderName: string;
  guild: GuildState;
  chatMessages: ChatMessage[];
  growthFundUnlocked: boolean;
  claimedGrowthStages: number[];
  claimedEventMilestones: string[];
  claimedAchievements: string[];
  redeemedCodes: string[];
  grandQuestChestClaimed: boolean;
  nextSupplyChestAt: number;
  freeWheelSpinDate: string;
  riftBestWave: number;
  entitlements: MonetizationEntitlements;
  boosts: ActiveBoosts;
  pityCounter: number;
  lastSavedAt: number;
}

export interface SynergyBonus {
  id: string;
  name: string;
  description: string;
  atkMult: number;
  hpMult: number;
  goldMult: number;
}
