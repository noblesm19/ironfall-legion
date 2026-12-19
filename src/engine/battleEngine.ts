import {
  HERO_MAP,
  getActiveSynergies,
  getUpgradeMilestoneMult,
} from '../game/gameData';
import { formatStageLabel } from '../game/format';
import { computeGearBonuses } from '../game/metaData';
import { getVipTier } from '../game/communityData';
import { getActiveWarEvent } from '../game/eventsData';
import { HERO_AURA_SKINS } from '../game/talentsData';
import { WORLD_TERRITORIES } from '../game/worldData';
import { ActiveBattleMode, BiomeId, GameState, HeroId, UnitKind } from '../game/types';
import { soundEngine } from '../services/audio';

export interface BattleUnit {
  id: number;
  team: 'ally' | 'enemy';
  kind: UnitKind;
  heroId?: HeroId;
  isBoss?: boolean;
  isRivalHero?: boolean;
  isTreasureGoblin?: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  shield: number;
  atk: number;
  range: number;
  speed: number;
  attackRate: number;
  attackCd: number;
  size: number;
  hitFlash: number;
  lunge: number;
  walkPhase: number;
  hasteUntil: number;
  armorUntil: number;
  goldValue: number;
}

interface Projectile {
  x: number;
  y: number;
  tx: number;
  ty: number;
  color: string;
  radius: number;
  damage: number;
  team: 'ally' | 'enemy';
  isCrit: boolean;
  style: 'arrow' | 'orb' | 'lightning' | 'meteor';
  aoeRadius?: number;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'ring' | 'coin';
  targetX?: number;
  targetY?: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface HeroSkillCooldownState {
  heroId: HeroId;
  cooldown: number;
  maxCooldown: number;
  alive: boolean;
}

export interface DpsEntry {
  label: string;
  damage: number;
  color: string;
}

export interface BattleSnapshot {
  allyAlive: number;
  allyTotal: number;
  enemyAlive: number;
  enemyTotal: number;
  bossHp: number;
  bossMaxHp: number;
  bossName: string | null;
  bannerText: string | null;
  bannerTone: 'victory' | 'defeat' | 'boss' | null;
  heroSkills: HeroSkillCooldownState[];
  modeLabel: string | null;
  dpsEntries: DpsEntry[];
  feverPct: number;
  feverActive: boolean;
  activeCutIn: { heroId: HeroId; skillName: string; accent: string } | null;
}

export interface BattleCallbacks {
  onGoldEarned: (amount: number) => void;
  onBonusLoot?: (gems: number, iron: number, label: string) => void;
  onEnemyKilled: (count: number) => void;
  onStageCleared: (stage: number, isBoss: boolean, bonusGold: number, bonusGems: number) => void;
  onSpecialBattleComplete: (mode: ActiveBattleMode, won: boolean, damageDealt?: number) => void;
  onHeroSkillCast: () => void;
  onSnapshot: (snap: BattleSnapshot) => void;
}

const SPRITE_PATHS: Record<string, string> = {
  ally_knight: './assets/units/unit_ally_knight.png',
  ally_archer: './assets/units/unit_ally_archer.png',
  ally_mage: './assets/units/unit_ally_mage.png',
  enemy_goblin: './assets/units/unit_enemy_goblin.png',
  enemy_orc: './assets/units/unit_enemy_orc.png',
  enemy_boss: './assets/units/unit_enemy_boss.png',
  raid_dragon: './assets/units/unit_raid_dragon.png',
  hero_valeria: './assets/heroes/hero_valeria.png',
  hero_kael: './assets/heroes/hero_kael.png',
  hero_morgath: './assets/heroes/hero_morgath.png',
  hero_bjorn: './assets/heroes/hero_bjorn.png',
  hero_nyx: './assets/heroes/hero_nyx.png',
  hero_seraphina: './assets/heroes/hero_seraphina.png',
  bg_highlands: './assets/bg/bg_highlands.png',
  bg_emerald_fen: './assets/bg/bg_emerald_fen.png',
  bg_ashen_wastes: './assets/bg/bg_ashen_wastes.png',
  bg_frozen_citadel: './assets/bg/bg_frozen_citadel.png',
  bg_obsidian_throne: './assets/bg/bg_obsidian_throne.png',
  bg_arena_colosseum: './assets/bg/bg_arena_colosseum.png',
};

const BOSS_NAMES = [
  'Dread Warlord Krag',
  'Ashbringer Malgor',
  'Frostbite Tyrant Vorn',
  'Ironjaw Overlord',
  'Obsidian General Zark',
  'Bloodmoon Chieftain',
];

export class BattleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 400;
  private height = 340;
  private dpr = 1;

  private images: Record<string, HTMLImageElement> = {};
  private units: BattleUnit[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private ambient: { x: number; y: number; vx: number; vy: number; r: number; a: number }[] = [];

  private nextUnitId = 1;
  private stateRef: GameState;
  private mode: ActiveBattleMode = { kind: 'campaign' };
  private activeBiome: BiomeId = 'bg_highlands';
  private customBossName: string | null = null;
  private callbacks: BattleCallbacks;

  private allyTotal = 0;
  private enemyTotal = 0;
  private roundTimer = 0;
  private raidDamageDealt = 0;
  private roundEnded = false;
  private resetDelay = 0;
  private bannerText: string | null = null;
  private bannerTone: 'victory' | 'defeat' | 'boss' | null = null;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private ultFlashTime = 0;
  private ultFlashColor = '#facc15';
  private smiteCombo = 0;
  private lastSmiteAt = 0;
  private feverCharge = 0; // 0..100
  private feverTimeLeft = 0; // seconds
  private activeCutIn: { heroId: HeroId; skillName: string; accent: string; timeLeft: number } | null = null;
  private currentStageSpawned = -1;

  private heroCooldowns: Map<HeroId, number> = new Map();
  private damageBySource: Map<string, { damage: number; color: string }> = new Map();
  private lastSnapAt = 0;
  private rafId: number | null = null;
  private lastFrameTime = 0;

  constructor(canvas: HTMLCanvasElement, initialState: GameState, callbacks: BattleCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
    this.stateRef = initialState;
    this.callbacks = callbacks;

    this.preloadAssets();
    this.initAmbient();
    this.resize();
    this.spawnWave();
  }

  private preloadAssets() {
    Object.entries(SPRITE_PATHS).forEach(([key, src]) => {
      const img = new Image();
      img.src = src;
      this.images[key] = img;
    });
  }

  private initAmbient() {
    this.ambient = Array.from({ length: 22 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.3) * 0.015,
      vy: 0.015 + Math.random() * 0.025,
      r: 1.4 + Math.random() * 2.2,
      a: 0.25 + Math.random() * 0.45,
    }));
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(300, rect.width || 390);
    this.height = Math.max(240, rect.height || 340);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  updateState(nextState: GameState) {
    const stageChanged = this.mode.kind === 'campaign' && nextState.stage !== this.currentStageSpawned;
    this.stateRef = nextState;
    if (stageChanged && !this.roundEnded) {
      this.spawnWave();
    }
  }

  setMode(nextMode: ActiveBattleMode) {
    this.mode = nextMode;
    this.spawnWave();
  }

