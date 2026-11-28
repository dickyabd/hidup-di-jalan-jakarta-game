import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Gamepad2,
  Gauge,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { POWER_UPS, REVISED_MISSIONS, VEHICLES } from '../data/gameData';

export const GddAnalysisView: React.FC = () => {
  const [selectedSection, setSelectedSection] = useState<
    'audit' | 'mechanics' | 'roster' | 'monetization'
  >('audit');

  return (
    <div className="space-y-8">
      {/* Header & Section Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-amber-700">
            Concept Review &amp; Adjustments · Hidup di Jalan Jakarta
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            Game Architecture &amp; Core Mechanics Audit (v1.0 to v2.0)
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl">
            Structural fixes transforming the incomplete Traffic Jam / Avoider concept into a high-retention mobile game platform.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
          {(
            [
              { id: 'audit', label: 'Diagnosis' },
              { id: 'mechanics', label: 'Core Loop' },
              { id: 'roster', label: 'Cars & Power-Ups' },
              { id: 'monetization', label: 'Economy' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedSection(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedSection === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 01. Diagnosis: Original vs Adjusted */}
      {selectedSection === 'audit' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Strong Foundations Kept from Original Doc
              </div>
              <ul className="mt-4 space-y-3 text-sm text-slate-700">
                <li>
                  <strong className="text-slate-900">Relatable Jakarta Theme:</strong> Commuting through gridlock with low-poly clarity resonates immediately with the 15–40 Indonesian mobile demographic.
                </li>
                <li>
                  <strong className="text-slate-900">Driver Shout-Out Balloons:</strong> Lines like <em>"Baleg euy!"</em>, <em>"Bisa nyetir kagak Lo!?"</em>, and <em>"Gaji gw bakal dipotong nih..."</em> give bots &amp; players strong personality and viral shareability.
                </li>
                <li>
                  <strong className="text-slate-900">Three Distinct Power-Ups:</strong> Mobil Polisi (lane clear), Supermang (fly over jam), and Thanos (snap-clear all road traffic) each solve a real gridlock frustration.
                </li>
                <li>
                  <strong className="text-slate-900">Physics-Differentiated Fleet:</strong> Differentiating gas responsiveness, braking accuracy, and lane-switch agility creates meaningful vehicle progression.
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Critical Engagement Gaps Identified
              </div>
              <ul className="mt-4 space-y-3 text-sm text-slate-700">
                <li>
                  <strong className="text-slate-900">Mission Copy-Paste Fatigue:</strong> Street #1–#3, Speedway, and Wrong Way repeat identical 500m–40,000m distance steps. Reaching 40km in slow traffic causes mid-run boredom.
                </li>
                <li>
                  <strong className="text-slate-900">No Risk-Reward Incentive:</strong> Staying safely in the slowest lane yields the same progression rate as daring overtakes—players never feel rewarded for skill.
                </li>
                <li>
                  <strong className="text-slate-900">Control Collision Risk:</strong> Original HUD asks players to tap left/right screen to steer AND tap screen to throttle AND hold a brake pedal simultaneously.
                </li>
                <li>
                  <strong className="text-slate-900">Punitive Forced Ads:</strong> "Force to watch ad after 5x crash" spikes Day-1 uninstalls on high-difficulty runs like Wrong Way.
                </li>
              </ul>
            </div>
          </div>

          {/* Comparison Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                Summary of v2.0 Adjustments Implemented in Platform
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">System</th>
                    <th className="py-3 px-6">Original Concept (v1.0)</th>
                    <th className="py-3 px-6">Adjusted Design (v2.0)</th>
                    <th className="py-3 px-6">Engagement Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3.5 px-6 font-semibold text-slate-900">Core Tension</td>
                    <td className="py-3.5 px-6 text-slate-600">Avoid cars forever</td>
                    <td className="py-3.5 px-6 text-slate-900">
                      Severe Gridlock full-stop (0 km/h) + Adjacent Gap Merges + Sabar &amp; Nyalip combos
                    </td>
                    <td className="py-3.5 px-6 text-emerald-700 font-medium">
                      Tests patience and quick thinking like real Jakarta driving
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-6 font-semibold text-slate-900">Mobile Controls</td>
                    <td className="py-3.5 px-6 text-slate-600">
                      Left/Right tap + Tap throttle + Brake pedal
                    </td>
                    <td className="py-3.5 px-6 text-slate-900">
                      Swipe or Left/Right buttons + Auto-cruise with Hold Gas / Hold Brake to 0 km/h
                    </td>
                    <td className="py-3.5 px-6 text-emerald-700 font-medium">
                      Smooth stop-and-go control without thumb input conflicts
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-6 font-semibold text-slate-900">Missions &amp; Score</td>
                    <td className="py-3.5 px-6 text-slate-600">
                      Identical 300m–40km distance ladders
                    </td>
                    <td className="py-3.5 px-6 text-slate-900">
                      Distance milestone unlocks (coins &amp; cars) + nonlinear distance-scaled score
                    </td>
                    <td className="py-3.5 px-6 text-emerald-700 font-medium">
                      Longer survival yields exponentially higher rewards &amp; rank
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-6 font-semibold text-slate-900">Car Resistance</td>
                    <td className="py-3.5 px-6 text-slate-600">Stat listed (+ to ++++), no gameplay rule</td>
                    <td className="py-3.5 px-6 text-slate-900">
                      Resistance ≥ 3 grants 1 side-scrape Armor Shield per run
                    </td>
                    <td className="py-3.5 px-6 text-emerald-700 font-medium">
                      Makes Large SUVs &amp; Angkot Baja distinct playstyles
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-6 font-semibold text-slate-900">Monetization</td>
                    <td className="py-3.5 px-6 text-slate-600">
                      Forced ad every 5 crashes + stackable ad hours
                    </td>
                    <td className="py-3.5 px-6 text-slate-900">
                      Opt-in Patwal Revive, Rush Hour 2x Tickets &amp; Fair Starter Pass
                    </td>
                    <td className="py-3.5 px-6 text-emerald-700 font-medium">
                      Higher D1/D7 retention &amp; voluntary ad eCPM
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 02. Core Loop & Physics */}
      {selectedSection === 'mechanics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Gamepad2 className="w-4 h-4 text-amber-600" />
                1. Severe Gridlock Full-Stop &amp; Gap Merge
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                During <strong>Macet Total</strong> waves in Traffic Jam mode, all four lanes stall and players must hold <strong>Brake</strong> to come to a complete stop (0 km/h). Waiting tests Sabar patience until an adjacent lane opens a gap—rewarding quick-thinking lane merges (+120 pts, +35 coins).
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                2. Nyalip Tipis &amp; Sabar Loop
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Overtaking within 1.2m lateral margin triggers <strong>Nyalip Tipis</strong>, stepping your multiplier from x1 up to x5 and refilling +14% Sabar. Sitting idle in gridlock drains Sabar and triggers contextual driver &amp; bot shout-outs.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Gauge className="w-4 h-4 text-slate-700" />
                3. Distance Unlocks &amp; Escalating Score
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Crossing distance milestones (300m, 1,000m, 2,500m, 5,000m, 10,000m) automatically unlocks coins and vehicles, while run scores scale nonlinearly with distance traveled alongside Street #1–#3 hazards.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h3 className="text-base font-bold text-slate-900">
              Redesigned Mission Cadence (Skill Variety Over Raw Distance)
            </h3>
            <div className="mt-4 divide-y divide-slate-100">
              {REVISED_MISSIONS.map((m) => (
                <div
                  key={m.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{m.title}</div>
                    <div className="text-xs text-slate-500">{m.gddAdjustmentNote}</div>
                  </div>
                  <div className="text-xs font-mono font-semibold text-amber-700 tabular-nums whitespace-nowrap">
                    +{m.rewardCoins} coins
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 03. Vehicle Roster & Power-Ups */}
      {selectedSection === 'roster' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                Completed Vehicle Matrix (Car #1–#9 Physics Mapping)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Translates the original document's abstract + ratings into deterministic handling, hitbox, and armor mechanics.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Vehicle</th>
                    <th className="py-3 px-4">Size</th>
                    <th className="py-3 px-4">Agility / Speed / Armor</th>
                    <th className="py-3 px-4 text-right">Top Speed</th>
                    <th className="py-3 px-4 text-right">Lane Switch</th>
                    <th className="py-3 px-4">Unlock Path</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {VEHICLES.map((car) => (
                    <tr key={car.id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{car.name}</div>
                        <div className="text-xs text-slate-500">{car.subtitle}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{car.size}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700">
                        {'+'.repeat(car.agilityRating)} / {'+'.repeat(car.speedRating)} /{' '}
                        {'+'.repeat(car.resistanceRating)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {car.baseMaxSpeedKmh} km/h
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {car.laneSwitchMs}ms
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {car.unlockRequirement}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {POWER_UPS.map((pu) => (
              <div key={pu.id} className="bg-white rounded-2xl border border-slate-200 p-6">
                <div className="text-xs font-mono text-slate-500">
                  GDD Spec: {pu.gddName}
                </div>
                <h4 className="mt-1 text-base font-bold text-slate-900">{pu.name}</h4>
                <p className="mt-2 text-sm text-slate-600">{pu.description}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-mono text-emerald-700 tabular-nums">
                  Lv.1: {pu.baseValue}{pu.unit} · Max Lv.{pu.maxLevel}:{' '}
                  {pu.baseValue + (pu.maxLevel - 1) * pu.upgradeStep}{pu.unit}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 04. Monetization & Economy */}
      {selectedSection === 'monetization' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ShieldAlert className="w-4 h-4 text-red-600" />
              Removed Anti-Retention Mechanics
            </div>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              <li>
                <strong className="text-slate-900">No Forced Ad After 5 Crashes:</strong> In an endless avoider, players crash frequently while learning Wrong Way. Forced interstitials break "one more run" muscle memory.
              </li>
              <li>
                <strong className="text-slate-900">No 3-Hour Ad Stacking Grind:</strong> Watching 3 ads upfront before playing delays fun. Replaced with 15-minute high-impact "Rush Hour 2x Coin" sessions.
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Balanced Opt-In &amp; Live-Ops Economy
            </div>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              <li>
                <strong className="text-slate-900">1x Patwal Second Chance:</strong> Watch 1 rewarded ad on crash (only if near a personal best or Ghost Target) to clear 200m of traffic and continue.
              </li>
              <li>
                <strong className="text-slate-900">Sponsored Road Billboards:</strong> Non-intrusive brand billboards on overhead Jakarta gantries monetize impressions without interrupting gameplay.
              </li>
              <li>
                <strong className="text-slate-900">Daily 7-Day Streak &amp; 10-Min Coin Cycle:</strong> Kept from original GDD, tied directly to unlocking <em>Car #9 Angkot Baja Legend</em> on Day 7.
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
