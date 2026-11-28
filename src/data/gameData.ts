import {
  AchievementSpec,
  ClubSummary,
  DistanceRewardSpec,
  DriverProfile,
  GameModeId,
  LeagueTier,
  MissionSpec,
  PowerUpSpec,
  StreetTrackId,
  StreetTrackSpec,
  VehicleSpec,
} from '../types/game';

export const JAKARTA_CLUBS: ClubSummary[] = [
  {
    tag: 'SUDIRMAN-PRO',
    name: 'Komunitas Sudirman',
    district: 'Jakarta Pusat',
    weeklyKmTarget: 450,
    description: 'High-speed weekday commuters conquering Jl. Jend. Sudirman.',
  },
  {
    tag: 'JKT-SELATAN',
    name: 'Anak Kemang & Senopati',
    district: 'Jakarta Selatan',
    weeklyKmTarget: 380,
    description: 'Night lane-weavers focused on near-miss combo chains.',
  },
  {
    tag: 'ANAK-TOL',
    name: 'Pasukan Tol Dalam Kota',
    district: 'Cawang – Grogol',
    weeklyKmTarget: 600,
    description: 'Speedway and Wrong Way specialists chasing 15km+ runs.',
  },
  {
    tag: 'KOPI-MACET',
    name: 'Pejuang Macet Bekasi',
    district: 'Jakarta Timur',
    weeklyKmTarget: 300,
    description: 'Casual daily convoy group keeping 7-day login streaks alive.',
  },
];

