import React, { useMemo } from 'react';
import { Flame, Sparkles, X } from 'lucide-react';
import { RIFT_BLESSINGS, RiftBlessing } from '../game/communityData';

interface CrimsonRiftModalProps {
  bestWave: number;
  currentWave: number;
  activeBlessings: RiftBlessing[];
  onSelectBlessing: (blessing: RiftBlessing) => void;
  onClose: () => void;
}

export const CrimsonRiftModal: React.FC<CrimsonRiftModalProps> = ({
  bestWave,
  currentWave,
  activeBlessings,
  onSelectBlessing,
  onClose,
}) => {
  const choices = useMemo(
    () => [...RIFT_BLESSINGS].sort(() => Math.random() - 0.5).slice(0, 3),
    [currentWave]
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, color: '#fb7185' }}>
              <Flame size={16} /> CRIMSON RIFT · WAVE {currentWave}/3
            </h2>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>
              Draft Blessing #{currentWave} (stacks!) · Best Wave: {bestWave}/3
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {activeBlessings.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
            {activeBlessings.map((ab, idx) => (
              <span key={idx} className="synergy-pill" style={{ borderColor: ab.accent, color: ab.accent }}>
                ✓ {ab.name}
              </span>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {choices.map((b) => (
            <button
              key={b.id}
              className="card"
              style={{
                margin: 0,
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: b.accent,
                background: 'linear-gradient(135deg, rgba(26,35,56,0.96), rgba(15,23,42,0.96))',
              }}
              onClick={() => onSelectBlessing(b)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: 13, color: b.accent, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Sparkles size={14} /> {b.name}
                </strong>
                <span className="lvl-badge" style={{ color: '#fde047', background: 'rgba(234,179,8,0.18)' }}>
                  CHOOSE
                </span>
              </div>
              <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>{b.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
