import React, { useState } from 'react';
import { Copy, Download, Music, RotateCcw, Settings, Shield, Sparkles, User, Volume2, VolumeX, X } from 'lucide-react';
import { computePlayerPower } from '../game/gameData';
import { getVipTier } from '../game/communityData';
import { formatNumber } from '../game/format';
import { GameState } from '../game/types';

interface SettingsModalProps {
  state: GameState;
  onRenameCommander: (name: string) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleShake: () => void;
  onRedeemCode: (code: string) => string;
  onResetSave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  state,
  onRenameCommander,
  onToggleMute,
  onToggleMusic,
  onToggleShake,
  onRedeemCode,
  onResetSave,
  onClose,
}) => {
  const [nameDraft, setNameDraft] = useState(state.commanderName);
  const [promoCode, setPromoCode] = useState('');
  const [promoStatus, setPromoStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [importCode, setImportCode] = useState('');
  const [showImport, setShowImport] = useState(false);

  const handleExportSave = async () => {
    try {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
      await navigator.clipboard.writeText(code);
      setBackupMsg('Save code copied to clipboard!');
    } catch {
      setBackupMsg('Unable to access clipboard in this browser.');
    }
  };

  const handleImportSave = () => {
    try {
      const decoded = decodeURIComponent(escape(atob(importCode.trim())));
      const parsed = JSON.parse(decoded);
      if (!parsed || typeof parsed.stage !== 'number') throw new Error('Invalid');
      localStorage.setItem('ironfall_legion_save_v1', JSON.stringify(parsed));
      window.location.reload();
    } catch {
      setBackupMsg('Invalid save backup code.');
    }
  };

  const power = computePlayerPower(state);
  const vip = getVipTier(state.entitlements.totalSpentUsd);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15 }}>
            <Settings size={16} /> COMMANDER PROFILE & SETTINGS
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close Settings">
            <X size={16} />
          </button>
        </div>

        {/* Commander Name */}
        <div className="card">
          <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 5, display: 'flex', alignItems: 'center', gap: 5 }}>
            <User size={12} /> COMMANDER NAME (SHOWN IN CHAT & ARENA)
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              maxLength={18}
              style={{
                flex: 1,
                background: '#0b0f1a',
                border: '1px solid rgba(148,163,184,0.3)',
                borderRadius: 9,
                color: '#f8fafc',
                padding: '7px 10px',
                fontSize: 12,
                fontWeight: 700,
              }}
            />
            <button className="btn btn-gold" onClick={() => onRenameCommander(nameDraft)}>
              SAVE
            </button>
          </div>
        </div>

        {/* War Record Stats */}
        <div className="card gold-border">
          <div style={{ fontSize: 11, fontWeight: 800, color: '#fde047', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Shield size={13} /> LIFETIME WAR RECORD
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 11 }}>
            <div>Legion Power: <strong style={{ color: '#fde047' }}>{formatNumber(power)}</strong></div>
            <div>Highest Stage: <strong>{state.highestStage}</strong></div>
            <div>Enemies Slain: <strong>{formatNumber(state.totalKills)}</strong></div>
            <div>Prestiges: <strong>{state.totalPrestiges}</strong></div>
            <div>Arena ELO: <strong style={{ color: '#7dd3fc' }}>{state.arena.elo}</strong></div>
            <div>VIP Rank: <strong style={{ color: vip.chatColor }}>VIP {vip.level} ({vip.title})</strong></div>
          </div>
        </div>

        {/* Toggles */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {state.soundMuted ? <VolumeX size={14} /> : <Volume2 size={14} color="#7dd3fc" />}
              Sound Effects
            </span>
            <button className={`btn ${state.soundMuted ? 'btn-dark' : 'btn-blue'}`} style={{ padding: '5px 12px' }} onClick={onToggleMute}>
              {state.soundMuted ? 'OFF' : 'ON'}
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Music size={14} color="#c084fc" />
              Ambient Fantasy Music
            </span>
            <button className={`btn ${state.musicEnabled ? 'btn-blue' : 'btn-dark'}`} style={{ padding: '5px 12px' }} onClick={onToggleMusic}>
              {state.musicEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} color="#facc15" />
              Combat Screen Shake
            </span>
            <button className={`btn ${state.screenShakeEnabled ? 'btn-blue' : 'btn-dark'}`} style={{ padding: '5px 12px' }} onClick={onToggleShake}>
              {state.screenShakeEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Promo / Gift Code Redemption */}
        <div className="card" style={{ marginTop: 8 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#fde047', marginBottom: 5 }}>
            REDEEM GIFT CODE (TRY: IRONFALL2026)
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="Enter gift code..."
              style={{
                flex: 1,
                background: '#0b0f1a',
                border: '1px solid rgba(148,163,184,0.3)',
                borderRadius: 8,
                color: '#f8fafc',
                padding: '6px 9px',
                fontSize: 11,
                textTransform: 'uppercase',
              }}
            />
            <button
              className="btn btn-gold"
              style={{ padding: '6px 10px', fontSize: 11 }}
              onClick={() => {
                const msg = onRedeemCode(promoCode);
                setPromoStatus(msg);
                setPromoCode('');
              }}
            >
              CLAIM
            </button>
          </div>
          {promoStatus && <div style={{ fontSize: 10, color: '#4ade80', marginTop: 4 }}>{promoStatus}</div>}
        </div>

        {/* Cloud-Code Save Export / Import */}
        <div className="card" style={{ marginTop: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button className="btn btn-dark btn-row" style={{ padding: '6px 8px', fontSize: 11 }} onClick={handleExportSave}>
              <Copy size={12} /> Export Save
            </button>
            <button className="btn btn-dark btn-row" style={{ padding: '6px 8px', fontSize: 11 }} onClick={() => setShowImport((v) => !v)}>
              <Download size={12} /> Import Save
            </button>
          </div>
          {showImport && (
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <input
                value={importCode}
                onChange={(e) => setImportCode(e.target.value)}
                placeholder="Paste backup code..."
                style={{
                  flex: 1,
                  background: '#0b0f1a',
                  border: '1px solid rgba(148,163,184,0.3)',
                  borderRadius: 8,
                  color: '#f8fafc',
                  padding: '5px 8px',
                  fontSize: 11,
                }}
              />
              <button className="btn btn-blue" style={{ padding: '5px 10px', fontSize: 11 }} onClick={handleImportSave}>
                LOAD
              </button>
            </div>
          )}
          {backupMsg && <div style={{ fontSize: 10, color: '#4ade80', marginTop: 5, textAlign: 'center' }}>{backupMsg}</div>}
        </div>

        {/* Safe Reset Save */}
        <div style={{ marginTop: 10 }}>
          {!confirmReset ? (
            <button
              className="btn btn-dark btn-row"
              style={{ width: '100%', color: '#fca5a5', borderColor: 'rgba(239,68,68,0.35)' }}
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={13} /> Reset Campaign Save
            </button>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button className="btn btn-dark" onClick={() => setConfirmReset(false)}>
                CANCEL
              </button>
              <button
                className="btn"
                style={{ background: '#dc2626', color: '#ffffff' }}
                onClick={() => {
                  onResetSave();
                  onClose();
                }}
              >
                CONFIRM RESET
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
