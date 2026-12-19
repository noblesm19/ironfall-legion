/**
 * Headless Economy & Combat Simulator for Ironfall Legion
 * Run with: node scripts/sim_economy.ts
 */

interface SimConfig {
  label: string;
  spender: 'f2p' | 'light_spender';
  maxMinutes: number;
}

interface SimState {
  stage: number;
  highestStage: number;
  gold: number;
  gems: number;
  relicShards: number;
  forgeIron: number;
  crowns: number;
  prestiges: number;
  legionSize: number;
  attackPower: number;
  armorHealth: number;
  warDrums: number;
  plunderMastery: number;
  heroLevels: number[];
  heroStars: number[];
  relicAtk: number;
  relicHp: number;
  relicGold: number;
  gearAtkPct: number;
  gearHpPct: number;
  permGold2x: boolean;
  vipAtkMult: number;
}

function getMilestoneMult(level: number, factor = 1.5): number {
  return Math.pow(factor, Math.floor(level / 10));
}

function getUpgradeCost(
  id: 'legionSize' | 'attackPower' | 'armorHealth' | 'warDrums' | 'plunderMastery',
  level: number
): number {
  const cfg = {
    legionSize: [45, 1.58],
    attackPower: [25, 1.38],
    armorHealth: [25, 1.38],
    warDrums: [60, 1.44],
    plunderMastery: [45, 1.42],
  }[id];
  return Math.floor(cfg[0] * Math.pow(cfg[1], level));
}

function computeArmyMetrics(s: SimState) {
  const soldiers = Math.min(64, 10 + s.legionSize * 2);

  // Clean, non-explosive Prestige Crowns: +14% global ATK/HP & +10% Gold per Crown
  const crownPower = 1 + s.crowns * 0.14;
  const crownGold = 1 + s.crowns * 0.10;

  const atkUpgrade = (1 + s.attackPower * 0.18) * getMilestoneMult(s.attackPower, 1.5);
  const hpUpgrade = (1 + s.armorHealth * 0.20) * getMilestoneMult(s.armorHealth, 1.5);
  const gearAtk = 1 + s.gearAtkPct / 100;
  const gearHp = 1 + s.gearHpPct / 100;
  const relicAtk = 1 + s.relicAtk * 0.25;
  const relicHp = 1 + s.relicHp * 0.25;
  const relicGold = 1 + s.relicGold * 0.25;

  const atkMult = atkUpgrade * gearAtk * crownPower * relicAtk * s.vipAtkMult;
  const hpMult = hpUpgrade * gearHp * crownPower * relicHp;
  const goldMult =
    (1 + s.plunderMastery * 0.15) *
    relicGold *
    (s.permGold2x ? 2 : 1) *
    crownGold;

  const spdMult = 1 + s.warDrums * 0.03;
  const critChance = Math.min(0.65, 0.08 + s.warDrums * 0.012);
  const critDpsFactor = 1 + critChance * 0.9;

  const avgSoldierHp = 88 * hpMult;
  const avgSoldierDps = 18 * atkMult * spdMult * critDpsFactor;

  let heroDps = 0;
  let heroHp = 0;
  for (let i = 0; i < s.heroLevels.length; i++) {
    const lvlMult = Math.pow(1.15, s.heroLevels[i] - 1);
    const starMult = 1 + (s.heroStars[i] - 1) * 0.55;
    heroHp += 360 * lvlMult * starMult * hpMult;
    heroDps += 46 * lvlMult * starMult * atkMult * spdMult * critDpsFactor * 1.3;
  }

  return {
    soldiers,
    totalDps: soldiers * avgSoldierDps + heroDps,
    totalHp: soldiers * avgSoldierHp + heroHp,
    goldMult,
  };
}

function computeEnemyWave(stage: number) {
  const isBoss = stage % 5 === 0;
  const enemyCount = Math.min(48, 9 + Math.floor(stage * 1.15));

  // Tuned challenge curve:
  // Enemy HP scales 1.48x/stage, Enemy ATK scales 1.36x/stage, Bosses have a 2.8x HP spike!
  // Stage Gold scales 1.24x/stage -> rhythmic walls at Boss stages, broken by Milestones, Gear, Heroes & Prestige!
  const hpScale = Math.pow(1.48, stage - 1);
  const atkScale = Math.pow(1.36, stage - 1);
  const gruntHp = 88 * hpScale;
  const gruntDps = 13.5 * atkScale;
  const bossHp = isBoss ? 1850 * Math.pow(1.48, stage - 1) : 0;
  const bossDps = isBoss ? 55 * Math.pow(1.36, stage - 1) : 0;

  return {
    isBoss,
    enemyCount,
    totalHp: enemyCount * gruntHp + bossHp,
    totalDps: enemyCount * gruntDps + bossDps,
    unitBaseGold: (2.2 + stage * 0.9) * Math.pow(1.24, stage - 1),
    clearBonusBase: (18 + stage * 10) * Math.pow(1.24, stage - 1) * (isBoss ? 3.0 : 1),
  };
}

