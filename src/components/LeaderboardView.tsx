import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Search,
  Swords,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { getModeLabel, JAKARTA_CLUBS } from '../data/gameData';
import type {
  ActiveChallenge,
  DriverProfile,
  GameModeId,
  LeaderboardEntry,
} from '../types/game';

interface LeaderboardViewProps {
  profile: DriverProfile;
  refreshSignal: number;
  onUpdateProfile: (handle: string, clubTag: string) => void;
  onChallengeDriver: (challenge: ActiveChallenge) => void;
}

interface ClubAggregate {
  tag: string;
  name: string;
  district: string;
  weeklyKmTarget: number;
  description: string;
  runCount: number;
  totalKm: number;
  totalKlakson: number;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  profile,
  refreshSignal,
  onUpdateProfile,
  onChallengeDriver,
}) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [clubs, setClubs] = useState<ClubAggregate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modeFilter, setModeFilter] = useState<'all' | GameModeId>('all');
  const [clubFilter, setClubFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editHandle, setEditHandle] = useState(profile.handle);
  const [editClub, setEditClub] = useState(profile.clubTag);
  const [savedNotice, setSavedNotice] = useState(false);

  const [klaksonSentIds, setKlaksonSentIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          mode: modeFilter,
          club: clubFilter,
          search: searchQuery.trim(),
        });
        const [lbRes, clubRes] = await Promise.all([
          fetch(`/api/leaderboard?${params.toString()}`),
          fetch('/api/clubs'),
        ]);
        if (!lbRes.ok) throw new Error('Unable to load global leaderboard.');
        const lbJson = await lbRes.json();
        const clubJson = clubRes.ok ? await clubRes.json() : { clubs: [] };
        if (!cancelled) {
          setEntries(lbJson.entries || []);
          setClubs(clubJson.clubs || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load rankings.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [modeFilter, clubFilter, searchQuery, refreshSignal]);

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = editHandle.trim();
    if (cleaned.length < 2) return;
    onUpdateProfile(cleaned, editClub);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleSendKlakson = async (entryId: string) => {
    if (klaksonSentIds[entryId]) return;
    setKlaksonSentIds((prev) => ({ ...prev, [entryId]: true }));
    setEntries((prev) =>
      prev.map((item) =>
        item.id === entryId ? { ...item, klaksonCount: item.klaksonCount + 1 } : item
      )
    );
    try {
      await fetch(`/api/leaderboard/${encodeURIComponent(entryId)}/klakson`, {
        method: 'POST',
      });
    } catch {
      // optimistic UI retained
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Row: Driver Identity & Club Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <form
          onSubmit={handleSaveIdentity}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <UserCheck className="w-4 h-4 text-amber-600" />
              Driver Identity &amp; Komunitas
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Your handle and Jakarta club tag attach to every verified run posted from the Prototype.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Driver Handle
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={editHandle}
                  onChange={(e) => setEditHandle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                  placeholder="e.g. SupirSudirman"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Komunitas Club
                </label>
                <select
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
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <span className="text-xs text-emerald-700 font-medium">
              {savedNotice ? 'Profile saved for next run.' : `Active: ${profile.handle} [${profile.clubTag}]`}
            </span>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Save Identity
            </button>
          </div>
        </form>

        {/* Weekly Komunitas Club Distance Targets */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Users className="w-4 h-4 text-emerald-600" />
                Weekly Komunitas Convoy Goals
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Clubs pool total verified kilometers each week to unlock shared coin &amp; sticker crates.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
              Season 1 · Live Totals
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(clubs.length > 0 ? clubs : JAKARTA_CLUBS.map((c) => ({ ...c, runCount: 0, totalKm: 0, totalKlakson: 0 }))).map(
              (club) => {
                const pct = Math.min(
                  100,
                  Math.round((club.totalKm / club.weeklyKmTarget) * 100)
                );
                return (
                  <div
                    key={club.tag}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-slate-900">
                        [{club.tag}]
                      </span>
                      <span className="text-xs text-slate-500">{club.district}</span>
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-900">
                      {club.name}
                    </div>
                    <div className="mt-2.5 h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-xs font-mono text-slate-600 tabular-nums">
                      <span>
                        {club.totalKm} / {club.weeklyKmTarget} km
                      </span>
                      <span>
                        {club.runCount} runs · {club.totalKlakson} klakson
                      </span>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Global Leaderboard Table */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Trophy className="w-5 h-5 text-amber-600" />
              Global Leaderboards
            </div>
            <p className="mt-0.5 text-sm text-slate-600">
              Server-validated runs across Traffic Jam, Speedway, and Wrong Way. Click Challenge to race a driver's distance marker.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Mode Segmented Filter */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'All Modes' },
                  { id: 'traffic_jam', label: 'Traffic Jam' },
                  { id: 'speedway', label: 'Speedway' },
                  { id: 'wrong_way', label: 'Wrong Way' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setModeFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    modeFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Club Filter */}
            <select
              value={clubFilter}
              onChange={(e) => setClubFilter(e.target.value)}
              aria-label="Filter by Komunitas club"
              className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:border-amber-500"
            >
              <option value="all">All Clubs</option>
              {JAKARTA_CLUBS.map((c) => (
                <option key={c.tag} value={c.tag}>
                  [{c.tag}]
                </option>
              ))}
            </select>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search driver or car..."
                className="pl-8 pr-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 w-44 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Table States */}
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-11 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-red-700">{error}</div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No runs match the current filters.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Clear filters or complete a run in the Playable Prototype to set the first record.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Driver &amp; Komunitas</th>
                  <th className="py-3 px-4">Mode &amp; Vehicle</th>
                  <th className="py-3 px-4">League Tier</th>
                  <th className="py-3 px-4 text-right">Score</th>
                  <th className="py-3 px-4 text-right">Distance</th>
                  <th className="py-3 px-4 text-right">Near-Miss / Merges</th>
                  <th className="py-3 px-4 text-right">Social Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {entries.map((entry, idx) => {
                  const isMe = entry.playerHandle === profile.handle;
                  return (
                    <tr
                      key={entry.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isMe ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {entry.playerHandle}
                        </div>
                        <div className="text-xs text-slate-500">
                          [{entry.clubTag}] · "{entry.shoutOut}"
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800 font-medium">
                          {getModeLabel(entry.mode)}
                        </div>
                        <div className="text-xs text-slate-500">{entry.carName}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            entry.league === 'Legenda Sudirman'
                              ? 'text-amber-700'
                              : entry.league === 'Raja Macet'
                              ? 'text-emerald-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {entry.league}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-700 tabular-nums">
                        {(entry.score || entry.distanceMeters).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {entry.distanceMeters.toLocaleString()}m
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {entry.nearMissCount} · {entry.gapManeuvers || 0} merges
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => handleSendKlakson(entry.id)}
                            disabled={Boolean(klaksonSentIds[entry.id])}
                            title="Send daily Klakson kudos"
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono tabular-nums inline-flex items-center gap-1 transition-colors cursor-pointer ${
                              klaksonSentIds[entry.id]
                                ? 'bg-amber-50 border-amber-200 text-amber-800'
                                : 'bg-white border-slate-200 hover:border-amber-400 text-slate-700'
                            }`}
                          >
                            <Megaphone className="w-3.5 h-3.5" />
                            {entry.klaksonCount}
                          </button>

                          <button
                            onClick={() =>
                              onChallengeDriver({
                                entryId: entry.id,
                                playerHandle: entry.playerHandle,
                                clubTag: entry.clubTag,
                                targetMeters: entry.distanceMeters,
                                mode: entry.mode,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Swords className="w-3.5 h-3.5" />
                            Challenge
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
