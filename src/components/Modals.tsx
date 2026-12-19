import React, { useState } from 'react';
import { Award, Check, Clock, Coins, Play, Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS_LIST } from '../game/achievementsData';
import { formatNumber, formatTime } from '../game/format';
import { GameState, QuestProgress } from '../game/types';
import { OfflineEarningsReport } from '../game/useGameState';

interface OfflineModalProps {
  report: OfflineEarningsReport;
  hasNoAdsPass: boolean;
  onClaim: (doubled: boolean) => void;
}

export const OfflineModal: React.FC<OfflineModalProps> = ({ report, hasNoAdsPass, onClaim }) => {
  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ textAlign: 'center' }}>
        <Clock size={34} color="#facc15" style={{ margin: '0 auto 8px' }} />
        <h2 className="section-title" style={{ fontSize: 18, marginBottom: 4 }}>
          WELCOME BACK, COMMANDER
        </h2>
        <p style={{ fontSize: 12, color: '#cbd5e1', margin: '0 0 14px' }}>
          Your legion fought tirelessly for <strong>{formatTime(report.elapsedSec)}</strong>!
        </p>

        <div
          className="card gold-border"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, marginBottom: 14 }}
        >
          <Coins size={24} color="#facc15" />
          <span style={{ fontSize: 22, fontWeight: 900, color: '#fde047' }}>
            +{formatNumber(report.baseGold)} Gold
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 8 }}>
          <button className="btn btn-dark" onClick={() => onClaim(false)}>
            CLAIM
          </button>
          <button className="btn btn-gold btn-row" onClick={() => onClaim(true)}>
            <Play size={13} fill="#111827" />
            {hasNoAdsPass ? 'CLAIM 2x (PASS)' : '2x CLAIM (AD)'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface QuestsModalProps {
  state: GameState;
  quests: QuestProgress[];
  onClaim: (id: string) => void;
  onClaimGrandChest: () => void;
  onClaimAchievement: (id: string) => void;
  onClose: () => void;
}

export const QuestsModal: React.FC<QuestsModalProps> = ({
  state,
  quests,
  onClaim,
  onClaimGrandChest,
  onClaimAchievement,
  onClose,
}) => {
  const [tab, setTab] = useState<'quests' | 'achievements'>('quests');
  const claimedCount = quests.filter((q) => q.claimed).length;
  const grandReady = claimedCount >= quests.length && !state.grandQuestChestClaimed;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxHeight: '80dvh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15 }}>
            <Award size={17} /> ROYAL WAR JOURNAL
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close Quests">
            <X size={16} />
          </button>
        </div>

        <div className="segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', marginBottom: 10 }}>
          <button className={tab === 'quests' ? 'active' : ''} onClick={() => setTab('quests')}>
            <Award size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} /> Campaign
          </button>
          <button className={tab === 'achievements' ? 'active' : ''} onClick={() => setTab('achievements')}>
            <Trophy size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} /> Trophies ({state.claimedAchievements.length}/{ACHIEVEMENTS_LIST.length})
          </button>
        </div>

        <div style={{ overflowY: 'auto', flex: 1 }}>
          {tab === 'quests' && (
            <>
              <div className={`card ${grandReady ? 'gold-border' : ''}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#fde047' }}>
                    GRAND CAMPAIGN CHEST ({claimedCount}/{quests.length})
                  </div>
                  <div style={{ fontSize: 10, color: '#cbd5e1' }}>
                    Complete all quests for +120 Gems & +40 Forge Iron!
                  </div>
                </div>
                <button
                  className={`btn ${state.grandQuestChestClaimed ? 'btn-dark' : grandReady ? 'btn-gold' : 'btn-dark'}`}
                  disabled={!grandReady}
                  onClick={onClaimGrandChest}
                >
                  {state.grandQuestChestClaimed ? 'CLAIMED' : 'CLAIM'}
                </button>
              </div>
              {quests.map((q) => {
              const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
              const ready = !q.claimed && q.progress >= q.target;

              return (
                <div key={q.id} className="card">
                  <div className="upgrade-row">
                    <div className="upgrade-info">
                      <div style={{ fontSize: 12, fontWeight: 700 }}>{q.title}</div>
                      <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                        {q.progress}/{q.target} · Reward: +{q.rewardGems} Gems
                      </div>
                      <div
                        style={{
                          height: 5,
                          background: '#0b0f1a',
                          borderRadius: 999,
                          marginTop: 5,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: ready ? '#22c55e' : '#38bdf8',
                          }}
                        />
                      </div>
                    </div>
                    {q.claimed ? (
                      <span style={{ fontSize: 11, color: '#4ade80', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700 }}>
                        <Check size={14} /> DONE
                      </span>
                    ) : (
                      <button
                        className="btn btn-gold"
                        disabled={!ready}
                        onClick={() => onClaim(q.id)}
                      >
                        +{q.rewardGems}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            </>
          )}

          {tab === 'achievements' &&
            ACHIEVEMENTS_LIST.map((ach) => {
              const prog = ach.getProgress(state);
              const claimed = state.claimedAchievements.includes(ach.id);
              const ready = !claimed && prog.current >= prog.target;
              const pct = Math.min(100, Math.round((prog.current / prog.target) * 100));

              return (
                <div key={ach.id} className={`card ${ready ? 'gold-border' : ''}`}>
                  <div className="upgrade-row">
                    <div className="upgrade-info">
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#fde047' }}>
                        {ach.title}
                        <span className="lvl-badge" style={{ marginLeft: 5 }}>{ach.rewardTitle}</span>
                      </div>
                      <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>{ach.desc}</div>
                      <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                        {formatNumber(Math.min(prog.current, prog.target))}/{formatNumber(prog.target)} · +{ach.rewardGems} Gems
                      </div>
                      <div style={{ height: 4, background: '#0b0f1a', borderRadius: 999, marginTop: 4, overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: ready ? '#facc15' : '#38bdf8' }} />
                      </div>
                    </div>
                    {claimed ? (
                      <span style={{ fontSize: 11, color: '#4ade80', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700 }}>
                        <Check size={14} />
                      </span>
                    ) : (
                      <button
                        className="btn btn-gold"
                        disabled={!ready}
                        onClick={() => onClaimAchievement(ach.id)}
                      >
                        +{ach.rewardGems}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