function simulateWaveBattle(allyDps: number, allyHp: number, enemyDps: number, enemyHp: number) {
  const allyPower = Math.pow(allyDps, 0.52) * Math.pow(allyHp, 0.48);
  const enemyPower = Math.pow(enemyDps, 0.52) * Math.pow(enemyHp, 0.48);
  const ratio = allyPower / Math.max(1, enemyPower);

  const won = ratio >= 1.0;
  if (won) {
    const durationSec = Math.max(5.5, Math.min(24, (enemyHp / Math.max(1, allyDps)) * 1.55));
    const allyLossFrac = Math.min(0.88, Math.max(0.06, 0.68 / Math.pow(ratio, 1.8)));
    return { won: true, durationSec, enemyKillFrac: 1.0, allyLossFrac, ratio };
  } else {
    const durationSec = Math.max(6.0, Math.min(22, (allyHp / Math.max(1, enemyDps)) * 1.4));
    const enemyKillFrac = Math.min(0.92, Math.max(0.08, Math.pow(ratio, 1.9) * 0.88));
    return { won: false, durationSec, enemyKillFrac, allyLossFrac: 1.0, ratio };
  }
}

function runSimulation(cfg: SimConfig) {
  const s: SimState = {
    stage: 1,
    highestStage: 1,
    gold: 40,
    gems: cfg.spender === 'light_spender' ? 760 : 160,
    relicShards: 12,
    forgeIron: 40,
    crowns: 0,
    prestiges: 0,
    legionSize: 0,
    attackPower: 0,
    armorHealth: 0,
    warDrums: 0,
    plunderMastery: 0,
    heroLevels: cfg.spender === 'light_spender' ? [1, 1] : [1],
    heroStars: cfg.spender === 'light_spender' ? [1, 1] : [1],
    relicAtk: 0,
    relicHp: 0,
    relicGold: 0,
    gearAtkPct: 0,
    gearHpPct: 0,
    permGold2x: cfg.spender === 'light_spender',
    vipAtkMult: cfg.spender === 'light_spender' ? 1.15 : 1.0,
  };

  let elapsedSec = 0;
  let consecutiveLosses = 0;
  const maxSec = cfg.maxMinutes * 60;
  const checkpoints: Record<number, { stage: number; prestiges: number; crowns: number; atkLvl: number; heroes: number }> = {};
  const walls: string[] = [];

  while (elapsedSec < maxSec && s.stage <= 80) {
    // 1. Rational player spending
    let bought = true;
    while (bought) {
      bought = false;
      const options: { key: 'legionSize' | 'attackPower' | 'armorHealth' | 'warDrums' | 'plunderMastery'; cost: number; score: number }[] = [
        { key: 'attackPower', cost: getUpgradeCost('attackPower', s.attackPower), score: 1.2 },
        { key: 'armorHealth', cost: getUpgradeCost('armorHealth', s.armorHealth), score: 1.1 },
        { key: 'plunderMastery', cost: getUpgradeCost('plunderMastery', s.plunderMastery), score: 0.9 },
      ];
      if (s.legionSize < 35) {
        options.push({ key: 'legionSize', cost: getUpgradeCost('legionSize', s.legionSize), score: 1.25 });
      }
      if (s.warDrums < 40) {
        options.push({ key: 'warDrums', cost: getUpgradeCost('warDrums', s.warDrums), score: 0.88 });
      }
      options.sort((a, b) => a.cost / a.score - b.cost / b.score);

      const best = options[0];
      if (s.gold >= best.cost) {
        s.gold -= best.cost;
        s[best.key]++;
        bought = true;
      }

      for (let i = 0; i < s.heroLevels.length; i++) {
        const hCost = Math.floor(100 * Math.pow(1.42, s.heroLevels[i] - 1));
        if (s.gold >= hCost * 1.5) {
          s.gold -= hCost;
          s.heroLevels[i]++;
          bought = true;
        }
      }
    }

    // Unlock hero slots & star-ups using earned gems
    if (s.highestStage >= 4 && s.heroLevels.length < 2 && s.gems >= 180) {
      s.gems -= 180;
      s.heroLevels.push(1);
      s.heroStars.push(1);
    }
    if (s.highestStage >= 10 && s.heroLevels.length < 3 && s.gems >= 220) {
      s.gems -= 220;
      s.heroLevels.push(1);
      s.heroStars.push(1);
    }
    if (s.highestStage >= 20 && s.heroLevels.length < 4 && s.gems >= 300) {
      s.gems -= 300;
      s.heroLevels.push(1);
      s.heroStars.push(1);
    }
    if (s.gems >= 400 && s.heroLevels.length >= 2) {
      s.gems -= 400;
      const idx = s.heroStars.indexOf(Math.min(...s.heroStars));
      s.heroStars[idx]++;
    }

    // Forge gear when iron >= 30
    if (s.forgeIron >= 30) {
      s.forgeIron -= 30;
      const tierBonus = 18 + s.stage * 2.5;
      s.gearAtkPct = Math.max(s.gearAtkPct, Math.round(tierBonus * 1.6));
      s.gearHpPct = Math.max(s.gearHpPct, Math.round(tierBonus * 1.8));
    }

    // Upgrade relics
    const rCost = Math.floor(12 * Math.pow(1.45, Math.min(s.relicAtk, s.relicHp, s.relicGold)));
    if (s.relicShards >= rCost) {
      s.relicShards -= rCost;
      if (s.relicAtk <= s.relicHp && s.relicAtk <= s.relicGold) s.relicAtk++;
      else if (s.relicHp <= s.relicGold) s.relicHp++;
      else s.relicGold++;
    }

    // 2. Simulate battle wave
    const ally = computeArmyMetrics(s);
    const enemy = computeEnemyWave(s.stage);
    const res = simulateWaveBattle(ally.totalDps, ally.totalHp, enemy.totalDps, enemy.totalHp);

    const fallenEnemiesGold = enemy.enemyCount * res.enemyKillFrac * enemy.unitBaseGold * ally.goldMult;
    const fallenAlliesGold = ally.soldiers * res.allyLossFrac * enemy.unitBaseGold * 0.45 * ally.goldMult;
    s.gold += fallenEnemiesGold + fallenAlliesGold;

    elapsedSec += (res.durationSec + 1.4) / 2.0; // 2x speed

    if (res.won) {
      consecutiveLosses = 0;
      s.gold += enemy.clearBonusBase * ally.goldMult;
      s.gems += enemy.isBoss ? 35 : 4;
      if (enemy.isBoss) {
        s.relicShards += 8 + Math.floor(s.stage / 5) * 3;
        s.forgeIron += 16 + s.stage;
      } else {
        s.forgeIron += 2;
      }
      s.stage++;
      s.highestStage = Math.max(s.highestStage, s.stage);
    } else {
      consecutiveLosses++;
      if (consecutiveLosses === 4) {
        walls.push(`Stg ${s.stage} (t=${Math.round(elapsedSec / 60)}m, r=${res.ratio.toFixed(2)})`);
      }
      // Prestige if walled at Stage 10+ for 10+ waves
      if (consecutiveLosses >= 10 && s.highestStage >= 10) {
        const crownGain = Math.max(4, Math.floor(Math.pow(s.highestStage - 7, 1.25) * 1.4));
        s.crowns += crownGain;
        s.prestiges++;
        s.stage = 1;
        s.gold = 65;
        s.legionSize = 0;
        s.attackPower = 0;
        s.armorHealth = 0;
        s.warDrums = 0;
        s.plunderMastery = 0;
        consecutiveLosses = 0;
      }
    }

    for (const m of [5, 15, 30, 60, 120]) {
      if (elapsedSec >= m * 60 && !checkpoints[m]) {
        checkpoints[m] = {
          stage: s.highestStage,
          prestiges: s.prestiges,
          crowns: s.crowns,
          atkLvl: s.attackPower,
          heroes: s.heroLevels.length,
        };
      }
    }
  }

  console.log(`\n=== ${cfg.label} ===`);
  console.log(`Final Highest Stage: ${s.highestStage} | Prestiges: ${s.prestiges} | Crowns: ${s.crowns} | Heroes: ${s.heroLevels.length} | Relics: ${s.relicAtk}/${s.relicHp}/${s.relicGold}`);
  console.log(`Checkpoints (min -> Highest Stage / Prestiges / Crowns / ATK Lv):`);
  for (const m of [5, 15, 30, 60, 120]) {
    const c = checkpoints[m];
    if (c) console.log(`  ${String(m).padStart(3)}m -> Stage ${String(c.stage).padStart(2)} | Prestiges: ${c.prestiges} | Crowns: ${String(c.crowns).padStart(4)} | ATK Lv.${c.atkLvl} | Heroes: ${c.heroes}`);
  }
  console.log(`Rhythmic Walls hit: ${walls.length ? walls.slice(0, 8).join(', ') : 'None'}`);
}

runSimulation({ label: 'REBALANCED v2 — F2P (120m)', spender: 'f2p', maxMinutes: 120 });
runSimulation({ label: 'REBALANCED v2 — Light Spender (120m)', spender: 'light_spender', maxMinutes: 120 });
