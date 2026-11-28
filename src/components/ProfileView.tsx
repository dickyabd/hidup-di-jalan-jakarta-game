import React, { useMemo, useState } from 'react';
import {
  Award,
  CarFront,
  CheckCircle2,
  Compass,
  Flame,
  Gauge,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  UserCheck,
  Zap,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ACHIEVEMENTS,
  computeLeagueTier,
  getAchievementMetricValue,
  getModeLabel,
  JAKARTA_CLUBS,
  VEHICLES,
} from '../data/gameData';
import type {
  AchievementCategory,
  AchievementSpec,
  AchievementTier,
  DriverProfile,
} from '../types/game';

interface ProfileProps {
  profile: DriverProfile;
  onUpdateProfile: (handle: string, clubTag: string) => void;
  onStartPlaying: () => void;
}

type StatusFilter = 'all' | 'unlocked' | 'locked';
type CategoryFilter = 'all' | AchievementCategory;
type TrendMetricView = 'both' | 'distance' | 'score';

interface TrendChartDatum {
  label: string;
  runNumber: number;
  distanceMeters: number;
  score: number;
  nearMissCount: number;
  modeLabel: string;
  carName: string;
  timeLabel: string;
}

interface PerformanceTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: TrendChartDatum }>;
}

const PerformanceTooltip: React.FC<PerformanceTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-xs text-slate-100 shadow-lg">
      <div className="flex items-center justify-between gap-4 font-semibold text-white">
        <span>{item.label}</span>
        <span className="font-mono text-slate-400 tabular-nums">{item.timeLabel}</span>
      </div>
      <div className="mt-0.5 text-[11px] text-slate-400">
        {item.modeLabel} · {item.carName}
      </div>
      <div className="mt-2 pt-2 border-t border-slate-800 space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-5">
          <span className="text-emerald-400">Distance</span>
          <span className="font-bold text-white">{item.distanceMeters.toLocaleString()}m</span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="text-amber-400">Score</span>
          <span className="font-bold text-white">{item.score.toLocaleString()} pts</span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="text-slate-400">Near Misses</span>
          <span className="text-slate-200">{item.nearMissCount}</span>
        </div>
      </div>
    </div>
  );
};

function getAchievementIcon(id: string) {
  switch (id) {
    case 'ach_near_miss_100':
      return Zap;
    case 'ach_perfect_traffic_run':
      return ShieldCheck;
    case 'ach_power_bot_dodger':
      return Gauge;
    case 'ach_gap_master':
      return Compass;
    case 'ach_combo_king':
      return Flame;
    case 'ach_sudirman_marathon':
      return Trophy;
    case 'ach_garage_collector':
      return CarFront;
    case 'ach_first_run':
    default:
      return Award;
  }
}

function getTierBadgeFrame(tier: AchievementTier, unlocked: boolean): string {
  if (!unlocked) {
    return 'bg-slate-100 border-slate-200 text-slate-400';
  }
  switch (tier) {
    case 'Platinum':
      return 'bg-slate-900 border-slate-800 text-sky-300';
    case 'Gold':
      return 'bg-amber-500 border-amber-600 text-slate-950';
    case 'Silver':
      return 'bg-slate-200 border-slate-300 text-slate-800';
    case 'Bronze':
    default:
      return 'bg-orange-100 border-orange-300 text-orange-800';
  }
}

function getCategoryLabel(category: AchievementCategory): string {
  switch (category) {
    case 'skill':
      return 'Skill';
    case 'endurance':
      return 'Endurance';
    case 'garage':
      return 'Garage';
    case 'mastery':
      return 'Mastery';
  }
}

function formatMetricValue(ach: AchievementSpec, value: number): string {
  const clamped = Math.min(ach.target, value);
  if (ach.metricKey === 'totalDistanceMeters') {
    return `${clamped.toLocaleString()}m / ${ach.target.toLocaleString()}m`;
  }
  return `${clamped.toLocaleString()} / ${ach.target.toLocaleString()}`;
}

