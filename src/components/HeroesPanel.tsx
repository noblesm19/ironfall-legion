import React, { useState } from 'react';
import { Crown, Lock, Sparkles, Star, Users } from 'lucide-react';
import {
  FORMATION_SLOT_UNLOCK_STAGES,
  HERO_LIST,
  HERO_MAP,
  getActiveSynergies,
  getHeroUpgradeGoldCost,
} from '../game/gameData';
import { formatNumber } from '../game/format';
import { GameState, HeroId } from '../game/types';
import { HeroAuraSkinId } from '../game/talentsData';
import { HeroInspectModal } from './HeroInspectModal';

interface HeroesPanelProps {
  state: GameState;
  onUpgradeHero: (heroId: HeroId) => void;
  onPromoteHero: (heroId: HeroId) => void;
  onToggleFormation: (heroId: HeroId) => void;
  onUnlockOrEquipSkin: (heroId: HeroId, skinId: HeroAuraSkinId) => void;
  onSummon: (pulls: 1 | 5) => { heroId: HeroId; shards: number; unlockedNew: boolean }[] | null;
}

export const HeroesPanel: React.FC<HeroesPanelProps> = ({
  state,
  onUpgradeHero,
  onPromoteHero,
  onToggleFormation,
  onUnlockOrEquipSkin,
  onSummon,
}) => {
  const [summonResult, setSummonResult] = useState<
    { heroId: HeroId; shards: number; unlockedNew: boolean }[] | null
  >(null);
  const [inspectHeroId, setInspectHeroId] = useState<HeroId | null>(null);
  const [showSynergyGuide, setShowSynergyGuide] = useState(false);

  const synergies = getActiveSynergies(state.formation);

  const handleSummon = (pulls: 1 | 5) => {
    const res = onSummon(pulls);
    if (res) setSummonResult(res);
  };

  return (
    <div>
      {/* Formation Slots */}
      <div className="panel-header-row">
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Users size={15} /> WAR FORMATION
        </h2>
        <span style={{ fontSize: 11, color: '#94a3b8' }}>
          {state.formation.filter(Boolean).length}/4 Active
        </span>
      </div>

      <div className="formation-slots">
        {state.formation.map((heroId, idx) => {
          const reqStage = FORMATION_SLOT_UNLOCK_STAGES[idx];
          const unlocked =
            state.highestStage >= reqStage || (idx === 3 && state.entitlements.vipWarlordPass);
          const def = heroId ? HERO_MAP[heroId] : null;

          return (
            <div
              key={idx}
              className={`formation-slot ${def ? 'filled' : ''}`}
              onClick={() => heroId && onToggleFormation(heroId)}
            >
              {!unlocked ? (
                <>
                  <Lock size={16} color="#64748b" />
                  <span style={{ fontSize: 10, color: '#64748b', marginTop: 4 }}>
                    Stage {reqStage}
                  </span>
                </>
              ) : def ? (
                <>
                  <img src={def.portrait} alt={def.name} />
                  <div className="formation-slot-label">{def.name}</div>
                </>
              ) : (
                <span style={{ fontSize: 10, color: '#94a3b8', textAlign: 'center', padding: 4 }}>
                  Empty Slot
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Active Synergies + Collapsible Planner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 6, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {synergies.length > 0 ? (
            synergies.map((syn) => (
              <span key={syn.id} className="synergy-pill" title={syn.description}>
                <Crown size={11} /> {syn.name}: {syn.description.split(': ')[1]}
              </span>
            ))
          ) : (
            <span style={{ fontSize: 10, color: '#94a3b8' }}>Deploy 2+ matching roles for Class Synergies</span>
          )}
        </div>
        <button className="chip-btn" onClick={() => setShowSynergyGuide((v) => !v)}>
          {showSynergyGuide ? 'Hide Guide' : 'All Synergies'}
        </button>
      </div>

      {showSynergyGuide && (
        <div className="card" style={{ marginBottom: 10, fontSize: 10, color: '#cbd5e1', display: 'grid', gap: 4 }}>
          <div><strong style={{ color: '#60a5fa' }}>Iron Vanguard:</strong> 2+ Vanguards → +30% Army HP</div>
          <div><strong style={{ color: '#fb923c' }}>Arcane Tempest:</strong> 2+ Rangers/Arcane → +30% Army ATK</div>
          <div><strong style={{ color: '#fde047' }}>Divine Crusade:</strong> Support + Vanguard → +25% Gold & +15% ATK</div>
          <div><strong style={{ color: '#4ade80' }}>War Council:</strong> 3+ Deployed Heroes → +20% All Stats & +15% Gold</div>
        </div>
      )}

      {/* Tavern Hero Summon Banner */}
      <div className="card gold-border" style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#fde047', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={14} /> HERO TAVERN SUMMON
            </div>
            <div style={{ fontSize: 10, color: '#cbd5e1' }}>
              Guaranteed Legendary in {10 - state.pityCounter} pulls
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn btn-blue"
              disabled={state.gems < 45}
              onClick={() => handleSummon(1)}
            >
              <span>1x SUMMON</span>
              <span style={{ fontSize: 10 }}>45 Gems</span>
            </button>
            <button
              className="btn btn-gold"
              disabled={state.gems < 200}
              onClick={() => handleSummon(5)}
            >
              <span>5x SUMMON</span>
              <span style={{ fontSize: 10 }}>200 Gems</span>
            </button>
          </div>
        </div>

        {summonResult && (
          <div
            style={{
              background: 'rgba(11,15,26,0.85)',
              borderRadius: 10,
              padding: 8,
              border: '1px solid rgba(250,204,21,0.35)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: '#fde047' }}>SUMMON RESULTS</span>
              <button
                style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 11, cursor: 'pointer' }}
                onClick={() => setSummonResult(null)}
              >
                Dismiss
              </button>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {summonResult.map((r, i) => {
                const d = HERO_MAP[r.heroId];
                return (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      background: '#1e293b',
                      padding: '4px 7px',
                      borderRadius: 8,
                      fontSize: 11,
                    }}
                  >
                    <img src={d.portrait} alt={d.name} style={{ width: 22, height: 22, borderRadius: 5 }} />
                    <span>
                      <strong>{d.name}</strong> +{r.shards}
                      {r.unlockedNew ? ' NEW!' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Hero Roster */}
      <h2 className="section-title" style={{ marginBottom: 8 }}>LEGENDARY ROSTER</h2>
      {HERO_LIST.map((def) => {
        const prog = state.heroes[def.id];
        const isDeployed = state.formation.includes(def.id);
        const lvlCost = getHeroUpgradeGoldCost(prog.level);
        const shardsNeeded = prog.unlocked ? prog.stars * 10 : def.unlockShards;
        const canPromote = prog.shards >= shardsNeeded;

        return (
          <div key={def.id} className="card">
            <div className="hero-card">
              <div
                className={`hero-portrait-wrap ${def.rarity}`}
                style={{ cursor: 'pointer' }}
                onClick={() => setInspectHeroId(def.id)}
                title="Inspect Hero & Aura Skins"
              >
                <img
                  src={def.portrait}
                  alt={def.name}
                  style={{ filter: prog.unlocked ? 'none' : 'grayscale(0.8) brightness(0.65)' }}
                />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 13 }}>{def.name}</strong>
                  <span style={{ fontSize: 10, color: def.accentColor, fontWeight: 700 }}>
                    {def.rarity} · {def.role}
                  </span>
                </div>
                <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                  <strong style={{ color: '#e2e8f0' }}>{def.skillName}:</strong> {def.skillDesc}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5, fontSize: 11 }}>
                  {prog.unlocked && (
                    <span style={{ color: '#fde047', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                      <Star size={11} fill="#fde047" /> {prog.stars} · Lv.{prog.level}
                    </span>
                  )}
                  <span style={{ color: '#cbd5e1' }}>
                    Shards: {prog.shards}/{shardsNeeded}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, marginTop: 8, justifyContent: 'flex-end' }}>
              <button
                className="btn btn-dark"
                style={{ padding: '6px 9px', fontSize: 11 }}
                onClick={() => setInspectHeroId(def.id)}
              >
                SKINS
              </button>
              {prog.unlocked ? (
                <>
                  <button
                    className={`btn ${isDeployed ? 'btn-dark' : 'btn-green'}`}
                    onClick={() => onToggleFormation(def.id)}
                  >
                    {isDeployed ? 'REMOVE' : 'DEPLOY'}
                  </button>
                  <button
                    className="btn btn-gold"
                    disabled={state.gold < lvlCost}
                    onClick={() => onUpgradeHero(def.id)}
                  >
                    <span>LVL UP</span>
                    <span style={{ fontSize: 10 }}>{formatNumber(lvlCost)}g</span>
                  </button>
                  {canPromote && (
                    <button className="btn btn-purple" onClick={() => onPromoteHero(def.id)}>
                      ★ STAR UP
                    </button>
                  )}
                </>
              ) : (
                <button
                  className="btn btn-purple"
                  disabled={!canPromote}
                  onClick={() => onPromoteHero(def.id)}
                >
                  {canPromote ? 'RECRUIT HERO' : `NEED ${shardsNeeded - prog.shards} SHARDS`}
                </button>
              )}
            </div>
          </div>
        );
      })}

      {inspectHeroId && (
        <HeroInspectModal
          heroId={inspectHeroId}
          state={state}
          onUnlockOrEquipSkin={onUnlockOrEquipSkin}
          onClose={() => setInspectHeroId(null)}
        />
      )}
    </div>
  );
};
