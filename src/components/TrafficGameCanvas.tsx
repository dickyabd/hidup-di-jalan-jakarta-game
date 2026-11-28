import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Coins,
  Flame,
  Gauge,
  Moon,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  computeRunScore,
  DISTANCE_REWARDS,
  DRIVER_SHOUTOUTS,
  getModeLabel,
  getStreetSpec,
  POWER_UPS,
  REVISED_MISSIONS,
  STREET_TRACKS,
  VEHICLES,
} from '../data/gameData';
import type {
  ActiveChallenge,
  BotVehicleKind,
  DriverProfile,
  GameModeId,
  StreetTrackId,
  StreetTrackSpec,
  VehicleSpec,
} from '../types/game';
import { type GameplayBgmTrack, soundFx } from '../utils/soundFx';
import { drawPatwalEscortVehicle, drawVehicleTopDown } from './vehicleRenderer';
import { VehicleMiniPreview } from './VehicleMiniPreview';

interface TrafficGameCanvasProps {
  profile: DriverProfile;
  selectedMode: GameModeId;
  selectedStreet: StreetTrackId;
  isNightMode: boolean;
  activeChallenge: ActiveChallenge | null;
  bgmTrack: GameplayBgmTrack;
  onModeChange: (mode: GameModeId) => void;
  onStreetChange: (street: StreetTrackId) => void;
  onToggleNightMode: () => void;
  onSelectCar: (carId: string) => void;
  onUnlockCar: (carId: string, cost: number) => void;
  onUpgradeCar: (carId: string, stat: 'engine' | 'brakes' | 'handling', cost: number) => void;
  onUpgradePowerUp: (id: 'police' | 'helicopter' | 'teleport', cost: number) => void;
  onRunComplete: (result: {
    distanceMeters: number;
    score: number;
    nearMissCount: number;
    gapManeuvers: number;
    powerBotsDodged: number;
    hadShieldScrape: boolean;
    maxCombo: number;
    coinsEarned: number;
    durationSec: number;
    teleportCount: number;
    shoutOut: string;
    mode: GameModeId;
    street: StreetTrackId;
    carId: string;
  }) => void;
  onSubmitLeaderboard: (runData: {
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
  }) => Promise<{ rank: number; totalInMode: number } | null>;
  onClearChallenge: () => void;
  onToggleSound: () => void;
  onToggleBgmTrack: () => void;
}

interface BotCar {
  id: number;
  lane: number;
  visualX: number;
  y: number;
  speedKmh: number;
  targetSpeedKmh: number;
  vehicleKind?: BotVehicleKind | 'vvip_patwal' | 'vvip_sedan' | 'damkar';
  trailerColor?: string;
  stalled?: boolean;
  isMogok?: boolean;
  stoppedSeconds?: number;
  isPowerBot?: boolean;
  isAmbulance?: boolean;
  isVvip?: boolean;
  vvipRole?: 'patwal' | 'vip';
  isDamkar?: boolean;
  convoyId?: number;
  convoySpeed?: number;
  countedPassed?: boolean;
  willBreakDownY?: number;
  supirGilaReacted?: boolean;
  ambulanceReacted?: boolean;
  vvipReacted?: boolean;
  damkarReacted?: boolean;
  ambulanceYielding?: boolean;
  turnSignalDir?: -1 | 1;
  turnSignalTimer?: number;
  pendingTargetLane?: number;
  wrecked?: boolean;
  vx?: number;
  vy?: number;
  spinRad?: number;
  spinVel?: number;
  flyScale?: number;
  flyScaleVel?: number;
  laneCooldown: number;
  width: number;
  height: number;
  color: string;
  nearMissed: boolean;
  shoutOut?: string;
  shoutTimer?: number;
}

interface ExhaustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

interface ZebraCrossItem {
  id: number;
  y: number;
}

interface CoinItem {
  id: number;
  lane: number;
  y: number;
  collected: boolean;
}

interface PowerUpPickupItem {
  id: number;
  kind: 'police' | 'helicopter' | 'teleport';
  lane: number;
  y: number;
  collected: boolean;
}

interface FloatingBanner {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  ttl: number;
}

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

const LANE_CENTERS = [76, 158, 242, 324];
const CANVAS_W = 400;
const CANVAS_H = 580;
const PLAYER_Y = 458;
const POWERUP_SPAWN_DISTANCES = [600, 1200, 2500, 3800, 5200] as const;
const STRESSED_SHOUTS = ['Macet parah!', 'Sabar... sabar...', 'Telat nih!'];
const EMOSI_SHOUTS = ['EMOSI!! KONTROL HILANG!', 'AAARGH! MACET BIKIN GILA!', 'MINGGIR SEMUA!!'];

const PLAYER_DIMENSIONS: Record<string, { w: number; h: number }> = {
  car_1: { w: 42, h: 70 }, // Brio Macet (Compact Hatchback)
  car_2: { w: 42, h: 68 }, // Agya Gesit (Compact Hatchback)
  car_3: { w: 46, h: 82 }, // Avanza Sejuta Umat (Medium MPV)
  car_4: { w: 48, h: 86 }, // Innova Reborn (Medium MPV)
  car_5: { w: 52, h: 90 }, // Pajero Bos (Large SUV)
  car_6: { w: 52, h: 90 }, // Fortuner Tangguh (Large SUV)
  car_7: { w: 42, h: 64 }, // Mini Cooper Senopati (Compact)
  car_8: { w: 46, h: 84 }, // Sedan Tol Eksekutif (Medium Sedan)
  car_9: { w: 44, h: 74 }, // Angkot Baja Legend (Compact Angkot)
};

const BOT_COLORS = [
  '#CBD5E1',
  '#94A3B8',
  '#38BDF8',
  '#FBBF24',
  '#F87171',
  '#34D399',
  '#A78BFA',
  '#E2E8F0',
];

const CONTAINER_BOX_COLORS = ['#0F766E', '#B45309', '#1D4ED8', '#475569'];

function pickStreetBotArchetype(
  street: StreetTrackSpec,
  forPileUp = false
): {
  vehicleKind: BotVehicleKind;
  width: number;
  height: number;
  color: string;
  trailerColor?: string;
  speedMult: number;
  laneCooldown: number;
} {
  const weights = street.vehicleWeights;
  const entries = (Object.keys(weights) as BotVehicleKind[])
    .filter((k) => !forPileUp || (k !== 'container' && k !== 'truck' && k !== 'bus'))
    .map((k) => ({ kind: k, w: weights[k] || 0 }))
    .filter((e) => e.w > 0);

  const total = entries.reduce((sum, e) => sum + e.w, 0) || 1;
  let roll = Math.random() * total;
  let picked: BotVehicleKind = entries[0]?.kind ?? 'sedan';
  for (const e of entries) {
    roll -= e.w;
    if (roll <= 0) {
      picked = e.kind;
      break;
    }
  }

  switch (picked) {
    case 'hatchback':
      return {
        vehicleKind: 'hatchback',
        width: 42,
        height: 70,
        color: ['#F59E0B', '#10B981', '#EF4444', '#38BDF8', '#E2E8F0', '#FBBF24'][
          Math.floor(Math.random() * 6)
        ],
        speedMult: 1.05 + Math.random() * 0.12,
        laneCooldown: 0.5,
      };
    case 'mini':
      return {
        vehicleKind: 'mini',
        width: 40,
        height: 66,
        color: ['#EF4444', '#3B82F6', '#10B981', '#1E293B', '#F59E0B'][
          Math.floor(Math.random() * 5)
        ],
        speedMult: 1.1 + Math.random() * 0.12,
        laneCooldown: 0.45,
      };
    case 'sedan':
      return {
        vehicleKind: 'sedan',
        width: 46,
        height: 80,
        color: ['#1E293B', '#334155', '#475569', '#CBD5E1', '#E2E8F0', '#EA580C'][
          Math.floor(Math.random() * 6)
        ],
        speedMult: 1.0 + Math.random() * 0.12,
        laneCooldown: 0.6,
      };
    case 'taxi':
      return {
        vehicleKind: 'taxi',
        width: 44,
        height: 78,
        color: '#0284C7',
        speedMult: 1.04 + Math.random() * 0.1,
        laneCooldown: 0.55,
      };
    case 'mpv':
      return {
        vehicleKind: 'mpv',
        width: 48,
        height: 84,
        color: ['#E2E8F0', '#94A3B8', '#334155', '#3B82F6', '#CBD5E1', '#475569'][
          Math.floor(Math.random() * 6)
        ],
        speedMult: 0.95 + Math.random() * 0.11,
        laneCooldown: 0.7,
      };
    case 'suv':
      return {
        vehicleKind: 'suv',
        width: 52,
        height: 90,
        color: ['#0F172A', '#334155', '#1E293B', '#0F766E', '#F8FAFC'][
          Math.floor(Math.random() * 5)
        ],
        speedMult: 0.98 + Math.random() * 0.12,
        laneCooldown: 0.85,
      };
    case 'angkot':
      return {
        vehicleKind: 'angkot',
        width: 44,
        height: 74,
        color: Math.random() < 0.65 ? '#0284C7' : '#EA580C',
        speedMult: 0.88 + Math.random() * 0.14,
        laneCooldown: 0.8,
      };
    case 'bus':
      return {
        vehicleKind: 'bus',
        width: 54,
        height: 112,
        color: Math.random() < 0.74 ? '#0284C7' : '#EA580C',
        trailerColor: '#F8FAFC',
        speedMult: 0.82 + Math.random() * 0.12,
        laneCooldown: 1.15,
      };
    case 'niaga':
      return {
        vehicleKind: 'niaga',
        width: 50,
        height: 88,
        color: Math.random() < 0.62 ? '#F59E0B' : '#475569',
        trailerColor: Math.random() < 0.7 ? '#F8FAFC' : '#E2E8F0',
        speedMult: 0.86 + Math.random() * 0.12,
        laneCooldown: 0.95,
      };
    case 'truck':
      return {
        vehicleKind: 'truck',
        width: 58,
        height: 120,
        color: Math.random() < 0.52 ? '#DC2626' : '#D97706',
        trailerColor: Math.random() < 0.5 ? '#475569' : '#3F6212',
        speedMult: 0.75 + Math.random() * 0.12,
        laneCooldown: 1.45,
      };
    case 'container':
      return {
        vehicleKind: 'container',
        width: 62,
        height: 146,
        color: ['#1E293B', '#B91C1C', '#334155'][Math.floor(Math.random() * 3)],
        trailerColor:
          CONTAINER_BOX_COLORS[Math.floor(Math.random() * CONTAINER_BOX_COLORS.length)],
        speedMult: 0.7 + Math.random() * 0.13,
        laneCooldown: 1.85,
      };
  }
}

