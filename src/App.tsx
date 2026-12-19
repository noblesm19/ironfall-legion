import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Coins,
  Crown,
  Gem,
  Gift,
  Map,
  MessageSquare,
  Settings,
  ShoppingBag,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { BattleArena } from './components/BattleArena';
import { ArmyPanel } from './components/ArmyPanel';
import { HeroesPanel } from './components/HeroesPanel';
import { WorldMapPanel } from './components/WorldMapPanel';
import { ArenaPanel } from './components/ArenaPanel';
import { ShopPanel } from './components/ShopPanel';
import { OfflineModal, QuestsModal } from './components/Modals';
import { BattlePassModal, LoginCalendarModal } from './components/BattlePassModal';
import { ChatDrawer } from './components/ChatDrawer';
import { CrimsonRiftModal } from './components/CrimsonRiftModal';
import { LuckyWheelModal } from './components/LuckyWheelModal';
import { SettingsModal } from './components/SettingsModal';
import { BATTLE_PASS_TIERS } from './game/metaData';
import { ACHIEVEMENTS_LIST } from './game/achievementsData';
import { computePlayerPower } from './game/gameData';
import { formatNumber } from './game/format';
import { useGameState } from './game/useGameState';

type NavTab = 'army' | 'heroes' | 'world' | 'arena' | 'shop';

