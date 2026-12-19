import { BiomeId } from './types';

const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  if (abs < 1000) return Math.floor(value).toString();
  const tier = Math.min(
    Math.floor(Math.log10(abs) / 3),
    SUFFIXES.length - 1
  );
  const scaled = value / Math.pow(10, tier * 3);
  const formatted = scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1) : scaled.toFixed(2);
  return `${formatted.replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')}${SUFFIXES[tier]}`;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs.toString().padStart(2, '0')}s`;
  return `${secs}s`;
}

export function formatStageLabel(stage: number): {
  chapter: number;
  sub: number;
  zoneName: string;
  biome: BiomeId;
  bgPath: string;
} {
  const chapter = Math.floor((stage - 1) / 10) + 1;
  const sub = ((stage - 1) % 10) + 1;
  const biomeIndex = (chapter - 1) % 5;
  const biomes: { zoneName: string; biome: BiomeId }[] = [
    { zoneName: 'Sunlit Highlands', biome: 'bg_highlands' },
    { zoneName: 'Emerald Fen', biome: 'bg_emerald_fen' },
    { zoneName: 'Ashen Wastes', biome: 'bg_ashen_wastes' },
    { zoneName: 'Frozen Citadel', biome: 'bg_frozen_citadel' },
    { zoneName: 'Obsidian Throne', biome: 'bg_obsidian_throne' },
  ];
  const chosen = biomes[biomeIndex];
  return {
    chapter,
    sub,
    zoneName: chosen.zoneName,
    biome: chosen.biome,
    bgPath: `./assets/bg/${chosen.biome}.png`,
  };
}