function formatDriveTime(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface DifficultyProfile {
  stage: number;
  name: string;
  spawnIntervalMult: number;
  maxOccupiedTop: number;
  speedFactor: number;
  soloBreakdownChance: number;
  gridlockIntervalMin: number;
  gridlockIntervalRange: number;
  supirGilaEveryM: number;
  supirGilaWarningSec: number;
  supirGilaSpeedKmh: number;
  sabarDrainMult: number;
}

function getDifficultyStage(distanceMeters: number): DifficultyProfile {
  if (distanceMeters <= 800) {
    return {
      stage: 1,
      name: 'Pemanasan',
      spawnIntervalMult: 1.75,
      maxOccupiedTop: 2,
      speedFactor: 0.82,
      soloBreakdownChance: 0.08,
      gridlockIntervalMin: 360,
      gridlockIntervalRange: 90,
      supirGilaEveryM: 460,
      supirGilaWarningSec: 2.2,
      supirGilaSpeedKmh: 140,
      sabarDrainMult: 0.7,
    };
  }
  if (distanceMeters <= 1800) {
    return {
      stage: 2,
      name: 'Jam Berangkat',
      spawnIntervalMult: 1.38,
      maxOccupiedTop: distanceMeters >= 1300 ? 3 : 2,
      speedFactor: 0.91,
      soloBreakdownChance: 0.11,
      gridlockIntervalMin: 280,
      gridlockIntervalRange: 80,
      supirGilaEveryM: 440,
      supirGilaWarningSec: 1.95,
      supirGilaSpeedKmh: 156,
      sabarDrainMult: 0.84,
    };
  }
  if (distanceMeters <= 2500) {
    return {
      stage: 3,
      name: 'Rush Hour',
      spawnIntervalMult: 1.12,
      maxOccupiedTop: 3,
      speedFactor: 1.0,
      soloBreakdownChance: 0.13,
      gridlockIntervalMin: 240,
      gridlockIntervalRange: 70,
      supirGilaEveryM: 380,
      supirGilaWarningSec: 1.75,
      supirGilaSpeedKmh: 168,
      sabarDrainMult: 0.96,
    };
  }
  if (distanceMeters <= 3100) {
    return {
      stage: 4,
      name: 'Arus Padat',
      spawnIntervalMult: 0.96,
      maxOccupiedTop: 3,
      speedFactor: 1.07,
      soloBreakdownChance: 0.12,
      gridlockIntervalMin: 205,
      gridlockIntervalRange: 60,
      supirGilaEveryM: 360,
      supirGilaWarningSec: 1.56,
      supirGilaSpeedKmh: 180,
      sabarDrainMult: 1.08,
    };
  }
  if (distanceMeters <= 3600) {
    return {
      stage: 5,
      name: 'Macet Ekstrem',
      spawnIntervalMult: 0.86,
      maxOccupiedTop: 3,
      speedFactor: 1.13,
      soloBreakdownChance: 0.13,
      gridlockIntervalMin: 185,
      gridlockIntervalRange: 55,
      supirGilaEveryM: 355,
      supirGilaWarningSec: 1.44,
      supirGilaSpeedKmh: 190,
      sabarDrainMult: 1.16,
    };
  }
  if (distanceMeters <= 4100) {
    return {
      stage: 6,
      name: 'Ganjil Genap',
      spawnIntervalMult: 0.78,
      maxOccupiedTop: 3,
      speedFactor: 1.19,
      soloBreakdownChance: 0.145,
      gridlockIntervalMin: 170,
      gridlockIntervalRange: 50,
      supirGilaEveryM: 350,
      supirGilaWarningSec: 1.34,
      supirGilaSpeedKmh: 198,
      sabarDrainMult: 1.24,
    };
  }
  if (distanceMeters <= 4600) {
    return {
      stage: 7,
      name: 'Malam Minggu',
      spawnIntervalMult: 0.71,
      maxOccupiedTop: 3,
      speedFactor: 1.24,
      soloBreakdownChance: 0.16,
      gridlockIntervalMin: 155,
      gridlockIntervalRange: 45,
      supirGilaEveryM: 350,
      supirGilaWarningSec: 1.25,
      supirGilaSpeedKmh: 206,
      sabarDrainMult: 1.32,
    };
  }
  const extra = Math.floor((distanceMeters - 4601) / 350);
  return {
    stage: 8 + extra,
    name: 'Legenda Jakarta',
    spawnIntervalMult: Math.max(0.56, 0.65 - extra * 0.022),
    maxOccupiedTop: 3,
    speedFactor: Math.min(1.4, 1.29 + extra * 0.028),
    soloBreakdownChance: Math.min(0.2, 0.17 + extra * 0.008),
    gridlockIntervalMin: Math.max(125, 145 - extra * 6),
    gridlockIntervalRange: 40,
    supirGilaEveryM: 350,
    supirGilaWarningSec: Math.max(1.05, 1.18 - extra * 0.03),
    supirGilaSpeedKmh: Math.min(228, 214 + extra * 4),
    sabarDrainMult: Math.min(1.5, 1.38 + extra * 0.035),
  };
}

export const TrafficGameCanvas: React.FC<TrafficGameCanvasProps> = ({
  profile,
  selectedMode,
  selectedStreet,
  isNightMode,
  activeChallenge,
  bgmTrack,
  onModeChange,
  onStreetChange,
  onToggleNightMode,
  onSelectCar,
  onUnlockCar,
  onUpgradeCar,
  onUpgradePowerUp,
  onRunComplete,
  onSubmitLeaderboard,
  onClearChallenge,
  onToggleSound,
  onToggleBgmTrack,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [garageTab, setGarageTab] = useState<'vehicles' | 'powerups' | 'missions'>('vehicles');

  // HUD mirror states (synced at ~15fps to avoid unnecessary React re-renders)
  const [hudStats, setHudStats] = useState({
    distanceMeters: 0,
    score: 0,
    speedKmh: 55,
    combo: 1,
    comboProgress: 0,
    nearMissCount: 0,
    gapManeuvers: 0,
    coinsRun: 0,
    sabar: 100,
    shieldHits: 0,
    gridlockAlert: false,
    stoppedBehindJam: false,
    openGapDir: null as 'left' | 'right' | 'both' | null,
    activePowerUp: null as 'police' | 'helicopter' | null,
    powerUpRemaining: 0,
    policeCharges: 1,
    heliCharges: 1,
    teleportCharges: 1,
    passedChallenge: false,
    difficultyStage: 1,
    difficultyLabel: 'Pemanasan',
    elapsedSec: 0,
  });

  const [lastRunSummary, setLastRunSummary] = useState<{
    distanceMeters: number;
    score: number;
    nearMissCount: number;
    gapManeuvers: number;
    maxCombo: number;
    coinsEarned: number;
    durationSec: number;
    teleportCount: number;
    shoutOut: string;
    unlockedRewards: string[];
  } | null>(null);

  const [submittingScore, setSubmittingScore] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    rank?: number;
    totalInMode?: number;
    error?: string;
  } | null>(null);

  const selectedCar: VehicleSpec =
    VEHICLES.find((v) => v.id === profile.selectedCarId) || VEHICLES[0];

  const streetSpec: StreetTrackSpec = getStreetSpec(selectedStreet);

  const carUpgrade = profile.carUpgrades[selectedCar.id] || {
    engine: 1,
    brakes: 1,
    handling: 1,
  };

  // Mutable simulation state inside ref for crisp 60fps loop
  const simRef = useRef({
    lane: 1,
    visualX: LANE_CENTERS[1],
    speedKmh: 55,
    distanceMeters: 0,
    roadOffset: 0,
    sceneryOffset: 0,
    billboardY: -120,
    nextBillboardAt: 220,
    billboardLabel: `${streetSpec.gantryLabel} · JAGA JARAK & NYALIP TIPIS!`,
    sabar: 100,
    combo: 1,
    maxCombo: 1,
    comboTimer: 0,
    nearMissCount: 0,
    gapManeuvers: 0,
    laneChanges: 0,
    coinsRun: 0,
    shieldHits: selectedCar.resistanceRating,
    invulnTimer: 0,
    activePowerUp: null as 'police' | 'helicopter' | null,
    powerUpTimer: 0,
    policeCharges: 1,
    heliCharges: 1,
    teleportCharges: 1,
    teleportCount: 0,
    elapsedSec: 0,
    playerShout: '',
    playerShoutTimer: 0,
    passedChallenge: false,
    gasPressed: false,
    brakePressed: false,
    brakeHoldSec: 0,
    wasOutOfControl: false,
    stressedShoutCooldown: 0,
    chaosPhase: 'oversteer' as 'heavy' | 'oversteer',
    chaosPhaseTimer: 0,
    chaosDriftOffset: 0,
    chaosLurchTimer: 0,
    chaosHornTimer: 0,
    pendingSteerDelta: 0 as -1 | 0 | 1,
    pendingSteerTimer: 0,
    playerYOffset: 0,
    gasFeedback: 0,
    exhaustTimer: 0,
    exhaustParticles: [] as ExhaustParticle[],
    // Severe Gridlock state (Traffic Jam mode)
    nextGridlockAt: 280,
    gridlockActive: false,
    gridlockReleaseTimer: 0,
    gridlockOpenLane: -1,
    pileUpTimer: 0,
    stoppedBehindJam: false,
    blockedAhead: false,
    leftGapOpen: false,
    rightGapOpen: false,
    // Distance-gated special events + strict 360-500m global cooldown
    nextGlobalSpecialAtM: 420,
    specialEventWasActive: false,
    warmupSupirGilaSpawned: false,
    nextPowerBotAt: 420,
    nextAmbulanceAt: 920,
    nextVvipAt: 2280,
    nextDamkarAt: 1850,
    nextMogokAt: 180,
    powerBotWarningLane: -1,
    powerBotWarningTimer: 0,
    ambulanceWarningLane: -1,
    ambulanceWarningTimer: 0,
    ambulanceFromAhead: false,
    vvipWarningTimer: 0,
    vvipLanes: [] as number[],
    vvipOpenLane: 0,
    vvipFromAhead: false,
    damkarWarningTimer: 0,
    damkarLanes: [] as number[],
    damkarStaggered: false,
    damkarCount: 2,
    damkarFromAhead: false,
    convoySpeeds: {} as Record<number, number>,
    powerBotsDodged: 0,
    hadShieldScrape: false,
    difficultyStage: 1,
    nextScoreMilestone: 1500,
    unlockedMilestonesThisRun: [] as number[],
    unlockedRewardLabels: [] as string[],
    spawnedPowerUpMilestones: [] as number[],
    bots: [] as BotCar[],
    zebraCrosses: [] as ZebraCrossItem[],
    coins: [] as CoinItem[],
    powerUpPickups: [] as PowerUpPickupItem[],
    banners: [] as FloatingBanner[],
    thanosFlashTimer: 0,
    nextId: 1,
    spawnTimer: 0.65,
    coinTimer: 1.0,
    hudSyncAcc: 0,
  });

  const resetSimulation = useCallback(() => {
    const startShield = selectedCar.resistanceRating;
    const baseSpeed =
      (selectedMode === 'speedway' ? 82 : selectedMode === 'wrong_way' ? 76 : 52) +
      Math.round(streetSpec.playerSpeedBonusKmh * 0.6);

    simRef.current = {
      lane: 1,
      visualX: LANE_CENTERS[1],
      speedKmh: baseSpeed,
      distanceMeters: 0,
      roadOffset: 0,
      sceneryOffset: 0,
      billboardY: -140,
      nextBillboardAt: 180,
      billboardLabel: activeChallenge
        ? `TARGET @${activeChallenge.playerHandle}: ${activeChallenge.targetMeters}m`
        : selectedMode === 'traffic_jam'
        ? `${streetSpec.gantryLabel} · SIAPKAN REM & CARI CELAH`
        : `${streetSpec.gantryLabel} · NYALIP TIPIS x5 COMBO`,
      sabar: 100,
      combo: 1,
      maxCombo: 1,
      comboTimer: 0,
      nearMissCount: 0,
      gapManeuvers: 0,
      laneChanges: 0,
      coinsRun: 0,
      shieldHits: startShield,
      invulnTimer: 1.0,
      activePowerUp: null,
      powerUpTimer: 0,
      policeCharges: 1,
      heliCharges: 1,
      teleportCharges: 1,
      teleportCount: 0,
      elapsedSec: 0,
      playerShout:
        selectedStreet === 'street_3'
          ? 'Masuk Tol JORR! Awas kontainer!'
          : selectedStreet === 'street_2'
          ? 'Gatot Subroto padat! Gas!'
          : 'Gasss Sudirman! Jangan telat!',
      playerShoutTimer: 1.8,
      passedChallenge: false,
      gasPressed: false,
      brakePressed: false,
      brakeHoldSec: 0,
      wasOutOfControl: false,
      stressedShoutCooldown: 0,
      chaosPhase: 'oversteer',
      chaosPhaseTimer: 0,
      chaosDriftOffset: 0,
      chaosLurchTimer: 0,
      chaosHornTimer: 0,
      pendingSteerDelta: 0,
      pendingSteerTimer: 0,
      playerYOffset: 0,
      gasFeedback: 0,
      exhaustTimer: 0,
      exhaustParticles: [],
      nextGridlockAt: Math.round(280 * streetSpec.gridlockIntervalMult),
      gridlockActive: false,
      gridlockReleaseTimer: 0,
      gridlockOpenLane: -1,
      pileUpTimer: 0,
      stoppedBehindJam: false,
      blockedAhead: false,
      leftGapOpen: false,
      rightGapOpen: false,
      nextGlobalSpecialAtM: 420,
      specialEventWasActive: false,
      warmupSupirGilaSpawned: false,
      nextPowerBotAt: 420,
      nextAmbulanceAt: 920,
      nextVvipAt: 2280,
      nextDamkarAt: 1850,
      nextMogokAt: Math.round(180 / streetSpec.soloBreakdownMult),
      powerBotWarningLane: -1,
      powerBotWarningTimer: 0,
      ambulanceWarningLane: -1,
      ambulanceWarningTimer: 0,
      ambulanceFromAhead: false,
      vvipWarningTimer: 0,
      vvipLanes: [],
      vvipOpenLane: 0,
      vvipFromAhead: false,
      damkarWarningTimer: 0,
      damkarLanes: [],
      damkarStaggered: false,
      damkarCount: 2,
      damkarFromAhead: false,
      convoySpeeds: {},
      powerBotsDodged: 0,
      hadShieldScrape: false,
      difficultyStage: 1,
      nextScoreMilestone: 1500,
      unlockedMilestonesThisRun: [],
      unlockedRewardLabels: [],
      spawnedPowerUpMilestones: [],
      bots: [],
      zebraCrosses: [],
      coins: [],
      powerUpPickups: [],
      banners: [],
      thanosFlashTimer: 0,
      nextId: 1,
      spawnTimer: 0.65,
      coinTimer: 1.0,
      hudSyncAcc: 0,
    };

    setHudStats({
      distanceMeters: 0,
      score: 0,
      speedKmh: baseSpeed,
      combo: 1,
      comboProgress: 0,
      nearMissCount: 0,
      gapManeuvers: 0,
      coinsRun: 0,
      sabar: 100,
      shieldHits: startShield,
      gridlockAlert: false,
      stoppedBehindJam: false,
      openGapDir: null,
      activePowerUp: null,
      powerUpRemaining: 0,
      policeCharges: 1,
      heliCharges: 1,
      teleportCharges: 1,
      passedChallenge: false,
      difficultyStage: 1,
      difficultyLabel: 'Pemanasan',
      elapsedSec: 0,
    });
    setLastRunSummary(null);
    setSubmitResult(null);
  }, [activeChallenge, selectedCar.resistanceRating, selectedMode, selectedStreet, streetSpec]);

  const startGame = useCallback(() => {
    resetSimulation();
    soundFx.setBgmIntense(false);
    soundFx.setAmbulanceSirenActive(false);
    soundFx.setVvipConvoyActive(false);
    soundFx.setDamkarSirenActive(false);
    soundFx.playHorn();
    setGameState('PLAYING');
  }, [resetSimulation]);

  const applyLaneShift = useCallback(
    (delta: -1 | 1, triggerOversteer = false) => {
      const sim = simRef.current;
      const nextLane = Math.max(0, Math.min(3, sim.lane + delta));
      if (nextLane !== sim.lane) {
        const wasStoppedOrBlocked =
          selectedMode === 'traffic_jam' && (sim.stoppedBehindJam || sim.blockedAhead);
        const targetGapOpen =
          (delta === -1 && sim.leftGapOpen) || (delta === 1 && sim.rightGapOpen);

        sim.lane = nextLane;
        sim.laneChanges += 1;

        if (wasStoppedOrBlocked && targetGapOpen) {
          sim.gapManeuvers += 1;
          sim.coinsRun += 35;
          sim.sabar = Math.min(100, sim.sabar + 12);
          sim.gridlockActive = false;
          sim.stoppedBehindJam = false;
          sim.speedKmh = Math.max(sim.speedKmh, 28);
          sim.banners.push({
            id: sim.nextId++,
            text: 'CELAH TERBUKA! +35',
            x: LANE_CENTERS[nextLane],
            y: PLAYER_Y + sim.playerYOffset - 64,
            color: '#10B981',
            ttl: 1.4,
          });
          soundFx.playNearMiss(3);
        } else {
          soundFx.playLaneShift();
        }
      }

      // In OUT OF CONTROL oversteer phase, pressing Left/Right can overshoot an extra half-lane
      if (triggerOversteer) {
        sim.chaosDriftOffset = delta * (36 + Math.random() * 12);
        if (Math.random() < 0.45) {
          soundFx.playFrustratedHorn();
        }
      }
    },
    [selectedMode]
  );

  const shiftLane = useCallback(
    (delta: -1 | 1) => {
      if (gameState !== 'PLAYING') return;
      const sim = simRef.current;
      if (sim.sabar <= 0) {
        if (sim.chaosPhase === 'heavy') {
          // Heavy/delayed steering response during OUT OF CONTROL heavy phase
          sim.pendingSteerDelta = delta;
          if (sim.pendingSteerTimer <= 0) {
            sim.pendingSteerTimer = 0.115;
          }
          return;
        }
        // Sudden oversteer / loss-of-control half-lane lurch
        const shouldOvershoot = Math.random() < 0.72;
        applyLaneShift(delta, shouldOvershoot);
        return;
      }
      applyLaneShift(delta, false);
    },
    [applyLaneShift, gameState]
  );

  const triggerPowerUp = useCallback(
    (id: 'police' | 'helicopter' | 'teleport') => {
      if (gameState !== 'PLAYING') return;
      const sim = simRef.current;
      const level = profile.powerUpLevels[id] || 1;
      const spec = POWER_UPS.find((p) => p.id === id);
      if (!spec) return;
      const powerVal = spec.baseValue + (level - 1) * spec.upgradeStep;

      if (id === 'police' && sim.policeCharges > 0) {
        sim.policeCharges -= 1;
        sim.activePowerUp = 'police';
        sim.powerUpTimer = powerVal;
        sim.playerShout = 'Minggir! Patwal lewat!';
        sim.playerShoutTimer = 2.0;
        // Clear current and adjacent lane normal bots right ahead (priority vehicles & Supir Gila remain active)
        const curPlayerY = PLAYER_Y + sim.playerYOffset;
        sim.bots = sim.bots.filter(
          (b) =>
            b.isPowerBot ||
            b.isAmbulance ||
            b.isVvip ||
            b.isDamkar ||
            Math.abs(b.lane - sim.lane) > 1 ||
            b.y > curPlayerY + 40
        );
        soundFx.playPowerUp();
        soundFx.playPatwalSiren();
      } else if (id === 'helicopter' && sim.heliCharges > 0) {
        sim.heliCharges -= 1;
        sim.activePowerUp = 'helicopter';
        sim.powerUpTimer = powerVal;
        sim.playerShout = 'Supermang angkat mobil gw!';
        sim.playerShoutTimer = 2.0;
        sim.banners.push({
          id: sim.nextId++,
          text: 'SUPERMANG AIRLIFT!',
          x: CANVAS_W / 2,
          y: PLAYER_Y - 72,
          color: '#38BDF8',
          ttl: 1.5,
        });
        soundFx.playPowerUp();
      } else if (id === 'teleport' && sim.teleportCharges > 0) {
        sim.teleportCharges -= 1;
        sim.teleportCount += 1;
        sim.invulnTimer = Math.max(sim.invulnTimer, powerVal);
        sim.spawnTimer = Math.max(sim.spawnTimer, powerVal * 0.78);
        sim.gridlockActive = false;
        sim.pileUpTimer = 0;
        sim.powerBotWarningLane = -1;
        sim.powerBotWarningTimer = 0;
        sim.ambulanceWarningLane = -1;
        sim.ambulanceWarningTimer = 0;
        sim.vvipWarningTimer = 0;
        sim.vvipLanes = [];
        sim.damkarWarningTimer = 0;
        sim.damkarLanes = [];
        sim.thanosFlashTimer = 0.85;

        const snapShouts = [
          'Lho kok ilang?!',
          'Astaga Thanos!',
          'I believe i can fly!',
          'Mamah!!!',
        ];
        // Fling all vehicles currently on/near the screen off the road so the street becomes empty
        for (const bot of sim.bots) {
          if (bot.wrecked) continue;
          const sideDir =
            bot.visualX < CANVAS_W / 2 - 8
              ? -1
              : bot.visualX > CANVAS_W / 2 + 8
              ? 1
              : Math.random() < 0.5
              ? -1
              : 1;
          bot.wrecked = true;
          bot.stalled = false;
          bot.nearMissed = true;
          const flingUp = Math.random() < 0.35;
          if (flingUp) {
            bot.vx = sideDir * (140 + Math.random() * 140);
            bot.vy = -580 - Math.random() * 140;
            bot.spinVel = sideDir * (8 + Math.random() * 6);
            bot.flyScale = 1.05;
            bot.flyScaleVel = 0.95;
          } else {
            bot.vx = sideDir * (480 + Math.random() * 140);
            bot.vy = -210 - Math.random() * 120;
            bot.spinVel = sideDir * (11 + Math.random() * 6);
            bot.flyScale = 1.0;
            bot.flyScaleVel = 0.25;
          }
          bot.shoutOut = snapShouts[Math.floor(Math.random() * snapShouts.length)];
          bot.shoutTimer = 1.6;
        }
        sim.playerShout = 'Jentik jari Thanos! Kosong!';
        sim.playerShoutTimer = 2.0;
        sim.banners.push({
          id: sim.nextId++,
          text: 'THANOS SNAP! JALAN KOSONG!',
          x: CANVAS_W / 2,
          y: PLAYER_Y - 76,
          color: '#C084FC',
          ttl: 1.7,
        });
        soundFx.playPowerUp();
        soundFx.playCrash();
      }
    },
    [gameState, profile.powerUpLevels]
  );

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key) &&
        document.activeElement?.tagName !== 'INPUT'
      ) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') shiftLane(-1);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') shiftLane(1);
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        simRef.current.gasPressed = true;
      }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        simRef.current.brakePressed = true;
      }
      if (e.key === '1') triggerPowerUp('police');
      if (e.key === '2') triggerPowerUp('helicopter');
      if (e.key === '3') triggerPowerUp('teleport');
      if (e.key === ' ') {
        if (gameState === 'PLAYING') setGameState('PAUSED');
        else if (gameState === 'PAUSED') setGameState('PLAYING');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        simRef.current.gasPressed = false;
      }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        simRef.current.brakePressed = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameState, shiftLane, triggerPowerUp]);

  // Sync BGM mode (Gran Turismo Lounge on Menu vs. Arcade/Synthwave during Gameplay)
  useEffect(() => {
    const inGameplay = gameState === 'PLAYING' || gameState === 'PAUSED';
    soundFx.setBgmMode(inGameplay ? 'gameplay' : 'menu');
    soundFx.setBgmDucked(gameState === 'PAUSED');
    if (gameState !== 'PLAYING') {
      soundFx.setBgmIntense(false);
    }
  }, [gameState]);

  useEffect(() => {
    return () => {
      soundFx.setBgmMode('menu');
      soundFx.setBgmDucked(false);
      soundFx.setBgmIntense(false);
      soundFx.setAmbulanceSirenActive(false);
    };
  }, []);

  // Main 60fps canvas loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const sim = simRef.current;

      if (gameState === 'PLAYING') {
        sim.elapsedSec += dt;
        const diff = getDifficultyStage(sim.distanceMeters);
        if (diff.stage > sim.difficultyStage) {
          sim.difficultyStage = diff.stage;
          sim.banners.push({
            id: sim.nextId++,
            text: `STAGE ${diff.stage} · ${diff.name.toUpperCase()}`,
            x: CANVAS_W / 2,
            y: PLAYER_Y - 135,
            color: '#F59E0B',
            ttl: 2.1,
          });
          soundFx.playMilestoneChime();
        }

        const pDim = PLAYER_DIMENSIONS[selectedCar.id] || { w: 46, h: 80 };
        const playerW = pDim.w * selectedCar.hitboxWidthRatio;
        const playerH = pDim.h * selectedCar.hitboxHeightRatio;
        const curPlayerY = PLAYER_Y + sim.playerYOffset;

        // Detect closest bot directly ahead in current lane (bumper-to-bumper distance)
        const frontBots = sim.bots
          .filter(
            (b) =>
              !b.wrecked &&
              b.lane === sim.lane &&
              b.y < curPlayerY &&
              curPlayerY - pDim.h / 2 - (b.y + b.height / 2) < 95
          )
          .sort((a, b) => b.y - a.y);
        const frontBot = frontBots[0] || null;
        const frontBumperGapPx = frontBot
          ? curPlayerY - pDim.h / 2 - (frontBot.y + frontBot.height / 2)
          : 999;
        sim.blockedAhead = Boolean(
          frontBot && frontBumperGapPx < 75 && frontBot.speedKmh < 10
        );

        // Detect open adjacent lanes for quick-thinking maneuvers (accounts for player & bot length)
        const isLaneClearForMerge = (checkLane: number) => {
          if (checkLane < 0 || checkLane > 3) return false;
          return !sim.bots.some(
            (b) =>
              !b.wrecked &&
              b.lane === checkLane &&
              b.y + b.height / 2 > curPlayerY - pDim.h / 2 - 44 &&
              b.y - b.height / 2 < curPlayerY + pDim.h / 2 + 12
          );
        };
        sim.leftGapOpen = isLaneClearForMerge(sim.lane - 1);
        sim.rightGapOpen = isLaneClearForMerge(sim.lane + 1);

        // Upgrade multipliers + gentle pace scaling across stages & street corridor
        const paceScale = Math.max(0.88, Math.min(1.12, 0.88 + (diff.speedFactor - 0.82) * 0.42));
        const maxSpeed =
          (selectedCar.baseMaxSpeedKmh +
            (carUpgrade.engine - 1) * 10 +
            streetSpec.playerSpeedBonusKmh +
            (selectedMode === 'speedway' ? 28 : selectedMode === 'wrong_way' ? 18 : 0)) *
          paceScale;
        const minSpeed = 0;
        const cruiseSpeed =
          selectedMode === 'speedway'
            ? maxSpeed * 0.72
            : selectedMode === 'wrong_way'
            ? maxSpeed * 0.7
            : maxSpeed * (selectedStreet === 'street_3' ? 0.64 : 0.56);

        // Safe stop behind stalled car: hold 0 km/h when stopped behind jam unless Gas pressed
        const holdingBehindJam =
          selectedMode === 'traffic_jam' &&
          sim.blockedAhead &&
          frontBumperGapPx >= 4 &&
          frontBumperGapPx <= 68 &&
          sim.speedKmh <= 3 &&
          !sim.gasPressed;

        sim.stoppedBehindJam = holdingBehindJam || (selectedMode === 'traffic_jam' && sim.speedKmh <= 1.5);

        if (sim.gasPressed) {
          sim.speedKmh = Math.min(
            maxSpeed,
            sim.speedKmh + 62 * selectedCar.accelRate * dt
          );
        } else if (sim.brakePressed) {
          sim.speedKmh = Math.max(
            minSpeed,
            sim.speedKmh - 115 * selectedCar.brakePower * (1 + (carUpgrade.brakes - 1) * 0.14) * dt
          );
        } else if (holdingBehindJam) {
          sim.speedKmh = 0;
        } else if (selectedMode === 'traffic_jam' && sim.blockedAhead && frontBot) {
          // Ease off slightly while approaching a jam, still requiring player to brake to 0!
          const targetFollow = Math.max(18, frontBot.speedKmh + 14);
          sim.speedKmh += (targetFollow - sim.speedKmh) * 0.9 * dt;
        } else {
          const diff = cruiseSpeed - sim.speedKmh;
          sim.speedKmh += diff * 1.45 * dt;
        }

        // Sightline-safe Gas acceleration feedback: subtle 10%-12% lower-zone forward shift (-26px from 458 -> 432)
        const isAccelerating = sim.gasPressed && !sim.brakePressed && sim.speedKmh > 10;
        const targetYOffset = isAccelerating
          ? -26
          : sim.brakePressed && sim.speedKmh > 5
          ? 7
          : 0;
        sim.playerYOffset += (targetYOffset - sim.playerYOffset) * Math.min(1, 6.8 * dt);
        const playerY = PLAYER_Y + sim.playerYOffset;
        sim.gasFeedback +=
          ((isAccelerating ? 1 : 0) - sim.gasFeedback) *
          Math.min(1, (isAccelerating ? 6.5 : 4.2) * dt);

        // Emit subtle exhaust puffs while accelerating (unless lifted by Supermang)
        sim.exhaustTimer -= dt;
        if (isAccelerating && sim.activePowerUp !== 'helicopter' && sim.exhaustTimer <= 0) {
          sim.exhaustTimer = 0.042;
          const tailY = playerY + pDim.h / 2 - 1;
          const pipeOffsets =
            selectedCar.id === 'car_7'
              ? [-2.5, 2.5]
              : selectedCar.id === 'car_8' || selectedCar.id === 'car_5' || selectedCar.id === 'car_6'
              ? [-pDim.w * 0.28, pDim.w * 0.28]
              : [pDim.w * 0.26];
          for (const pxOff of pipeOffsets) {
            sim.exhaustParticles.push({
              x: sim.visualX + pxOff + (Math.random() - 0.5) * 2,
              y: tailY,
              vx: (Math.random() - 0.5) * 14,
              vy: 85 + sim.speedKmh * 1.35 + Math.random() * 25,
              r: 2.2 + Math.random() * 1.2,
              life: 0,
              maxLife: 0.28 + Math.random() * 0.14,
            });
          }
        }
        sim.exhaustParticles = sim.exhaustParticles
          .map((ep) => ({
            ...ep,
            x: ep.x + ep.vx * dt,
            y: ep.y + ep.vy * dt,
            r: ep.r + 12 * dt,
            life: ep.life + dt,
          }))
          .filter((ep) => ep.life < ep.maxLife);

        // OUT OF CONTROL (Sabar 0%) alternating heavy/delayed vs oversteer lurch steering
        if (sim.sabar <= 0) {
          sim.chaosPhaseTimer -= dt;
          if (sim.chaosPhaseTimer <= 0) {
            sim.chaosPhase = sim.chaosPhase === 'heavy' ? 'oversteer' : 'heavy';
            sim.chaosPhaseTimer = 1.05 + Math.random() * 0.65;
          }
          if (sim.pendingSteerDelta !== 0) {
            sim.pendingSteerTimer -= dt;
            if (sim.pendingSteerTimer <= 0) {
              const d = sim.pendingSteerDelta;
              sim.pendingSteerDelta = 0;
              sim.pendingSteerTimer = 0;
              applyLaneShift(d, false);
            }
          }
          sim.chaosLurchTimer -= dt;
          if (sim.chaosLurchTimer <= 0) {
            sim.chaosLurchTimer = 0.85 + Math.random() * 0.75;
            const lurchDir = Math.random() < 0.5 ? -1 : 1;
            sim.chaosDriftOffset = Math.max(
              -46,
              Math.min(46, sim.chaosDriftOffset + lurchDir * (20 + Math.random() * 16))
            );
          }
          sim.chaosHornTimer -= dt;
          if (sim.chaosHornTimer <= 0) {
            sim.chaosHornTimer = 2.9 + Math.random() * 1.1;
            soundFx.playFrustratedHorn();
          }
        } else {
          sim.pendingSteerDelta = 0;
          sim.pendingSteerTimer = 0;
        }

        // Smooth lane X interpolation with Sabar handling tiers (<=10% sluggish, 0% erratic)
        const baseLaneLerp =
          (1000 / Math.max(85, selectedCar.laneSwitchMs - (carUpgrade.handling - 1) * 18)) * 1.3;
        const steeringResponsivenessMult =
          sim.sabar <= 0
            ? sim.chaosPhase === 'heavy'
              ? 0.52
              : 1.38
            : sim.sabar <= 10
            ? 0.65
            : 1.0;
        const laneLerpSpeed = baseLaneLerp * steeringResponsivenessMult;
        sim.chaosDriftOffset *= Math.exp(-(sim.sabar <= 0 ? 3.1 : 8.5) * dt);
        const targetX = Math.max(
          54,
          Math.min(CANVAS_W - 54, LANE_CENTERS[sim.lane] + sim.chaosDriftOffset)
        );
        sim.visualX += (targetX - sim.visualX) * Math.min(1, laneLerpSpeed * dt);

        // Distance & road scrolling (accumulate smoothly without modulo dash jumps)
        const metersPerSec = (sim.speedKmh * 1000) / 3600;
        const prevMeters = sim.distanceMeters;
        sim.distanceMeters += metersPerSec * dt * 1.25;
        const pxSpeed = metersPerSec * 12;
        sim.roadOffset = (sim.roadOffset + pxSpeed * dt) % 9600;
        sim.sceneryOffset = (sim.sceneryOffset + pxSpeed * dt) % 9600;

        // Distance milestone rewards check
        for (const reward of DISTANCE_REWARDS) {
          if (
            sim.distanceMeters >= reward.distanceMeters &&
            !sim.unlockedMilestonesThisRun.includes(reward.distanceMeters)
          ) {
            sim.unlockedMilestonesThisRun.push(reward.distanceMeters);
            sim.coinsRun += reward.bonusCoins;
            if (!profile.claimedDistanceRewards.includes(reward.distanceMeters)) {
              sim.unlockedRewardLabels.push(reward.title);
            }
            sim.banners.push({
              id: sim.nextId++,
              text: `${reward.distanceMeters}m REWARD! +${reward.bonusCoins}`,
              x: CANVAS_W / 2,
              y: PLAYER_Y - 108,
              color: '#F59E0B',
              ttl: 2.2,
            });
            soundFx.playMilestoneChime();
          }
        }

        // Score milestone celebratory chime check
        const liveScore = computeRunScore(
          Math.round(sim.distanceMeters),
          sim.nearMissCount,
          sim.maxCombo,
          sim.gapManeuvers,
          selectedMode
        );
        if (liveScore >= sim.nextScoreMilestone) {
          const hitMilestone = sim.nextScoreMilestone;
          sim.nextScoreMilestone += 2500;
          sim.banners.push({
            id: sim.nextId++,
            text: `MILESTONE ${hitMilestone.toLocaleString()} PTS!`,
            x: CANVAS_W / 2,
            y: PLAYER_Y - 122,
            color: '#38BDF8',
            ttl: 2.0,
          });
          soundFx.playMilestoneChime();
        }

        // Check ghost challenge crossing
        if (
          activeChallenge &&
          !sim.passedChallenge &&
          prevMeters < activeChallenge.targetMeters &&
          sim.distanceMeters >= activeChallenge.targetMeters
        ) {
          sim.passedChallenge = true;
          sim.coinsRun += 120;
          sim.banners.push({
            id: sim.nextId++,
            text: `SALIP @${activeChallenge.playerHandle}! +120`,
            x: CANVAS_W / 2,
            y: PLAYER_Y - 90,
            color: '#10B981',
            ttl: 2.2,
          });
          soundFx.playNearMiss(5);
        }

        // Overhead billboard trigger
        if (sim.distanceMeters >= sim.nextBillboardAt) {
          sim.billboardY = -50;
          sim.nextBillboardAt += 320;
          const activeMission = REVISED_MISSIONS.find(
            (m) => m.mode === selectedMode && !profile.completedMissionIds.includes(m.id)
          );
          sim.billboardLabel = activeChallenge
            ? `BEAT @${activeChallenge.playerHandle} · ${activeChallenge.targetMeters}m`
            : activeMission
            ? `MISSION: ${activeMission.title}`
            : `${streetSpec.gantryLabel} · COMBO x${sim.combo}`;
        }
        if (sim.billboardY > -150 && sim.billboardY < CANVAS_H + 60) {
          sim.billboardY += pxSpeed * dt;
        }

        // Combo & Sabar decay / recovery
        if (sim.comboTimer > 0) {
          sim.comboTimer -= dt;
          if (sim.comboTimer <= 0) {
            sim.combo = 1;
          }
        }
        if (sim.brakePressed) {
          sim.brakeHoldSec += dt;
        } else {
          sim.brakeHoldSec = 0;
        }
        if (sim.stressedShoutCooldown > 0) {
          sim.stressedShoutCooldown -= dt;
        }

        const stuckBehindTraffic = Boolean(
          frontBot &&
            frontBumperGapPx < 92 &&
            sim.speedKmh < Math.max(36, cruiseSpeed * 0.55)
        );
        const brakingTooLong = sim.brakePressed && sim.brakeHoldSec >= 0.65;

        if (
          sim.speedKmh <= 5 &&
          (selectedMode === 'traffic_jam' || stuckBehindTraffic || brakingTooLong)
        ) {
          sim.sabar = Math.max(0, sim.sabar - 9.5 * diff.sabarDrainMult * dt);
        } else if (brakingTooLong) {
          sim.sabar = Math.max(0, sim.sabar - 7.5 * diff.sabarDrainMult * dt);
        } else if (
          (selectedMode === 'traffic_jam' && sim.speedKmh < 40) ||
          stuckBehindTraffic
        ) {
          sim.sabar = Math.max(0, sim.sabar - 5.2 * diff.sabarDrainMult * dt);
        } else if (sim.sabar > 0) {
          // Gentle passive recovery only above 0% (0% OUT OF CONTROL requires Near-Miss / Rp Coin!)
          sim.sabar = Math.min(100, sim.sabar + 1.8 * dt);
        }

        // Dynamic intense BGM shift at Sabar <= 25%, returning smoothly when > 25%
        soundFx.setBgmIntense(sim.sabar <= 25);

        // Tier speech bubbles & 0% OUT OF CONTROL transition
        if (sim.sabar <= 0 && !sim.wasOutOfControl) {
          sim.wasOutOfControl = true;
          sim.chaosPhase = 'oversteer';
          sim.chaosPhaseTimer = 1.1;
          sim.chaosLurchTimer = 0.55;
          sim.chaosHornTimer = 2.8;
          sim.chaosDriftOffset = (Math.random() < 0.5 ? -1 : 1) * 30;
          sim.playerShout = EMOSI_SHOUTS[Math.floor(Math.random() * EMOSI_SHOUTS.length)];
          sim.playerShoutTimer = 2.4;
          soundFx.playFrustratedHorn();
        } else if (sim.sabar > 0 && sim.wasOutOfControl) {
          sim.wasOutOfControl = false;
          sim.banners.push({
            id: sim.nextId++,
            text: 'KONTROL PULIH!',
            x: sim.visualX,
            y: playerY - 72,
            color: '#34D399',
            ttl: 1.2,
          });
        } else if (
          sim.sabar > 0 &&
          sim.sabar <= 10 &&
          sim.playerShoutTimer <= 0 &&
          sim.stressedShoutCooldown <= 0
        ) {
          sim.playerShout =
            STRESSED_SHOUTS[Math.floor(Math.random() * STRESSED_SHOUTS.length)];
          sim.playerShoutTimer = 2.0;
          sim.stressedShoutCooldown = 3.2;
          soundFx.playHorn('player');
        } else if (
          sim.sabar > 10 &&
          sim.sabar <= 25 &&
          sim.playerShoutTimer <= 0 &&
          sim.stressedShoutCooldown <= 0
        ) {
          const pool = DRIVER_SHOUTOUTS.stuck;
          sim.playerShout = pool[Math.floor(Math.random() * pool.length)];
          sim.playerShoutTimer = 2.0;
          sim.stressedShoutCooldown = 4.2;
          soundFx.playHorn('player');
        }

        // Timers
        if (sim.invulnTimer > 0) sim.invulnTimer -= dt;
        if (sim.playerShoutTimer > 0) sim.playerShoutTimer -= dt;
        if (sim.thanosFlashTimer > 0) sim.thanosFlashTimer = Math.max(0, sim.thanosFlashTimer - dt);
        if (sim.powerUpTimer > 0) {
          sim.powerUpTimer -= dt;
          if (sim.powerUpTimer <= 0) {
            sim.activePowerUp = null;
          }
        }

        const specialWarningActive =
          sim.powerBotWarningTimer > 0 ||
          sim.ambulanceWarningTimer > 0 ||
          sim.vvipWarningTimer > 0 ||
          sim.damkarWarningTimer > 0;
        const specialUnitOnRoad = sim.bots.some(
          (b) => !b.wrecked && (b.isPowerBot || b.isAmbulance || b.isVvip || b.isDamkar)
        );
        const anySpecialActive = specialWarningActive || specialUnitOnRoad;

        // Enforce strict global 360m-500m cooldown after ANY special vehicle/convoy clears the road
        if (sim.specialEventWasActive && !anySpecialActive) {
          sim.nextGlobalSpecialAtM = Math.max(
            sim.nextGlobalSpecialAtM,
            sim.distanceMeters + 360 + Math.random() * 140
          );
        }
        sim.specialEventWasActive = anySpecialActive;

        const canTriggerSpecialEvent =
          !anySpecialActive && sim.distanceMeters >= sim.nextGlobalSpecialAtM;

        // 1) Priority Event Lv.3+ (1,800m+): Iring-iringan Pejabat (VVIP Escort Convoy — 4 cars in 3-lane wedge)
        let specialTriggeredThisFrame = false;
        if (
          canTriggerSpecialEvent &&
          sim.distanceMeters >= 1800 &&
          sim.distanceMeters >= sim.nextVvipAt
        ) {
          specialTriggeredThisFrame = true;
          sim.nextGlobalSpecialAtM = sim.distanceMeters + 420;
          sim.nextVvipAt = sim.distanceMeters + 1050 + Math.random() * 320;
          const openLeft = Math.random() < 0.5;
          sim.vvipOpenLane = openLeft ? 0 : 3;
          sim.vvipLanes = openLeft ? [1, 2, 3] : [0, 1, 2];
          sim.vvipFromAhead = selectedMode === 'wrong_way';
          sim.vvipWarningTimer = 2.35;
          sim.banners.push({
            id: sim.nextId++,
            text: 'IRING-IRINGAN PEJABAT! LEWAT JALUR TEPI!',
            x: CANVAS_W / 2,
            y: PLAYER_Y - 125,
            color: '#38BDF8',
            ttl: 2.35,
          });
          soundFx.playVvipPatwalChirp();
        }

        if (sim.vvipWarningTimer > 0) {
          sim.vvipWarningTimer -= dt;
          if (sim.vvipWarningTimer <= 0 && sim.vvipLanes.length === 3) {
            const centerLane = sim.vvipOpenLane === 0 ? 2 : 1;
            const fromAhead = sim.vvipFromAhead;
            const dirSign = fromAhead ? -1 : 1;
            const yBase = fromAhead ? -135 : CANVAS_H + 150;
            const convoySpeed = fromAhead
              ? -105
              : Math.max(
                  selectedMode === 'speedway' ? 142 : 124,
                  Math.round(sim.speedKmh + 26)
                );
            const convoyId = sim.nextId++;
            sim.convoySpeeds[convoyId] = convoySpeed;

            const formation: Array<{
              lane: number;
              y: number;
              width: number;
              height: number;
              color: string;
              vehicleKind: 'vvip_patwal' | 'vvip_sedan';
              vvipRole: 'patwal' | 'vip';
            }> = [
              {
                lane: centerLane,
                y: yBase - dirSign * 108,
                width: 46,
                height: 78,
                color: '#F8FAFC',
                vehicleKind: 'vvip_patwal',
                vvipRole: 'patwal',
              },
              {
                lane: centerLane - 1,
                y: yBase - dirSign * 14,
                width: 46,
                height: 78,
                color: '#F8FAFC',
                vehicleKind: 'vvip_patwal',
                vvipRole: 'patwal',
              },
              {
                lane: centerLane + 1,
                y: yBase - dirSign * 14,
                width: 46,
                height: 78,
                color: '#F8FAFC',
                vehicleKind: 'vvip_patwal',
                vvipRole: 'patwal',
              },
              {
                lane: centerLane,
                y: yBase + dirSign * 6,
                width: 48,
                height: 88,
                color: '#090D16',
                vehicleKind: 'vvip_sedan',
                vvipRole: 'vip',
              },
            ];

            // Ensure clean formation spawn slots by clearing overlapping NPC bots in those slots
            sim.bots = sim.bots.filter(
              (other) =>
                other.wrecked ||
                !formation.some(
                  (slot) =>
                    slot.lane === other.lane &&
                    Math.abs(slot.y - other.y) < slot.height / 2 + other.height / 2 + 28
                )
            );

            for (const slot of formation) {
              sim.bots.push({
                id: sim.nextId++,
                lane: slot.lane,
                visualX: LANE_CENTERS[slot.lane],
                y: slot.y,
                speedKmh: convoySpeed,
                targetSpeedKmh: convoySpeed,
                convoySpeed,
                vehicleKind: slot.vehicleKind,
                stalled: false,
                isVvip: true,
                vvipRole: slot.vvipRole,
                convoyId,
                laneCooldown: 99,
                width: slot.width,
                height: slot.height,
                color: slot.color,
                nearMissed: false,
              });
            }
            sim.vvipLanes = [];
            soundFx.playVvipPatwalChirp();
          }
        }

        // 2) Priority Event Lv.3+ (1,800m+): Pemadam Kebakaran (2 to 3 Heavy Red Fire Engines)
        if (
          canTriggerSpecialEvent &&
          !specialTriggeredThisFrame &&
          sim.distanceMeters >= 1800 &&
          sim.distanceMeters >= sim.nextDamkarAt
        ) {
          specialTriggeredThisFrame = true;
          sim.nextGlobalSpecialAtM = sim.distanceMeters + 420;
          sim.nextDamkarAt = sim.distanceMeters + 860 + Math.random() * 280;
          const count = Math.random() < 0.5 ? 2 : 3;
          const staggered = Math.random() < 0.55;
          const singleLane = Math.random() < 0.5 ? 1 : 2;
          sim.damkarCount = count;
          sim.damkarStaggered = staggered;
          sim.damkarLanes = staggered ? [1, 2] : [singleLane];
          sim.damkarFromAhead = selectedMode === 'wrong_way';
          sim.damkarWarningTimer = 2.15;
          sim.banners.push({
            id: sim.nextId++,
            text: 'DARURAT DAMKAR! BERI JALAN!',
            x: CANVAS_W / 2,
            y: PLAYER_Y - 125,
            color: '#EF4444',
            ttl: 2.15,
          });
          soundFx.playDamkarAirHornTetot();
        }

        if (sim.damkarWarningTimer > 0) {
          sim.damkarWarningTimer -= dt;
          if (sim.damkarWarningTimer <= 0 && sim.damkarLanes.length > 0) {
            const fromAhead = sim.damkarFromAhead;
            const dirSign = fromAhead ? -1 : 1;
            const yBase = fromAhead ? -110 : CANVAS_H + 115;
            const spacing = sim.damkarStaggered ? 128 : 168;
            const damkarSpeed = fromAhead
              ? -112
              : Math.max(
                  selectedMode === 'speedway' ? 156 : 138,
                  Math.round(sim.speedKmh + 30)
                );
            const convoyId = sim.nextId++;
            sim.convoySpeeds[convoyId] = damkarSpeed;

            const damkarSlots: Array<{ lane: number; y: number; shout?: string }> = [];
            for (let i = 0; i < sim.damkarCount; i += 1) {
              const tLane = sim.damkarStaggered ? sim.damkarLanes[i % 2] : sim.damkarLanes[0];
              const ty = yBase + dirSign * (i * spacing);
              const showShout = i === 0 || (sim.damkarCount === 3 && i === 2);
              const shout = showShout
                ? DRIVER_SHOUTOUTS.damkarSelf[i % DRIVER_SHOUTOUTS.damkarSelf.length]
                : undefined;
              damkarSlots.push({ lane: tLane, y: ty, shout });
            }

            sim.bots = sim.bots.filter(
              (other) =>
                other.wrecked ||
                !damkarSlots.some(
                  (slot) =>
                    slot.lane === other.lane &&
                    Math.abs(slot.y - other.y) < 63 + other.height / 2 + 28
                )
            );

            for (const slot of damkarSlots) {
              sim.bots.push({
                id: sim.nextId++,
                lane: slot.lane,
                visualX: LANE_CENTERS[slot.lane],
                y: slot.y,
                speedKmh: damkarSpeed,
                targetSpeedKmh: damkarSpeed,
                convoySpeed: damkarSpeed,
                vehicleKind: 'damkar',
                stalled: false,
                isDamkar: true,
                convoyId,
                laneCooldown: 99,
                width: 58,
                height: 126,
                color: '#DC2626',
                nearMissed: false,
                shoutOut: slot.shout,
                shoutTimer: slot.shout ? 4.2 : 0,
              });
            }
            sim.damkarLanes = [];
            soundFx.playDamkarAirHornTetot();
          }
        }

        // 3) Priority Event Lv.2+ (800m+): Rare Emergency Ambulance
        if (
          canTriggerSpecialEvent &&
          !specialTriggeredThisFrame &&
          sim.distanceMeters >= 850 &&
          sim.distanceMeters >= sim.nextAmbulanceAt
        ) {
          specialTriggeredThisFrame = true;
          sim.nextGlobalSpecialAtM = sim.distanceMeters + 400;
          sim.nextAmbulanceAt =
            sim.distanceMeters + Math.max(480, 660 - diff.stage * 20) + Math.random() * 160;
          const ambLane = Math.random() < 0.5 ? 1 : 2;
          sim.ambulanceWarningLane = ambLane;
          sim.ambulanceWarningTimer = 1.9;
          sim.ambulanceFromAhead = selectedMode === 'wrong_way';
          sim.banners.push({
            id: sim.nextId++,
            text: 'AMBULANS DARURAT! BERI JALAN!',
            x: CANVAS_W / 2,
            y: PLAYER_Y - 125,
            color: '#EF4444',
            ttl: 2.0,
          });
        }

        if (sim.ambulanceWarningTimer > 0) {
          sim.ambulanceWarningTimer -= dt;
          if (sim.ambulanceWarningTimer <= 0 && sim.ambulanceWarningLane >= 0) {
            const aLane = sim.ambulanceWarningLane;
            const fromAhead = sim.ambulanceFromAhead;
            sim.ambulanceWarningLane = -1;
            const ambSpeed = fromAhead
              ? -115
              : Math.max(
                  selectedMode === 'speedway' ? 168 : 152,
                  Math.round(sim.speedKmh + 34)
                );
            sim.bots.push({
              id: sim.nextId++,
              lane: aLane,
              visualX: LANE_CENTERS[aLane],
              y: fromAhead ? -90 : CANVAS_H + 90,
              speedKmh: ambSpeed,
              targetSpeedKmh: ambSpeed,
              stalled: false,
              isAmbulance: true,
              laneCooldown: 0.35,
              width: 50,
              height: 92,
              color: '#FFFFFF',
              nearMissed: false,
            });
          }
        }

        // 4) Supir Gila: At most 1 single Supir Gila in 0-800m (after 400m); occasional at 800m+
        const supirGilaAllowedInWarmup =
          sim.distanceMeters >= 400 &&
          (sim.distanceMeters >= 800 || !sim.warmupSupirGilaSpawned);
        if (
          canTriggerSpecialEvent &&
          !specialTriggeredThisFrame &&
          supirGilaAllowedInWarmup &&
          sim.distanceMeters >= sim.nextPowerBotAt
        ) {
          sim.nextGlobalSpecialAtM = sim.distanceMeters + 400;
          if (sim.distanceMeters < 800) {
            sim.warmupSupirGilaSpawned = true;
            sim.nextPowerBotAt = Math.max(920, sim.distanceMeters + 460);
          } else {
            sim.nextPowerBotAt =
              sim.distanceMeters + Math.max(380, diff.supirGilaEveryM) + Math.random() * 140;
          }
          const warnLane = Math.floor(Math.random() * 4);
          sim.powerBotWarningLane = warnLane;
          sim.powerBotWarningTimer = diff.supirGilaWarningSec;
          sim.banners.push({
            id: sim.nextId++,
            text: 'AWAS! SUV STROBO BIRU DARI BELAKANG!',
            x: CANVAS_W / 2,
            y: PLAYER_Y - 125,
            color: '#38BDF8',
            ttl: diff.supirGilaWarningSec,
          });
          soundFx.playSupirGilaTetot();
        }

        if (sim.powerBotWarningTimer > 0) {
          sim.powerBotWarningTimer -= dt;
          if (sim.powerBotWarningTimer <= 0 && sim.powerBotWarningLane >= 0) {
            const pLane = sim.powerBotWarningLane;
            sim.powerBotWarningLane = -1;
            sim.bots.push({
              id: sim.nextId++,
              lane: pLane,
              visualX: LANE_CENTERS[pLane],
              y: CANVAS_H + 80,
              speedKmh: diff.supirGilaSpeedKmh,
              targetSpeedKmh: diff.supirGilaSpeedKmh,
              stalled: false,
              isPowerBot: true,
              laneCooldown: 0.25,
              width: 52,
              height: 90,
              color: '#0F172A',
              nearMissed: false,
              shoutOut:
                DRIVER_SHOUTOUTS.supirGila[
                  Math.floor(Math.random() * DRIVER_SHOUTOUTS.supirGila.length)
                ],
              shoutTimer: 2.0,
            });
            soundFx.playSupirGilaTetot();
          }
        }

        // Severe Gridlock wave trigger & gap opening in Traffic Jam mode (max 3.0s stop)
        if (
          selectedMode === 'traffic_jam' &&
          !sim.gridlockActive &&
          sim.activePowerUp === null &&
          sim.distanceMeters >= sim.nextGridlockAt
        ) {
          sim.gridlockActive = true;
          sim.nextGridlockAt =
            sim.distanceMeters +
            (diff.gridlockIntervalMin + Math.random() * diff.gridlockIntervalRange) *
              streetSpec.gridlockIntervalMult;
          sim.gridlockReleaseTimer =
            diff.stage === 1
              ? 1.8 + Math.random() * 0.8
              : 2.0 + Math.random() * 0.85;
          const adjChoices = [sim.lane - 1, sim.lane + 1].filter((l) => l >= 0 && l <= 3);
          sim.gridlockOpenLane = adjChoices[Math.floor(Math.random() * adjChoices.length)];

          // Spawn a multi-row stalled pile-up ahead (accumulation of vehicles waiting at a zebra cross)
          let pileUpSpawned = 0;
          let frontRowMinY = 0;
          for (let row = 0; row < 2; row++) {
            for (let laneIdx = 0; laneIdx < 4; laneIdx++) {
              const spawnY = -158 + row * 102 - (laneIdx % 2) * 18;
              const hasNearby = sim.bots.some(
                (b) => !b.wrecked && b.lane === laneIdx && Math.abs(b.y - spawnY) < 98
              );
              if (!hasNearby) {
                pileUpSpawned += 1;
                if (row === 0 && spawnY < frontRowMinY) {
                  frontRowMinY = spawnY;
                }
                const isFrontShowcase = row === 1 && laneIdx === sim.lane;
                const arch = pickStreetBotArchetype(streetSpec, true);
                sim.bots.push({
                  id: sim.nextId++,
                  lane: laneIdx,
                  visualX: LANE_CENTERS[laneIdx],
                  y: spawnY,
                  speedKmh: 0,
                  targetSpeedKmh: 0,
                  vehicleKind: arch.vehicleKind,
                  trailerColor: arch.trailerColor,
                  stalled: true,
                  isMogok: false,
                  stoppedSeconds: 0,
                  laneCooldown: 1.5,
                  width: arch.width,
                  height: arch.height,
                  color: arch.color,
                  nearMissed: false,
                  shoutOut: isFrontShowcase ? 'Macet total!' : undefined,
                  shoutTimer: isFrontShowcase ? 2.2 : 0,
                });
              }
            }
          }
          if (pileUpSpawned >= 4) {
            // Paint a Zebra Cross directly ahead of the piled-up vehicle queue
            const zebraY = (frontRowMinY || -145) - 62;
            if (!sim.zebraCrosses.some((z) => Math.abs(z.y - zebraY) < 180)) {
              sim.zebraCrosses.push({ id: sim.nextId++, y: zebraY });
            }
            soundFx.playHorn('bot');
            sim.banners.push({
              id: sim.nextId++,
              text: 'ZEBRA CROSS · MACET TOTAL! REM',
              x: CANVAS_W / 2,
              y: 120,
              color: '#F87171',
              ttl: 2.0,
            });
          } else {
            sim.gridlockActive = false;
          }
        }

        // Count down severe gridlock as soon as pile-up is visible or player is blocked (max 3s)
        if (sim.gridlockActive) {
          const jamVisible = sim.bots.some(
            (b) => !b.wrecked && b.stalled && !b.isMogok && b.y > -45 && b.y < CANVAS_H
          );
          if (jamVisible || sim.stoppedBehindJam || sim.blockedAhead) {
            sim.gridlockReleaseTimer -= dt;
          }
          if (sim.gridlockReleaseTimer <= 0) {
            const openLane =
              sim.gridlockOpenLane >= 0 && sim.gridlockOpenLane !== sim.lane
                ? sim.gridlockOpenLane
                : sim.lane === 0
                ? 1
                : sim.lane - 1;
            for (const b of sim.bots) {
              if (!b.wrecked && !b.isPowerBot && !b.isMogok && b.lane === openLane) {
                b.stalled = false;
                b.stoppedSeconds = 0;
                b.targetSpeedKmh = 38 + Math.random() * 10;
                b.speedKmh = Math.max(b.speedKmh, 20);
              }
            }
            sim.gridlockActive = false;
            sim.pileUpTimer = 0;
          }
        }

        // Spawn regular bot traffic scaled by distance bracket & street corridor composition
        sim.spawnTimer -= dt;
        const baseSpawnInterval =
          selectedMode === 'traffic_jam'
            ? 0.62
            : selectedMode === 'speedway'
            ? 0.48
            : 0.44;
        const spawnInterval =
          baseSpawnInterval * diff.spawnIntervalMult * streetSpec.spawnIntervalMult;
        if (sim.spawnTimer <= 0 && (!sim.stoppedBehindJam || selectedMode !== 'traffic_jam')) {
          sim.spawnTimer = spawnInterval * (0.78 + Math.random() * 0.44);
          const occupiedTop = new Set(
            sim.bots.filter((b) => b.y < 85).map((b) => b.lane)
          );
          if (occupiedTop.size < diff.maxOccupiedTop) {
            const freeLanes = [0, 1, 2, 3].filter((l) => !occupiedTop.has(l));
            const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
            const arch = pickStreetBotArchetype(streetSpec, false);
            const spawnY = -45 - arch.height / 2;
            const overlapsSameLane = sim.bots.some(
              (b) =>
                b.lane === lane &&
                Math.abs(b.y - spawnY) < b.height / 2 + arch.height / 2 + 32
            );
            if (
              !overlapsSameLane &&
              !(sim.activePowerUp === 'police' && Math.abs(lane - sim.lane) <= 1)
            ) {
              const baseBotSpeed =
                selectedMode === 'traffic_jam'
                  ? 18 + Math.random() * 24
                  : selectedMode === 'speedway'
                  ? 48 + Math.random() * 34
                  : -(34 + Math.random() * 28);
              const botSpeed =
                baseBotSpeed *
                diff.speedFactor *
                streetSpec.speedFactor *
                arch.speedMult;
              const guaranteedMogokDue =
                selectedMode !== 'wrong_way' &&
                !sim.gridlockActive &&
                sim.distanceMeters >= sim.nextMogokAt;
              const canBreakDownSolo =
                selectedMode !== 'wrong_way' &&
                !sim.gridlockActive &&
                arch.vehicleKind !== 'container' &&
                (guaranteedMogokDue ||
                  Math.random() < diff.soloBreakdownChance * streetSpec.soloBreakdownMult);
              if (canBreakDownSolo) {
                sim.nextMogokAt =
                  Math.max(sim.nextMogokAt, sim.distanceMeters) +
                  (190 + Math.random() * 85) / streetSpec.soloBreakdownMult;
              }
              sim.bots.push({
                id: sim.nextId++,
                lane,
                visualX: LANE_CENTERS[lane],
                y: spawnY,
                speedKmh: botSpeed,
                targetSpeedKmh: botSpeed,
                vehicleKind: arch.vehicleKind,
                trailerColor: arch.trailerColor,
                stalled: false,
                willBreakDownY: canBreakDownSolo ? 65 + Math.random() * 80 : undefined,
                laneCooldown: arch.laneCooldown,
                width: arch.width,
                height: arch.height,
                color: arch.color,
                nearMissed: false,
              });
            }
          }
        }

        // Spawn coins
        sim.coinTimer -= dt;
        if (sim.coinTimer <= 0 && sim.speedKmh > 10) {
          sim.coinTimer = 1.45;
          const lane = Math.floor(Math.random() * 4);
          sim.coins.push({
            id: sim.nextId++,
            lane,
            y: -30,
            collected: false,
          });
        }

        // Update coins
        for (const coin of sim.coins) {
          coin.y += pxSpeed * dt * 0.85;
          if (!coin.collected) {
            const cx = LANE_CENTERS[coin.lane];
            if (
              Math.abs(cx - sim.visualX) < 34 &&
              Math.abs(coin.y - playerY) < 42
            ) {
              coin.collected = true;
              const mult = selectedMode === 'wrong_way' ? 2 : 1;
              const gain = 10 * sim.combo * mult;
              sim.coinsRun += gain;
              sim.sabar = Math.min(100, sim.sabar + 8);
              soundFx.playCoin();
            }
          }
        }
        sim.coins = sim.coins.filter((c) => !c.collected && c.y < CANVAS_H + 40);

        // Spawn collectible Power-Up items after crossing 600m, 1200m, 2500m, 3800m, 5200m
        POWERUP_SPAWN_DISTANCES.forEach((milestoneDist, idx) => {
          if (
            sim.distanceMeters >= milestoneDist &&
            !sim.spawnedPowerUpMilestones.includes(milestoneDist)
          ) {
            sim.spawnedPowerUpMilestones.push(milestoneDist);
            const kinds: ('police' | 'helicopter' | 'teleport')[] = [
              'police',
              'helicopter',
              'teleport',
              'police',
              'helicopter',
            ];
            const kind = kinds[idx % kinds.length];
            const safeLanes = [0, 1, 2, 3].filter(
              (l) => !sim.bots.some((b) => !b.wrecked && b.lane === l && b.y < 85 && b.y > -120)
            );
            const pickupLane =
              safeLanes.length > 0
                ? safeLanes[Math.floor(Math.random() * safeLanes.length)]
                : sim.lane;
            sim.powerUpPickups.push({
              id: sim.nextId++,
              kind,
              lane: pickupLane,
              y: -44,
              collected: false,
            });
            sim.banners.push({
              id: sim.nextId++,
              text: `ITEM POWER-UP ${milestoneDist}m DI DEPAN!`,
              x: CANVAS_W / 2,
              y: PLAYER_Y - 115,
              color: '#38BDF8',
              ttl: 2.0,
            });
          }
        });

        // Update Power-Up pickups (collecting grants +1 charge & +1 armor!)
        for (const item of sim.powerUpPickups) {
          const itemScrollPx = Math.max(pxSpeed * 0.85, sim.speedKmh > 5 ? 65 : 0);
          item.y += itemScrollPx * dt;
          if (!item.collected) {
            const ix = LANE_CENTERS[item.lane];
            if (
              Math.abs(ix - sim.visualX) < 38 &&
              Math.abs(item.y - playerY) < 46
            ) {
              item.collected = true;
              sim.shieldHits += 1;
              if (item.kind === 'police') sim.policeCharges += 1;
              else if (item.kind === 'helicopter') sim.heliCharges += 1;
              else sim.teleportCharges += 1;

              const label =
                item.kind === 'police'
                  ? 'PATWAL'
                  : item.kind === 'helicopter'
                  ? 'SUPERMANG'
                  : 'THANOS';
              sim.playerShout = `Dapat ${label}! Armor +1!`;
              sim.playerShoutTimer = 2.0;
              sim.banners.push({
                id: sim.nextId++,
                text: `${label} +1 · ARMOR +1!`,
                x: ix,
                y: playerY - 72,
                color: '#34D399',
                ttl: 2.0,
              });
              soundFx.playPowerUp();
              soundFx.playMilestoneChime();
            }
          }
        }
        sim.powerUpPickups = sim.powerUpPickups.filter(
          (p) => !p.collected && p.y < CANVAS_H + 50
        );

        // Helper: check if an adjacent lane is clear for a bot to switch into without clipping
        const isBotLaneClear = (
          candLane: number,
          yPos: number,
          excludeId: number,
          avoidPlayer: boolean,
          botHeight: number,
          bufferPx: number
        ) => {
          if (candLane < 0 || candLane > 3) return false;
          if (
            avoidPlayer &&
            candLane === sim.lane &&
            Math.abs(yPos - playerY) < botHeight / 2 + pDim.h / 2 + Math.max(bufferPx, 60)
          ) {
            return false;
          }
          return !sim.bots.some(
            (other) =>
              !other.wrecked &&
              other.id !== excludeId &&
              other.lane === candLane &&
              Math.abs(other.y - yPos) < botHeight / 2 + other.height / 2 + bufferPx
          );
        };

        // Update bots with anti-overlap separation & lane-change avoidance AI
        let crashed = false;
        let crashShout = '';

        // Process forward-most bots first so trailing bots react cleanly in sequence
        const sortedBots = [...sim.bots].sort((a, b) =>
          selectedMode === 'wrong_way' ? b.y - a.y : a.y - b.y
        );
        const activeAmbulances = sortedBots.filter(
          (b) => b.isAmbulance && !b.wrecked && b.y > -170 && b.y < CANVAS_H + 170
        );
        const activeVvips = sortedBots.filter(
          (b) => b.isVvip && !b.wrecked && b.y > -360 && b.y < CANVAS_H + 360
        );
        const activeDamkars = sortedBots.filter(
          (b) => b.isDamkar && !b.wrecked && b.y > -380 && b.y < CANVAS_H + 380
        );

        for (const bot of sortedBots) {
          if (bot.laneCooldown > 0) bot.laneCooldown -= dt;
          if (bot.shoutTimer && bot.shoutTimer > 0) bot.shoutTimer -= dt;

          // Wrecked bots fly/spin off the road without blocking active lanes
          if (bot.wrecked) {
            bot.visualX += (bot.vx ?? 0) * dt;
            bot.y += (bot.vy ?? 0) * dt;
            bot.spinRad = (bot.spinRad ?? 0) + (bot.spinVel ?? 0) * dt;
            bot.flyScale = Math.min(1.85, (bot.flyScale ?? 1) + (bot.flyScaleVel ?? 0) * dt);
            continue;
          }

          const isSpecialUnit = Boolean(
            bot.isPowerBot || bot.isAmbulance || bot.isVvip || bot.isDamkar
          );
          const isConvoyLocked = Boolean(bot.isVvip || bot.isDamkar);

          // Track how long normal vehicles have been stopped
          if (!isSpecialUnit) {
            if (Math.abs(bot.speedKmh) <= 6) {
              bot.stoppedSeconds = (bot.stoppedSeconds ?? 0) + dt;
              // Allow stuck trailing non-mogok cars to look for a lane change sooner
              if (!bot.isMogok && bot.stoppedSeconds >= 1.4 && bot.laneCooldown > 0.15) {
                bot.laneCooldown = 0.15;
              }
            } else {
              bot.stoppedSeconds = 0;
            }
          }

          // Solo vehicle breakdown in the middle of the road ("mogok" vs pile-up "Macet total!")
          if (
            !isSpecialUnit &&
            !bot.stalled &&
            bot.willBreakDownY !== undefined &&
            bot.y >= bot.willBreakDownY
          ) {
            bot.willBreakDownY = undefined;
            bot.stalled = true;
            bot.isMogok = true;
            bot.speedKmh = Math.min(bot.speedKmh, 8);
            bot.targetSpeedKmh = 0;
            const nearbySlowCount = sim.bots.filter(
              (other) =>
                !other.wrecked &&
                other.id !== bot.id &&
                Math.abs(other.y - bot.y) < 210 &&
                (other.stalled || other.speedKmh <= 10)
            ).length;
            if (nearbySlowCount >= 3) {
              bot.shoutOut = 'Macet total!';
            } else {
              const pool = DRIVER_SHOUTOUTS.breakdown;
              bot.shoutOut = pool[Math.floor(Math.random() * pool.length)];
            }
            bot.shoutTimer = 4.0;
            soundFx.playHorn('bot');
          }

          // Strict shared convoy speed lock for VVIP & Damkar formations (never slow, lag, or drift apart)
          if (isConvoyLocked) {
            const lockedSpeed =
              (bot.convoyId !== undefined ? sim.convoySpeeds[bot.convoyId] : undefined) ??
              bot.convoySpeed ??
              bot.targetSpeedKmh;
            bot.speedKmh = lockedSpeed;
            bot.targetSpeedKmh = lockedSpeed;
          } else {
            // Recover gently toward targetSpeedKmh unless constrained by a bot or stopped player ahead
            bot.speedKmh += (bot.targetSpeedKmh - bot.speedKmh) * 2.5 * dt;
          }

          const movingDownwardOnScreen =
            selectedMode === 'wrong_way' && !bot.isPowerBot;

          // Priority Yielding 1: VVIP Escort Convoy — NPC cars immediately clear the 3 convoy lanes toward open edge lane
          if (
            !isSpecialUnit &&
            !bot.isMogok &&
            activeVvips.length > 0 &&
            bot.laneCooldown <= 0.65
          ) {
            const vvipLeadInCorridor = activeVvips.find((v) => {
              if (Math.abs(v.lane - bot.lane) > 1 && v.lane !== bot.lane) return false;
              const vvipMovesDown = v.speedKmh < 0;
              const distAlongPath = vvipMovesDown ? bot.y - v.y : v.y - bot.y;
              return distAlongPath > -45 && distAlongPath < 450;
            });
            const vvipOccupiedLanes = new Set(activeVvips.map((v) => v.lane));
            if (vvipLeadInCorridor && vvipOccupiedLanes.has(bot.lane)) {
              const openEdge = vvipOccupiedLanes.has(0) ? 3 : 0;
              const stepDir = Math.sign(openEdge - bot.lane);
              const yieldCandidates = [bot.lane + stepDir, bot.lane - stepDir].filter(
                (l) => l >= 0 && l <= 3
              );
              for (const yCand of yieldCandidates) {
                if (isBotLaneClear(yCand, bot.y, bot.id, true, bot.height, 6)) {
                  bot.lane = yCand;
                  bot.stalled = false;
                  bot.laneCooldown = 1.1;
                  bot.ambulanceYielding = true;
                  bot.speedKmh *= 0.88;
                  if (!bot.vvipReacted) {
                    bot.vvipReacted = true;
                    if (Math.random() < 0.72) {
                      bot.shoutOut =
                        DRIVER_SHOUTOUTS.vvipReaction[
                          Math.floor(Math.random() * DRIVER_SHOUTOUTS.vvipReaction.length)
                        ];
                      bot.shoutTimer = 2.3;
                    }
                  }
                  break;
                }
              }
            }
          }

          // Priority Yielding 2: Damkar Fire Engine Convoy — NPC cars ahead pull aside rapidly to outer lanes
          if (
            !isSpecialUnit &&
            !bot.isMogok &&
            activeDamkars.length > 0 &&
            bot.laneCooldown <= 0.65
          ) {
            const approachingDamkar = activeDamkars.find((dk) => {
              if (dk.lane !== bot.lane) return false;
              const dkMovesDown = dk.speedKmh < 0;
              const distAlongPath = dkMovesDown ? bot.y - dk.y : dk.y - bot.y;
              return distAlongPath > -25 && distAlongPath < 440;
            });
            if (approachingDamkar) {
              const preferredOuter =
                bot.lane === 0
                  ? [1]
                  : bot.lane === 1
                  ? [0, 2]
                  : bot.lane === 2
                  ? [3, 1]
                  : [2];
              for (const yCand of preferredOuter) {
                if (isBotLaneClear(yCand, bot.y, bot.id, true, bot.height, 6)) {
                  bot.lane = yCand;
                  bot.stalled = false;
                  bot.laneCooldown = 1.15;
                  bot.ambulanceYielding = true;
                  bot.speedKmh *= 0.88;
                  if (!bot.damkarReacted) {
                    bot.damkarReacted = true;
                    if (Math.random() < 0.75) {
                      bot.shoutOut =
                        DRIVER_SHOUTOUTS.damkarNpcReaction[
                          Math.floor(Math.random() * DRIVER_SHOUTOUTS.damkarNpcReaction.length)
                        ];
                      bot.shoutTimer = 2.2;
                    }
                  }
                  break;
                }
              }
            }
          }

          // Priority Yielding 3: Emergency Ambulance — NPC cars ahead smoothly pull over to left/right outer lanes
          if (
            !isSpecialUnit &&
            !bot.stalled &&
            activeAmbulances.length > 0 &&
            bot.laneCooldown <= 0.2
          ) {
            const approachingAmb = activeAmbulances.find((amb) => {
              if (amb.lane !== bot.lane) return false;
              const ambMovesDown = amb.speedKmh < 0;
              const distAlongPath = ambMovesDown ? bot.y - amb.y : amb.y - bot.y;
              return distAlongPath > 10 && distAlongPath < 310;
            });

            if (approachingAmb) {
              const preferredOuterCandidates =
                bot.lane === 0
                  ? [1]
                  : bot.lane === 1
                  ? [0, 2]
                  : bot.lane === 2
                  ? [3, 1]
                  : [2];

              for (const yCand of preferredOuterCandidates) {
                if (
                  isBotLaneClear(yCand, bot.y, bot.id, true, bot.height, 10)
                ) {
                  bot.lane = yCand;
                  bot.laneCooldown = 1.25;
                  bot.ambulanceYielding = true;
                  // Gently ease speed as driver pulls over to clear path
                  bot.speedKmh *= 0.85;
                  if (!bot.ambulanceReacted) {
                    bot.ambulanceReacted = true;
                    if (Math.random() < 0.8) {
                      bot.shoutOut =
                        DRIVER_SHOUTOUTS.ambulanceReaction[
                          Math.floor(Math.random() * DRIVER_SHOUTOUTS.ambulanceReaction.length)
                        ];
                      bot.shoutTimer = 2.2;
                    }
                  }
                  break;
                }
              }
            }
          }

          // Keep Damkar priority shout-outs visible while fire engines are on screen
          if (
            bot.isDamkar &&
            bot.y > 0 &&
            bot.y < CANVAS_H &&
            (!bot.shoutTimer || bot.shoutTimer <= 0.2) &&
            Math.random() < 0.015
          ) {
            bot.shoutOut =
              DRIVER_SHOUTOUTS.damkarSelf[
                Math.floor(Math.random() * DRIVER_SHOUTOUTS.damkarSelf.length)
              ];
            bot.shoutTimer = 2.4;
          }

          // Convoy path clearance: aggressively clear any slow/mogok NPC ahead of VVIP/Damkar lanes so convoy never touches or stalls
          if (isConvoyLocked) {
            const convoyMovesDown = bot.speedKmh < 0;
            for (const other of sim.bots) {
              if (
                other.wrecked ||
                other.id === bot.id ||
                other.isVvip ||
                other.isDamkar ||
                other.lane !== bot.lane
              ) {
                continue;
              }
              const minClear = bot.height / 2 + other.height / 2 + 28;
              const along = convoyMovesDown ? other.y - bot.y : bot.y - other.y;
              if (along > -16 && along < minClear + 95) {
                const openEdge = bot.isVvip
                  ? activeVvips.some((v) => v.lane === 0)
                    ? 3
                    : 0
                  : other.lane <= 1
                  ? 0
                  : 3;
                const pref = [
                  other.lane + Math.sign(openEdge - other.lane),
                  other.lane - 1,
                  other.lane + 1,
                ].filter((l, idx, arr) => l >= 0 && l <= 3 && arr.indexOf(l) === idx);
                let cleared = false;
                for (const cLane of pref) {
                  if (
                    !activeVvips.some((v) => v.lane === cLane) &&
                    !activeDamkars.some((d) => d.lane === cLane) &&
                    isBotLaneClear(cLane, other.y, other.id, false, other.height, 4)
                  ) {
                    other.lane = cLane;
                    other.ambulanceYielding = true;
                    other.stalled = false;
                    cleared = true;
                    break;
                  }
                }
                if (!cleared && along < minClear + 16) {
                  const pushDir = other.lane <= 1 ? -1 : 1;
                  other.wrecked = true;
                  other.vx = pushDir * 360;
                  other.vy = -80;
                  other.spinVel = pushDir * 5;
                }
              }
            }
          }

          // Supir Gila Rebalanced AI: Reckless gap-seeking lane weaver with brief turn-signal telegraph (NOT player-homing!)
          if (bot.isPowerBot) {
            const getOpenGapAheadInLane = (laneIdx: number) => {
              let minGap = 360;
              for (const other of sortedBots) {
                if (
                  other.wrecked ||
                  other.id === bot.id ||
                  other.lane !== laneIdx ||
                  other.y >= bot.y
                ) {
                  continue;
                }
                const edgeGap = bot.y - bot.height / 2 - (other.y + other.height / 2);
                if (edgeGap < minGap) {
                  minGap = Math.max(0, edgeGap);
                }
              }
              return minGap;
            };

            if (bot.turnSignalTimer && bot.turnSignalTimer > 0) {
              bot.turnSignalTimer -= dt;
              if (bot.turnSignalTimer <= 0 && bot.pendingTargetLane !== undefined) {
                const targetLane = bot.pendingTargetLane;
                bot.pendingTargetLane = undefined;
                bot.turnSignalDir = undefined;
                if (isBotLaneClear(targetLane, bot.y, bot.id, false, bot.height, 6)) {
                  bot.lane = targetLane;
                  bot.laneCooldown = 0.28;
                }
              }
            } else if (bot.laneCooldown <= 0) {
              const currentGap = getOpenGapAheadInLane(bot.lane);
              const needsOvertake = currentGap < 185;
              if (needsOvertake || Math.random() < 0.024) {
                const candidates = [bot.lane - 1, bot.lane + 1].filter((c) =>
                  isBotLaneClear(c, bot.y, bot.id, false, bot.height, 10)
                );
                let bestCand = -1;
                let bestScore = -Infinity;
                for (const cand of candidates) {
                  const gap = getOpenGapAheadInLane(cand);
                  // Explicitly avoid steering onto the player's lane near the player unless forced by a tight bumper block
                  const nearPlayerPenalty =
                    cand === sim.lane && Math.abs(bot.y - playerY) < 150 && currentGap > 48
                      ? -240
                      : 0;
                  const score = gap + nearPlayerPenalty + (Math.random() * 14 - 7);
                  if (score > bestScore) {
                    bestScore = score;
                    bestCand = cand;
                  }
                }
                if (
                  bestCand >= 0 &&
                  (needsOvertake ? bestScore > currentGap - 15 : bestScore > currentGap + 45)
                ) {
                  bot.pendingTargetLane = bestCand;
                  bot.turnSignalDir = bestCand < bot.lane ? -1 : 1;
                  bot.turnSignalTimer = 0.28;
                }
              }
            }
          }

          // Find closest bot ahead along this bot's travel direction (bypassed completely for locked convoys)
          const aheadBot = isConvoyLocked
            ? undefined
            : sortedBots
                .filter((other) => {
                  if (other.wrecked || other.id === bot.id || other.lane !== bot.lane) return false;
                  if (
                    movingDownwardOnScreen &&
                    other.isPowerBot &&
                    selectedMode === 'wrong_way'
                  ) {
                    return false;
                  }
                  return movingDownwardOnScreen
                    ? other.y > bot.y
                    : other.y < bot.y;
                })
                .sort((a, b) =>
                  movingDownwardOnScreen ? a.y - b.y : b.y - a.y
                )[0];

          if (aheadBot) {
            const minSafeCenterDist =
              bot.height / 2 + aheadBot.height / 2 + (bot.isPowerBot ? 8 : 14);
            const centerDist = movingDownwardOnScreen
              ? aheadBot.y - bot.y
              : bot.y - aheadBot.y;

            const isApproaching = movingDownwardOnScreen
              ? bot.speedKmh < aheadBot.speedKmh
              : bot.speedKmh > aheadBot.speedKmh;

            const lookaheadDist =
              minSafeCenterDist + (bot.isPowerBot ? 130 : bot.isAmbulance ? 120 : 54);

            if (centerDist < lookaheadDist && isApproaching) {
              // Note: Normal NPC traffic does NOT yield politely to Supir Gila (only to Priority vehicles)
              let switched = false;
              if (bot.isPowerBot) {
                // If imminent bumper approach and no pending lane switch yet, telegraph or emergency swerve into open gap
                if (
                  bot.pendingTargetLane === undefined &&
                  bot.laneCooldown <= 0 &&
                  !bot.stalled
                ) {
                  const candidates = [bot.lane - 1, bot.lane + 1]
                    .filter((c) => isBotLaneClear(c, bot.y, bot.id, false, bot.height, 6))
                    .sort((a, b) => {
                      const nearA = a === sim.lane && Math.abs(bot.y - playerY) < 140 ? -1 : 0;
                      const nearB = b === sim.lane && Math.abs(bot.y - playerY) < 140 ? -1 : 0;
                      return nearB - nearA;
                    });
                  if (candidates.length > 0) {
                    const chosen = candidates[0];
                    if (centerDist < minSafeCenterDist + 28) {
                      bot.lane = chosen;
                      bot.laneCooldown = 0.24;
                      bot.turnSignalDir = undefined;
                      bot.turnSignalTimer = 0;
                      switched = true;
                    } else {
                      bot.pendingTargetLane = chosen;
                      bot.turnSignalDir = chosen < bot.lane ? -1 : 1;
                      bot.turnSignalTimer = 0.2;
                    }
                  }
                }
              } else if (bot.laneCooldown <= 0 && !bot.stalled) {
                const candidates = [bot.lane - 1, bot.lane + 1].sort(
                  () => Math.random() - 0.5
                );
                for (const cand of candidates) {
                  if (
                    isBotLaneClear(
                      cand,
                      bot.y,
                      bot.id,
                      !bot.isAmbulance,
                      bot.height,
                      bot.isAmbulance ? 10 : 18
                    )
                  ) {
                    bot.lane = cand;
                    bot.laneCooldown = bot.isAmbulance ? 0.28 : 1.05;
                    switched = true;
                    break;
                  }
                }
              }

              // If unable to switch lanes, match speed & keep safe bumper gap (never clip!)
              if (!switched) {
                if (movingDownwardOnScreen) {
                  bot.speedKmh = Math.max(bot.speedKmh, aheadBot.speedKmh);
                } else if (bot.isPowerBot && aheadBot.speedKmh < 0) {
                  // Wrong-way mode: slow Supir Gila briefly instead of reversing
                  bot.speedKmh = Math.max(60, bot.speedKmh * 0.7);
                } else {
                  bot.speedKmh = Math.min(bot.speedKmh, aheadBot.speedKmh);
                }
                if (
                  centerDist < minSafeCenterDist &&
                  !(bot.isPowerBot && aheadBot.speedKmh < 0)
                ) {
                  bot.y = movingDownwardOnScreen
                    ? aheadBot.y - minSafeCenterDist
                    : aheadBot.y + minSafeCenterDist;
                }
                if (
                  !isSpecialUnit &&
                  !bot.shoutOut &&
                  centerDist < minSafeCenterDist + 16 &&
                  aheadBot.speedKmh <= 6
                ) {
                  const clusterCount = sim.bots.filter(
                    (other) =>
                      other.id !== bot.id &&
                      Math.abs(other.y - bot.y) < 210 &&
                      (other.stalled || other.speedKmh <= 10)
                  ).length;
                  if (clusterCount >= 3) {
                    bot.shoutOut = 'Macet total!';
                    bot.shoutTimer = 1.8;
                    soundFx.playHorn('bot');
                  }
                }
              }
            }
          }

          // Normal vehicles avoid rear-ending or ramming a stopped/slow player
          // unless the player cut in so tightly that a collision cannot be avoided
          if (
            !isSpecialUnit &&
            bot.lane === sim.lane &&
            sim.activePowerUp !== 'helicopter'
          ) {
            const minSafePlayerDist = bot.height / 2 + playerH / 2 + 16;
            const unavoidableTightDist = minSafePlayerDist + 24;
            const playerInPath = movingDownwardOnScreen
              ? bot.y < playerY
              : bot.y > playerY && bot.speedKmh > sim.speedKmh;
            const distToPlayer = movingDownwardOnScreen
              ? playerY - bot.y
              : bot.y - playerY;

            if (
              playerInPath &&
              distToPlayer > minSafePlayerDist - 6 &&
              distToPlayer < minSafePlayerDist + 150
            ) {
              let dodgedPlayer = false;
              if (bot.laneCooldown <= 0 && !bot.stalled) {
                const evadeLanes = [bot.lane - 1, bot.lane + 1].sort(
                  () => Math.random() - 0.5
                );
                for (const cand of evadeLanes) {
                  if (isBotLaneClear(cand, bot.y, bot.id, true, bot.height, 20)) {
                    bot.lane = cand;
                    bot.laneCooldown = 1.0;
                    dodgedPlayer = true;
                    break;
                  }
                }
              }

              if (!dodgedPlayer) {
                const closingSpeed = Math.abs(bot.speedKmh - sim.speedKmh);
                if (distToPlayer >= unavoidableTightDist || closingSpeed <= 18) {
                  // Enough distance (or low relative speed): brake/stop safely instead of crashing
                  if (movingDownwardOnScreen) {
                    bot.speedKmh = Math.min(0, bot.speedKmh + 170 * dt);
                    if (sim.speedKmh <= 4 && distToPlayer < minSafePlayerDist + 6) {
                      bot.speedKmh = 0;
                      bot.y = Math.min(bot.y, playerY - minSafePlayerDist);
                    }
                  } else {
                    bot.speedKmh = Math.max(0, Math.min(bot.speedKmh, sim.speedKmh));
                    if (distToPlayer < minSafePlayerDist) {
                      bot.y = playerY + minSafePlayerDist;
                    }
                  }
                  if (!bot.shoutOut && distToPlayer < minSafePlayerDist + 48) {
                    bot.shoutOut = 'Rem woy!';
                    bot.shoutTimer = 1.2;
                    soundFx.playHorn('bot');
                  }
                } else {
                  // Very tight unavoidable gap: slight emergency brake only
                  if (movingDownwardOnScreen) {
                    bot.speedKmh = Math.min(0, bot.speedKmh + 22 * dt);
                  } else {
                    bot.speedKmh = Math.max(0, bot.speedKmh - 22 * dt);
                  }
                }
              }
            }
          }

          // Smooth horizontal interpolation when bot changes lanes (fast crisp pull-over for priority yielding)
          const botTargetX = LANE_CENTERS[bot.lane];
          const laneLerp = bot.ambulanceYielding ? 13.5 : bot.isPowerBot ? 15 : 12;
          bot.visualX += (botTargetX - bot.visualX) * Math.min(1, laneLerp * dt);
          if (bot.ambulanceYielding && Math.abs(botTargetX - bot.visualX) < 2) {
            bot.ambulanceYielding = false;
          }

          const effectiveBotSpeed = isConvoyLocked
            ? (bot.convoyId !== undefined ? sim.convoySpeeds[bot.convoyId] : undefined) ??
              bot.convoySpeed ??
              bot.targetSpeedKmh
            : bot.speedKmh;
          const relSpeedMs = ((sim.speedKmh - effectiveBotSpeed) * 1000) / 3600;
          bot.y += relSpeedMs * 12 * dt;

          // Final hard clamp against any same-direction, same-lane bot (skip locked convoys so trailing units never drift or lag)
          if (!isConvoyLocked) {
            const postAhead = sortedBots
              .filter((other) => {
                if (other.wrecked || other.id === bot.id || other.lane !== bot.lane) return false;
                if (
                  selectedMode === 'wrong_way' &&
                  Boolean(other.isPowerBot) !== Boolean(bot.isPowerBot)
                ) {
                  return false;
                }
                return movingDownwardOnScreen ? other.y > bot.y : other.y < bot.y;
              })
              .sort((a, b) => (movingDownwardOnScreen ? a.y - b.y : b.y - a.y))[0];
            if (postAhead) {
              const hardMin = bot.height / 2 + postAhead.height / 2 + 10;
              if (movingDownwardOnScreen && postAhead.y - bot.y < hardMin) {
                bot.y = postAhead.y - hardMin;
              } else if (!movingDownwardOnScreen && bot.y - postAhead.y < hardMin) {
                bot.y = postAhead.y + hardMin;
              }
            }
          }

          const dx = Math.abs(bot.visualX - sim.visualX);
          const dy = Math.abs(bot.y - playerY);
          const botW = bot.width * 0.94;
          const botH = bot.height * 0.95;
          const collisionHalfX = (playerW + botW) / 2;
          const collisionHalfY = (playerH + botH) / 2;

          // Near-miss ("Nyalip Tipis") detection (scales with both player & bot dimensions)
          if (
            !bot.nearMissed &&
            sim.activePowerUp !== 'helicopter' &&
            dy < collisionHalfY + 8 &&
            dx >= collisionHalfX &&
            dx < collisionHalfX + 46
          ) {
            bot.nearMissed = true;
            sim.nearMissCount += 1;
            sim.combo = Math.min(99, sim.combo + 1);
            sim.maxCombo = Math.max(sim.maxCombo, sim.combo);
            sim.comboTimer = 3.4;
            const sabarRecovery = sim.combo >= 2 ? 12 : 9;
            sim.sabar = Math.min(100, sim.sabar + sabarRecovery);
            const bonus =
              (bot.isPowerBot || bot.isAmbulance || bot.isVvip || bot.isDamkar ? 45 : 15) *
              sim.combo *
              (selectedMode === 'wrong_way' ? 2 : 1);
            sim.coinsRun += bonus;
            if (!bot.isAmbulance && !bot.isVvip && !bot.isDamkar) {
              bot.shoutOut = bot.isPowerBot
                ? DRIVER_SHOUTOUTS.supirGila[
                    Math.floor(Math.random() * DRIVER_SHOUTOUTS.supirGila.length)
                  ]
                : DRIVER_SHOUTOUTS.botHorn[
                    Math.floor(Math.random() * DRIVER_SHOUTOUTS.botHorn.length)
                  ];
              bot.shoutTimer = 1.6;
            }
            sim.banners.push({
              id: sim.nextId++,
              text: bot.isVvip
                ? `KASIH JALAN VVIP! +${bonus}`
                : bot.isDamkar
                ? `KASIH JALAN DAMKAR! +${bonus}`
                : bot.isAmbulance
                ? `KASIH JALAN AMBULANS! +${bonus}`
                : bot.isPowerBot
                ? `DODGED SUPIR GILA! +${bonus}`
                : `NYALIP x${sim.combo}! +${bonus}`,
              x: sim.visualX,
              y: playerY - 56,
              color: bot.isDamkar
                ? '#F87171'
                : bot.isVvip || bot.isPowerBot
                ? '#38BDF8'
                : bot.isAmbulance
                ? '#34D399'
                : '#F59E0B',
              ttl: 1.2,
            });
            soundFx.playNearMiss(sim.combo);
            if (bot.isPowerBot) {
              soundFx.playSupirGilaTetot();
            } else if (!bot.isAmbulance && !bot.isVvip && !bot.isDamkar) {
              soundFx.playHorn('bot');
            }
          }

          // When Supir Gila blasts past nearby normal traffic bots, trigger their startled reactions
          if (bot.isPowerBot && bot.y > 0 && bot.y < CANVAS_H) {
            if (!bot.shoutTimer || bot.shoutTimer <= 0) {
              bot.shoutOut =
                DRIVER_SHOUTOUTS.supirGila[
                  Math.floor(Math.random() * DRIVER_SHOUTOUTS.supirGila.length)
                ];
              bot.shoutTimer = 1.6;
              soundFx.playSupirGilaTetot();
            }
            for (const other of sim.bots) {
              if (
                !other.isPowerBot &&
                !other.isAmbulance &&
                !other.isVvip &&
                !other.isDamkar &&
                !other.supirGilaReacted &&
                Math.abs(other.lane - bot.lane) <= 1 &&
                Math.abs(other.y - bot.y) < 78
              ) {
                other.supirGilaReacted = true;
                other.shoutOut =
                  DRIVER_SHOUTOUTS.supirGilaReaction[
                    Math.floor(Math.random() * DRIVER_SHOUTOUTS.supirGilaReaction.length)
                  ];
                other.shoutTimer = 1.8;
                soundFx.playHorn('bot');
              }
            }
          }

          // When Ambulance passes, randomly display empathy/reaction speech bubbles above nearby normal NPC cars
          if (bot.isAmbulance && bot.y > -20 && bot.y < CANVAS_H + 20) {
            for (const other of sim.bots) {
              if (
                !other.wrecked &&
                !other.isPowerBot &&
                !other.isAmbulance &&
                !other.isVvip &&
                !other.isDamkar &&
                !other.ambulanceReacted &&
                Math.abs(other.lane - bot.lane) <= 1 &&
                Math.abs(other.y - bot.y) < 125
              ) {
                other.ambulanceReacted = true;
                if (Math.random() < 0.78) {
                  other.shoutOut =
                    DRIVER_SHOUTOUTS.ambulanceReaction[
                      Math.floor(Math.random() * DRIVER_SHOUTOUTS.ambulanceReaction.length)
                    ];
                  other.shoutTimer = 2.2;
                }
              }
            }
          }

          // When VVIP Convoy passes, display cynical/startled speech bubbles above nearby normal NPC cars
          if (bot.isVvip && bot.y > -30 && bot.y < CANVAS_H + 30) {
            for (const other of sim.bots) {
              if (
                !other.wrecked &&
                !other.isPowerBot &&
                !other.isAmbulance &&
                !other.isVvip &&
                !other.isDamkar &&
                !other.vvipReacted &&
                Math.abs(other.lane - bot.lane) <= 1 &&
                Math.abs(other.y - bot.y) < 145
              ) {
                other.vvipReacted = true;
                if (Math.random() < 0.75) {
                  other.shoutOut =
                    DRIVER_SHOUTOUTS.vvipReaction[
                      Math.floor(Math.random() * DRIVER_SHOUTOUTS.vvipReaction.length)
                    ];
                  other.shoutTimer = 2.3;
                }
              }
            }
          }

          // When Damkar Fire Engines pass, display civic-minded reaction bubbles above nearby normal NPC cars
          if (bot.isDamkar && bot.y > -30 && bot.y < CANVAS_H + 30) {
            for (const other of sim.bots) {
              if (
                !other.wrecked &&
                !other.isPowerBot &&
                !other.isAmbulance &&
                !other.isVvip &&
                !other.isDamkar &&
                !other.damkarReacted &&
                Math.abs(other.lane - bot.lane) <= 1 &&
                Math.abs(other.y - bot.y) < 150
              ) {
                other.damkarReacted = true;
                if (Math.random() < 0.76) {
                  other.shoutOut =
                    DRIVER_SHOUTOUTS.damkarNpcReaction[
                      Math.floor(Math.random() * DRIVER_SHOUTOUTS.damkarNpcReaction.length)
                    ];
                  other.shoutTimer = 2.3;
                }
              }
            }
          }

          if (
            bot.isPowerBot &&
            !bot.countedPassed &&
            bot.y < playerY - 75
          ) {
            bot.countedPassed = true;
            sim.powerBotsDodged += 1;
          }

          // Collision check:
          // VVIP Convoy or Damkar Fire Engine => Instant Game Over regardless of remaining Armor!
          // Ambulance => -3 Armor, Supir Gila => -2 Armor, Normal NPC => -1 Armor
          if (
            sim.activePowerUp !== 'helicopter' &&
            !bot.wrecked &&
            sim.invulnTimer <= 0 &&
            dx < collisionHalfX &&
            dy < collisionHalfY
          ) {
            sim.hadShieldScrape = true;
            const sideDir =
              bot.visualX < sim.visualX
                ? -1
                : bot.visualX > sim.visualX
                ? 1
                : Math.random() < 0.5
                ? -1
                : 1;

            if (bot.isVvip || bot.isDamkar) {
              sim.shieldHits = 0;
              crashed = true;
              crashShout = bot.isVvip
                ? 'Waduh! Nabrak Iring-iringan Pejabat VVIP!'
                : 'Astaga! Nabrak Mobil Pemadam Kebakaran!';
              sim.playerShout = crashShout;
              sim.playerShoutTimer = 4.0;
              soundFx.playCrash();
              break;
            }

            if (bot.isAmbulance) {
              // Colliding with the Emergency Ambulance immediately deducts 3 Armor points (-3 Armor)
              sim.shieldHits = Math.max(0, sim.shieldHits - 3);
              bot.nearMissed = true;

              if (sim.shieldHits > 0) {
                sim.invulnTimer = 1.6;
                sim.sabar = Math.max(0, sim.sabar - 30);
                if (!movingDownwardOnScreen) {
                  sim.speedKmh = Math.min(
                    sim.speedKmh,
                    Math.max(0, Math.abs(bot.speedKmh) - 45)
                  );
                }
                sim.playerShout = 'Aduh! Nabrak Ambulans! -3 Armor!';
                sim.playerShoutTimer = 2.2;
                sim.banners.push({
                  id: sim.nextId++,
                  text: `ARMOR -3 · SISA ${'+'.repeat(sim.shieldHits)}`,
                  x: sim.visualX,
                  y: playerY - 64,
                  color: '#EF4444',
                  ttl: 1.5,
                });
                sim.banners.push({
                  id: sim.nextId++,
                  text: '-30% Sabar!',
                  x: sim.visualX,
                  y: playerY - 84,
                  color: '#F87171',
                  ttl: 1.5,
                });
                soundFx.playCrash();
                if (sim.sabar <= 0 && !sim.wasOutOfControl) {
                  sim.wasOutOfControl = true;
                  sim.chaosPhase = 'oversteer';
                  sim.chaosPhaseTimer = 1.1;
                  sim.chaosLurchTimer = 0.55;
                  sim.chaosHornTimer = 2.8;
                  sim.chaosDriftOffset = sideDir * 30;
                  soundFx.playFrustratedHorn();
                } else {
                  soundFx.playHorn('player');
                }
              } else {
                crashed = true;
                crashShout = 'Astaga! Nabrak Ambulans Darurat!';
                sim.playerShout = crashShout;
                sim.playerShoutTimer = 4.0;
                soundFx.playCrash();
                break;
              }
            } else if (bot.isPowerBot) {
              sim.shieldHits = Math.max(0, sim.shieldHits - 2);
              bot.wrecked = true;
              bot.stalled = false;
              bot.nearMissed = true;

              const launchUp = Math.random() < 0.45;
              if (launchUp) {
                // Supir Gila terlempar ke atas
                bot.vx = sideDir * (55 + Math.random() * 75);
                bot.vy = -560;
                bot.spinVel = sideDir * 9.5;
                bot.flyScale = 1.05;
                bot.flyScaleVel = 1.1;
              } else {
                // Supir Gila terpelintir keluar jalan
                bot.vx = sideDir * 440;
                bot.vy = -170;
                bot.spinVel = sideDir * 14.5;
                bot.flyScale = 1.0;
                bot.flyScaleVel = 0.15;
              }

              const sgPool = DRIVER_SHOUTOUTS.supirGilaLaunched;
              bot.shoutOut = sgPool[Math.floor(Math.random() * sgPool.length)];
              bot.shoutTimer = 2.2;

              if (sim.shieldHits > 0) {
                sim.invulnTimer = 1.4;
                sim.sabar = Math.max(0, sim.sabar - 30);
                sim.playerShout = 'Aduh! Diseruduk Supir Gila!';
                sim.playerShoutTimer = 2.0;
                sim.banners.push({
                  id: sim.nextId++,
                  text: `ARMOR -2 · SISA ${'+'.repeat(sim.shieldHits)}`,
                  x: sim.visualX,
                  y: playerY - 64,
                  color: '#F59E0B',
                  ttl: 1.4,
                });
                sim.banners.push({
                  id: sim.nextId++,
                  text: '-30% Sabar!',
                  x: sim.visualX,
                  y: playerY - 84,
                  color: '#F87171',
                  ttl: 1.5,
                });
                soundFx.playCrash();
                if (sim.sabar <= 0 && !sim.wasOutOfControl) {
                  sim.wasOutOfControl = true;
                  sim.chaosPhase = 'oversteer';
                  sim.chaosPhaseTimer = 1.1;
                  sim.chaosLurchTimer = 0.55;
                  sim.chaosHornTimer = 2.8;
                  sim.chaosDriftOffset = sideDir * 30;
                  soundFx.playFrustratedHorn();
                } else {
                  soundFx.playHorn('player');
                }
              } else {
                crashed = true;
                crashShout = 'Aduh! Ketabrak Supir Gila!';
                sim.playerShout = crashShout;
                sim.playerShoutTimer = 4.0;
                soundFx.playCrash();
                break;
              }
            } else {
              sim.shieldHits = Math.max(0, sim.shieldHits - 1);
              if (sim.shieldHits > 0) {
                // Armor masih ada: normal traffic bot terlempar ke atas atau ke samping
                bot.wrecked = true;
                bot.stalled = false;
                bot.nearMissed = true;

                const launchUp = Math.random() < 0.5;
                if (launchUp) {
                  // Terlempar ke atas
                  bot.vx = sideDir * (45 + Math.random() * 65);
                  bot.vy = -520;
                  bot.spinVel = sideDir * 6.5;
                  bot.flyScale = 1.04;
                  bot.flyScaleVel = 1.05;
                } else {
                  // Terlempar ke samping
                  bot.vx = sideDir * 450;
                  bot.vy = -160;
                  bot.spinVel = sideDir * 8.5;
                  bot.flyScale = 1.0;
                  bot.flyScaleVel = 0.1;
                }

                const pool = DRIVER_SHOUTOUTS.botLaunched;
                bot.shoutOut = pool[Math.floor(Math.random() * pool.length)];
                bot.shoutTimer = 2.2;

                sim.invulnTimer = 1.4;
                sim.sabar = Math.max(0, sim.sabar - 30);
                sim.playerShout = 'Untung mobil tebel! Aduh!';
                sim.playerShoutTimer = 2.0;
                sim.banners.push({
                  id: sim.nextId++,
                  text: `ARMOR -1 · SISA ${'+'.repeat(sim.shieldHits)}`,
                  x: sim.visualX,
                  y: playerY - 60,
                  color: '#10B981',
                  ttl: 1.2,
                });
                sim.banners.push({
                  id: sim.nextId++,
                  text: '-30% Sabar!',
                  x: sim.visualX,
                  y: playerY - 80,
                  color: '#F87171',
                  ttl: 1.5,
                });
                soundFx.playCrash();
                if (sim.sabar <= 0 && !sim.wasOutOfControl) {
                  sim.wasOutOfControl = true;
                  sim.chaosPhase = 'oversteer';
                  sim.chaosPhaseTimer = 1.1;
                  sim.chaosLurchTimer = 0.55;
                  sim.chaosHornTimer = 2.8;
                  sim.chaosDriftOffset = sideDir * 30;
                  soundFx.playFrustratedHorn();
                } else {
                  soundFx.playHorn('player');
                }
              } else {
                crashed = true;
                const pool = DRIVER_SHOUTOUTS.crash;
                crashShout = pool[Math.floor(Math.random() * pool.length)];
                sim.playerShout = crashShout;
                sim.playerShoutTimer = 4.0;
                soundFx.playCrash();
                break;
              }
            }
          }
        }

        // Enforce max 3.0s stoppage on normal (non-mogok) traffic pile-ups & paint Zebra Cross
        const visibleNormalStopped = sim.bots.filter(
          (b) =>
            !b.wrecked &&
            !b.isPowerBot &&
            !b.isAmbulance &&
            !b.isVvip &&
            !b.isDamkar &&
            !b.isMogok &&
            b.y > -165 &&
            b.y < CANVAS_H - 20 &&
            Math.abs(b.speedKmh) <= 6
        );
        const stoppedLanesSet = new Set(
          sim.bots
            .filter(
              (b) =>
                !b.wrecked &&
                !b.isPowerBot &&
                !b.isAmbulance &&
                !b.isVvip &&
                !b.isDamkar &&
                b.y > -165 &&
                b.y < CANVAS_H - 20 &&
                Math.abs(b.speedKmh) <= 6
            )
            .map((b) => b.lane)
        );

        // If >= 3 non-mogok normal bots pile up across >= 3 lanes, show a Zebra Cross ahead of them
        if (visibleNormalStopped.length >= 3 && stoppedLanesSet.size >= 3) {
          const leadStoppedY = Math.min(...visibleNormalStopped.map((b) => b.y));
          const candidateZebraY = leadStoppedY - 58;
          if (!sim.zebraCrosses.some((z) => Math.abs(z.y - candidateZebraY) < 180)) {
            sim.zebraCrosses.push({ id: sim.nextId++, y: candidateZebraY });
          }
        }

        if (visibleNormalStopped.length > 0 && stoppedLanesSet.size >= 3) {
          sim.pileUpTimer += dt;
        } else {
          sim.pileUpTimer = 0;
        }

        const longestNormalStop = visibleNormalStopped.reduce(
          (max, b) => Math.max(max, b.stoppedSeconds ?? 0),
          0
        );

        if (
          visibleNormalStopped.length > 0 &&
          (longestNormalStop >= 3.0 || sim.pileUpTimer >= 3.0)
        ) {
          const adjacentLanes = [sim.lane - 1, sim.lane + 1].filter(
            (l) => l >= 0 && l <= 3
          );
          const nonMogokAheadOrOther = visibleNormalStopped.filter(
            (b) => b.lane !== sim.lane || b.y < playerY
          );
          const nonMogokLanes = Array.from(
            new Set(nonMogokAheadOrOther.map((b) => b.lane))
          );
          let releaseLane =
            sim.gridlockOpenLane >= 0 &&
            sim.gridlockOpenLane !== sim.lane &&
            nonMogokLanes.includes(sim.gridlockOpenLane)
              ? sim.gridlockOpenLane
              : adjacentLanes.find((l) => nonMogokLanes.includes(l));
          if (releaseLane === undefined) {
            releaseLane =
              nonMogokLanes.find((l) => l !== sim.lane) ?? nonMogokLanes[0];
          }

          if (releaseLane !== undefined) {
            const resumeSpeed =
              selectedMode === 'wrong_way'
                ? -(38 + Math.random() * 12)
                : 38 + Math.random() * 12;
            for (const b of sim.bots) {
              if (
                !b.wrecked &&
                !b.isPowerBot &&
                !b.isMogok &&
                b.lane === releaseLane &&
                (b.lane !== sim.lane || b.y < playerY)
              ) {
                b.stalled = false;
                b.stoppedSeconds = 0;
                b.targetSpeedKmh = resumeSpeed;
                b.speedKmh =
                  selectedMode === 'wrong_way'
                    ? Math.min(b.speedKmh, -22)
                    : Math.max(b.speedKmh, 22);
              } else if (!b.wrecked && !b.isPowerBot && !b.isMogok) {
                b.stoppedSeconds = Math.min(b.stoppedSeconds ?? 0, 2.2);
              }
            }
            sim.gridlockActive = false;
            sim.pileUpTimer = 0;
          }
        }

        // Scroll Zebra Cross road markings with the road
        for (const zc of sim.zebraCrosses) {
          zc.y += pxSpeed * dt;
        }
        sim.zebraCrosses = sim.zebraCrosses.filter((zc) => zc.y < CANVAS_H + 80);

        sim.bots = sim.bots.filter((b) => {
          const topLim = b.isVvip || b.isDamkar ? -520 : -260;
          const botLim =
            CANVAS_H + (b.isVvip || b.isDamkar ? 560 : b.isPowerBot ? 200 : 160);
          return (
            b.y > topLim &&
            b.y < botLim &&
            b.visualX > -140 &&
            b.visualX < CANVAS_W + 140
          );
        });
        sim.banners = sim.banners
          .map((bn) => ({ ...bn, y: bn.y - 28 * dt, ttl: bn.ttl - dt }))
          .filter((bn) => bn.ttl > 0);

        if (crashed) {
          const finalDist = Math.round(sim.distanceMeters);
          const finalScore = computeRunScore(
            finalDist,
            sim.nearMissCount,
            sim.maxCombo,
            sim.gapManeuvers,
            selectedMode
          );
          const distCoins = Math.floor(finalDist / 25);
          const totalCoins = sim.coinsRun + distCoins;
          const summary = {
            distanceMeters: finalDist,
            score: finalScore,
            nearMissCount: sim.nearMissCount,
            gapManeuvers: sim.gapManeuvers,
            maxCombo: sim.maxCombo,
            coinsEarned: totalCoins,
            durationSec: Math.max(1, Math.round(sim.elapsedSec)),
            teleportCount: sim.teleportCount,
            shoutOut: crashShout,
            unlockedRewards: [...sim.unlockedRewardLabels],
          };
          setLastRunSummary(summary);
          setGameState('GAME_OVER');
          onRunComplete({
            ...summary,
            powerBotsDodged: sim.powerBotsDodged,
            hadShieldScrape: sim.hadShieldScrape,
            mode: selectedMode,
            street: selectedStreet,
            carId: selectedCar.id,
          });
        }

        // Sync React HUD (~25Hz while combo decay bar or low Sabar is active, ~12Hz otherwise)
        sim.hudSyncAcc += dt;
        const syncInterval = sim.combo > 1 || sim.sabar <= 25 ? 0.04 : 0.08;
        if (sim.hudSyncAcc >= syncInterval || crashed) {
          sim.hudSyncAcc = 0;
          const roundedDist = Math.round(sim.distanceMeters);
          const openGapDir =
            selectedMode === 'traffic_jam' && (sim.stoppedBehindJam || sim.blockedAhead)
              ? sim.leftGapOpen && sim.rightGapOpen
                ? 'both'
                : sim.leftGapOpen
                ? 'left'
                : sim.rightGapOpen
                ? 'right'
                : null
              : null;
          setHudStats({
            distanceMeters: roundedDist,
            score: computeRunScore(
              roundedDist,
              sim.nearMissCount,
              sim.maxCombo,
              sim.gapManeuvers,
              selectedMode
            ),
            speedKmh: Math.round(sim.speedKmh),
            combo: sim.combo,
            comboProgress:
              sim.combo > 1 ? Math.max(0, Math.min(1, sim.comboTimer / 3.4)) : 0,
            nearMissCount: sim.nearMissCount,
            gapManeuvers: sim.gapManeuvers,
            coinsRun: sim.coinsRun,
            sabar: sim.sabar <= 0 ? 0 : Math.max(1, Math.round(sim.sabar)),
            shieldHits: sim.shieldHits,
            gridlockAlert: sim.gridlockActive,
            stoppedBehindJam: sim.stoppedBehindJam,
            openGapDir,
            activePowerUp: sim.activePowerUp,
            powerUpRemaining: Number(sim.powerUpTimer.toFixed(1)),
            policeCharges: sim.policeCharges,
            heliCharges: sim.heliCharges,
            teleportCharges: sim.teleportCharges,
            passedChallenge: sim.passedChallenge,
            difficultyStage: diff.stage,
            difficultyLabel: diff.name,
            elapsedSec: Math.floor(sim.elapsedSec),
          });
        }

        // Update distinct player vs traffic engine hums
        const drawPlayerY = PLAYER_Y + sim.playerYOffset;
        let nearestBotDist = 999;
        let nearestBotSpeed = 0;
        for (const b of sim.bots) {
          if (b.wrecked) continue;
          const d = Math.hypot(b.visualX - sim.visualX, b.y - drawPlayerY);
          if (d < nearestBotDist) {
            nearestBotDist = d;
            nearestBotSpeed = b.speedKmh;
          }
        }
        soundFx.updateEngineAudio(!crashed, sim.speedKmh, nearestBotDist, nearestBotSpeed);
        const ambulanceOnScreen =
          !crashed &&
          sim.bots.some(
            (b) => b.isAmbulance && !b.wrecked && b.y > -105 && b.y < CANVAS_H + 105
          );
        const vvipOnScreen =
          !crashed &&
          sim.bots.some(
            (b) => b.isVvip && !b.wrecked && b.y > -160 && b.y < CANVAS_H + 160
          );
        const damkarOnScreen =
          !crashed &&
          sim.bots.some(
            (b) => b.isDamkar && !b.wrecked && b.y > -160 && b.y < CANVAS_H + 160
          );
        if (crashed) {
          soundFx.setBgmIntense(false);
        }
        soundFx.setAmbulanceSirenActive(ambulanceOnScreen);
        soundFx.setVvipConvoyActive(vvipOnScreen);
        soundFx.setDamkarSirenActive(damkarOnScreen);
      } else {
        soundFx.setBgmIntense(false);
        soundFx.updateEngineAudio(false, 0, 999, 0);
        soundFx.setAmbulanceSirenActive(false);
        soundFx.setVvipConvoyActive(false);
        soundFx.setDamkarSirenActive(false);
      }

      // Draw frame
      if (ctx) {
        const renderPlayerY = PLAYER_Y + sim.playerYOffset;
        const dashStretch = sim.gasFeedback;

        // Road base tinted per street corridor (darkened further in Night Mode)
        ctx.fillStyle = isNightMode ? '#050811' : streetSpec.roadColor;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Sidewalks / shoulders tinted per street corridor
        ctx.fillStyle = isNightMode ? '#070B16' : streetSpec.shoulderColor;
        ctx.fillRect(0, 0, 28, CANVAS_H);
        ctx.fillRect(CANVAS_W - 28, 0, 28, CANVAS_H);

        // Street-specific architectural & corridor scenery
        if (selectedStreet === 'street_1') {
          // Street #1 Sudirman: Wide CBD boulevard, landscaped planters & illuminated office towers
          ctx.fillStyle = '#0F766E';
          ctx.fillRect(23, 0, 4, CANVAS_H);
          ctx.fillRect(CANVAS_W - 27, 0, 4, CANVAS_H);

          // Scrolling office building silhouettes & lit office windows along both shoulders
          const bldgPattern = [84, 112, 76, 98];
          let accY = -160 + (sim.sceneryOffset % 370);
          let bIdx = 0;
          while (accY < CANVAS_H + 140) {
            const bh = bldgPattern[bIdx % bldgPattern.length];
            // Left tower facade
            ctx.fillStyle = bIdx % 2 === 0 ? '#0F172A' : '#1E293B';
            ctx.fillRect(0, accY, 21, bh - 8);
            ctx.fillStyle = bIdx % 2 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(253, 224, 71, 0.35)';
            for (let wy = accY + 6; wy < accY + bh - 16; wy += 12) {
              ctx.fillRect(4, wy, 5, 6);
              ctx.fillRect(12, wy, 5, 6);
            }
            // Right tower facade
            ctx.fillStyle = bIdx % 2 === 0 ? '#1E293B' : '#0F172A';
            ctx.fillRect(CANVAS_W - 21, accY + 18, 21, bh - 8);
            ctx.fillStyle = bIdx % 2 === 0 ? 'rgba(253, 224, 71, 0.35)' : 'rgba(56, 189, 248, 0.45)';
            for (let wy = accY + 24; wy < accY + bh + 2; wy += 12) {
              ctx.fillRect(CANVAS_W - 17, wy, 5, 6);
              ctx.fillRect(CANVAS_W - 9, wy, 5, 6);
            }
            // Boulevard green shade tree between towers
            ctx.fillStyle = '#10B981';
            ctx.beginPath();
            ctx.arc(14, accY + bh + 2, 6, 0, Math.PI * 2);
            ctx.arc(CANVAS_W - 14, accY + bh + 18, 6, 0, Math.PI * 2);
            ctx.fill();

            accY += bh + 10;
            bIdx += 1;
          }

          // Clean white CBD curb lines & subtle lane dividers (slightly elongated during Gas acceleration)
          ctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
          ctx.fillRect(31, 0, 2.5, CANVAS_H);
          ctx.fillRect(CANVAS_W - 33.5, 0, 2.5, CANVAS_H);

          ctx.strokeStyle = 'rgba(248, 250, 252, 0.38)';
          ctx.lineWidth = 3;
          ctx.setLineDash([24 + dashStretch * 10, 24 - dashStretch * 10]);
          ctx.lineDashOffset = -sim.roadOffset;
          [117, 200, 283].forEach((lx) => {
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, CANVAS_H);
            ctx.stroke();
          });
          ctx.setLineDash([]);
        } else if (selectedStreet === 'street_2') {
          // Street #2 Gatot Subroto: Busy arterial corridor with flyover viaduct pillars & shadow bands
          // Concrete viaduct edge barrier & yellow/black arterial curbs
          for (let y = -64 + (sim.roadOffset % 64); y < CANVAS_H; y += 64) {
            ctx.fillStyle = '#F59E0B';
            ctx.fillRect(24, y, 5, 32);
            ctx.fillRect(CANVAS_W - 29, y, 5, 32);
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(24, y + 32, 5, 32);
            ctx.fillRect(CANVAS_W - 29, y + 32, 5, 32);
          }

          // Periodic elevated flyover girder shadows + concrete columns
          for (let py = -160 + (sim.sceneryOffset % 320); py < CANVAS_H + 80; py += 320) {
            // Overhead flyover shadow across asphalt
            ctx.fillStyle = 'rgba(7, 10, 18, 0.36)';
            ctx.fillRect(28, py - 14, CANVAS_W - 56, 34);
            ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
            ctx.fillRect(28, py - 14, CANVAS_W - 56, 3);

            // Concrete flyover support pillars on both sides
            ctx.fillStyle = '#475569';
            ctx.fillRect(2, py - 12, 20, 26);
            ctx.fillRect(CANVAS_W - 22, py - 12, 20, 26);
            ctx.fillStyle = '#64748B';
            ctx.fillRect(4, py - 10, 16, 6);
            ctx.fillRect(CANVAS_W - 20, py - 10, 16, 6);
          }

          // TransJakarta arterial lane separator (slightly elongated during Gas acceleration)
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
          ctx.lineWidth = 3;
          ctx.setLineDash([18 + dashStretch * 7, 14 - dashStretch * 7]);
          ctx.lineDashOffset = -sim.roadOffset;
          ctx.beginPath();
          ctx.moveTo(117, 0);
          ctx.lineTo(117, CANVAS_H);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(248, 250, 252, 0.34)';
          ctx.setLineDash([22 + dashStretch * 9, 22 - dashStretch * 9]);
          ctx.lineDashOffset = -sim.roadOffset;
          [200, 283].forEach((lx) => {
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, CANVAS_H);
            ctx.stroke();
          });
          ctx.setLineDash([]);
        } else {
          // Street #3 JORR: High-speed outer ring tollway with steel guardrails, yellow shoulder lines & lamp poles
          // Galvanized steel guardrails on left & right shoulders
          ctx.fillStyle = '#64748B';
          ctx.fillRect(19, 0, 6, CANVAS_H);
          ctx.fillRect(CANVAS_W - 25, 0, 6, CANVAS_H);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(21, 0, 2, CANVAS_H);
          ctx.fillRect(CANVAS_W - 23, 0, 2, CANVAS_H);

          // Toll yellow inner shoulder markings
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(30, 0, 3, CANVAS_H);
          ctx.fillRect(CANVAS_W - 33, 0, 3, CANVAS_H);

          // Guardrail posts, reflective highway studs & toll light poles
          for (let y = -80 + (sim.sceneryOffset % 160); y < CANVAS_H + 40; y += 160) {
            ctx.fillStyle = '#F59E0B';
            ctx.fillRect(20, y, 5, 8);
            ctx.fillRect(CANVAS_W - 25, y, 5, 8);
            // Highway light pole mast & warm glow pool
            ctx.fillStyle = '#475569';
            ctx.fillRect(3, y + 40, 14, 5);
            ctx.fillRect(CANVAS_W - 17, y + 40, 14, 5);
            ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
            ctx.beginPath();
            ctx.arc(24, y + 42, 11, 0, Math.PI * 2);
            ctx.arc(CANVAS_W - 24, y + 42, 11, 0, Math.PI * 2);
            ctx.fill();
          }

          // Long high-speed toll lane dashes (slightly elongated during Gas acceleration)
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
          ctx.lineWidth = 3;
          ctx.setLineDash([32 + dashStretch * 9, 20 - dashStretch * 9]);
          ctx.lineDashOffset = -sim.roadOffset;
          [117, 200, 283].forEach((lx) => {
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx, CANVAS_H);
            ctx.stroke();
          });
          ctx.setLineDash([]);
        }

        // Subtle translucent wind/speed streaks along left & right highway edges when accelerating or cruising fast
        const streakStrength = Math.min(
          1,
          sim.gasFeedback * 0.85 + Math.max(0, (sim.speedKmh - 95) / 65) * 0.35
        );
        if (streakStrength > 0.04) {
          const streakScroll = (now * (0.48 + streakStrength * 0.42)) % 680;
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 0; i < 11; i++) {
            const baseSeed = i * 71;
            const sy = ((baseSeed + streakScroll) % (CANVAS_H + 90)) - 60;
            const sLen = (26 + (i % 4) * 12) * (0.65 + streakStrength * 0.65);
            const alpha = (0.09 + (i % 3) * 0.04) * streakStrength;
            const inset = 34 + (i % 3) * 7;
            ctx.strokeStyle =
              i % 2 === 0
                ? `rgba(226, 232, 240, ${alpha.toFixed(3)})`
                : `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
            ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.2;
            ctx.beginPath();
            ctx.moveTo(inset, sy);
            ctx.lineTo(inset, sy + sLen);
            ctx.moveTo(CANVAS_W - inset, (sy + 35) % (CANVAS_H + 60));
            ctx.lineTo(CANVAS_W - inset, ((sy + 35) % (CANVAS_H + 60)) + sLen);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Zebra Cross markings rendered ahead of vehicle pile-ups (non-mogok)
        for (const zc of sim.zebraCrosses) {
          if (zc.y < -60 || zc.y > CANVAS_H + 60) continue;
          // Crisp white zebra stripes spanning all 4 lanes
          ctx.fillStyle = 'rgba(248, 250, 252, 0.84)';
          const startX = 36;
          const endX = CANVAS_W - 36;
          const stripeW = 24;
          const gapW = 18;
          for (let sx = startX; sx + stripeW <= endX; sx += stripeW + gapW) {
            ctx.fillRect(sx, zc.y - 16, stripeW, 30);
          }
          // Solid white stop line behind the zebra cross
          ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
          ctx.fillRect(32, zc.y + 20, CANVAS_W - 64, 4);

          // Curb crossing beacon posts
          const pulse = Math.floor(now / 260) % 2 === 0;
          ctx.fillStyle = pulse ? '#F59E0B' : '#FEF3C7';
          ctx.fillRect(9, zc.y - 6, 10, 10);
          ctx.fillRect(CANVAS_W - 19, zc.y - 6, 10, 10);
        }

        // Highlight open adjacent gap lane when stopped/blocked in Traffic Jam!
        if (
          gameState === 'PLAYING' &&
          selectedMode === 'traffic_jam' &&
          (sim.stoppedBehindJam || sim.blockedAhead)
        ) {
          const highlightLane = (laneIdx: number, label: string) => {
            const cx = LANE_CENTERS[laneIdx];
            ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
            ctx.fillRect(cx - 38, renderPlayerY - 120, 76, 175);
            ctx.strokeStyle = '#10B981';
            ctx.lineWidth = 2;
            ctx.strokeRect(cx - 38, renderPlayerY - 120, 76, 175);
            ctx.fillStyle = '#34D399';
            ctx.font = '700 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(label, cx, renderPlayerY - 5);
          };
          if (sim.leftGapOpen) highlightLane(sim.lane - 1, '← GAP OPEN');
          if (sim.rightGapOpen) highlightLane(sim.lane + 1, 'GAP OPEN →');
        }

        // Wrong way warning stripes
        if (selectedMode === 'wrong_way') {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
          ctx.fillRect(29, 0, CANVAS_W - 58, CANVAS_H);
        }

        // Ghost challenge target line when within 60m
        if (activeChallenge && !sim.passedChallenge) {
          const diffM = activeChallenge.targetMeters - sim.distanceMeters;
          if (diffM > -15 && diffM < 45) {
            const lineY = renderPlayerY - diffM * 12;
            ctx.strokeStyle = '#10B981';
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(30, lineY);
            ctx.lineTo(CANVAS_W - 30, lineY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#065F46';
            ctx.fillRect(88, lineY - 22, 224, 20);
            ctx.fillStyle = '#ECFDF5';
            ctx.font = '600 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(
              `GHOST @${activeChallenge.playerHandle} (${activeChallenge.targetMeters}m)`,
              CANVAS_W / 2,
              lineY - 8
            );
          }
        }

        // Coins
        for (const coin of sim.coins) {
          const cx = LANE_CENTERS[coin.lane];
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(cx, coin.y, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FEF3C7';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#78350F';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('Rp', cx, coin.y + 3);
        }

        // Collectible Power-Up Pickups (+1 Power-Up & +1 Armor)
        for (const item of sim.powerUpPickups) {
          const ix = LANE_CENTERS[item.lane];
          const pulse = Math.sin(now / 130) * 2.5;
          const colors =
            item.kind === 'police'
              ? { outer: 'rgba(56, 189, 248, 0.28)', core: '#0284C7', border: '#BAE6FD', short: 'PATWAL' }
              : item.kind === 'helicopter'
              ? { outer: 'rgba(239, 68, 68, 0.28)', core: '#1D4ED8', border: '#FACC15', short: 'MANG' }
              : { outer: 'rgba(192, 132, 252, 0.32)', core: '#7C3AED', border: '#E9D5FF', short: 'THANOS' };

          // Glowing aura
          ctx.fillStyle = colors.outer;
          ctx.beginPath();
          ctx.arc(ix, item.y, 22 + pulse, 0, Math.PI * 2);
          ctx.fill();

          // Core diamond/circle badge
          ctx.fillStyle = colors.core;
          ctx.beginPath();
          ctx.arc(ix, item.y, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = colors.border;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 8px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(colors.short, ix, item.y + 3);

          // Micro tag indicating +1 Armor bonus
          ctx.fillStyle = '#34D399';
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.fillText('+1 ARMOR', ix, item.y - 23);
        }

        // Rear-view Supir Gila lane warning indicator at bottom edge
        if (
          gameState === 'PLAYING' &&
          sim.powerBotWarningTimer > 0 &&
          sim.powerBotWarningLane >= 0
        ) {
          const wx = LANE_CENTERS[sim.powerBotWarningLane];
          const flash = Math.floor(now / 65) % 2 === 0;
          ctx.fillStyle = flash ? 'rgba(56, 189, 248, 0.22)' : 'rgba(37, 99, 235, 0.14)';
          ctx.fillRect(wx - 38, 0, 76, CANVAS_H);
          ctx.fillStyle = flash ? '#0EA5E9' : '#1E293B';
          ctx.beginPath();
          ctx.roundRect(wx - 38, CANVAS_H - 36, 76, 26, 6);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('▲ SUPIR GILA', wx, CANVAS_H - 19);
        }

        // Priority Event: Emergency Ambulance lane warning indicator
        if (
          gameState === 'PLAYING' &&
          sim.ambulanceWarningTimer > 0 &&
          sim.ambulanceWarningLane >= 0
        ) {
          const wx = LANE_CENTERS[sim.ambulanceWarningLane];
          const flash = Math.floor(now / 110) % 2 === 0;
          ctx.fillStyle = flash ? 'rgba(239, 68, 68, 0.22)' : 'rgba(255, 255, 255, 0.14)';
          ctx.fillRect(wx - 38, 0, 76, CANVAS_H);
          ctx.fillStyle = flash ? '#DC2626' : '#FFFFFF';
          ctx.beginPath();
          const badgeY = sim.ambulanceFromAhead ? 10 : CANVAS_H - 36;
          ctx.roundRect(wx - 38, badgeY, 76, 26, 6);
          ctx.fill();
          ctx.fillStyle = flash ? '#FFFFFF' : '#DC2626';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(
            sim.ambulanceFromAhead ? '▼ AMBULANS' : '▲ AMBULANS',
            wx,
            badgeY + 17
          );
        }

        // Priority Event: Iring-iringan Pejabat (VVIP 3-Lane Convoy) warning overlay + Open Edge Lane hint
        if (
          gameState === 'PLAYING' &&
          sim.vvipWarningTimer > 0 &&
          sim.vvipLanes.length === 3
        ) {
          const flash = Math.floor(now / 120) % 2 === 0;
          const badgeY = sim.vvipFromAhead ? 10 : CANVAS_H - 36;
          for (const vLane of sim.vvipLanes) {
            const wx = LANE_CENTERS[vLane];
            ctx.fillStyle = flash ? 'rgba(59, 130, 246, 0.2)' : 'rgba(239, 68, 68, 0.16)';
            ctx.fillRect(wx - 38, 0, 76, CANVAS_H);
            ctx.fillStyle = flash ? '#1D4ED8' : '#DC2626';
            ctx.beginPath();
            ctx.roundRect(wx - 36, badgeY, 72, 26, 6);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '700 9px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(sim.vvipFromAhead ? '▼ VVIP' : '▲ VVIP', wx, badgeY + 17);
          }
          const ox = LANE_CENTERS[sim.vvipOpenLane];
          ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
          ctx.fillRect(ox - 38, 0, 76, CANVAS_H);
          ctx.fillStyle = '#065F46';
          ctx.beginPath();
          ctx.roundRect(ox - 36, badgeY, 72, 26, 6);
          ctx.fill();
          ctx.fillStyle = '#34D399';
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('AMAN', ox, badgeY + 17);
        }

        // Priority Event: Damkar Fire Engine lane warning indicator
        if (
          gameState === 'PLAYING' &&
          sim.damkarWarningTimer > 0 &&
          sim.damkarLanes.length > 0
        ) {
          const flash = Math.floor(now / 100) % 2 === 0;
          const badgeY = sim.damkarFromAhead ? 10 : CANVAS_H - 36;
          for (const dLane of sim.damkarLanes) {
            const wx = LANE_CENTERS[dLane];
            ctx.fillStyle = flash ? 'rgba(239, 68, 68, 0.22)' : 'rgba(245, 158, 11, 0.16)';
            ctx.fillRect(wx - 38, 0, 76, CANVAS_H);
            ctx.fillStyle = flash ? '#DC2626' : '#D97706';
            ctx.beginPath();
            ctx.roundRect(wx - 38, badgeY, 76, 26, 6);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(sim.damkarFromAhead ? '▼ DAMKAR' : '▲ DAMKAR', wx, badgeY + 17);
          }
        }

        // Bot vehicles (distinct low-poly top-down silhouettes)
        for (const bot of sim.bots) {
          const bx = bot.visualX;

          drawVehicleTopDown(ctx, {
            x: bx,
            y: bot.y,
            color: bot.color,
            accentColor: '#CBD5E1',
            vehicleKind: bot.vehicleKind || 'sedan',
            width: bot.width,
            height: bot.height,
            isPlayer: false,
            isBraking: Math.abs(bot.speedKmh) <= 4,
            isWrongWay: selectedMode === 'wrong_way' && !bot.isPowerBot,
            isMogok: Boolean(bot.isMogok && !bot.wrecked),
            isPowerBot: Boolean(bot.isPowerBot),
            isAmbulance: Boolean(bot.isAmbulance),
            turnSignalDir: bot.turnSignalDir,
            spinRad: bot.spinRad ?? 0,
            scale: bot.flyScale ?? 1,
            trailerColor: bot.trailerColor,
            now,
          });

          // Defer bot shout-out balloons until after Night Mode darkness overlay
        }

        // Subtle exhaust puffs when accelerating (drawn behind player car)
        for (const ep of sim.exhaustParticles) {
          const t = ep.life / ep.maxLife;
          const alpha = (1 - t) * 0.32;
          ctx.fillStyle = `rgba(203, 213, 225, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, ep.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Detailed Indonesian Patwal police escort visual ahead of player (collision bounds unchanged)
        if (sim.activePowerUp === 'police') {
          drawPatwalEscortVehicle(ctx, sim.visualX, renderPlayerY - 115, now, renderPlayerY);
        }

        // Player vehicle (distinct top-down silhouette for Car #1-#9)
        const pDim = PLAYER_DIMENSIONS[selectedCar.id] || { w: 46, h: 80 };
        const isSupermang = sim.activePowerUp === 'helicopter';
        const playerScale = isSupermang ? 1.18 : 1;
        const playerAlpha =
          sim.invulnTimer > 0 && Math.floor(now / 90) % 2 === 0 && !isSupermang ? 0.55 : 1;
        const playerWobbleX =
          gameState === 'PLAYING'
            ? sim.sabar <= 0
              ? Math.sin(now * 0.042) * 3.0 + Math.cos(now * 0.071) * 1.4
              : sim.sabar <= 10
              ? Math.sin(now * 0.032) * 1.7 + Math.sin(now * 0.053) * 0.8
              : 0
            : 0;
        const playerWobbleSpin =
          gameState === 'PLAYING'
            ? sim.sabar <= 0
              ? Math.sin(now * 0.036) * 0.065 + sim.chaosDriftOffset * 0.0028
              : sim.sabar <= 10
              ? Math.sin(now * 0.029) * 0.032
              : 0
            : 0;

        drawVehicleTopDown(ctx, {
          x: sim.visualX + playerWobbleX,
          y: renderPlayerY,
          color: selectedCar.color,
          accentColor: selectedCar.accentColor,
          carId: selectedCar.id,
          width: pDim.w,
          height: pDim.h,
          isPlayer: true,
          isBraking: sim.brakePressed || sim.speedKmh <= 2,
          isWrongWay: false,
          isSupermang,
          spinRad: playerWobbleSpin,
          scale: playerScale,
          alpha: playerAlpha,
          now,
        });

        // Mode Malam: Low-visibility darkness mask + glowing vehicle lights
        if (isNightMode) {
          if (!lightCanvasRef.current) {
            const lc = document.createElement('canvas');
            lc.width = CANVAS_W;
            lc.height = CANVAS_H;
            lightCanvasRef.current = lc;
          }
          const lightCanvas = lightCanvasRef.current;
          const lctx = lightCanvas.getContext('2d');
          if (lctx) {
            lctx.globalCompositeOperation = 'source-over';
            lctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
            // Deep midnight darkness (very low ambient visibility; snap flash briefly brightens)
            const flashLift = sim.thanosFlashTimer > 0 ? (sim.thanosFlashTimer / 0.85) * 0.45 : 0;
            lctx.fillStyle = `rgba(2, 4, 12, ${Math.max(0.45, 0.94 - flashLift)})`;
            lctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

            // Punch light cones & glows out of the darkness mask
            lctx.globalCompositeOperation = 'destination-out';

            const punchRadial = (lx: number, ly: number, r: number, strength = 1) => {
              const g = lctx.createRadialGradient(lx, ly, r * 0.12, lx, ly, r);
              g.addColorStop(0, `rgba(255,255,255,${strength})`);
              g.addColorStop(0.55, `rgba(255,255,255,${strength * 0.48})`);
              g.addColorStop(1, 'rgba(255,255,255,0)');
              lctx.fillStyle = g;
              lctx.beginPath();
              lctx.arc(lx, ly, r, 0, Math.PI * 2);
              lctx.fill();
            };

            const punchCone = (
              cx: number,
              cy: number,
              length: number,
              spreadEnd: number,
              dir: -1 | 1,
              strength = 0.95
            ) => {
              const tipY = cy + dir * length;
              const grad = lctx.createLinearGradient(cx, cy, cx, tipY);
              grad.addColorStop(0, `rgba(255,255,255,${strength})`);
              grad.addColorStop(0.5, `rgba(255,255,255,${strength * 0.55})`);
              grad.addColorStop(1, 'rgba(255,255,255,0)');
              lctx.fillStyle = grad;
              lctx.beginPath();
              lctx.moveTo(cx - 10, cy);
              lctx.lineTo(cx + 10, cy);
              lctx.lineTo(cx + spreadEnd, tipY);
              lctx.lineTo(cx - spreadEnd, tipY);
              lctx.closePath();
              lctx.fill();
            };

            // Player headlights & soft local car glow
            const pFrontY = renderPlayerY - pDim.h / 2;
            const pRearY = renderPlayerY + pDim.h / 2;
            punchCone(sim.visualX - 11, pFrontY, 240, 44, -1, 0.98);
            punchCone(sim.visualX + 11, pFrontY, 240, 44, -1, 0.98);
            punchRadial(sim.visualX, renderPlayerY, isSupermang ? 76 : 52, 0.88);
            punchRadial(sim.visualX, pRearY, 28, 0.72);

            if (sim.activePowerUp === 'police') {
              const py = renderPlayerY - 115;
              punchCone(sim.visualX, py - 30, 170, 58, -1, 0.9);
              punchRadial(sim.visualX, py, 64, 0.9);
            }

            // Bot headlights, taillights, brake glows, mogok hazards & Supir Gila beams
            for (const bot of sim.bots) {
              if (bot.wrecked) {
                punchRadial(bot.visualX, bot.y, 44, 0.75);
                continue;
              }
              const isOncoming = selectedMode === 'wrong_way' && !bot.isPowerBot;
              const isBraking = Math.abs(bot.speedKmh) <= 4;
              if (bot.isMogok) {
                // Keep stalled car body clearly visible without diagonal/triangular headlight beams
                punchRadial(bot.visualX, bot.y, 46, 0.86);
                if (Math.floor(now / 400) % 2 === 0) {
                  const ox = bot.width * 0.38;
                  const oy = bot.height * 0.42;
                  punchRadial(bot.visualX - ox, bot.y - oy, 20, 0.85);
                  punchRadial(bot.visualX + ox, bot.y - oy, 20, 0.85);
                  punchRadial(bot.visualX - ox, bot.y + oy, 20, 0.85);
                  punchRadial(bot.visualX + ox, bot.y + oy, 20, 0.85);
                }
              } else if (isOncoming) {
                punchCone(bot.visualX - 10, bot.y + bot.height / 2, 165, 34, 1, 0.95);
                punchCone(bot.visualX + 10, bot.y + bot.height / 2, 165, 34, 1, 0.95);
                punchRadial(bot.visualX, bot.y + bot.height / 2, 32, 0.95);
                punchRadial(bot.visualX, bot.y - bot.height / 2, 20, 0.55);
              } else {
                const isPriorityBright = Boolean(
                  bot.isPowerBot || bot.isAmbulance || bot.isVvip || bot.isDamkar
                );
                const beamLen = isPriorityBright ? 195 : 95;
                punchCone(
                  bot.visualX,
                  bot.y - bot.height / 2,
                  beamLen,
                  isPriorityBright ? 40 : 26,
                  -1,
                  isPriorityBright ? 0.96 : 0.65
                );
                punchRadial(bot.visualX, bot.y + bot.height / 2, isBraking ? 38 : 28, isBraking ? 0.92 : 0.78);
              }
              if (bot.isPowerBot) {
                punchRadial(bot.visualX, bot.y, 58, 0.92);
              }
              if (bot.isAmbulance || bot.isVvip) {
                punchRadial(bot.visualX, bot.y, 68, 0.96);
              }
              if (bot.isDamkar) {
                punchRadial(bot.visualX, bot.y, 82, 0.98);
              }
            }

            // Pickups, coins & zebra cross beacons remain faintly visible
            for (const item of sim.powerUpPickups) {
              punchRadial(LANE_CENTERS[item.lane], item.y, 44, 0.85);
            }
            for (const coin of sim.coins) {
              punchRadial(LANE_CENTERS[coin.lane], coin.y, 20, 0.6);
            }
            for (const zc of sim.zebraCrosses) {
              if (zc.y > -40 && zc.y < CANVAS_H + 40) {
                punchRadial(14, zc.y, 28, 0.7);
                punchRadial(CANVAS_W - 14, zc.y, 28, 0.7);
              }
            }

            ctx.drawImage(lightCanvas, 0, 0);
          }

          // Additive emissive car lights drawn OVER the darkness mask so lamps pop clearly
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          // Player headlight beams + bulbs + taillights
          const pFrontY = renderPlayerY - pDim.h / 2;
          const pRearY = renderPlayerY + pDim.h / 2;
          const pBeamGrad = ctx.createLinearGradient(sim.visualX, pFrontY, sim.visualX, pFrontY - 235);
          pBeamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.24)');
          pBeamGrad.addColorStop(0.6, 'rgba(254, 243, 199, 0.08)');
          pBeamGrad.addColorStop(1, 'rgba(254, 243, 199, 0)');
          ctx.fillStyle = pBeamGrad;
          ctx.beginPath();
          ctx.moveTo(sim.visualX - pDim.w * 0.34, pFrontY);
          ctx.lineTo(sim.visualX + pDim.w * 0.34, pFrontY);
          ctx.lineTo(sim.visualX + 54, pFrontY - 235);
          ctx.lineTo(sim.visualX - 54, pFrontY - 235);
          ctx.closePath();
          ctx.fill();

          // Player crisp headlight & taillight bulbs
          ctx.fillStyle = 'rgba(254, 252, 232, 0.9)';
          ctx.beginPath();
          ctx.arc(sim.visualX - pDim.w * 0.3, pFrontY + 2, 4.5, 0, Math.PI * 2);
          ctx.arc(sim.visualX + pDim.w * 0.3, pFrontY + 2, 4.5, 0, Math.PI * 2);
          ctx.fill();

          const pBraking = sim.brakePressed || sim.speedKmh <= 2;
          ctx.fillStyle = pBraking ? 'rgba(239, 68, 68, 0.9)' : 'rgba(220, 38, 38, 0.65)';
          ctx.beginPath();
          ctx.arc(sim.visualX - pDim.w * 0.3, pRearY - 2, pBraking ? 6 : 4, 0, Math.PI * 2);
          ctx.arc(sim.visualX + pDim.w * 0.3, pRearY - 2, pBraking ? 6 : 4, 0, Math.PI * 2);
          ctx.fill();

          // Bot emissive headlights, taillights, brake glows, mogok hazards & Supir Gila strobes
          for (const bot of sim.bots) {
            const bx = bot.visualX;
            const bw = bot.width;
            const bh = bot.height;
            const isOncoming = selectedMode === 'wrong_way' && !bot.isPowerBot;
            const isBraking = Math.abs(bot.speedKmh) <= 4;

            if (bot.isMogok && !bot.wrecked) {
              // 4 crisp circular radial-glow amber/orange corner hazard orbs pulsing every ~400ms
              if (Math.floor(now / 400) % 2 === 0) {
                const ox = bw * 0.38;
                const oy = bh * 0.42;
                const corners = [
                  [bx - ox, bot.y - oy],
                  [bx + ox, bot.y - oy],
                  [bx - ox, bot.y + oy],
                  [bx + ox, bot.y + oy],
                ];
                for (const [cx, cy] of corners) {
                  const orbGrad = ctx.createRadialGradient(cx, cy, 1.5, cx, cy, 16);
                  orbGrad.addColorStop(0, 'rgba(254, 240, 138, 0.98)');
                  orbGrad.addColorStop(0.28, 'rgba(245, 158, 11, 0.9)');
                  orbGrad.addColorStop(0.65, 'rgba(234, 88, 12, 0.35)');
                  orbGrad.addColorStop(1, 'rgba(234, 88, 12, 0)');
                  ctx.fillStyle = orbGrad;
                  ctx.beginPath();
                  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            } else if (isOncoming && !bot.wrecked) {
              // Bright oncoming headlight beams pointing downward toward player
              const bGrad = ctx.createLinearGradient(bx, bot.y + bh / 2, bx, bot.y + bh / 2 + 160);
              bGrad.addColorStop(0, 'rgba(254, 249, 195, 0.3)');
              bGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
              ctx.fillStyle = bGrad;
              ctx.beginPath();
              ctx.moveTo(bx - bw * 0.34, bot.y + bh / 2);
              ctx.lineTo(bx + bw * 0.34, bot.y + bh / 2);
              ctx.lineTo(bx + 36, bot.y + bh / 2 + 160);
              ctx.lineTo(bx - 36, bot.y + bh / 2 + 160);
              ctx.closePath();
              ctx.fill();

              ctx.fillStyle = 'rgba(254, 252, 232, 0.95)';
              ctx.beginPath();
              ctx.arc(bx - bw * 0.28, bot.y + bh / 2 - 2, 5, 0, Math.PI * 2);
              ctx.arc(bx + bw * 0.28, bot.y + bh / 2 - 2, 5, 0, Math.PI * 2);
              ctx.fill();
            } else {
              // Glowing red taillights / brake glow
              ctx.fillStyle = isBraking ? 'rgba(239, 68, 68, 0.95)' : 'rgba(239, 68, 68, 0.72)';
              ctx.beginPath();
              ctx.arc(bx - bw * 0.28, bot.y + bh / 2 - 2, isBraking ? 6.5 : 4.2, 0, Math.PI * 2);
              ctx.arc(bx + bw * 0.28, bot.y + bh / 2 - 2, isBraking ? 6.5 : 4.2, 0, Math.PI * 2);
              ctx.fill();

              // Subtle forward headlight spill on asphalt
              if (!bot.wrecked) {
                const fGrad = ctx.createLinearGradient(bx, bot.y - bh / 2, bx, bot.y - bh / 2 - (bot.isPowerBot ? 180 : 88));
                fGrad.addColorStop(0, bot.isPowerBot ? 'rgba(254, 240, 138, 0.34)' : 'rgba(254, 249, 195, 0.14)');
                fGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
                ctx.fillStyle = fGrad;
                ctx.beginPath();
                ctx.moveTo(bx - bw * 0.32, bot.y - bh / 2);
                ctx.lineTo(bx + bw * 0.32, bot.y - bh / 2);
                ctx.lineTo(bx + 28, bot.y - bh / 2 - (bot.isPowerBot ? 180 : 88));
                ctx.lineTo(bx - 28, bot.y - bh / 2 - (bot.isPowerBot ? 180 : 88));
                ctx.closePath();
                ctx.fill();
              }
            }

            if (bot.isPowerBot && !bot.wrecked) {
              // Rapid wig-wag electric blue LED strobes hidden in front grille/bumper
              const wigPhase = Math.floor(now / 65) % 2 === 0;
              const strobeX = wigPhase ? bx - 8 : bx + 8;
              const strobeY = bot.y - bh / 2 + 3;
              const gHalo = ctx.createRadialGradient(strobeX, strobeY, 2, strobeX, strobeY, 24);
              gHalo.addColorStop(0, 'rgba(224, 242, 254, 0.98)');
              gHalo.addColorStop(0.32, 'rgba(56, 189, 248, 0.88)');
              gHalo.addColorStop(1, 'rgba(37, 99, 235, 0)');
              ctx.fillStyle = gHalo;
              ctx.beginPath();
              ctx.arc(strobeX, strobeY, 24, 0, Math.PI * 2);
              ctx.fill();

              const wigBeam = ctx.createLinearGradient(strobeX, strobeY, strobeX, strobeY - 90);
              wigBeam.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
              wigBeam.addColorStop(1, 'rgba(37, 99, 235, 0)');
              ctx.fillStyle = wigBeam;
              ctx.beginPath();
              ctx.moveTo(strobeX - 6, strobeY);
              ctx.lineTo(strobeX + 6, strobeY);
              ctx.lineTo(strobeX + 24, strobeY - 90);
              ctx.lineTo(strobeX - 24, strobeY - 90);
              ctx.closePath();
              ctx.fill();
            }

            if (bot.isAmbulance && !bot.wrecked) {
              // Red-and-white roof rotator lightbar radial glow halos in Night Mode
              const rotPhase = Math.floor(now / 110) % 2 === 0;
              const barY = isOncoming ? bot.y + bh / 2 - 34 : bot.y - bh / 2 + 34;
              const lRed = isOncoming ? !rotPhase : rotPhase;
              const lGrad = ctx.createRadialGradient(bx - 9, barY, 2, bx - 9, barY, 28);
              lGrad.addColorStop(0, lRed ? 'rgba(254, 202, 202, 0.96)' : 'rgba(255, 255, 255, 0.96)');
              lGrad.addColorStop(0.35, lRed ? 'rgba(239, 68, 68, 0.82)' : 'rgba(226, 232, 240, 0.72)');
              lGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = lGrad;
              ctx.beginPath();
              ctx.arc(bx - 9, barY, 28, 0, Math.PI * 2);
              ctx.fill();

              const rGrad = ctx.createRadialGradient(bx + 9, barY, 2, bx + 9, barY, 28);
              rGrad.addColorStop(0, !lRed ? 'rgba(254, 202, 202, 0.96)' : 'rgba(255, 255, 255, 0.96)');
              rGrad.addColorStop(0.35, !lRed ? 'rgba(239, 68, 68, 0.82)' : 'rgba(226, 232, 240, 0.72)');
              rGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = rGrad;
              ctx.beginPath();
              ctx.arc(bx + 9, barY, 28, 0, Math.PI * 2);
              ctx.fill();
            }

            if (bot.isPowerBot && !bot.wrecked && bot.turnSignalDir && Math.floor(now / 90) % 2 === 0) {
              const sx = bot.turnSignalDir < 0 ? bx - bw / 2 : bx + bw / 2;
              const sigGlow = ctx.createRadialGradient(sx, bot.y - bh * 0.25, 2, sx, bot.y - bh * 0.25, 16);
              sigGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
              sigGlow.addColorStop(0.4, 'rgba(245, 158, 11, 0.75)');
              sigGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
              ctx.fillStyle = sigGlow;
              ctx.beginPath();
              ctx.arc(sx, bot.y - bh * 0.25, 16, 0, Math.PI * 2);
              ctx.fill();
            }

            if (bot.isVvip && bot.vvipRole === 'patwal' && !bot.wrecked) {
              const strobeA = Math.floor(now / 120) % 2 === 0;
              const lRgb = strobeA ? '239, 68, 68' : '59, 130, 246';
              const rRgb = strobeA ? '59, 130, 246' : '239, 68, 68';
              const lGrad = ctx.createRadialGradient(bx - 8, bot.y - 2, 2, bx - 8, bot.y - 2, 26);
              lGrad.addColorStop(0, `rgba(${lRgb}, 0.95)`);
              lGrad.addColorStop(1, `rgba(${lRgb}, 0)`);
              ctx.fillStyle = lGrad;
              ctx.beginPath();
              ctx.arc(bx - 8, bot.y - 2, 26, 0, Math.PI * 2);
              ctx.fill();

              const rGrad = ctx.createRadialGradient(bx + 8, bot.y - 2, 2, bx + 8, bot.y - 2, 26);
              rGrad.addColorStop(0, `rgba(${rRgb}, 0.95)`);
              rGrad.addColorStop(1, `rgba(${rRgb}, 0)`);
              ctx.fillStyle = rGrad;
              ctx.beginPath();
              ctx.arc(bx + 8, bot.y - 2, 26, 0, Math.PI * 2);
              ctx.fill();
            }

            if (bot.isDamkar && !bot.wrecked) {
              const rotPhase = Math.floor(now / 100) % 2 === 0;
              const barY = isOncoming ? bot.y + bh / 2 - 30 : bot.y - bh / 2 + 30;
              const lRgb = rotPhase ? '239, 68, 68' : '245, 158, 11';
              const rRgb = rotPhase ? '245, 158, 11' : '239, 68, 68';
              const lGrad = ctx.createRadialGradient(bx - 11, barY, 2, bx - 11, barY, 32);
              lGrad.addColorStop(0, `rgba(${lRgb}, 0.98)`);
              lGrad.addColorStop(1, `rgba(${lRgb}, 0)`);
              ctx.fillStyle = lGrad;
              ctx.beginPath();
              ctx.arc(bx - 11, barY, 32, 0, Math.PI * 2);
              ctx.fill();

              const rGrad = ctx.createRadialGradient(bx + 11, barY, 2, bx + 11, barY, 32);
              rGrad.addColorStop(0, `rgba(${rRgb}, 0.98)`);
              rGrad.addColorStop(1, `rgba(${rRgb}, 0)`);
              ctx.fillStyle = rGrad;
              ctx.beginPath();
              ctx.arc(bx + 11, barY, 32, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          if (sim.activePowerUp === 'police') {
            const py = renderPlayerY - 115;
            const strobeA = Math.floor(now / 120) % 2 === 0;
            const leftRgb = strobeA ? '239, 68, 68' : '37, 99, 235';
            const rightRgb = strobeA ? '37, 99, 235' : '239, 68, 68';
            // Dual red/blue roof strobe halos
            const lStrobe = ctx.createRadialGradient(sim.visualX - 8, py - 2, 2, sim.visualX - 8, py - 2, 28);
            lStrobe.addColorStop(0, `rgba(${leftRgb}, 0.92)`);
            lStrobe.addColorStop(1, `rgba(${leftRgb}, 0)`);
            ctx.fillStyle = lStrobe;
            ctx.beginPath();
            ctx.arc(sim.visualX - 8, py - 2, 28, 0, Math.PI * 2);
            ctx.fill();

            const rStrobe = ctx.createRadialGradient(sim.visualX + 8, py - 2, 2, sim.visualX + 8, py - 2, 28);
            rStrobe.addColorStop(0, `rgba(${rightRgb}, 0.92)`);
            rStrobe.addColorStop(1, `rgba(${rightRgb}, 0)`);
            ctx.fillStyle = rStrobe;
            ctx.beginPath();
            ctx.arc(sim.visualX + 8, py - 2, 28, 0, Math.PI * 2);
            ctx.fill();

            // Wig-wag front headlight glows
            const wigX = strobeA ? sim.visualX - 13 : sim.visualX + 13;
            const wigRgb = strobeA ? '239, 68, 68' : '59, 130, 246';
            const wigBeam = ctx.createLinearGradient(wigX, py - 35, wigX, py - 185);
            wigBeam.addColorStop(0, `rgba(${wigRgb}, 0.42)`);
            wigBeam.addColorStop(1, `rgba(${wigRgb}, 0)`);
            ctx.fillStyle = wigBeam;
            ctx.beginPath();
            ctx.moveTo(wigX - 6, py - 35);
            ctx.lineTo(wigX + 6, py - 35);
            ctx.lineTo(wigX + 26, py - 185);
            ctx.lineTo(wigX - 26, py - 185);
            ctx.closePath();
            ctx.fill();
          }

          ctx.restore();
        }

        // Thanos Snap Purple Shockwave Ring
        if (sim.thanosFlashTimer > 0) {
          const progress = 1 - sim.thanosFlashTimer / 0.85;
          const radius = 24 + progress * 420;
          ctx.save();
          ctx.fillStyle = `rgba(192, 132, 252, ${0.28 * (1 - progress)})`;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
          ctx.strokeStyle = `rgba(216, 180, 254, ${0.95 * (1 - progress)})`;
          ctx.lineWidth = 6 * (1 - progress) + 2;
          ctx.beginPath();
          ctx.arc(sim.visualX, renderPlayerY, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Bot shout-out balloons (kept legible above night layer)
        for (const bot of sim.bots) {
          if (bot.shoutOut && bot.shoutTimer && bot.shoutTimer > 0) {
            const bx = bot.visualX;
            const h = bot.height;
            const balloonX = bot.wrecked ? Math.max(76, Math.min(CANVAS_W - 76, bx)) : bx;
            const balloonY = bot.wrecked
              ? Math.max(36, Math.min(CANVAS_H - 22, bot.y - h / 2 - 14))
              : bot.y - h / 2 - 14;
            drawSpeechBalloon(
              ctx,
              balloonX,
              balloonY,
              bot.shoutOut,
              bot.isPowerBot || bot.isDamkar ? '#FEE2E2' : '#FFFFFF',
              bot.isPowerBot || bot.isDamkar ? '#991B1B' : '#0F172A'
            );
          }
        }

        // Player speech balloon
        const hasPlayerShout = Boolean(sim.playerShout && sim.playerShoutTimer > 0);
        if (hasPlayerShout) {
          drawSpeechBalloon(
            ctx,
            sim.visualX,
            renderPlayerY - 54,
            sim.playerShout,
            sim.sabar <= 10 ? '#FEE2E2' : '#FEF3C7',
            sim.sabar <= 10 ? '#991B1B' : '#78350F'
          );
        }

        // Flashing OUT OF CONTROL! warning badge above player's car when Sabar === 0%
        if (gameState === 'PLAYING' && sim.sabar <= 0) {
          const badgeFlash = Math.floor(now / 140) % 2 === 0;
          const badgeY = hasPlayerShout ? renderPlayerY - 98 : renderPlayerY - 66;
          const badgeX = Math.max(76, Math.min(CANVAS_W - 76, sim.visualX));
          ctx.save();
          ctx.fillStyle = badgeFlash ? '#DC2626' : '#7F1D1D';
          ctx.strokeStyle = badgeFlash ? '#FEF08A' : '#FCA5A5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(badgeX - 66, badgeY - 12, 132, 22, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = badgeFlash ? '#FFFFFF' : '#FDE047';
          ctx.font = '800 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('OUT OF CONTROL!', badgeX, badgeY + 3);
          ctx.restore();
        }

        // Overhead Jakarta Mission Billboard
        if (sim.billboardY > -60 && sim.billboardY < CANVAS_H + 50) {
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(26, sim.billboardY, CANVAS_W - 52, 34);
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 2;
          ctx.strokeRect(26, sim.billboardY, CANVAS_W - 52, 34);
          ctx.fillStyle = '#ECFDF5';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(sim.billboardLabel, CANVAS_W / 2, sim.billboardY + 21);
        }

        // Floating banners
        for (const bn of sim.banners) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, bn.ttl);
          ctx.fillStyle = bn.color;
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(bn.text, Math.max(75, Math.min(CANVAS_W - 75, bn.x)), bn.y);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      soundFx.updateEngineAudio(false, 0, 999, 0);
      soundFx.setAmbulanceSirenActive(false);
      soundFx.setVvipConvoyActive(false);
      soundFx.setDamkarSirenActive(false);
    };
  }, [
    activeChallenge,
    applyLaneShift,
    carUpgrade.brakes,
    carUpgrade.engine,
    carUpgrade.handling,
    gameState,
    isNightMode,
    onRunComplete,
    profile.completedMissionIds,
    selectedCar,
    selectedMode,
    selectedStreet,
  ]);

  const handleSubmitScore = async () => {
    if (!lastRunSummary || submittingScore) return;
    setSubmittingScore(true);
    setSubmitResult(null);
    try {
      const res = await onSubmitLeaderboard({
        ...lastRunSummary,
        mode: selectedMode,
        street: selectedStreet,
        carId: selectedCar.id,
      });
      if (res) {
        setSubmitResult({ rank: res.rank, totalInMode: res.totalInMode });
      } else {
        setSubmitResult({ error: 'Run below 20m minimum threshold.' });
      }
    } catch (err) {
      setSubmitResult({
        error: err instanceof Error ? err.message : 'Failed to post score.',
      });
    } finally {
      setSubmittingScore(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Playable Mobile Viewport */}
      <div className="lg:col-span-5 flex flex-col items-center">
        <div className="w-full max-w-[420px] bg-[#11161F] rounded-2xl p-3 border border-slate-800 shadow-lg overflow-hidden">
          {/* Compact Top Header Row 1: Score on left, Icon-only Siang/Malam + BGM + Sound + Pause on right */}
          <div className="flex items-center justify-between gap-2 px-1.5 pb-2.5 text-slate-100">
            <div className="flex items-baseline gap-2.5 min-w-0">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400 leading-none mb-0.5">Score</div>
                <div className="font-mono text-lg font-bold tabular-nums text-amber-400 leading-tight truncate">
                  {hudStats.score.toLocaleString()}
                </div>
              </div>
              <span className="font-mono text-xs text-emerald-400/90 tabular-nums shrink-0">
                +{hudStats.coinsRun}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={onToggleNightMode}
                title={
                  isNightMode
                    ? 'Mode Malam aktif (visibilitas minim) — klik untuk Mode Siang'
                    : 'Mode Siang aktif — klik untuk Mode Malam (visibilitas minim)'
                }
                aria-label={isNightMode ? 'Switch to Day Mode' : 'Switch to Night Mode'}
                aria-pressed={isNightMode}
                className={`p-2 rounded-lg transition-colors inline-flex items-center justify-center cursor-pointer ${
                  isNightMode
                    ? 'bg-indigo-950 text-amber-300 border border-indigo-700 hover:bg-indigo-900'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {isNightMode ? (
                  <Moon className="w-4 h-4 text-amber-300" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-400" />
                )}
              </button>

              <button
                onClick={() => {
                  soundFx.unlock();
                  onToggleBgmTrack();
                  if (gameState === 'PLAYING') {
                    const nextTrack = bgmTrack === 1 ? 2 : 1;
                    simRef.current.banners.push({
                      id: simRef.current.nextId++,
                      text:
                        nextTrack === 1
                          ? 'BGM 1 · CLASSIC ARCADE'
                          : 'BGM 2 · SYNTHWAVE FUNK',
                      x: CANVAS_W / 2,
                      y: PLAYER_Y - 125,
                      color: nextTrack === 2 ? '#38BDF8' : '#34D399',
                      ttl: 1.5,
                    });
                  }
                }}
                title={
                  bgmTrack === 1
                    ? 'BGM Track 1: Classic Arcade (Switch to Synthwave)'
                    : 'BGM Track 2: High-Energy Synthwave (Switch to Classic Arcade)'
                }
                aria-label={`Switch gameplay BGM track (currently Track ${bgmTrack})`}
                className="px-2 py-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors inline-flex items-center gap-1 text-[11px] font-mono font-semibold whitespace-nowrap cursor-pointer"
              >
                <Music className="w-3.5 h-3.5 text-sky-400" />
                <span>BGM:{bgmTrack}</span>
              </button>

              <button
                onClick={onToggleSound}
                aria-label={profile.soundEnabled ? 'Mute sound' : 'Enable sound'}
                className="p-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {profile.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              {gameState === 'PLAYING' && (
                <button
                  onClick={() => setGameState('PAUSED')}
                  aria-label="Pause game"
                  className="p-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Sabar (Patience) Meter & Current Difficulty Stage */}
          <div className="px-2 pb-2 flex items-center gap-2.5">
            <span
              className={`text-[11px] whitespace-nowrap tabular-nums ${
                hudStats.sabar <= 0
                  ? 'font-bold text-red-400 animate-pulse'
                  : hudStats.sabar <= 10
                  ? 'font-semibold text-red-400'
                  : hudStats.sabar <= 25
                  ? 'font-semibold text-amber-400'
                  : 'font-medium text-slate-400'
              }`}
            >
              {hudStats.sabar <= 0 ? 'EMOSI 0%' : `Sabar ${hudStats.sabar}%`}
            </span>
            <div
              className={`flex-1 h-2 rounded-full overflow-hidden ${
                hudStats.sabar <= 0
                  ? 'bg-red-950/90 ring-1 ring-red-500 animate-pulse'
                  : 'bg-slate-800'
              }`}
            >
              <div
                className={`h-full transition-all duration-150 ${
                  hudStats.sabar > 25
                    ? 'bg-emerald-500'
                    : hudStats.sabar > 10
                    ? 'bg-amber-500 animate-sabar-warn'
                    : 'bg-red-500 animate-sabar-danger'
                }`}
                style={{ width: `${hudStats.sabar}%` }}
              />
            </div>
            <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap tabular-nums">
              Lv.{hudStats.difficultyStage} · {hudStats.difficultyLabel}
            </span>
          </div>

          {/* Dedicated Armor Remaining & Driving Time Telemetry Strip */}
          {(() => {
            const maxArmor = selectedCar.resistanceRating;
            const currentArmor =
              gameState === 'TITLE_MENU' ? maxArmor : hudStats.shieldHits;
            const totalSlots = Math.max(maxArmor, currentArmor);
            const activeBarColor =
              currentArmor >= 3
                ? 'bg-emerald-400'
                : currentArmor === 2
                ? 'bg-sky-400'
                : currentArmor === 1
                ? 'bg-amber-400'
                : 'bg-red-500';
            const textColor =
              currentArmor > maxArmor
                ? 'text-cyan-300'
                : currentArmor >= 2
                ? 'text-emerald-400'
                : currentArmor === 1
                ? 'text-amber-400'
                : 'text-red-400';

            return (
              <div className="px-2 pb-2.5 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-2">
                <div className="flex items-center gap-2">
                  <Shield className={`w-3.5 h-3.5 shrink-0 ${textColor}`} />
                  <span className="text-[11px] font-medium text-slate-400">Armor</span>
                  <div
                    className="flex items-center gap-1"
                    aria-label={`Sisa armor ${currentArmor} dari ${maxArmor}`}
                  >
                    {Array.from({ length: totalSlots }).map((_, idx) => {
                      const filled = idx < currentArmor;
                      const isBonus = idx >= maxArmor;
                      return (
                        <span
                          key={idx}
                          className={`h-2.5 w-3.5 rounded-xs transition-colors ${
                            filled
                              ? isBonus
                                ? 'bg-cyan-400'
                                : activeBarColor
                              : 'bg-slate-800 border border-slate-700'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <span className={`font-mono text-xs font-semibold tabular-nums ${textColor}`}>
                    {currentArmor}/{maxArmor}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-[11px] text-slate-400">Waktu</span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-100">
                    {formatDriveTime(hudStats.elapsedSec)}
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Active Challenge Strip */}
          {activeChallenge && (
            <div className="mx-2 mb-2 px-3 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-800 flex items-center justify-between gap-2 text-xs text-emerald-200">
              <span className="truncate">
                Target: @{activeChallenge.playerHandle} ({activeChallenge.targetMeters.toLocaleString()}m)
              </span>
              <button
                onClick={onClearChallenge}
                className="text-emerald-300 hover:text-white underline whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            </div>
          )}

          {/* Game Canvas Container */}
          <div className="relative rounded-xl overflow-hidden bg-[#181E29] border border-slate-800">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="w-full h-auto block select-none touch-none"
            />

            {/* Pulsing Red Screen-Edge Vignette during EMOSI / OUT OF CONTROL (Sabar 0%) */}
            {gameState === 'PLAYING' && hudStats.sabar <= 0 && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none z-10 emosi-vignette animate-emosi-vignette"
              />
            )}

            {/* Forza Horizon-Style Floating Combo HUD (centered near top inside canvas) */}
            {(() => {
              const isComboVisible =
                gameState === 'PLAYING' && hudStats.combo > 1 && hudStats.comboProgress > 0;
              const isHyper = hudStats.combo >= 10;
              const isBlazing = hudStats.combo >= 5 && hudStats.combo < 10;
              const isWarning = hudStats.comboProgress <= 0.25;
              const hasSideBadge =
                Boolean(hudStats.activePowerUp) ||
                (selectedMode === 'traffic_jam' &&
                  (hudStats.stoppedBehindJam || hudStats.gridlockAlert));

              const labelStyle = isHyper
                ? 'bg-gradient-to-r from-[#38BDF8] via-white to-[#E879F9] bg-clip-text text-transparent'
                : isBlazing
                ? 'text-[#F97316]'
                : 'text-[#FACC15]';

              const glowStyle = isHyper
                ? undefined
                : isBlazing
                ? { textShadow: '0 0 14px rgba(249,115,22,0.85), 0 2px 6px rgba(0,0,0,0.9)' }
                : { textShadow: '0 0 12px rgba(250,204,21,0.75), 0 2px 6px rgba(0,0,0,0.9)' };

              const barFillClass = isHyper
                ? 'bg-gradient-to-r from-[#38BDF8] to-[#E879F9]'
                : isBlazing
                ? 'bg-[#F97316]'
                : 'bg-[#FACC15]';

              const barGlowStyle = isHyper
                ? { boxShadow: '0 0 12px rgba(56,189,248,0.85), 0 0 18px rgba(232,121,249,0.75)' }
                : isBlazing
                ? { boxShadow: '0 0 10px rgba(249,115,22,0.85)' }
                : { boxShadow: '0 0 9px rgba(250,204,21,0.75)' };

              return (
                <div
                  aria-live="polite"
                  className={`absolute left-1/2 -translate-x-1/2 pointer-events-none select-none z-10 flex flex-col items-center transition-all duration-200 ${
                    hasSideBadge ? 'top-11' : 'top-3'
                  } ${isComboVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}
                >
                  <div
                    key={hudStats.combo}
                    className={`flex flex-col items-center ${
                      isComboVisible ? 'animate-forza-pop' : ''
                    } ${isHyper && isComboVisible ? 'animate-forza-hyper' : ''}`}
                  >
                    <div
                      style={glowStyle}
                      className={`font-display italic font-black tracking-tight text-2xl leading-none flex items-baseline gap-1 ${labelStyle}`}
                    >
                      <span className="text-[10px] font-mono uppercase tracking-[0.22em] opacity-90 not-italic">
                        COMBO
                      </span>
                      <span>x{hudStats.combo}</span>
                    </div>
                    <div className="mt-1.5 w-28 h-1 rounded-full bg-slate-950/60 overflow-hidden">
                      <div
                        style={{
                          width: `${Math.round(hudStats.comboProgress * 100)}%`,
                          ...barGlowStyle,
                        }}
                        className={`h-full rounded-full ${barFillClass} ${
                          isWarning && isComboVisible ? 'animate-forza-warn' : ''
                        }`}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Active Power-Up / Gridlock Stop Status */}
            {gameState === 'PLAYING' && hudStats.activePowerUp && (
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-700 text-xs font-mono text-amber-300 tabular-nums">
                {hudStats.activePowerUp === 'police' ? 'PATWAL ESCORT' : 'SUPERMANG AIRLIFT'} ·{' '}
                {hudStats.powerUpRemaining}s
              </div>
            )}

            {gameState === 'PLAYING' &&
              selectedMode === 'traffic_jam' &&
              (hudStats.stoppedBehindJam || hudStats.gridlockAlert) && (
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-slate-950/90 border border-slate-700 text-[11px] font-mono text-slate-100">
                  {hudStats.openGapDir
                    ? hudStats.openGapDir === 'left'
                      ? 'GAP LEFT · STEER ←'
                      : hudStats.openGapDir === 'right'
                      ? 'GAP RIGHT · STEER →'
                      : 'GAP OPEN · STEER ←/→'
                    : hudStats.stoppedBehindJam
                    ? 'STOPPED · WAIT FOR GAP'
                    : 'MACET TOTAL · BRAKE!'}
                </div>
              )}

            {/* Title Menu Overlay */}
            {gameState === 'TITLE_MENU' && (
              <div className="absolute inset-0 bg-slate-950/82 backdrop-blur-xs flex flex-col justify-between p-6 text-slate-100">
                <div>
                  <div className="text-xs font-mono text-amber-400">
                    {getModeLabel(selectedMode)} · {isNightMode ? 'Mode Malam' : 'Mode Siang'} ·{' '}
                    {streetSpec.name} · {selectedCar.name}
                  </div>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
                    Hidup di Jalan Jakarta
                  </h2>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    {streetSpec.description}
                  </p>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                    {isNightMode
                      ? 'Mode Malam aktif: jarak pandang minim! Andalkan sorot lampu depan mobilmu dan waspadai lampu rem serta hazard mobil mogok.'
                      : selectedMode === 'traffic_jam'
                      ? 'Rem hingga berhenti total (0 km/h) saat macet, perhatikan celah di lajur sebelah, dan nyalip tipis untuk combo x5.'
                      : 'Salip kendaraan beruntun, jaga meteran Sabar tetap penuh, dan kirim skor terverifikasi ke Global Leaderboard.'}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="text-xs text-slate-400 space-y-1">
                    <div>Controls: Arrow keys / WASD or on-screen pedals</div>
                    <div>Power-Ups: Keys 1 (Patwal), 2 (Supermang), 3 (Thanos)</div>
                  </div>
                  <button
                    onClick={startGame}
                    className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Start Commute
                  </button>
                </div>
              </div>
            )}

            {/* Pause Overlay */}
            {gameState === 'PAUSED' && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white">
                <h3 className="text-xl font-bold">Commute Paused</h3>
                <p className="mt-1 text-sm text-slate-300 font-mono tabular-nums">
                  {hudStats.distanceMeters.toLocaleString()}m · {formatDriveTime(hudStats.elapsedSec)} ·{' '}
                  {hudStats.score.toLocaleString()} pts
                </p>
                <div className="mt-5 flex items-center gap-3">
                  <button
                    onClick={() => setGameState('PLAYING')}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
                  >
                    Resume
                  </button>
                  <button
                    onClick={startGame}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm cursor-pointer"
                  >
                    Restart
                  </button>
                </div>
              </div>
            )}

            {/* Game Over / Summary Overlay */}
            {gameState === 'GAME_OVER' && lastRunSummary && (
              <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xs flex flex-col justify-between p-6 text-slate-100 overflow-y-auto">
                <div>
                  <div className="text-xs font-mono text-red-400">CRASHED · {getModeLabel(selectedMode)}</div>
                  <h3 className="mt-1 text-xl font-bold text-white">
                    "{lastRunSummary.shoutOut}"
                  </h3>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 text-left">
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="text-xs text-slate-400">Total Score</div>
                      <div className="font-mono text-lg font-bold tabular-nums text-amber-400">
                        {lastRunSummary.score.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="text-xs text-slate-400">Distance &amp; Drive Time</div>
                      <div className="font-mono text-lg font-bold tabular-nums text-white">
                        {lastRunSummary.distanceMeters.toLocaleString()}m{' '}
                        <span className="text-xs font-semibold text-slate-400">
                          · {formatDriveTime(lastRunSummary.durationSec)}
                        </span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="text-xs text-slate-400">Gap Merges / Near-Miss</div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-emerald-400">
                        {lastRunSummary.gapManeuvers} · {lastRunSummary.nearMissCount} (x{lastRunSummary.maxCombo})
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                      <div className="text-xs text-slate-400">Coins Earned</div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-emerald-400">
                        +{lastRunSummary.coinsEarned}
                      </div>
                    </div>
                  </div>

                  {lastRunSummary.unlockedRewards.length > 0 && (
                    <div className="mt-2.5 px-3 py-2 rounded-lg bg-amber-950/80 border border-amber-800 text-xs text-amber-200">
                      Distance Reward Unlocked: {lastRunSummary.unlockedRewards.join(', ')}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  {submitResult?.rank && (
                    <div className="px-3 py-2 rounded-lg bg-emerald-950 border border-emerald-800 text-xs text-emerald-200 flex items-center justify-between">
                      <span>Posted as {profile.handle} [{profile.clubTag}]</span>
                      <span className="font-mono font-bold">
                        Rank #{submitResult.rank} / {submitResult.totalInMode}
                      </span>
                    </div>
                  )}
                  {submitResult?.error && (
                    <div className="px-3 py-2 rounded-lg bg-red-950 border border-red-800 text-xs text-red-200">
                      {submitResult.error}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={handleSubmitScore}
                      disabled={submittingScore || Boolean(submitResult?.rank)}
                      className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trophy className="w-4 h-4" />
                      {submittingScore
                        ? 'Posting...'
                        : submitResult?.rank
                        ? 'Posted'
                        : 'Post Score'}
                    </button>
                    <button
                      onClick={startGame}
                      className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Play Again
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Touch Controls & Power-Up Deck */}
          <div className="mt-3 space-y-2.5">
            {/* Borderless horizontal Distance & Speed telemetry strip above Power-Ups */}
            <div className="flex items-center justify-between px-1 pointer-events-none select-none">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-medium text-slate-400">Distance</span>
                <span className="font-mono text-sm font-bold tabular-nums text-slate-100">
                  {hudStats.distanceMeters.toLocaleString()}m
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-medium text-slate-400">Speed</span>
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    hudStats.speedKmh <= 2 ? 'text-red-400' : 'text-slate-100'
                  }`}
                >
                  {hudStats.speedKmh <= 2 ? '0 · STOP' : `${hudStats.speedKmh} km/h`}
                </span>
              </div>
            </div>

            {/* Power-up row */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => triggerPowerUp('police')}
                disabled={gameState !== 'PLAYING' || hudStats.policeCharges <= 0}
                className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5 text-sky-400" />
                Patwal ({hudStats.policeCharges})
              </button>
              <button
                onClick={() => triggerPowerUp('helicopter')}
                disabled={gameState !== 'PLAYING' || hudStats.heliCharges <= 0}
                className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                Supermang ({hudStats.heliCharges})
              </button>
              <button
                onClick={() => triggerPowerUp('teleport')}
                disabled={gameState !== 'PLAYING' || hudStats.teleportCharges <= 0}
                className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 text-purple-400" />
                Thanos ({hudStats.teleportCharges})
              </button>
            </div>

            {/* Steering + Pedals row (>=44px touch targets) */}
            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={() => shiftLane(-1)}
                className="h-12 rounded-xl bg-slate-800 active:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-1 cursor-pointer select-none"
              >
                <ArrowLeft className="w-4 h-4" />
                Left
              </button>
              <button
                onPointerDown={() => {
                  simRef.current.brakePressed = true;
                }}
                onPointerUp={() => {
                  simRef.current.brakePressed = false;
                }}
                onPointerLeave={() => {
                  simRef.current.brakePressed = false;
                }}
                className="h-12 rounded-xl bg-red-950/90 active:bg-red-900 border border-red-800/70 text-red-200 font-semibold text-sm cursor-pointer select-none"
              >
                Brake
              </button>
              <button
                onPointerDown={() => {
                  simRef.current.gasPressed = true;
                }}
                onPointerUp={() => {
                  simRef.current.gasPressed = false;
                }}
                onPointerLeave={() => {
                  simRef.current.gasPressed = false;
                }}
                className="h-12 rounded-xl bg-emerald-950/90 active:bg-emerald-900 border border-emerald-800/70 text-emerald-200 font-semibold text-sm cursor-pointer select-none"
              >
                Gas
              </button>
              <button
                onClick={() => shiftLane(1)}
                className="h-12 rounded-xl bg-slate-800 active:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-1 cursor-pointer select-none"
              >
                Right
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Mode Selector, Garage, Upgrades & Mission Feed */}
      <div className="lg:col-span-7 space-y-6">
        {/* Mode & Track Selector Panel */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Mode &amp; Street Selection</h2>
              <p className="text-sm text-slate-600">
                Test how vehicle responsiveness and near-miss rewards adapt across all three Jakarta modes.
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono text-sm font-semibold text-amber-700 tabular-nums">
              <Coins className="w-4 h-4 text-amber-600" />
              {profile.coins.toLocaleString()} coins
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(['traffic_jam', 'speedway', 'wrong_way'] as GameModeId[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  onModeChange(m);
                  setGameState('TITLE_MENU');
                }}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  selectedMode === m
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-sm font-semibold whitespace-nowrap">{getModeLabel(m)}</div>
                <div
                  className={`mt-1 text-xs ${
                    selectedMode === m ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {m === 'traffic_jam'
                    ? 'Dense slow commute · Sabar tension'
                    : m === 'speedway'
                    ? 'Tol Dalam Kota · High velocity'
                    : 'Melawan Arah · 2x coin bonus'}
                </div>
              </button>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-semibold text-slate-700">
                Waktu &amp; Visibilitas
              </span>
              <span className="text-xs text-slate-500">
                {isNightMode ? 'Mode Malam · Visibilitas Minim' : 'Mode Siang · Cerah'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  if (isNightMode) onToggleNightMode();
                }}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                  !isNightMode
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Sun className={`w-4 h-4 shrink-0 ${!isNightMode ? 'text-amber-400' : 'text-amber-600'}`} />
                <div>
                  <div className="text-xs font-bold">Mode Siang</div>
                  <div className={`text-[11px] ${!isNightMode ? 'text-slate-300' : 'text-slate-500'}`}>
                    Jarak pandang normal di jalan raya
                  </div>
                </div>
              </button>
              <button
                onClick={() => {
                  if (!isNightMode) onToggleNightMode();
                }}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                  isNightMode
                    ? 'bg-indigo-950 text-white border-indigo-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Moon className={`w-4 h-4 shrink-0 ${isNightMode ? 'text-amber-300' : 'text-indigo-600'}`} />
                <div>
                  <div className="text-xs font-bold">Mode Malam</div>
                  <div className={`text-[11px] ${isNightMode ? 'text-indigo-200' : 'text-slate-500'}`}>
                    Visibilitas minim · hanya lampu mobil jelas
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-semibold text-slate-700">
                Street Corridor Selection
              </span>
              <span className="text-xs text-slate-500">
                {streetSpec.corridorTag}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {STREET_TRACKS.map((st) => {
                const active = selectedStreet === st.id;
                return (
                  <button
                    key={st.id}
                    onClick={() => {
                      onStreetChange(st.id);
                      if (gameState !== 'PLAYING') setGameState('TITLE_MENU');
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'bg-amber-50 border-amber-400 text-slate-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 whitespace-nowrap">
                        {st.name}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-amber-700">
                        {st.corridorTag}
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-slate-600">
                        {st.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Garage / Power-Ups / Missions Tabs */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  { id: 'vehicles', label: 'Garage (9 Cars)' },
                  { id: 'powerups', label: 'Power-Ups' },
                  { id: 'missions', label: 'Missions' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setGarageTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    garageTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-500 hidden sm:block">
              Active: <span className="font-semibold text-slate-800">{selectedCar.name}</span>
            </div>
          </div>

          {garageTab === 'vehicles' && (
            <div className="mt-5 space-y-5">
              {/* Active Car Tuning Controls */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">
                    {selectedCar.subtitle} · {selectedCar.size}
                  </div>
                  <div className="text-base font-bold text-slate-900">{selectedCar.name}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs font-mono text-slate-600 tabular-nums">
                    <span>Top: {selectedCar.baseMaxSpeedKmh + (carUpgrade.engine - 1) * 10} km/h</span>
                    <span>·</span>
                    <span>
                      Lane: {Math.max(85, selectedCar.laneSwitchMs - (carUpgrade.handling - 1) * 18)}ms
                    </span>
                    <span>·</span>
                    <span>
                      Armor: {'+'.repeat(selectedCar.resistanceRating)} ({selectedCar.resistanceRating}x)
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(['engine', 'brakes', 'handling'] as const).map((stat) => {
                    const lv = carUpgrade[stat];
                    const cost = lv * 180;
                    const maxed = lv >= 5;
                    return (
                      <button
                        key={stat}
                        disabled={maxed || profile.coins < cost}
                        onClick={() => onUpgradeCar(selectedCar.id, stat, cost)}
                        className="px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-amber-400 disabled:opacity-45 text-left transition-colors cursor-pointer"
                      >
                        <div className="text-[11px] font-medium text-slate-500 capitalize">
                          {stat} Lv.{lv}/5
                        </div>
                        <div className="text-xs font-mono font-semibold text-slate-900">
                          {maxed ? 'MAX' : `${cost} coins`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 9-Car Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VEHICLES.map((car) => {
                  const unlocked = profile.unlockedCarIds.includes(car.id);
                  const active = profile.selectedCarId === car.id;
                  return (
                    <div
                      key={car.id}
                      className={`p-3.5 rounded-xl border transition-colors ${
                        active
                          ? 'border-amber-500 bg-amber-50/40'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-slate-500">
                            Car #{car.gddIndex} · {car.size}
                          </div>
                          <div className="text-sm font-bold text-slate-900">{car.name}</div>
                        </div>
                        <VehicleMiniPreview car={car} />
                      </div>

                      <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px] font-mono text-slate-600 tabular-nums">
                        <div>Agility {'+'.repeat(car.agilityRating)}</div>
                        <div>Speed {'+'.repeat(car.speedRating)}</div>
                        <div>Armor {'+'.repeat(car.resistanceRating)}</div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500 truncate">
                          {car.unlockRequirement}
                        </span>
                        {unlocked ? (
                          <button
                            onClick={() => onSelectCar(car.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                            }`}
                          >
                            {active ? 'Selected' : 'Drive'}
                          </button>
                        ) : (
                          <button
                            disabled={profile.coins < car.unlockCost}
                            onClick={() => onUnlockCar(car.id, car.unlockCost)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 cursor-pointer whitespace-nowrap"
                          >
                            Unlock ({car.unlockCost})
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {garageTab === 'powerups' && (
            <div className="mt-5 space-y-3">
              {POWER_UPS.map((pu) => {
                const lv = profile.powerUpLevels[pu.id] || 1;
                const currentVal = pu.baseValue + (lv - 1) * pu.upgradeStep;
                const cost = pu.baseUpgradeCost * lv;
                const maxed = lv >= pu.maxLevel;
                return (
                  <div
                    key={pu.id}
                    className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs text-slate-500">
                        GDD Item: {pu.gddName} · Level {lv}/{pu.maxLevel}
                      </div>
                      <div className="text-sm font-bold text-slate-900">{pu.name}</div>
                      <p className="mt-1 text-xs text-slate-600">{pu.description}</p>
                      <div className="mt-1.5 font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                        Current Effect: {currentVal}
                        {pu.unit} (+{pu.upgradeStep}
                        {pu.unit} next level)
                      </div>
                    </div>

                    <button
                      disabled={maxed || profile.coins < cost}
                      onClick={() => onUpgradePowerUp(pu.id, cost)}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {maxed ? 'Max Level' : `Upgrade (${cost} coins)`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {garageTab === 'missions' && (
            <div className="mt-5 space-y-6">
              <div>
                <h3 className="text-xs font-mono font-semibold text-slate-500 mb-3">
                  Distance Milestone Unlocks (Greater Distance = Higher Score &amp; Rewards)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DISTANCE_REWARDS.map((reward) => {
                    const claimed = profile.claimedDistanceRewards.includes(
                      reward.distanceMeters
                    );
                    return (
                      <div
                        key={reward.distanceMeters}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                          claimed
                            ? 'bg-emerald-50/50 border-emerald-200'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {reward.title}
                          </div>
                          <div className="text-[11px] font-mono text-slate-600 tabular-nums">
                            Target: {reward.distanceMeters.toLocaleString()}m · +{reward.bonusCoins} coins
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-mono font-semibold whitespace-nowrap ${
                            claimed ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {claimed ? 'UNLOCKED' : 'LOCKED'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-slate-100 border-t border-slate-100 pt-4">
                {REVISED_MISSIONS.map((m) => {
                  const done = profile.completedMissionIds.includes(m.id);
                  return (
                    <div key={m.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-500">
                          {getModeLabel(m.mode)} · Reward +{m.rewardCoins} coins
                        </div>
                        <div className="text-sm font-semibold text-slate-900">{m.title}</div>
                        <div className="mt-1 text-xs text-slate-600">{m.gddAdjustmentNote}</div>
                      </div>
                      <span
                        className={`text-xs font-mono font-semibold whitespace-nowrap shrink-0 ${
                          done ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {done ? 'COMPLETED' : 'ACTIVE'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Quick Mechanics Callout */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Gauge className="w-4 h-4 text-red-600" />
              Stop-and-Go Gridlock
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Brake down to 0 km/h behind severe gridlock, wait patiently, then slip into an open adjacent gap.
            </p>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Flame className="w-4 h-4 text-amber-600" />
              Nyalip &amp; Gap Bonuses
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Quick-thinking lane merges and tight overtakes restore Sabar and multiply your score.
            </p>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Trophy className="w-4 h-4 text-emerald-600" />
              Distance Scaling
            </div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Longer commutes unlock cars &amp; coins at milestones and scale your Global Leaderboard score faster.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};

function drawSpeechBalloon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  bgColor: string,
  textColor: string
) {
  ctx.save();
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  const metrics = ctx.measureText(text);
  const padX = 8;
  const w = Math.min(200, metrics.width + padX * 2);
  const h = 22;
  const clampedX = Math.max(w / 2 + 12, Math.min(CANVAS_W - w / 2 - 12, x));

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(clampedX - w / 2, y - h, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.fillText(text, clampedX, y - 7, w - 10);
  ctx.restore();
}
