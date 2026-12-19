import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Purchases, PRODUCT_CATEGORY } from '@revenuecat/purchases-capacitor';
import { AdMob } from '@capacitor-community/admob';

export type ProductId =
  | 'no_ads_royal_pass'
  | 'starter_warlord_bundle'
  | 'daily_flash_crate'
  | 'season_battle_pass'
  | 'growth_fund_campaign'
  | 'alliance_feast_chest'
  | 'mythic_twins_bundle'
  | 'vip_warlord_monthly'
  | 'gems_pouch_150'
  | 'gems_chest_850'
  | 'gems_vault_2800'
  | 'gems_treasury_11000';

export interface StoreProduct {
  id: ProductId;
  playSku: string;
  name: string;
  tagline: string;
  priceDisplay: string;
  priceUsd: number;
  badge?: string;
  gems?: number;
  isOneTime?: boolean;
  isSubscription?: boolean;
}

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'starter_warlord_bundle',
    playSku: 'com.ironfallstudios.ironfalllegion.starter_bundle',
    name: 'Starter Warlord Pack',
    tagline: 'Unlock Kael Stormbow + 600 Gems + Permanent 2x Gold',
    priceDisplay: '$2.99',
    priceUsd: 2.99,
    badge: '500% VALUE',
    gems: 600,
    isOneTime: true,
  },
  {
    id: 'daily_flash_crate',
    playSku: 'com.ironfallstudios.ironfalllegion.daily_flash_crate',
    name: '24h Royal Flash Crate',
    tagline: '250 Gems + 80 Forge Iron + 15 Relic Shards (Refreshes Daily!)',
    priceDisplay: '$1.99',
    priceUsd: 1.99,
    badge: 'FLASH DEAL',
    gems: 250,
  },
  {
    id: 'no_ads_royal_pass',
    playSku: 'com.ironfallstudios.ironfalllegion.no_ads_pass',
    name: 'Royal Ad-Free Pass',
    tagline: 'Zero forced ads + 1-tap instant claim on ALL rewarded boosts forever',
    priceDisplay: '$4.99',
    priceUsd: 4.99,
    badge: 'BEST SELLER',
    isOneTime: true,
  },
  {
    id: 'season_battle_pass',
    playSku: 'com.ironfallstudios.ironfalllegion.season_pass',
    name: "Warlord's Season Pass",
    tagline: 'Unlock all 10 Premium Battle Pass tiers: 580+ Gems, Epic Gear & Seraphina Shards',
    priceDisplay: '$9.99',
    priceUsd: 9.99,
    badge: 'SEASON 1',
    isOneTime: true,
  },
  {
    id: 'growth_fund_campaign',
    playSku: 'com.ironfallstudios.ironfalllegion.growth_fund',
    name: 'Imperial Growth Fund',
    tagline: 'Claim 6,700 Imperial Gems as you reach Stage milestones (Stage 3 to 60)!',
    priceDisplay: '$14.99',
    priceUsd: 14.99,
    badge: '1200% VALUE',
    isOneTime: true,
  },
  {
    id: 'alliance_feast_chest',
    playSku: 'com.ironfallstudios.ironfalllegion.alliance_feast',
    name: 'Alliance Feast Chest',
    tagline: '+600 Gems for YOU + drops a Free Gem Gift Chest for your entire Guild in Chat!',
    priceDisplay: '$4.99',
    priceUsd: 4.99,
    badge: 'GUILD GIFT',
    gems: 600,
  },
  {
    id: 'mythic_twins_bundle',
    playSku: 'com.ironfallstudios.ironfalllegion.mythic_twins',
    name: 'Mythic Legends Pack',
    tagline: 'Unlock Legendary Morgath + Seraphina + Legendary Gear + 1,200 Gems',
    priceDisplay: '$19.99',
    priceUsd: 19.99,
    badge: 'LEGENDARY',
    gems: 1200,
    isOneTime: true,
  },
  {
    id: 'vip_warlord_monthly',
    playSku: 'ironfalllegion.vip_monthly',
    name: 'VIP Warlord Pass',
    tagline: '3x Battle Speed, 24h Offline Cap, +25% Army ATK & 100 Gems/day',
    priceDisplay: '$7.99/mo',
    priceUsd: 7.99,
    badge: 'SUBSCRIPTION',
    isSubscription: true,
  },
  {
    id: 'gems_pouch_150',
    playSku: 'com.ironfallstudios.ironfalllegion.gems_150',
    name: 'Pouch of Gems',
    tagline: '150 Imperial Gems',
    priceDisplay: '$0.99',
    priceUsd: 0.99,
    gems: 150,
  },
  {
    id: 'gems_chest_850',
    playSku: 'com.ironfallstudios.ironfalllegion.gems_850',
    name: 'Warlord Gem Chest',
    tagline: '850 Imperial Gems (+15% Bonus)',
    priceDisplay: '$4.99',
    priceUsd: 4.99,
    badge: 'POPULAR',
    gems: 850,
  },
  {
    id: 'gems_vault_2800',
    playSku: 'com.ironfallstudios.ironfalllegion.gems_2800',
    name: 'Citadel Gem Vault',
    tagline: '2,800 Imperial Gems (+25% Bonus)',
    priceDisplay: '$14.99',
    priceUsd: 14.99,
    gems: 2800,
  },
  {
    id: 'gems_treasury_11000',
    playSku: 'com.ironfallstudios.ironfalllegion.gems_11000',
    name: 'Imperial Treasury',
    tagline: '11,000 Imperial Gems (+45% Bonus)',
    priceDisplay: '$49.99',
    priceUsd: 49.99,
    badge: 'MAX VALUE',
    gems: 11000,
  },
];