export function App() {
  const {
    state,
    activeBattleMode,
    riftRun,
    goldPerSec,
    clearRiftRun,
    offlineReport,
    toast,
    addGold,
    addBonusLoot,
    recordKills,
    recordHeroSkillCast,
    onStageCleared,
    handleSpecialBattleComplete,
    launchTerritorySiege,
    launchTowerFloor,
    launchPvPMatch,
    launchGuildRaid,
    launchCrimsonRift,
    sendChatMessage,
    claimChatGift,
    donateToGuild,
    buyGuildShopItem,
    renameGuild,
    setBattleStance,
    setCommanderName,
    toggleScreenShake,
    resetSaveGame,
    claimGrowthMilestone,
    claimEventMilestone,
    upgradeTalent,
    resetTalents,
    unlockOrEquipHeroSkin,
    spinLuckyWheel,
    claimWorldTribute,
    refreshArenaRivals,
    refillArenaTickets,
    buyHonorShopItem,
    forgeNewGear,
    equipGearItem,
    autoEquipBestGear,
    salvageLowRarityGear,
    salvageGearItem,
    claimBattlePassTier,
    claimLoginDay,
    buyUpgrade,
    setTroopMix,
    upgradeHeroLevel,
    promoteHeroStar,
    toggleHeroInFormation,
    summonHeroes,
    startPatrol,
    claimPatrol,
    upgradeRelic,
    performPrestige,
    claimQuest,
    claimGrandQuestChest,
    claimAchievement,
    claimSupplyChest,
    claimOfflineEarnings,
    activateRewardedBoost,
    purchaseStoreItem,
    cycleBattleSpeed,
    changeStage,
    jumpToStage,
    toggleAutoAdvance,
    toggleAutoCast,
    toggleMute,
    toggleMusic,
    redeemPromoCode,
  } = useGameState();

  const [activeTab, setActiveTab] = useState<NavTab>('army');
  const [questsOpen, setQuestsOpen] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [riftOpen, setRiftOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const panelRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (panelRef.current) panelRef.current.scrollTop = 0;
  }, [activeTab]);

  const today = new Date().toISOString().slice(0, 10);
  const canClaimLogin = state.loginCalendar.lastClaimDate !== today;
  const hasUnclaimedGift = state.chatMessages.some((m) => m.isGiftChest && !m.giftClaimed);
  const hasClaimableQuest =
    state.quests.some((q) => !q.claimed && q.progress >= q.target) ||
    ACHIEVEMENTS_LIST.some((a) => !state.claimedAchievements.includes(a.id) && a.getProgress(state).current >= a.getProgress(state).target);
  const hasClaimablePass = BATTLE_PASS_TIERS.some(
    (t) =>
      state.battlePass.xp >= t.xpReq &&
      (!state.battlePass.claimedFreeTiers.includes(t.tier) ||
        (state.battlePass.premiumUnlocked && !state.battlePass.claimedPremiumTiers.includes(t.tier)))
  );
  const isSpecialBattleActive = activeBattleMode.kind !== 'campaign';

  return (
    <div className="app-viewport">
      <div className="phone-shell">
        {/* Top Currency & Community HUD */}
        <header className="top-hud">
          <div className="currency-row">
            <div className="currency-pill gold" title="Gold">
              <Coins size={13} color="#facc15" />
              <span>{formatNumber(state.gold)}</span>
              {goldPerSec > 0 && (
                <span style={{ fontSize: 9, color: '#4ade80', fontWeight: 700 }}>
                  +{formatNumber(goldPerSec)}/s
                </span>
              )}
            </div>
            <button
              className="currency-pill gems"
              onClick={() => setActiveTab('shop')}
              title="Imperial Gems"
            >
              <Gem size={13} color="#38bdf8" />
              <span>{formatNumber(state.gems)}</span>
            </button>
            <div
              className="currency-pill"
              style={{ borderColor: 'rgba(251,146,60,0.4)', color: '#fdba74', padding: '4px 7px' }}
              title="Total Legion Power"
            >
              <Swords size={12} color="#fb923c" />
              <span>{formatNumber(computePlayerPower(state))}</span>
            </div>
          </div>

          <div className="hud-actions">
            <button
              className="icon-btn"
              onClick={() => setChatOpen(true)}
              aria-label="Community Chat"
              title="Guild & World Chat"
            >
              <MessageSquare size={15} color="#4ade80" />
              {hasUnclaimedGift && <span className="notif-dot" />}
            </button>
            <button
              className="icon-btn"
              onClick={() => setLoginOpen(true)}
              aria-label="7-Day Login Rewards"
              title="7-Day Login Rewards"
            >
              <Gift size={15} color="#f472b6" />
              {canClaimLogin && <span className="notif-dot" />}
            </button>
            <button
              className="icon-btn"
              onClick={() => setPassOpen(true)}
              aria-label="Season Battle Pass"
              title="Season Battle Pass"
            >
              <Crown size={15} color="#facc15" />
              {hasClaimablePass && <span className="notif-dot" />}
            </button>
            <button
              className="icon-btn"
              onClick={() => setQuestsOpen(true)}
              aria-label="Campaign Quests"
              title="Campaign Quests"
            >
              <Award size={15} color="#7dd3fc" />
              {hasClaimableQuest && <span className="notif-dot" />}
            </button>
            <button
              className="icon-btn"
              onClick={() => setSettingsOpen(true)}
              aria-label="Profile and Settings"
              title="Commander Profile & Settings"
            >
              <Settings size={15} color="#cbd5e1" />
            </button>
          </div>
        </header>

        {/* Live 60FPS Multi-Mode Battle Arena */}
        <BattleArena
          state={state}
          activeMode={activeBattleMode}
          onGoldEarned={addGold}
          onBonusLoot={addBonusLoot}
          onEnemyKilled={recordKills}
          onStageCleared={onStageCleared}
          onSpecialBattleComplete={handleSpecialBattleComplete}
          onHeroSkillCast={recordHeroSkillCast}
          onCycleSpeed={cycleBattleSpeed}
          onToggleAutoAdvance={toggleAutoAdvance}
          onToggleAutoCast={toggleAutoCast}
          onChangeStage={changeStage}
          onJumpToStage={jumpToStage}
        />

        {/* Bottom Command Deck */}
        <main className="panel-body" ref={panelRef}>
          {activeTab === 'army' && (
            <ArmyPanel
              state={state}
              onBuyUpgrade={buyUpgrade}
              onSetTroopMix={setTroopMix}
              onSetBattleStance={setBattleStance}
              onClaimSupplyChest={claimSupplyChest}
              onActivateBoost={activateRewardedBoost}
              onForgeGear={forgeNewGear}
              onEquipGear={equipGearItem}
              onAutoEquipBestGear={autoEquipBestGear}
              onSalvageLowRarityGear={salvageLowRarityGear}
              onSalvageGear={salvageGearItem}
              onStartPatrol={startPatrol}
              onClaimPatrol={claimPatrol}
              onUpgradeRelic={upgradeRelic}
              onUpgradeTalent={upgradeTalent}
              onResetTalents={resetTalents}
              onPrestige={performPrestige}
            />
          )}
          {activeTab === 'heroes' && (
            <HeroesPanel
              state={state}
              onUpgradeHero={upgradeHeroLevel}
              onPromoteHero={promoteHeroStar}
              onToggleFormation={toggleHeroInFormation}
              onUnlockOrEquipSkin={unlockOrEquipHeroSkin}
              onSummon={summonHeroes}
            />
          )}
          {activeTab === 'world' && (
            <WorldMapPanel
              state={state}
              isSpecialBattleActive={isSpecialBattleActive}
              onLaunchSiege={launchTerritorySiege}
              onClaimTribute={claimWorldTribute}
              onLaunchTower={launchTowerFloor}
              onOpenCrimsonRift={() => setRiftOpen(true)}
              onLaunchGuildRaid={launchGuildRaid}
              onDonateGuild={donateToGuild}
              onBuyGuildShop={buyGuildShopItem}
              onClaimEventMilestone={claimEventMilestone}
              onOpenChat={() => setChatOpen(true)}
              onRenameGuild={renameGuild}
            />
          )}
          {activeTab === 'arena' && (
            <ArenaPanel
              state={state}
              isSpecialBattleActive={isSpecialBattleActive}
              onChallengeRival={launchPvPMatch}
              onRefreshRivals={refreshArenaRivals}
              onRefillTickets={refillArenaTickets}
              onBuyHonorItem={buyHonorShopItem}
            />
          )}
          {activeTab === 'shop' && (
            <ShopPanel
              state={state}
              onPurchase={purchaseStoreItem}
              onActivateBoost={activateRewardedBoost}
              onOpenWheel={() => setWheelOpen(true)}
              onClaimGrowthMilestone={claimGrowthMilestone}
            />
          )}
        </main>

        {/* 5-Tab Mobile Navigation */}
        <nav className="bottom-nav">
          <button
            className={`nav-tab ${activeTab === 'army' ? 'active' : ''}`}
            onClick={() => setActiveTab('army')}
          >
            <Swords size={17} />
            <span>Army</span>
          </button>
          <button
            className={`nav-tab ${activeTab === 'heroes' ? 'active' : ''}`}
            onClick={() => setActiveTab('heroes')}
          >
            <Users size={17} />
            <span>Heroes</span>
          </button>
          <button
            className={`nav-tab ${activeTab === 'world' ? 'active' : ''}`}
            onClick={() => setActiveTab('world')}
          >
            <Map size={17} />
            <span>World</span>
          </button>
          <button
            className={`nav-tab ${activeTab === 'arena' ? 'active' : ''}`}
            onClick={() => setActiveTab('arena')}
          >
            <Trophy size={17} />
            <span>Arena</span>
          </button>
          <button
            className={`nav-tab ${activeTab === 'shop' ? 'active' : ''}`}
            onClick={() => setActiveTab('shop')}
          >
            <ShoppingBag size={17} />
            <span>Shop</span>
          </button>
        </nav>

        {toast && <div className="toast-banner">{toast}</div>}

        {offlineReport && (
          <OfflineModal
            report={offlineReport}
            hasNoAdsPass={state.entitlements.noAdsPass}
            onClaim={claimOfflineEarnings}
          />
        )}

        {questsOpen && (
          <QuestsModal
            state={state}
            quests={state.quests}
            onClaim={claimQuest}
            onClaimGrandChest={claimGrandQuestChest}
            onClaimAchievement={claimAchievement}
            onClose={() => setQuestsOpen(false)}
          />
        )}

        {passOpen && (
          <BattlePassModal
            state={state}
            onClaimTier={claimBattlePassTier}
            onUnlockPremium={() => purchaseStoreItem('season_battle_pass')}
            onClose={() => setPassOpen(false)}
          />
        )}

        {loginOpen && (
          <LoginCalendarModal
            state={state}
            onClaimToday={claimLoginDay}
            onClose={() => setLoginOpen(false)}
          />
        )}

        {chatOpen && (
          <ChatDrawer
            state={state}
            onSendMessage={sendChatMessage}
            onClaimGift={claimChatGift}
            onClose={() => setChatOpen(false)}
          />
        )}

        {(riftOpen || riftRun !== null) && (
          <CrimsonRiftModal
            bestWave={state.riftBestWave}
            currentWave={riftRun ? riftRun.wave : 1}
            activeBlessings={riftRun ? riftRun.blessings : []}
            onSelectBlessing={(b) => {
              setRiftOpen(false);
              launchCrimsonRift(b);
            }}
            onClose={() => {
              setRiftOpen(false);
              clearRiftRun();
            }}
          />
        )}

        {wheelOpen && (
          <LuckyWheelModal
            state={state}
            onSpin={spinLuckyWheel}
            onClose={() => setWheelOpen(false)}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            state={state}
            onRenameCommander={setCommanderName}
            onToggleMute={toggleMute}
            onToggleMusic={toggleMusic}
            onToggleShake={toggleScreenShake}
            onRedeemCode={redeemPromoCode}
            onResetSave={resetSaveGame}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </div>
    </div>
  );
}

export default App;
