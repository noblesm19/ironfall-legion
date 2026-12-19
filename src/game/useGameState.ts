import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FORMATION_SLOT_UNLOCK_STAGES,
  HERO_LIST,
  HERO_MAP,
  PATROL_MISSIONS,
  RELIC_LIST,
  UPGRADE_LIST,
  computePlayerPower,
  computePrestigeCrowns,
  createInitialGameState,
  getBulkUpgradeCost,
  getHeroUpgradeGoldCost,
  getMaxAffordableUpgrade,
  getRelicUpgradeCost,
} from './gameData';
import {
  HONOR_SHOP_ITEMS,
  generateArenaRivals,
} from './arenaData';
import {
  BATTLE_PASS_TIERS,
  LOGIN_CALENDAR_DAYS,
  rollForgedGear,
} from './metaData';
import {
  GROWTH_FUND_MILESTONES,
  GUILD_SHOP_ITEMS,
  LUCKY_WHEEL_REWARDS,
  RiftBlessing,
  WheelReward,
  getVipTier,
} from './communityData';
import { getActiveWarEvent } from './eventsData';
import { ACHIEVEMENTS_LIST } from './achievementsData';
import { HERO_AURA_SKINS, HeroAuraSkinId, IMPERIAL_TALENTS, TalentId, computeTotalTalentPoints } from './talentsData';
import { communityService } from '../services/community';
import {
  WORLD_TERRITORIES,
  computeWorldTributeRates,
} from './worldData';
import {
  ActiveBattleMode,
  ArenaRival,
  BattleStance,
  GameState,
  GearItem,
  HeroId,
  RelicId,
  TroopMix,
  UpgradeId,
} from './types';
import { soundEngine } from '../services/audio';
import { ProductId, STORE_PRODUCTS, monetization } from '../services/monetization';

const SAVE_KEY = 'ironfall_legion_save_v1';

export interface OfflineEarningsReport {
  elapsedSec: number;
  baseGold: number;
  stagesEstimated: number;
}

function loadSavedState(): { state: GameState; offline: OfflineEarningsReport | null } {
  try {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('reset') === '1') {
      localStorage.removeItem(SAVE_KEY);
      window.history.replaceState({}, '', window.location.pathname);
      return { state: createInitialGameState(), offline: null };
    }
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: createInitialGameState(), offline: null };
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialGameState();
    const merged: GameState = {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      troopMix: { ...base.troopMix, ...(parsed.troopMix || {}) },
      heroes: { ...base.heroes, ...(parsed.heroes || {}) },
      relics: { ...base.relics, ...(parsed.relics || {}) },
      talents: { ...base.talents, ...(parsed.talents || {}) },
      heroSkins: { ...base.heroSkins, ...(parsed.heroSkins || {}) },
      arena: { ...base.arena, ...(parsed.arena || {}) },
      equippedGear: { ...base.equippedGear, ...(parsed.equippedGear || {}) },
      battlePass: { ...base.battlePass, ...(parsed.battlePass || {}) },
      loginCalendar: { ...base.loginCalendar, ...(parsed.loginCalendar || {}) },
      guild: { ...base.guild, ...(parsed.guild || {}) },
      entitlements: { ...base.entitlements, ...(parsed.entitlements || {}) },
      boosts: { ...base.boosts, ...(parsed.boosts || {}) },
      formation: Array.isArray(parsed.formation) && parsed.formation.length === 4 ? parsed.formation : base.formation,
      quests: Array.isArray(parsed.quests) && parsed.quests.length > 0 ? parsed.quests : base.quests,
      conqueredTerritories: Array.isArray(parsed.conqueredTerritories) ? parsed.conqueredTerritories : base.conqueredTerritories,
      gearInventory: Array.isArray(parsed.gearInventory) ? parsed.gearInventory : base.gearInventory,
      chatMessages: Array.isArray(parsed.chatMessages) && parsed.chatMessages.length > 0 ? parsed.chatMessages : base.chatMessages,
      claimedGrowthStages: Array.isArray(parsed.claimedGrowthStages) ? parsed.claimedGrowthStages : base.claimedGrowthStages,
      claimedEventMilestones: Array.isArray(parsed.claimedEventMilestones) ? parsed.claimedEventMilestones : base.claimedEventMilestones,
      claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : base.claimedAchievements,
      redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : base.redeemedCodes,
    };

    const elapsedSec = Math.floor((Date.now() - (merged.lastSavedAt || Date.now())) / 1000);
    const maxCapSec = merged.entitlements.vipWarlordPass ? 24 * 3600 : 8 * 3600;
    const cappedSec = Math.min(elapsedSec, maxCapSec);

    if (cappedSec >= 45) {
      const hourglassMult = 1 + merged.relics.hourglassOfWar * 0.3;
      const midasMult = 1 + merged.relics.crownOfMidas * 0.25;
      const permGold = merged.entitlements.permanentGold2x ? 2 : 1;
      const goldPerSec = (4 + merged.stage * 2.5) * Math.pow(1.13, merged.stage - 1) * hourglassMult * midasMult * permGold;
      const baseGold = Math.floor(goldPerSec * cappedSec * 0.65);
      return {
        state: merged,
        offline: {
          elapsedSec: cappedSec,
          baseGold,
          stagesEstimated: Math.max(1, Math.floor(cappedSec / 90)),
        },
      };
    }

    return { state: merged, offline: null };
  } catch {
    return { state: createInitialGameState(), offline: null };
  }
}