export interface PurchaseResult {
  success: boolean;
  sandboxMode: boolean;
  message: string;
}

const REVENUECAT_ANDROID_KEY = import.meta.env.VITE_REVENUECAT_ANDROID_KEY || '';
const PRO_ENTITLEMENT_ID = 'com_ironfallstudios_ironfalllegion_pro';
const ADMOB_REWARDED_ID =
  import.meta.env.VITE_ADMOB_REWARDED_ID || 'ca-app-pub-3940256099942544/5224354917';
const ADMOB_TESTING = (import.meta.env.VITE_ADMOB_TESTING ?? 'true') !== 'false';

class MonetizationService {
  readonly isNativeAndroid = Capacitor.getPlatform() === 'android';
  private billingReady = false;
  private admobReady = false;

  /**
   * Initializes RevenueCat Play Billing & Google AdMob on native Android.
   * Safe no-op in Web preview mode.
   */
  async initialize() {
    if (!this.isNativeAndroid) return;

    if (REVENUECAT_ANDROID_KEY) {
      try {
        await Purchases.configure({ apiKey: REVENUECAT_ANDROID_KEY });
        this.billingReady = true;
      } catch (err) {
        console.warn('[Billing] RevenueCat configure failed:', err);
      }
    }

    try {
      await AdMob.initialize({
        initializeForTesting: ADMOB_TESTING,
      });
      this.admobReady = true;
    } catch (err) {
      console.warn('[AdMob] initialize failed:', err);
    }
  }

  async triggerHaptic(style: 'light' | 'medium' | 'heavy' = 'light') {
    if (!this.isNativeAndroid) return;
    try {
      const map = {
        light: ImpactStyle.Light,
        medium: ImpactStyle.Medium,
        heavy: ImpactStyle.Heavy,
      };
      await Haptics.impact({ style: map[style] });
    } catch {
      // ignore if unsupported
    }
  }

  /**
   * Executes a real Google Play Billing purchase via RevenueCat on Android
   * when VITE_REVENUECAT_ANDROID_KEY is configured, or falls back to Sandbox
   * mode in Web/dev preview.
   */
  async purchaseProduct(product: StoreProduct): Promise<PurchaseResult> {
    await this.triggerHaptic('medium');

    if (this.isNativeAndroid && this.billingReady) {
      try {
        const category = product.isSubscription
          ? PRODUCT_CATEGORY.SUBSCRIPTION
          : PRODUCT_CATEGORY.NON_SUBSCRIPTION;
        const { products } = await Purchases.getProducts({
          productIdentifiers: [product.playSku],
          type: category,
        });
        const storeProduct = products[0];
        if (!storeProduct) {
          return {
            success: false,
            sandboxMode: false,
            message: `Product ${product.playSku} not yet active in Play Console`,
          };
        }
        await Purchases.purchaseStoreProduct({ product: storeProduct });
        return {
          success: true,
          sandboxMode: false,
          message: `Purchased ${product.name}!`,
        };
      } catch (e) {
        return {
          success: false,
          sandboxMode: false,
          message: e instanceof Error ? e.message : 'Purchase canceled',
        };
      }
    }

    // Web / unconfigured sandbox preview mode
    await new Promise((r) => setTimeout(r, 320));
    return {
      success: true,
      sandboxMode: true,
      message: `${product.name} unlocked!`,
    };
  }

  async restorePurchases(): Promise<{ entitlements: string[]; hasPro: boolean }> {
    if (!this.isNativeAndroid || !this.billingReady) {
      return { entitlements: [], hasPro: false };
    }
    try {
      const { customerInfo } = await Purchases.restorePurchases();
      const active = Object.keys(customerInfo.entitlements.active || {});
      return {
        entitlements: active,
        hasPro: Boolean(customerInfo.entitlements.active?.[PRO_ENTITLEMENT_ID]),
      };
    } catch {
      return { entitlements: [], hasPro: false };
    }
  }

  async checkProEntitlement(): Promise<boolean> {
    if (!this.isNativeAndroid || !this.billingReady) return false;
    try {
      const { customerInfo } = await Purchases.getCustomerInfo();
      return Boolean(customerInfo.entitlements.active?.[PRO_ENTITLEMENT_ID]);
    } catch {
      return false;
    }
  }

  /**
   * Shows a real Google AdMob Rewarded Video Ad on native Android, or grants
   * instantly if the player owns the Royal Ad-Free Pass.
   */
  async watchRewardedAd(
    _placement: string,
    hasNoAdsPass: boolean
  ): Promise<{ rewarded: boolean; instant: boolean }> {
    await this.triggerHaptic('light');
    if (hasNoAdsPass) {
      return { rewarded: true, instant: true };
    }

    if (this.isNativeAndroid && this.admobReady) {
      try {
        await AdMob.prepareRewardVideoAd({
          adId: ADMOB_REWARDED_ID,
          isTesting: ADMOB_TESTING,
        });
        const reward = await AdMob.showRewardVideoAd();
        return { rewarded: Boolean(reward), instant: false };
      } catch (err) {
        console.warn('[AdMob] Rewarded ad unavailable:', err);
        return { rewarded: false, instant: false };
      }
    }

    // Web preview simulation
    await new Promise((r) => setTimeout(r, 850));
    return { rewarded: true, instant: false };
  }
}

export const monetization = new MonetizationService();