// Directly mapped from Car #1 - Car #9 in the attached GDD
export const VEHICLES: VehicleSpec[] = [
  {
    id: 'car_1',
    gddIndex: 1,
    name: 'Brio Macet',
    subtitle: 'Car #1 · Starter Compact',
    size: 'Compact',
    agilityRating: 2,
    speedRating: 2,
    resistanceRating: 2,
    unlockCost: 0,
    unlockRequirement: 'Starter vehicle',
    color: '#F59E0B',
    accentColor: '#FEF3C7',
    baseMaxSpeedKmh: 92,
    accelRate: 1.0,
    brakePower: 1.05,
    laneSwitchMs: 220,
    width: 42,
    height: 70,
    hitboxWidthRatio: 0.9,
    hitboxHeightRatio: 0.94,
  },
  {
    id: 'car_2',
    gddIndex: 2,
    name: 'Agya Gesit',
    subtitle: 'Car #2 · Agile Hatchback',
    size: 'Compact',
    agilityRating: 3,
    speedRating: 3,
    resistanceRating: 1,
    unlockCost: 450,
    unlockRequirement: '450 coins or complete Street #1 Mission 4',
    color: '#10B981',
    accentColor: '#D1FAE5',
    baseMaxSpeedKmh: 108,
    accelRate: 1.18,
    brakePower: 1.15,
    laneSwitchMs: 175,
    width: 42,
    height: 68,
    hitboxWidthRatio: 0.9,
    hitboxHeightRatio: 0.94,
  },
  {
    id: 'car_3',
    gddIndex: 3,
    name: 'Avanza Sejuta Umat',
    subtitle: 'Car #3 · Family MPV',
    size: 'Medium',
    agilityRating: 2,
    speedRating: 3,
    resistanceRating: 2,
    unlockCost: 850,
    unlockRequirement: '850 coins or unlock Street #2',
    color: '#3B82F6',
    accentColor: '#DBEAFE',
    baseMaxSpeedKmh: 112,
    accelRate: 1.08,
    brakePower: 1.0,
    laneSwitchMs: 230,
    width: 46,
    height: 82,
    hitboxWidthRatio: 0.91,
    hitboxHeightRatio: 0.94,
  },
  {
    id: 'car_4',
    gddIndex: 4,
    name: 'Innova Reborn',
    subtitle: 'Car #4 · Balanced Cruiser',
    size: 'Medium',
    agilityRating: 3,
    speedRating: 3,
    resistanceRating: 2,
    unlockCost: 1400,
    unlockRequirement: '1,400 coins',
    color: '#6366F1',
    accentColor: '#E0E7FF',
    baseMaxSpeedKmh: 118,
    accelRate: 1.2,
    brakePower: 1.18,
    laneSwitchMs: 185,
    width: 48,
    height: 86,
    hitboxWidthRatio: 0.92,
    hitboxHeightRatio: 0.95,
  },
  {
    id: 'car_5',
    gddIndex: 5,
    name: 'Pajero Bos',
    subtitle: 'Car #5 · Heavy SUV',
    size: 'Large',
    agilityRating: 1,
    speedRating: 2,
    resistanceRating: 3,
    unlockCost: 1900,
    unlockRequirement: '1,900 coins · Armor +++ (3x impact)',
    color: '#334155',
    accentColor: '#CBD5E1',
    baseMaxSpeedKmh: 102,
    accelRate: 0.92,
    brakePower: 0.9,
    laneSwitchMs: 280,
    width: 52,
    height: 90,
    hitboxWidthRatio: 0.94,
    hitboxHeightRatio: 0.96,
  },
  {
    id: 'car_6',
    gddIndex: 6,
    name: 'Fortuner Tangguh',
    subtitle: 'Car #6 · Armored Commuter',
    size: 'Large',
    agilityRating: 2,
    speedRating: 2,
    resistanceRating: 3,
    unlockCost: 2400,
    unlockRequirement: '2,400 coins or Street #1 Secret Car',
    color: '#0F766E',
    accentColor: '#CCFBF1',
    baseMaxSpeedKmh: 106,
    accelRate: 1.0,
    brakePower: 1.05,
    laneSwitchMs: 235,
    width: 52,
    height: 90,
    hitboxWidthRatio: 0.94,
    hitboxHeightRatio: 0.95,
  },
  {
    id: 'car_7',
    gddIndex: 7,
    name: 'Mini Cooper Senopati',
    subtitle: 'Car #7 · Peak Agility Compact',
    size: 'Compact',
    agilityRating: 4,
    speedRating: 3,
    resistanceRating: 1,
    unlockCost: 3200,
    unlockRequirement: '3,200 coins or 10x Near-Miss Combo',
    color: '#EF4444',
    accentColor: '#FEE2E2',
    baseMaxSpeedKmh: 120,
    accelRate: 1.32,
    brakePower: 1.35,
    laneSwitchMs: 135,
    width: 42,
    height: 64,
    hitboxWidthRatio: 0.88,
    hitboxHeightRatio: 0.92,
  },
  {
    id: 'car_8',
    gddIndex: 8,
    name: 'Sedan Tol Eksekutif',
    subtitle: 'Car #8 · Speedway Exotic',
    size: 'Medium',
    agilityRating: 3,
    speedRating: 4,
    resistanceRating: 2,
    unlockCost: 4200,
    unlockRequirement: '4,200 coins or Speedway 5,000m',
    color: '#EA580C',
    accentColor: '#FFEDD5',
    baseMaxSpeedKmh: 138,
    accelRate: 1.38,
    brakePower: 1.28,
    laneSwitchMs: 165,
    width: 46,
    height: 84,
    hitboxWidthRatio: 0.91,
    hitboxHeightRatio: 0.94,
  },
  {
    id: 'car_9',
    gddIndex: 9,
    name: 'Angkot Baja Legend',
    subtitle: 'Car #9 · Wrong-Way Tank',
    size: 'Compact',
    agilityRating: 2,
    speedRating: 2,
    resistanceRating: 4,
    unlockCost: 5000,
    unlockRequirement: '5,000 coins or 7-Day Daily Streak',
    color: '#0284C7',
    accentColor: '#E0F2FE',
    baseMaxSpeedKmh: 105,
    accelRate: 1.12,
    brakePower: 1.25,
    laneSwitchMs: 205,
    width: 44,
    height: 74,
    hitboxWidthRatio: 0.93,
    hitboxHeightRatio: 0.95,
  },
];

