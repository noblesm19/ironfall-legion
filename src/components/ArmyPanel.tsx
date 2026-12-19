import React, { useEffect, useState } from 'react';
import { Compass, Flame, Gift, Hammer, Play, Shield, Swords, Zap } from 'lucide-react';
import {
  UPGRADE_LIST,
  getBulkUpgradeCost,
  getLegionTierInfo,
  getMaxAffordableUpgrade,
} from '../game/gameData';
import { formatNumber, formatTime } from '../game/format';
import { BattleStance, GameState, GearItem, HeroId, RelicId, TroopMix, UpgradeId } from '../game/types';
import { TalentId } from '../game/talentsData';
import { WarForgeSection } from './WarForgeSection';
import { EmpirePanel } from './EmpirePanel';

interface ArmyPanelProps {
  state: GameState;
  onBuyUpgrade: (id: UpgradeId, mode: 1 | 10 | 'MAX') => void;
  onSetTroopMix: (key: keyof TroopMix, value: number) => void;
  onSetBattleStance: (stance: BattleStance) => void;
  onClaimSupplyChest: () => void;
  onActivateBoost: (kind: 'gold_frenzy' | 'speed_3x') => void;
  onForgeGear: (useGems: boolean) => void;
  onEquipGear: (item: GearItem) => void;
  onAutoEquipBestGear: () => void;
  onSalvageLowRarityGear: () => void;
  onSalvageGear: (item: GearItem) => void;
  onStartPatrol: (missionId: string, heroId: HeroId) => void;
  onClaimPatrol: (missionId: string, instantViaAd?: boolean) => void;
  onUpgradeRelic: (relicId: RelicId) => void;
  onUpgradeTalent: (talentId: TalentId) => void;
  onResetTalents: () => void;
  onPrestige: () => void;
}

