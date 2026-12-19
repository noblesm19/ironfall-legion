# Ironfall Legion — Google Play Store Publishing Kit

Everything below is ready to copy-paste directly into **Google Play Console**.

---

## 1. App Identity
- **App Name (30 chars max):** `Ironfall Legion: Idle War`
- **Package ID:** `com.ironfallstudios.ironfalllegion`
- **Category:** Games → Strategy (or Simulation)
- **Tags:** Idle, Auto-Battler, Strategy, Fantasy, Offline, Army, RPG
- **Content Rating:** Everyone 10+ (Fantasy Violence, In-App Purchases)
- **Pricing:** Free with In-App Purchases & Optional Rewarded Ads

---

## 2. Store Listing Copy

### Short Description (80 chars max)
`Command vast fantasy armies, summon legendary heroes & conquer endless wars!`

### Full Description
Lead your legions to glory in **Ironfall Legion**, a richly illustrated idle auto-battler and strategic army simulator!

Watch dozens of armored Knights, Arcane Archers, and Siege Mages clash in real-time against ruthless goblin hordes, orc berserkers, and towering Dread Warlord bosses across painterly fantasy battlefields — from the Sunlit Highlands to the Ashen Wastes and Frozen Citadel.

**MASSIVE AUTO-BATTLES & TACTICAL SMITE**
- Every fallen soldier — friend or foe — drops gleaming gold to fuel your war machine.
- Sit back and let your legion crush waves automatically, or tap the battlefield to unleash **Commander's Arcane Smite**, blasting enemies and rallying nearby troops!
- Toggle 2x/3x speed, Auto-Push, or Stage Farming whenever you hit a tough Boss wall.

**COLLECT & SYNERGIZE LEGENDARY HEROES**
- Recruit 6 iconic champions — including **Valeria the Sunblade**, **Kael Stormbow**, **Morgath Pyrelord**, **Bjorn Ironwall**, **Nyx Shadowfang**, and **Seraphina Dawnweaver**.
- Unlock up to 4 War Formation slots and trigger powerful Class Synergies (*Iron Vanguard*, *Arcane Tempest*, *Divine Crusade*, *War Council*).
- Unleash devastating Hero Ultimates like *Meteor Barrage*, *Solar Cleave*, and *Tempest Volley*.

**WORLD MAP CONQUEST & TOWER OF VALOR**
- Conquer 8 territories across 5 painterly fantasy kingdoms (*Sunlit Highlands*, *Emerald Fen*, *Ashen Wastes*, *Frozen Citadel*, *Obsidian Throne*) to harvest hourly Gold, Forge Iron, and Gems from your Realm Tribute Vault.
- Climb the **Tower of Valor** vertical boss gauntlet for massive Forge Iron and Gem breakthroughs.

**ASYNCHRONOUS PVP GRAND COLOSSEUM**
- Clash against rival players' saved warbands and hero formations inside the sunlit Grand Colosseum.
- Climb 6 competitive Leagues from *Bronze Squire* to *Imperial Grandmaster*, earn daily League Gems, and spend Arena Honor Tokens on Legendary Hero Shards and Warforge Iron.

**DEEP IDLE PROGRESSION, WAR FORGE & SEASON PASS**
- Forge and equip **Legendary War Gear** (Greatblades, Cuirasses, War Banners, Arcane Signets) in the Imperial War Forge.
- Advance through the 10-Tier **Season Warlord Pass**, claim 7-Day Royal Check-In rewards, dispatch Hero Patrols, forge permanent Ancient Relics, and issue a Royal Decree Prestige for permanent Imperial Crowns!

---

## 3. Store Graphics (Ready to Upload)
All assets are exported to exact Google Play Console dimensions in `store-assets/`:
- **App Icon (512×512 PNG):** `store-assets/icon_512.png`
- **Feature Graphic (1024×500 PNG):** `store-assets/feature_graphic.png`
- **Phone Screenshots (1080×2160 PNG):**
  1. `store-assets/screenshots/01_battle_army.png`
  2. `store-assets/screenshots/02_heroes_summon.png`
  3. `store-assets/screenshots/03_empire_relics.png`
  4. `store-assets/screenshots/04_warlord_shop.png`

---

## 4. In-App Products & Subscriptions (Google Play Billing SKUs)
Create these exact product IDs in **Play Console → Monetize → Products**:

| SKU | Type | Name | Price |
| --- | --- | --- | --- |
| `com.ironfallstudios.ironfalllegion.starter_bundle` | One-time (Non-consumable) | Starter Warlord Pack | $2.99 |
| `com.ironfallstudios.ironfalllegion.daily_flash_crate` | Consumable | 24h Royal Flash Crate | $1.99 |
| `com.ironfallstudios.ironfalllegion.no_ads_pass` | One-time (Non-consumable) | Royal Ad-Free Pass | $4.99 |
| `com.ironfallstudios.ironfalllegion.season_pass` | One-time (Seasonal) | Warlord's Season Pass | $9.99 |
| `com.ironfallstudios.ironfalllegion.growth_fund` | One-time (Non-consumable) | Imperial Growth Fund (6,700 Gems) | $14.99 |
| `com.ironfallstudios.ironfalllegion.alliance_feast` | Consumable | Alliance Feast Chest (Guild Gift) | $4.99 |
| `com.ironfallstudios.ironfalllegion.mythic_twins` | One-time (Non-consumable) | Mythic Legends Pack | $19.99 |
| `ironfalllegion.vip_monthly` | Subscription (Monthly) | VIP Warlord Pass | $7.99/mo |
| `com.ironfallstudios.ironfalllegion.gems_150` | Consumable | Pouch of Gems (150) | $0.99 |
| `com.ironfallstudios.ironfalllegion.gems_850` | Consumable | Warlord Gem Chest (850) | $4.99 |
| `com.ironfallstudios.ironfalllegion.gems_2800` | Consumable | Citadel Gem Vault (2,800) | $14.99 |
| `com.ironfallstudios.ironfalllegion.gems_11000` | Consumable | Imperial Treasury (11,000) | $49.99 |

---

## 5. Data Safety Form Answers
- **Collects or shares user data?** Only standard Google Play Billing purchase tokens & AdMob advertising ID (if Rewarded Ads are enabled). No personal account registration, no location, no contacts, no camera/mic.
- **Data encrypted in transit?** Yes (HTTPS / Google Play Services).
- **Save data storage:** Local on-device (`localStorage`), never sold to third parties.

---

## 6. Final Release Steps to Upload `.aab`
1. Install JDK 17 (`brew install openjdk@17`) and Android Studio (or Android SDK cmdline-tools) if not already installed on your Mac.
2. Run `./scripts/build_release_aab.sh` to generate your upload keystore and build `android/app/build/outputs/bundle/release/app-release.aab`.
3. Upload `app-release.aab` to Google Play Console → **Production** (or **Closed Testing** first for new personal Play accounts).
4. Paste the listing copy, upload the graphics from `store-assets/`, host `store-assets/PRIVACY_POLICY.md` at your privacy policy URL, and submit for review!