export const POWER_UPS: PowerUpSpec[] = [
  {
    id: 'police',
    name: 'Mobil Polisi (Patwal)',
    gddName: 'Mobil polisi',
    description:
      'Escorts ahead and clears traffic from your lane & adjacent lane for unobstructed overtaking.',
    baseValue: 3.0,
    upgradeStep: 0.5,
    unit: 's',
    maxLevel: 6,
    baseUpgradeCost: 300,
  },
  {
    id: 'helicopter',
    name: 'Supermang Airlift',
    gddName: 'Supermang',
    description:
      'Supermang terbang mengangkat mobilmu langsung melewati kemacetan parah dengan kekebalan penuh dari lalu lintas darat.',
    baseValue: 3.0,
    upgradeStep: 0.5,
    unit: 's',
    maxLevel: 6,
    baseUpgradeCost: 350,
  },
  {
    id: 'teleport',
    name: 'Thanos (Jentik Jari)',
    gddName: 'Thanos',
    description:
      'Menjentikkan jari untuk melempar seluruh mobil di layar keluar jalan hingga jalur kosong seketika + jeda jalan aman.',
    baseValue: 2.0,
    upgradeStep: 0.4,
    unit: 's',
    maxLevel: 6,
    baseUpgradeCost: 400,
  },
];

// Authentic Jakarta driver shout-outs preserved directly from the GDD
export const DRIVER_SHOUTOUTS = {
  stuck: [
    'Bakal telat nih gw...',
    'Gaji gw bakal dipotong nih...',
    'Majikan gw ngomel2 ntar.',
    'Baleg euy!',
    'Wooy!',
    'Duh!',
  ],
  botHorn: [
    'Bisa nyetir kagak Lo!?',
    'Punya mata ga Lo?',
    'Yang boneng aja Gan!',
    'Wooy!',
    'Anjrit!',
  ],
  breakdown: [
    'Aargh, mobil gue mogok lagi!',
    'Waduh... kok mesinnya mati!?',
  ],
  supirGilaReaction: [
    'Astaga!',
    'Mau kemana, Boss!?!?',
    'Kebelet BOKER Bro!?',
    'Nyetirnya serem amat! :(',
  ],
  supirGila: [
    'Minggir lo semua!',
    'Resing mode nih!',
    'Anjirr, gw jago banget!',
  ],
  ambulanceReaction: [
    'Semoga selamat!',
    'Harus kasih jalan guys!',
    'Kira2 kenapa tuh pasien?',
  ],
  vvipReaction: [
    'Awas! Yang punya jalan lewat!',
    'Harusnya ikut antri donk!',
    'Dibayarin pajak gw tuh!',
    'Enak banget ya orang penting..',
  ],
  damkarNpcReaction: [
    'Kasih jalan.. prioritas!',
    'Kebakaran di mana nih?',
    'Keren yak mobil damkar',
  ],
  damkarSelf: [
    'Mohon beri jalan Pak!',
    'Mohon tidak menghalangi!',
  ],
  botLaunched: [
    'Apa yang terjadi?',
    'Ya Tuhan!',
    'I believe i can fly!',
  ],
  supirGilaLaunched: [
    'Mamah!!!',
    'Papah!!!',
    'Awas lu ya!',
  ],
  nearMiss: [
    'Yang boneng aja Gan!',
    'Anjrit!',
    'Astaghfirullah!',
    'Ya ampun!',
  ],
  crash: [
    'Waduh... Mobil gw!!!',
    'Emak gw bakal ngamuk nih...',
    'Siaal!',
    'Sialan!',
    'Alamaak!',
    'Tidaaak!',
    'Jangan lagiii…!',
    'Sedih lah...',
    'Ya Tuhan!',
    'Demi Tuhan!',
  ],
};

