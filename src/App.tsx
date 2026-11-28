import { useCallback, useEffect, useState } from 'react';
import { Download, Music, Volume2, VolumeX } from 'lucide-react';
import { GddAnalysisView } from './components/GddAnalysisView';
import { LeaderboardView } from './components/LeaderboardView';
import { Profile } from './components/ProfileView';
import { SocialArchitectureView } from './components/SocialArchitectureView';
import { TrafficGameCanvas } from './components/TrafficGameCanvas';
import {
  ACHIEVEMENTS,
  DEFAULT_PROFILE,
  DISTANCE_REWARDS,
  evaluateProfileAchievements,
  generateRevisedGddMarkdown,
  REVISED_MISSIONS,
} from './data/gameData';
import type {
  ActiveChallenge,
  DriverProfile,
  GameModeId,
  StreetTrackId,
} from './types/game';
import { type GameplayBgmTrack, soundFx } from './utils/soundFx';

type ActiveView = 'prototype' | 'leaderboards' | 'profile' | 'gdd' | 'social';

const PROFILE_STORAGE_KEY = 'hdj_driver_profile_v2';

function loadProfile(): DriverProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_PROFILE,
        ...parsed,
        claimedDistanceRewards: parsed.claimedDistanceRewards || [],
        unlockedAchievementIds: parsed.unlockedAchievementIds || [],
        stats: { ...DEFAULT_PROFILE.stats, ...(parsed.stats || {}) },
        recentRuns: Array.isArray(parsed.recentRuns) ? parsed.recentRuns.slice(-10) : [],
        carUpgrades: { ...DEFAULT_PROFILE.carUpgrades, ...(parsed.carUpgrades || {}) },
        powerUpLevels: { ...DEFAULT_PROFILE.powerUpLevels, ...(parsed.powerUpLevels || {}) },
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PROFILE;
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('prototype');
  const [profile, setProfile] = useState<DriverProfile>(() => loadProfile());
  const [selectedMode, setSelectedMode] = useState<GameModeId>('traffic_jam');
  const [selectedStreet, setSelectedStreet] = useState<StreetTrackId>('street_1');
  const [activeChallenge, setActiveChallenge] = useState<ActiveChallenge | null>(null);
  const [leaderboardRefresh, setLeaderboardRefresh] = useState(0);
  const [bgmTrack, setBgmTrack] = useState<GameplayBgmTrack>(1);
  const [isNightMode, setIsNightMode] = useState(false);

  useEffect(() => {
    soundFx.initInteractionListeners();
  }, []);

  useEffect(() => {
    soundFx.setGameplayTrack(bgmTrack);
  }, [bgmTrack]);

  useEffect(() => {
    if (activeView !== 'prototype') {
      soundFx.setBgmMode('menu');
      soundFx.setBgmDucked(false);
    }
  }, [activeView]);

  const handleToggleBgmTrack = useCallback(() => {
    soundFx.unlock();
    setBgmTrack((prev) => (prev === 1 ? 2 : 1));
  }, []);

  useEffect(() => {
    soundFx.setEnabled(profile.soundEnabled);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage errors
    }
  }, [profile]);

  const handleExportGdd = () => {
    const markdown = generateRevisedGddMarkdown();
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Hidup_di_Jalan_Jakarta_GDD_v2.md';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSelectCar = useCallback((carId: string) => {
    setProfile((prev) => ({ ...prev, selectedCarId: carId }));
  }, []);

  const handleUnlockCar = useCallback((carId: string, cost: number) => {
    setProfile((prev) => {
      if (prev.unlockedCarIds.includes(carId) || prev.coins < cost) return prev;
      const nextProfile: DriverProfile = {
        ...prev,
        coins: prev.coins - cost,
        selectedCarId: carId,
        unlockedCarIds: [...prev.unlockedCarIds, carId],
        carUpgrades: {
          ...prev.carUpgrades,
          [carId]: prev.carUpgrades[carId] || { engine: 1, brakes: 1, handling: 1 },
        },
      };
      const achEval = evaluateProfileAchievements(nextProfile);
      return {
        ...nextProfile,
        coins: nextProfile.coins + achEval.bonusCoins,
        unlockedAchievementIds: achEval.unlockedAchievementIds,
      };
    });
  }, []);

  const handleUpgradeCar = useCallback(
    (carId: string, stat: 'engine' | 'brakes' | 'handling', cost: number) => {
      setProfile((prev) => {
        if (prev.coins < cost) return prev;
        const curr = prev.carUpgrades[carId] || { engine: 1, brakes: 1, handling: 1 };
        if (curr[stat] >= 5) return prev;
        return {
          ...prev,
          coins: prev.coins - cost,
          carUpgrades: {
            ...prev.carUpgrades,
            [carId]: { ...curr, [stat]: curr[stat] + 1 },
          },
        };
      });
    },
    []
  );

  const handleUpgradePowerUp = useCallback(
    (id: 'police' | 'helicopter' | 'teleport', cost: number) => {
      setProfile((prev) => {
        if (prev.coins < cost) return prev;
        const currLv = prev.powerUpLevels[id] || 1;
        if (currLv >= 6) return prev;
        return {
          ...prev,
          coins: prev.coins - cost,
          powerUpLevels: {
            ...prev.powerUpLevels,
            [id]: currLv + 1,
          },
        };
      });
    },
    []
  );

  const handleRunComplete = useCallback(
    (result: {
      distanceMeters: number;
      score: number;
      nearMissCount: number;
      gapManeuvers: number;
      powerBotsDodged: number;
      hadShieldScrape: boolean;
      maxCombo: number;
      coinsEarned: number;
      mode: GameModeId;
      carId: string;
    }) => {
      setProfile((prev) => {
        const newlyCompleted: string[] = [];
        let missionBonus = 0;

        for (const m of REVISED_MISSIONS) {
          if (m.mode !== result.mode || prev.completedMissionIds.includes(m.id)) continue;
          const achieved =
            (m.type === 'distance' && result.distanceMeters >= m.target) ||
            (m.type === 'near_miss' && result.nearMissCount >= m.target) ||
            (m.type === 'combo' && result.maxCombo >= m.target);
          if (achieved) {
            newlyCompleted.push(m.id);
            missionBonus += m.rewardCoins;
          }
        }

        const newlyClaimedDistances: number[] = [];
        const newlyUnlockedCars: string[] = [];
        const prevClaimed = prev.claimedDistanceRewards || [];

        for (const reward of DISTANCE_REWARDS) {
          if (
            result.distanceMeters >= reward.distanceMeters &&
            !prevClaimed.includes(reward.distanceMeters)
          ) {
            newlyClaimedDistances.push(reward.distanceMeters);
            if (
              reward.unlockCarId &&
              !prev.unlockedCarIds.includes(reward.unlockCarId) &&
              !newlyUnlockedCars.includes(reward.unlockCarId)
            ) {
              newlyUnlockedCars.push(reward.unlockCarId);
            }
          }
        }

        const nextCarUpgrades = { ...prev.carUpgrades };
        for (const carId of newlyUnlockedCars) {
          if (!nextCarUpgrades[carId]) {
            nextCarUpgrades[carId] = { engine: 1, brakes: 1, handling: 1 };
          }
        }

        const earnedPerfectTrafficRun =
          result.mode === 'traffic_jam' &&
          result.distanceMeters >= 1500 &&
          result.gapManeuvers >= 2 &&
          !result.hadShieldScrape
            ? 1
            : 0;

        const prevStats = prev.stats || DEFAULT_PROFILE.stats;
        const nextRunNumber = prevStats.totalRuns + 1;
        const nextRecentRuns = [
          ...(prev.recentRuns || []),
          {
            id: `run_${Date.now()}_${nextRunNumber}`,
            runNumber: nextRunNumber,
            distanceMeters: result.distanceMeters,
            score: result.score,
            nearMissCount: result.nearMissCount,
            mode: result.mode,
            carId: result.carId,
            createdAt: new Date().toISOString(),
          },
        ].slice(-10);

        const nextProfile: DriverProfile = {
          ...prev,
          coins: prev.coins + result.coinsEarned + missionBonus,
          unlockedCarIds: [...prev.unlockedCarIds, ...newlyUnlockedCars],
          carUpgrades: nextCarUpgrades,
          completedMissionIds: [...prev.completedMissionIds, ...newlyCompleted],
          claimedDistanceRewards: [...prevClaimed, ...newlyClaimedDistances],
          stats: {
            totalRuns: nextRunNumber,
            totalDistanceMeters: prevStats.totalDistanceMeters + result.distanceMeters,
            bestDistanceMeters: Math.max(prevStats.bestDistanceMeters, result.distanceMeters),
            bestScore: Math.max(prevStats.bestScore, result.score),
            totalNearMisses: prevStats.totalNearMisses + result.nearMissCount,
            totalGapManeuvers: prevStats.totalGapManeuvers + result.gapManeuvers,
            bestCombo: Math.max(prevStats.bestCombo, result.maxCombo),
            powerBotsDodged: prevStats.powerBotsDodged + result.powerBotsDodged,
            perfectTrafficRuns: prevStats.perfectTrafficRuns + earnedPerfectTrafficRun,
          },
          recentRuns: nextRecentRuns,
        };

        const achEval = evaluateProfileAchievements(nextProfile);
        return {
          ...nextProfile,
          coins: nextProfile.coins + achEval.bonusCoins,
          unlockedAchievementIds: achEval.unlockedAchievementIds,
        };
      });
    },
    []
  );

  const handleSubmitLeaderboard = useCallback(
    async (runData: {
      distanceMeters: number;
      score: number;
      nearMissCount: number;
      gapManeuvers: number;
      maxCombo: number;
      durationSec: number;
      teleportCount: number;
      shoutOut: string;
      mode: GameModeId;
      street: StreetTrackId;
      carId: string;
    }) => {
      if (runData.distanceMeters < 20) return null;
      const res = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerHandle: profile.handle,
          clubTag: profile.clubTag,
          ...runData,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to submit leaderboard score.');
      }
      setLeaderboardRefresh((n) => n + 1);
      return { rank: json.rank as number, totalInMode: json.totalInMode as number };
    },
    [profile.clubTag, profile.handle]
  );

  const handleUpdateProfile = useCallback((handle: string, clubTag: string) => {
    setProfile((prev) => ({ ...prev, handle, clubTag }));
  }, []);

  const handleChallengeDriver = useCallback((challenge: ActiveChallenge) => {
    setActiveChallenge(challenge);
    setSelectedMode(challenge.mode);
    setActiveView('prototype');
  }, []);

  const navItems: { id: ActiveView; label: string }[] = [
    { id: 'prototype', label: 'Prototype' },
    { id: 'leaderboards', label: 'Leaderboards' },
    { id: 'profile', label: 'Profile' },
    { id: 'gdd', label: 'GDD v2.0' },
    { id: 'social', label: 'Social & Arch' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            onClick={() => setActiveView('prototype')}
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Hidup di Jalan Jakarta
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeView === item.id
                    ? 'text-slate-900 border-amber-500 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Audio mute/unmute toggle, BGM track switcher + primary action */}
          <div className="shrink-0 flex items-center gap-2">
            <button
              onClick={handleToggleBgmTrack}
              title={
                bgmTrack === 1
                  ? 'Gameplay BGM 1: Classic Arcade (Click for Synthwave)'
                  : 'Gameplay BGM 2: High-Energy Synthwave (Click for Classic Arcade)'
              }
              aria-label={`Switch gameplay BGM track (currently Track ${bgmTrack})`}
              className="px-2.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Music className="w-3.5 h-3.5 text-sky-600" />
              <span>BGM: {bgmTrack}</span>
            </button>
            <button
              onClick={() =>
                setProfile((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
              }
              aria-label={profile.soundEnabled ? 'Mute audio' : 'Unmute audio'}
              aria-pressed={!profile.soundEnabled}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {profile.soundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Audio On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                  <span>Muted</span>
                </>
              )}
            </button>
            <button
              onClick={handleExportGdd}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export GDD
            </button>
          </div>
        </div>

        {/* Mobile navigation strip */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === item.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8">
        {/* Concise Context Strip on Top */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">
              Mobile Game Platform · Traffic Low-Poly Endless Runner · Target Ages 15–40
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              {activeView === 'prototype' &&
                'Playable Core Loop, Vehicle Tuning & Run Submission'}
              {activeView === 'leaderboards' &&
                'Global Leaderboards, Leagues & Jakarta Komunitas'}
              {activeView === 'profile' &&
                'Driver Profile, Career Telemetry & Achievement Badges'}
              {activeView === 'gdd' &&
                'Concept Audit, Core Mechanics & Economy Rebalance'}
              {activeView === 'social' &&
                'Social Retention Loops, Anti-Cheat & Multiplayer Roadmap'}
            </h1>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
            <button
              onClick={() => setActiveView('profile')}
              className="hover:text-slate-900 underline-offset-4 hover:underline cursor-pointer"
            >
              Driver: <strong className="text-slate-900">{profile.handle}</strong>
            </button>
            <span aria-hidden="true">·</span>
            <span>Club: [{profile.clubTag}]</span>
            <span aria-hidden="true">·</span>
            <span>
              {(profile.unlockedAchievementIds || []).length}/{ACHIEVEMENTS.length} Badges
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-amber-700">
              {profile.coins.toLocaleString()} coins
            </span>
          </div>
        </div>

        {activeView === 'prototype' && (
          <TrafficGameCanvas
            profile={profile}
            selectedMode={selectedMode}
            selectedStreet={selectedStreet}
            isNightMode={isNightMode}
            activeChallenge={activeChallenge}
            bgmTrack={bgmTrack}
            onModeChange={setSelectedMode}
            onStreetChange={setSelectedStreet}
            onToggleNightMode={() => setIsNightMode((prev) => !prev)}
            onSelectCar={handleSelectCar}
            onUnlockCar={handleUnlockCar}
            onUpgradeCar={handleUpgradeCar}
            onUpgradePowerUp={handleUpgradePowerUp}
            onRunComplete={handleRunComplete}
            onSubmitLeaderboard={handleSubmitLeaderboard}
            onClearChallenge={() => setActiveChallenge(null)}
            onToggleSound={() =>
              setProfile((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            onToggleBgmTrack={handleToggleBgmTrack}
          />
        )}

        {activeView === 'leaderboards' && (
          <LeaderboardView
            profile={profile}
            refreshSignal={leaderboardRefresh}
            onUpdateProfile={handleUpdateProfile}
            onChallengeDriver={handleChallengeDriver}
          />
        )}

        {activeView === 'profile' && (
          <Profile
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onStartPlaying={() => setActiveView('prototype')}
          />
        )}

        {activeView === 'gdd' && <GddAnalysisView />}

        {activeView === 'social' && <SocialArchitectureView />}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Hidup di Jalan Jakarta · Game Concept v2.0 &amp; Global Leaderboard Platform</span>
          <span>Phase 1 Global Leaderboards Active · Phase 2 Async Ghosts · Phase 3 Multiplayer Ready</span>
        </div>
      </footer>
    </div>
  );
}
