import { GameState } from './types';

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  rewardGems: number;
  rewardTitle: string;
  getProgress: (s: GameState) => { current: number; target: number };
}

export const ACHIEVEMENTS_LIST: AchievementDef[] = [
  {
    id: 'ach_kills_100',
    title: 'Blooded Commander',
    desc: 'Slay 100 enemy soldiers across all battles',
    rewardGems: 60,
    rewardTitle: 'Vanguard',
    getProgress: (s) => ({ current: s.totalKills, target: 100 }),
  },
  {
    id: 'ach_stage_10',
    title: 'Highland Conqueror',
    desc: 'Reach Stage 10 and enter the Emerald Fen',
    rewardGems: 90,
    rewardTitle: 'Conqueror',
    getProgress: (s) => ({ current: s.highestStage, target: 10 }),
  },
  {
    id: 'ach_territory_2',
    title: 'Lord of the Realm',
    desc: 'Conquer 2 Territories on the World Map',
    rewardGems: 110,
    rewardTitle: 'Warlord',
    getProgress: (s) => ({ current: s.conqueredTerritories.length, target: 2 }),
  },
  {
    id: 'ach_arena_3',
    title: 'Colosseum Champion',
    desc: 'Win 3 Asynchronous PvP Arena battles',
    rewardGems: 120,
    rewardTitle: 'Gladiator',
    getProgress: (s) => ({ current: s.arena.wins, target: 3 }),
  },
  {
    id: 'ach_heroes_3',
    title: 'War Council',
    desc: 'Recruit 3 Legendary Heroes into your roster',
    rewardGems: 130,
    rewardTitle: 'Recruiter',
    getProgress: (s) => ({
      current: Object.values(s.heroes).filter((h) => h.unlocked).length,
      target: 3,
    }),
  },
  {
    id: 'ach_raid_10k',
    title: 'Wyrmbreaker',
    desc: 'Deal 10,000 cumulative damage to Ignis the Molten Wyrm',
    rewardGems: 140,
    rewardTitle: 'Dragonslayer',
    getProgress: (s) => ({ current: s.guild.playerRaidDamage, target: 10000 }),
  },
  {
    id: 'ach_prestige_1',
    title: 'Royal Ascension',
    desc: 'Issue your first Royal Decree Prestige',
    rewardGems: 160,
    rewardTitle: 'Ascendant',
    getProgress: (s) => ({ current: s.totalPrestiges, target: 1 }),
  },
  {
    id: 'ach_stage_30',
    title: 'Emperor of Ironfall',
    desc: 'Conquer Stage 30 across the Frozen Citadel',
    rewardGems: 250,
    rewardTitle: 'Emperor',
    getProgress: (s) => ({ current: s.highestStage, target: 30 }),
  },
];