  private getMultipliers() {
    const s = this.stateRef;
    const synergies = getActiveSynergies(s.formation);
    const synAtk = synergies.reduce((acc, x) => acc * x.atkMult, 1);
    const synHp = synergies.reduce((acc, x) => acc * x.hpMult, 1);
    const synGold = synergies.reduce((acc, x) => acc * x.goldMult, 1);

    const gear = computeGearBonuses(s.equippedGear);
    const vipTier = getVipTier(s.entitlements.totalSpentUsd);
    const guildBonus = s.guild.joined ? 1 + s.guild.level * 0.04 : 1;

    // Tactical Battle Stance modifiers
    const stanceAtk = s.battleStance === 'charge' ? 1.22 : s.battleStance === 'shieldwall' ? 0.92 : 1.0;
    const stanceHp = s.battleStance === 'shieldwall' ? 1.28 : s.battleStance === 'charge' ? 0.90 : 1.0;

    // Stacked Crimson Rift roguelike blessings
    const blessings = this.mode.kind === 'crimson_rift' ? this.mode.blessings : [];
    const riftAtk = 1 + blessings.reduce((sum, b) => sum + b.atkBonus, 0);
    const riftHp = 1 + blessings.reduce((sum, b) => sum + b.hpBonus, 0);
    const riftSpd = 1 + blessings.reduce((sum, b) => sum + b.speedBonus, 0);
    const riftCrit = blessings.reduce((sum, b) => sum + b.critBonus, 0);

    const crownPower = 1 + s.crowns * 0.14;
    const crownGold = 1 + s.crowns * 0.10;
    const relicAtk = 1 + s.relics.sunfireBanner * 0.25;
    const relicHp = 1 + s.relics.titansBulwark * 0.25;
    const relicGold = 1 + s.relics.crownOfMidas * 0.25;
    const relicSkill = 1 + s.relics.chronicleOfValor * 0.25;

    const atkUpgrade = (1 + s.upgrades.attackPower * 0.18) * getUpgradeMilestoneMult(s.upgrades.attackPower);
    const hpUpgrade = (1 + s.upgrades.armorHealth * 0.20) * getUpgradeMilestoneMult(s.upgrades.armorHealth);

    const vipAtk = (s.entitlements.vipWarlordPass ? 1.25 : 1) * (1 + vipTier.atkBonusPct / 100);
    const permGold = s.entitlements.permanentGold2x ? 2 : 1;
    const frenzyGold = Date.now() < s.boosts.goldFrenzyUntil ? 2 : 1;
    const eventGold = getActiveWarEvent().goldMult;
    const talentGold = 1 + (s.talents?.midasTreasury || 0) * 0.15;
    const talentCrit = (s.talents?.royalCrit || 0) * 0.04;

    // Account-wide Hero Collection Passives (active at Hero Lv.5+ even from bench!)
    const h = s.heroes;
    const colAtk =
      1 +
      (h.kael?.unlocked && h.kael.level >= 5 ? 0.12 : 0) +
      (h.morgath?.unlocked && h.morgath.level >= 5 ? 0.18 : 0);
    const colHp =
      1 +
      (h.valeria?.unlocked && h.valeria.level >= 5 ? 0.12 : 0) +
      (h.bjorn?.unlocked && h.bjorn.level >= 5 ? 0.15 : 0);
    const colCrit = h.nyx?.unlocked && h.nyx.level >= 5 ? 0.06 : 0;
    const colGold = 1 + (h.seraphina?.unlocked && h.seraphina.level >= 5 ? 0.20 : 0);

    const feverAtk = this.feverTimeLeft > 0 ? 1.35 : 1.0;
    const feverSpd = this.feverTimeLeft > 0 ? 1.45 : 1.0;

    return {
      atkMult: atkUpgrade * (1 + gear.atkPct / 100) * synAtk * crownPower * relicAtk * vipAtk * guildBonus * riftAtk * stanceAtk * feverAtk * colAtk,
      hpMult: hpUpgrade * (1 + gear.hpPct / 100) * synHp * crownPower * relicHp * guildBonus * riftHp * stanceHp * colHp,
      spdMult: (1 + s.upgrades.warDrums * 0.03) * riftSpd * feverSpd,
      critChance: Math.min(0.85, 0.08 + s.upgrades.warDrums * 0.012 + gear.critPct / 100 + riftCrit + talentCrit + colCrit),
      goldMult:
        (1 + s.upgrades.plunderMastery * 0.15) *
        (1 + gear.goldPct / 100 + vipTier.goldBonusPct / 100) *
        synGold *
        relicGold *
        permGold *
        frenzyGold *
        eventGold *
        talentGold *
        colGold *
        guildBonus *
        crownGold,
      skillMult: relicSkill * crownPower,
    };
  }

