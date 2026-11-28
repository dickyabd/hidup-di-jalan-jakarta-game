import * as THREE from 'three';
import type { BotVehicleKind } from '../types/game';

// Shared geometries for performance optimization
const boxGeoCache = new Map<string, THREE.BoxGeometry>();

function getBoxGeo(w: number, h: number, d: number): THREE.BoxGeometry {
  const key = `${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
  let geo = boxGeoCache.get(key);
  if (!geo) {
    geo = new THREE.BoxGeometry(w, h, d);
    boxGeoCache.set(key, geo);
  }
  return geo;
}

// Material helpers
export function createVoxelMaterial(
  color: number | string,
  options: {
    roughness?: number;
    metalness?: number;
    emissive?: number | string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
  } = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: options.roughness ?? 0.5,
    metalness: options.metalness ?? 0.1,
    emissive: options.emissive ? new THREE.Color(options.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: options.emissiveIntensity ?? 0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    flatShading: true,
  });
}

export function createVoxelMesh(
  w: number,
  h: number,
  d: number,
  color: number | string,
  x = 0,
  y = 0,
  z = 0,
  options?: {
    roughness?: number;
    metalness?: number;
    emissive?: number | string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
  }
): THREE.Mesh {
  const geo = getBoxGeo(w, h, d);
  const mat = createVoxelMaterial(color, options);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Helper to add 4 standard voxel wheels
function addStandardWheels(
  group: THREE.Group,
  trackWidth: number,
  wheelbase: number,
  wheelRadius = 0.55,
  wheelWidth = 0.5,
  rimColor = 0xCBD5E1
) {
  const y = wheelRadius;
  const positions = [
    [-trackWidth / 2, y, -wheelbase / 2],
    [trackWidth / 2, y, -wheelbase / 2],
    [-trackWidth / 2, y, wheelbase / 2],
    [trackWidth / 2, y, wheelbase / 2],
  ];

  for (const [wx, wy, wz] of positions) {
    // Tire
    const tire = createVoxelMesh(wheelWidth, wheelRadius * 2, wheelRadius * 2, 0x1E293B, wx, 0, wz, {
      roughness: 0.9,
    });
    group.add(tire);
    // Rim accent
    const rimX = wx < 0 ? wx - 0.05 : wx + 0.05;
    const rim = createVoxelMesh(0.12, wheelRadius * 1.1, wheelRadius * 1.1, rimColor, rimX, wy - wheelRadius * 0.55, wz, {
      metalness: 0.8,
      roughness: 0.3,
    });
    group.add(rim);
  }
}

// Standard Headlights & Taillights
function addLights(
  group: THREE.Group,
  width: number,
  length: number,
  baseY: number,
  lightH = 0.45,
  frontZOffset = 0,
  rearZOffset = 0
) {
  const halfW = width / 2;
  const frontZ = -length / 2 + frontZOffset;
  const rearZ = length / 2 + rearZOffset;

  // Headlights (Front is -Z)
  const hlMat = { emissive: 0xFEF08A, emissiveIntensity: 0.9, roughness: 0.2 };
  group.add(createVoxelMesh(0.7, lightH, 0.2, 0xFFFBEB, -halfW + 0.5, baseY, frontZ - 0.1, hlMat));
  group.add(createVoxelMesh(0.7, lightH, 0.2, 0xFFFBEB, halfW - 0.5, baseY, frontZ - 0.1, hlMat));

  // Taillights (Rear is +Z)
  const tlMat = { emissive: 0xEF4444, emissiveIntensity: 0.8, roughness: 0.2 };
  const leftTl = createVoxelMesh(0.65, lightH, 0.2, 0xDC2626, -halfW + 0.5, baseY, rearZ + 0.1, tlMat);
  leftTl.name = 'taillight_left';
  const rightTl = createVoxelMesh(0.65, lightH, 0.2, 0xDC2626, halfW - 0.5, baseY, rearZ + 0.1, tlMat);
  rightTl.name = 'taillight_right';
  group.add(leftTl);
  group.add(rightTl);
}

// ---------------------------------------------------------------------
// 1. COMPACT HATCHBACKS (Brio Macet & Agya Gesit)
// ---------------------------------------------------------------------
export function buildBrioVoxel(primaryColor: string | number, accentColor: string | number): THREE.Group {
  const car = new THREE.Group();
  car.name = 'brio_macet';

  // Dimensions: 4.2w x 6.8l x 2.8h
  const w = 4.2;
  const l = 6.8;

  // Undercarriage & Wheels
  car.add(createVoxelMesh(3.4, 0.35, 6.2, 0x0F172A, 0, 0.35, 0));
  addStandardWheels(car, 3.8, 4.4, 0.55, 0.48);

  // Lower Body Chassis
  car.add(createVoxelMesh(w, 0.95, l, primaryColor, 0, 0.6, 0));

  // Front Bumper with black intake & fog inserts
  car.add(createVoxelMesh(w - 0.4, 0.45, 0.3, 0x0F172A, 0, 0.6, -l / 2 - 0.1));
  car.add(createVoxelMesh(1.8, 0.3, 0.2, 0x000000, 0, 0.65, -l / 2 - 0.22));

  // Hood & Front Nose
  car.add(createVoxelMesh(w - 0.3, 0.4, 2.2, primaryColor, 0, 1.55, -1.8));

  // Glass Cabin (Tapered Hatchback Greenhouse)
  const glassW = w - 0.4;
  car.add(createVoxelMesh(glassW, 1.05, 3.8, 0x0F172A, 0, 1.55, 0.6, { roughness: 0.15 }));

  // Roof
  car.add(createVoxelMesh(glassW - 0.2, 0.3, 3.6, primaryColor, 0, 2.6, 0.6));

  // Brio signature: Full-glass dark rear hatch & sporty rear roof spoiler
  car.add(createVoxelMesh(glassW - 0.2, 0.8, 0.25, 0x020617, 0, 1.55, l / 2 + 0.05, { roughness: 0.1 }));
  car.add(createVoxelMesh(glassW, 0.25, 0.7, accentColor, 0, 2.85, l / 2 - 0.2));

  // Headlights & Taillights
  addLights(car, w, l, 0.95);

  return car;
}

export function buildAgyaVoxel(primaryColor: string | number, accentColor: string | number): THREE.Group {
  const car = new THREE.Group();
  car.name = 'agya_gesit';

  const w = 4.1;
  const l = 6.6;

  car.add(createVoxelMesh(3.3, 0.35, 6.0, 0x0F172A, 0, 0.35, 0));
  addStandardWheels(car, 3.7, 4.2, 0.52, 0.46);

  // Lower Body Chassis
  car.add(createVoxelMesh(w, 0.9, l, primaryColor, 0, 0.6, 0));

  // Sporty front splitter & red accent blade
  car.add(createVoxelMesh(w + 0.1, 0.2, 0.4, 0x0F172A, 0, 0.45, -l / 2 - 0.15));
  car.add(createVoxelMesh(2.2, 0.12, 0.15, accentColor, 0, 0.5, -l / 2 - 0.3));

  // Hood
  car.add(createVoxelMesh(w - 0.3, 0.38, 2.0, primaryColor, 0, 1.5, -1.8));

  // Glass Cabin
  const glassW = w - 0.4;
  car.add(createVoxelMesh(glassW, 1.05, 3.6, 0x0F172A, 0, 1.5, 0.55, { roughness: 0.15 }));

  // Roof
  car.add(createVoxelMesh(glassW - 0.2, 0.28, 3.4, primaryColor, 0, 2.55, 0.55));

  // Dual-Fin Aero Spoiler at rear
  car.add(createVoxelMesh(glassW + 0.1, 0.2, 0.8, accentColor, 0, 2.8, l / 2 - 0.25));
  car.add(createVoxelMesh(0.18, 0.35, 0.6, 0x0F172A, -glassW / 2, 2.65, l / 2 - 0.25));
  car.add(createVoxelMesh(0.18, 0.35, 0.6, 0x0F172A, glassW / 2, 2.65, l / 2 - 0.25));

  addLights(car, w, l, 0.92);

  return car;
}

// ---------------------------------------------------------------------
// 2. MINI COOPER SENOPATI (Compact rounded-block + racing stripes + white roof)
// ---------------------------------------------------------------------
export function buildMiniCooperVoxel(primaryColor: string | number, accentColor: string | number): THREE.Group {
  const car = new THREE.Group();
  car.name = 'mini_cooper';

  const w = 4.1;
  const l = 6.2;

  car.add(createVoxelMesh(3.3, 0.35, 5.8, 0x0F172A, 0, 0.35, 0));
  addStandardWheels(car, 3.8, 4.0, 0.52, 0.52, 0xF8FAFC);

  // Black fender flares around all wheels
  car.add(createVoxelMesh(w + 0.25, 0.4, 1.4, 0x0F172A, 0, 0.75, -2.0));
  car.add(createVoxelMesh(w + 0.25, 0.4, 1.4, 0x0F172A, 0, 0.75, 2.0));

  // Main Rounded Lower Body
  car.add(createVoxelMesh(w, 0.95, l, primaryColor, 0, 0.65, 0));

  // Front Chrome Hex Grille
  car.add(createVoxelMesh(2.2, 0.55, 0.25, 0xE2E8F0, 0, 0.8, -l / 2 - 0.1, { metalness: 0.9 }));
  car.add(createVoxelMesh(1.9, 0.4, 0.15, 0x0F172A, 0, 0.85, -l / 2 - 0.2));

  // Hood with twin white racing stripes
  car.add(createVoxelMesh(w - 0.3, 0.38, 2.0, primaryColor, 0, 1.6, -1.6));
  car.add(createVoxelMesh(0.3, 0.05, 1.8, 0xFFFFFF, -0.7, 1.99, -1.6));
  car.add(createVoxelMesh(0.3, 0.05, 1.8, 0xFFFFFF, 0.7, 1.99, -1.6));

  // Round chrome bug-eye headlights
  const hlMat = { emissive: 0xFEF08A, emissiveIntensity: 0.95 };
  car.add(createVoxelMesh(0.65, 0.65, 0.3, 0xE2E8F0, -1.4, 1.45, -l / 2 - 0.05, { metalness: 0.9 }));
  car.add(createVoxelMesh(0.48, 0.48, 0.2, 0xFFFBEB, -1.4, 1.52, -l / 2 - 0.15, hlMat));
  car.add(createVoxelMesh(0.65, 0.65, 0.3, 0xE2E8F0, 1.4, 1.45, -l / 2 - 0.05, { metalness: 0.9 }));
  car.add(createVoxelMesh(0.48, 0.48, 0.2, 0xFFFBEB, 1.4, 1.52, -l / 2 - 0.15, hlMat));

  // Glass Cabin with black pillars
  const glassW = w - 0.35;
  car.add(createVoxelMesh(glassW, 1.0, 3.4, 0x0F172A, 0, 1.6, 0.6, { roughness: 0.15 }));

  // Signature Floating White Roof
  car.add(createVoxelMesh(glassW + 0.15, 0.32, 3.6, 0xF8FAFC, 0, 2.6, 0.6, { roughness: 0.3 }));

  // Dual Center Chrome Exhaust on rear bumper
  car.add(createVoxelMesh(0.24, 0.24, 0.4, 0xCBD5E1, -0.22, 0.55, l / 2 + 0.15, { metalness: 0.9 }));
  car.add(createVoxelMesh(0.24, 0.24, 0.4, 0xCBD5E1, 0.22, 0.55, l / 2 + 0.15, { metalness: 0.9 }));

  // Taillights
  const tlMat = { emissive: 0xEF4444, emissiveIntensity: 0.8 };
  car.add(createVoxelMesh(0.55, 0.7, 0.2, 0xDC2626, -w / 2 + 0.45, 1.05, l / 2 + 0.08, tlMat));
  car.add(createVoxelMesh(0.55, 0.7, 0.2, 0xDC2626, w / 2 - 0.45, 1.05, l / 2 + 0.08, tlMat));

  return car;
}

// ---------------------------------------------------------------------
// 3. MPVS (Avanza Sejuta Umat & Innova Reborn)
// ---------------------------------------------------------------------
export function buildAvanzaVoxel(primaryColor: string | number, accentColor: string | number): THREE.Group {
  const car = new THREE.Group();
  car.name = 'avanza_sejuta_umat';

  const w = 4.5;
  const l = 8.2;

  car.add(createVoxelMesh(3.6, 0.4, 7.4, 0x0F172A, 0, 0.35, 0));
  addStandardWheels(car, 4.0, 5.4, 0.58, 0.5);

  // Lower Body Chassis (Family MPV length)
  car.add(createVoxelMesh(w, 1.05, l, primaryColor, 0, 0.65, 0));

  // Front Hood
  car.add(createVoxelMesh(w - 0.35, 0.42, 2.4, primaryColor, 0, 1.7, -2.4));

  // Chrome Grille Bar
  car.add(createVoxelMesh(2.8, 0.35, 0.2, 0xCBD5E1, 0, 1.15, -l / 2 - 0.1, { metalness: 0.8 }));

  // Long 3-Row Cabin Glass
  const glassW = w - 0.38;
  car.add(createVoxelMesh(glassW, 1.15, 5.0, 0x0F172A, 0, 1.7, 0.9, { roughness: 0.15 }));

  // Body-Colored Pillars dividing 3 window rows
  car.add(createVoxelMesh(glassW + 0.05, 1.15, 0.3, primaryColor, 0, 1.7, -0.4));
  car.add(createVoxelMesh(glassW + 0.05, 1.15, 0.3, primaryColor, 0, 1.7, 1.8));

  // Roof
  car.add(createVoxelMesh(glassW - 0.1, 0.32, 5.2, primaryColor, 0, 2.85, 0.9));

  addLights(car, w, l, 1.05);

  return car;
}

export function buildInnovaVoxel(primaryColor: string | number, accentColor: string | number): THREE.Group {
  const car = new THREE.Group();
  car.name = 'innova_reborn';

  // Innova Reborn is noticeably wider and longer than Avanza
  const w = 4.8;
  const l = 8.6;

  car.add(createVoxelMesh(3.9, 0.4, 7.8, 0x0F172A, 0, 0.38, 0));
  addStandardWheels(car, 4.3, 5.6, 0.6, 0.52, 0x64748B);

  // Lower Body with muscular shoulder lines
  car.add(createVoxelMesh(w, 1.15, l, primaryColor, 0, 0.68, 0));

  // Aggressive dual-blade chrome grille
  car.add(createVoxelMesh(3.2, 0.65, 0.25, 0xCBD5E1, 0, 1.1, -l / 2 - 0.1, { metalness: 0.85 }));
  car.add(createVoxelMesh(3.0, 0.2, 0.15, 0x0F172A, 0, 1.15, -l / 2 - 0.2));

  // Front Hood with power lines
  car.add(createVoxelMesh(w - 0.35, 0.45, 2.6, primaryColor, 0, 1.83, -2.5));

  // Long Tinted Cabin with black floating pillars
  const glassW = w - 0.4;
  car.add(createVoxelMesh(glassW, 1.18, 5.2, 0x0F172A, 0, 1.83, 1.05, { roughness: 0.15 }));

  // Roof
  car.add(createVoxelMesh(glassW - 0.1, 0.35, 5.3, primaryColor, 0, 3.01, 1.05));

  // Shark-Fin Antenna on rear roof
  car.add(createVoxelMesh(0.18, 0.3, 0.45, primaryColor, 0, 3.36, 2.8));

  // Wrap-around rear spoiler
  car.add(createVoxelMesh(glassW + 0.1, 0.25, 0.8, accentColor, 0, 3.15, l / 2 - 0.3));

  addLights(car, w, l, 1.15);

  return car;
}

// ---------------------------------------------------------------------
// 4. LARGE SUVS (Pajero Bos & Fortuner Tangguh)
// ---------------------------------------------------------------------
export function buildPajeroVoxel(primaryColor: string | number, accentColor: string | number): THREE.Group {
  const car = new THREE.Group();
  car.name = 'pajero_bos';

  // Wider, taller, heavy-duty body
  const w = 5.2;
  const l = 9.0;

  // High ground clearance undercarriage
  car.add(createVoxelMesh(4.2, 0.5, 8.0, 0x0F172A, 0, 0.45, 0));
  addStandardWheels(car, 4.6, 5.8, 0.72, 0.6, 0x64748B);

  // Muscular flared wheel arches
  car.add(createVoxelMesh(w + 0.4, 0.5, 1.8, 0x0F172A, 0, 0.9, -2.9));
  car.add(createVoxelMesh(w + 0.4, 0.5, 1.8, 0x0F172A, 0, 0.9, 2.9));

  // Massive Lower SUV Body
  car.add(createVoxelMesh(w, 1.3, l, primaryColor, 0, 0.8, 0));

  // Pajero signature: Front Nudge/Bull-Bar in silver
  car.add(createVoxelMesh(3.4, 1.1, 0.35, 0xCBD5E1, 0, 0.95, -l / 2 - 0.2, { metalness: 0.85 }));
  car.add(createVoxelMesh(0.35, 1.0, 0.2, 0xCBD5E1, -1.4, 1.0, -l / 2 - 0.22, { metalness: 0.85 }));
  car.add(createVoxelMesh(0.35, 1.0, 0.2, 0xCBD5E1, 1.4, 1.0, -l / 2 - 0.22, { metalness: 0.85 }));

  // Hood with air intake bulge
  car.add(createVoxelMesh(w - 0.4, 0.5, 2.8, primaryColor, 0, 2.1, -2.6));
  car.add(createVoxelMesh(1.6, 0.25, 1.2, 0x0F172A, 0, 2.6, -2.4));

  // High Cabin Glass
  const glassW = w - 0.45;
  car.add(createVoxelMesh(glassW, 1.25, 5.4, 0x0F172A, 0, 2.1, 1.15, { roughness: 0.15 }));

  // Roof
  car.add(createVoxelMesh(glassW - 0.15, 0.38, 5.5, primaryColor, 0, 3.35, 1.15));

  // Pajero Tubular Roof Rack Basket
  const rackW = glassW - 0.3;
  car.add(createVoxelMesh(rackW, 0.12, 4.2, 0x0F172A, 0, 3.73, 1.1));
  car.add(createVoxelMesh(0.15, 0.35, 4.2, 0x0F172A, -rackW / 2, 3.73, 1.1));
  car.add(createVoxelMesh(0.15, 0.35, 4.2, 0x0F172A, rackW / 2, 3.73, 1.1));

  // Rear-mounted spare tire cover block on tailgate
  car.add(createVoxelMesh(2.2, 2.2, 0.6, 0x0F172A, 0, 1.5, l / 2 + 0.3));
  car.add(createVoxelMesh(1.6, 1.6, 0.3, accentColor, 0, 1.8, l / 2 + 0.5));

  addLights(car, w, l, 1.25, 0.55);

  return car;
}

export function buildFortunerVoxel(primaryColor: string | number, accentColor: string | number): THREE.Group {
  const car = new THREE.Group();
  car.name = 'fortuner_tangguh';

  const w = 5.2;
  const l = 9.0;

  car.add(createVoxelMesh(4.2, 0.5, 8.0, 0x0F172A, 0, 0.45, 0));
  addStandardWheels(car, 4.6, 5.8, 0.72, 0.6, 0xE2E8F0);

  // Side Armor Cladding & Heavy Steps
  car.add(createVoxelMesh(w + 0.3, 0.25, 5.2, 0x0F172A, 0, 0.65, 0.2));
  car.add(createVoxelMesh(w + 0.4, 0.5, 1.8, 0x0F172A, 0, 0.9, -2.9));
  car.add(createVoxelMesh(w + 0.4, 0.5, 1.8, 0x0F172A, 0, 0.9, 2.9));

  // Muscular Body
  car.add(createVoxelMesh(w, 1.3, l, primaryColor, 0, 0.8, 0));

  // Fortuner Aggressive Chrome Grille & Skid Plate
  car.add(createVoxelMesh(3.8, 0.8, 0.3, 0xCBD5E1, 0, 1.05, -l / 2 - 0.15, { metalness: 0.9 }));
  car.add(createVoxelMesh(3.4, 0.35, 0.2, 0x0F172A, 0, 1.1, -l / 2 - 0.25));
  car.add(createVoxelMesh(2.6, 0.3, 0.3, 0x94A3B8, 0, 0.55, -l / 2 - 0.2, { metalness: 0.8 }));

  // Hood with prominent power-dome
  car.add(createVoxelMesh(w - 0.4, 0.5, 2.8, primaryColor, 0, 2.1, -2.6));
  car.add(createVoxelMesh(2.0, 0.2, 2.4, primaryColor, 0, 2.6, -2.6));

  // Glass Cabin
  const glassW = w - 0.45;
  car.add(createVoxelMesh(glassW, 1.25, 5.4, 0x0F172A, 0, 2.1, 1.15, { roughness: 0.15 }));

  // Roof
  car.add(createVoxelMesh(glassW - 0.15, 0.38, 5.5, primaryColor, 0, 3.35, 1.15));

  // Silver Roof Rails
  car.add(createVoxelMesh(0.18, 0.25, 4.6, 0xCBD5E1, -glassW / 2 + 0.25, 3.73, 1.15, { metalness: 0.8 }));
  car.add(createVoxelMesh(0.18, 0.25, 4.6, 0xCBD5E1, glassW / 2 - 0.25, 3.73, 1.15, { metalness: 0.8 }));

  // Rear Rugged Bumper & Skid Plate
  car.add(createVoxelMesh(w - 0.2, 0.4, 0.35, 0x0F172A, 0, 0.75, l / 2 + 0.15));
  car.add(createVoxelMesh(2.8, 0.22, 0.25, 0x94A3B8, 0, 0.6, l / 2 + 0.28, { metalness: 0.8 }));

  addLights(car, w, l, 1.25, 0.55);

  return car;
}

// ---------------------------------------------------------------------
// 5. SEDAN TOL EKSEKUTIF (Elongated 3-box sedan: distinct hood, cabin, trunk)
// ---------------------------------------------------------------------
export function buildSedanVoxel(primaryColor: string | number, accentColor: string | number): THREE.Group {
  const car = new THREE.Group();
  car.name = 'sedan_eksekutif';

  const w = 4.6;
  const l = 8.4;

  car.add(createVoxelMesh(3.8, 0.35, 7.6, 0x0F172A, 0, 0.32, 0));
  addStandardWheels(car, 4.1, 5.4, 0.54, 0.5, 0xE2E8F0);

  // Lower Body Chassis
  car.add(createVoxelMesh(w, 0.88, l, primaryColor, 0, 0.55, 0));

  // 1) Distinct Front Hood (Long & Sleek)
  car.add(createVoxelMesh(w - 0.3, 0.35, 2.8, primaryColor, 0, 1.43, -2.4));

  // Front Wide Grille & Splitter
  car.add(createVoxelMesh(3.2, 0.42, 0.2, 0x0F172A, 0, 0.8, -l / 2 - 0.1));
  car.add(createVoxelMesh(2.8, 0.15, 0.15, 0xCBD5E1, 0, 0.85, -l / 2 - 0.18, { metalness: 0.85 }));

  // 2) Centered Glass Cabin (Sloped Windshield & Rear Glass)
  const glassW = w - 0.38;
  car.add(createVoxelMesh(glassW, 1.05, 3.8, 0x0F172A, 0, 1.43, 0.2, { roughness: 0.15 }));

  // Roof
  car.add(createVoxelMesh(glassW - 0.2, 0.26, 3.4, primaryColor, 0, 2.48, 0.2));

  // 3) Separate Rear Trunk Deck with Ducktail Lip Spoiler
  car.add(createVoxelMesh(w - 0.32, 0.4, 1.8, primaryColor, 0, 1.35, 3.0));
  car.add(createVoxelMesh(w - 0.25, 0.18, 0.4, accentColor, 0, 1.75, 3.8));

  // Dual Twin Exhausts
  car.add(createVoxelMesh(0.5, 0.2, 0.3, 0x94A3B8, -1.4, 0.55, l / 2 + 0.12, { metalness: 0.9 }));
  car.add(createVoxelMesh(0.5, 0.2, 0.3, 0x94A3B8, 1.4, 0.55, l / 2 + 0.12, { metalness: 0.9 }));

  addLights(car, w, l, 0.9);

  return car;
}

// ---------------------------------------------------------------------
// 6. ANGKOT BAJA LEGEND (Boxy blue van + roof luggage rack + side stripe)
// ---------------------------------------------------------------------
export function buildAngkotVoxel(primaryColor: string | number, accentColor: string | number): THREE.Group {
  const car = new THREE.Group();
  car.name = 'angkot_legend';

  const w = 4.4;
  const l = 7.4;

  car.add(createVoxelMesh(3.6, 0.4, 6.6, 0x0F172A, 0, 0.35, 0));
  addStandardWheels(car, 3.9, 4.6, 0.56, 0.5, 0xF59E0B);

  // Lower Body Chassis (Classic Jakarta Angkot Blue)
  car.add(createVoxelMesh(w, 1.1, l, primaryColor, 0, 0.65, 0));

  // Signature Yellow & Red Livery Stripe across both flanks
  car.add(createVoxelMesh(w + 0.08, 0.2, l - 0.4, accentColor, 0, 1.05, 0));
  car.add(createVoxelMesh(w + 0.09, 0.1, l - 0.4, 0xEF4444, 0, 1.25, 0));

  // Front Stubby Hood
  car.add(createVoxelMesh(w - 0.3, 0.35, 1.4, primaryColor, 0, 1.75, -2.6));

  // Boxy Cabin Glass with passenger slide windows
  const glassW = w - 0.35;
  car.add(createVoxelMesh(glassW, 1.25, 4.8, 0x0F172A, 0, 1.75, 0.7, { roughness: 0.15 }));

  // Angkot Route Number Sign on Windshield ("M01" / "S03")
  car.add(createVoxelMesh(1.8, 0.4, 0.15, 0xEF4444, 0, 2.5, -1.65));

  // Roof
  car.add(createVoxelMesh(glassW - 0.1, 0.32, 5.0, primaryColor, 0, 3.0, 0.7));

  // Roof Luggage Rack with Cargo & Spare Tire
  const rackW = glassW - 0.4;
  car.add(createVoxelMesh(rackW, 0.12, 3.6, 0xCBD5E1, 0, 3.32, 0.8, { metalness: 0.8 }));
  car.add(createVoxelMesh(0.12, 0.35, 3.6, 0xCBD5E1, -rackW / 2, 3.32, 0.8, { metalness: 0.8 }));
  car.add(createVoxelMesh(0.12, 0.35, 3.6, 0xCBD5E1, rackW / 2, 3.32, 0.8, { metalness: 0.8 }));

  // Luggage bags & spare tire on roof
  car.add(createVoxelMesh(1.4, 0.6, 1.4, 0x0F172A, -0.6, 3.5, 0.6)); // spare wheel
  car.add(createVoxelMesh(1.2, 0.55, 1.2, 0x78350F, 0.7, 3.5, 1.2)); // brown cargo box
  car.add(createVoxelMesh(1.1, 0.45, 1.0, 0x1E3A8A, 0.6, 3.5, 0.1)); // blue duffel

  // Steel Step Rear Bumper
  car.add(createVoxelMesh(w + 0.1, 0.25, 0.4, 0x475569, 0, 0.6, l / 2 + 0.2, { metalness: 0.8 }));

  addLights(car, w, l, 1.05);

  return car;
}

// ---------------------------------------------------------------------
// 7. BOT TRAFFIC VEHICLES (Cars, TransJakarta Buses, Trucks & Containers)
// ---------------------------------------------------------------------
export function buildBotBusVoxel(bodyColor = 0x0284C7): THREE.Group {
  const bus = new THREE.Group();
  bus.name = 'bot_transjakarta_bus';

  const w = 5.6;
  const l = 16.0;

  bus.add(createVoxelMesh(4.4, 0.5, 14.8, 0x0F172A, 0, 0.4, 0));
  // 6 wheels
  addStandardWheels(bus, 4.8, 10.0, 0.75, 0.6, 0xE2E8F0);
  addStandardWheels(bus, 4.8, 4.0, 0.75, 0.6, 0xE2E8F0);

  // Lower Body Chassis (TransJakarta Blue)
  bus.add(createVoxelMesh(w, 1.6, l, bodyColor, 0, 0.9, 0));

  // Middle White Stripe
  bus.add(createVoxelMesh(w + 0.05, 0.4, l - 0.2, 0xF8FAFC, 0, 1.9, 0));

  // Panoramic Glass Windows along both sides
  const glassW = w - 0.35;
  bus.add(createVoxelMesh(glassW, 1.4, l - 0.8, 0x0F172A, 0, 2.5, 0, { roughness: 0.1 }));

  // Front Destination LED Screen ("KORIDOR 1 · BLOK M - KOTA")
  bus.add(createVoxelMesh(3.4, 0.5, 0.2, 0xF59E0B, 0, 3.3, -l / 2 - 0.1, {
    emissive: 0xF59E0B,
    emissiveIntensity: 0.9,
  }));

  // Roof
  bus.add(createVoxelMesh(glassW - 0.1, 0.35, l - 0.6, 0xF8FAFC, 0, 3.9, 0));

  // Dual AC Units on Roof with vents
  bus.add(createVoxelMesh(3.2, 0.45, 2.8, 0xCBD5E1, 0, 4.25, -3.2));
  bus.add(createVoxelMesh(3.2, 0.45, 2.8, 0xCBD5E1, 0, 4.25, 3.2));

  addLights(bus, w, l, 1.2, 0.6);

  return bus;
}

export function buildBotBoxTruckVoxel(cabColor = 0xF97316): THREE.Group {
  const truck = new THREE.Group();
  truck.name = 'bot_box_truck';

  const w = 5.4;
  const l = 11.2;

  truck.add(createVoxelMesh(4.2, 0.45, 10.2, 0x0F172A, 0, 0.4, 0));
  addStandardWheels(truck, 4.6, 6.8, 0.7, 0.55);

  // Front Cab
  const cabL = 3.6;
  const cabZ = -l / 2 + cabL / 2;
  truck.add(createVoxelMesh(w - 0.2, 1.5, cabL, cabColor, 0, 0.85, cabZ));
  truck.add(createVoxelMesh(w - 0.5, 1.1, cabL - 0.4, 0x0F172A, 0, 2.35, cabZ + 0.1, { roughness: 0.15 }));
  truck.add(createVoxelMesh(w - 0.4, 0.3, cabL - 0.2, cabColor, 0, 3.45, cabZ));

  // Sun Visor on Cab
  truck.add(createVoxelMesh(w, 0.2, 0.6, 0x0F172A, 0, 3.35, -l / 2 - 0.2));

  // Big Square Cargo Box in Rear
  const boxL = 7.0;
  const boxZ = l / 2 - boxL / 2;
  truck.add(createVoxelMesh(w, 3.2, boxL, 0xE2E8F0, 0, 1.0, boxZ));

  // Cargo Box Door Hinges & Yellow Hazard Chevrons
  truck.add(createVoxelMesh(w - 0.4, 0.35, 0.2, 0xF59E0B, 0, 1.1, l / 2 + 0.1));

  addLights(truck, w, l, 1.1, 0.5);

  return truck;
}

export function buildBotContainerVoxel(cabColor = 0xDC2626, trailerColor = 0x059669): THREE.Group {
  const rig = new THREE.Group();
  rig.name = 'bot_container_rig';

  const w = 5.8;
  const l = 18.0;

  // Semi-truck Cab in front
  const cabL = 4.4;
  const cabZ = -l / 2 + cabL / 2;
  rig.add(createVoxelMesh(w - 0.4, 1.7, cabL, cabColor, 0, 0.9, cabZ));
  rig.add(createVoxelMesh(w - 0.6, 1.3, cabL - 0.6, 0x0F172A, 0, 2.6, cabZ + 0.2, { roughness: 0.15 }));
  rig.add(createVoxelMesh(w - 0.5, 0.4, cabL - 0.3, cabColor, 0, 3.9, cabZ));

  // Vertical Chrome Exhaust Stacks behind cab
  rig.add(createVoxelMesh(0.3, 2.6, 0.3, 0xCBD5E1, -w / 2 + 0.6, 2.8, cabZ + cabL / 2 - 0.2, { metalness: 0.95 }));
  rig.add(createVoxelMesh(0.3, 2.6, 0.3, 0xCBD5E1, w / 2 - 0.6, 2.8, cabZ + cabL / 2 - 0.2, { metalness: 0.95 }));

  // Wheels on cab
  addStandardWheels(rig, 4.8, 3.2, 0.75, 0.6, 0x94A3B8);

  // Container Trailer in rear (articulated gap)
  const trailerL = 12.0;
  const trailerZ = l / 2 - trailerL / 2;
  rig.add(createVoxelMesh(w, 3.6, trailerL, trailerColor, 0, 1.1, trailerZ));

  // Corrugated Ribbed Panels on container sides
  for (let rz = trailerZ - trailerL / 2 + 1.2; rz < trailerZ + trailerL / 2 - 0.8; rz += 1.4) {
    rig.add(createVoxelMesh(w + 0.15, 3.2, 0.25, trailerColor, 0, 1.3, rz));
  }

  // Trailer Wheels
  const twPositions = [
    [-2.4, 0.75, l / 2 - 2.8],
    [2.4, 0.75, l / 2 - 2.8],
    [-2.4, 0.75, l / 2 - 1.2],
    [2.4, 0.75, l / 2 - 1.2],
  ];
  for (const [wx, wy, wz] of twPositions) {
    rig.add(createVoxelMesh(0.6, 1.5, 1.5, 0x1E293B, wx, 0, wz));
  }

  // Rear Hazard Chevrons & Heavy Bumper
  rig.add(createVoxelMesh(w - 0.4, 0.4, 0.2, 0xF59E0B, 0, 1.2, l / 2 + 0.1));

  addLights(rig, w, l, 1.1, 0.5);

  return rig;
}

export function buildBotTaxiVoxel(): THREE.Group {
  const taxi = buildSedanVoxel(0x0284C7, 0xFACC15);
  taxi.name = 'bot_blue_bird_taxi';

  // Yellow Taxi Roof Light
  taxi.add(createVoxelMesh(1.4, 0.4, 0.6, 0xFACC15, 0, 2.8, 0.2, {
    emissive: 0xFACC15,
    emissiveIntensity: 0.8,
  }));
  return taxi;
}

export function buildBotSupirGilaVoxel(): THREE.Group {
  const car = new THREE.Group();
  car.name = 'bot_supir_gila';

  const w = 5.2;
  const l = 9.2;

  car.add(createVoxelMesh(4.2, 0.5, 8.2, 0x000000, 0, 0.45, 0));
  addStandardWheels(car, 4.6, 5.8, 0.75, 0.6, 0xEF4444);

  // Menacing Matte Black & Blood Red SUV Body
  car.add(createVoxelMesh(w, 1.35, l, 0x18181B, 0, 0.8, 0, { roughness: 0.8 }));
  car.add(createVoxelMesh(w + 0.1, 0.35, l - 0.4, 0xDC2626, 0, 1.2, 0));

  // Exposed Supercharger Blower on Hood
  car.add(createVoxelMesh(1.8, 0.8, 1.4, 0xCBD5E1, 0, 2.2, -2.4, { metalness: 0.9 }));
  car.add(createVoxelMesh(1.4, 0.4, 0.6, 0xDC2626, 0, 2.9, -2.6));

  // Tinted Red Cabin Glass
  const glassW = w - 0.45;
  car.add(createVoxelMesh(glassW, 1.25, 5.4, 0x450A0A, 0, 2.15, 1.1, {
    roughness: 0.1,
    emissive: 0x7F1D1D,
    emissiveIntensity: 0.4,
  }));

  // Roof with Dual Hazard Strobes
  car.add(createVoxelMesh(glassW - 0.2, 0.35, 5.5, 0x18181B, 0, 3.4, 1.1));
  car.add(createVoxelMesh(0.6, 0.3, 0.6, 0xEF4444, -1.2, 3.75, 0.2, {
    emissive: 0xEF4444,
    emissiveIntensity: 1.5,
  }));
  car.add(createVoxelMesh(0.6, 0.3, 0.6, 0x38BDF8, 1.2, 3.75, 0.2, {
    emissive: 0x38BDF8,
    emissiveIntensity: 1.5,
  }));

  // Blood Red Headlights & Taillights
  const hlMat = { emissive: 0xEF4444, emissiveIntensity: 1.5 };
  car.add(createVoxelMesh(0.8, 0.5, 0.2, 0xDC2626, -w / 2 + 0.6, 1.3, -l / 2 - 0.1, hlMat));
  car.add(createVoxelMesh(0.8, 0.5, 0.2, 0xDC2626, w / 2 - 0.6, 1.3, -l / 2 - 0.1, hlMat));

  const tlMat = { emissive: 0xDC2626, emissiveIntensity: 1.8 };
  car.add(createVoxelMesh(0.8, 0.5, 0.2, 0x991B1B, -w / 2 + 0.6, 1.3, l / 2 + 0.1, tlMat));
  car.add(createVoxelMesh(0.8, 0.5, 0.2, 0x991B1B, w / 2 - 0.6, 1.3, l / 2 + 0.1, tlMat));

  return car;
}

// ---------------------------------------------------------------------
// 8. 3D VOXEL RP COIN & POWER-UP PICKUPS
// ---------------------------------------------------------------------
export function buildVoxelRpCoin(): THREE.Group {
  const coin = new THREE.Group();
  coin.name = 'voxel_rp_coin';

  // Golden Octagonal Voxel Disk
  const goldMat = { metalness: 0.85, roughness: 0.25, emissive: 0xF59E0B, emissiveIntensity: 0.35 };
  const r = 1.3;
  const d = 0.35;

  coin.add(createVoxelMesh(r * 2, r * 2, d, 0xFBBF24, 0, -r, 0, goldMat));
  coin.add(createVoxelMesh(r * 1.5, r * 2.3, d, 0xFBBF24, 0, -r * 1.15, 0, goldMat));
  coin.add(createVoxelMesh(r * 2.3, r * 1.5, d, 0xFBBF24, 0, -r * 0.75, 0, goldMat));

  // Embossed Inner Ring
  coin.add(createVoxelMesh(r * 1.4, r * 1.4, d + 0.1, 0xD97706, 0, -r * 0.7, 0, {
    metalness: 0.9,
    roughness: 0.2,
  }));

  // "Rp" Voxel Stamp
  coin.add(createVoxelMesh(0.2, 0.9, d + 0.25, 0x78350F, -0.35, -0.9, 0));
  coin.add(createVoxelMesh(0.45, 0.2, d + 0.25, 0x78350F, -0.15, -0.55, 0));
  coin.add(createVoxelMesh(0.45, 0.2, d + 0.25, 0x78350F, -0.15, -0.85, 0));
  coin.add(createVoxelMesh(0.2, 0.45, d + 0.25, 0x78350F, 0.1, -0.7, 0));

  return coin;
}

export function buildVoxelPowerUpPickup(kind: 'police' | 'helicopter' | 'teleport'): THREE.Group {
  const pickup = new THREE.Group();
  pickup.name = `pickup_${kind}`;

  const colors =
    kind === 'police'
      ? { core: 0x0284C7, glow: 0x38BDF8, emissive: 0x0284C7 }
      : kind === 'helicopter'
      ? { core: 0x059669, glow: 0x34D399, emissive: 0x059669 }
      : { core: 0x7C3AED, glow: 0xC084FC, emissive: 0x7C3AED };

  // Core Voxel Crystal
  pickup.add(createVoxelMesh(1.6, 1.6, 1.6, colors.core, 0, 0, 0, {
    metalness: 0.6,
    roughness: 0.2,
    emissive: colors.emissive,
    emissiveIntensity: 0.6,
  }));

  // Surrounding Orbiting Rings / Cross Voxel
  pickup.add(createVoxelMesh(2.2, 0.35, 2.2, colors.glow, 0, 0.6, 0, {
    metalness: 0.8,
    roughness: 0.2,
    emissive: colors.glow,
    emissiveIntensity: 0.8,
  }));

  if (kind === 'police') {
    // Mini siren light on top
    pickup.add(createVoxelMesh(0.6, 0.8, 0.6, 0xEF4444, -0.4, 1.6, 0, {
      emissive: 0xEF4444,
      emissiveIntensity: 1.5,
    }));
    pickup.add(createVoxelMesh(0.6, 0.8, 0.6, 0x38BDF8, 0.4, 1.6, 0, {
      emissive: 0x38BDF8,
      emissiveIntensity: 1.5,
    }));
  } else if (kind === 'helicopter') {
    // Mini spinning rotor blades
    pickup.add(createVoxelMesh(3.2, 0.15, 0.4, 0xF8FAFC, 0, 1.8, 0));
    pickup.add(createVoxelMesh(0.4, 0.15, 3.2, 0xF8FAFC, 0, 1.8, 0));
  } else {
    // Warp quantum rings
    pickup.add(createVoxelMesh(2.6, 2.6, 0.2, colors.glow, 0, 0, 0, {
      transparent: true,
      opacity: 0.65,
      emissive: colors.glow,
      emissiveIntensity: 0.9,
    }));
  }

  return pickup;
}

// ---------------------------------------------------------------------
// 9. HELICOPTER & PATWAL ESCORT OVERLAYS
// ---------------------------------------------------------------------
export function buildVoxelHelicopter(): THREE.Group {
  const heli = new THREE.Group();
  heli.name = 'airlift_helicopter';

  // Green military/SAR airlift chopper
  heli.add(createVoxelMesh(3.2, 2.4, 6.4, 0x065F46, 0, 0, 0));
  heli.add(createVoxelMesh(2.8, 1.2, 2.2, 0x0F172A, 0, 0.4, -2.4, { roughness: 0.1 })); // cockpit glass

  // Tail Boom
  heli.add(createVoxelMesh(1.0, 1.0, 5.0, 0x065F46, 0, 0.8, 4.8));
  heli.add(createVoxelMesh(0.3, 1.8, 1.0, 0x047857, 0, 1.2, 7.2)); // vertical fin

  // Tail Rotor
  const tailRotor = createVoxelMesh(0.12, 2.2, 0.35, 0xF8FAFC, 0.6, 1.5, 7.2);
  tailRotor.name = 'tail_rotor';
  heli.add(tailRotor);

  // Main Rotor Hub & Long Spinning Blades
  heli.add(createVoxelMesh(0.6, 0.8, 0.6, 0x0F172A, 0, 2.4, 0));
  const mainRotor = new THREE.Group();
  mainRotor.name = 'main_rotor';
  mainRotor.position.set(0, 3.0, 0);
  mainRotor.add(createVoxelMesh(12.0, 0.18, 0.7, 0x1E293B, 0, 0, 0));
  mainRotor.add(createVoxelMesh(0.7, 0.18, 12.0, 0x1E293B, 0, 0, 0));
  // Yellow safety tips on rotor blades
  mainRotor.add(createVoxelMesh(1.2, 0.2, 0.7, 0xFACC15, -5.4, 0, 0));
  mainRotor.add(createVoxelMesh(1.2, 0.2, 0.7, 0xFACC15, 5.4, 0, 0));
  mainRotor.add(createVoxelMesh(0.7, 0.2, 1.2, 0xFACC15, 0, 0, -5.4));
  mainRotor.add(createVoxelMesh(0.7, 0.2, 1.2, 0xFACC15, 0, 0, 5.4));
  heli.add(mainRotor);

  // Landing Skids
  heli.add(createVoxelMesh(0.25, 0.25, 6.2, 0x0F172A, -1.8, -1.2, 0));
  heli.add(createVoxelMesh(0.25, 0.25, 6.2, 0x0F172A, 1.8, -1.2, 0));
  heli.add(createVoxelMesh(0.2, 1.2, 0.2, 0x0F172A, -1.8, -0.6, -1.5));
  heli.add(createVoxelMesh(0.2, 1.2, 0.2, 0x0F172A, -1.8, -0.6, 1.5));
  heli.add(createVoxelMesh(0.2, 1.2, 0.2, 0x0F172A, 1.8, -0.6, -1.5));
  heli.add(createVoxelMesh(0.2, 1.2, 0.2, 0x0F172A, 1.8, -0.6, 1.5));

  return heli;
}

export function buildVoxelPatwalEscort(): THREE.Group {
  // Police cruiser with flashing lights
  const cruiser = buildSedanVoxel(0xF8FAFC, 0x0284C7);
  cruiser.name = 'patwal_cruiser';

  // Police Roof Lightbar
  const bar = new THREE.Group();
  bar.name = 'patwal_lightbar';
  bar.position.set(0, 2.7, 0.2);
  bar.add(createVoxelMesh(2.2, 0.25, 0.6, 0x0F172A, 0, 0, 0));
  const redStrobe = createVoxelMesh(0.9, 0.35, 0.5, 0xEF4444, -0.6, 0.2, 0, {
    emissive: 0xEF4444,
    emissiveIntensity: 2.0,
  });
  redStrobe.name = 'strobe_red';
  const blueStrobe = createVoxelMesh(0.9, 0.35, 0.5, 0x38BDF8, 0.6, 0.2, 0, {
    emissive: 0x38BDF8,
    emissiveIntensity: 2.0,
  });
  blueStrobe.name = 'strobe_blue';
  bar.add(redStrobe);
  bar.add(blueStrobe);
  cruiser.add(bar);

  return cruiser;
}

// ---------------------------------------------------------------------
// 10. ROADSIDE SCENERY PROPS (Sudirman, Gatot Subroto & JORR)
// ---------------------------------------------------------------------
export function buildVoxelSkyscraper(variant: number, height = 24): THREE.Group {
  const bldg = new THREE.Group();
  bldg.name = `skyscraper_${variant}`;

  const colors = [0x0F172A, 0x1E293B, 0x334155, 0x1E1B4B];
  const bldgColor = colors[variant % colors.length];
  const w = 10.0;
  const d = 10.0;

  // Main Stepped Tower Body
  bldg.add(createVoxelMesh(w, height, d, bldgColor, 0, 0, 0));

  // Upper setback tier
  if (height > 16) {
    bldg.add(createVoxelMesh(w - 2.4, height * 0.3, d - 2.4, bldgColor, 0, height, 0));
    // Rooftop Communications Antenna / Spire
    bldg.add(createVoxelMesh(0.4, 5.0, 0.4, 0xCBD5E1, 0, height * 1.3, 0, { metalness: 0.9 }));
  }

  // Illuminated Voxel Window Grids
  const winColors = [0x38BDF8, 0xFDE047, 0x67E8F9, 0xFEF08A];
  const winColor = winColors[variant % winColors.length];
  const winMat = { emissive: winColor, emissiveIntensity: 0.7, roughness: 0.1 };

  for (let wy = 2.0; wy < height - 2.0; wy += 3.2) {
    for (let wx = -w / 2 + 1.6; wx < w / 2 - 1.0; wx += 2.4) {
      // Front and side window voxels
      bldg.add(createVoxelMesh(1.2, 1.4, 0.2, winColor, wx, wy, d / 2 + 0.1, winMat));
      bldg.add(createVoxelMesh(0.2, 1.4, 1.2, winColor, -w / 2 - 0.1, wy, wx, winMat));
    }
  }

  return bldg;
}

export function buildVoxelPalmTree(): THREE.Group {
  const tree = new THREE.Group();
  tree.name = 'voxel_palm_tree';

  // Segmented brown trunk with natural slight curve
  const trunkMat = { roughness: 0.85 };
  tree.add(createVoxelMesh(0.8, 2.2, 0.8, 0x78350F, 0, 0, 0, trunkMat));
  tree.add(createVoxelMesh(0.75, 2.2, 0.75, 0x78350F, 0.1, 2.2, 0.1, trunkMat));
  tree.add(createVoxelMesh(0.7, 2.2, 0.7, 0x78350F, 0.25, 4.4, 0.25, trunkMat));

  // Stepped green palm frond canopy
  const green = 0x15803D;
  const leaves = new THREE.Group();
  leaves.position.set(0.25, 6.6, 0.25);
  leaves.add(createVoxelMesh(2.4, 0.8, 2.4, green, 0, 0, 0));
  leaves.add(createVoxelMesh(4.8, 0.4, 1.4, green, 0, -0.3, 0));
  leaves.add(createVoxelMesh(1.4, 0.4, 4.8, green, 0, -0.3, 0));
  leaves.add(createVoxelMesh(6.2, 0.3, 1.0, 0x16A34A, 0, -0.7, 0));
  leaves.add(createVoxelMesh(1.0, 0.3, 6.2, 0x16A34A, 0, -0.7, 0));
  tree.add(leaves);

  return tree;
}

export function buildVoxelStreetLamp(): THREE.Group {
  const lamp = new THREE.Group();
  lamp.name = 'voxel_street_lamp';

  // Steel pole
  lamp.add(createVoxelMesh(0.3, 6.5, 0.3, 0x475569, 0, 0, 0, { metalness: 0.8 }));
  // Horizontal arm extending over road
  lamp.add(createVoxelMesh(2.4, 0.25, 0.25, 0x475569, 1.2, 6.5, 0, { metalness: 0.8 }));
  // Glowing LED light fixture
  lamp.add(createVoxelMesh(1.2, 0.3, 0.6, 0xFFFBEB, 2.0, 6.35, 0, {
    emissive: 0xFEF08A,
    emissiveIntensity: 1.2,
  }));

  return lamp;
}

export function buildVoxelFlyoverPillar(): THREE.Group {
  const pillar = new THREE.Group();
  pillar.name = 'flyover_pillar';

  // Heavy concrete T-pillar for Gatot Subroto
  pillar.add(createVoxelMesh(2.4, 8.5, 2.4, 0x94A3B8, 0, 0, 0, { roughness: 0.9 }));
  // Top T-beam support
  pillar.add(createVoxelMesh(7.2, 1.4, 3.2, 0x64748B, 0, 8.5, 0, { roughness: 0.9 }));
  // Elevated overpass road segment resting atop pillar
  pillar.add(createVoxelMesh(6.8, 0.8, 14.0, 0x334155, 0, 9.9, 0));
  // Concrete safety barrier along elevated edge
  pillar.add(createVoxelMesh(0.4, 1.2, 14.0, 0x94A3B8, -3.2, 10.7, 0));
  pillar.add(createVoxelMesh(0.4, 1.2, 14.0, 0x94A3B8, 3.2, 10.7, 0));

  return pillar;
}

export function buildVoxelBillboard(adIndex = 0): THREE.Group {
  const board = new THREE.Group();
  board.name = `billboard_${adIndex}`;

  // Steel lattice post
  board.add(createVoxelMesh(0.8, 8.0, 0.8, 0x475569, 0, 0, 0, { metalness: 0.85 }));

  // Large Advertising Panel
  const adColors = [0x0284C7, 0xDC2626, 0x059669, 0x7C3AED];
  const bg = adColors[adIndex % adColors.length];
  board.add(createVoxelMesh(10.0, 4.5, 0.6, 0x0F172A, 0, 8.0, 0));
  board.add(createVoxelMesh(9.4, 4.0, 0.4, bg, 0, 8.25, 0.2));

  // Retro Jakarta ad graphic accents
  board.add(createVoxelMesh(6.0, 1.0, 0.2, 0xFFFFFF, 0, 9.4, 0.45));
  board.add(createVoxelMesh(4.5, 0.8, 0.2, 0xFDE047, 0, 8.0, 0.45));

  return board;
}

export function buildVoxelTollGantry(): THREE.Group {
  const gantry = new THREE.Group();
  gantry.name = 'toll_gantry_jorr';

  // Spans across the entire 4-lane highway (~44 units)
  const span = 46.0;
  // Left and right support towers
  gantry.add(createVoxelMesh(2.4, 10.0, 2.4, 0x475569, -span / 2, 0, 0, { metalness: 0.8 }));
  gantry.add(createVoxelMesh(2.4, 10.0, 2.4, 0x475569, span / 2, 0, 0, { metalness: 0.8 }));

  // Overhead truss bridge
  gantry.add(createVoxelMesh(span + 2.0, 2.4, 3.2, 0x1E293B, 0, 10.0, 0));

  // Big Green Indonesian Toll Directional Signboard
  gantry.add(createVoxelMesh(36.0, 2.8, 0.4, 0x065F46, 0, 11.2, 1.8));
  gantry.add(createVoxelMesh(34.0, 0.6, 0.2, 0xFFFFFF, 0, 12.0, 2.05)); // text line

  // Lane electronic toll indicator lights (Green arrows for open lanes)
  const lanesX = [-16.2, -5.4, 5.4, 16.2];
  for (const lx of lanesX) {
    gantry.add(createVoxelMesh(1.2, 1.2, 0.3, 0x22C55E, lx, 9.2, 1.8, {
      emissive: 0x22C55E,
      emissiveIntensity: 1.6,
    }));
  }

  return gantry;
}

export function buildVoxelJerseyBarrier(): THREE.Group {
  const barrier = new THREE.Group();
  barrier.name = 'jersey_barrier';

  // Heavy concrete roadside highway barrier (5 units long)
  barrier.add(createVoxelMesh(1.4, 0.6, 5.0, 0xCBD5E1, 0, 0, 0, { roughness: 0.9 }));
  barrier.add(createVoxelMesh(0.8, 1.0, 5.0, 0x94A3B8, 0, 0.6, 0, { roughness: 0.9 }));
  // Red/white reflector strip
  barrier.add(createVoxelMesh(0.85, 0.2, 1.2, 0xEF4444, 0, 1.1, -1.2, {
    emissive: 0xEF4444,
    emissiveIntensity: 0.6,
  }));
  barrier.add(createVoxelMesh(0.85, 0.2, 1.2, 0xFFFFFF, 0, 1.1, 1.2));

  return barrier;
}

export function buildVoxelWarehouse(): THREE.Group {
  const wh = new THREE.Group();
  wh.name = 'industrial_warehouse';

  const w = 14.0;
  const d = 16.0;
  const h = 7.0;

  // Base building
  wh.add(createVoxelMesh(w, h, d, 0x334155, 0, 0, 0));
  // Pitched corrugated metal roof
  wh.add(createVoxelMesh(w + 1.0, 1.8, d + 0.8, 0x64748B, 0, h, 0, { metalness: 0.5 }));
  // Loading Bay Door
  wh.add(createVoxelMesh(4.8, 4.0, 0.3, 0x0F172A, 0, 0, d / 2 + 0.1));
  // Industrial Ventilation Stack
  wh.add(createVoxelMesh(1.2, 3.4, 1.2, 0x94A3B8, -w / 2 + 2.0, h + 1.8, 0, { metalness: 0.8 }));

  return wh;
}

// ---------------------------------------------------------------------
// Unified Factory Helper
// ---------------------------------------------------------------------
export function createPlayerVoxelModel(carId: string, color: string, accentColor: string): THREE.Group {
  switch (carId) {
    case 'car_1':
      return buildBrioVoxel(color, accentColor);
    case 'car_2':
      return buildAgyaVoxel(color, accentColor);
    case 'car_3':
      return buildAvanzaVoxel(color, accentColor);
    case 'car_4':
      return buildInnovaVoxel(color, accentColor);
    case 'car_5':
      return buildPajeroVoxel(color, accentColor);
    case 'car_6':
      return buildFortunerVoxel(color, accentColor);
    case 'car_7':
      return buildMiniCooperVoxel(color, accentColor);
    case 'car_8':
      return buildSedanVoxel(color, accentColor);
    case 'car_9':
      return buildAngkotVoxel(color, accentColor);
    default:
      return buildBrioVoxel(color, accentColor);
  }
}

export function createBotVoxelModel(
  kind: BotVehicleKind = 'hatchback',
  color = '#38BDF8',
  trailerColor?: string,
  isPowerBot = false
): THREE.Group {
  if (isPowerBot) {
    return buildBotSupirGilaVoxel();
  }

  switch (kind) {
    case 'hatchback':
      return buildBrioVoxel(color, '#0F172A');
    case 'mini':
      return buildMiniCooperVoxel(color, '#FFFFFF');
    case 'sedan':
      return buildSedanVoxel(color, '#1E293B');
    case 'taxi':
      return buildBotTaxiVoxel();
    case 'mpv':
      return buildAvanzaVoxel(color, '#64748B');
    case 'suv':
      return buildFortunerVoxel(color, '#334155');
    case 'angkot':
      return buildAngkotVoxel(color, '#F59E0B');
    case 'bus':
      return buildBotBusVoxel(typeof color === 'string' ? new THREE.Color(color).getHex() : color);
    case 'niaga':
    case 'truck':
      return buildBotBoxTruckVoxel(typeof color === 'string' ? new THREE.Color(color).getHex() : color);
    case 'container':
      return buildBotContainerVoxel(
        typeof color === 'string' ? new THREE.Color(color).getHex() : color,
        trailerColor ? (typeof trailerColor === 'string' ? new THREE.Color(trailerColor).getHex() : trailerColor) : 0x059669
      );
    default:
      return buildBrioVoxel(color, '#0F172A');
  }
}
