export interface WarEventMilestone {
  id: string;
  label: string;
  metric: 'kills' | 'stages' | 'skills';
  target: number;
  rewardKind: 'gems' | 'iron' | 'shards';
  rewardAmount: number;
}

export interface LiveWarEvent {
  id: string;
  name: string;
  subtitle: string;
  bonusText: string;
  accent: string;
  goldMult: number;
  honorMult: number;
  milestones: WarEventMilestone[];
}

const ROTATING_EVENTS: LiveWarEvent[] = [
  {
    id: 'sunblade_crusade',
    name: 'Sunblade Crusade',
    subtitle: 'Limited-Time Realm Event',
    bonusText: '+25% Battle Gold · Bonus Gems & Relic Shards',
    accent: '#facc15',
    goldMult: 1.25,
    honorMult: 1.0,
    milestones: [
      { id: 'ev_kills_40', label: 'Slay 40 Enemies', metric: 'kills', target: 40, rewardKind: 'iron', rewardAmount: 45 },
      { id: 'ev_skills_8', label: 'Cast 8 Hero Ultimates', metric: 'skills', target: 8, rewardKind: 'shards', rewardAmount: 18 },
      { id: 'ev_stages_10', label: 'Reach Stage 10', metric: 'stages', target: 10, rewardKind: 'gems', rewardAmount: 120 },
    ],
  },
  {
    id: 'bloodmoon_colosseum',
    name: 'Bloodmoon Colosseum',
    subtitle: 'Limited-Time PvP Festival',
    bonusText: '+50% Arena Honor Tokens · +15% Battle Gold',
    accent: '#fb7185',
    goldMult: 1.15,
    honorMult: 1.5,
    milestones: [
      { id: 'ev_kills_60', label: 'Slay 60 Enemies', metric: 'kills', target: 60, rewardKind: 'iron', rewardAmount: 60 },
      { id: 'ev_skills_12', label: 'Cast 12 Hero Ultimates', metric: 'skills', target: 12, rewardKind: 'shards', rewardAmount: 24 },
      { id: 'ev_stages_15', label: 'Reach Stage 15', metric: 'stages', target: 15, rewardKind: 'gems', rewardAmount: 150 },
    ],
  },
];

export function getActiveWarEvent(): LiveWarEvent {
  const dayOfYear = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  return ROTATING_EVENTS[dayOfYear % ROTATING_EVENTS.length];
}