  spawnWave() {
    const s = this.stateRef;
    const mults = this.getMultipliers();
    this.units = [];
    this.projectiles = [];
    this.particles = [];
    this.texts = [];
    this.roundEnded = false;
    this.resetDelay = 0;
    this.roundTimer = 0;
    this.raidDamageDealt = 0;
    this.damageBySource.clear();
    this.customBossName = null;

    let effStage = s.stage;
    let spawnBoss = false;
    let isPvP = false;
    let isRaidBoss = false;

    if (this.mode.kind === 'campaign') {
      this.currentStageSpawned = s.stage;
      effStage = s.stage;
      this.activeBiome = formatStageLabel(s.stage).biome;
      spawnBoss = s.stage % 5 === 0;
      this.bannerText = spawnBoss ? `BOSS STAGE ${s.stage}` : null;
      this.bannerTone = spawnBoss ? 'boss' : null;
    } else if (this.mode.kind === 'territory') {
      const tid = this.mode.territoryId;
      const node = WORLD_TERRITORIES.find((t) => t.id === tid);
      effStage = node ? node.enemyStageEquiv : s.stage + 2;
      this.activeBiome = node ? node.biome : 'bg_highlands';
      spawnBoss = true;
      this.customBossName = node ? node.warlordName : 'Territory Warlord';
      this.bannerText = `SIEGE: ${node?.name.toUpperCase() || 'TERRITORY'}`;
      this.bannerTone = 'boss';
    } else if (this.mode.kind === 'tower') {
      effStage = Math.max(2, this.mode.floor * 2);
      this.activeBiome = this.mode.floor % 2 === 0 ? 'bg_obsidian_throne' : 'bg_frozen_citadel';
      spawnBoss = true;
      this.customBossName = `Tower Guardian Fl.${this.mode.floor}`;
      this.bannerText = `TOWER OF VALOR · FLOOR ${this.mode.floor}`;
      this.bannerTone = 'boss';
    } else if (this.mode.kind === 'pvp') {
      isPvP = true;
      effStage = this.mode.rival.stageEquiv;
      this.activeBiome = 'bg_arena_colosseum';
      this.bannerText = `ARENA VS ${this.mode.rival.commanderName.toUpperCase()}`;
      this.bannerTone = 'boss';
    } else if (this.mode.kind === 'raid_boss') {
      isRaidBoss = true;
      effStage = Math.max(4, s.stage + 2);
      this.activeBiome = 'bg_ashen_wastes';
      this.customBossName = `Ignis the Molten Wyrm (Lv.${s.guild.raidBossLevel})`;
      this.bannerText = 'GUILD RAID · IGNIS THE MOLTEN WYRM';
      this.bannerTone = 'boss';
    } else if (this.mode.kind === 'crimson_rift') {
      effStage = Math.max(2, s.stage + this.mode.wave);
      this.activeBiome = 'bg_obsidian_throne';
      spawnBoss = true;
      const latest = this.mode.blessings[this.mode.blessings.length - 1];
      this.customBossName = `Rift Overlord · Wave ${this.mode.wave}/3`;
      this.bannerText = `CRIMSON RIFT WAVE ${this.mode.wave}/3 · ${latest?.name.toUpperCase() || 'BLESSED'}`;
      this.bannerTone = 'boss';
    }

    if (this.bannerTone === 'boss') {
      setTimeout(() => {
        if (this.bannerTone === 'boss') {
          this.bannerText = null;
          this.bannerTone = null;
        }
      }, 1600);
    }

    const groundTop = this.height * 0.56;
    const groundBot = this.height * 0.90;
    const laneH = groundBot - groundTop;

    // 1. Spawn Allied Legion
    const totalSoldiers = Math.min(64, 10 + s.upgrades.legionSize * 2);
    const archersUnlocked = s.highestStage >= 2;
    const magesUnlocked = s.highestStage >= 5;

    const wKnight = Math.max(1, s.troopMix.knights);
    const wArcher = archersUnlocked ? s.troopMix.archers : 0;
    const wMage = magesUnlocked ? s.troopMix.mages : 0;
    const wSum = wKnight + wArcher + wMage;

    const knightCount = Math.max(2, Math.round((totalSoldiers * wKnight) / wSum));
    const archerCount = archersUnlocked ? Math.round((totalSoldiers * wArcher) / wSum) : 0;
    const mageCount = Math.max(0, totalSoldiers - knightCount - archerCount);

    const baseUnitGold = Math.max(2, Math.floor((2.2 + effStage * 0.9) * Math.pow(1.24, effStage - 1) * mults.goldMult));

    const spawnSoldier = (kind: 'ally_knight' | 'ally_archer' | 'ally_mage', idx: number) => {
      const col = Math.floor(idx / 5);
      const row = idx % 5;
      const baseX = kind === 'ally_knight' ? this.width * 0.22 : kind === 'ally_archer' ? this.width * 0.13 : this.width * 0.08;
      const x = Math.max(18, baseX - col * 14 + (Math.random() - 0.5) * 14);
      const y = groundTop + ((row + 0.5) / 5) * laneH + (Math.random() - 0.5) * 14;

      const baseHp = kind === 'ally_knight' ? 115 : kind === 'ally_archer' ? 68 : 62;
      const baseAtk = kind === 'ally_knight' ? 16 : kind === 'ally_archer' ? 21 : 28;
      const range = kind === 'ally_knight' ? 30 : kind === 'ally_archer' ? 155 : 145;
      const speed = kind === 'ally_knight' ? 46 : 38;
      const atkRate = (kind === 'ally_knight' ? 1.05 : kind === 'ally_archer' ? 1.25 : 0.88) * mults.spdMult;

      this.units.push({
        id: this.nextUnitId++,
        team: 'ally',
        kind,
        x,
        y: Math.min(groundBot, Math.max(groundTop, y)),
        vx: 0,
        vy: 0,
        hp: baseHp * mults.hpMult,
        maxHp: baseHp * mults.hpMult,
        shield: 0,
        atk: baseAtk * mults.atkMult,
        range,
        speed,
        attackRate: atkRate,
        attackCd: Math.random() * 0.4,
        size: kind === 'ally_knight' ? 36 : 34,
        hitFlash: 0,
        lunge: 0,
        walkPhase: Math.random() * Math.PI * 2,
        hasteUntil: 0,
        armorUntil: 0,
        goldValue: isPvP ? 0 : Math.max(1, Math.floor(baseUnitGold * 0.45)),
      });
    };

    for (let i = 0; i < knightCount; i++) spawnSoldier('ally_knight', i);
    for (let i = 0; i < archerCount; i++) spawnSoldier('ally_archer', i);
    for (let i = 0; i < mageCount; i++) spawnSoldier('ally_mage', i);

    // 2. Spawn Deployed Legendary Heroes
    const deployedHeroes = s.formation.filter((id): id is HeroId => id !== null && s.heroes[id]?.unlocked);
    deployedHeroes.forEach((heroId, idx) => {
      const def = HERO_MAP[heroId];
      const prog = s.heroes[heroId];
      const starMult = 1 + (prog.stars - 1) * 0.45;
      const lvlMult = Math.pow(1.16, prog.level - 1);
      const skinId = s.heroSkins?.[heroId]?.equipped || 'default';
      const skinDef = HERO_AURA_SKINS.find((sk) => sk.id === skinId);
      const skinAtkMult = 1 + (skinDef?.atkBonusPct || 0) / 100;

      const x = def.range > 90 ? this.width * 0.16 : this.width * 0.28;
      const y = groundTop + ((idx + 0.5) / Math.max(1, deployedHeroes.length)) * laneH;

      this.heroCooldowns.set(heroId, Math.max(1.2, def.skillCooldown * 0.3));

      this.units.push({
        id: this.nextUnitId++,
        team: 'ally',
        kind: def.sprite,
        heroId,
        x,
        y,
        vx: 0,
        vy: 0,
        hp: def.baseHp * lvlMult * starMult * mults.hpMult,
        maxHp: def.baseHp * lvlMult * starMult * mults.hpMult,
        shield: 0,
        atk: def.baseAtk * lvlMult * starMult * skinAtkMult * mults.atkMult,
        range: def.range,
        speed: 52,
        attackRate: def.attackSpeed * mults.spdMult,
        attackCd: 0.2,
        size: 50,
        hitFlash: 0,
        lunge: 0,
        walkPhase: Math.random() * Math.PI * 2,
        hasteUntil: 0,
        armorUntil: 0,
        goldValue: isPvP ? 0 : Math.floor(baseUnitGold * 1.5),
      });
    });

    // 3. Spawn Opponents (Guild Raid Dragon OR PvP Rival Warband OR PvE Horde)
    const hpStageScale = Math.pow(1.48, effStage - 1);
    const atkStageScale = Math.pow(1.36, effStage - 1);

    if (isRaidBoss) {
      const bossHp = Math.max(1500, s.guild.raidBossHp);
      const bossMax = Math.max(bossHp, s.guild.raidBossMaxHp);
      this.units.push({
        id: this.nextUnitId++,
        team: 'enemy',
        kind: 'raid_dragon',
        isBoss: true,
        x: this.width * 0.78,
        y: groundTop + laneH * 0.56,
        vx: 0,
        vy: 0,
        hp: bossHp,
        maxHp: bossMax,
        shield: 0,
        atk: 32 * Math.pow(1.15, s.stage),
        range: 92,
        speed: 20,
        attackRate: 0.72,
        attackCd: 0.8,
        size: 132,
        hitFlash: 0,
        lunge: 0,
        walkPhase: 0,
        hasteUntil: 0,
        armorUntil: 0,
        goldValue: 0,
      });
    } else if (isPvP && this.mode.kind === 'pvp') {
      const rival = this.mode.rival;
      // Rival troops
      for (let i = 0; i < rival.troopCount; i++) {
        const isOrc = i % 2 === 0;
        const kind: UnitKind = isOrc ? 'enemy_orc' : 'enemy_goblin';
        const col = Math.floor(i / 5);
        const row = i % 5;
        const x = Math.min(this.width - 18, this.width * 0.78 + col * 14 + (Math.random() - 0.5) * 12);
        const y = groundTop + ((row + 0.5) / 5) * laneH + (Math.random() - 0.5) * 12;

        this.units.push({
          id: this.nextUnitId++,
          team: 'enemy',
          kind,
          x,
          y: Math.min(groundBot, Math.max(groundTop, y)),
          vx: 0,
          vy: 0,
          hp: (isOrc ? 105 : 70) * hpStageScale,
          maxHp: (isOrc ? 105 : 70) * hpStageScale,
          shield: 0,
          atk: (isOrc ? 15 : 13) * atkStageScale,
          range: isOrc ? 32 : 28,
          speed: 46,
          attackRate: 1.05,
          attackCd: Math.random() * 0.4,
          size: isOrc ? 38 : 32,
          hitFlash: 0,
          lunge: 0,
          walkPhase: Math.random() * Math.PI * 2,
          hasteUntil: 0,
          armorUntil: 0,
          goldValue: 0,
        });
      }

      // Rival Champion Heroes
      rival.heroes.forEach((hId, idx) => {
        const def = HERO_MAP[hId];
        const y = groundTop + ((idx + 0.5) / Math.max(1, rival.heroes.length)) * laneH;
        this.units.push({
          id: this.nextUnitId++,
          team: 'enemy',
          kind: 'enemy_boss',
          isRivalHero: true,
          x: this.width * 0.80,
          y,
          vx: 0,
          vy: 0,
          hp: def.baseHp * hpStageScale * 1.1,
          maxHp: def.baseHp * hpStageScale * 1.1,
          shield: 0,
          atk: def.baseAtk * atkStageScale * 0.9,
          range: 48,
          speed: 44,
          attackRate: 1.0,
          attackCd: 0.3,
          size: 56,
          hitFlash: 0,
          lunge: 0,
          walkPhase: idx,
          hasteUntil: 0,
          armorUntil: 0,
          goldValue: 0,
        });
      });
    } else {
      const enemyCount = Math.min(48, 9 + Math.floor(effStage * 1.15));
      for (let i = 0; i < enemyCount; i++) {
        const isOrc = i % 3 === 0 || (effStage >= 4 && i % 2 === 0);
        const kind: UnitKind = isOrc ? 'enemy_orc' : 'enemy_goblin';
        const col = Math.floor(i / 5);
        const row = i % 5;
        const x = Math.min(this.width - 18, this.width * 0.78 + col * 14 + (Math.random() - 0.5) * 14);
        const y = groundTop + ((row + 0.5) / 5) * laneH + (Math.random() - 0.5) * 14;

        this.units.push({
          id: this.nextUnitId++,
          team: 'enemy',
          kind,
          x,
          y: Math.min(groundBot, Math.max(groundTop, y)),
          vx: 0,
          vy: 0,
          hp: (isOrc ? 114 : 68) * hpStageScale,
          maxHp: (isOrc ? 114 : 68) * hpStageScale,
          shield: 0,
          atk: (isOrc ? 15 : 11) * atkStageScale,
          range: isOrc ? 32 : 28,
          speed: isOrc ? 42 : 52,
          attackRate: isOrc ? 0.92 : 1.15,
          attackCd: Math.random() * 0.5,
          size: isOrc ? 40 : 32,
          hitFlash: 0,
          lunge: 0,
          walkPhase: Math.random() * Math.PI * 2,
          hasteUntil: 0,
          armorUntil: 0,
          goldValue: Math.floor(baseUnitGold * (isOrc ? 1.3 : 0.9)),
        });
      }

      if (spawnBoss) {
        const bossHp = 1850 * hpStageScale;
        const bossAtk = 55 * atkStageScale;
        this.units.push({
          id: this.nextUnitId++,
          team: 'enemy',
          kind: 'enemy_boss',
          isBoss: true,
          x: this.width * 0.85,
          y: groundTop + laneH * 0.5,
          vx: 0,
          vy: 0,
          hp: bossHp,
          maxHp: bossHp,
          shield: 0,
          atk: bossAtk,
          range: 52,
          speed: 34,
          attackRate: 0.78,
          attackCd: 0.5,
          size: 82,
          hitFlash: 0,
          lunge: 0,
          walkPhase: 0,
          hasteUntil: 0,
          armorUntil: 0,
          goldValue: Math.floor(baseUnitGold * 14),
        });
      } else if (this.mode.kind === 'campaign' && Math.random() < 0.22) {
        // Rare Golden Treasure Goblin! Drops massive Gold + 10 Gems + 8 Forge Iron!
        this.units.push({
          id: this.nextUnitId++,
          team: 'enemy',
          kind: 'enemy_goblin',
          isTreasureGoblin: true,
          x: this.width * 0.88,
          y: groundTop + laneH * (0.25 + Math.random() * 0.5),
          vx: 0,
          vy: 0,
          hp: 210 * hpStageScale,
          maxHp: 210 * hpStageScale,
          shield: 0,
          atk: 4 * atkStageScale,
          range: 24,
          speed: 36,
          attackRate: 0.6,
          attackCd: 0.5,
          size: 38,
          hitFlash: 0,
          lunge: 0,
          walkPhase: 0,
          hasteUntil: 0,
          armorUntil: 0,
          goldValue: Math.floor(baseUnitGold * 16),
        });
      }
    }

    this.allyTotal = this.units.filter((u) => u.team === 'ally').length;
    this.enemyTotal = this.units.filter((u) => u.team === 'enemy').length;
    this.emitSnapshot(true);
  }

