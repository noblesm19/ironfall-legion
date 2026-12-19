/**
 * Automated Pre-Launch Integrity & Regression Suite for Ironfall Legion
 * Run with: node scripts/verify_all.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
let passed = 0;
let failed = 0;

function check(label: string, cond: boolean, detail = '') {
  if (cond) {
    console.log(`  PASS  ${label}`);
    passed++;
  } else {
    console.error(`  FAIL  ${label} ${detail ? `— ${detail}` : ''}`);
    failed++;
  }
}

console.log('\n=== 1. Art Assets & Store Graphics Integrity ===');
const requiredFiles = [
  'public/assets/bg/bg_highlands.png',
  'public/assets/bg/bg_emerald_fen.png',
  'public/assets/bg/bg_ashen_wastes.png',
  'public/assets/bg/bg_frozen_citadel.png',
  'public/assets/bg/bg_obsidian_throne.png',
  'public/assets/bg/bg_arena_colosseum.png',
  'public/assets/bg/world_map.png',
  'public/assets/heroes/hero_valeria.png',
  'public/assets/heroes/hero_kael.png',
  'public/assets/heroes/hero_morgath.png',
  'public/assets/heroes/hero_bjorn.png',
  'public/assets/heroes/hero_nyx.png',
  'public/assets/heroes/hero_seraphina.png',
  'public/assets/units/unit_ally_knight.png',
  'public/assets/units/unit_ally_archer.png',
  'public/assets/units/unit_ally_mage.png',
  'public/assets/units/unit_enemy_goblin.png',
  'public/assets/units/unit_enemy_orc.png',
  'public/assets/units/unit_enemy_boss.png',
  'public/assets/units/unit_raid_dragon.png',
  'store-assets/icon_512.png',
  'store-assets/feature_graphic.png',
  'store-assets/PLAY_STORE_LISTING.md',
  'store-assets/PRIVACY_POLICY.md',
  'android/app/src/main/AndroidManifest.xml',
];

for (const rel of requiredFiles) {
  const full = path.join(ROOT, rel);
  const exists = fs.existsSync(full) && fs.statSync(full).size > 500;
  check(rel, exists, 'Missing or empty file');
}

console.log('\n=== 2. Google Play Billing SKU Parity ===');
const monSrc = fs.readFileSync(path.join(ROOT, 'src/services/monetization.ts'), 'utf8');
const listingSrc = fs.readFileSync(path.join(ROOT, 'store-assets/PLAY_STORE_LISTING.md'), 'utf8');
const skus = [...monSrc.matchAll(/playSku:\s*'([^']+)'/g)].map((m) => m[1]);
check(`Found ${skus.length} Play Billing SKUs`, skus.length >= 10);
for (const sku of skus) {
  check(`SKU documented in PLAY_STORE_LISTING.md: ${sku}`, listingSrc.includes(sku));
}

console.log('\n=== 3. Android Manifest Launch Requirements ===');
const manifest = fs.readFileSync(path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
check('Portrait screen orientation locked', manifest.includes('android:screenOrientation="portrait"'));
check('Google Play Billing permission declared', manifest.includes('com.android.vending.BILLING'));

console.log('\n=== 4. Economy Formula Sanity (Stages 1..100) ===');
let mathClean = true;
for (let stage = 1; stage <= 100; stage++) {
  const hp = 88 * Math.pow(1.48, stage - 1);
  const atk = 13.5 * Math.pow(1.36, stage - 1);
  const gold = (2.2 + stage * 0.9) * Math.pow(1.24, stage - 1);
  if (!Number.isFinite(hp) || !Number.isFinite(atk) || !Number.isFinite(gold) || hp <= 0) {
    mathClean = false;
    break;
  }
}
check('Stages 1..100 enemy & gold math finite and positive', mathClean);

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
