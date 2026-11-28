import React, { useState } from 'react';
import {
  Database,
  Layers,
  Megaphone,
  Network,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';

export const SocialArchitectureView: React.FC = () => {
  const [selectedPhase, setSelectedPhase] = useState<'phase1' | 'phase2' | 'phase3'>(
    'phase1'
  );

  return (
    <div className="space-y-8">
      {/* Section 1: Social Retention Loops */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="text-xs font-mono text-emerald-700">
          Player Retention Strategy · D1 / D7 / D30 Loops
        </div>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">
          Social Features Designed for Commuter Retention
        </h2>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">
          Single-player endless runners churn quickly once players unlock 2–3 cars. These five asynchronous social loops create daily return triggers without requiring real-time matchmaking servers yet.
        </p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="w-4 h-4 text-amber-600" />
              1. Komunitas / Convoy Clubs
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              15–30 player neighborhood clubs (<em>[SUDIRMAN-PRO]</em>, <em>[JKT-SELATAN]</em>). Every solo run contributes kilometers toward a shared weekly club chest, creating social accountability without synchronous play.
            </p>
            <div className="mt-3 text-xs font-mono text-slate-700">
              Target KPI: +18% D7 retention
            </div>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Share2 className="w-4 h-4 text-emerald-600" />
              2. "Salip Teman" Ghost Markers
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Roadside target lines show where clubmates or leaderboard rivals crashed (live in our Prototype). Passing their distance triggers an automatic celebratory shout-out and +120 bonus coins.
            </p>
            <div className="mt-3 text-xs font-mono text-slate-700">
              Target KPI: +24% runs per session
            </div>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Megaphone className="w-4 h-4 text-sky-600" />
              3. Daily Klakson Reciprocity
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              One-tap Klakson (Kudos) on Global Leaderboard rows sends +25 coins to the driver and queues a lightweight return notification: <em>"@RajaSudirman honked at your 4,820m run!"</em>
            </p>
            <div className="mt-3 text-xs font-mono text-slate-700">
              Target KPI: Daily re-engagement loop
            </div>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Layers className="w-4 h-4 text-slate-700" />
              4. Crash Postcard &amp; Shout-Out Share
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              End-of-run screen generates a square WhatsApp/TikTok Story card showing the crash location, distance, and Indonesian speech balloon (e.g., <em>"Emak gw bakal ngamuk nih..."</em> at 6,420m) with a deep link to challenge.
            </p>
            <div className="mt-3 text-xs font-mono text-slate-700">
              Target KPI: Organic K-factor lift
            </div>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              5. Tiered League Promotions
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Instead of a single demoralizing global list of 100k players, drivers climb 4 localized leagues: <em>Pemula</em>, <em>Supir Tangguh</em>, <em>Raja Macet</em>, and <em>Legenda Sudirman</em>, with weekly top-3 badges.
            </p>
            <div className="mt-3 text-xs font-mono text-slate-700">
              Target KPI: Fair mid-tier competition
            </div>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Network className="w-4 h-4 text-emerald-600" />
              6. Rush Hour Street Takeovers
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Friday 17:00–20:00 WIB live event where all clubs compete for highest combined distance on Jl. Sudirman or Wrong Way, displayed live on overhead in-game billboards.
            </p>
            <div className="mt-3 text-xs font-mono text-slate-700">
              Target KPI: Weekend D30 spike
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Platform & Leaderboard System Architecture */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Database className="w-4 h-4 text-slate-700" />
            Mobile Platform &amp; Leaderboard Architecture
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Decoupled client-server pipeline built to scale from Global Leaderboards today to real-time multiplayer rooms later.
          </p>

          <div className="mt-5 space-y-3">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <div className="text-xs font-mono font-bold text-slate-900">
                1. Mobile Client (Unity / Godot / WebGL)
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Runs deterministic local 60fps physics, caches player Garage/Missions locally for offline commute play, and queues run telemetry (mode, carId, distance, duration, teleportCount) upon reconnect.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <div className="text-xs font-mono font-bold text-slate-900">
                2. API Gateway &amp; Anti-Cheat Run Validator (/api/leaderboard)
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Verifies run plausibility before writing rankings: checks elapsed time against vehicle top speed + upgrade curve + Teleport count, rejecting tampered memory-edited scores (HTTP 422).
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <div className="text-xs font-mono font-bold text-slate-900">
                3. Leaderboard &amp; Social Store (Redis Sorted Sets + PostgreSQL)
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Redis <code>ZADD</code> / <code>ZREVRANGE</code> powers O(log N) mode &amp; weekly club leaderboards, backed by PostgreSQL (or persistent JSON in this prototype) for driver profiles, clubs, and klakson logs.
              </p>
            </div>
          </div>
        </div>

        {/* Live Telemetry Contract Preview */}
        <div className="lg:col-span-5 bg-slate-900 rounded-2xl border border-slate-800 p-6 text-slate-100">
          <div className="text-xs font-mono text-amber-400">
            Active Backend Contract · POST /api/leaderboard
          </div>
          <h3 className="mt-1 text-base font-bold text-white">
            Anti-Cheat Telemetry Payload
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Exact schema validated by our Express server on every prototype run submission:
          </p>
          <pre className="mt-4 p-4 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">
{`{
  "playerHandle": "SupirJKT",
  "clubTag": "SUDIRMAN-PRO",
  "mode": "traffic_jam",
  "street": "street_1",
  "carId": "car_2",
  "distanceMeters": 3420,
  "nearMissCount": 19,
  "maxCombo": 4,
  "durationSec": 114,
  "teleportCount": 1,
  "shoutOut": "Waduh... Mobil gw!!!"
}`}
          </pre>
          <div className="mt-4 text-xs text-slate-400 leading-relaxed">
            Server computes theoretical max envelope:{' '}
            <code className="text-slate-200 font-mono">
              durationSec * carMaxSpeed * 1.35 + teleports * 650m
            </code>{' '}
            and assigns League Tier server-side.
          </div>
        </div>
      </section>

      {/* Section 3: Phased Multiplayer Roadmap */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Phased Multiplayer Expansion Roadmap
            </h3>
            <p className="text-xs text-slate-600">
              Ship global leaderboards first, layer async ghosts next, and add live WebSocket rooms only when concurrency justifies server cost.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
            {(
              [
                { id: 'phase1', label: 'Phase 1 · Now' },
                { id: 'phase2', label: 'Phase 2 · Async' },
                { id: 'phase3', label: 'Phase 3 · Real-Time' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPhase(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedPhase === p.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          {selectedPhase === 'phase1' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40">
                <div className="text-xs font-mono font-bold text-emerald-800">LIVE IN PLATFORM</div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  Global &amp; Mode Leaderboards
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  Separate rankings for Traffic Jam, Speedway, and Wrong Way with weekly Komunitas club progress bars.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40">
                <div className="text-xs font-mono font-bold text-emerald-800">LIVE IN PLATFORM</div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  Challenge Target Line
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  Players pick any leaderboard rival and race against their verified distance banner on the road.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40">
                <div className="text-xs font-mono font-bold text-emerald-800">LIVE IN PLATFORM</div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  Klakson Social Kudos
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  Lightweight REST kudos counter driving daily social recognition without complex chat moderation.
                </p>
              </div>
            </div>
          )}

          {selectedPhase === 'phase2' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-xs font-mono font-bold text-amber-700">NEXT MILESTONE</div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  Deterministic Ghost Replays
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  Store a compact 2KB replay log (RNG seed + lane-change/pedal timestamps) so a friend's translucent ghost car weaves beside you.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-xs font-mono font-bold text-amber-700">NEXT MILESTONE</div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  Convoy Relay Events
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  4 clubmates run consecutive 2km legs on the same traffic seed to post a combined relay time.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-xs font-mono font-bold text-amber-700">NEXT MILESTONE</div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  Friend Push Notifications
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  Trigger FCM push alerts only when a friend overtakes your personal record on your primary street.
                </p>
              </div>
            </div>
          )}

          {selectedPhase === 'phase3' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-xs font-mono font-bold text-slate-700">FUTURE MULTIPLAYER</div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  4-Player Tol Sprint (WebSocket)
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  Authoritative Nakama/Colyseus room broadcasting shared traffic wave seeds and player lane positions at 20Hz with client-side interpolation.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-xs font-mono font-bold text-slate-700">FUTURE MULTIPLAYER</div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  2v2 Patwal Convoy Battles
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  One teammate drives a Heavy SUV/Patwal clearing lanes while the sprinter drafts behind for 2x slipstream speed.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-xs font-mono font-bold text-slate-700">FUTURE MULTIPLAYER</div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  Live Quick-Chat Shout-Outs
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  Preset Indonesian shout-out radial wheel (<em>"Wooy!"</em>, <em>"Baleg euy!"</em>) prevents toxic text chat while keeping Jakarta humor alive.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
