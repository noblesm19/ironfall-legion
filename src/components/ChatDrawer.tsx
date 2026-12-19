import React, { useState } from 'react';
import { Gift, Globe, MessageSquare, Send, Shield, Sparkles, X } from 'lucide-react';
import { computePlayerPower } from '../game/gameData';
import { getVipTier } from '../game/communityData';
import { formatNumber } from '../game/format';
import { GameState } from '../game/types';

interface ChatDrawerProps {
  state: GameState;
  onSendMessage: (channel: 'world' | 'guild', text: string) => void;
  onClaimGift: (msgId: string) => void;
  onClose: () => void;
}

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  state,
  onSendMessage,
  onClaimGift,
  onClose,
}) => {
  const [channel, setChannel] = useState<'guild' | 'world'>('guild');
  const [draft, setDraft] = useState('');

  const filtered = state.chatMessages.filter((m) => m.channel === channel);
  const power = computePlayerPower(state);

  const handleSend = () => {
    if (!draft.trim()) return;
    onSendMessage(channel, draft);
    setDraft('');
  };

  const shareFlex = () => {
    onSendMessage(
      channel,
      `⚔️ Legion Flex: Stage ${state.highestStage} · Power ${formatNumber(power)} · Arena ${state.arena.elo} ELO!`
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ height: '76dvh', display: 'flex', flexDirection: 'column', padding: 14 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15 }}>
            <MessageSquare size={16} /> REALM COMMUNITY CHAT
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close Chat">
            <X size={16} />
          </button>
        </div>

        {/* Channel Switcher + Quick Flex */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 6 }}>
          <div className="segmented">
            <button className={channel === 'guild' ? 'active' : ''} onClick={() => setChannel('guild')}>
              <Shield size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} /> Guild [{state.guild.tag}]
            </button>
            <button className={channel === 'world' ? 'active' : ''} onClick={() => setChannel('world')}>
              <Globe size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} /> World
            </button>
          </div>

          <button className="chip-btn active" onClick={shareFlex}>
            <Sparkles size={11} /> Flex Power
          </button>
        </div>

        {/* Message List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            background: 'rgba(8,12,22,0.72)',
            borderRadius: 12,
            border: '1px solid rgba(148,163,184,0.16)',
            padding: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {filtered.map((msg) => {
            const vipStyle = getVipTier(msg.vipLevel === 3 ? 25 : msg.vipLevel === 2 ? 10 : msg.vipLevel === 1 ? 3 : 0);
            return (
              <div
                key={msg.id}
                style={{
                  background: msg.isGiftChest ? 'rgba(234,179,8,0.14)' : 'rgba(26,35,56,0.85)',
                  border: msg.isGiftChest ? '1px solid rgba(250,204,21,0.55)' : '1px solid rgba(148,163,184,0.12)',
                  borderRadius: 10,
                  padding: '7px 9px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, marginBottom: 3 }}>
                  <span style={{ color: '#7dd3fc', fontWeight: 700 }}>[{msg.guildTag}]</span>
                  <strong style={{ color: vipStyle.chatColor }}>{msg.sender}</strong>
                  {msg.vipLevel > 0 && (
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: 999,
                        background: 'rgba(250,204,21,0.2)',
                        color: '#fde047',
                      }}
                    >
                      VIP {msg.vipLevel}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.35 }}>{msg.text}</div>

                {msg.isGiftChest && (
                  <div style={{ marginTop: 6 }}>
                    <button
                      className={`btn ${msg.giftClaimed ? 'btn-dark' : 'btn-gold'} btn-row`}
                      style={{ padding: '5px 10px', fontSize: 11 }}
                      disabled={msg.giftClaimed}
                      onClick={() => onClaimGift(msg.id)}
                    >
                      <Gift size={12} />
                      {msg.giftClaimed ? 'GIFT CLAIMED' : `CLAIM +${msg.giftGems || 35} FREE GEMS`}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Input Row */}
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={`Message ${channel === 'guild' ? 'Guild' : 'World'} Chat...`}
            style={{
              flex: 1,
              background: '#0b0f1a',
              border: '1px solid rgba(148,163,184,0.28)',
              borderRadius: 10,
              color: '#f8fafc',
              padding: '8px 10px',
              fontSize: 12,
            }}
          />
          <button className="btn btn-gold" onClick={handleSend} aria-label="Send Message">
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
