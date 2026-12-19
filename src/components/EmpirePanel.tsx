import React, { useEffect, useState } from 'react';
import { BookOpen, Compass, Crown, RotateCcw, Sparkles, Timer } from 'lucide-react';
import {
  HERO_LIST,
  HERO_MAP,
  PATROL_MISSIONS,
  RELIC_LIST,
  computePrestigeCrowns,
  getRelicUpgradeCost,
} from '../game/gameData';
import { IMPERIAL_TALENTS, TalentId, computeTotalTalentPoints } from '../game/talentsData';
import { formatTime } from '../game/format';
import { GameState, HeroId, RelicId } from '../game/types';

interface EmpirePanelProps {
  state: GameState;
  onStartPatrol: (missionId: string, heroId: HeroId) => void;
  onClaimPatrol: (missionId: string, instantViaAd?: boolean) => void;
  onUpgradeRelic: (relicId: RelicId) => void;
  onUpgradeTalent: (talentId: TalentId) => void;
  onResetTalents: () => void;
  onPrestige: () => void;
}

export const EmpirePanel: React.FC<EmpirePanelProps> = ({
  state,
  onStartPatrol,
  onClaimPatrol,
  onUpgradeRelic,
  onUpgradeTalent,
  onResetTalents,
  onPrestige,
}) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const unlockedHeroes = HERO_LIST.filter((h) => state.heroes[h.id].unlocked);
  const busyHeroIds = new Set(state.activePatrols.map((p) => p.heroId));
  const availableHero = unlockedHeroes.find((h) => !busyHeroIds.has(h.id));

  const prestigeGain = computePrestigeCrowns(state.highestStage, state.relics.warlordsSignet);
  const totalTalentPts = computeTotalTalentPoints(state.highestStage, state.crowns);
  const spentTalentPts = Object.values(state.talents || {}).reduce((a, b) => a + b, 0);
  const availTalentPts = Math.max(0, totalTalentPts - spentTalentPts);

  return (
    <div>
      {/* Imperial Academy Talent Tree */}
      <div className="panel-header-row">
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <BookOpen size={15} /> IMPERIAL ACADEMY
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: availTalentPts > 0 ? '#4ade80' : '#94a3b8' }}>
            {availTalentPts} Pts Available
          </span>
          {spentTalentPts > 0 && (
            <button className="chip-btn" onClick={onResetTalents} title="Refund all Talent Points">
              <RotateCcw size={10} /> Reset
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
        {IMPERIAL_TALENTS.map((tal) => {
          const rank = state.talents?.[tal.id] || 0;
          const maxed = rank >= tal.maxRank;
          return (
            <div key={tal.id} className="card" style={{ margin: 0, padding: 8, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 6 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: tal.accent }}>
                  {tal.name} ({rank}/{tal.maxRank})
                </div>
                <div style={{ fontSize: 9, color: '#94a3b8', marginTop: 2 }}>{tal.desc}</div>
                <div style={{ fontSize: 10, color: '#4ade80', fontWeight: 700, marginTop: 3 }}>
                  Active: +{rank * tal.bonusPerRank}%
                </div>
              </div>
              <button
                className={`btn ${maxed ? 'btn-dark' : availTalentPts > 0 ? 'btn-gold' : 'btn-dark'}`}
                style={{ padding: '5px 8px', fontSize: 10 }}
                disabled={maxed || availTalentPts <= 0}
                onClick={() => onUpgradeTalent(tal.id)}
              >
                {maxed ? 'MAXED' : '+1 RANK (1 PT)'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Idle Patrol Missions */}
      <div className="panel-header-row">
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Compass size={15} /> HERO PATROLS
        </h2>
        <span style={{ fontSize: 11, color: '#94a3b8' }}>Earn Relic Shards & Gems</span>
      </div>

      {PATROL_MISSIONS.map((m) => {
        const active = state.activePatrols.find((p) => p.missionId === m.id);
        const remainingSec = active ? Math.max(0, Math.ceil((active.endsAt - now) / 1000)) : 0;
        const ready = Boolean(active && remainingSec === 0);

        return (
          <div key={m.id} className="card">
            <div className="upgrade-row">
              <div className="upgrade-info">
                <div className="upgrade-name">
                  {m.name}
                  <span className="lvl-badge">{m.difficulty}</span>
                </div>
                <div className="upgrade-sub">
                  Rewards: +{m.rewardShards} Shards · +{m.rewardGems} Gems · Gold Chest
                </div>
                {active && (
                  <div className="upgrade-stat" style={{ color: ready ? '#4ade80' : '#7dd3fc' }}>
                    {ready
                      ? `${HERO_MAP[active.heroId].name} returned with loot!`
                      : `${HERO_MAP[active.heroId].name} patrolling · ${formatTime(remainingSec)}`}
                  </div>
                )}
              </div>

              {!active ? (
                <button
                  className="btn btn-blue"
                  disabled={!availableHero}
                  onClick={() => availableHero && onStartPatrol(m.id, availableHero.id)}
                >
                  <span>DISPATCH</span>
                  <span style={{ fontSize: 10 }}>
                    <Timer size={10} style={{ verticalAlign: 'middle' }} /> {formatTime(m.durationSec)}
                  </span>
                </button>
              ) : ready ? (
                <button className="btn btn-green" onClick={() => onClaimPatrol(m.id, false)}>
                  CLAIM LOOT
                </button>
              ) : (
                <button className="btn btn-gold" onClick={() => onClaimPatrol(m.id, true)}>
                  <span>INSTANT</span>
                  <span style={{ fontSize: 10 }}>{state.entitlements.noAdsPass ? 'FREE PASS' : 'WATCH AD'}</span>
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* Permanent Relics */}
      <div className="panel-header-row" style={{ marginTop: 14 }}>
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={15} /> ANCIENT RELICS
        </h2>
        <span style={{ fontSize: 11, color: '#d8b4fe', fontWeight: 700 }}>
          {state.relicShards} Shards
        </span>
      </div>

      {RELIC_LIST.map((relic) => {
        const lvl = state.relics[relic.id];
        const cost = getRelicUpgradeCost(relic, lvl);
        const canAfford = state.relicShards >= cost;

        return (
          <div key={relic.id} className="card">
            <div className="upgrade-row">
              <div className="upgrade-info">
                <div className="upgrade-name" style={{ color: relic.accent }}>
                  {relic.name}
                  <span className="lvl-badge">Lv.{lvl}</span>
                </div>
                <div className="upgrade-sub">{relic.description}</div>
                <div className="upgrade-stat">
                  Current Bonus: +{lvl * relic.bonusPerLevel}% (Permanent)
                </div>
              </div>
              <button
                className="btn btn-purple"
                style={{ minWidth: 84 }}
                disabled={!canAfford}
                onClick={() => onUpgradeRelic(relic.id)}
              >
                <span>FORGE</span>
                <span style={{ fontSize: 10 }}>{cost} Shards</span>
              </button>
            </div>
          </div>
        );
      })}

      {/* Royal Decree Prestige */}
      <div className="card gold-border" style={{ marginTop: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#fde047', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Crown size={16} /> ROYAL DECREE (PRESTIGE)
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>
              Current Crowns: <strong style={{ color: '#fb923c' }}>{state.crowns}</strong> (+{state.crowns * 14}% Global ATK/HP · +{state.crowns * 10}% Gold)
            </div>
            <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
              Reset Stage & Gold Upgrades to claim permanent Imperial Crowns. Keep Heroes, Relics & Gems!
            </div>
          </div>
          <button
            className="btn btn-gold"
            disabled={prestigeGain <= 0}
            onClick={onPrestige}
          >
            {prestigeGain > 0 ? (
              <>
                <span>ASCEND</span>
                <span style={{ fontSize: 10 }}>+{prestigeGain} Crowns</span>
              </>
            ) : (
              <>
                <span>LOCKED</span>
                <span style={{ fontSize: 10 }}>Stage 10</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
