import React, { useEffect, useRef, useState } from 'react';
import { BarChart3, ChevronLeft, ChevronRight, FastForward, Repeat, Sparkles, Skull } from 'lucide-react';
import { BattleEngine, BattleSnapshot } from '../engine/battleEngine';
import { HERO_MAP } from '../game/gameData';
import { formatNumber, formatStageLabel } from '../game/format';
import { ActiveBattleMode, GameState, HeroId } from '../game/types';

interface BattleArenaProps {
  state: GameState;
  activeMode: ActiveBattleMode;
  onGoldEarned: (amount: number) => void;
  onBonusLoot: (gems: number, iron: number, label: string) => void;
  onEnemyKilled: (count: number) => void;
  onStageCleared: (stage: number, isBoss: boolean, bonusGold: number, bonusGems: number) => void;
  onSpecialBattleComplete: (mode: ActiveBattleMode, won: boolean, damageDealt?: number) => void;
  onHeroSkillCast: () => void;
  onCycleSpeed: () => void;
  onToggleAutoAdvance: () => void;
  onToggleAutoCast: () => void;
  onChangeStage: (delta: number) => void;
  onJumpToStage: (stage: number) => void;
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  state,
  activeMode,
  onGoldEarned,
  onBonusLoot,
  onEnemyKilled,
  onStageCleared,
  onSpecialBattleComplete,
  onHeroSkillCast,
  onCycleSpeed,
  onToggleAutoAdvance,
  onToggleAutoCast,
  onChangeStage,
  onJumpToStage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BattleEngine | null>(null);

  const [showDps, setShowDps] = useState(false);
  const [showStageJump, setShowStageJump] = useState(false);

  const [snap, setSnap] = useState<BattleSnapshot>({
    allyAlive: 0,
    allyTotal: 0,
    enemyAlive: 0,
    enemyTotal: 0,
    bossHp: 0,
    bossMaxHp: 0,
    bossName: null,
    bannerText: null,
    bannerTone: null,
    heroSkills: [],
    modeLabel: null,
    dpsEntries: [],
    feverPct: 0,
    feverActive: false,
    activeCutIn: null,
  });

  const cbRef = useRef({ onGoldEarned, onBonusLoot, onEnemyKilled, onStageCleared, onSpecialBattleComplete, onHeroSkillCast });
  cbRef.current = { onGoldEarned, onBonusLoot, onEnemyKilled, onStageCleared, onSpecialBattleComplete, onHeroSkillCast };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new BattleEngine(canvas, state, {
      onGoldEarned: (amt) => cbRef.current.onGoldEarned(amt),
      onBonusLoot: (g, i, lbl) => cbRef.current.onBonusLoot(g, i, lbl),
      onEnemyKilled: (cnt) => cbRef.current.onEnemyKilled(cnt),
      onStageCleared: (st, boss, bg, gems) => cbRef.current.onStageCleared(st, boss, bg, gems),
      onSpecialBattleComplete: (m, won, dmg) => cbRef.current.onSpecialBattleComplete(m, won, dmg),
      onHeroSkillCast: () => cbRef.current.onHeroSkillCast(),
      onSnapshot: (s) => setSnap(s),
    });
    engineRef.current = engine;
    engine.start();

