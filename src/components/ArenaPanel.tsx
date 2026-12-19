import React, { useState } from 'react';
import { Award, Crown, History, RefreshCw, Shield, ShoppingBag, Swords, Ticket, Trophy } from 'lucide-react';
import { HONOR_SHOP_ITEMS, buildRealmLeaderboard, getArenaLeague } from '../game/arenaData';
import { HERO_MAP, computePlayerPower } from '../game/gameData';
import { getVipTier } from '../game/communityData';
import { formatNumber } from '../game/format';
import { ArenaRival, GameState } from '../game/types';

interface ArenaPanelProps {
  state: GameState;
  isSpecialBattleActive: boolean;
  onChallengeRival: (rival: ArenaRival) => void;
  onRefreshRivals: () => void;
  onRefillTickets: () => void;
  onBuyHonorItem: (itemId: string) => void;
}

export const ArenaPanel: React.FC<ArenaPanelProps> = ({
  state,
  isSpecialBattleActive,
  onChallengeRival,
  onRefreshRivals,
  onRefillTickets,
  onBuyHonorItem,
}) => {
  const [subTab, setSubTab] = useState<'match' | 'ranks' | 'shop' | 'log'>('match');

  const league = getArenaLeague(state.arena.elo);
  const playerPower = computePlayerPower(state);
  const vipLevel = getVipTier(state.entitlements.totalSpentUsd).level;
  const leaderboard = buildRealmLeaderboard(
    state.commanderName,
    state.guild.tag,
    state.arena.elo,
    state.highestStage,
    vipLevel
  );

  return (
    <div>
      {/* League Rank & ELO Banner */}
      <div className="card gold-border" style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 800, color: league.color }}>
              <Trophy size={15} /> {league.name.toUpperCase()}
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 2 }}>
              ELO: <strong style={{ color: '#fde047' }}>{state.arena.elo}</strong> · W/L: {state.arena.wins}/{state.arena.losses} · Power: {formatNumber(playerPower)}
            </div>
            <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
              Honor Tokens: <strong style={{ color: '#c084fc' }}>{state.arena.honorTokens}</strong> · Daily League Bonus: +{league.dailyGems} Gems
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#7dd3fc', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Ticket size={13} /> {state.arena.tickets}/{state.arena.maxTickets}
            </div>
            {state.arena.tickets < state.arena.maxTickets && (
              <div style={{ marginTop: 4 }}>
                <button className="btn btn-blue" style={{ padding: '4px 8px', fontSize: 10 }} onClick={onRefillTickets}>
                  {state.entitlements.noAdsPass ? 'FREE REFILL' : 'AD REFILL'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Arena Sub-tabs */}
      <div className="panel-header-row">
        <div className="segmented">
          <button className={subTab === 'match' ? 'active' : ''} onClick={() => setSubTab('match')}>
            <Swords size={11} style={{ verticalAlign: 'middle', marginRight: 2 }} /> Rivals
          </button>
          <button className={subTab === 'ranks' ? 'active' : ''} onClick={() => setSubTab('ranks')}>
            <Crown size={11} style={{ verticalAlign: 'middle', marginRight: 2 }} /> Ranks
          </button>
          <button className={subTab === 'shop' ? 'active' : ''} onClick={() => setSubTab('shop')}>
            <ShoppingBag size={11} style={{ verticalAlign: 'middle', marginRight: 2 }} /> Shop
          </button>
          <button className={subTab === 'log' ? 'active' : ''} onClick={() => setSubTab('log')}>
            <History size={11} style={{ verticalAlign: 'middle', marginRight: 2 }} /> Log
          </button>
        </div>

        {subTab === 'match' && (
          <button className="chip-btn" onClick={onRefreshRivals}>
            <RefreshCw size={11} /> Scout New
          </button>
        )}
      </div>

      {/* Matchmaking Rivals */}
      {subTab === 'match' && (
        <div>
          {state.arena.rivals.map((rival) => {
            const favorable = playerPower >= rival.power;
            return (
              <div key={rival.id} className="card">
                <div className="upgrade-row">
                  <div className="upgrade-info">
                    <div className="upgrade-name">
                      <span style={{ color: '#7dd3fc', fontSize: 11 }}>{rival.guildTag}</span>
                      {rival.commanderName}
                      <span className="lvl-badge">{rival.elo} ELO</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5 }}>
                      {rival.heroes.map((hId) => (
                        <img
                          key={hId}
                          src={HERO_MAP[hId].portrait}
                          alt={hId}
                          style={{ width: 24, height: 24, borderRadius: 6, border: '1px solid rgba(250,204,21,0.5)' }}
                        />
                      ))}
                      <span style={{ fontSize: 11, color: favorable ? '#4ade80' : '#fb923c', fontWeight: 700 }}>
                        Power {formatNumber(rival.power)}
                      </span>
                    </div>
                    <div className="upgrade-sub">
                      Win Reward: +{rival.rewardElo} ELO · +{rival.rewardHonor} Honor Tokens
                    </div>
                  </div>

                  <button
                    className="btn btn-gold"
                    disabled={state.arena.tickets <= 0 || isSpecialBattleActive}
                    onClick={() => onChallengeRival(rival)}
                  >
                    <Swords size={13} />
                    <span>BATTLE</span>
                  </button>
                </div>
              </div>
            );
          })}

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: '#94a3b8' }}>
            <Shield size={16} color="#38bdf8" />
            <span>
              Your active <strong>War Formation</strong> automatically defends your Colosseum rank asynchronously while offline.
            </span>
          </div>
        </div>
      )}

      {/* Realm Leaderboard Ranks */}
      {subTab === 'ranks' && (
        <div>
          {leaderboard.map((row) => (
            <div
              key={`${row.rank}_${row.name}`}
              className={`card ${row.isYou ? 'gold-border' : ''}`}
              style={{ padding: '7px 10px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong
                    style={{
                      width: 24,
                      fontSize: 12,
                      color:
                        row.rank === 1
                          ? '#facc15'
                          : row.rank === 2
                            ? '#e2e8f0'
                            : row.rank === 3
                              ? '#fb923c'
                              : '#94a3b8',
                    }}
                  >
                    #{row.rank}
                  </strong>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>
                      <span style={{ color: '#7dd3fc', fontSize: 10 }}>[{row.guildTag}] </span>
                      {row.name}
                      {row.vipLevel > 0 && (
                        <span className="lvl-badge" style={{ marginLeft: 5, background: 'rgba(250,204,21,0.2)', color: '#fde047' }}>
                          VIP {row.vipLevel}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>Highest Stage {row.highestStage}</div>
                  </div>
                </div>
                <strong style={{ fontSize: 12, color: '#fde047' }}>{row.elo} ELO</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Honor Shop */}
      {subTab === 'shop' && (
        <div>
          {HONOR_SHOP_ITEMS.map((item) => (
            <div key={item.id} className="card">
              <div className="upgrade-row">
                <div className="upgrade-info">
                  <div className="upgrade-name" style={{ color: '#e9d5ff' }}>
                    <Award size={14} color="#c084fc" /> {item.name}
                  </div>
                  <div className="upgrade-sub">{item.desc}</div>
                </div>
                <button
                  className="btn btn-purple"
                  disabled={state.arena.honorTokens < item.costHonor}
                  onClick={() => onBuyHonorItem(item.id)}
                >
                  <span>BUY</span>
                  <span style={{ fontSize: 10 }}>{item.costHonor} Honor</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Battle Log */}
      {subTab === 'log' && (
        <div>
          {state.arena.battleLog.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8', padding: 18 }}>
              No Arena battles recorded yet. Challenge a rival in the Colosseum!
            </div>
          ) : (
            state.arena.battleLog.map((entry) => (
              <div key={entry.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>
                    vs {entry.opponentName}
                  </div>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>
                    +{entry.honorGained} Honor Tokens
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: entry.won ? '#4ade80' : '#f87171',
                  }}
                >
                  {entry.won ? `VICTORY (+${entry.eloDelta})` : `DEFEAT (${entry.eloDelta})`}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
