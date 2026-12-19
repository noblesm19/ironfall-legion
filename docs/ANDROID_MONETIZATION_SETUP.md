# Android Production Monetization & Live Multiplayer Setup

This guide covers wiring the production **Google Play Billing**, **Google AdMob**, and **Live Realtime Chat** SDKs when you are ready to upload `app-release.aab` to Google Play Console.

## 1. Google Play Billing (In-App Purchases & Subscriptions)
`src/services/monetization.ts` already calls `window.IronfallBilling.purchase(sku)` automatically when running on native Android (`Capacitor.getPlatform() === 'android'`), and falls back cleanly to Sandbox mode on Web.

**Recommended 5-minute production wiring (RevenueCat):**
1. Install the Capacitor RevenueCat SDK:
   ```bash
   npm install @revenuecat/purchases-capacitor
   npx cap sync android
   ```
2. Create the 11 SKUs listed in `store-assets/PLAY_STORE_LISTING.md` inside **Google Play Console → Monetize → Products**.
3. Initialize `Purchases.configure({ apiKey: 'goog_YOUR_KEY' })` in `src/main.tsx` and expose `window.IronfallBilling.purchase(sku)` calling `Purchases.purchaseStoreProduct(...)`.

## 2. Google AdMob (Optional Rewarded Video Ads)
`src/services/monetization.ts` checks `window.IronfallAds.showRewarded(placement)` on native Android (and bypasses ads automatically with 1-tap instant claims for **Royal Ad-Free Pass** owners!).
1. Install `@capacitor-community/admob` and run `npx cap sync android`.
2. Add your AdMob App ID (`com.google.android.gms.ads.APPLICATION_ID`) inside `android/app/src/main/AndroidManifest.xml`.
3. Wire `window.IronfallAds.showRewarded` to `AdMob.prepareRewardVideoAd` + `AdMob.showRewardVideoAd`.

## 3. Live Cross-Device Community Chat & Guild Sync
`src/services/community.ts` reads `VITE_COMMUNITY_WS_URL` from `.env`. Point it at a Supabase Realtime channel or Firebase Realtime DB instance to enable instant cross-device World Chat, Guild Chat, Alliance Gift Chests, and shared Guild Raid Boss HP!