    const onResize = () => engine.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      engine.stop();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateState(state);
  }, [state]);

  useEffect(() => {
    if (activeMode.kind !== 'campaign') {
      engineRef.current?.setMode(activeMode);
    }
  }, [activeMode]);

  const stageInfo = formatStageLabel(state.stage);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    engineRef.current?.handleTap(e.clientX, e.clientY);
  };

  const handleSkillClick = (heroId: HeroId) => {
    engineRef.current?.castHeroSkill(heroId);
  };

  return (
    <div className="arena-wrapper">
      <canvas
        ref={canvasRef}
        className="arena-canvas"
        onPointerDown={handleCanvasPointer}
      />

      {/* Top Stage & Speed Controls */}
      <div className="arena-top-bar">
        {snap.modeLabel ? (
          <div className="stage-pill" style={{ borderColor: '#ef4444', background: 'rgba(127,29,29,0.82)' }}>
            <div className="stage-title">
              <strong style={{ color: '#fef08a' }}>{snap.modeLabel}</strong>
              <span>Live Battle In Progress</span>
            </div>
          </div>
        ) : (
          <div className="stage-pill">
            <button
              className="stage-nav-btn"
              onClick={() => onChangeStage(-1)}
              disabled={state.stage <= 1}
              aria-label="Previous Stage"
            >
              <ChevronLeft size={14} />
            </button>
            <div
              className="stage-title"
              style={{ cursor: 'pointer' }}
              onClick={() => setShowStageJump((v) => !v)}
              title="Tap to Quick-Jump Biome Chapter"
            >
              <strong>
                STAGE {stageInfo.chapter}-{stageInfo.sub}
              </strong>
              <span>{stageInfo.zoneName} ▾</span>
            </div>
            <button
              className="stage-nav-btn"
              onClick={() => onChangeStage(1)}
              disabled={state.stage >= state.highestStage}
              aria-label="Next Stage"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}

        <div className="arena-controls">
          <button
            className={`chip-btn ${state.battleSpeed > 1 ? 'active' : ''}`}
            onClick={onCycleSpeed}
            title="Toggle Battle Speed"
          >
            <FastForward size={12} />
            {state.battleSpeed}x
          </button>
          <button
            className={`chip-btn ${state.autoAdvance ? 'active' : ''}`}
            onClick={onToggleAutoAdvance}
            title="Auto-Advance Stage"
          >
            <Repeat size={12} />
            {state.autoAdvance ? 'PUSH' : 'FARM'}
          </button>
          <button
            className={`chip-btn ${state.autoCastSkills ? 'active' : ''}`}
            onClick={onToggleAutoCast}
            title="Auto-Cast Hero Skills"
          >
            <Sparkles size={12} />
            AUTO
          </button>
          <button
            className={`chip-btn ${showDps ? 'active' : ''}`}
            onClick={() => setShowDps((v) => !v)}
            title="Toggle Live Battle DPS Meter"
          >
            <BarChart3 size={12} />
          </button>
        </div>
      </div>

      {/* Quick Stage & Biome Jump Popover */}
      {showStageJump && (
        <div
          style={{
            position: 'absolute',
            top: 46,
            left: 8,
            width: 210,
            background: 'rgba(11, 15, 26, 0.94)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(245, 185, 66, 0.5)',
            borderRadius: 12,
            padding: 8,
            zIndex: 25,
          }}
        >
          <div style={{ fontSize: 10, fontWeight: 800, color: '#fde047', marginBottom: 6 }}>
            QUICK JUMP BIOME (MAX STG {state.highestStage})
          </div>
          {[
            { label: 'Ch.1 Sunlit Highlands', stage: 1 },
            { label: 'Ch.2 Emerald Fen', stage: 11 },
            { label: 'Ch.3 Ashen Wastes', stage: 21 },
            { label: 'Ch.4 Frozen Citadel', stage: 31 },
            { label: 'Ch.5 Obsidian Throne', stage: 41 },
            { label: `Highest Stage (${state.highestStage})`, stage: state.highestStage },
          ].map((b) => {
            const unlocked = state.highestStage >= b.stage;
            return (
              <button
                key={b.label}
                className={`btn ${unlocked ? 'btn-dark' : 'btn-dark'}`}
                style={{
                  width: '100%',
                  marginBottom: 4,
                  padding: '5px 8px',
                  fontSize: 10,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                }}
                disabled={!unlocked}
                onClick={() => {
                  onJumpToStage(b.stage);
                  setShowStageJump(false);
                }}
              >
                <span>{b.label}</span>
                <span style={{ color: unlocked ? '#fde047' : '#64748b' }}>
                  {unlocked ? `Stg ${b.stage}` : `Locked`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Optional Live Battle DPS Meter Overlay */}
      {showDps && snap.dpsEntries.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 62,
            left: 8,
            width: 158,
            background: 'rgba(11, 15, 26, 0.84)',
            backdropFilter: 'blur(6px)',
            border: '1px solid rgba(148,163,184,0.28)',
            borderRadius: 10,
            padding: '6px 8px',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          <div style={{ fontSize: 9, fontWeight: 800, color: '#fde047', marginBottom: 4 }}>
            LIVE WAVE DAMAGE
          </div>
          {(() => {
            const total = Math.max(1, snap.dpsEntries.reduce((s, e) => s + e.damage, 0));
            return snap.dpsEntries.map((e) => {
              const pct = Math.round((e.damage / total) * 100);
              return (
                <div key={e.label} style={{ marginBottom: 3 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#e2e8f0' }}>
                    <span>{e.label}</span>
                    <span>{formatNumber(e.damage)} ({pct}%)</span>
                  </div>
                  <div style={{ height: 3, background: 'rgba(255,255,255,0.1)', borderRadius: 99, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: e.color }} />
                  </div>
                </div>
              );
            });
          })()}
        </div>
      )}

      {/* Boss Bar or Army Headcount */}
      {snap.bossName && snap.bossMaxHp > 0 ? (
        <div className="boss-bar-wrap">
          <div className="boss-bar-label">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Skull size={11} /> {snap.bossName}
            </span>
            <span>
              {formatNumber(snap.bossHp)} / {formatNumber(snap.bossMaxHp)}
            </span>
          </div>
          <div className="boss-bar-track">
            <div
              className="boss-bar-fill"
              style={{ width: `${Math.max(0, Math.min(100, (snap.bossHp / snap.bossMaxHp) * 100))}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="army-counter-bar">
          <span style={{ color: '#7dd3fc' }}>
            LEGION {snap.allyAlive}/{snap.allyTotal}
          </span>
          <span style={{ color: '#fca5a5' }}>
            HORDE {snap.enemyAlive}/{snap.enemyTotal}
          </span>
        </div>
      )}

      {/* RPG Hero Ultimate Cut-In Strip */}
      {snap.activeCutIn && (
        <div
          style={{
            position: 'absolute',
            left: 10,
            bottom: 64,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'linear-gradient(90deg, rgba(11,15,26,0.92), rgba(11,15,26,0.45))',
            borderLeft: `4px solid ${snap.activeCutIn.accent}`,
            borderRadius: '0 12px 12px 0',
            padding: '4px 12px 4px 6px',
            pointerEvents: 'none',
            zIndex: 15,
            boxShadow: '0 6px 18px rgba(0,0,0,0.65)',
          }}
        >
          <img
            src={HERO_MAP[snap.activeCutIn.heroId].portrait}
            alt={snap.activeCutIn.heroId}
            style={{ width: 32, height: 32, borderRadius: 8, border: `1.5px solid ${snap.activeCutIn.accent}` }}
          />
          <div style={{ lineHeight: 1.15 }}>
            <div style={{ fontSize: 9, fontWeight: 800, color: '#cbd5e1', letterSpacing: 0.5 }}>
              {HERO_MAP[snap.activeCutIn.heroId].name.toUpperCase()} ULTIMATE
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 800, color: snap.activeCutIn.accent }}>
              {snap.activeCutIn.skillName.toUpperCase()}!
            </div>
          </div>
        </div>
      )}

      {/* Stage Victory / Boss Banner */}
      {snap.bannerText && (
        <div className={`arena-banner ${snap.bannerTone || ''}`}>
          {snap.bannerText}
        </div>
      )}

      {/* Bottom Hero Ultimate Skill Dock */}
      <div className="hero-skill-dock">
        <div className="skill-buttons">
          {snap.heroSkills.map((sk) => {
            const def = HERO_MAP[sk.heroId];
            const ready = sk.cooldown <= 0 && sk.alive;
            return (
              <button
                key={sk.heroId}
                className={`skill-btn ${ready ? 'ready' : ''}`}
                onClick={() => handleSkillClick(sk.heroId)}
                disabled={!ready}
                title={`${def.name}: ${def.skillName}`}
              >
                <img src={def.portrait} alt={def.name} />
                {!sk.alive ? (
                  <div className="skill-cd-overlay">KO</div>
                ) : sk.cooldown > 0 ? (
                  <div className="skill-cd-overlay">{Math.ceil(sk.cooldown)}s</div>
                ) : (
                  <div className="skill-ready-tag">CAST</div>
                )}
              </button>
            );
          })}
        </div>
        <div className="tap-hint" style={snap.feverActive ? { borderColor: '#facc15', color: '#fde047', background: 'rgba(234,179,8,0.28)' } : undefined}>
          {snap.feverActive ? '🔥 WAR FEVER ACTIVE!' : `TAP · FEVER ${snap.feverPct}%`}
        </div>
      </div>

      {/* War Fever Bottom Progress Strip */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 3.5,
          background: 'rgba(0,0,0,0.55)',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: `${snap.feverPct}%`,
            height: '100%',
            background: snap.feverActive
              ? 'linear-gradient(90deg, #facc15, #f97316, #ef4444)'
              : 'linear-gradient(90deg, #38bdf8, #facc15)',
            transition: 'width 0.14s linear',
          }}
        />
      </div>
    </div>
  );
};
