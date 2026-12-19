import React, { useState } from 'react';
import { Dices, Gem, Play, Sparkles, X } from 'lucide-react';
import { LUCKY_WHEEL_REWARDS, WheelReward } from '../game/communityData';
import { GameState } from '../game/types';

interface LuckyWheelModalProps {
  state: GameState;
  onSpin: (mode: 'free' | 'ad' | 'gems') => Promise<WheelReward | null>;
  onClose: () => void;
}

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({
  state,
  onSpin,
  onClose,
}) => {
  const [spinning, setSpinning] = useState(false);
  const [lastWin, setLastWin] = useState<WheelReward | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const freeAvailable = state.freeWheelSpinDate !== today;

  const handleSpin = async (mode: 'free' | 'ad' | 'gems') => {
    if (spinning) return;
    setSpinning(true);
    await new Promise((r) => setTimeout(r, 480));
    const res = await onSpin(mode);
    if (res) setLastWin(res);
    setSpinning(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15 }}>
            <Dices size={16} /> IMPERIAL FORTUNE WHEEL
          </h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, marginBottom: 12 }}>
          {LUCKY_WHEEL_REWARDS.map((r) => {
            const won = lastWin?.id === r.id;
            return (
              <div
                key={r.id}
                className="card"
                style={{
                  margin: 0,
                  borderColor: won ? '#fde047' : r.color,
                  background: won ? 'rgba(250,204,21,0.2)' : undefined,
                  padding: '7px 8px',
                  gridColumn: r.id === 'w_leg_gear' ? 'span 2' : undefined,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, color: r.color }}>{r.label}</div>
              </div>
            );
          })}
        </div>

        {lastWin && (
          <div style={{ fontSize: 12, fontWeight: 800, color: '#4ade80', marginBottom: 10 }}>
            <Sparkles size={13} style={{ verticalAlign: 'middle' }} /> WON: {lastWin.label}!
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {freeAvailable ? (
            <button className="btn btn-green" disabled={spinning} onClick={() => handleSpin('free')}>
              {spinning ? 'SPINNING...' : 'FREE DAILY SPIN'}
            </button>
          ) : (
            <button className="btn btn-gold btn-row" disabled={spinning} onClick={() => handleSpin('ad')}>
              <Play size={12} fill="#111827" />
              {state.entitlements.noAdsPass ? 'FREE PASS SPIN' : 'AD SPIN'}
            </button>
          )}
          <button
            className="btn btn-blue"
            disabled={spinning || state.gems < 40}
            onClick={() => handleSpin('gems')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Gem size={11} /> SPIN (40 Gems)
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