export const ArmyPanel: React.FC<ArmyPanelProps> = ({
  state,
  onBuyUpgrade,
  onSetTroopMix,
  onSetBattleStance,
  onClaimSupplyChest,
  onActivateBoost,
  onForgeGear,
  onEquipGear,
  onAutoEquipBestGear,
  onSalvageLowRarityGear,
  onSalvageGear,
  onStartPatrol,
  onClaimPatrol,
  onUpgradeRelic,
  onUpgradeTalent,
  onResetTalents,
  onPrestige,
}) => {
  const [subTab, setSubTab] = useState<'upgrades' | 'forge' | 'empire'>('upgrades');
  const [buyMode, setBuyMode] = useState<1 | 10 | 'MAX'>(1);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const frenzyLeft = Math.max(0, Math.floor((state.boosts.goldFrenzyUntil - now) / 1000));
  const supplyLeft = Math.max(0, Math.ceil((state.nextSupplyChestAt - now) / 1000));
  const supplyReady = supplyLeft === 0;
  const archersUnlocked = state.highestStage >= 2;
  const magesUnlocked = state.highestStage >= 5;

  return (
    <div>
      {/* Sub-Section Switcher */}
      <div className="panel-header-row" style={{ marginBottom: 8 }}>
        <div className="segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <button className={subTab === 'upgrades' ? 'active' : ''} onClick={() => setSubTab('upgrades')}>
            <Swords size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} /> Legion
          </button>
          <button className={subTab === 'forge' ? 'active' : ''} onClick={() => setSubTab('forge')}>
            <Hammer size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} /> War Forge
          </button>
          <button className={subTab === 'empire' ? 'active' : ''} onClick={() => setSubTab('empire')}>
            <Compass size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} /> Relics
          </button>
        </div>
      </div>

      {subTab === 'forge' && (
        <WarForgeSection
          state={state}
          onForge={onForgeGear}
          onEquip={onEquipGear}
          onAutoEquipBest={onAutoEquipBestGear}
          onSalvageLowRarity={onSalvageLowRarityGear}
          onSalvage={onSalvageGear}
        />
      )}

      {subTab === 'empire' && (
        <EmpirePanel
          state={state}
          onStartPatrol={onStartPatrol}
          onClaimPatrol={onClaimPatrol}
          onUpgradeRelic={onUpgradeRelic}
          onUpgradeTalent={onUpgradeTalent}
          onResetTalents={onResetTalents}
          onPrestige={onPrestige}
        />
      )}

      {subTab === 'upgrades' && (
        <>
          {/* FTUE Quick-Start Commander Banner for Stages 1-5 */}
          {state.highestStage <= 5 && (
            <div
              className="card"
              style={{
                borderColor: 'rgba(56,189,248,0.45)',
                background: 'linear-gradient(135deg, rgba(14,116,144,0.24), rgba(26,35,56,0.96))',
                padding: '8px 10px',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 800, color: '#7dd3fc' }}>
                COMMANDER&apos;S BRIEFING · STAGE {state.stage}/5
              </div>
              <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>
                {state.totalUpgradesBought < 3
                  ? '1. Upgrade Forged Blades & Legion Size below — every 10 Lvls unlocks a 1.5x power spike!'
                  : state.highestStage < 5
                    ? '2. Tap the battlefield rapidly to build a Smite Combo & push to the Stage 5 Boss!'
                    : '3. Defeat Stage 5 Boss Ashbringer Malgor, then check World Map & Arena!'}
              </div>
            </div>
          )}

          {/* Free Timed Royal Supply Chest */}
          <div
            className={`card ${supplyReady ? 'gold-border' : ''}`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 10px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Gift size={19} color={supplyReady ? '#4ade80' : '#94a3b8'} />
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: supplyReady ? '#4ade80' : '#e2e8f0' }}>
                  {supplyReady ? 'FREE SUPPLY CHEST READY!' : `SUPPLY CHEST IN ${formatTime(supplyLeft)}`}
                </div>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>
                  Free Gold + Forge Iron + Bonus Gems every 3m
                </div>
              </div>
            </div>
            <button
              className={`btn ${supplyReady ? 'btn-green' : 'btn-dark'}`}
              disabled={!supplyReady}
              onClick={onClaimSupplyChest}
            >
              {supplyReady ? 'OPEN!' : formatTime(supplyLeft)}
            </button>
          </div>

          {/* Tactical Battle Stance Switcher */}
          <div className="card" style={{ padding: '8px 10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: '#e2e8f0' }}>TACTICAL STANCE</span>
              <span style={{ fontSize: 10, color: '#94a3b8' }}>
                {state.battleStance === 'charge'
                  ? '+22% ATK / -10% HP'
                  : state.battleStance === 'shieldwall'
                    ? '+28% HP / -8% ATK'
                    : 'Balanced Stats'}
              </span>
            </div>
            <div className="segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <button
                className={state.battleStance === 'balanced' ? 'active' : ''}
                onClick={() => onSetBattleStance('balanced')}
              >
                Phalanx
              </button>
              <button
                className={state.battleStance === 'charge' ? 'active' : ''}
                onClick={() => onSetBattleStance('charge')}
              >
                Charge +ATK
              </button>
              <button
                className={state.battleStance === 'shieldwall' ? 'active' : ''}
                onClick={() => onSetBattleStance('shieldwall')}
              >
                Shield +HP
              </button>
            </div>
          </div>

          <div className="card gold-border" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Flame size={20} color="#facc15" />
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#fde047' }}>
                  {frenzyLeft > 0 ? `2x GOLD FRENZY (${formatTime(frenzyLeft)})` : '2x GOLD FRENZY BOOST'}
                </div>
                <div style={{ fontSize: 10, color: '#cbd5e1' }}>
                  {state.entitlements.noAdsPass
                    ? 'Royal Pass: 1-Tap Instant Claim!'
                    : 'Double all fallen soldier gold for 10m'}
                </div>
              </div>
            </div>
            <button
              className="btn btn-gold btn-row"
              onClick={() => onActivateBoost('gold_frenzy')}
            >
              <Play size={12} fill="#111827" />
              {state.entitlements.noAdsPass ? 'CLAIM' : 'AD 2x'}
            </button>
          </div>

          <div className="panel-header-row">
            <div>
              <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Swords size={15} /> LEGION UPGRADES
              </h2>
              {(() => {
                const tier = getLegionTierInfo(state.upgrades.attackPower);
                return (
                  <div style={{ fontSize: 10, fontWeight: 800, color: tier.color, marginTop: 1 }}>
                    TIER {tier.roman} · {tier.name.toUpperCase()}
                  </div>
                );
              })()}
            </div>
            <div className="segmented">
              {([1, 10, 'MAX'] as const).map((m) => (
                <button
                  key={String(m)}
                  className={buyMode === m ? 'active' : ''}
                  onClick={() => setBuyMode(m)}
                >
                  {m === 'MAX' ? 'MAX' : `x${m}`}
                </button>
              ))}
            </div>
          </div>

          {UPGRADE_LIST.map((def) => {
            const level = state.upgrades[def.id];
            const isMaxed = def.maxLevel !== undefined && level >= def.maxLevel;
            const calc =
              buyMode === 'MAX'
                ? getMaxAffordableUpgrade(def, level, state.gold)
                : getBulkUpgradeCost(def, level, buyMode);
            const canAfford = !isMaxed && calc.levels > 0 && state.gold >= calc.totalCost;

            return (
              <div key={def.id} className="card">
                <div className="upgrade-row">
                  <div className="upgrade-info">
                    <div className="upgrade-name">
                      {def.name}
                      <span className="lvl-badge">Lv.{level}</span>
                    </div>
                    <div className="upgrade-sub">{def.subtitle}</div>
                    <div className="upgrade-stat">{def.effectText(level)}</div>
                  </div>
                  <button
                    className="btn btn-gold"
                    style={{ minWidth: 88 }}
                    disabled={!canAfford}
                    onClick={() => onBuyUpgrade(def.id, buyMode)}
                  >
                    {isMaxed ? (
                      <span>MAXED</span>
                    ) : (
                      <>
                        <span>+{Math.max(1, calc.levels)} LVL</span>
                        <span style={{ fontSize: 10, opacity: 0.85 }}>
                          {formatNumber(calc.totalCost || getBulkUpgradeCost(def, level, 1).totalCost)}g
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}

          <div className="card" style={{ marginTop: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Shield size={14} color="#38bdf8" /> ARMY COMPOSITION RATIO
              </span>
              <span style={{ fontSize: 10, color: '#94a3b8' }}>Applies next wave</span>
            </div>
            <div className="troop-mix-grid">
              <div className="troop-mix-item">
                <img src="./assets/units/unit_ally_knight.png" alt="Knights" />
                <div style={{ fontSize: 11, fontWeight: 700 }}>Knights</div>
                <div className="troop-mix-controls">
                  <button className="mini-round-btn" onClick={() => onSetTroopMix('knights', state.troopMix.knights - 1)}>-</button>
                  <strong style={{ fontSize: 12 }}>{state.troopMix.knights}</strong>
                  <button className="mini-round-btn" onClick={() => onSetTroopMix('knights', state.troopMix.knights + 1)}>+</button>
                </div>
              </div>

              <div className="troop-mix-item" style={{ opacity: archersUnlocked ? 1 : 0.45 }}>
                <img src="./assets/units/unit_ally_archer.png" alt="Archers" />
                <div style={{ fontSize: 11, fontWeight: 700 }}>
                  {archersUnlocked ? 'Archers' : 'Stage 2'}
                </div>
                <div className="troop-mix-controls">
                  <button
                    className="mini-round-btn"
                    disabled={!archersUnlocked}
                    onClick={() => onSetTroopMix('archers', state.troopMix.archers - 1)}
                  >
                    -
                  </button>
                  <strong style={{ fontSize: 12 }}>{archersUnlocked ? state.troopMix.archers : 0}</strong>
                  <button
                    className="mini-round-btn"
                    disabled={!archersUnlocked}
                    onClick={() => onSetTroopMix('archers', state.troopMix.archers + 1)}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="troop-mix-item" style={{ opacity: magesUnlocked ? 1 : 0.45 }}>
                <img src="./assets/units/unit_ally_mage.png" alt="Mages" />
                <div style={{ fontSize: 11, fontWeight: 700 }}>
                  {magesUnlocked ? 'Mages' : 'Stage 5'}
                </div>
                <div className="troop-mix-controls">
                  <button
                    className="mini-round-btn"
                    disabled={!magesUnlocked}
                    onClick={() => onSetTroopMix('mages', state.troopMix.mages - 1)}
                  >
                    -
                  </button>
                  <strong style={{ fontSize: 12 }}>{magesUnlocked ? state.troopMix.mages : 0}</strong>
                  <button
                    className="mini-round-btn"
                    disabled={!magesUnlocked}
                    onClick={() => onSetTroopMix('mages', state.troopMix.mages + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Zap size={18} color="#38bdf8" />
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>3x Hyper Battle Speed</div>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>Blast through early stages 3x faster (15m)</div>
              </div>
            </div>
            <button className="btn btn-blue btn-row" onClick={() => onActivateBoost('speed_3x')}>
              {state.entitlements.noAdsPass ? 'ACTIVATE' : 'AD 3x'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
