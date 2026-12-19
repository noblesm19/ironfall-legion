import React from 'react';
import { CheckCircle2, Crown, Dices, Gem, Play, ShieldCheck, Sparkles, TrendingUp, Zap } from 'lucide-react';
import { GROWTH_FUND_MILESTONES, VIP_TIERS, getVipTier } from '../game/communityData';
import { STORE_PRODUCTS, ProductId, monetization } from '../services/monetization';
import { GameState } from '../game/types';

interface ShopPanelProps {
  state: GameState;
  onPurchase: (id: ProductId) => void;
  onActivateBoost: (kind: 'gold_frenzy' | 'speed_3x' | 'free_gems') => void;
  onOpenWheel: () => void;
  onClaimGrowthMilestone: (stage: number) => void;
}

export const ShopPanel: React.FC<ShopPanelProps> = ({
  state,
  onPurchase,
  onActivateBoost,
  onOpenWheel,
  onClaimGrowthMilestone,
}) => {
  const specialPacks = STORE_PRODUCTS.filter((p) => !p.id.startsWith('gems_'));
  const gemPacks = STORE_PRODUCTS.filter((p) => p.id.startsWith('gems_'));
  const vip = getVipTier(state.entitlements.totalSpentUsd);
  const nextVip = VIP_TIERS.find((v) => v.level === vip.level + 1);

  const isOwned = (id: ProductId) => {
    if (id === 'no_ads_royal_pass') return state.entitlements.noAdsPass;
    if (id === 'starter_warlord_bundle') return state.entitlements.starterBundleClaimed;
    if (id === 'season_battle_pass') return state.battlePass.premiumUnlocked;
    if (id === 'growth_fund_campaign') return state.growthFundUnlocked;
    if (id === 'mythic_twins_bundle') return state.heroes.morgath.unlocked && state.heroes.seraphina.unlocked;
    if (id === 'vip_warlord_monthly') return state.entitlements.vipWarlordPass;
    return false;
  };

  return (
    <div>
      {/* VIP Loyalty Status + Fortune Wheel Row */}
      <div className="card gold-border" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 800, color: vip.chatColor, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Crown size={14} /> VIP {vip.level} · {vip.title.toUpperCase()}
          </div>
          <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>{vip.perkSummary}</div>
          {nextVip && (
            <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 2 }}>
              Next: VIP {nextVip.level} ({nextVip.title}) at ${nextVip.minSpentUsd.toFixed(2)} total
            </div>
          )}
        </div>
        <button className="btn btn-purple btn-row" onClick={onOpenWheel}>
          <Dices size={13} /> WHEEL
        </button>
      </div>

      {/* Free Rewarded Boosts */}
      <div className="panel-header-row">
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={15} /> FREE ROYAL SUPPLY
        </h2>
        <span style={{ fontSize: 10, color: '#86efac', fontWeight: 700 }}>
          {state.entitlements.noAdsPass ? 'AD-FREE PASS ACTIVE' : 'REWARDED BOOSTS'}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 12 }}>
        <button className="card" style={{ margin: 0, textAlign: 'center', cursor: 'pointer' }} onClick={() => onActivateBoost('free_gems')}>
          <Gem size={18} color="#38bdf8" style={{ margin: '0 auto 4px' }} />
          <div style={{ fontSize: 11, fontWeight: 800, color: '#f8fafc' }}>+40 Gems</div>
          <div style={{ fontSize: 9, color: '#fde047', marginTop: 2 }}>
            {state.entitlements.noAdsPass ? '1-TAP FREE' : 'WATCH AD'}
          </div>
        </button>

        <button className="card" style={{ margin: 0, textAlign: 'center', cursor: 'pointer' }} onClick={() => onActivateBoost('gold_frenzy')}>
          <Play size={18} color="#facc15" style={{ margin: '0 auto 4px' }} />
          <div style={{ fontSize: 11, fontWeight: 800, color: '#f8fafc' }}>2x Gold 10m</div>
          <div style={{ fontSize: 9, color: '#fde047', marginTop: 2 }}>
            {state.entitlements.noAdsPass ? '1-TAP FREE' : 'WATCH AD'}
          </div>
        </button>

        <button className="card" style={{ margin: 0, textAlign: 'center', cursor: 'pointer' }} onClick={() => onActivateBoost('speed_3x')}>
          <Zap size={18} color="#c084fc" style={{ margin: '0 auto 4px' }} />
          <div style={{ fontSize: 11, fontWeight: 800, color: '#f8fafc' }}>3x Speed 15m</div>
          <div style={{ fontSize: 9, color: '#fde047', marginTop: 2 }}>
            {state.entitlements.noAdsPass ? '1-TAP FREE' : 'WATCH AD'}
          </div>
        </button>
      </div>

      {/* Imperial Growth Fund Milestones (When Unlocked) */}
      {state.growthFundUnlocked && (
        <div className="card gold-border" style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#fde047', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
            <TrendingUp size={14} /> IMPERIAL GROWTH FUND MILESTONES
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {GROWTH_FUND_MILESTONES.map((ms) => {
              const claimed = state.claimedGrowthStages.includes(ms.stage);
              const ready = state.highestStage >= ms.stage && !claimed;
              return (
                <button
                  key={ms.stage}
                  className={`btn ${claimed ? 'btn-dark' : ready ? 'btn-green' : 'btn-dark'}`}
                  style={{ padding: '6px 4px', fontSize: 10 }}
                  disabled={!ready}
                  onClick={() => onClaimGrowthMilestone(ms.stage)}
                >
                  <span>Stage {ms.stage}</span>
                  <span>{claimed ? 'CLAIMED' : `+${ms.gems} Gems`}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Featured Passes & Bundles */}
      <div className="panel-header-row">
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Crown size={15} /> WARLORD PASSES & PACKS
        </h2>
        {!monetization.isNativeAndroid && (
          <span style={{ fontSize: 9, color: '#94a3b8' }}>Play Billing Sandbox</span>
        )}
      </div>

      {specialPacks.map((pack) => {
        const owned = isOwned(pack.id);
        return (
          <div key={pack.id} className="card gold-border">
            <div className="upgrade-row">
              <div className="upgrade-info">
                <div className="upgrade-name" style={{ color: '#fde047' }}>
                  {pack.name}
                  {pack.badge && (
                    <span
                      className="lvl-badge"
                      style={{ background: 'rgba(234,179,8,0.22)', color: '#fde047' }}
                    >
                      {pack.badge}
                    </span>
                  )}
                </div>
                <div className="upgrade-sub" style={{ color: '#cbd5e1' }}>
                  {pack.tagline}
                </div>
              </div>
              <button
                className={`btn ${owned ? 'btn-dark' : 'btn-gold'}`}
                style={{ minWidth: 84 }}
                disabled={owned}
                onClick={() => onPurchase(pack.id)}
              >
                {owned ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#4ade80' }}>
                    <CheckCircle2 size={13} /> OWNED
                  </span>
                ) : (
                  <span>{pack.priceDisplay}</span>
                )}
              </button>
            </div>
          </div>
        );
      })}

      {/* Gem Packs */}
      <h2 className="section-title" style={{ margin: '12px 0 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
        <Gem size={15} color="#38bdf8" /> IMPERIAL GEM TREASURY
      </h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
        {gemPacks.map((pack) => (
          <div key={pack.id} className="card" style={{ margin: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
            <div>
              <strong style={{ fontSize: 12, color: '#7dd3fc' }}>{pack.name}</strong>
              <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>{pack.tagline}</div>
            </div>
            <button className="btn btn-blue" onClick={() => onPurchase(pack.id)}>
              {pack.priceDisplay}
            </button>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12, textAlign: 'center', fontSize: 10, color: '#64748b', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <ShieldCheck size={12} /> Secured by Google Play Billing &amp; RevenueCat
        </div>
        <button
          className="chip-btn"
          onClick={async () => {
            await monetization.restorePurchases();
          }}
        >
          Restore Purchases
        </button>
      </div>
    </div>
  );
};