export const Profile: React.FC<ProfileProps> = ({
  profile,
  onUpdateProfile,
  onStartPlaying,
}) => {
  const [editHandle, setEditHandle] = useState(profile.handle);
  const [editClub, setEditClub] = useState(profile.clubTag);
  const [savedNotice, setSavedNotice] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [trendMetric, setTrendMetric] = useState<TrendMetricView>('both');

  const unlockedSet = useMemo(
    () => new Set(profile.unlockedAchievementIds || []),
    [profile.unlockedAchievementIds]
  );

  const activeCar = useMemo(
    () => VEHICLES.find((v) => v.id === profile.selectedCarId) || VEHICLES[0],
    [profile.selectedCarId]
  );

  const currentLeague = computeLeagueTier(profile.stats?.bestDistanceMeters || 0);

  const unlockedCount = useMemo(
    () => ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).length,
    [unlockedSet]
  );

  const totalBonusEarned = useMemo(
    () =>
      ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).reduce(
        (sum, a) => sum + a.rewardCoins,
        0
      ),
    [unlockedSet]
  );

  const overallPercent = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);

  const filteredAchievements = useMemo(() => {
    return ACHIEVEMENTS.filter((ach) => {
      const isUnlocked = unlockedSet.has(ach.id);
      if (statusFilter === 'unlocked' && !isUnlocked) return false;
      if (statusFilter === 'locked' && isUnlocked) return false;
      if (categoryFilter !== 'all' && ach.category !== categoryFilter) return false;
      return true;
    });
  }, [categoryFilter, statusFilter, unlockedSet]);

  const trendData: TrendChartDatum[] = useMemo(() => {
    const runs = (profile.recentRuns || []).slice(-10);
    return runs.map((r) => {
      const car = VEHICLES.find((v) => v.id === r.carId);
      const parsedDate = new Date(r.createdAt);
      const timeLabel = Number.isNaN(parsedDate.getTime())
        ? ''
        : parsedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return {
        label: `Run #${r.runNumber}`,
        runNumber: r.runNumber,
        distanceMeters: r.distanceMeters,
        score: r.score,
        nearMissCount: r.nearMissCount,
        modeLabel: getModeLabel(r.mode),
        carName: car ? car.name : 'Jakarta Ride',
        timeLabel,
      };
    });
  }, [profile.recentRuns]);

  const trendSummary = useMemo(() => {
    if (trendData.length === 0) {
      return {
        avgDistance: 0,
        avgScore: 0,
        distanceDelta: 0,
        distancePct: 0,
        scoreDelta: 0,
        scorePct: 0,
      };
    }
    const count = trendData.length;
    const avgDistance = Math.round(
      trendData.reduce((sum, item) => sum + item.distanceMeters, 0) / count
    );
    const avgScore = Math.round(
      trendData.reduce((sum, item) => sum + item.score, 0) / count
    );
    const first = trendData[0];
    const latest = trendData[count - 1];
    const distanceDelta = latest.distanceMeters - first.distanceMeters;
    const distancePct =
      first.distanceMeters > 0
        ? Math.round((distanceDelta / first.distanceMeters) * 100)
        : 0;
    const scoreDelta = latest.score - first.score;
    const scorePct =
      first.score > 0 ? Math.round((scoreDelta / first.score) * 100) : 0;

    return {
      avgDistance,
      avgScore,
      distanceDelta,
      distancePct,
      scoreDelta,
      scorePct,
    };
  }, [trendData]);

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = editHandle.trim();
    if (cleaned.length < 2) return;
    onUpdateProfile(cleaned, editClub);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const stats = profile.stats;

  return (
    <div className="space-y-8">
      {/* Top Row: Driver Identity + Career Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <form
          onSubmit={handleSaveIdentity}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <UserCheck className="w-4 h-4 text-amber-600" />
                Driver Profile
              </div>
              <span className="text-xs font-medium text-slate-500">
                {currentLeague} · Streak {profile.dailyStreak}d
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="profile-handle-input"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Driver Handle
                </label>
                <input
                  id="profile-handle-input"
                  type="text"
                  maxLength={24}
                  value={editHandle}
                  onChange={(e) => setEditHandle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                  placeholder="e.g. SupirSudirman"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-club-select"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Komunitas Club
                </label>
                <select
                  id="profile-club-select"
                  value={editClub}
                  onChange={(e) => setEditClub(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:border-amber-500"
                >
                  {JAKARTA_CLUBS.map((club) => (
                    <option key={club.tag} value={club.tag}>
                      [{club.tag}] {club.name} · {club.district}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Active Ride: {activeCar.name}</span>
              <span className="font-mono tabular-nums">
                {profile.unlockedCarIds.length} / {VEHICLES.length} Cars
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <span className="text-xs text-emerald-700 font-medium">
              {savedNotice
                ? 'Driver profile updated.'
                : `Active: ${profile.handle} [${profile.clubTag}]`}
            </span>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Save Profile
            </button>
          </div>
        </form>

        {/* Career Telemetry Overview */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Career Telemetry</h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Cumulative commute records tracked locally across every Traffic Jam, Speedway, and Wrong Way session.
                </p>
              </div>
              <button
                onClick={onStartPlaying}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Drive Now
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs text-slate-500">Total Distance</div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {stats.totalDistanceMeters.toLocaleString()}m
                </div>
                <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Best: {stats.bestDistanceMeters.toLocaleString()}m
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs text-slate-500">Near Misses</div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {stats.totalNearMisses.toLocaleString()}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Max Combo: x{stats.bestCombo}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs text-slate-500">Gridlock Merges</div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {stats.totalGapManeuvers.toLocaleString()}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Perfect Runs: {stats.perfectTrafficRuns}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs text-slate-500">Supir Gila Dodged</div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {stats.powerBotsDodged.toLocaleString()}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">200m Interceptor</div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs text-slate-500">Completed Runs</div>
                <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {stats.totalRuns.toLocaleString()}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  High Score: {stats.bestScore.toLocaleString()}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs text-slate-500">Wallet Balance</div>
                <div className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
                  {profile.coins.toLocaleString()}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  Missions: {profile.completedMissionIds.length}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Performance Trends (Last 10 Runs) */}
      <section
        aria-labelledby="performance-trends-heading"
        className="bg-white rounded-2xl border border-slate-200 p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
              <h2 id="performance-trends-heading" className="text-lg font-bold text-slate-900">
                Performance Trends
              </h2>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
              <span>Last {trendData.length} of 10 tracked runs</span>
              <span aria-hidden="true">·</span>
              <span>Distance growth &amp; score improvements over time</span>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
            {(
              [
                { id: 'both', label: 'Distance & Score' },
                { id: 'distance', label: 'Distance (m)' },
                { id: 'score', label: 'Score (pts)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setTrendMetric(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  trendMetric === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {trendData.length === 0 ? (
          <div className="mt-5 py-10 text-center border border-dashed border-slate-200 rounded-xl">
            <TrendingUp className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              No recent runs recorded yet.
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Complete runs in the Prototype to chart distance growth and score improvements across your last 10 commutes.
            </p>
            <button
              onClick={onStartPlaying}
              className="mt-4 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              Start First Run
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Summary Deltas Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs text-slate-500">Avg Distance (Window)</div>
                <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                  {trendSummary.avgDistance.toLocaleString()}m
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs text-slate-500">Distance Growth</div>
                <div
                  className={`mt-1 font-mono text-base font-bold tabular-nums ${
                    trendSummary.distanceDelta >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {trendData.length < 2
                    ? 'Baseline Run'
                    : `${trendSummary.distanceDelta >= 0 ? '+' : ''}${trendSummary.distanceDelta.toLocaleString()}m (${trendSummary.distancePct >= 0 ? '+' : ''}${trendSummary.distancePct}%)`}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs text-slate-500">Avg Score (Window)</div>
                <div className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                  {trendSummary.avgScore.toLocaleString()} pts
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs text-slate-500">Score Improvement</div>
                <div
                  className={`mt-1 font-mono text-base font-bold tabular-nums ${
                    trendSummary.scoreDelta >= 0 ? 'text-amber-700' : 'text-red-700'
                  }`}
                >
                  {trendData.length < 2
                    ? 'Baseline Run'
                    : `${trendSummary.scoreDelta >= 0 ? '+' : ''}${trendSummary.scoreDelta.toLocaleString()} (${trendSummary.scorePct >= 0 ? '+' : ''}${trendSummary.scorePct}%)`}
                </div>
              </div>
            </div>

            {/* Chart Legend Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-5">
                {(trendMetric === 'both' || trendMetric === 'distance') && (
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-0.5 bg-emerald-600 inline-block" aria-hidden="true" />
                    <span className="font-medium text-slate-800">Distance (m)</span>
                  </span>
                )}
                {(trendMetric === 'both' || trendMetric === 'score') && (
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-0.5 bg-amber-600 inline-block" aria-hidden="true" />
                    <span className="font-medium text-slate-800">Score (pts)</span>
                  </span>
                )}
              </div>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                Chronological ({trendData[0].label} → {trendData[trendData.length - 1].label})
              </span>
            </div>

            {/* Recharts Visualization */}
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ComposedChart
                  data={trendData}
                  margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="distanceAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  {(trendMetric === 'both' || trendMetric === 'distance') && (
                    <YAxis
                      yAxisId="distance"
                      orientation="left"
                      tick={{ fill: '#059669', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                      tickFormatter={(val: number) => `${val}m`}
                    />
                  )}
                  {(trendMetric === 'both' || trendMetric === 'score') && (
                    <YAxis
                      yAxisId="score"
                      orientation={trendMetric === 'both' ? 'right' : 'left'}
                      tick={{ fill: '#D97706', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
                      tickFormatter={(val: number) =>
                        val >= 1000 ? `${(val / 1000).toFixed(1)}k` : `${val}`
                      }
                    />
                  )}
                  <Tooltip content={<PerformanceTooltip />} />
                  {(trendMetric === 'both' || trendMetric === 'distance') && (
                    <Area
                      yAxisId="distance"
                      type="monotone"
                      dataKey="distanceMeters"
                      name="Distance (m)"
                      stroke="#059669"
                      strokeWidth={2.5}
                      fill="url(#distanceAreaFill)"
                      dot={{ r: 3.5, fill: '#059669', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                      activeDot={{ r: 5.5, fill: '#059669', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  )}
                  {(trendMetric === 'both' || trendMetric === 'score') && (
                    <Line
                      yAxisId="score"
                      type="monotone"
                      dataKey="score"
                      name="Score (pts)"
                      stroke="#D97706"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#D97706', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                      activeDot={{ r: 5.5, fill: '#D97706', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </section>

      {/* Achievements Section */}
      <section
        aria-labelledby="achievements-heading"
        className="bg-white rounded-2xl border border-slate-200 p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-600" />
              <h2 id="achievements-heading" className="text-lg font-bold text-slate-900">
                Achievements
              </h2>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
              <span>
                <strong className="text-slate-900">{unlockedCount}</strong> of{' '}
                {ACHIEVEMENTS.length} badges unlocked
              </span>
              <span aria-hidden="true">·</span>
              <span>{overallPercent}% completion</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-amber-700 font-semibold">
                +{totalBonusEarned.toLocaleString()} bonus coins earned
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Unlock Status Filter */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'unlocked', label: 'Unlocked' },
                  { id: 'locked', label: 'In Progress' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'All Types' },
                  { id: 'skill', label: 'Skill' },
                  { id: 'mastery', label: 'Mastery' },
                  { id: 'endurance', label: 'Endurance' },
                  { id: 'garage', label: 'Garage' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    categoryFilter === cat.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Overall Achievement Completion Track */}
        <div className="mt-5 mb-6">
          <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
            <span>Commuter Mastery Progress</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {unlockedCount} / {ACHIEVEMENTS.length} Badges
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>

        {/* Badges Grid */}
        {filteredAchievements.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl">
            <Sparkles className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              No badges match this filter yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Complete a run in the Prototype to start unlocking driver milestone badges.
            </p>
            <button
              onClick={onStartPlaying}
              className="mt-4 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              Launch Prototype
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAchievements.map((ach) => {
              const unlocked = unlockedSet.has(ach.id);
              const currentVal = getAchievementMetricValue(ach, profile);
              const pct = Math.min(
                100,
                Math.round((Math.min(ach.target, currentVal) / ach.target) * 100)
              );
              const Icon = getAchievementIcon(ach.id);

              return (
                <article
                  key={ach.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    unlocked
                      ? 'bg-amber-50/35 border-amber-300'
                      : 'bg-slate-50/60 border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    {/* Unlockable Badge Emblem */}
                    <div
                      className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 relative ${getTierBadgeFrame(
                        ach.tier,
                        unlocked
                      )}`}
                      aria-hidden="true"
                    >
                      <Icon className="w-6 h-6" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-sm font-bold text-slate-900 leading-snug">
                          {ach.title}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                            unlocked ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {unlocked ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Unlocked
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              Locked
                            </>
                          )}
                        </span>
                      </div>

                      {/* Zero-pill clean text metadata */}
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span>{ach.tier} Badge</span>
                        <span aria-hidden="true">·</span>
                        <span>{getCategoryLabel(ach.category)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-amber-700 tabular-nums">
                          +{ach.rewardCoins} coins
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                        {ach.description}
                      </p>

                      {/* Progress Bar */}
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 tabular-nums mb-1">
                          <span>{formatMetricValue(ach, currentVal)}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              unlocked ? 'bg-emerald-600' : 'bg-slate-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export const ProfileView = Profile;
