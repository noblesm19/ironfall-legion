import { ArenaRival, ArenaState, HeroId } from './types';

export interface ArenaLeague {
  name: string;
  minElo: number;
  color: string;
  dailyGems: number;
}

export const ARENA_LEAGUES: ArenaLeague[] = [
  { name: 'Bronze Squire', minElo: 0, color: '#cd7f32', dailyGems: 20 },
  { name: 'Silver Knight', minElo: 1150, color: '#cbd5e1', dailyGems: 40 },
  { name: 'Gold Warlord', minElo: 1350, color: '#facc15', dailyGems: 75 },
  { name: 'Platinum Marshal', minElo: 1650, color: '#38bdf8', dailyGems: 120 },
  { name: 'Diamond Champion', minElo: 2000, color: '#c084fc', dailyGems: 180 },
  { name: 'Imperial Grandmaster', minElo: 2400, color: '#fb7185', dailyGems: 300 },
];

export function getArenaLeague(elo: number): ArenaLeague {
  let current = ARENA_LEAGUES[0];
  for (const l of ARENA_LEAGUES) {
    if (elo >= l.minElo) current = l;
  }
  return current;
}

const COMMANDER_NAMES = [
  'Lord Vaelen',
  'Lady Astrida',
  'Kaelen_99',
  'IronDuke',
  'ShadowValkyrie',
  'CrimsonKhan',
  'ThornBreaker',
  'SunforgeRex',
  'NightwatchX',
  'AegisQueen',
  'DreadKnight7',
  'StormCaller',
  'FrostWarden',
  'GildedWolf',
  'ValorPrime',
];

const GUILD_TAGS = ['[SUN]', '[IRON]', '[APEX]', '[VANG]', '[DAWN]', '[DRGN]', '[KINGS]', '[ASH]'];
const ALL_HERO_IDS: HeroId[] = ['valeria', 'kael', 'bjorn', 'morgath', 'nyx', 'seraphina'];

export function generateArenaRivals(playerElo: number, playerPower: number, playerStage: number): ArenaRival[] {
  const offsets = [-65, 15, 95]; // Easy, Fair, Tough rival
  const pickedNames = [...COMMANDER_NAMES].sort(() => Math.random() - 0.5);
  const pickedGuilds = [...GUILD_TAGS].sort(() => Math.random() - 0.5);

  return offsets.map((eloOff, idx) => {
    const elo = Math.max(900, Math.round(playerElo + eloOff + (Math.random() - 0.5) * 35));
    const powerFactor = idx === 0 ? 0.78 : idx === 1 ? 0.98 : 1.24;
    const power = Math.max(320, Math.round(playerPower * powerFactor));
    const heroCount = idx === 0 ? 1 : idx === 1 ? 2 : Math.min(3, 1 + Math.floor(playerStage / 5));

    const shuffled = [...ALL_HERO_IDS].sort(() => Math.random() - 0.5);
    const heroes = shuffled.slice(0, heroCount);

    return {
      id: `rival_${Date.now()}_${idx}_${Math.floor(Math.random() * 9999)}`,
      commanderName: pickedNames[idx % pickedNames.length],
      guildTag: pickedGuilds[idx % pickedGuilds.length],
      elo,
      power,
      heroes,
      troopCount: Math.min(36, 10 + Math.floor(playerStage * 1.1) + idx * 3),
      stageEquiv: Math.max(1, Math.round(playerStage * (idx === 0 ? 0.85 : idx === 1 ? 1.0 : 1.18))),
      rewardElo: idx === 0 ? 18 : idx === 1 ? 26 : 38,
      rewardHonor: idx === 0 ? 35 : idx === 1 ? 55 : 85,
    };
  });
}

export function createInitialArenaState(): ArenaState {
  return {
    elo: 1000,
    highestElo: 1000,
    honorTokens: 60,
    tickets: 5,
    maxTickets: 5,
    lastTicketRegenAt: Date.now(),
    wins: 0,
    losses: 0,
    defenseBannerText: 'Ironfall Vanguard',
    rivals: generateArenaRivals(1000, 600, 1),
    battleLog: [],
  };
}

export interface HonorShopItem {
  id: string;
  name: string;
  desc: string;
  costHonor: number;
  rewardKind: 'gems' | 'iron' | 'shards' | 'hero_morgath';
  amount: number;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  guildTag: string;
  elo: number;
  highestStage: number;
  vipLevel: number;
  isYou?: boolean;
}

const REALM_TOP_PLAYERS: Omit<LeaderboardEntry, 'rank'>[] = [
  { name: 'Emperor Solarius', guildTag: 'SUN', elo: 2480, highestStage: 68, vipLevel: 4 },
  { name: 'Lady Astrida', guildTag: 'IRON', elo: 2210, highestStage: 59, vipLevel: 3 },
  { name: 'ShadowValkyrie', guildTag: 'APEX', elo: 1940, highestStage: 52, vipLevel: 3 },
  { name: 'CrimsonKhan', guildTag: 'DRGN', elo: 1720, highestStage: 45, vipLevel: 2 },
  { name: 'ValorPrime', guildTag: 'SUN', elo: 1540, highestStage: 38, vipLevel: 2 },
  { name: 'SunforgeRex', guildTag: 'IRON', elo: 1390, highestStage: 31, vipLevel: 2 },
  { name: 'FrostWarden', guildTag: 'APEX', elo: 1240, highestStage: 24, vipLevel: 1 },
  { name: 'Kaelen_99', guildTag: 'IRON', elo: 1120, highestStage: 18, vipLevel: 1 },
  { name: 'ThornBreaker', guildTag: 'VANG', elo: 1030, highestStage: 12, vipLevel: 0 },
  { name: 'AegisQueen', guildTag: 'IRON', elo: 960, highestStage: 8, vipLevel: 0 },
];

export function buildRealmLeaderboard(
  playerName: string,
  guildTag: string,
  elo: number,
  highestStage: number,
  vipLevel: number
): LeaderboardEntry[] {
  const combined = [
    ...REALM_TOP_PLAYERS,
    { name: `${playerName} (You)`, guildTag, elo, highestStage, vipLevel, isYou: true },
  ].sort((a, b) => b.elo - a.elo || b.highestStage - a.highestStage);

  return combined.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

export const HONOR_SHOP_ITEMS: HonorShopItem[] = [
  {
    id: 'honor_iron',
    name: 'Warforge Ingot Crate',
    desc: '+60 Forge Iron for crafting Legendary Gear',
    costHonor: 50,
    rewardKind: 'iron',
    amount: 60,
  },
  {
    id: 'honor_shards',
    name: 'Ancient Relic Pouch',
    desc: '+20 Relic Shards for permanent Relics',
    costHonor: 65,
    rewardKind: 'shards',
    amount: 20,
  },
  {
    id: 'honor_gems',
    name: 'Gladiator Gem Coffer',
    desc: '+75 Imperial Gems',
    costHonor: 90,
    rewardKind: 'gems',
    amount: 75,
  },
  {
    id: 'honor_morgath',
    name: 'Morgath Hero Shards',
    desc: '+5 Shards for Legendary Pyrelord Morgath',
    costHonor: 120,
    rewardKind: 'hero_morgath',
    amount: 5,
  },
];