export const REVISED_MISSIONS: MissionSpec[] = [
  {
    id: 'm_s1_1',
    mode: 'traffic_jam',
    street: 'street_1',
    title: 'Reach 300m on Jl. Sudirman',
    type: 'distance',
    target: 300,
    rewardCoins: 100,
    gddAdjustmentNote: 'Kept fast onboarding hook (<45s first win).',
  },
  {
    id: 'm_s1_2',
    mode: 'traffic_jam',
    street: 'street_1',
    title: 'Pull off 5x Lane Changes in one run',
    type: 'lane_change',
    target: 5,
    rewardCoins: 150,
    gddAdjustmentNote: 'Consolidated 1x & 5x lane missions to remove early padding.',
  },
  {
    id: 'm_s1_3',
    mode: 'traffic_jam',
    street: 'street_1',
    title: 'Score 4x Near-Miss (Nyalip Tipis) in one run',
    type: 'near_miss',
    target: 4,
    rewardCoins: 220,
    gddAdjustmentNote: 'NEW: Replaces passive distance filler with skill-based risk/reward.',
  },
  {
    id: 'm_s1_4',
    mode: 'traffic_jam',
    street: 'street_1',
    title: 'Reach 1,200m while keeping combo x3+',
    type: 'distance',
    target: 1200,
    rewardCoins: 300,
    gddAdjustmentNote: 'Tightened Street #1 cap from 5km to 2.5km for faster Street #2 unlock.',
  },
  {
    id: 'm_sp_1',
    mode: 'speedway',
    title: 'Hit 1,500m on Tol Dalam Kota Speedway',
    type: 'distance',
    target: 1500,
    rewardCoins: 350,
    gddAdjustmentNote: 'Replaced 10 repetitive distance steps with dynamic speedway waves.',
  },
  {
    id: 'm_ww_1',
    mode: 'wrong_way',
    title: 'Survive 800m in Wrong Way (2x Score)',
    type: 'distance',
    target: 800,
    rewardCoins: 450,
    gddAdjustmentNote: 'Added 2x risk multiplier & headlight telegraphing for Wrong Way.',
  },
];

export const DISTANCE_REWARDS: DistanceRewardSpec[] = [
  {
    distanceMeters: 300,
    title: '300m Commuter Starter',
    bonusCoins: 100,
  },
  {
    distanceMeters: 1000,
    title: '1,000m Unlock: Agya Gesit',
    bonusCoins: 150,
    unlockCarId: 'car_2',
  },
  {
    distanceMeters: 2500,
    title: '2,500m Unlock: Avanza Sejuta Umat',
    bonusCoins: 250,
    unlockCarId: 'car_3',
  },
  {
    distanceMeters: 5000,
    title: '5,000m Unlock: Fortuner Tangguh',
    bonusCoins: 450,
    unlockCarId: 'car_6',
  },
  {
    distanceMeters: 10000,
    title: '10,000m Raja Macet Grant',
    bonusCoins: 800,
  },
];

export function computeRunScore(
  distanceMeters: number,
  nearMissCount: number,
  maxCombo: number,
  gapManeuvers: number,
  mode: GameModeId
): number {
  const modeMultiplier = mode === 'wrong_way' ? 1.5 : mode === 'speedway' ? 1.2 : 1.0;
  // Greater distance yields nonlinearly higher score
  const distanceScore = distanceMeters * (1 + distanceMeters / 1500) * modeMultiplier;
  const skillScore = nearMissCount * 60 * Math.max(1, maxCombo) + gapManeuvers * 120;
  return Math.round(distanceScore + skillScore);
}

