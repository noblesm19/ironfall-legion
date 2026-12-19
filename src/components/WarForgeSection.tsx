import React from 'react';
import { Flag, Gem, Hammer, Shield, Sparkles, Sword, Trash2 } from 'lucide-react';
import { computeGearBonuses } from '../game/metaData';
import { GameState, GearItem, GearSlot } from '../game/types';

interface WarForgeSectionProps {
  state: GameState;
  onForge: (useGems: boolean) => void;
  onEquip: (item: GearItem) => void;
  onAutoEquipBest: () => void;
  onSalvageLowRarity: () => void;
  onSalvage: (item: GearItem) => void;
}

const SLOT_META: { slot: GearSlot; label: string; icon: React.ReactNode }[] = [
  { slot: 'weapon', label: 'Greatblade', icon: <Sword size={14} color="#fb923c" /> },
  { slot: 'armor', label: 'Cuirass', icon: <Shield size={14} color="#60a5fa" /> },
  { slot: 'banner', label: 'War Banner', icon: <Flag size={14} color="#facc15" /> },
  { slot: 'signet', label: 'Signet', icon: <Sparkles size={14} color="#c084fc" /> },
];

const RARITY_COLOR: Record<string, string> = {
  Common: '#cbd5e1',
  Rare: '#38bdf8',
  Epic: '#c084fc',
  Legendary: '#facc15',
};

export const WarForgeSection: React.FC<WarForgeSectionProps> = ({
  state,
  onForge,
  onEquip,
  onAutoEquipBest,
  onSalvageLowRarity,
  onSalvage,
}) => {
  const totals = computeGearBonuses(state.equippedGear);

  return (
    <div>
      {/* Forge Action Header */}
      <div className="card gold-border">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#fde047', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Hammer size={14} /> IMPERIAL WAR FORGE
            </div>
            <div style={{ fontSize: 10, color: '#cbd5e1' }}>
              Forge Iron: <strong style={{ color: '#fb923c' }}>{state.forgeIron}</strong> · Total Gear: +{totals.atkPct}% ATK · +{totals.hpPct}% HP · +{totals.critPct}% CRIT
            </div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            className="btn btn-gold"
            disabled={state.forgeIron < 30}
            onClick={() => onForge(false)}
          >
            <span>FORGE GEAR</span>
            <span style={{ fontSize: 10 }}>30 Forge Iron</span>
          </button>
          <button
            className="btn btn-purple"
            disabled={state.gems < 55}
            onClick={() => onForge(true)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Gem size={11} /> MASTERWORK
            </span>
            <span style={{ fontSize: 10 }}>55 Gems (Epic+)</span>
          </button>
        </div>
      </div>

      {/* 4 Equipped War Gear Slots */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 10 }}>
        {SLOT_META.map(({ slot, label, icon }) => {
          const item = state.equippedGear[slot];
          return (
            <div
              key={slot}
              className="card"
              style={{
                margin: 0,
                borderColor: item ? RARITY_COLOR[item.rarity] : undefined,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 800 }}>
                {icon}
                <span style={{ color: item ? RARITY_COLOR[item.rarity] : '#64748b' }}>
                  {item ? item.name : `${label} (Empty)`}
                </span>
              </div>
              {item ? (
                <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 4 }}>
                  <span style={{ color: RARITY_COLOR[item.rarity], fontWeight: 700 }}>{item.rarity}</span> · +{item.atkPct}% ATK · +{item.hpPct}% HP
                  {item.critPct > 0 ? ` · +${item.critPct}% CRIT` : ''}
                  {item.goldPct > 0 ? ` · +${item.goldPct}% Gold` : ''}
                </div>
              ) : (
                <div style={{ fontSize: 10, color: '#64748b', marginTop: 4 }}>
                  Forge gear above to empower your entire legion!
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Gear Armory Inventory */}
      <div className="panel-header-row" style={{ marginBottom: 6 }}>
        <h3 className="section-title" style={{ fontSize: 12 }}>
          ARMORY STASH ({state.gearInventory.length}/16)
        </h3>
        <div style={{ display: 'flex', gap: 5 }}>
          <button className="chip-btn active" onClick={onAutoEquipBest}>
            Auto-Equip Best
          </button>
          <button className="chip-btn" onClick={onSalvageLowRarity}>
            Salvage Low
          </button>
        </div>
      </div>
      {state.gearInventory.length === 0 ? (
        <div className="card" style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center' }}>
          No unequipped gear in stash. Forge new equipment or salvage spares for Iron!
        </div>
      ) : (
        state.gearInventory.map((item) => (
          <div key={item.id} className="card" style={{ borderColor: RARITY_COLOR[item.rarity] }}>
            <div className="upgrade-row">
              <div className="upgrade-info">
                <div className="upgrade-name" style={{ color: RARITY_COLOR[item.rarity] }}>
                  {item.name}
                  <span className="lvl-badge">{item.rarity}</span>
                </div>
                <div className="upgrade-sub">
                  +{item.atkPct}% ATK · +{item.hpPct}% HP
                  {item.critPct > 0 ? ` · +${item.critPct}% CRIT` : ''}
                  {item.goldPct > 0 ? ` · +${item.goldPct}% Gold` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 5 }}>
                <button className="btn btn-green" style={{ padding: '6px 9px' }} onClick={() => onEquip(item)}>
                  EQUIP
                </button>
                <button className="btn btn-dark" style={{ padding: '6px 8px' }} onClick={() => onSalvage(item)} title="Salvage for Iron">
                  <Trash2 size={13} color="#fca5a5" />
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};
