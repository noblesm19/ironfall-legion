import React from 'react';
import { Calendar, Check, Crown, Gift, Lock, X } from 'lucide-react';
import { BATTLE_PASS_TIERS, LOGIN_CALENDAR_DAYS } from '../game/metaData';
import { GameState } from '../game/types';

interface BattlePassModalProps {
  state: GameState;
  onClaimTier: (tier: number, premium: boolean) => void;
  onUnlockPremium: () => void;
  onClose: () => void;
}

export const BattlePassModal: React.FC<BattlePassModalProps> = ({
  state,
  onClaimTier,
  onUnlockPremium,
  onClose,
}) => {
  const { xp, premiumUnlocked, claimedFreeTiers, claimedPremiumTiers } = state.battlePass;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxHeight: '82dvh', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15 }}>
              <Crown size={16} /> SEASON 1 WARLORD PASS
            </h2>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>
              Battle XP: <strong style={{ color: '#fde047' }}>{xp}</strong> (Earn from Battles, PvP & Sieges)
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {!premiumUnlocked && (
          <button
            className="btn btn-gold"
            style={{ width: '100%', marginBottom: 10, padding: '9px 12px', whiteSpace: 'normal', textAlign: 'center' }}
            onClick={onUnlockPremium}
          >
            <span>UNLOCK PREMIUM PASS ($9.99)</span>
            <span style={{ fontSize: 10, opacity: 0.85 }}>580+ Gems · Epic Gear · Seraphina Shards</span>
          </button>
        )}

        <div style={{ overflowY: 'auto', flex: 1, paddingRight: 2 }}>
          {BATTLE_PASS_TIERS.map((t) => {
            const reached = xp >= t.xpReq;
            const freeClaimed = claimedFreeTiers.includes(t.tier);
            const premClaimed = claimedPremiumTiers.includes(t.tier);

            return (
              <div key={t.tier} className="card" style={{ padding: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: reached ? '#fde047' : '#94a3b8' }}>
                    TIER {t.tier} ({t.xpReq} XP)
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <button
                    className={`btn ${freeClaimed ? 'btn-dark' : reached ? 'btn-blue' : 'btn-dark'}`}
                    disabled={!reached || freeClaimed}
                    onClick={() => onClaimTier(t.tier, false)}
                    style={{ fontSize: 10, padding: '6px 8px' }}
                  >
                    <span>FREE: {t.freeLabel}</span>
                    {freeClaimed && <span style={{ color: '#4ade80' }}>CLAIMED</span>}
                  </button>
                  <button
                    className={`btn ${premClaimed ? 'btn-dark' : reached && premiumUnlocked ? 'btn-gold' : 'btn-dark'}`}
                    disabled={!reached || premClaimed}
                    onClick={() => onClaimTier(t.tier, true)}
                    style={{ fontSize: 10, padding: '6px 8px' }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      {!premiumUnlocked && <Lock size={10} />} {t.premLabel}
                    </span>
                    {premClaimed && <span style={{ color: '#4ade80' }}>CLAIMED</span>}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface LoginCalendarModalProps {
  state: GameState;
  onClaimToday: () => void;
  onClose: () => void;
}

export const LoginCalendarModal: React.FC<LoginCalendarModalProps> = ({
  state,
  onClaimToday,
  onClose,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const canClaimToday = state.loginCalendar.lastClaimDate !== today;
  const claimedCount = state.loginCalendar.claimedDays.length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15 }}>
            <Calendar size={16} /> 7-DAY ROYAL CHECK-IN
          </h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, marginBottom: 12 }}>
          {LOGIN_CALENDAR_DAYS.map((d) => {
            const claimed = state.loginCalendar.claimedDays.includes(d.day);
            const isNext = d.day === (claimedCount % 7) + 1 && canClaimToday;

            return (
              <div
                key={d.day}
                className={`card ${isNext ? 'gold-border' : ''}`}
                style={{
                  margin: 0,
                  gridColumn: d.day === 7 ? 'span 2' : undefined,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700 }}>DAY {d.day}</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: d.day === 7 ? '#fde047' : '#f8fafc' }}>
                    {d.label}
                  </div>
                </div>
                {claimed ? (
                  <Check size={16} color="#4ade80" />
                ) : (
                  <Gift size={15} color={isNext ? '#facc15' : '#64748b'} />
                )}
              </div>
            );
          })}
        </div>

        <button
          className="btn btn-gold"
          style={{ width: '100%', padding: '10px 12px' }}
          disabled={!canClaimToday}
          onClick={onClaimToday}
        >
          {canClaimToday ? `CLAIM DAY ${(claimedCount % 7) + 1} REWARD` : 'CLAIMED TODAY — COME BACK TOMORROW'}
        </button>
      </div>
    </div>
  );
};
