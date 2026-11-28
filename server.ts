import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  computeLeagueTier,
  computeRunScore,
  JAKARTA_CLUBS,
  VEHICLES,
} from './src/data/gameData';
import type { GameModeId, LeaderboardEntry, StreetTrackId } from './src/types/game';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');

const RAW_SEED_ENTRIES: Omit<LeaderboardEntry, 'score'>[] = [
  {
    id: 'seed_1',
    playerHandle: 'RajaSudirman',
    clubTag: 'SUDIRMAN-PRO',
    mode: 'traffic_jam',
    street: 'street_3',
    carId: 'car_8',
    carName: 'Sedan Tol Eksekutif',
    distanceMeters: 16420,
    nearMissCount: 64,
    gapManeuvers: 14,
    maxCombo: 5,
    durationSec: 412,
    league: 'Legenda Sudirman',
    shoutOut: 'Yang boneng aja Gan!',
    klaksonCount: 48,
    createdAt: '2026-11-26T08:15:00.000Z',
    verified: true,
  },
  {
    id: 'seed_2',
    playerHandle: 'SenopatiDrifter',
    clubTag: 'JKT-SELATAN',
    mode: 'traffic_jam',
    street: 'street_2',
    carId: 'car_7',
    carName: 'Mini Cooper Senopati',
    distanceMeters: 9840,
    nearMissCount: 51,
    gapManeuvers: 9,
    maxCombo: 5,
    durationSec: 265,
    league: 'Raja Macet',
    shoutOut: 'Waduh... Mobil gw!!!',
    klaksonCount: 33,
    createdAt: '2026-11-26T11:40:00.000Z',
    verified: true,
  },
  {
    id: 'seed_3',
    playerHandle: 'TolDalamKota',
    clubTag: 'ANAK-TOL',
    mode: 'speedway',
    street: 'street_2',
    carId: 'car_8',
    carName: 'Sedan Tol Eksekutif',
    distanceMeters: 18950,
    nearMissCount: 42,
    gapManeuvers: 0,
    maxCombo: 4,
    durationSec: 380,
    league: 'Legenda Sudirman',
    shoutOut: 'Baleg euy!',
    klaksonCount: 59,
    createdAt: '2026-11-26T14:22:00.000Z',
    verified: true,
  },
  {
    id: 'seed_4',
    playerHandle: 'BajajTurbo99',
    clubTag: 'KOPI-MACET',
    mode: 'wrong_way',
    street: 'street_1',
    carId: 'car_9',
    carName: 'Angkot Baja Legend',
    distanceMeters: 7410,
    nearMissCount: 58,
    gapManeuvers: 0,
    maxCombo: 5,
    durationSec: 194,
    league: 'Raja Macet',
    shoutOut: 'Bisa nyetir kagak Lo!?',
    klaksonCount: 41,
    createdAt: '2026-11-26T17:05:00.000Z',
    verified: true,
  },
  {
    id: 'seed_5',
    playerHandle: 'KopiSusuGulaAren',
    clubTag: 'KOPI-MACET',
    mode: 'traffic_jam',
    street: 'street_1',
    carId: 'car_2',
    carName: 'Agya Gesit',
    distanceMeters: 3680,
    nearMissCount: 24,
    gapManeuvers: 5,
    maxCombo: 4,
    durationSec: 122,
    league: 'Supir Tangguh',
    shoutOut: 'Bakal telat nih gw...',
    klaksonCount: 19,
    createdAt: '2026-11-27T01:10:00.000Z',
    verified: true,
  },
  {
    id: 'seed_6',
    playerHandle: 'PatwalCawang',
    clubTag: 'ANAK-TOL',
    mode: 'speedway',
    street: 'street_3',
    carId: 'car_4',
    carName: 'Innova Reborn',
    distanceMeters: 11200,
    nearMissCount: 31,
    gapManeuvers: 0,
    maxCombo: 4,
    durationSec: 254,
    league: 'Raja Macet',
    shoutOut: 'Gaji gw bakal dipotong nih...',
    klaksonCount: 27,
    createdAt: '2026-11-27T02:45:00.000Z',
    verified: true,
  },
  {
    id: 'seed_7',
    playerHandle: 'NyalipTipis',
    clubTag: 'JKT-SELATAN',
    mode: 'wrong_way',
    street: 'street_2',
    carId: 'car_7',
    carName: 'Mini Cooper Senopati',
    distanceMeters: 5230,
    nearMissCount: 47,
    gapManeuvers: 0,
    maxCombo: 5,
    durationSec: 141,
    league: 'Raja Macet',
    shoutOut: 'Astaghfirullah!',
    klaksonCount: 36,
    createdAt: '2026-11-27T04:12:00.000Z',
    verified: true,
  },
  {
    id: 'seed_8',
    playerHandle: 'AnakMagangSCBD',
    clubTag: 'SUDIRMAN-PRO',
    mode: 'traffic_jam',
    street: 'street_1',
    carId: 'car_1',
    carName: 'Brio Macet',
    distanceMeters: 1180,
    nearMissCount: 9,
    gapManeuvers: 2,
    maxCombo: 3,
    durationSec: 49,
    league: 'Pemula',
    shoutOut: 'Emak gw bakal ngamuk nih...',
    klaksonCount: 12,
    createdAt: '2026-11-27T05:00:00.000Z',
    verified: true,
  },
];