export const ACHIEVEMENTS: AchievementSpec[] = [
  {
    id: 'ach_first_run',
    title: 'Turun ke Jalan',
    description: 'Complete your first commute run on any Jakarta road.',
    category: 'endurance',
    tier: 'Bronze',
    metricKey: 'totalRuns',
    target: 1,
    rewardCoins: 100,
  },
  {
    id: 'ach_near_miss_100',
    title: '100 Near Misses',
    description: 'Score 100 cumulative Nyalip Tipis near-miss overtakes across your career.',
    category: 'skill',
    tier: 'Gold',
    metricKey: 'totalNearMisses',
    target: 100,
    rewardCoins: 450,
  },
  {
    id: 'ach_perfect_traffic_run',
    title: 'Perfect Traffic Run',
    description:
      'Cover 1,500m+ in Traffic Jam mode without scraping traffic and execute at least 2 Macet Total gap merges.',
    category: 'mastery',
    tier: 'Platinum',
    metricKey: 'perfectTrafficRuns',
    target: 1,
    rewardCoins: 600,
  },
  {
    id: 'ach_power_bot_dodger',
    title: 'Supir Gila Dodger',
    description: 'Safely evade 5 high-speed 200m Supir Gila overtakes from behind.',
    category: 'skill',
    tier: 'Gold',
    metricKey: 'powerBotsDodged',
    target: 5,
    rewardCoins: 400,
  },
  {
    id: 'ach_gap_master',
    title: 'Gap Maneuver Master',
    description: 'Execute 15 quick-thinking adjacent-lane merges during severe Macet Total gridlock.',
    category: 'skill',
    tier: 'Silver',
    metricKey: 'totalGapManeuvers',
    target: 15,
    rewardCoins: 280,
  },
  {
    id: 'ach_combo_king',
    title: '5x Combo Ace',
    description: 'Reach the maximum x5 Nyalip Tipis combo multiplier in a single run.',
    category: 'mastery',
    tier: 'Silver',
    metricKey: 'bestCombo',
    target: 5,
    rewardCoins: 250,
  },
  {
    id: 'ach_sudirman_marathon',
    title: '10 km Sudirman Commuter',
    description: 'Log 10,000m cumulative distance across Traffic Jam, Speedway, and Wrong Way.',
    category: 'endurance',
    tier: 'Gold',
    metricKey: 'totalDistanceMeters',
    target: 10000,
    rewardCoins: 500,
  },
  {
    id: 'ach_garage_collector',
    title: 'Jakarta Garage Collector',
    description: 'Unlock at least 4 distinct Jakarta vehicles in your garage.',
    category: 'garage',
    tier: 'Silver',
    metricKey: 'unlockedCarsCount',
    target: 4,
    rewardCoins: 300,
  },
];

export function getAchievementMetricValue(
  ach: AchievementSpec,
  profile: DriverProfile
): number {
  if (ach.metricKey === 'unlockedCarsCount') {
    return profile.unlockedCarIds.length;
  }
  return profile.stats[ach.metricKey] ?? 0;
}

export function evaluateProfileAchievements(profile: DriverProfile): {
  unlockedAchievementIds: string[];
  newlyUnlocked: AchievementSpec[];
  bonusCoins: number;
} {
  const existing = new Set(profile.unlockedAchievementIds || []);
  const newlyUnlocked: AchievementSpec[] = [];
  let bonusCoins = 0;

  for (const ach of ACHIEVEMENTS) {
    if (existing.has(ach.id)) continue;
    const value = getAchievementMetricValue(ach, profile);
    if (value >= ach.target) {
      existing.add(ach.id);
      newlyUnlocked.push(ach);
      bonusCoins += ach.rewardCoins;
    }
  }

  return {
    unlockedAchievementIds: Array.from(existing),
    newlyUnlocked,
    bonusCoins,
  };
}

export const DEFAULT_PROFILE: DriverProfile = {
  handle: 'SupirJKT',
  clubTag: 'SUDIRMAN-PRO',
  coins: 650,
  selectedCarId: 'car_1',
  unlockedCarIds: ['car_1'],
  carUpgrades: {
    car_1: { engine: 1, brakes: 1, handling: 1 },
  },
  powerUpLevels: {
    police: 1,
    helicopter: 1,
    teleport: 1,
  },
  completedMissionIds: [],
  claimedDistanceRewards: [],
  unlockedAchievementIds: [],
  stats: {
    totalRuns: 0,
    totalDistanceMeters: 0,
    bestDistanceMeters: 0,
    bestScore: 0,
    totalNearMisses: 0,
    totalGapManeuvers: 0,
    bestCombo: 1,
    powerBotsDodged: 0,
    perfectTrafficRuns: 0,
  },
  recentRuns: [],
  dailyStreak: 3,
  soundEnabled: true,
};

export function computeLeagueTier(distanceMeters: number): LeagueTier {
  if (distanceMeters >= 15000) return 'Legenda Sudirman';
  if (distanceMeters >= 5000) return 'Raja Macet';
  if (distanceMeters >= 1500) return 'Supir Tangguh';
  return 'Pemula';
}

