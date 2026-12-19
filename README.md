# Ironfall Legion — Idle Auto-Battler (Android / Google Play)

A 60fps fantasy idle auto-battler, active clicker, and strategic empire game built with **TypeScript, React, HTML5 Canvas, WebAudio, and Capacitor (Android)** — featuring 100% original custom-illustrated art, simulated & balanced economy scaling, community Guilds & Chat, Asynchronous PvP Colosseum, and a 12-SKU Google Play monetization architecture.

## Core Features
- **60fps Multi-Mode Auto-Battler Engine (`src/engine/battleEngine.ts`):** Massive Knight/Archer/Mage + Hero army clashes across 5 custom painterly biomes (*Sunlit Highlands*, *Emerald Fen*, *Ashen Wastes*, *Frozen Citadel*, *Obsidian Throne*) + Grand Colosseum PvP, Guild Dragon Raid Boss (*Ignis the Molten Wyrm*), Rare Golden Treasure Goblins, Commander's Arcane Smite Combo, War Fever Surge Mode, Live Wave DPS Meter, and Tactical Stances (`Phalanx` / `Charge +ATK` / `Shield +HP`).
- **Deep Progression & Replayability:** 10-level `1.5×` Upgrade Milestones, Legion Tier Evolution (`Tier I–IV`), 6 Collectible Legendary Heroes with Class Synergies & Battlefield Aura Skins, War Forge Equipment Crafting (`Auto-Equip Best` & `Salvage Low`), Imperial Academy Talent Tree, 3-Wave Roguelike *Crimson Rift*, *Tower of Valor*, *World Map* Territory Conquest & Tribute Vault, Rotating Live War Events, Royal War Journal (Quests + 8 Lifetime Trophies), and Royal Decree Prestige.
- **Community & Social:** Customizable Guilds, Cooperative Elder Dragon Raid Boss + Leaderboard, Guild Armory Shop, Live `[Guild]` & `[World]` Chat with Power Flexes & Claimable Alliance Gift Chests, and Realm Leaderboard (`Arena → Ranks`).
- **Google Play Monetization (12 Documented SKUs):** Starter Warlord Pack, 24h Royal Flash Crate, Royal Ad-Free Pass, Season 1 Battle Pass, Imperial Growth Fund (6,700 Gems), Alliance Feast Guild Gift Chest, Mythic Legends Pack, VIP Warlord Monthly Pass, VIP Loyalty Tiers (VIP 0–4), Imperial Fortune Wheel, and 4 Gem Packs.

## Commands
```bash
npm install                   # Install dependencies
npm run dev                   # Play locally at http://localhost:5173 (?reset=1 for fresh save)
npm test                      # Run 41 pre-launch asset, SKU, manifest & math integrity checks
npm run sim                   # Run 120-minute F2P vs Light Spender economy & challenge simulation
npm run cap:sync              # Build production bundle & sync into Capacitor Android project
./scripts/build_release_aab.sh # Build signed Release Android App Bundle (.aab) for Google Play
```

## Launch Promo Codes (Redeem in Settings)
- `IRONFALL2026` — +150 Gems & +50 Forge Iron
- `LEGIONLAUNCH` — +1,000 Gold & +20 Relic Shards
- `DRAGONSLAYER` — +5 Morgath Shards & +75 Gems

## Publishing Documentation
- **Google Play Store Listing, SKUs, Screenshots & Checklist:** `store-assets/PLAY_STORE_LISTING.md`
- **Privacy Policy:** `store-assets/PRIVACY_POLICY.md`
- **Production Play Billing, AdMob & Realtime Chat Wiring:** `docs/ANDROID_MONETIZATION_SETUP.md`
