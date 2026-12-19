import React from 'react';
import { Check, Gem, Sparkles, Star, Swords, X } from 'lucide-react';
import { HERO_MAP } from '../game/gameData';
import { HERO_AURA_SKINS, HERO_COLLECTION_PASSIVES, HeroAuraSkinId } from '../game/talentsData';
import { GameState, HeroId } from '../game/types';

interface HeroInspectModalProps {
  heroId: HeroId;
  state: GameState;
  onUnlockOrEquipSkin: (heroId: HeroId, skinId: HeroAuraSkinId) => void;
  onClose: () => void;
}

export const HeroInspectModal: React.FC<HeroInspectModalProps> = ({
  heroId,
  state,
  onUnlockOrEquipSkin,
  onClose,
}) => {
  const def = HERO_MAP[heroId];
  const prog = state.heroes[heroId];
  const skinState = state.heroSkins[heroId] || { equipped: 'default', owned: ['default'] };
  const equippedSkin = HERO_AURA_SKINS.find((s) => s.id === skinState.equipped) || HERO_AURA_SKINS[0];

  const lvlMult = Math.pow(1.15, prog.level - 1);
  const starMult = 1 + (prog.stars - 1) * 0.55;
  const skinAtkMult = 1 + equippedSkin.atkBonusPct / 100;
  const effAtk = Math.round(def.baseAtk * lvlMult * starMult * skinAtkMult);
  const effHp = Math.round(def.baseHp * lvlMult * starMult);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h2 className="section-title" style={{ fontSize: 15, color: def.accentColor }}>
            {def.name.toUpperCase()} · {def.title.toUpperCase()}
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close Hero Details">
            <X size={16} />
          </button>
        </div>

        {/* Hero Portrait & Stats */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
          <div
            className={`hero-portrait-wrap ${def.rarity}`}
            style={{
              width: 84,
              height: 84,
              boxShadow: equippedSkin.auraColor ? `0 0 18px ${equippedSkin.auraColor}` : undefined,
              borderColor: equippedSkin.auraColor || undefined,
            }}
          >
            <img src={def.portrait} alt={def.name} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, color: def.accentColor, fontWeight: 800 }}>
              {def.rarity} · {def.role}
            </div>
            <div style={{ fontSize: 12, color: '#fde047', marginTop: 3, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Star size={12} fill="#fde047" /> {prog.stars} Stars · Lv.{prog.level}
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>
              Base ATK: <strong style={{ color: '#fb923c' }}>{effAtk}</strong> · Base HP: <strong style={{ color: '#60a5fa' }}>{effHp}</strong>
            </div>
            <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
              <Swords size={10} style={{ verticalAlign: 'middle' }} /> Cooldown: {def.skillCooldown}s
            </div>
          </div>
        </div>

        {/* Ultimate Skill Card */}
        <div className="card" style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: def.accentColor, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Sparkles size={13} /> ULTIMATE: {def.skillName.toUpperCase()}
          </div>
          <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>{def.skillDesc}</div>
        </div>

        {/* Account-Wide Collection Passive */}
        {(() => {
          const passive = HERO_COLLECTION_PASSIVES[heroId];
          const active = prog.unlocked && prog.level >= passive.unlockLevel;
          return (
            <div className={`card ${active ? 'gold-border' : ''}`} style={{ marginBottom: 10, padding: '7px 10px' }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: active ? '#4ade80' : '#94a3b8' }}>
                {active ? '✓ LV.5 GLOBAL PASSIVE ACTIVE' : `LOCKED · UNLOCKS AT HERO LV.${passive.unlockLevel}`}
              </div>
              <div style={{ fontSize: 11, color: '#e2e8f0', marginTop: 2 }}>{passive.label}</div>
            </div>
          );
        })()}

        {/* Unlockable Battlefield Aura Skins */}
        <div style={{ fontSize: 11, fontWeight: 800, color: '#fde047', marginBottom: 6 }}>
          BATTLEFIELD AURA SKINS (COSMETIC + BONUS)
        </div>
        {HERO_AURA_SKINS.map((skin) => {
          const owned = skinState.owned.includes(skin.id);
          const equipped = skinState.equipped === skin.id;

          return (
            <div key={skin.id} className="card" style={{ padding: '8px 10px', borderColor: equipped ? '#fde047' : undefined }}>
              <div className="upgrade-row">
                <div className="upgrade-info">
                  <div className="upgrade-name" style={{ color: skin.auraColor || '#f8fafc' }}>
                    {skin.name}
                  </div>
                  <div className="upgrade-sub">{skin.desc}</div>
                </div>
                {equipped ? (
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#4ade80', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Check size={13} /> ACTIVE
                  </span>
                ) : owned ? (
                  <button
                    className="btn btn-blue"
                    style={{ padding: '6px 10px' }}
                    onClick={() => onUnlockOrEquipSkin(heroId, skin.id)}
                  >
                    EQUIP
                  </button>
                ) : (
                  <button
                    className="btn btn-gold"
                    style={{ padding: '6px 10px' }}
                    disabled={state.gems < skin.gemCost}
                    onClick={() => onUnlockOrEquipSkin(heroId, skin.id)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Gem size={11} /> {skin.gemCost}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