export const STREET_TRACKS: StreetTrackSpec[] = [
  {
    id: 'street_1',
    name: 'Street #1 · Sudirman',
    shortLabel: 'Sudirman',
    corridorTag: 'Protokol CBD',
    description:
      'Lintasan jalan protokol utama di pusat kota (jalan lebar, suasana gedung perkantoran, lalu lintas komuter campuran).',
    gantryLabel: 'JL. JEND. SUDIRMAN · CBD',
    roadColor: '#1A2230',
    shoulderColor: '#1E293B',
    speedFactor: 1.0,
    spawnIntervalMult: 1.0,
    playerSpeedBonusKmh: 0,
    gridlockIntervalMult: 1.0,
    soloBreakdownMult: 1.0,
    vehicleWeights: {
      hatchback: 22,
      mini: 8,
      sedan: 26,
      taxi: 16,
      mpv: 18,
      suv: 8,
      angkot: 0,
      bus: 2,
      niaga: 0,
      truck: 0,
      container: 0,
    },
  },
  {
    id: 'street_2',
    name: 'Street #2 · Gatot Subroto',
    shortLabel: 'Gatot Subroto',
    corridorTag: 'Arteri & Layang',
    description:
      'Lintasan koridor arteri sibuk dengan jalur layang/persimpangan padat dan variasi kendaraan (mobil pribadi, bus kota, hingga kendaraan niaga).',
    gantryLabel: 'JL. GATOT SUBROTO · FLYOVER',
    roadColor: '#171D28',
    shoulderColor: '#263042',
    speedFactor: 0.98,
    spawnIntervalMult: 0.9,
    playerSpeedBonusKmh: 0,
    gridlockIntervalMult: 0.88,
    soloBreakdownMult: 1.05,
    vehicleWeights: {
      hatchback: 14,
      mini: 4,
      sedan: 16,
      taxi: 10,
      mpv: 16,
      suv: 12,
      angkot: 10,
      bus: 10,
      niaga: 6,
      truck: 2,
      container: 0,
    },
  },
  {
    id: 'street_3',
    name: 'Street #3 · JORR',
    shortLabel: 'JORR',
    corridorTag: 'Tol Lingkar Luar',
    description:
      'Lintasan jalan tol lingkar luar berjalur panjang dengan ritme kecepatan tinggi serta lebih banyak truk besar atau kontainer yang memakan ruang lajur.',
    gantryLabel: 'TOL JORR · 80–100 KM/H',
    roadColor: '#141923',
    shoulderColor: '#202836',
    speedFactor: 1.24,
    spawnIntervalMult: 1.06,
    playerSpeedBonusKmh: 16,
    gridlockIntervalMult: 1.45,
    soloBreakdownMult: 0.65,
    vehicleWeights: {
      hatchback: 6,
      mini: 0,
      sedan: 12,
      taxi: 0,
      mpv: 10,
      suv: 16,
      angkot: 0,
      bus: 4,
      niaga: 10,
      truck: 22,
      container: 20,
    },
  },
];

export function getStreetSpec(streetId: StreetTrackId): StreetTrackSpec {
  return STREET_TRACKS.find((s) => s.id === streetId) ?? STREET_TRACKS[0];
}

export function getModeLabel(mode: GameModeId): string {
  if (mode === 'traffic_jam') return 'Traffic Jam';
  if (mode === 'speedway') return 'Speedway';
  return 'Wrong Way';
}