export function useGameState() {
  const initial = useRef(loadSavedState());
  const [state, setState] = useState<GameState>(initial.current.state);
  const [offlineReport, setOfflineReport] = useState<OfflineEarningsReport | null>(initial.current.offline);
  const [activeBattleMode, setActiveBattleMode] = useState<ActiveBattleMode>({ kind: 'campaign' });
  const [riftRun, setRiftRun] = useState<{ wave: number; blessings: RiftBlessing[] } | null>(null);
  const [goldPerSec, setGoldPerSec] = useState<number>(0);
  const goldBucketRef = useRef<number>(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => {
      const earned = goldBucketRef.current;
      goldBucketRef.current = 0;
      setGoldPerSec((prev) => Math.round(prev * 0.4 + (earned / 2) * 0.6));
    }, 2000);
    return () => clearInterval(t);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    soundEngine.setMuted(state.soundMuted);
  }, [state.soundMuted]);

  useEffect(() => {
    soundEngine.setMusicEnabled(state.musicEnabled);
  }, [state.musicEnabled]);

  const stateRef = useRef(state);
  stateRef.current = state;
  useEffect(() => {
    const save = () => {
      try {
        localStorage.setItem(
          SAVE_KEY,
          JSON.stringify({ ...stateRef.current, lastSavedAt: Date.now() })
        );
      } catch {
        // ignore storage quota
      }
    };
    const timer = setInterval(save, 4000);
    window.addEventListener('beforeunload', save);
    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', save);
      save();
    };
  }, []);

  const addBonusLoot = useCallback(
    (gems: number, iron: number, label: string) => {
      soundEngine.playVictory();
      setState((prev) => ({
        ...prev,
        gems: prev.gems + gems,
        forgeIron: prev.forgeIron + iron,
      }));
      showToast(label);
    },
    [showToast]
  );

  const addGold = useCallback((amount: number) => {
    if (amount <= 0) return;
    goldBucketRef.current += amount;
    setState((prev) => ({ ...prev, gold: prev.gold + amount }));
  }, []);

  const recordKills = useCallback((count: number) => {
    setState((prev) => {
      const nextKills = prev.totalKills + count;
      return {
        ...prev,
        totalKills: nextKills,
        battlePass: { ...prev.battlePass, xp: prev.battlePass.xp + count },
        quests: prev.quests.map((q) =>
          q.id === 'q_kills_30' ? { ...q, progress: Math.min(q.target, nextKills) } : q
        ),
      };
    });
  }, []);

  const recordHeroSkillCast = useCallback(() => {
    setState((prev) => {
      const nextCasts = prev.totalSkillsCast + 1;
      return {
        ...prev,
        totalSkillsCast: nextCasts,
        quests: prev.quests.map((q) =>
          q.id === 'q_skills_5' ? { ...q, progress: Math.min(q.target, nextCasts) } : q
        ),
      };
    });
  }, []);

  const onStageCleared = useCallback(
    (clearedStage: number, isBoss: boolean, bonusGold: number, bonusGems: number) => {
      setState((prev) => {
        const nextStage = prev.autoAdvance ? clearedStage + 1 : prev.stage;
        const nextHighest = Math.max(prev.highestStage, clearedStage + 1);
        const shardDrop = isBoss ? 6 + Math.floor(clearedStage / 5) * 2 : 0;
        const ironDrop = isBoss ? 14 + clearedStage : 2;

        return {
          ...prev,
          gold: prev.gold + bonusGold,
          gems: prev.gems + bonusGems,
          relicShards: prev.relicShards + shardDrop,
          forgeIron: prev.forgeIron + ironDrop,
          stage: nextStage,
          highestStage: nextHighest,
          battlePass: { ...prev.battlePass, xp: prev.battlePass.xp + (isBoss ? 40 : 12) },
          quests: prev.quests.map((q) => {
            if (q.id === 'q_stage_5') return { ...q, progress: Math.min(q.target, clearedStage) };
            if (q.id === 'q_stage_12') return { ...q, progress: Math.min(q.target, nextHighest) };
            return q;
          }),
        };
      });
    },
    []
  );

  // --- Special Battles (World Map Siege / Tower of Valor / Async PvP Arena) ---
  const launchTerritorySiege = useCallback(
    (territoryId: string) => {
      const node = WORLD_TERRITORIES.find((t) => t.id === territoryId);
      if (!node) return;
      soundEngine.playHeroSkill();
      setActiveBattleMode({ kind: 'territory', territoryId });
      showToast(`Launching siege on ${node.name}!`);
    },
    [showToast]
  );

  const launchTowerFloor = useCallback(() => {
    soundEngine.playHeroSkill();
    setActiveBattleMode({ kind: 'tower', floor: stateRef.current.towerFloor });
    showToast(`Entering Tower of Valor — Floor ${stateRef.current.towerFloor}!`);
  }, [showToast]);

  const launchPvPMatch = useCallback(
    (rival: ArenaRival) => {
      if (stateRef.current.arena.tickets <= 0) {
        showToast('Out of Arena Tickets! Refill or wait.');
        return;
      }
      soundEngine.playHeroSkill();
      setState((prev) => ({
        ...prev,
        arena: { ...prev.arena, tickets: Math.max(0, prev.arena.tickets - 1) },
      }));
      setActiveBattleMode({ kind: 'pvp', rival });
      showToast(`Colosseum clash vs ${rival.commanderName}!`);
    },
    [showToast]
  );

  const launchGuildRaid = useCallback(() => {
    if (stateRef.current.guild.raidAttemptsLeft <= 0) {
      showToast('No Guild Raid attempts left today!');
      return;
    }
    soundEngine.playHeroSkill();
    setState((prev) => ({
      ...prev,
      guild: { ...prev.guild, raidAttemptsLeft: Math.max(0, prev.guild.raidAttemptsLeft - 1) },
    }));
    setActiveBattleMode({ kind: 'raid_boss' });
    showToast('Engaging World Titan: Ignis the Molten Wyrm!');
  }, [showToast]);

  const launchCrimsonRift = useCallback(
    (blessing: RiftBlessing) => {
      const nextWave = riftRun ? riftRun.wave : 1;
      const nextBlessings = riftRun ? [...riftRun.blessings, blessing] : [blessing];
      setRiftRun(null);
      soundEngine.playHeroSkill();
      setActiveBattleMode({ kind: 'crimson_rift', wave: nextWave, blessings: nextBlessings });
      showToast(`Crimson Rift Wave ${nextWave}/3 · ${blessing.name} active!`);
    },
    [riftRun, showToast]
  );

  const handleSpecialBattleComplete = useCallback(
    (mode: ActiveBattleMode, won: boolean, damageDealt = 0) => {
      if (mode.kind === 'raid_boss') {
        const dealt = Math.max(250, Math.round(damageDealt));
        const coinsGain = 45 + Math.floor(dealt / 120);
        const ironGain = 20 + Math.floor(dealt / 250);
        setState((prev) => {
          const nextHp = Math.max(0, prev.guild.raidBossHp - dealt);
          const slain = nextHp <= 0;
          const nextLvl = slain ? prev.guild.raidBossLevel + 1 : prev.guild.raidBossLevel;
          const nextMax = slain ? Math.round(prev.guild.raidBossMaxHp * 1.45) : prev.guild.raidBossMaxHp;
          const raidMsg = {
            id: `raid_${Date.now()}`,
            channel: 'guild' as const,
            sender: prev.commanderName,
            guildTag: prev.guild.tag,
            vipLevel: getVipTier(prev.entitlements.totalSpentUsd).level,
            text: slain
              ? `SLAIN Ignis the Molten Wyrm (Lv.${prev.guild.raidBossLevel}) with ${dealt.toLocaleString()} DMG! +100 Bonus Gems for all!`
              : `Dealt ${dealt.toLocaleString()} DMG to Ignis the Molten Wyrm!`,
            timestamp: Date.now(),
          };
          return {
            ...prev,
            gems: prev.gems + (slain ? 100 : 15),
            forgeIron: prev.forgeIron + ironGain,
            battlePass: { ...prev.battlePass, xp: prev.battlePass.xp + 55 },
            chatMessages: [...prev.chatMessages, raidMsg].slice(-40),
            guild: {
              ...prev.guild,
              coins: prev.guild.coins + coinsGain,
              xp: prev.guild.xp + 90,
              raidBossHp: slain ? nextMax : nextHp,
              raidBossMaxHp: nextMax,
              raidBossLevel: nextLvl,
              playerRaidDamage: prev.guild.playerRaidDamage + dealt,
            },
          };
        });
        showToast(`Guild Raid: ${dealt.toLocaleString()} DMG! +${coinsGain} Guild Coins & +${ironGain} Iron!`);
      } else if (mode.kind === 'crimson_rift') {
        if (won) {
          const ironGain = 18 * mode.wave;
          const shardGain = 6 * mode.wave;
          const gemGain = 20 * mode.wave;
          const isFinalWave = mode.wave >= 3;
          setState((prev) => ({
            ...prev,
            forgeIron: prev.forgeIron + ironGain,
            relicShards: prev.relicShards + shardGain,
            gems: prev.gems + gemGain,
            riftBestWave: Math.max(prev.riftBestWave, mode.wave),
            gearInventory: isFinalWave
              ? [rollForgedGear(prev.stage, 'Epic'), ...prev.gearInventory].slice(0, 16)
              : prev.gearInventory,
            battlePass: { ...prev.battlePass, xp: prev.battlePass.xp + 40 },
          }));
          if (!isFinalWave) {
            showToast(`Rift Wave ${mode.wave}/3 cleared! Draft your next War Blessing!`);
            setTimeout(() => {
              setRiftRun({ wave: mode.wave + 1, blessings: mode.blessings });
            }, 1450);
          } else {
            showToast(`CRIMSON RIFT CONQUERED! +${gemGain} Gems & Epic Gear Chest!`);
          }
        } else {
          showToast(`Crimson Rift Wave ${mode.wave} overwhelmed your legion!`);
        }
      } else if (mode.kind === 'territory') {
        const node = WORLD_TERRITORIES.find((t) => t.id === mode.territoryId);
        if (won && node) {
          setState((prev) => {
            const already = prev.conqueredTerritories.includes(node.id);
            return {
              ...prev,
              conqueredTerritories: already ? prev.conqueredTerritories : [...prev.conqueredTerritories, node.id],
              gems: prev.gems + (already ? 10 : node.firstClearGems),
              forgeIron: prev.forgeIron + (already ? 15 : node.firstClearIron),
              battlePass: { ...prev.battlePass, xp: prev.battlePass.xp + 60 },
            };
          });
          showToast(`Conquered ${node.name}! +${node.firstClearGems} Gems & +${node.firstClearIron} Iron!`);
        } else {
          showToast('Siege repelled! Upgrade your legion & try again.');
        }
      } else if (mode.kind === 'tower') {
        if (won) {
          const ironGain = 22 + mode.floor * 6;
          const gemGain = 25 + mode.floor * 5;
          setState((prev) => ({
            ...prev,
            towerFloor: prev.towerFloor + 1,
            forgeIron: prev.forgeIron + ironGain,
            gems: prev.gems + gemGain,
            battlePass: { ...prev.battlePass, xp: prev.battlePass.xp + 45 },
          }));
          showToast(`Tower Floor ${mode.floor} cleared! +${gemGain} Gems & +${ironGain} Iron!`);
        } else {
          showToast(`Tower Floor ${mode.floor} held strong. Power up!`);
        }
      } else if (mode.kind === 'pvp') {
        const rival = mode.rival;
        const eloDelta = won ? rival.rewardElo : -Math.max(8, Math.floor(rival.rewardElo * 0.45));
        const honorGain = won ? rival.rewardHonor : 10;

        setState((prev) => {
          const nextElo = Math.max(850, prev.arena.elo + eloDelta);
          const nextPower = computePlayerPower(prev);
          const entry = {
            id: `log_${Date.now()}`,
            opponentName: rival.commanderName,
            won,
            eloDelta,
            honorGained: honorGain,
            timestamp: Date.now(),
          };
          return {
            ...prev,
            battlePass: { ...prev.battlePass, xp: prev.battlePass.xp + (won ? 50 : 15) },
            arena: {
              ...prev.arena,
              elo: nextElo,
              highestElo: Math.max(prev.arena.highestElo, nextElo),
              honorTokens: prev.arena.honorTokens + honorGain,
              wins: prev.arena.wins + (won ? 1 : 0),
              losses: prev.arena.losses + (won ? 0 : 1),
              rivals: won ? generateArenaRivals(nextElo, nextPower, prev.stage) : prev.arena.rivals,
              battleLog: [entry, ...prev.arena.battleLog].slice(0, 10),
            },
          };
        });
        showToast(
          won
            ? `Arena Victory vs ${rival.commanderName}! +${eloDelta} ELO · +${honorGain} Honor`
            : `Defeated by ${rival.commanderName} (${eloDelta} ELO · +${honorGain} Honor)`
        );
      }

      // Return UI state to campaign after brief banner
      setTimeout(() => setActiveBattleMode({ kind: 'campaign' }), 1500);
    },
    [showToast]
  );

  // --- World Tribute Vault Claim ---
  const claimWorldTribute = useCallback(() => {
    const s = stateRef.current;
    const rates = computeWorldTributeRates(s.conqueredTerritories);
    if (rates.count === 0) {
      showToast('Conquer a Territory on the World Map first!');
      return;
    }
    const elapsedHrs = Math.min(12, Math.max(0.05, (Date.now() - s.lastTributeClaimAt) / 3600000));
    const goldGain = Math.max(25, Math.floor(rates.goldPerHour * elapsedHrs));
    const ironGain = Math.max(3, Math.floor(rates.ironPerHour * elapsedHrs));
    const gemGain = Math.floor(rates.gemsPerHour * elapsedHrs);

    soundEngine.playVictory();
    setState((prev) => ({
      ...prev,
      gold: prev.gold + goldGain,
      forgeIron: prev.forgeIron + ironGain,
      gems: prev.gems + gemGain,
      lastTributeClaimAt: Date.now(),
    }));
    showToast(`Tribute claimed: +${goldGain}g · +${ironGain} Iron${gemGain > 0 ? ` · +${gemGain} Gems` : ''}`);
  }, [showToast]);

  // --- Arena Actions ---
  const refreshArenaRivals = useCallback(() => {
    setState((prev) => ({
      ...prev,
      arena: {
        ...prev.arena,
        rivals: generateArenaRivals(prev.arena.elo, computePlayerPower(prev), prev.stage),
      },
    }));
    showToast('Scouted 3 new Arena rivals!');
  }, [showToast]);

  const refillArenaTickets = useCallback(async () => {
    const res = await monetization.watchRewardedAd('arena_tickets', stateRef.current.entitlements.noAdsPass);
    if (!res.rewarded) return;
    soundEngine.playCoin();
    setState((prev) => ({
      ...prev,
      arena: { ...prev.arena, tickets: prev.arena.maxTickets },
    }));
    showToast('Arena Tickets fully refilled!');
  }, [showToast]);

  const buyHonorShopItem = useCallback(
    (itemId: string) => {
      const item = HONOR_SHOP_ITEMS.find((i) => i.id === itemId);
      if (!item) return;
      if (stateRef.current.arena.honorTokens < item.costHonor) {
        showToast(`Need ${item.costHonor} Honor Tokens!`);
        return;
      }
      soundEngine.playUpgrade();
      setState((prev) => {
        const next: GameState = {
          ...prev,
          arena: { ...prev.arena, honorTokens: prev.arena.honorTokens - item.costHonor },
        };
        if (item.rewardKind === 'gems') next.gems += item.amount;
        else if (item.rewardKind === 'iron') next.forgeIron += item.amount;
        else if (item.rewardKind === 'shards') next.relicShards += item.amount;
        else if (item.rewardKind === 'hero_morgath') {
          next.heroes = {
            ...prev.heroes,
            morgath: { ...prev.heroes.morgath, shards: prev.heroes.morgath.shards + item.amount },
          };
        }
        return next;
      });
      showToast(`Purchased ${item.name}!`);
    },
    [showToast]
  );

  // --- War Forge Gear ---
  const forgeNewGear = useCallback(
    (useGems = false) => {
      const ironCost = 30;
      const gemCost = 55;
      if (!useGems && stateRef.current.forgeIron < ironCost) {
        showToast(`Need ${ironCost} Forge Iron!`);
        return null;
      }
      if (useGems && stateRef.current.gems < gemCost) {
        showToast(`Need ${gemCost} Gems for Masterwork Forge!`);
        return null;
      }

      const item = rollForgedGear(stateRef.current.stage, useGems ? 'Epic' : undefined);
      soundEngine.playVictory();
      setState((prev) => {
        const curEquipped = prev.equippedGear[item.slot];
        const autoEquip = !curEquipped;
        return {
          ...prev,
          forgeIron: useGems ? prev.forgeIron : prev.forgeIron - ironCost,
          gems: useGems ? prev.gems - gemCost : prev.gems,
          equippedGear: autoEquip
            ? { ...prev.equippedGear, [item.slot]: item }
            : prev.equippedGear,
          gearInventory: autoEquip ? prev.gearInventory : [item, ...prev.gearInventory].slice(0, 16),
        };
      });
      showToast(`Forged ${item.rarity} ${item.name}!`);
      return item;
    },
    [showToast]
  );

  const equipGearItem = useCallback((item: GearItem) => {
    soundEngine.playUpgrade();
    setState((prev) => {
      const displaced = prev.equippedGear[item.slot];
      const nextInv = prev.gearInventory.filter((g) => g.id !== item.id);
      if (displaced) nextInv.unshift(displaced);
      return {
        ...prev,
        equippedGear: { ...prev.equippedGear, [item.slot]: item },
        gearInventory: nextInv.slice(0, 16),
      };
    });
  }, []);

  const autoEquipBestGear = useCallback(() => {
    setState((prev) => {
      const score = (g: GearItem) => g.atkPct * 1.4 + g.hpPct * 1.1 + g.critPct * 3 + g.goldPct * 0.8;
      const pool: GearItem[] = [...prev.gearInventory];
      Object.values(prev.equippedGear).forEach((e) => {
        if (e) pool.push(e);
      });
      if (pool.length === 0) return prev;

      const nextEq = { ...prev.equippedGear };
      const used = new Set<string>();
      (['weapon', 'armor', 'banner', 'signet'] as const).forEach((slot) => {
        const candidates = pool.filter((g) => g.slot === slot).sort((a, b) => score(b) - score(a));
        if (candidates[0]) {
          nextEq[slot] = candidates[0];
          used.add(candidates[0].id);
        }
      });

      const nextInv = pool.filter((g) => !used.has(g.id)).slice(0, 16);
      soundEngine.playUpgrade();
      return { ...prev, equippedGear: nextEq, gearInventory: nextInv };
    });
    showToast('Equipped highest-power War Gear in every slot!');
  }, [showToast]);

  const salvageLowRarityGear = useCallback(() => {
    let gained = 0;
    let count = 0;
    setState((prev) => {
      const keep: GearItem[] = [];
      for (const item of prev.gearInventory) {
        if (item.rarity === 'Common' || item.rarity === 'Rare') {
          gained += item.rarity === 'Rare' ? 14 : 8;
          count++;
        } else {
          keep.push(item);
        }
      }
      if (count === 0) return prev;
      soundEngine.playCoin();
      return { ...prev, forgeIron: prev.forgeIron + gained, gearInventory: keep };
    });
    if (count > 0) showToast(`Salvaged ${count} Common/Rare items for +${gained} Forge Iron!`);
    else showToast('No Common or Rare spare items to salvage.');
  }, [showToast]);

  const salvageGearItem = useCallback(
    (item: GearItem) => {
      const ironBack = item.rarity === 'Legendary' ? 40 : item.rarity === 'Epic' ? 24 : item.rarity === 'Rare' ? 14 : 8;
      soundEngine.playCoin();
      setState((prev) => ({
        ...prev,
        forgeIron: prev.forgeIron + ironBack,
        gearInventory: prev.gearInventory.filter((g) => g.id !== item.id),
      }));
      showToast(`Salvaged ${item.name} for +${ironBack} Forge Iron`);
    },
    [showToast]
  );

  // --- Season Battle Pass ---
  const claimBattlePassTier = useCallback(
    (tierNum: number, premium: boolean) => {
      const tier = BATTLE_PASS_TIERS.find((t) => t.tier === tierNum);
      if (!tier) return;
      const s = stateRef.current;
      if (s.battlePass.xp < tier.xpReq) return;
      if (premium && !s.battlePass.premiumUnlocked) {
        showToast('Unlock Warlord Season Pass in Shop to claim Premium rewards!');
        return;
      }
      const list = premium ? s.battlePass.claimedPremiumTiers : s.battlePass.claimedFreeTiers;
      if (list.includes(tierNum)) return;

      soundEngine.playVictory();
      setState((prev) => {
        const next: GameState = {
          ...prev,
          battlePass: {
            ...prev.battlePass,
            claimedFreeTiers: premium ? prev.battlePass.claimedFreeTiers : [...prev.battlePass.claimedFreeTiers, tierNum],
            claimedPremiumTiers: premium ? [...prev.battlePass.claimedPremiumTiers, tierNum] : prev.battlePass.claimedPremiumTiers,
          },
        };
        if (!premium) {
          if (tier.freeKind === 'gold') next.gold += tier.freeAmount;
          else if (tier.freeKind === 'gems') next.gems += tier.freeAmount;
          else if (tier.freeKind === 'iron') next.forgeIron += tier.freeAmount;
          else if (tier.freeKind === 'shards') next.relicShards += tier.freeAmount;
        } else {
          if (tier.premKind === 'gems') next.gems += tier.premAmount;
          else if (tier.premKind === 'iron') next.forgeIron += tier.premAmount;
          else if (tier.premKind === 'shards') next.relicShards += tier.premAmount;
          else if (tier.premKind === 'gear_epic') {
            next.gearInventory = [rollForgedGear(prev.stage, 'Epic'), ...prev.gearInventory].slice(0, 16);
          } else if (tier.premKind === 'hero_seraphina') {
            next.heroes = {
              ...prev.heroes,
              seraphina: { ...prev.heroes.seraphina, shards: prev.heroes.seraphina.shards + tier.premAmount },
            };
          }
        }
        return next;
      });
      showToast(`Claimed Tier ${tierNum} ${premium ? 'Premium' : 'Free'} reward!`);
    },
    [showToast]
  );

  // --- 7-Day Daily Login Calendar ---
  const claimLoginDay = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    const cal = stateRef.current.loginCalendar;
    if (cal.lastClaimDate === today) {
      showToast('Already claimed today! Come back tomorrow.');
      return;
    }
    const nextDay = (cal.claimedDays.length % 7) + 1;
    const reward = LOGIN_CALENDAR_DAYS.find((d) => d.day === nextDay);
    if (!reward) return;

    soundEngine.playVictory();
    setState((prev) => {
      const next: GameState = {
        ...prev,
        loginCalendar: {
          claimedDays: cal.claimedDays.length >= 7 ? [1] : [...prev.loginCalendar.claimedDays, nextDay],
          lastClaimDate: today,
        },
      };
      if (reward.kind === 'gold') next.gold += reward.amount;
      else if (reward.kind === 'gems') next.gems += reward.amount;
      else if (reward.kind === 'iron') next.forgeIron += reward.amount;
      else if (reward.kind === 'shards') next.relicShards += reward.amount;
      else if (reward.kind === 'gear_epic') {
        next.gearInventory = [rollForgedGear(prev.stage, 'Epic'), ...prev.gearInventory].slice(0, 16);
      } else if (reward.kind === 'hero_morgath') {
        next.heroes = {
          ...prev.heroes,
          morgath: { ...prev.heroes.morgath, shards: prev.heroes.morgath.shards + reward.amount },
        };
      }
      return next;
    });
    showToast(`Day ${nextDay} Login Reward: ${reward.label}!`);
  }, [showToast]);

  // --- Community Chat, Guild Donations, Growth Fund & Lucky Wheel ---
  const sendChatMessage = useCallback((channel: 'world' | 'guild', text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => {
      const vip = getVipTier(prev.entitlements.totalSpentUsd);
      const userMsg = {
        id: `msg_${Date.now()}`,
        channel,
        sender: prev.commanderName,
        guildTag: prev.guild.tag,
        vipLevel: vip.level,
        text: trimmed,
        timestamp: Date.now(),
      };
      return {
        ...prev,
        chatMessages: [...prev.chatMessages, userMsg].slice(-40),
      };
    });

    // Simulate lively guildmate/world reply after a brief beat
    setTimeout(() => {
      const reply = communityService.generateCommunityReply(channel);
      setState((prev) => ({
        ...prev,
        chatMessages: [...prev.chatMessages, reply].slice(-40),
      }));
    }, 1100);
  }, []);

  const claimChatGift = useCallback(
    (msgId: string) => {
      setState((prev) => {
        const target = prev.chatMessages.find((m) => m.id === msgId);
        if (!target || !target.isGiftChest || target.giftClaimed) return prev;
        soundEngine.playVictory();
        const gems = target.giftGems || 35;
        return {
          ...prev,
          gems: prev.gems + gems,
          chatMessages: prev.chatMessages.map((m) =>
            m.id === msgId ? { ...m, giftClaimed: true } : m
          ),
        };
      });
      showToast('Claimed Alliance Gift Chest (+35 Gems)!');
    },
    [showToast]
  );

  const donateToGuild = useCallback(
    (useGems: boolean) => {
      if (!useGems && stateRef.current.gold < 250) {
        showToast('Need 250 Gold to donate!');
        return;
      }
      if (useGems && stateRef.current.gems < 25) {
        showToast('Need 25 Gems for Royal Donation!');
        return;
      }
      soundEngine.playUpgrade();
      setState((prev) => {
        const xpGain = useGems ? 180 : 60;
        const nextXp = prev.guild.xp + xpGain;
        const leveled = nextXp >= prev.guild.level * 500;
        return {
          ...prev,
          gold: useGems ? prev.gold : prev.gold - 250,
          gems: useGems ? prev.gems - 25 : prev.gems,
          guild: {
            ...prev.guild,
            coins: prev.guild.coins + (useGems ? 60 : 20),
            xp: leveled ? nextXp - prev.guild.level * 500 : nextXp,
            level: leveled ? prev.guild.level + 1 : prev.guild.level,
          },
        };
      });
      showToast(useGems ? 'Royal Guild Donation! +60 Guild Coins & +180 XP' : 'Guild Donation! +20 Guild Coins & +60 XP');
    },
    [showToast]
  );

  const renameGuild = useCallback(
    (name: string, tag: string) => {
      const cleanName = name.trim().slice(0, 22);
      const cleanTag = tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
      if (!cleanName || !cleanTag) return;
      setState((prev) => ({
        ...prev,
        guild: { ...prev.guild, name: cleanName, tag: cleanTag },
      }));
      showToast(`Guild updated to [${cleanTag}] ${cleanName}!`);
    },
    [showToast]
  );

  const claimGrowthMilestone = useCallback(
    (stageNum: number) => {
      const ms = GROWTH_FUND_MILESTONES.find((m) => m.stage === stageNum);
      if (!ms) return;
      const s = stateRef.current;
      if (!s.growthFundUnlocked) {
        showToast('Unlock Imperial Growth Fund ($14.99) to claim 6,700 Gems!');
        return;
      }
      if (s.highestStage < stageNum || s.claimedGrowthStages.includes(stageNum)) return;
      soundEngine.playVictory();
      setState((prev) => ({
        ...prev,
        gems: prev.gems + ms.gems,
        claimedGrowthStages: [...prev.claimedGrowthStages, stageNum],
      }));
      showToast(`Growth Fund Stage ${stageNum}: +${ms.gems} Gems!`);
    },
    [showToast]
  );

  const spinLuckyWheel = useCallback(
    async (mode: 'free' | 'ad' | 'gems'): Promise<WheelReward | null> => {
      const today = new Date().toISOString().slice(0, 10);
      if (mode === 'free' && stateRef.current.freeWheelSpinDate === today) {
        showToast('Free spin already used today!');
        return null;
      }
      if (mode === 'gems' && stateRef.current.gems < 40) {
        showToast('Need 40 Gems to spin!');
        return null;
      }
      if (mode === 'ad') {
        const res = await monetization.watchRewardedAd('lucky_wheel', stateRef.current.entitlements.noAdsPass);
        if (!res.rewarded) return null;
      }

      const totalWeight = LUCKY_WHEEL_REWARDS.reduce((s, r) => s + r.weight, 0);
      let roll = Math.random() * totalWeight;
      let picked = LUCKY_WHEEL_REWARDS[0];
      for (const r of LUCKY_WHEEL_REWARDS) {
        roll -= r.weight;
        if (roll <= 0) {
          picked = r;
          break;
        }
      }

      soundEngine.playVictory();
      setState((prev) => {
        const next: GameState = {
          ...prev,
          gems: mode === 'gems' ? prev.gems - 40 : prev.gems,
          freeWheelSpinDate: mode === 'free' ? today : prev.freeWheelSpinDate,
        };
        if (picked.kind === 'gold') next.gold += picked.amount;
        else if (picked.kind === 'gems') next.gems += picked.amount;
        else if (picked.kind === 'iron') next.forgeIron += picked.amount;
        else if (picked.kind === 'shards') next.relicShards += picked.amount;
        else if (picked.kind === 'hero_seraphina') {
          next.heroes = {
            ...prev.heroes,
            seraphina: { ...prev.heroes.seraphina, shards: prev.heroes.seraphina.shards + picked.amount },
          };
        } else if (picked.kind === 'gear_legendary') {
          next.gearInventory = [rollForgedGear(prev.stage, 'Legendary'), ...prev.gearInventory].slice(0, 16);
        }
        return next;
      });
      showToast(`Fortune Wheel: Won ${picked.label}!`);
      return picked;
    },
    [showToast]
  );

  // --- Existing Core Actions ---
  const buyUpgrade = useCallback((id: UpgradeId, mode: 1 | 10 | 'MAX') => {
    const def = UPGRADE_LIST.find((u) => u.id === id);
    if (!def) return;

    setState((prev) => {
      const cur = prev.upgrades[id];
      const calc =
        mode === 'MAX'
          ? getMaxAffordableUpgrade(def, cur, prev.gold)
          : getBulkUpgradeCost(def, cur, mode);

      if (calc.levels <= 0 || prev.gold < calc.totalCost) return prev;
      soundEngine.playUpgrade();
      monetization.triggerHaptic('light');

      const nextBought = prev.totalUpgradesBought + calc.levels;
      return {
        ...prev,
        gold: prev.gold - calc.totalCost,
        totalUpgradesBought: nextBought,
        upgrades: { ...prev.upgrades, [id]: cur + calc.levels },
        quests: prev.quests.map((q) =>
          q.id === 'q_upgrades_8' ? { ...q, progress: Math.min(q.target, nextBought) } : q
        ),
      };
    });
  }, []);

  const setTroopMix = useCallback((key: keyof TroopMix, value: number) => {
    setState((prev) => ({
      ...prev,
      troopMix: { ...prev.troopMix, [key]: Math.max(key === 'knights' ? 1 : 0, Math.min(5, value)) },
    }));
  }, []);

  const upgradeHeroLevel = useCallback((heroId: HeroId) => {
    setState((prev) => {
      const h = prev.heroes[heroId];
      if (!h.unlocked) return prev;
      const cost = getHeroUpgradeGoldCost(h.level);
      if (prev.gold < cost) return prev;
      soundEngine.playUpgrade();
      return {
        ...prev,
        gold: prev.gold - cost,
        heroes: { ...prev.heroes, [heroId]: { ...h, level: h.level + 1 } },
      };
    });
  }, []);

  const promoteHeroStar = useCallback((heroId: HeroId) => {
    setState((prev) => {
      const h = prev.heroes[heroId];
      const def = HERO_MAP[heroId];
      const needed = h.unlocked ? h.stars * 10 : def.unlockShards;
      if (h.shards < needed) return prev;
      soundEngine.playVictory();
      return {
        ...prev,
        heroes: {
          ...prev.heroes,
          [heroId]: {
            ...h,
            unlocked: true,
            stars: h.unlocked ? h.stars + 1 : 1,
            shards: h.shards - needed,
          },
        },
      };
    });
  }, []);

  const toggleHeroInFormation = useCallback((heroId: HeroId) => {
    setState((prev) => {
      if (!prev.heroes[heroId].unlocked) return prev;
      const existingIdx = prev.formation.indexOf(heroId);
      const next = [...prev.formation];
      if (existingIdx !== -1) {
        next[existingIdx] = null;
        return { ...prev, formation: next };
      }
      for (let i = 0; i < 4; i++) {
        const unlocked =
          prev.highestStage >= FORMATION_SLOT_UNLOCK_STAGES[i] ||
          (i === 3 && prev.entitlements.vipWarlordPass);
        if (unlocked && next[i] === null) {
          next[i] = heroId;
          soundEngine.playUpgrade();
          return { ...prev, formation: next };
        }
      }
      return prev;
    });
  }, []);

  const summonHeroes = useCallback(
    (pulls: 1 | 5): { heroId: HeroId; shards: number; unlockedNew: boolean }[] | null => {
      const gemCost = pulls === 5 ? 200 : 45;
      if (stateRef.current.gems < gemCost) {
        showToast(`Need ${gemCost} Gems to summon!`);
        return null;
      }

      const results: { heroId: HeroId; shards: number; unlockedNew: boolean }[] = [];
      let pity = stateRef.current.pityCounter;
      const nextHeroes = { ...stateRef.current.heroes };

      for (let i = 0; i < pulls; i++) {
        pity++;
        let pool = HERO_LIST;
        if (pity >= 10) {
          pool = HERO_LIST.filter((h) => h.rarity === 'Legendary');
          pity = 0;
        } else {
          const r = Math.random();
          if (r < 0.14) pool = HERO_LIST.filter((h) => h.rarity === 'Legendary');
          else if (r < 0.45) pool = HERO_LIST.filter((h) => h.rarity === 'Epic');
          else pool = HERO_LIST.filter((h) => h.rarity === 'Rare');
        }
        const picked = pool[Math.floor(Math.random() * pool.length)];
        const shards = picked.rarity === 'Legendary' ? 8 : picked.rarity === 'Epic' ? 7 : 6;
        const cur = nextHeroes[picked.id];
        const totalShards = cur.shards + shards;
        const unlockedNew = !cur.unlocked && totalShards >= picked.unlockShards;
        nextHeroes[picked.id] = {
          ...cur,
          unlocked: cur.unlocked || unlockedNew,
          shards: unlockedNew ? totalShards - picked.unlockShards : totalShards,
        };
        results.push({ heroId: picked.id, shards, unlockedNew });
      }

      soundEngine.playVictory();
      setState((prev) => ({
        ...prev,
        gems: prev.gems - gemCost,
        pityCounter: pity,
        heroes: nextHeroes,
      }));
      return results;
    },
    [showToast]
  );

  const startPatrol = useCallback((missionId: string, heroId: HeroId) => {
    const mission = PATROL_MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;
    setState((prev) => {
      if (prev.activePatrols.some((p) => p.missionId === missionId || p.heroId === heroId)) {
        return prev;
      }
      const now = Date.now();
      soundEngine.playUpgrade();
      return {
        ...prev,
        activePatrols: [
          ...prev.activePatrols,
          { missionId, heroId, startedAt: now, endsAt: now + mission.durationSec * 1000 },
        ],
      };
    });
  }, []);

  const claimPatrol = useCallback(
    async (missionId: string, instantViaAd = false) => {
      const mission = PATROL_MISSIONS.find((m) => m.id === missionId);
      if (!mission) return;
      if (instantViaAd) {
        const res = await monetization.watchRewardedAd('instant_patrol', stateRef.current.entitlements.noAdsPass);
        if (!res.rewarded) return;
      }
      setState((prev) => {
        const active = prev.activePatrols.find((p) => p.missionId === missionId);
        if (!active) return prev;
        if (!instantViaAd && Date.now() < active.endsAt) return prev;

        const goldReward = Math.floor(
          mission.rewardGoldMult * (12 + prev.stage * 8) * Math.pow(1.13, prev.stage - 1)
        );
        soundEngine.playVictory();
        return {
          ...prev,
          gold: prev.gold + goldReward,
          gems: prev.gems + mission.rewardGems,
          relicShards: prev.relicShards + mission.rewardShards,
          activePatrols: prev.activePatrols.filter((p) => p.missionId !== missionId),
        };
      });
      showToast(`Patrol complete! +${mission.rewardShards} Relic Shards & +${mission.rewardGems} Gems`);
    },
    [showToast]
  );

  const upgradeRelic = useCallback((relicId: RelicId) => {
    const def = RELIC_LIST.find((r) => r.id === relicId);
    if (!def) return;
    setState((prev) => {
      const lvl = prev.relics[relicId];
      const cost = getRelicUpgradeCost(def, lvl);
      if (prev.relicShards < cost) return prev;
      soundEngine.playUpgrade();
      return {
        ...prev,
        relicShards: prev.relicShards - cost,
        relics: { ...prev.relics, [relicId]: lvl + 1 },
      };
    });
  }, []);

  const performPrestige = useCallback(() => {
    const crownsGain = computePrestigeCrowns(
      stateRef.current.highestStage,
      stateRef.current.relics.warlordsSignet
    );
    if (crownsGain <= 0) return;

    soundEngine.playVictory();
    setState((prev) => ({
      ...prev,
      gold: 80,
      stage: 1,
      crowns: prev.crowns + crownsGain,
      totalPrestiges: prev.totalPrestiges + 1,
      upgrades: {
        legionSize: 0,
        attackPower: 0,
        armorHealth: 0,
        warDrums: 0,
        plunderMastery: 0,
        commanderSmite: 0,
      },
    }));
    showToast(`Royal Decree issued! +${crownsGain} Imperial Crowns!`);
  }, [showToast]);

  const claimSupplyChest = useCallback(() => {
    const now = Date.now();
    if (now < stateRef.current.nextSupplyChestAt) return;
    const s = stateRef.current;
    const goldGain = Math.floor((65 + s.stage * 32) * Math.pow(1.24, s.stage - 1));
    const ironGain = 8 + Math.floor(s.stage * 0.6);
    const bonusGems = Math.random() < 0.45 ? 15 : 5;

    soundEngine.playVictory();
    setState((prev) => ({
      ...prev,
      gold: prev.gold + goldGain,
      forgeIron: prev.forgeIron + ironGain,
      gems: prev.gems + bonusGems,
      nextSupplyChestAt: now + 180 * 1000, // 3-minute cooldown
    }));
    showToast(`Supply Chest! +${goldGain}g · +${ironGain} Iron · +${bonusGems} Gems!`);
  }, [showToast]);

  const claimAchievement = useCallback(
    (achId: string) => {
      const def = ACHIEVEMENTS_LIST.find((a) => a.id === achId);
      if (!def) return;
      const s = stateRef.current;
      if (s.claimedAchievements.includes(achId)) return;
      const prog = def.getProgress(s);
      if (prog.current < prog.target) return;

      soundEngine.playVictory();
      setState((prev) => ({
        ...prev,
        gems: prev.gems + def.rewardGems,
        claimedAchievements: [...prev.claimedAchievements, achId],
      }));
      showToast(`Trophy Unlocked: ${def.title}! +${def.rewardGems} Gems`);
    },
    [showToast]
  );

  const claimGrandQuestChest = useCallback(() => {
    const s = stateRef.current;
    if (s.grandQuestChestClaimed) return;
    const doneCount = s.quests.filter((q) => q.claimed).length;
    if (doneCount < s.quests.length) return;
    soundEngine.playVictory();
    setState((prev) => ({
      ...prev,
      gems: prev.gems + 120,
      forgeIron: prev.forgeIron + 40,
      grandQuestChestClaimed: true,
    }));
    showToast('Grand Campaign Chest Claimed! +120 Gems & +40 Forge Iron!');
  }, [showToast]);

  const claimQuest = useCallback((questId: string) => {
    setState((prev) => {
      const q = prev.quests.find((x) => x.id === questId);
      if (!q || q.claimed || q.progress < q.target) return prev;
      soundEngine.playCoin();
      return {
        ...prev,
        gems: prev.gems + q.rewardGems,
        quests: prev.quests.map((x) => (x.id === questId ? { ...x, claimed: true } : x)),
      };
    });
  }, []);

  const claimOfflineEarnings = useCallback(
    async (doubled: boolean) => {
      if (!offlineReport) return;
      if (doubled) {
        const res = await monetization.watchRewardedAd('offline_2x', stateRef.current.entitlements.noAdsPass);
        if (!res.rewarded) return;
      }
      const total = doubled ? offlineReport.baseGold * 2 : offlineReport.baseGold;
      soundEngine.playVictory();
      setState((prev) => ({ ...prev, gold: prev.gold + total }));
      setOfflineReport(null);
      showToast(`Claimed ${doubled ? '2x ' : ''}Idle War Chest!`);
    },
    [offlineReport, showToast]
  );

  const activateRewardedBoost = useCallback(
    async (kind: 'gold_frenzy' | 'speed_3x' | 'free_gems') => {
      const res = await monetization.watchRewardedAd(kind, stateRef.current.entitlements.noAdsPass);
      if (!res.rewarded) return;
      soundEngine.playVictory();
      const now = Date.now();
      if (kind === 'gold_frenzy') {
        setState((prev) => ({
          ...prev,
          boosts: { ...prev.boosts, goldFrenzyUntil: Math.max(now, prev.boosts.goldFrenzyUntil) + 10 * 60 * 1000 },
        }));
        showToast('2x Gold Frenzy active for 10 minutes!');
      } else if (kind === 'speed_3x') {
        setState((prev) => ({
          ...prev,
          battleSpeed: 3,
          boosts: { ...prev.boosts, speed3xUntil: Math.max(now, prev.boosts.speed3xUntil) + 15 * 60 * 1000 },
        }));
        showToast('3x Hyper Battle Speed unlocked for 15 minutes!');
      } else {
        setState((prev) => ({ ...prev, gems: prev.gems + 40 }));
        showToast('+40 Imperial Gems claimed!');
      }
    },
    [showToast]
  );

  const purchaseStoreItem = useCallback(
    async (productId: ProductId) => {
      const product = STORE_PRODUCTS.find((p) => p.id === productId);
      if (!product) return;

      const res = await monetization.purchaseProduct(product);
      if (!res.success) {
        showToast(res.message);
        return;
      }

      soundEngine.playVictory();
      setState((prev) => {
        const nextEnt = {
          ...prev.entitlements,
          totalSpentUsd: prev.entitlements.totalSpentUsd + product.priceUsd,
        };
        let nextGems = prev.gems + (product.gems || 0);
        const nextHeroes = { ...prev.heroes };
        const nextPass = { ...prev.battlePass };

        let nextGrowth = prev.growthFundUnlocked;
        let nextChat = prev.chatMessages;
        let nextGear = prev.gearInventory;
        let nextIron = prev.forgeIron;
        let nextShards = prev.relicShards;

        if (productId === 'no_ads_royal_pass') {
          nextEnt.noAdsPass = true;
        } else if (productId === 'starter_warlord_bundle') {
          nextEnt.starterBundleClaimed = true;
          nextEnt.permanentGold2x = true;
          nextHeroes.kael = { ...nextHeroes.kael, unlocked: true };
        } else if (productId === 'daily_flash_crate') {
          nextIron += 80;
          nextShards += 15;
        } else if (productId === 'season_battle_pass') {
          nextPass.premiumUnlocked = true;
        } else if (productId === 'growth_fund_campaign') {
          nextGrowth = true;
        } else if (productId === 'alliance_feast_chest') {
          const giftMsg = {
            id: `gift_${Date.now()}`,
            channel: 'guild' as const,
            sender: prev.commanderName,
            guildTag: prev.guild.tag,
            vipLevel: getVipTier(nextEnt.totalSpentUsd).level,
            text: `${prev.commanderName} shared an Alliance Feast Chest with the Guild! Claim +35 Free Gems!`,
            timestamp: Date.now(),
            isGiftChest: true,
            giftClaimed: false,
            giftGems: 35,
          };
          nextChat = [...prev.chatMessages, giftMsg].slice(-40);
        } else if (productId === 'mythic_twins_bundle') {
          nextHeroes.morgath = { ...nextHeroes.morgath, unlocked: true };
          nextHeroes.seraphina = { ...nextHeroes.seraphina, unlocked: true };
          nextGear = [rollForgedGear(prev.stage, 'Legendary'), ...prev.gearInventory].slice(0, 16);
        } else if (productId === 'vip_warlord_monthly') {
          nextEnt.vipWarlordPass = true;
          nextGems += 100;
        }

        return {
          ...prev,
          gems: nextGems,
          forgeIron: nextIron,
          relicShards: nextShards,
          heroes: nextHeroes,
          battlePass: nextPass,
          growthFundUnlocked: nextGrowth,
          chatMessages: nextChat,
          gearInventory: nextGear,
          entitlements: nextEnt,
        };
      });
      showToast(res.message);
    },
    [showToast]
  );

  const cycleBattleSpeed = useCallback(() => {
    setState((prev) => {
      const can3x = prev.entitlements.vipWarlordPass || Date.now() < prev.boosts.speed3xUntil;
      const nextSpeed: 1 | 2 | 3 =
        prev.battleSpeed === 1 ? 2 : prev.battleSpeed === 2 && can3x ? 3 : 1;
      return { ...prev, battleSpeed: nextSpeed };
    });
  }, []);

  const changeStage = useCallback((delta: number) => {
    setState((prev) => {
      const target = Math.max(1, Math.min(prev.highestStage, prev.stage + delta));
      if (target === prev.stage) return prev;
      return { ...prev, stage: target };
    });
  }, []);

  const toggleAutoAdvance = useCallback(() => {
    setState((prev) => ({ ...prev, autoAdvance: !prev.autoAdvance }));
  }, []);

  const toggleAutoCast = useCallback(() => {
    setState((prev) => ({ ...prev, autoCastSkills: !prev.autoCastSkills }));
  }, []);

  const buyGuildShopItem = useCallback(
    (itemId: string) => {
      const item = GUILD_SHOP_ITEMS.find((i) => i.id === itemId);
      if (!item) return;
      if (stateRef.current.guild.coins < item.costCoins) {
        showToast(`Need ${item.costCoins} Guild Coins!`);
        return;
      }
      soundEngine.playUpgrade();
      setState((prev) => {
        const next: GameState = {
          ...prev,
          guild: { ...prev.guild, coins: prev.guild.coins - item.costCoins },
        };
        if (item.rewardKind === 'gems') next.gems += item.amount;
        else if (item.rewardKind === 'iron') next.forgeIron += item.amount;
        else if (item.rewardKind === 'shards') next.relicShards += item.amount;
        else if (item.rewardKind === 'hero_nyx') {
          next.heroes = {
            ...prev.heroes,
            nyx: { ...prev.heroes.nyx, shards: prev.heroes.nyx.shards + item.amount },
          };
        }
        return next;
      });
      showToast(`Guild Armory: Purchased ${item.name}!`);
    },
    [showToast]
  );

  const setBattleStance = useCallback(
    (stance: BattleStance) => {
      soundEngine.playUpgrade();
      setState((prev) => ({ ...prev, battleStance: stance }));
      const label =
        stance === 'charge'
          ? 'Vanguard Charge (+22% ATK / -10% HP)'
          : stance === 'shieldwall'
            ? 'Shield Wall (+28% HP / -8% ATK)'
            : 'Balanced Phalanx';
      showToast(`Stance: ${label}`);
    },
    [showToast]
  );

  const setCommanderName = useCallback(
    (name: string) => {
      const clean = name.trim().slice(0, 18);
      if (!clean) return;
      setState((prev) => ({ ...prev, commanderName: clean }));
      showToast(`Commander renamed to ${clean}!`);
    },
    [showToast]
  );

  const toggleScreenShake = useCallback(() => {
    setState((prev) => ({ ...prev, screenShakeEnabled: !prev.screenShakeEnabled }));
  }, []);

  const resetSaveGame = useCallback(() => {
    localStorage.removeItem(SAVE_KEY);
    setState(createInitialGameState());
    setActiveBattleMode({ kind: 'campaign' });
    setRiftRun(null);
    showToast('New Campaign started from Stage 1!');
  }, [showToast]);

  const claimEventMilestone = useCallback(
    (milestoneId: string) => {
      const ev = getActiveWarEvent();
      const ms = ev.milestones.find((m) => m.id === milestoneId);
      if (!ms) return;
      const s = stateRef.current;
      if (s.claimedEventMilestones.includes(milestoneId)) return;
      const currentVal =
        ms.metric === 'kills'
          ? s.totalKills
          : ms.metric === 'skills'
            ? s.totalSkillsCast
            : s.highestStage;
      if (currentVal < ms.target) return;

      soundEngine.playVictory();
      setState((prev) => ({
        ...prev,
        gems: ms.rewardKind === 'gems' ? prev.gems + ms.rewardAmount : prev.gems,
        forgeIron: ms.rewardKind === 'iron' ? prev.forgeIron + ms.rewardAmount : prev.forgeIron,
        relicShards: ms.rewardKind === 'shards' ? prev.relicShards + ms.rewardAmount : prev.relicShards,
        claimedEventMilestones: [...prev.claimedEventMilestones, milestoneId],
      }));
      showToast(`Event Reward Claimed: +${ms.rewardAmount} ${ms.rewardKind.toUpperCase()}!`);
    },
    [showToast]
  );

  const upgradeTalent = useCallback(
    (talentId: TalentId) => {
      const def = IMPERIAL_TALENTS.find((t) => t.id === talentId);
      if (!def) return;
      const s = stateRef.current;
      const totalPts = computeTotalTalentPoints(s.highestStage, s.crowns);
      const spentPts = Object.values(s.talents).reduce((a, b) => a + b, 0);
      if (totalPts - spentPts <= 0) {
        showToast('No Talent Points available — clear Stages or Prestige!');
        return;
      }
      if ((s.talents[talentId] || 0) >= def.maxRank) return;
      soundEngine.playUpgrade();
      setState((prev) => ({
        ...prev,
        talents: { ...prev.talents, [talentId]: (prev.talents[talentId] || 0) + 1 },
      }));
      showToast(`${def.name} upgraded to Rank ${(s.talents[talentId] || 0) + 1}!`);
    },
    [showToast]
  );

  const resetTalents = useCallback(() => {
    soundEngine.playCoin();
    setState((prev) => ({
      ...prev,
      talents: {
        tacticalCooldowns: 0,
        siegeSlayer: 0,
        midasTreasury: 0,
        royalCrit: 0,
        masterSmith: 0,
        colosseumGlory: 0,
      },
    }));
    showToast('Imperial Academy Talents refunded!');
  }, [showToast]);

  const unlockOrEquipHeroSkin = useCallback(
    (heroId: HeroId, skinId: HeroAuraSkinId) => {
      const skin = HERO_AURA_SKINS.find((sk) => sk.id === skinId);
      if (!skin) return;
      const s = stateRef.current;
      const cur = s.heroSkins[heroId] || { equipped: 'default', owned: ['default'] };
      if (cur.owned.includes(skinId)) {
        soundEngine.playUpgrade();
        setState((prev) => ({
          ...prev,
          heroSkins: { ...prev.heroSkins, [heroId]: { ...cur, equipped: skinId } },
        }));
        showToast(`Equipped ${skin.name} aura!`);
        return;
      }
      if (s.gems < skin.gemCost) {
        showToast(`Need ${skin.gemCost} Gems to unlock ${skin.name}!`);
        return;
      }
      soundEngine.playVictory();
      setState((prev) => ({
        ...prev,
        gems: prev.gems - skin.gemCost,
        heroSkins: {
          ...prev.heroSkins,
          [heroId]: { equipped: skinId, owned: [...cur.owned, skinId] },
        },
      }));
      showToast(`Unlocked & equipped ${skin.name}!`);
    },
    [showToast]
  );

  const redeemPromoCode = useCallback(
    (rawCode: string): string => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return 'Enter a promo code.';
      if (stateRef.current.redeemedCodes.includes(code)) {
        return 'Code already redeemed!';
      }

      if (code === 'IRONFALL2026') {
        soundEngine.playVictory();
        setState((prev) => ({
          ...prev,
          gems: prev.gems + 150,
          forgeIron: prev.forgeIron + 50,
          redeemedCodes: [...prev.redeemedCodes, code],
        }));
        showToast('Redeemed IRONFALL2026: +150 Gems & +50 Iron!');
        return 'Claimed +150 Gems & +50 Forge Iron!';
      }
      if (code === 'LEGIONLAUNCH') {
        soundEngine.playVictory();
        setState((prev) => ({
          ...prev,
          gold: prev.gold + 1000,
          relicShards: prev.relicShards + 20,
          redeemedCodes: [...prev.redeemedCodes, code],
        }));
        showToast('Redeemed LEGIONLAUNCH: +1,000 Gold & +20 Shards!');
        return 'Claimed +1,000 Gold & +20 Relic Shards!';
      }
      if (code === 'DRAGONSLAYER') {
        soundEngine.playVictory();
        setState((prev) => ({
          ...prev,
          gems: prev.gems + 75,
          heroes: {
            ...prev.heroes,
            morgath: { ...prev.heroes.morgath, shards: prev.heroes.morgath.shards + 5 },
          },
          redeemedCodes: [...prev.redeemedCodes, code],
        }));
        showToast('Redeemed DRAGONSLAYER: +5 Morgath Shards & +75 Gems!');
        return 'Claimed +5 Morgath Shards & +75 Gems!';
      }
      return 'Invalid code. Try IRONFALL2026 or LEGIONLAUNCH!';
    },
    [showToast]
  );

  const toggleMusic = useCallback(() => {
    setState((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }));
  }, []);

  const jumpToStage = useCallback((targetStage: number) => {
    setState((prev) => {
      const clamped = Math.max(1, Math.min(prev.highestStage, targetStage));
      return { ...prev, stage: clamped };
    });
  }, []);

  const toggleMute = useCallback(() => {
    setState((prev) => ({ ...prev, soundMuted: !prev.soundMuted }));
  }, []);

  return {
    state,
    activeBattleMode,
    riftRun,
    goldPerSec,
    clearRiftRun: () => setRiftRun(null),
    offlineReport,
    toast,
    addGold,
    addBonusLoot,
    recordKills,
    recordHeroSkillCast,
    onStageCleared,
    handleSpecialBattleComplete,
    launchTerritorySiege,
    launchTowerFloor,
    launchPvPMatch,
    launchGuildRaid,
    launchCrimsonRift,
    sendChatMessage,
    claimChatGift,
    donateToGuild,
    buyGuildShopItem,
    renameGuild,
    setBattleStance,
    setCommanderName,
    toggleScreenShake,
    resetSaveGame,
    claimGrowthMilestone,
    claimEventMilestone,
    upgradeTalent,
    resetTalents,
    unlockOrEquipHeroSkin,
    spinLuckyWheel,
    claimWorldTribute,
    refreshArenaRivals,
    refillArenaTickets,
    buyHonorShopItem,
    forgeNewGear,
    equipGearItem,
    autoEquipBestGear,
    salvageLowRarityGear,
    salvageGearItem,
    claimBattlePassTier,
    claimLoginDay,
    buyUpgrade,
    setTroopMix,
    upgradeHeroLevel,
    promoteHeroStar,
    toggleHeroInFormation,
    summonHeroes,
    startPatrol,
    claimPatrol,
    upgradeRelic,
    performPrestige,
    claimQuest,
    claimGrandQuestChest,
    claimAchievement,
    claimSupplyChest,
    claimOfflineEarnings,
    activateRewardedBoost,
    purchaseStoreItem,
    cycleBattleSpeed,
    changeStage,
    jumpToStage,
    toggleAutoAdvance,
    toggleAutoCast,
    toggleMute,
    toggleMusic,
    redeemPromoCode,
  };
}