  handleTap(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const s = this.stateRef;
    const mults = this.getMultipliers();
    const nowMs = performance.now();
    if (nowMs - this.lastSmiteAt < 2200) {
      this.smiteCombo = Math.min(10, this.smiteCombo + 1);
    } else {
      this.smiteCombo = 1;
    }
    this.lastSmiteAt = nowMs;
    const comboMult = 1 + (this.smiteCombo - 1) * 0.055;
    const smiteDmg = Math.floor(28 * Math.pow(1.28, s.upgrades.commanderSmite) * mults.atkMult * 0.65 * comboMult);

    soundEngine.playSmite();
    this.triggerShake(0.12, 3.5);
    this.addFever(6);

    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.35,
      maxLife: 0.35,
      size: 62,
      color: '#facc15',
      kind: 'ring',
    });

    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.3;
      const spd = 60 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        life: 0.35,
        maxLife: 0.35,
        size: 3.5,
        color: i % 2 === 0 ? '#fde047' : '#38bdf8',
        kind: 'spark',
      });
    }

    let hitAny = false;
    const now = this.roundTimer;
    for (const u of this.units) {
      if (u.hp <= 0) continue;
      const dist = Math.hypot(u.x - x, u.y - y);
      if (u.team === 'enemy' && dist < 85) {
        this.applyDamage(u, smiteDmg, true, '#fde047', 'Arcane Smite', '#fde047');
        hitAny = true;
      } else if (u.team === 'ally' && dist < 95) {
        u.hasteUntil = Math.max(u.hasteUntil, now + 2.5);
      }
    }

    if (this.mode.kind !== 'pvp') {
      const tapGold = Math.max(1, Math.floor((1 + s.stage * 0.5) * mults.goldMult));
      this.callbacks.onGoldEarned(tapGold);
      const comboTag = this.smiteCombo >= 3 ? ` x${this.smiteCombo}` : '';
      this.texts.push({
        x,
        y: y - 16,
        vy: -38,
        text: hitAny ? `SMITE${comboTag}! +${tapGold}g` : `RALLY${comboTag}! +${tapGold}g`,
        color: this.smiteCombo >= 5 ? '#fb923c' : '#fde047',
        scale: this.smiteCombo >= 5 ? 1.12 : 0.95,
        life: 0.7,
        maxLife: 0.7,
      });
    } else {
      this.texts.push({
        x,
        y: y - 16,
        vy: -38,
        text: hitAny ? 'WARCRY SMITE!' : 'RALLY LEGION!',
        color: '#fde047',
        scale: 0.95,
        life: 0.7,
        maxLife: 0.7,
      });
    }
  }

  castHeroSkill(heroId: HeroId): boolean {
    const hero = this.units.find((u) => u.heroId === heroId && u.hp > 0);
    if (!hero) return false;
    const cd = this.heroCooldowns.get(heroId) ?? 0;
    if (cd > 0) return false;

    const def = HERO_MAP[heroId];
    const mults = this.getMultipliers();
    const cdReduction = 1 - (this.stateRef.talents?.tacticalCooldowns || 0) * 0.08;
    this.heroCooldowns.set(heroId, Math.max(2.5, def.skillCooldown * cdReduction));
    soundEngine.playHeroSkill();
    this.callbacks.onHeroSkillCast();
    this.triggerShake(0.24, 5.5);
    this.ultFlashTime = 0.28;
    this.ultFlashColor = def.accentColor;
    this.activeCutIn = {
      heroId,
      skillName: def.skillName,
      accent: def.accentColor,
      timeLeft: 1.05,
    };

    const enemies = this.units.filter((u) => u.team === 'enemy' && u.hp > 0);
    const allies = this.units.filter((u) => u.team === 'ally' && u.hp > 0);

    this.texts.push({
      x: hero.x,
      y: hero.y - 44,
      vy: -26,
      text: `${def.skillName.toUpperCase()}!`,
      color: def.accentColor,
      scale: 1.15,
      life: 1.1,
      maxLife: 1.1,
    });

    if (heroId === 'valeria') {
      this.particles.push({ x: hero.x + 25, y: hero.y, vx: 0, vy: 0, life: 0.45, maxLife: 0.45, size: 115, color: '#facc15', kind: 'ring' });
      enemies.forEach((e) => {
        if (Math.hypot(e.x - hero.x, e.y - hero.y) < 150) {
          this.applyDamage(e, hero.atk * 3.8 * mults.skillMult, true, '#facc15');
        }
      });
      allies.forEach((a) => {
        if (Math.hypot(a.x - hero.x, a.y - hero.y) < 150) {
          a.shield = Math.min(a.maxHp * 0.5, a.shield + a.maxHp * 0.3);
        }
      });
    } else if (heroId === 'kael') {
      for (let i = 0; i < 8; i++) {
        const target = enemies[i % Math.max(1, enemies.length)];
        if (!target) break;
        this.projectiles.push({
          x: hero.x + 12,
          y: hero.y - 18,
          tx: target.x + (Math.random() - 0.5) * 20,
          ty: target.y + (Math.random() - 0.5) * 14,
          color: '#38bdf8',
          radius: 5,
          damage: hero.atk * 2.6 * mults.skillMult,
          team: 'ally',
          isCrit: true,
          style: 'lightning',
          aoeRadius: 28,
          life: 0.45 + i * 0.04,
        });
      }
    } else if (heroId === 'morgath') {
      for (let i = 0; i < 4; i++) {
        const target = enemies[Math.floor(Math.random() * enemies.length)];
        if (!target) break;
        this.projectiles.push({
          x: target.x - 60,
          y: -20 - i * 35,
          tx: target.x,
          ty: target.y,
          color: '#f97316',
          radius: 13,
          damage: hero.atk * 5.2 * mults.skillMult,
          team: 'ally',
          isCrit: true,
          style: 'meteor',
          aoeRadius: 72,
          life: 0.55 + i * 0.08,
        });
      }
    } else if (heroId === 'bjorn') {
      this.particles.push({ x: hero.x, y: hero.y, vx: 0, vy: 0, life: 0.45, maxLife: 0.45, size: 130, color: '#60a5fa', kind: 'ring' });
      enemies.forEach((e) => {
        if (Math.hypot(e.x - hero.x, e.y - hero.y) < 130) {
          e.x = Math.min(this.width - 20, e.x + 36);
          this.applyDamage(e, hero.atk * 2.4 * mults.skillMult, true, '#fb923c');
        }
      });
      allies.forEach((a) => {
        a.armorUntil = Math.max(a.armorUntil, this.roundTimer + 6);
      });
    } else if (heroId === 'nyx') {
      const target = [...enemies].sort((a, b) => (b.isBoss ? 1 : 0) - (a.isBoss ? 1 : 0) || b.hp - a.hp)[0];
      if (target) {
        this.applyDamage(target, hero.atk * 6.0 * mults.skillMult, true, '#c084fc');
        this.particles.push({ x: target.x, y: target.y, vx: 0, vy: 0, life: 0.35, maxLife: 0.35, size: 65, color: '#c084fc', kind: 'ring' });
      }
    } else if (heroId === 'seraphina') {
      this.particles.push({ x: hero.x, y: hero.y, vx: 0, vy: 0, life: 0.5, maxLife: 0.5, size: 165, color: '#fde047', kind: 'ring' });
      allies.forEach((a) => {
        const heal = a.maxHp * 0.35 * Math.min(2, mults.skillMult);
        a.hp = Math.min(a.maxHp, a.hp + heal);
        a.hasteUntil = Math.max(a.hasteUntil, this.roundTimer + 5);
      });
      this.texts.push({
        x: this.width * 0.38,
        y: this.height * 0.58,
        vy: -28,
        text: '+ARMY HEAL & HASTE!',
        color: '#4ade80',
        scale: 1,
        life: 0.9,
        maxLife: 0.9,
      });
    }

    return true;
  }

  private addFever(amount: number) {
    if (this.feverTimeLeft > 0) return;
    this.feverCharge = Math.min(100, this.feverCharge + amount);
    if (this.feverCharge >= 100) {
      this.feverCharge = 0;
      this.feverTimeLeft = 8;
      this.ultFlashTime = 0.28;
      this.ultFlashColor = '#facc15';
      soundEngine.playHeroSkill();
      this.texts.push({
        x: this.width * 0.5,
        y: this.height * 0.45,
        vy: -24,
        text: 'WAR FEVER! +45% SPD · +35% ATK!',
        color: '#fde047',
        scale: 1.15,
        life: 1.2,
        maxLife: 1.2,
      });
    }
  }

  private triggerShake(duration: number, intensity: number) {
    if (!this.stateRef.screenShakeEnabled) return;
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private recordDps(label: string, amount: number, color: string) {
    if (amount <= 0) return;
    const prev = this.damageBySource.get(label);
    if (prev) prev.damage += amount;
    else this.damageBySource.set(label, { damage: amount, color });
  }

  private applyDamage(
    target: BattleUnit,
    rawDmg: number,
    isCrit: boolean,
    customColor?: string,
    sourceLabel?: string,
    sourceColor?: string
  ) {
    if (target.hp <= 0) return;
    let dmg = rawDmg;
    if (target.isBoss && target.team === 'enemy') {
      dmg *= 1 + (this.stateRef.talents?.siegeSlayer || 0) * 0.18;
    }
    if (this.roundTimer < target.armorUntil) dmg *= 0.55;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, dmg);
      target.shield -= absorbed;
      dmg -= absorbed;
    }
    target.hp -= dmg;
    target.hitFlash = 0.14;
    if (target.team === 'enemy' && sourceLabel) {
      this.recordDps(sourceLabel, rawDmg, sourceColor || '#7dd3fc');
    }
    if (this.mode.kind === 'raid_boss' && target.team === 'enemy') {
      this.raidDamageDealt += dmg;
    }

    if (Math.random() < 0.45 || isCrit || target.isBoss) {
      this.texts.push({
        x: target.x + (Math.random() - 0.5) * 16,
        y: target.y - target.size * 0.65,
        vy: isCrit ? -48 : -32,
        text: isCrit ? `${Math.floor(rawDmg)}!` : `${Math.floor(rawDmg)}`,
        color: customColor || (isCrit ? '#facc15' : target.team === 'enemy' ? '#ffffff' : '#fca5a5'),
        scale: isCrit ? 1.05 : 0.82,
        life: 0.55,
        maxLife: 0.55,
      });
    }

    if (target.hp <= 0) {
      this.handleUnitDeath(target);
    }
  }

  private handleUnitDeath(unit: BattleUnit) {
    if (unit.goldValue > 0) {
      this.callbacks.onGoldEarned(unit.goldValue);
      const coinCount = unit.isBoss ? 10 : unit.heroId ? 4 : 2;
      if (unit.isBoss) {
        // Golden Victory Confetti burst when Boss falls!
        const confettiColors = ['#facc15', '#38bdf8', '#fb7185', '#4ade80', '#c084fc'];
        for (let i = 0; i < 26; i++) {
          const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
          const spd = 90 + Math.random() * 140;
          this.particles.push({
            x: unit.x,
            y: unit.y - 24,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            life: 0.9 + Math.random() * 0.4,
            maxLife: 1.2,
            size: 4,
            color: confettiColors[i % confettiColors.length],
            kind: 'spark',
          });
        }
      }
      for (let i = 0; i < coinCount; i++) {
        this.particles.push({
          x: unit.x + (Math.random() - 0.5) * 16,
          y: unit.y - 10,
          vx: (Math.random() - 0.5) * 90,
          vy: -60 - Math.random() * 60,
          life: 0.75 + Math.random() * 0.25,
          maxLife: 0.9,
          size: unit.isBoss ? 5.5 : 4,
          color: '#facc15',
          kind: 'coin',
          targetX: 48,
          targetY: 22,
        });
      }
    }
    if (unit.isTreasureGoblin) {
      this.callbacks.onBonusLoot?.(10, 8, 'Treasure Goblin Jackpot! +10 Gems & +8 Forge Iron!');
      this.texts.push({
        x: unit.x,
        y: unit.y - 34,
        vy: -36,
        text: 'JACKPOT! +10 GEMS!',
        color: '#fde047',
        scale: 1.2,
        life: 1.2,
        maxLife: 1.2,
      });
    }
    if (unit.team === 'enemy') {
      this.callbacks.onEnemyKilled(1);
      this.addFever(unit.isBoss ? 30 : unit.isTreasureGoblin ? 20 : 4);
    }

    for (let i = 0; i < (unit.isBoss ? 18 : 5); i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 75;
      this.particles.push({
        x: unit.x,
        y: unit.y - 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35,
        maxLife: 0.35,
        size: unit.isBoss ? 4.5 : 2.5,
        color: unit.team === 'enemy' ? '#fb7185' : '#60a5fa',
        kind: 'spark',
      });
    }
  }

  start() {
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      const speedMult = this.stateRef.battleSpeed;
      this.update(rawDt * speedMult);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private update(dt: number) {
    this.roundTimer += dt;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.ultFlashTime > 0) this.ultFlashTime = Math.max(0, this.ultFlashTime - dt);
    if (this.feverTimeLeft > 0) this.feverTimeLeft = Math.max(0, this.feverTimeLeft - dt);
    if (this.activeCutIn) {
      this.activeCutIn.timeLeft -= dt;
      if (this.activeCutIn.timeLeft <= 0) this.activeCutIn = null;
    }

    for (const a of this.ambient) {
      a.x = (a.x + a.vx * dt + 1) % 1;
      a.y = (a.y + a.vy * dt) % 1;
    }

    const s = this.stateRef;
    for (const [heroId, cd] of this.heroCooldowns.entries()) {
      const next = Math.max(0, cd - dt);
      this.heroCooldowns.set(heroId, next);
      if (next === 0 && s.autoCastSkills && !this.roundEnded) {
        const hasEnemies = this.units.some((u) => u.team === 'enemy' && u.hp > 0);
        if (hasEnemies) this.castHeroSkill(heroId);
      }
    }

    const mults = this.getMultipliers();
    const allies = this.units.filter((u) => u.team === 'ally' && u.hp > 0);
    const enemies = this.units.filter((u) => u.team === 'enemy' && u.hp > 0);

    const groundTop = this.height * 0.56;
    const groundBot = this.height * 0.90;

    for (const u of this.units) {
      if (u.hp <= 0) continue;
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt);
      if (u.lunge > 0) u.lunge = Math.max(0, u.lunge - dt * 5);
      u.attackCd = Math.max(0, u.attackCd - dt * (this.roundTimer < u.hasteUntil ? 1.4 : 1));

      const foes = u.team === 'ally' ? enemies : allies;
      if (foes.length === 0) continue;

      let nearest = foes[0];
      let minDist = Math.hypot(nearest.x - u.x, nearest.y - u.y);
      for (let i = 1; i < foes.length; i++) {
        const d = Math.hypot(foes[i].x - u.x, foes[i].y - u.y);
        if (d < minDist) {
          minDist = d;
          nearest = foes[i];
        }
      }

      if (minDist > u.range) {
        const dx = nearest.x - u.x;
        const dy = nearest.y - u.y;
        const inv = 1 / (minDist || 1);
        u.vx = dx * inv * u.speed;
        u.vy = dy * inv * u.speed * 0.72;
        u.walkPhase += dt * 11;
      } else {
        u.vx *= 0.6;
        u.vy *= 0.6;
        if (u.attackCd <= 0) {
          u.attackCd = 1 / u.attackRate;
          u.lunge = 1;
          const isCrit = u.team === 'ally' && Math.random() < mults.critChance;
          const dmg = u.atk * (isCrit ? 1.9 : 1) * (0.92 + Math.random() * 0.16);

          if (u.range > 85) {
            const isMage = u.kind === 'ally_mage';
            this.projectiles.push({
              x: u.x + (u.team === 'ally' ? 12 : -12),
              y: u.y - u.size * 0.45,
              tx: nearest.x,
              ty: nearest.y - nearest.size * 0.35,
              color: isMage ? '#38bdf8' : '#fef08a',
              radius: isMage ? 4.5 : 3,
              damage: dmg,
              team: u.team,
              isCrit,
              style: isMage ? 'orb' : 'arrow',
              aoeRadius: isMage ? 24 : undefined,
              life: 0.28,
            });
          } else {
            const srcLabel = u.heroId
              ? HERO_MAP[u.heroId].name
              : u.kind === 'ally_knight'
                ? 'Knights'
                : u.kind === 'ally_archer'
                  ? 'Archers'
                  : u.kind === 'ally_mage'
                    ? 'Mages'
                    : undefined;
            const srcColor = u.heroId ? HERO_MAP[u.heroId].accentColor : '#38bdf8';
            this.applyDamage(nearest, dmg, isCrit, undefined, srcLabel, srcColor);
            soundEngine.playSwordHit(isCrit);
          }
        }
      }

      const mates = u.team === 'ally' ? allies : enemies;
      for (let i = 0; i < mates.length; i++) {
        const o = mates[i];
        if (o === u) continue;
        const dx = u.x - o.x;
        const dy = u.y - o.y;
        const d2 = dx * dx + dy * dy;
        const minSep = u.isBoss || o.isBoss ? 34 : 18;
        if (d2 > 0.01 && d2 < minSep * minSep) {
          const d = Math.sqrt(d2);
          const push = ((minSep - d) / minSep) * 28;
          u.vx += (dx / d) * push;
          u.vy += (dy / d) * push;
        }
      }

      u.x = Math.max(14, Math.min(this.width - 14, u.x + u.vx * dt));
      u.y = Math.max(groundTop, Math.min(groundBot, u.y + u.vy * dt));
    }

    this.units = this.units.filter((u) => u.hp > 0);

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const t = Math.min(1, dt / Math.max(dt, p.life + dt));
      p.x += (p.tx - p.x) * t;
      p.y += (p.ty - p.y) * t;

      if (p.life <= 0) {
        const foes = this.units.filter((u) => u.team !== p.team && u.hp > 0);
        if (p.aoeRadius) {
          this.particles.push({
            x: p.tx,
            y: p.ty,
            vx: 0,
            vy: 0,
            life: 0.3,
            maxLife: 0.3,
            size: p.aoeRadius,
            color: p.color,
            kind: 'ring',
          });
          foes.forEach((f) => {
            if (Math.hypot(f.x - p.tx, f.y - p.ty) <= p.aoeRadius! + 16) {
              this.applyDamage(
                f,
                p.damage,
                p.isCrit,
                p.style === 'meteor' ? '#fb923c' : undefined,
                p.team === 'ally' ? (p.style === 'meteor' ? 'Morgath' : p.style === 'lightning' ? 'Kael' : 'Mages') : undefined,
                p.color
              );
            }
          });
        } else {
          const hit = foes.sort((a, b) => Math.hypot(a.x - p.tx, a.y - p.ty) - Math.hypot(b.x - p.tx, b.y - p.ty))[0];
          if (hit && Math.hypot(hit.x - p.tx, hit.y - p.ty) < 42) {
            this.applyDamage(hit, p.damage, p.isCrit, undefined, p.team === 'ally' ? 'Archers' : undefined, '#fef08a');
          }
        }
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.kind === 'coin' && pt.targetX !== undefined && pt.targetY !== undefined) {
        const progress = 1 - pt.life / pt.maxLife;
        if (progress > 0.32) {
          pt.x += (pt.targetX - pt.x) * Math.min(1, dt * 8);
          pt.y += (pt.targetY - pt.y) * Math.min(1, dt * 8);
        } else {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 260 * dt;
        }
      } else if (pt.kind === 'spark') {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 120 * dt;
      }
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const ft = this.texts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.texts.splice(i, 1);
    }

    // Round end detection (including 15s burst timer for Guild Raid Boss!)
    const remainingAllies = this.units.filter((u) => u.team === 'ally').length;
    const remainingEnemies = this.units.filter((u) => u.team === 'enemy').length;
    const raidTimeUp = this.mode.kind === 'raid_boss' && this.roundTimer >= 15;

    if (!this.roundEnded && (remainingEnemies === 0 || remainingAllies === 0 || raidTimeUp)) {
      this.roundEnded = true;
      this.resetDelay = 1.45;
      const won = remainingEnemies === 0;

      if (this.mode.kind === 'campaign') {
        if (won) {
          const isBoss = this.currentStageSpawned % 5 === 0;
          const bonusGold = Math.floor(
            (18 + this.currentStageSpawned * 10) *
              Math.pow(1.24, this.currentStageSpawned - 1) *
              (isBoss ? 3.0 : 1) *
              mults.goldMult
          );
          const bonusGems = isBoss ? 35 : this.currentStageSpawned % 2 === 0 ? 6 : 3;
          this.bannerText = isBoss ? `BOSS VANQUISHED! +${bonusGems} GEMS` : `STAGE ${this.currentStageSpawned} CLEARED!`;
          this.bannerTone = 'victory';
          soundEngine.playVictory();
          this.callbacks.onStageCleared(this.currentStageSpawned, isBoss, bonusGold, bonusGems);
        } else {
          this.bannerText = 'REGROUPING LEGION...';
          this.bannerTone = 'defeat';
        }
      } else if (this.mode.kind === 'raid_boss') {
        soundEngine.playVictory();
        const dmg = Math.max(100, Math.round(this.raidDamageDealt));
        this.bannerText = won
          ? `WORLD TITAN SLAIN! (${dmg.toLocaleString()} DMG)`
          : `RAID COMPLETE! ${dmg.toLocaleString()} DMG`;
        this.bannerTone = 'victory';
        this.callbacks.onSpecialBattleComplete(this.mode, won, dmg);
      } else {
        const finishedMode = this.mode;
        if (won) {
          soundEngine.playVictory();
          this.bannerText =
            finishedMode.kind === 'pvp'
              ? `ARENA VICTORY! +${finishedMode.rival.rewardElo} ELO`
              : finishedMode.kind === 'territory'
                ? 'TERRITORY CONQUERED!'
                : finishedMode.kind === 'crimson_rift'
                  ? `RIFT WAVE ${finishedMode.wave}/3 CLEARED!`
                  : `TOWER FLOOR ${finishedMode.floor} CLEARED!`;
          this.bannerTone = 'victory';
        } else {
          this.bannerText =
            finishedMode.kind === 'pvp' ? 'ARENA DEFEAT' : 'BATTLE ENDED';
          this.bannerTone = 'defeat';
        }
        this.callbacks.onSpecialBattleComplete(finishedMode, won);
      }

      this.emitSnapshot(true);
    }

    if (this.roundEnded) {
      this.resetDelay -= dt;
      if (this.resetDelay <= 0) {
        if (this.mode.kind !== 'campaign') {
          this.mode = { kind: 'campaign' };
        }
        this.spawnWave();
      }
    }

    this.emitSnapshot(false);
  }

  private emitSnapshot(force: boolean) {
    const now = performance.now();
    if (!force && now - this.lastSnapAt < 140) return;
    this.lastSnapAt = now;

    const allies = this.units.filter((u) => u.team === 'ally');
    const enemies = this.units.filter((u) => u.team === 'enemy');
    const boss = enemies.find((u) => u.isBoss);
    const chapter = Math.floor((this.currentStageSpawned - 1) / 10);

    const heroSkills: HeroSkillCooldownState[] = this.stateRef.formation
      .filter((id): id is HeroId => id !== null && this.stateRef.heroes[id]?.unlocked)
      .map((heroId) => ({
        heroId,
        cooldown: this.heroCooldowns.get(heroId) ?? 0,
        maxCooldown: HERO_MAP[heroId].skillCooldown,
        alive: allies.some((u) => u.heroId === heroId),
      }));

    let modeLabel: string | null = null;
    if (this.mode.kind === 'pvp') modeLabel = `PVP ARENA · VS ${this.mode.rival.commanderName}`;
    else if (this.mode.kind === 'territory') modeLabel = 'WORLD TERRITORY SIEGE';
    else if (this.mode.kind === 'tower') modeLabel = `TOWER OF VALOR · FL.${this.mode.floor}`;
    else if (this.mode.kind === 'raid_boss') modeLabel = `GUILD RAID · ${Math.max(0, Math.ceil(15 - this.roundTimer))}s`;
    else if (this.mode.kind === 'crimson_rift') modeLabel = `CRIMSON RIFT · WAVE ${this.mode.wave}/3`;

    const dpsEntries: DpsEntry[] = [...this.damageBySource.entries()]
      .map(([label, v]) => ({ label, damage: Math.round(v.damage), color: v.color }))
      .sort((a, b) => b.damage - a.damage)
      .slice(0, 5);

    this.callbacks.onSnapshot({
      allyAlive: allies.length,
      allyTotal: this.allyTotal,
      enemyAlive: enemies.length,
      enemyTotal: this.enemyTotal,
      bossHp: boss ? Math.max(0, boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossName: boss
        ? this.customBossName || BOSS_NAMES[(Math.floor(this.currentStageSpawned / 5) + chapter) % BOSS_NAMES.length]
        : null,
      bannerText: this.bannerText,
      bannerTone: this.bannerTone,
      heroSkills,
      modeLabel,
      dpsEntries,
      feverPct: this.feverTimeLeft > 0 ? Math.round((this.feverTimeLeft / 8) * 100) : Math.round(this.feverCharge),
      feverActive: this.feverTimeLeft > 0,
      activeCutIn: this.activeCutIn
        ? {
            heroId: this.activeCutIn.heroId,
            skillName: this.activeCutIn.skillName,
            accent: this.activeCutIn.accent,
          }
        : null,
    });
  }

  private render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTime > 0) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.25);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const bgImg = this.images[this.activeBiome];
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      const scale = Math.max(this.width / bgImg.naturalWidth, this.height / bgImg.naturalHeight);
      const dw = bgImg.naturalWidth * scale;
      const dh = bgImg.naturalHeight * scale;
      ctx.drawImage(bgImg, (this.width - dw) / 2, (this.height - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    const vignette = ctx.createLinearGradient(0, 0, 0, this.height);
    vignette.addColorStop(0, 'rgba(10,14,24,0.48)');
    vignette.addColorStop(0.32, 'rgba(10,14,24,0.08)');
    vignette.addColorStop(0.75, 'rgba(10,14,24,0.18)');
    vignette.addColorStop(1, 'rgba(10,14,24,0.62)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);

    const ambColor =
      this.activeBiome === 'bg_ashen_wastes'
        ? 'rgba(251, 146, 60,'
        : this.activeBiome === 'bg_frozen_citadel'
          ? 'rgba(186, 230, 253,'
          : this.activeBiome === 'bg_emerald_fen'
            ? 'rgba(52, 211, 153,'
            : this.activeBiome === 'bg_obsidian_throne'
              ? 'rgba(192, 132, 252,'
              : 'rgba(254, 240, 138,';
    for (const a of this.ambient) {
      ctx.fillStyle = `${ambColor}${a.a})`;
      ctx.beginPath();
      ctx.arc(a.x * this.width, a.y * this.height, a.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const sorted = [...this.units].sort((a, b) => a.y - b.y);
    for (const u of sorted) {
      this.drawUnit(ctx, u);
    }

    for (const p of this.projectiles) {
      ctx.save();
      if (p.style === 'meteor') {
        const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 1.4);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.5, '#f97316');
        grad.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.style === 'lightning') {
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x - 14, p.y - 10);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.style === 'orb') {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p.x - 9, p.y);
        ctx.lineTo(p.x + 5, p.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const pt of this.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      if (pt.kind === 'ring') {
        const radius = pt.size * (1 - alpha * 0.7);
        ctx.strokeStyle = pt.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'coin') {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const ft of this.texts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${Math.round(13 * ft.scale)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(10,14,24,0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // Boss Enrage crimson edge glow when boss < 50% HP
    const activeBoss = this.units.find((u) => u.isBoss && u.hp > 0);
    if (activeBoss && activeBoss.hp / activeBoss.maxHp < 0.5) {
      const pulse = 0.14 + Math.sin(this.roundTimer * 8) * 0.08;
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse + 0.25})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    // Hero Ultimate Screen-Flash Juice
    if (this.ultFlashTime > 0) {
      ctx.save();
      ctx.globalAlpha = (this.ultFlashTime / 0.28) * 0.22;
      ctx.fillStyle = this.ultFlashColor;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawUnit(ctx: CanvasRenderingContext2D, u: BattleUnit) {
    const bob = Math.abs(Math.sin(u.walkPhase)) * 3.2;
    const lungeOffset = (u.team === 'ally' ? 1 : -1) * u.lunge * 6;
    const drawX = u.x + lungeOffset;
    const drawY = u.y - bob;

    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(u.x, u.y + 2, u.size * 0.34, u.size * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();

    if (u.heroId) {
      const def = HERO_MAP[u.heroId];
      const skinId = this.stateRef.heroSkins?.[u.heroId]?.equipped || 'default';
      const skinAura = HERO_AURA_SKINS.find((sk) => sk.id === skinId)?.auraColor || def.accentColor;
      const pulse = 0.72 + Math.sin(this.roundTimer * 6) * 0.22;
      ctx.save();
      ctx.strokeStyle = skinAura;
      ctx.lineWidth = skinId !== 'default' ? 3.2 : 2.6;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + 2, u.size * 0.46, u.size * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Floating Hero Portrait Crest + Nameplate above HP bar
      const portrait = this.images[`hero_${u.heroId}`];
      const crestY = drawY - u.size - 16;
      if (portrait && portrait.complete && portrait.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(drawX - 20, crestY, 8, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(portrait, drawX - 28, crestY - 8, 16, 16);
        ctx.restore();
        ctx.strokeStyle = def.accentColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(drawX - 20, crestY, 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.95;
      ctx.font = '800 9px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(10,14,24,0.9)';
      ctx.strokeText(def.name.toUpperCase(), drawX - 9, crestY + 3);
      ctx.fillStyle = def.accentColor;
      ctx.fillText(def.name.toUpperCase(), drawX - 9, crestY + 3);

      // Live Ultimate Charge mini-bar under HP bar
      const cd = this.heroCooldowns.get(u.heroId) ?? 0;
      const chargePct = Math.max(0, Math.min(1, 1 - cd / def.skillCooldown));
      ctx.fillStyle = 'rgba(10,14,24,0.75)';
      ctx.fillRect(drawX - 18, drawY - u.size + 1, 36, 2.5);
      ctx.fillStyle = chargePct >= 1 ? '#fde047' : '#38bdf8';
      ctx.fillRect(drawX - 18, drawY - u.size + 1, 36 * chargePct, 2.5);
      ctx.restore();
    } else if (u.isTreasureGoblin) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + 2, u.size * 0.5, u.size * 0.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '800 9px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(10,14,24,0.9)';
      ctx.lineWidth = 2.5;
      ctx.strokeText('💰 TREASURE!', drawX, drawY - u.size - 10);
      ctx.fillStyle = '#fde047';
      ctx.fillText('💰 TREASURE!', drawX, drawY - u.size - 10);
      ctx.restore();
    } else if (u.isBoss || u.isRivalHero) {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + 3, u.size * 0.46, u.size * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const img = this.images[u.kind];
    if (img && img.complete && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      const h = u.size;
      const w = h * aspect;
      ctx.save();
      if (u.hitFlash > 0) ctx.filter = 'brightness(2.1)';
      ctx.drawImage(img, drawX - w / 2, drawY - h + 4, w, h);
      ctx.restore();
    }

    if (u.shield > 0) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(drawX, drawY - u.size * 0.45, u.size * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (u.heroId || u.isBoss || u.isRivalHero || u.hp < u.maxHp) {
      const barW = u.isBoss ? 56 : u.heroId || u.isRivalHero ? 36 : 22;
      const barH = u.isBoss ? 5 : 3.5;
      const bx = drawX - barW / 2;
      const by = drawY - u.size - 4;
      const pct = Math.max(0, Math.min(1, u.hp / u.maxHp));

      ctx.fillStyle = 'rgba(10,14,24,0.8)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle = u.team === 'ally' ? (u.heroId ? '#facc15' : '#38bdf8') : '#ef4444';
      ctx.fillRect(bx, by, barW * pct, barH);
    }
  }
}