export function generateRevisedGddMarkdown(): string {
  return `# Hidup di Jalan Jakarta — Game Concept & Platform Specification (v2.0)

## 1. Executive Diagnosis of Original Concept (v1.0)
- **Core Strength**: Distinct Jakarta commuter fantasy, hilarious authentic driver shout-out balloons ("Baleg euy!", "Bisa nyetir kagak Lo!?"), clear 3-power-up fantasy (Patwal Police, Helicopter, Teleport), and multi-mode structure (Traffic Jam, Speedway, Wrong Way).
- **Critical Engagement Gaps Fixed in v2.0**:
  1. **Passive Distance Fatigue**: Original missions repeated identical 300m–40,000m ladders across Street #1–#3, Speedway, and Wrong Way. v2.0 introduces *Severe Gridlock Complete-Stop & Gap Maneuvering*, *Near-Miss (Nyalip Tipis)* combos, and *Sabar (Patience)* tension.
  2. **Ambiguous Mobile Controls**: Simultaneous "tap screen to throttle + brake pedal + left/right screen lane tap" creates thumb collisions. v2.0 standardizes on **Left/Right Lane Swipe or Tap Zones + Hold Gas / Release Coast / Hold Brake to Complete Stop** ergonomics.
  3. **Churn-Heavy Monetization**: "Force to watch ad after 5x crash" hurts D1 retention. Replaced with **Opt-In Rewarded Second Chance (Patwal Revive)** and **2x Rush Hour Coin Boosts**.
  4. **Zero Social Loop**: Added Global Leaderboards (now), Komunitas Clubs, Klakson Reciprocity, and Async Ghost Crash Markers ("Salip Teman") with a clean 3-phase path to real-time multiplayer.

## 2. Upgraded Core Loop & Severe Gridlock Mechanics
1. **Severe Gridlock ("Macet Total") Stop-and-Go**: In Traffic Jam mode, multi-lane stalls force players to brake smoothly down to a **complete stop (0 km/h)** behind stalled cars. Holding position tests patience while Sabar drains—until an adjacent lane opens a moving gap, rewarding quick-thinking lane merges (+120 score).
2. **Risk-Reward Near-Miss ("Nyalip Tipis")**: Weaving within close proximity of traffic builds a \`x1\` to \`x5\` score & coin multiplier.
3. **Distance Milestone Unlocks & Escalating Score**: Covering key distance milestones (300m, 1,000m, 2,500m, 5,000m, 10,000m) unlocks bonus coins and vehicles, while score scales nonlinearly with total distance traveled.
4. **Dynamic Billboards**: Overhead Jakarta gantries display live mission progress, club takeover targets, and opt-in brand/event promos without cluttering the playfield.
5. **Power-Up Scaling**:
   - **Mobil Polisi (Patwal)**: 3.0s base (+0.5s/upgrade) lane-clearing escort.
   - **Supermang**: 3.0s base (+0.5s/upgrade) superhero airlift over gridlock.
   - **Thanos**: 2.0s base (+0.4s/upgrade) snap that flings all on-screen traffic off the road and leaves an empty lane ahead.

## 3. Vehicle Roster & Physics Matrix (Car #1–#9)
${VEHICLES.map(
  (v) =>
    `- **${v.name}** (${v.subtitle}, ${v.size}): Agility ${'+'.repeat(v.agilityRating)} | Speed ${'+'.repeat(v.speedRating)} | Resistance ${'+'.repeat(v.resistanceRating)} | Top Speed ${v.baseMaxSpeedKmh} km/h | Lane Switch ${v.laneSwitchMs}ms`
).join('\n')}

## 4. Social Retention & Global Leaderboards
- **Global Leaderboards (Implemented Now)**: Ranked by Distance-Scaled Score across Traffic Jam, Speedway, and Wrong Way, with League Tiers (Pemula, Supir Tangguh, Raja Macet, Legenda Sudirman) and Komunitas Club tags.
- **Server-Side Anti-Cheat**: Validates \`distanceMeters\` against \`durationSec\` and theoretical vehicle top speed + power-up allowances before committing to the leaderboard store.
- **Komunitas / Convoy Clubs**: 15–30 player groups pooling weekly kilometers for shared milestone chests.
- **Async Ghost Markers ("Salip Teman")**: Displays friends' crash distances on the roadside and lets players challenge any leaderboard run directly.
- **Klakson (Daily Kudos)**: 1-tap social encouragement on leaderboard entries to drive daily return sessions.

## 5. Phased Multiplayer Architecture Roadmap
- **Phase 1 (Live Now)**: REST API + Server-validated Global & Club Leaderboards + Ghost Target Line.
- **Phase 2 (Async Social)**: Deterministic RNG seed + lane-change timestamp replay ghosts + Weekly Club Street Takeovers.
- **Phase 3 (Real-Time Multiplayer)**: Authoritative WebSocket / Nakama rooms for 4-player *Toll-Road Sprint* and *2v2 Patwal Convoy*.
`;
}
