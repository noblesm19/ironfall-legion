import React, { useState } from 'react';
import { Award, Coins, Crown, Flame, Gem, MessageSquare, Shield, ShoppingBag, Swords, Users } from 'lucide-react';
import { HERO_MAP, computePlayerPower } from '../game/gameData';
import { GUILD_SHOP_ITEMS } from '../game/communityData';
import { formatNumber } from '../game/format';
import { GameState } from '../game/types';

interface GuildPanelProps {
  state: GameState;
  isSpecialBattleActive: boolean;
  onLaunchRaid: () => void;
  onDonate: (useGems: boolean) => void;
  onBuyGuildShop: (itemId: string) => void;
  onOpenChat: () => void;
  onRenameGuild: (name: string, tag: string) => void;
}

export const GuildPanel: React.FC<GuildPanelProps> = ({
  state,
  isSpecialBattleActive,
  onLaunchRaid,
  onDonate,
  onBuyGuildShop,
  onOpenChat,
  onRenameGuild,
}) => {
  const [editing, setEditing] = useState(false);
  const [gName, setGName] = useState(state.guild.name);
  const [gTag, setGTag] = useState(state.guild.tag);

  const g = state.guild;
  const bossPct = Math.max(0, Math.min(100, (g.raidBossHp / g.raidBossMaxHp) * 100));
  const playerPower = computePlayerPower(state);

  const leaderboard = [
    ...g.members.map((m) => ({ name: m.name, dmg: m.raidDamage, hero: m.avatarHero, isYou: false, vip: m.vipLevel })),
    {
      name: `${state.commanderName} (You)`,
      dmg: g.playerRaidDamage,
      hero: state.formation[0] || 'valeria',
      isYou: true,
      vip: 0,
    },
  ].sort((a, b) => b.dmg - a.dmg);

  return (
    <div>
      {/* Guild Identity Banner */}
      <div className="card gold-border" style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 800, color: '#fde047' }}>
              <Shield size={16} /> [{g.tag}] {g.name}
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 2 }}>
              Guild Lv.{g.level} · Active Perk: <strong style={{ color: '#4ade80' }}>+{g.level * 4}% All Stats & Gold</strong>
            </div>
            <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
              Guild Coins: <strong style={{ color: '#facc15' }}>{g.coins}</strong> · Members: {g.members.length + 1}/30 ({g.members.filter((m) => m.online).length + 1} Online)
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <button className="btn btn-blue btn-row" style={{ padding: '6px 10px', fontSize: 11 }} onClick={onOpenChat}>
              <MessageSquare size={12} /> CHAT
            </button>
            <button
              className="btn btn-dark"
              style={{ padding: '4px 8px', fontSize: 10 }}
              onClick={() => setEditing((v) => !v)}
            >
              {editing ? 'CLOSE' : 'EDIT'}
            </button>
          </div>
        </div>

        {editing && (
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            <input
              value={gTag}
              onChange={(e) => setGTag(e.target.value)}
              maxLength={4}
              placeholder="TAG"
              style={{
                width: 64,
                background: '#0b0f1a',
                border: '1px solid rgba(148,163,184,0.3)',
                borderRadius: 8,
                color: '#f8fafc',
                padding: '6px 8px',
                fontSize: 12,
                fontWeight: 700,
              }}
            />
            <input
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              maxLength={22}
              placeholder="Guild Name"
              style={{
                flex: 1,
                background: '#0b0f1a',
                border: '1px solid rgba(148,163,184,0.3)',
                borderRadius: 8,
                color: '#f8fafc',
                padding: '6px 8px',
                fontSize: 12,
              }}
            />
            <button
              className="btn btn-gold"
              style={{ padding: '6px 10px' }}
              onClick={() => {
                onRenameGuild(gName, gTag);
                setEditing(false);
              }}
            >
              SAVE
            </button>
          </div>
        )}
      </div>

      {/* Cooperative Guild Raid Boss */}
      <div
        className="card"
        style={{
          borderColor: 'rgba(239,68,68,0.55)',
          background: 'linear-gradient(135deg, rgba(153,27,27,0.28), rgba(26,35,56,0.96))',
        }}
      >
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <img
            src="./assets/units/unit_raid_dragon.png"
            alt="Ignis the Molten Wyrm"
            style={{ width: 66, height: 66, objectFit: 'contain', flexShrink: 0 }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#fca5a5', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Flame size={14} color="#f97316" /> IGNIS THE MOLTEN WYRM
              <span className="lvl-badge" style={{ background: 'rgba(239,68,68,0.25)', color: '#fecaca' }}>
                Lv.{g.raidBossLevel}
              </span>
            </div>
            <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 2 }}>
              Cooperative Guild Raid · 15s DPS Burst · +100 Gems to all on kill!
            </div>
            <div style={{ marginTop: 5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#fecaca', marginBottom: 2 }}>
                <span>Boss HP</span>
                <span>
                  {formatNumber(g.raidBossHp)} / {formatNumber(g.raidBossMaxHp)}
                </span>
              </div>
              <div className="boss-bar-track">
                <div className="boss-bar-fill" style={{ width: `${bossPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
          <span style={{ fontSize: 11, color: '#fde68a', fontWeight: 700 }}>
            Attempts Left: {g.raidAttemptsLeft}/3 · Your DMG: {formatNumber(g.playerRaidDamage)}
          </span>
          <button
            className="btn btn-gold btn-row"
            disabled={g.raidAttemptsLeft <= 0 || isSpecialBattleActive}
            onClick={onLaunchRaid}
          >
            <Swords size={13} /> RAID BOSS!
          </button>
        </div>
      </div>

      {/* Guild Tech Donations */}
      <div className="card">
        <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Crown size={14} color="#facc15" /> GUILD TECH DONATIONS
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button className="btn btn-gold" disabled={state.gold < 250} onClick={() => onDonate(false)}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Coins size={12} /> DONATE GOLD
            </span>
            <span style={{ fontSize: 10 }}>250g → +60 Guild XP</span>
          </button>
          <button className="btn btn-blue" disabled={state.gems < 25} onClick={() => onDonate(true)}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Gem size={12} /> ROYAL OFFERING
            </span>
            <span style={{ fontSize: 10 }}>25 Gems → +180 XP</span>
          </button>
        </div>
      </div>

      {/* Guild Armory Shop */}
      <h3 className="section-title" style={{ fontSize: 12, margin: '10px 0 6px', display: 'flex', alignItems: 'center', gap: 5 }}>
        <ShoppingBag size={13} /> GUILD ARMORY SHOP ({g.coins} Coins)
      </h3>
      {GUILD_SHOP_ITEMS.map((item) => (
        <div key={item.id} className="card" style={{ padding: '8px 10px' }}>
          <div className="upgrade-row">
            <div className="upgrade-info">
              <div className="upgrade-name" style={{ color: '#fde047' }}>
                <Award size={13} color="#facc15" /> {item.name}
              </div>
              <div className="upgrade-sub">{item.desc}</div>
            </div>
            <button
              className="btn btn-gold"
              disabled={g.coins < item.costCoins}
              onClick={() => onBuyGuildShop(item.id)}
            >
              <span>BUY</span>
              <span style={{ fontSize: 10 }}>{item.costCoins} Coins</span>
            </button>
          </div>
        </div>
      ))}

      {/* Guild Raid Damage Leaderboard */}
      <h3 className="section-title" style={{ fontSize: 12, margin: '10px 0 6px', display: 'flex', alignItems: 'center', gap: 5 }}>
        <Users size={13} /> GUILD RAID LEADERBOARD
      </h3>
      {leaderboard.map((m, idx) => (
        <div key={m.name} className={`card ${m.isYou ? 'gold-border' : ''}`} style={{ padding: '7px 10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <strong style={{ fontSize: 12, color: idx === 0 ? '#facc15' : '#94a3b8', width: 18 }}>
                #{idx + 1}
              </strong>
              <img
                src={HERO_MAP[m.hero].portrait}
                alt={m.name}
                style={{ width: 26, height: 26, borderRadius: 7 }}
              />
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{m.name}</div>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>
                  {m.isYou ? `Power ${formatNumber(playerPower)}` : `VIP ${m.vip}`}
                </div>
              </div>
            </div>
            <strong style={{ fontSize: 12, color: '#fca5a5' }}>{formatNumber(m.dmg)} DMG</strong>
          </div>
        </div>
      ))}
    </div>
  );
};
