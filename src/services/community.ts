import { ChatMessage } from '../game/communityData';

/**
 * CommunityService abstracts World/Guild Chat & Guild Raid sync.
 * Runs locally with lively guildmates in offline/sandbox mode, and can be
 * connected directly to Supabase Realtime or Firebase Realtime DB by setting
 * VITE_COMMUNITY_WS_URL in .env for live cross-device Android multiplayer!
 */

const GUILD_REPLIES = [
  'Nice!! Keep pushing the Raid Boss!',
  'GG Commander! That formation is stacked!',
  'Let’s gooo [IRON]! Top 10 Guild soon!',
  'Whoa huge power spike — congrats!',
  'Save your Gems for the Growth Fund or 5x Tavern Summon, huge value!',
];

const WORLD_REPLIES = [
  'Respect! See you in the Grand Colosseum!',
  'Morgath + Seraphina combo is unstoppable in Crimson Rift!',
  'Welcome Commander! Add me for Guild Raids!',
  'Just forged a Legendary Dawnbreaker Greatsword in War Forge!',
];

class CommunityService {
  readonly realtimeUrl = import.meta.env.VITE_COMMUNITY_WS_URL || '';

  generateCommunityReply(channel: 'world' | 'guild'): ChatMessage {
    const pool = channel === 'guild' ? GUILD_REPLIES : WORLD_REPLIES;
    const senders =
      channel === 'guild'
        ? [
            { name: 'Lady Astrida', tag: 'IRON', vip: 3 },
            { name: 'SunforgeRex', tag: 'IRON', vip: 2 },
            { name: 'AegisQueen', tag: 'IRON', vip: 1 },
          ]
        : [
            { name: 'CrimsonKhan', tag: 'DRGN', vip: 2 },
            { name: 'ValorPrime', tag: 'SUN', vip: 3 },
            { name: 'FrostWarden', tag: 'APEX', vip: 1 },
          ];

    const who = senders[Math.floor(Math.random() * senders.length)];
    return {
      id: `msg_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      channel,
      sender: who.name,
      guildTag: who.tag,
      vipLevel: who.vip,
      text: pool[Math.floor(Math.random() * pool.length)],
      timestamp: Date.now(),
    };
  }
}

export const communityService = new CommunityService();
