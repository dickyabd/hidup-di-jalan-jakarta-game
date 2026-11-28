export type GameModeId = 'traffic_jam' | 'speedway' | 'wrong_way';

export type StreetTrackId = 'street_1' | 'street_2' | 'street_3';

export type VehicleSize = 'Compact' | 'Medium' | 'Large';

export type LeagueTier =
  | 'Pemula'
  | 'Supir Tangguh'
  | 'Raja Macet'
  | 'Legenda Sudirman';

export interface VehicleSpec {
  id: string;
  gddIndex: number;
  name: string;
  subtitle: string;
  size: VehicleSize;
  agilityRating: number; // 1-4 from GDD (+ to ++++)
  speedRating: number; // 1-4 from GDD
  resistanceRating: number; // 1-4 from GDD
  unlockCost: number;
  unlockRequirement: string;
  color: string;
  accentColor: string;
  // Concrete physics parameters (GDD v2.0 tuning)
  baseMaxSpeedKmh: number;
  accelRate: number;
  brakePower: number;
  laneSwitchMs: number;
  width: number;
  height: number;
  hitboxWidthRatio: number;
  hitboxHeightRatio: number;
}

export interface PowerUpSpec {
  id: 'police' | 'helicopter' | 'teleport';
  name: string;
  gddName: string;
  description: string;
  baseValue: number; // seconds or meters
  upgradeStep: number;
  unit: 's' | 'm';
  maxLevel: number;
  baseUpgradeCost: number;
}

export interface MissionSpec {
  id: string;
  mode: GameModeId;
  street?: StreetTrackId;
  title: string;
  type: 'distance' | 'lane_change' | 'near_miss' | 'power_up' | 'combo';
  target: number;
  rewardCoins: number;
  gddAdjustmentNote: string;
}

export interface DistanceRewardSpec {
  distanceMeters: number;
  title: string;
  bonusCoins: number;
  unlockCarId?: string;
}

export type BotVehicleKind =
  | 'hatchback'
  | 'mini'
  | 'sedan'
  | 'taxi'
  | 'mpv'
  | 'suv'
  | 'angkot'
  | 'bus'
  | 'niaga'
  | 'truck'
  | 'container';

export interface StreetTrackSpec {
  id: StreetTrackId;
  name: string;
  shortLabel: string;
  corridorTag: string;
  description: string;
  gantryLabel: string;
  roadColor: string;
  shoulderColor: string;
  speedFactor: number;
  spawnIntervalMult: number;
  playerSpeedBonusKmh: number;
  gridlockIntervalMult: number;
  soloBreakdownMult: number;
  vehicleWeights: Record<BotVehicleKind, number>;
}

export interface LeaderboardEntry {
  id: string;
  playerHandle: string;
  clubTag: string;
  mode: GameModeId;
  street: StreetTrackId;
  carId: string;
  carName: string;
  distanceMeters: number;
  score: number;
  nearMissCount: number;
  gapManeuvers?: number;
  maxCombo: number;
  durationSec: number;
  league: LeagueTier;
  shoutOut: string;
  klaksonCount: number;
  createdAt: string;
  verified: boolean;
}

export type AchievementCategory = 'skill' | 'endurance' | 'garage' | 'mastery';

export type AchievementTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

export interface AchievementSpec {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  metricKey:
    | 'totalNearMisses'
    | 'perfectTrafficRuns'
    | 'powerBotsDodged'
    | 'totalGapManeuvers'
    | 'bestCombo'
    | 'totalDistanceMeters'
    | 'unlockedCarsCount'
    | 'totalRuns';
  target: number;
  rewardCoins: number;
}

export interface CareerStats {
  totalRuns: number;
  totalDistanceMeters: number;
  bestDistanceMeters: number;
  bestScore: number;
  totalNearMisses: number;
  totalGapManeuvers: number;
  bestCombo: number;
  powerBotsDodged: number;
  perfectTrafficRuns: number;
}

export interface RunHistoryPoint {
  id: string;
  runNumber: number;
  distanceMeters: number;
  score: number;
  nearMissCount: number;
  mode: GameModeId;
  carId: string;
  createdAt: string;
}

export interface DriverProfile {
  handle: string;
  clubTag: string;
  coins: number;
  selectedCarId: string;
  unlockedCarIds: string[];
  carUpgrades: Record<string, { engine: number; brakes: number; handling: number }>;
  powerUpLevels: Record<'police' | 'helicopter' | 'teleport', number>;
  completedMissionIds: string[];
  claimedDistanceRewards: number[];
  unlockedAchievementIds: string[];
  stats: CareerStats;
  recentRuns: RunHistoryPoint[];
  dailyStreak: number;
  soundEnabled: boolean;
}

export interface ActiveChallenge {
  entryId: string;
  playerHandle: string;
  clubTag: string;
  targetMeters: number;
  mode: GameModeId;
}

export interface ClubSummary {
  tag: string;
  name: string;
  district: string;
  weeklyKmTarget: number;
  description: string;
}
