import React, { useState } from 'react';
import {
  Castle,
  CheckCircle2,
  Coins,
  Flame,
  Flag,
  Hammer,
  Lock,
  Map,
  Shield,
  Swords,
  TowerControl,
} from 'lucide-react';
import { computePlayerPower } from '../game/gameData';
import { getActiveWarEvent } from '../game/eventsData';
import { formatNumber } from '../game/format';
import { WORLD_TERRITORIES, computeWorldTributeRates } from '../game/worldData';
import { GameState, TerritoryNode } from '../game/types';
import { GuildPanel } from './GuildPanel';

interface WorldMapPanelProps {
  state: GameState;
  isSpecialBattleActive: boolean;
  onLaunchSiege: (territoryId: string) => void;
  onClaimTribute: () => void;
  onLaunchTower: () => void;
  onOpenCrimsonRift: () => void;
  onLaunchGuildRaid: () => void;
  onDonateGuild: (useGems: boolean) => void;
  onBuyGuildShop: (itemId: string) => void;
  onClaimEventMilestone: (milestoneId: string) => void;
  onOpenChat: () => void;
  onRenameGuild: (name: string, tag: string) => void;
}

export const WorldMapPanel: React.FC<WorldMapPanelProps> = ({
  state,
  isSpecialBattleActive,
  onLaunchSiege,
  onClaimTribute,
  onLaunchTower,
  onOpenCrimsonRift,
  onLaunchGuildRaid,
  onDonateGuild,
  onBuyGuildShop,
  onClaimEventMilestone,
  onOpenChat,
  onRenameGuild,
}) => {
  const [subTab, setSubTab] = useState<'map' | 'guild'>('map');
  const [selectedId, setSelectedId] = useState<string>(WORLD_TERRITORIES[0].id);

  const playerPower = computePlayerPower(state);
  const rates = computeWorldTributeRates(state.conqueredTerritories);
  const selected: TerritoryNode =
    WORLD_TERRITORIES.find((t) => t.id === selectedId) || WORLD_TERRITORIES[0];

  const isConquered = (id: string) => state.conqueredTerritories.includes(id);
  const isUnlocked = (node: TerritoryNode) =>
    !node.requires || state.conqueredTerritories.includes(node.requires);

  const selectedConquered = isConquered(selected.id);
  const selectedUnlocked = isUnlocked(selected);

  return (
    <div>
      {/* Sub-Section Switcher: Realm Map vs Guild & Dragon Raid */}
      <div className="panel-header-row" style={{ marginBottom: 8 }}>
        <div className="segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
          <button className={subTab === 'map' ? 'active' : ''} onClick={() => setSubTab('map')}>
            <Map size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Realm Map & Rift
          </button>
          <button className={subTab === 'guild' ? 'active' : ''} onClick={() => setSubTab('guild')}>
            <Shield size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Guild & Raid Boss
          </button>
        </div>
      </div>

      {subTab === 'guild' ? (
        <GuildPanel
          state={state}
          isSpecialBattleActive={isSpecialBattleActive}
          onLaunchRaid={onLaunchGuildRaid}
          onDonate={onDonateGuild}
          onBuyGuildShop={onBuyGuildShop}
          onOpenChat={onOpenChat}
          onRenameGuild={onRenameGuild}
        />
      ) : (
        <>
          {/* Rotating Live War Event Banner */}
          {(() => {
            const ev = getActiveWarEvent();
            return (
              <div
                className="card"
                style={{
                  borderColor: ev.accent,
                  background: 'linear-gradient(135deg, rgba(234,179,8,0.14), rgba(26,35,56,0.96))',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: ev.accent, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Flame size={14} /> LIVE EVENT: {ev.name.toUpperCase()}
                    </div>
                    <div style={{ fontSize: 10, color: '#cbd5e1' }}>{ev.bonusText}</div>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                  {ev.milestones.map((ms) => {
                    const cur =
                      ms.metric === 'kills'
                        ? state.totalKills
                        : ms.metric === 'skills'
                          ? state.totalSkillsCast
                          : state.highestStage;
                    const claimed = state.claimedEventMilestones.includes(ms.id);
                    const ready = cur >= ms.target && !claimed;
                    return (
                      <button
                        key={ms.id}
                        className={`btn ${claimed ? 'btn-dark' : ready ? 'btn-green' : 'btn-dark'}`}
                        style={{ padding: '5px 4px', fontSize: 9, whiteSpace: 'normal', textAlign: 'center' }}
                        disabled={!ready}
                        onClick={() => onClaimEventMilestone(ms.id)}
                      >
                        <span>{ms.label}</span>
                        <span style={{ opacity: 0.9 }}>
                          {claimed ? 'CLAIMED' : ready ? `CLAIM +${ms.rewardAmount}` : `${Math.min(cur, ms.target)}/${ms.target}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Tribute Vault Header */}
          <div className="card gold-border" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#fde047', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Map size={14} /> REALM TRIBUTE ({rates.count}/{WORLD_TERRITORIES.length} HELD)
              </div>
              <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>
                {rates.count > 0
                  ? `+${formatNumber(rates.goldPerHour)}g/hr · +${rates.ironPerHour} Iron/hr · +${rates.gemsPerHour} Gems/hr`
                  : 'Conquer territories below to earn passive hourly tribute!'}
              </div>
            </div>
            <button className="btn btn-gold" disabled={rates.count === 0} onClick={onClaimTribute}>
              COLLECT
            </button>
          </div>

          {/* Interactive Painted Overworld Map */}
          <div className="world-map-container">
            <img src="./assets/bg/world_map.png" alt="Ironfall Realm Map" className="world-map-img" />
            <div className="world-map-overlay" />

            {WORLD_TERRITORIES.map((node) => {
              const conquered = isConquered(node.id);
              const unlocked = isUnlocked(node);
              const isSel = node.id === selected.id;

              return (
                <button
                  key={node.id}
                  className={`map-node ${conquered ? 'conquered' : unlocked ? 'available' : 'locked'} ${isSel ? 'selected' : ''}`}
                  style={{ left: `${node.xPct}%`, top: `${node.yPct}%` }}
                  onClick={() => setSelectedId(node.id)}
                  title={node.name}
                >
                  {conquered ? (
                    <Flag size={13} fill="#facc15" color="#111827" />
                  ) : unlocked ? (
                    <Swords size={13} color="#ffffff" />
                  ) : (
                    <Lock size={11} color="#94a3b8" />
                  )}
                </button>
              );
            })}

            <div className="map-power-pill">
              Your Power: <strong>{formatNumber(playerPower)}</strong>
            </div>
          </div>

          {/* Selected Territory Detail Card */}
          <div className="card" style={{ marginTop: 8 }}>
            <div className="upgrade-row">
              <div className="upgrade-info">
                <div className="upgrade-name">
                  <Castle size={14} color="#facc15" />
                  {selected.name}
                  <span className="lvl-badge">{selected.kingdom}</span>
                </div>
                <div className="upgrade-sub">
                  Warlord: <strong style={{ color: '#fca5a5' }}>{selected.warlordName}</strong> · Rec. Power: {formatNumber(selected.powerReq)}
                </div>
                <div className="upgrade-stat" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <span>+{formatNumber(selected.goldPerHour)}g/hr</span>
                  <span style={{ color: '#fb923c' }}>+{selected.ironPerHour} Iron/hr</span>
                  <span style={{ color: '#7dd3fc' }}>+{selected.firstClearGems} First Clear Gems</span>
                </div>
              </div>

              <button
                className={`btn ${selectedConquered ? 'btn-green' : 'btn-gold'}`}
                disabled={!selectedUnlocked || isSpecialBattleActive}
                onClick={() => onLaunchSiege(selected.id)}
              >
                {!selectedUnlocked ? (
                  <span>LOCKED</span>
                ) : selectedConquered ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <CheckCircle2 size={13} /> RAID
                  </span>
                ) : (
                  <span>SIEGE!</span>
                )}
              </button>
            </div>
          </div>

          {/* Roguelike Crimson Rift Card */}
          <div
            className="card"
            style={{
              borderColor: 'rgba(244,63,94,0.5)',
              background: 'linear-gradient(135deg, rgba(159,18,57,0.24), rgba(26,35,56,0.96))',
            }}
          >
            <div className="upgrade-row">
              <div className="upgrade-info">
                <div className="upgrade-name" style={{ color: '#fda4af' }}>
                  <Flame size={15} color="#fb7185" /> CRIMSON RIFT
                  <span className="lvl-badge" style={{ background: 'rgba(244,63,94,0.25)', color: '#fecdd3' }}>
                    Roguelike
                  </span>
                </div>
                <div className="upgrade-sub">
                  Draft random War Blessings every run · Endless replayability + Shards & Gems!
                </div>
              </div>
              <button
                className="btn btn-gold"
                disabled={isSpecialBattleActive}
                onClick={onOpenCrimsonRift}
              >
                ENTER
              </button>
            </div>
          </div>

          {/* Tower of Valor Vertical PvE Gauntlet */}
          <div
            className="card"
            style={{
              borderColor: 'rgba(192,132,252,0.45)',
              background: 'linear-gradient(135deg, rgba(126,34,206,0.22), rgba(26,35,56,0.96))',
            }}
          >
            <div className="upgrade-row">
              <div className="upgrade-info">
                <div className="upgrade-name" style={{ color: '#d8b4fe' }}>
                  <TowerControl size={15} /> TOWER OF VALOR
                  <span className="lvl-badge" style={{ background: 'rgba(192,132,252,0.25)', color: '#e9d5ff' }}>
                    Floor {state.towerFloor}
                  </span>
                </div>
                <div className="upgrade-sub">
                  Vertical boss gauntlet · Rewards massive Forge Iron & Imperial Gems
                </div>
                <div className="upgrade-stat" style={{ color: '#e9d5ff', display: 'flex', gap: 10 }}>
                  <span><Hammer size={11} style={{ verticalAlign: 'middle' }} /> +{22 + state.towerFloor * 6} Iron</span>
                  <span><Coins size={11} style={{ verticalAlign: 'middle' }} /> +{25 + state.towerFloor * 5} Gems</span>
                </div>
              </div>
              <button className="btn btn-purple" disabled={isSpecialBattleActive} onClick={onLaunchTower}>
                CLIMB
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