const SEED_ENTRIES: LeaderboardEntry[] = RAW_SEED_ENTRIES.map((e) => ({
  ...e,
  score: computeRunScore(
    e.distanceMeters,
    e.nearMissCount,
    e.maxCombo,
    e.gapManeuvers || 0,
    e.mode
  ),
}));

function withScore(entry: LeaderboardEntry): LeaderboardEntry {
  if (typeof entry.score === 'number' && entry.score > 0) return entry;
  return {
    ...entry,
    score: computeRunScore(
      entry.distanceMeters,
      entry.nearMissCount || 0,
      entry.maxCombo || 1,
      entry.gapManeuvers || 0,
      entry.mode
    ),
  };
}

function ensureStore(): LeaderboardEntry[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LEADERBOARD_FILE)) {
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(SEED_ENTRIES, null, 2), 'utf-8');
    return [...SEED_ENTRIES];
  }
  try {
    const raw = fs.readFileSync(LEADERBOARD_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(withScore);
    }
  } catch {
    // fallback to seed
  }
  fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(SEED_ENTRIES, null, 2), 'utf-8');
  return [...SEED_ENTRIES];
}

function saveStore(entries: LeaderboardEntry[]) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(entries, null, 2), 'utf-8');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // GET /api/leaderboard
  app.get('/api/leaderboard', (req, res) => {
    const mode = String(req.query.mode || 'all');
    const club = String(req.query.club || 'all');
    const search = String(req.query.search || '').trim().toLowerCase();

    let entries = ensureStore();
    if (mode !== 'all') {
      entries = entries.filter((e) => e.mode === mode);
    }
    if (club !== 'all') {
      entries = entries.filter((e) => e.clubTag === club);
    }
    if (search) {
      entries = entries.filter(
        (e) =>
          e.playerHandle.toLowerCase().includes(search) ||
          e.clubTag.toLowerCase().includes(search) ||
          e.carName.toLowerCase().includes(search)
      );
    }

    entries.sort((a, b) => b.score - a.score || b.distanceMeters - a.distanceMeters);
    res.json({ entries });
  });

  // POST /api/leaderboard (with server-side anti-cheat plausibility checks)
  app.post('/api/leaderboard', (req, res) => {
    const body = req.body ?? {};
    const playerHandle = String(body.playerHandle || '')
      .trim()
      .slice(0, 24)
      .replace(/[^a-zA-Z0-9_\- ]/g, '');
    const clubTag = String(body.clubTag || 'SUDIRMAN-PRO').trim().slice(0, 18);
    const mode = String(body.mode || 'traffic_jam') as GameModeId;
    const street = String(body.street || 'street_1') as StreetTrackId;
    const carId = String(body.carId || 'car_1');
    const distanceMeters = Math.round(Number(body.distanceMeters || 0));
    const nearMissCount = Math.max(0, Math.round(Number(body.nearMissCount || 0)));
    const gapManeuvers = Math.max(0, Math.round(Number(body.gapManeuvers || 0)));
    const maxCombo = Math.max(1, Math.min(99, Math.round(Number(body.maxCombo || 1))));
    const durationSec = Math.max(1, Math.round(Number(body.durationSec || 1)));
    const teleportCount = Math.max(0, Math.min(10, Math.round(Number(body.teleportCount || 0))));
    const shoutOut = String(body.shoutOut || 'Waduh... Mobil gw!!!').slice(0, 80);

    if (!playerHandle || playerHandle.length < 2) {
      res.status(400).json({ error: 'Driver handle must be at least 2 characters.' });
      return;
    }

    if (!['traffic_jam', 'speedway', 'wrong_way'].includes(mode)) {
      res.status(400).json({ error: 'Invalid game mode.' });
      return;
    }

    const car = VEHICLES.find((v) => v.id === carId);
    if (!car) {
      res.status(400).json({ error: 'Unknown vehicle ID.' });
      return;
    }

    if (distanceMeters < 20) {
      res.status(400).json({ error: 'Run must be at least 20m to register on Global Leaderboards.' });
      return;
    }

    // Anti-cheat validation: max plausible speed (m/s) + teleport allowance
    const maxCarMs = (car.baseMaxSpeedKmh * 1.45 * 1000) / 3600;
    const maxPlausibleMeters = Math.round(durationSec * maxCarMs * 1.35 + teleportCount * 650 + 250);
    if (distanceMeters > maxPlausibleMeters) {
      res.status(422).json({
        error: 'Run rejected by anti-cheat validator: distance exceeds vehicle telemetry envelope.',
        maxPlausibleMeters,
      });
      return;
    }

    const entries = ensureStore();
    const score = computeRunScore(
      distanceMeters,
      nearMissCount,
      maxCombo,
      gapManeuvers,
      mode
    );
    const newEntry: LeaderboardEntry = {
      id: `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      playerHandle,
      clubTag,
      mode,
      street,
      carId: car.id,
      carName: car.name,
      distanceMeters,
      score,
      nearMissCount,
      gapManeuvers,
      maxCombo,
      durationSec,
      league: computeLeagueTier(distanceMeters),
      shoutOut,
      klaksonCount: 0,
      createdAt: new Date().toISOString(),
      verified: true,
    };

    entries.push(newEntry);
    entries.sort((a, b) => b.score - a.score || b.distanceMeters - a.distanceMeters);
    // Keep top 120 records
    const trimmed = entries.slice(0, 120);
    saveStore(trimmed);

    const modeEntries = trimmed.filter((e) => e.mode === mode);
    const rank = modeEntries.findIndex((e) => e.id === newEntry.id) + 1;

    res.status(201).json({
      entry: newEntry,
      rank: rank > 0 ? rank : modeEntries.length,
      totalInMode: modeEntries.length,
    });
  });

  // POST /api/leaderboard/:id/klakson (Social kudos reciprocity)
  app.post('/api/leaderboard/:id/klakson', (req, res) => {
    const id = String(req.params.id);
    const entries = ensureStore();
    const target = entries.find((e) => e.id === id);
    if (!target) {
      res.status(404).json({ error: 'Leaderboard entry not found.' });
      return;
    }
    target.klaksonCount += 1;
    saveStore(entries);
    res.json({ id: target.id, klaksonCount: target.klaksonCount });
  });

  // GET /api/clubs (Aggregated weekly club progress)
  app.get('/api/clubs', (_req, res) => {
    const entries = ensureStore();
    const clubs = JAKARTA_CLUBS.map((club) => {
      const clubRuns = entries.filter((e) => e.clubTag === club.tag);
      const totalMeters = clubRuns.reduce((sum, r) => sum + r.distanceMeters, 0);
      const totalKlakson = clubRuns.reduce((sum, r) => sum + r.klaksonCount, 0);
      return {
        ...club,
        runCount: clubRuns.length,
        totalKm: Number((totalMeters / 1000).toFixed(1)),
        totalKlakson,
      };
    });
    res.json({ clubs });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hidup di Jalan Jakarta platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
