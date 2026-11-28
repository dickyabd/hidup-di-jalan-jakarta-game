// Top-down canvas renderer for distinct Jakarta vehicles (Player cars #1-#9 & NPC traffic)
// Features unique silhouettes, proportions, roof layouts, aerodynamic spoilers, roof racks, and details.

import type { BotVehicleKind } from '../types/game';

export interface VehicleRenderConfig {
  x: number;
  y: number;
  color: string;
  accentColor?: string;
  carId?: string; // 'car_1' .. 'car_9'
  vehicleKind?:
    | BotVehicleKind
    | 'supir_gila'
    | 'ambulance'
    | 'vvip_patwal'
    | 'vvip_sedan'
    | 'damkar';
  width: number;
  height: number;
  isPlayer?: boolean;
  isBraking?: boolean;
  isWrongWay?: boolean;
  isMogok?: boolean;
  isPowerBot?: boolean;
  isAmbulance?: boolean;
  isHeli?: boolean;
  isSupermang?: boolean;
  turnSignalDir?: -1 | 1;
  spinRad?: number;
  scale?: number;
  alpha?: number;
  trailerColor?: string;
  now?: number;
  showShadow?: boolean;
}

export function drawVehicleTopDown(
  ctx: CanvasRenderingContext2D,
  config: VehicleRenderConfig
): void {
  const {
    x,
    y,
    color,
    accentColor = '#FFFFFF',
    carId,
    vehicleKind,
    width: baseW,
    height: baseH,
    isPlayer = false,
    isBraking = false,
    isWrongWay = false,
    isMogok = false,
    isPowerBot = false,
    isAmbulance = false,
    isHeli = false,
    isSupermang = false,
    turnSignalDir,
    spinRad = 0,
    scale = 1,
    alpha = 1,
    trailerColor,
    now = performance.now(),
    showShadow = true,
  } = config;

  ctx.save();
  ctx.translate(x, y);
  if (spinRad) ctx.rotate(spinRad);
  if (scale !== 1) ctx.scale(scale, scale);
  if (alpha < 1) ctx.globalAlpha = alpha;

  const w = baseW;
  const h = baseH;

  const lifted = isHeli || isSupermang;

  // 1. Drop shadow (offset further if Supermang airlift or airborne wreck)
  if (showShadow) {
    const shadowDist = lifted ? 18 : 5;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + shadowDist * 0.5, -h / 2 + shadowDist, w, h, 8);
    ctx.fill();
  }

  // 2. Determine vehicle archetype / model
  const effectiveModel =
    carId || (isAmbulance ? 'ambulance' : isPowerBot ? 'supir_gila' : vehicleKind || 'sedan');

  switch (effectiveModel) {
    case 'car_1': // Brio Macet (Compact Hatchback)
      drawBrioMacet(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'car_2': // Agya Gesit (Agile Sporty Hatchback)
      drawAgyaGesit(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'car_3': // Avanza Sejuta Umat (Family MPV - 3 Rows)
      drawAvanzaMPV(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'car_4': // Innova Reborn (Balanced Cruiser MPV - Wider & Longer)
      drawInnovaMPV(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'car_5': // Pajero Bos (Heavy SUV - Bull-bar, Roof Rack, Flared Arches, Rear Spare)
      drawPajeroSUV(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'car_6': // Fortuner Tangguh (Armored SUV - Aggressive Grille, Side Armor Cladding)
      drawFortunerSUV(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'car_7': // Mini Cooper Senopati (Compact - Rounded-oval, Contrasting Roof, Stripes)
      drawMiniCooper(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'car_8': // Sedan Tol Eksekutif (Medium - 3-Box Sedan with Separate Trunk)
      drawExecutiveSedan(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'car_9': // Angkot Baja Legend (Compact - Boxy Minivan, Roof Luggage Rack & Livery)
      drawAngkotLegend(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    // NPC Traffic Vehicle Archetypes
    case 'hatchback':
      drawBrioMacet(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'mini':
      drawMiniCooper(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'sedan':
      drawExecutiveSedan(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'taxi':
      drawTaxi(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'mpv':
      drawAvanzaMPV(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'suv':
      drawPajeroSUV(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'angkot':
      drawAngkotLegend(ctx, w, h, color, accentColor, isBraking, isWrongWay);
      break;

    case 'bus':
      drawCityBus(ctx, w, h, color, trailerColor || '#F8FAFC', isBraking, isWrongWay);
      break;

    case 'niaga':
      drawNiagaBoxVan(ctx, w, h, color, trailerColor || '#F8FAFC', isBraking, isWrongWay);
      break;

    case 'truck':
      drawCargoTruck(ctx, w, h, color, trailerColor || '#475569', isBraking, isWrongWay);
      break;

    case 'container':
      drawContainerRig(ctx, w, h, color, trailerColor || '#0F766E', isBraking, isWrongWay);
      break;

    case 'ambulance':
      drawAmbulance(ctx, w, h, isBraking, isWrongWay, now);
      break;

    case 'vvip_patwal':
      drawVvipPatwalEscort(ctx, w, h, isBraking, isWrongWay, now);
      break;

    case 'vvip_sedan':
      drawVvipLuxurySedan(ctx, w, h, isBraking, isWrongWay, now);
      break;

    case 'damkar':
      drawFireTruck(ctx, w, h, isBraking, isWrongWay, now);
      break;

    case 'supir_gila':
    default:
      drawSupirGilaBlackSUV(ctx, w, h, isBraking, now, turnSignalDir);
      break;
  }

  // 3. Mogok hazard blinking & hood smoke
  if (isMogok) {
    drawMogokSmokeAndHazards(ctx, w, h, now);
  }

  // 4. Supermang hero airlift overlay if active
  if (lifted) {
    drawSupermangLifting(ctx, w, h, now);
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 1. Brio Macet (Compact Hatchback)
// ---------------------------------------------------------------------------
function drawBrioMacet(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  accentColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  // Main body: tapered front nose, rounded compact rear
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [12, 12, 6, 6]);
  ctx.fill();

  // Side mirrors
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2 - 3, -h / 2 + 18, 4, 6);
  ctx.fillRect(w / 2 - 1, -h / 2 + 18, 4, 6);

  // Front sloped windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 13, w - 10, 16, 4);
  ctx.fill();

  // Compact cabin roof
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 27, w - 12, 22, 3);
  ctx.fill();

  // Sloped black-glass rear hatch window (Brio signature full-glass tailgate)
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, h / 2 - 20, w - 10, 15, [2, 2, 6, 6]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Sporty rear roof spoiler with high-mount brake light
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-w / 2 + 4, h / 2 - 5, w - 8, 4);
  ctx.fillStyle = isBraking ? '#EF4444' : '#7F1D1D';
  ctx.fillRect(-6, h / 2 - 4, 12, 2.5);

  // Headlights & Taillights
  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// 2. Agya Gesit (Agile Hot Hatchback)
// ---------------------------------------------------------------------------
function drawAgyaGesit(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  accentColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  // Body with sharp front chin splitter
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-w / 2 + 2, -h / 2, w - 4, 3); // front splitter

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [8, 8, 5, 5]);
  ctx.fill();

  // Angular front windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 12, w - 10, 15, 3);
  ctx.fill();

  // Roof with twin aerodynamic vortex generator ridges
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 25, w - 12, 22, 3);
  ctx.fill();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(-8, -h / 2 + 26, 2, 20);
  ctx.fillRect(6, -h / 2 + 26, 2, 20);

  // Sloped rear hatchback window
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, h / 2 - 20, w - 12, 14, 3);
  ctx.fill();

  // Sporty dual-fin rear roof spoiler extending past body
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-w / 2 + 2, h / 2 - 6, 8, 6); // left fin
  ctx.fillRect(w / 2 - 10, h / 2 - 6, 8, 6); // right fin
  ctx.fillRect(-w / 2 + 3, h / 2 - 4, w - 6, 3); // spoiler bar

  // Roof antenna
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-1, h / 2 - 10, 2, 5);

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// 3. Avanza Sejuta Umat (Family MPV - 3 Rows of Windows)
// ---------------------------------------------------------------------------
function drawAvanzaMPV(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  accentColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  // Long MPV body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [10, 10, 8, 8]);
  ctx.fill();

  // Front bonnet grille & sloped hood lines
  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.fillRect(-w / 2 + 8, -h / 2 + 2, w - 16, 5);

  // Row 1: Front windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 14, w - 10, 16, 3);
  ctx.fill();

  // Long cabin roof
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 28, w - 12, 38, 4);
  ctx.fill();

  // Roof longitudinal stiffener channels
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.fillRect(-w / 2 + 10, -h / 2 + 30, 2, 34);
  ctx.fillRect(w / 2 - 12, -h / 2 + 30, 2, 34);

  // Row 2: Center passenger windows (left & right glass accents)
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-w / 2 + 3, -h / 2 + 32, 3, 14);
  ctx.fillRect(w / 2 - 6, -h / 2 + 32, 3, 14);

  // Row 3: Rear third-row quarter glass & rear hatch window
  ctx.fillRect(-w / 2 + 3, -h / 2 + 50, 3, 14);
  ctx.fillRect(w / 2 - 6, -h / 2 + 50, 3, 14);
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, h / 2 - 18, w - 12, 13, 3);
  ctx.fill();

  // Tailgate chrome reflector bar
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-w / 2 + 10, h / 2 - 4, w - 20, 2);

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// 4. Innova Reborn (Balanced Cruiser MPV - Wider, Longer & Premium)
// ---------------------------------------------------------------------------
function drawInnovaMPV(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  accentColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  // Wider, longer sculpted MPV body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [12, 12, 8, 8]);
  ctx.fill();

  // Double-blade chrome grille on front snout
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-w / 2 + 8, -h / 2 + 1, w - 16, 3);
  ctx.fillRect(-w / 2 + 10, -h / 2 + 5, w - 20, 2);

  // Row 1: Aerodynamic wide front windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 15, w - 10, 18, 4);
  ctx.fill();

  // Elongated luxury cabin roof with dark "floating pillars"
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 31, w - 12, 42, 4);
  ctx.fill();

  // Dark privacy glass accents (Rows 2 & 3)
  ctx.fillStyle = '#020617';
  ctx.fillRect(-w / 2 + 3, -h / 2 + 34, 3, 17);
  ctx.fillRect(w / 2 - 6, -h / 2 + 34, 3, 17);
  ctx.fillRect(-w / 2 + 3, -h / 2 + 54, 3, 16);
  ctx.fillRect(w / 2 - 6, -h / 2 + 54, 3, 16);

  // Rear windshield
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, h / 2 - 18, w - 12, 13, 3);
  ctx.fill();

  // Shark-fin antenna
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-1.5, -h / 2 + 67, 3, 5);

  // Integrated rear roof spoiler lip
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2 + 4, h / 2 - 4, w - 8, 4);
  ctx.fillStyle = isBraking ? '#EF4444' : '#7F1D1D';
  ctx.fillRect(-8, h / 2 - 3, 16, 2);

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// 5. Pajero Bos (Heavy SUV - Bull-bar, Roof Rack, Flared Arches, Rear Spare)
// ---------------------------------------------------------------------------
function drawPajeroSUV(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  accentColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  // 1. Muscular flared wheel arches on all 4 corners (flush with outer width w)
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-w / 2, -h / 2 + 14, w, 14); // front arches
  ctx.fillRect(-w / 2, h / 2 - 28, w, 14); // rear arches

  // Heavy-duty SUV body (sculpted doors indented 2px)
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 2, -h / 2, w - 4, h, 10);
  ctx.fill();

  // Front rugged black bull-bar / nudge-bar with fog lights (flush with front edge -h/2)
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-16, -h / 2, 32, 4);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(-10, -h / 2 + 1, 4, 2.5); // left fog lamp
  ctx.fillRect(6, -h / 2 + 1, 4, 2.5); // right fog lamp

  // Hood bulge with intercooler intake scoop
  ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
  ctx.beginPath();
  ctx.roundRect(-7, -h / 2 + 6, 14, 8, 2);
  ctx.fill();

  // Front windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 16, w - 12, 17, 4);
  ctx.fill();

  // Cabin roof
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 7, -h / 2 + 31, w - 14, 40, 4);
  ctx.fill();

  // Heavy-duty tubular black roof rack rails + crossbars
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-w / 2 + 9, -h / 2 + 33, 2.5, 36); // left rail
  ctx.fillRect(w / 2 - 11.5, -h / 2 + 33, 2.5, 36); // right rail
  ctx.fillRect(-w / 2 + 9, -h / 2 + 39, w - 18, 2); // crossbar 1
  ctx.fillRect(-w / 2 + 9, -h / 2 + 51, w - 18, 2); // crossbar 2
  ctx.fillRect(-w / 2 + 9, -h / 2 + 63, w - 18, 2); // crossbar 3

  // Rear windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 7, h / 2 - 18, w - 14, 12, 3);
  ctx.fill();

  // Rear-mounted spare tire in hard casing (flush with rear bumper line h/2)
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, h / 2 - 8, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, h / 2 - 8, 5.5, 0, Math.PI * 2);
  ctx.fill();

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// 6. Fortuner Tangguh (Armored Commuter SUV - Chrome Grille & Side Cladding)
// ---------------------------------------------------------------------------
function drawFortunerSUV(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  accentColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  // Side armor running boards / side steps (flush with outer boundary w)
  ctx.fillStyle = '#334155';
  ctx.fillRect(-w / 2, -h / 2 + 22, 2.5, 44);
  ctx.fillRect(w / 2 - 2.5, -h / 2 + 22, 2.5, 44);

  // Main body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 1, -h / 2, w - 2, h, 10);
  ctx.fill();

  // Aggressive wide front chrome grille
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(-w / 2 + 8, -h / 2 + 1, w - 16, 5);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-w / 2 + 11, -h / 2 + 3, w - 22, 2);

  // Hood power dome with sculpted lines
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(-8, -h / 2 + 8, 16, 7);

  // Windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 17, w - 12, 17, 4);
  ctx.fill();

  // Roof structure
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 7, -h / 2 + 32, w - 14, 40, 4);
  ctx.fill();

  // Low-profile silver roof rails
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-w / 2 + 8, -h / 2 + 35, 2, 34);
  ctx.fillRect(w / 2 - 10, -h / 2 + 35, 2, 34);

  // Rear window
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 7, h / 2 - 18, w - 14, 12, 3);
  ctx.fill();

  // Heavy rear spoiler & silver skid plate bumper
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-w / 2 + 6, h / 2 - 5, w - 12, 5);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-12, h / 2 - 3, 24, 3); // skid plate

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// 7. Mini Cooper Senopati (Compact - Rounded-Oval, Contrast Roof & Stripes)
// ---------------------------------------------------------------------------
function drawMiniCooper(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  _accentColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  // Rounded-oval wide-track body with wide black fender flares (flush with outer boundary w)
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2 + 10, w, 12, 3); // front flares
  ctx.roundRect(-w / 2, h / 2 - 22, w, 12, 3); // rear flares
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 1.5, -h / 2, w - 3, h, 14); // rounded-oval perimeter
  ctx.fill();

  // Iconic bug-eye round front headlights
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(-w / 2 + 8, -h / 2 + 6, 4.5, 0, Math.PI * 2);
  ctx.arc(w / 2 - 8, -h / 2 + 6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(-w / 2 + 8, -h / 2 + 6, 3, 0, Math.PI * 2);
  ctx.arc(w / 2 - 8, -h / 2 + 6, 3, 0, Math.PI * 2);
  ctx.fill();

  // Contrasting floating roof (White #FFFFFF)
  const roofColor = color.toLowerCase().includes('#ffffff') ? '#0F172A' : '#FFFFFF';
  const stripeColor = roofColor;

  // Twin bonnet racing stripes on front hood
  ctx.fillStyle = stripeColor;
  ctx.fillRect(-8, -h / 2 + 4, 3.5, 11);
  ctx.fillRect(4.5, -h / 2 + 4, 3.5, 11);

  // Curved windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 14, w - 10, 14, 5);
  ctx.fill();

  // Floating contrasting roof
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 25, w - 10, 24, 7);
  ctx.fill();

  // Twin roof stripes (contrast against roof if white)
  ctx.fillStyle = roofColor === '#FFFFFF' ? '#0F172A' : '#FFFFFF';
  ctx.fillRect(-7, -h / 2 + 25, 3, 24);
  ctx.fillRect(4, -h / 2 + 25, 3, 24);

  // Rear rounded window
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, h / 2 - 16, w - 12, 10, 4);
  ctx.fill();

  // Center dual chrome exhaust pipes
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-4, h / 2 - 1, 3, 3);
  ctx.fillRect(1, h / 2 - 1, 3, 3);

  // Taillights
  ctx.fillStyle = isBraking ? '#EF4444' : '#B91C1C';
  ctx.beginPath();
  ctx.arc(-w / 2 + 6, h / 2 - 4, 3.5, 0, Math.PI * 2);
  ctx.arc(w / 2 - 6, h / 2 - 4, 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (isWrongWay) {
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-w / 2 + 4, h / 2 - 4, 6, 3);
    ctx.fillRect(w / 2 - 10, h / 2 - 4, 6, 3);
  }
}

// ---------------------------------------------------------------------------
// 8. Sedan Tol Eksekutif (Medium - 3-Box Architecture with Trunk)
// ---------------------------------------------------------------------------
function drawExecutiveSedan(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  accentColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  // Long, sleek sedan silhouette
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [10, 10, 6, 6]);
  ctx.fill();

  // Distinct Front Hood (Box 1 of 3)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.fillRect(-w / 2 + 7, -h / 2 + 4, w - 14, 13);
  // Hood power lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillRect(-7, -h / 2 + 4, 1.5, 12);
  ctx.fillRect(5.5, -h / 2 + 4, 1.5, 12);

  // Aerodynamic side mirrors
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2 - 3, -h / 2 + 20, 3.5, 5);
  ctx.fillRect(w / 2 - 0.5, -h / 2 + 20, 3.5, 5);

  // Sloped front windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 18, w - 10, 16, 4);
  ctx.fill();

  // Central passenger cabin roof (Box 2 of 3)
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 32, w - 12, 24, 3);
  ctx.fill();

  // Rear windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 54, w - 10, 14, 4);
  ctx.fill();

  // Separate Rear Trunk Deck (Box 3 of 3)
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 4, h / 2 - 16, w - 8, 14, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Subtle ducktail trunk spoiler lip
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-w / 2 + 5, h / 2 - 4, w - 10, 3);

  // Dual chrome exhaust tips
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-w / 2 + 4, h / 2 - 1, 4, 2.5);
  ctx.fillRect(w / 2 - 8, h / 2 - 1, 4, 2.5);

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// 9. Angkot Baja Legend (Compact - Boxy Van with Roof Luggage Rack)
// ---------------------------------------------------------------------------
function drawAngkotLegend(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  _accentColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  // Boxy upright silhouette with flat sides
  ctx.fillStyle = color; // classic angkot blue
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [6, 6, 4, 4]);
  ctx.fill();

  // Iconic Angkot Livery side racing stripes (white, yellow & red)
  ctx.fillStyle = '#F59E0B'; // yellow stripe
  ctx.fillRect(-w / 2 + 2, -h / 2 + 10, 2, h - 20);
  ctx.fillRect(w / 2 - 4, -h / 2 + 10, 2, h - 20);
  ctx.fillStyle = '#FFFFFF'; // white stripe
  ctx.fillRect(-w / 2 + 4, -h / 2 + 10, 1.5, h - 20);
  ctx.fillRect(w / 2 - 5.5, -h / 2 + 10, 1.5, h - 20);

  // Front windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 4, -h / 2 + 10, w - 8, 14, 2);
  ctx.fill();

  // Angkot route sticker on windshield top ("TRAYEK 01" / "KAMPUNG MELAYU")
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-12, -h / 2 + 10, 24, 3);

  // Passenger compartment roof
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2 + 5, -h / 2 + 22, w - 10, 36);

  // Heavy-duty Black Tubular Metal Roof Luggage Rack
  ctx.fillStyle = '#0F172A';
  ctx.strokeRect(-w / 2 + 6, -h / 2 + 24, w - 12, 30);
  ctx.fillRect(-w / 2 + 6, -h / 2 + 34, w - 12, 2);
  ctx.fillRect(-w / 2 + 6, -h / 2 + 44, w - 12, 2);

  // Cargo strapped on roof rack (spare tire + cargo parcel)
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(-4, -h / 2 + 39, 6, 0, Math.PI * 2); // spare tire
  ctx.fill();
  ctx.fillStyle = '#D97706'; // brown cargo box/tarp
  ctx.fillRect(4, -h / 2 + 34, 10, 14);

  // Passenger door step cutout on side
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(w / 2 - 2, -h / 2 + 26, 3, 14);

  // Flat rear window
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-w / 2 + 6, h / 2 - 14, w - 12, 8);

  // Reinforced heavy steel rear step bumper
  ctx.fillStyle = '#334155';
  ctx.fillRect(-w / 2 + 2, h / 2 - 4, w - 4, 5);

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// Taxi (Sedan with Illuminated Yellow TAXI Roof Sign)
// ---------------------------------------------------------------------------
function drawTaxi(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  accentColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  drawExecutiveSedan(ctx, w, h, color, accentColor, isBraking, isWrongWay);

  // Glowing yellow TAXI crown sign
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.roundRect(-10, -5, 20, 9, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 6px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TAXI', 0, 1.5);
}

// ---------------------------------------------------------------------------
// TransJakarta / City Bus
// ---------------------------------------------------------------------------
function drawCityBus(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  trailerColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 8);
  ctx.fill();

  // Roof stripe & dual AC pods
  ctx.fillStyle = trailerColor;
  ctx.fillRect(-w / 2 + 4, -h / 2 + 18, w - 8, h - 34);

  // Twin roof AC units
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.roundRect(-14, -h / 2 + 26, 28, 16, 4);
  ctx.roundRect(-14, h / 2 - 44, 28, 16, 4);
  ctx.fill();

  // Panoramic front glass
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(
    -w / 2 + 5,
    isWrongWay ? h / 2 - 16 : -h / 2 + 4,
    w - 10,
    14,
    4
  );
  ctx.fill();

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// Niaga Box Van
// ---------------------------------------------------------------------------
function drawNiagaBoxVan(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  trailerColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  const cabH = 28;
  const boxH = h - cabH;
  const boxTop = isWrongWay ? -h / 2 : -h / 2 + cabH;
  const cabTop = isWrongWay ? h / 2 - cabH : -h / 2;

  // Commercial cargo box
  ctx.fillStyle = trailerColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2, boxTop, w, boxH, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Van Cab
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 2, cabTop, w - 4, cabH + 2, 6);
  ctx.fill();

  // Cab windshield
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(
    -w / 2 + 6,
    isWrongWay ? cabTop + cabH - 12 : cabTop + 5,
    w - 12,
    9,
    3
  );
  ctx.fill();

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// Heavy Cargo Truck
// ---------------------------------------------------------------------------
function drawCargoTruck(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  trailerColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  const cabH = 30;
  const bedH = h - cabH - 2;
  const bedTop = isWrongWay ? -h / 2 : -h / 2 + cabH + 2;
  const cabTop = isWrongWay ? h / 2 - cabH : -h / 2;

  // Open cargo freight bed
  ctx.fillStyle = trailerColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2, bedTop, w, bedH, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Freight ribs
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  for (let ry = bedTop + 10; ry < bedTop + bedH - 8; ry += 16) {
    ctx.fillRect(-w / 2 + 5, ry, w - 10, 4);
  }

  // Truck Cab
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 2, cabTop, w - 4, cabH, 6);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(
    -w / 2 + 6,
    isWrongWay ? cabTop + cabH - 13 : cabTop + 6,
    w - 12,
    9,
    3
  );
  ctx.fill();

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// Container Rig (40ft Shipping Container & Prime Mover)
// ---------------------------------------------------------------------------
function drawContainerRig(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  trailerColor: string,
  isBraking: boolean,
  isWrongWay: boolean
) {
  const cabH = 32;
  const trailerH = h - cabH - 4;
  const trailerTop = isWrongWay ? -h / 2 : -h / 2 + cabH + 4;
  const cabTop = isWrongWay ? h / 2 - cabH : -h / 2;

  // Steel chassis hitch
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-8, -h / 2 + 14, 16, h - 28);

  // 40ft Corrugated Shipping Container
  ctx.fillStyle = trailerColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2, trailerTop, w, trailerH, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Corrugation ribs
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  for (let ry = trailerTop + 8; ry < trailerTop + trailerH - 8; ry += 10) {
    ctx.fillRect(-w / 2 + 4, ry, w - 8, 3);
  }

  // Prime Mover Cab
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 3, cabTop, w - 6, cabH, 6);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(
    -w / 2 + 7,
    isWrongWay ? cabTop + cabH - 14 : cabTop + 5,
    w - 14,
    9,
    3
  );
  ctx.fill();

  drawLights(ctx, w, h, isBraking, isWrongWay);
}

// ---------------------------------------------------------------------------
// Supir Gila: Aggressive Black SUV (Pajero/Fortuner Silhouette + Front Grille Blue Strobes)
// ---------------------------------------------------------------------------
function drawSupirGilaBlackSUV(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isBraking: boolean,
  now: number,
  turnSignalDir?: -1 | 1
) {
  const wigPhase = Math.floor(now / 65) % 2 === 0;
  const activeStrobeX = wigPhase ? -8 : 8;

  // 1. Rapid electric-blue wig-wag spill cone ahead of front grille
  const spillGrad = ctx.createLinearGradient(
    activeStrobeX,
    -h / 2,
    activeStrobeX,
    -h / 2 - 42
  );
  spillGrad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
  spillGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = spillGrad;
  ctx.beginPath();
  ctx.moveTo(activeStrobeX - 5, -h / 2);
  ctx.lineTo(activeStrobeX + 5, -h / 2);
  ctx.lineTo(activeStrobeX + 18, -h / 2 - 42);
  ctx.lineTo(activeStrobeX - 18, -h / 2 - 42);
  ctx.closePath();
  ctx.fill();

  // 2. Muscular flared fenders / wheel arches (flush with outer width w)
  ctx.fillStyle = '#090D16';
  ctx.fillRect(-w / 2, -h / 2 + 14, w, 15);
  ctx.fillRect(-w / 2, h / 2 - 29, w, 15);

  // Side mirrors
  ctx.fillStyle = '#111827';
  ctx.fillRect(-w / 2 - 3, -h / 2 + 21, 3.5, 6);
  ctx.fillRect(w / 2 - 0.5, -h / 2 + 21, 3.5, 6);

  // 3. Aggressive Matte/Glossy Black SUV Chassis
  const bodyGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  bodyGrad.addColorStop(0, '#090D16');
  bodyGrad.addColorStop(0.5, '#182234');
  bodyGrad.addColorStop(1, '#090D16');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 1.5, -h / 2, w - 3, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Heavy front grille / bull-bar bumper
  ctx.fillStyle = '#020617';
  ctx.fillRect(-w / 2 + 6, -h / 2, w - 12, 6);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-w / 2 + 10, -h / 2 + 1, w - 20, 1.5);

  // Sculpted matte hood power dome
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.beginPath();
  ctx.roundRect(-8, -h / 2 + 7, 16, 9, 2);
  ctx.fill();

  // 4. Deeply tinted front, side, and rear windows
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 17, w - 12, 16, 4);
  ctx.fill();
  // Tinted glass reflection sliver
  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.fillRect(-w / 2 + 9, -h / 2 + 19, w - 18, 2.5);

  // Glossy black cabin roof
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 7, -h / 2 + 32, w - 14, 38, 4);
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Side tinted window strips
  ctx.fillStyle = '#020617';
  ctx.fillRect(-w / 2 + 4.5, -h / 2 + 34, 2.5, 32);
  ctx.fillRect(w / 2 - 7, -h / 2 + 34, 2.5, 32);

  // Roof rails & crossbars
  ctx.fillStyle = '#475569';
  ctx.fillRect(-w / 2 + 9, -h / 2 + 34, 2.5, 34);
  ctx.fillRect(w / 2 - 11.5, -h / 2 + 34, 2.5, 34);
  ctx.fillStyle = '#334155';
  ctx.fillRect(-w / 2 + 9, -h / 2 + 43, w - 18, 2);
  ctx.fillRect(-w / 2 + 9, -h / 2 + 57, w - 18, 2);

  // Tinted rear windshield
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 7, h / 2 - 19, w - 14, 12, 3);
  ctx.fill();

  // Rear skid trim & twin exhaust tips
  ctx.fillStyle = '#334155';
  ctx.fillRect(-10, h / 2 - 3, 20, 3);

  // 5. Crisp bright white/ice-blue headlights & aggressive red taillights
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(-w / 2 + 5, -h / 2, 9, 4.5);
  ctx.fillRect(w / 2 - 14, -h / 2, 9, 4.5);

  ctx.fillStyle = isBraking ? '#EF4444' : '#B91C1C';
  ctx.fillRect(-w / 2 + 5, h / 2 - 4, 10, 4);
  ctx.fillRect(w / 2 - 15, h / 2 - 4, 10, 4);

  // 6. Hidden Front Grille Electric Blue LED Wig-Wag Strobes with Glowing Halos
  const halo = ctx.createRadialGradient(
    activeStrobeX,
    -h / 2 + 3,
    1.5,
    activeStrobeX,
    -h / 2 + 3,
    16
  );
  halo.addColorStop(0, 'rgba(224, 242, 254, 1)');
  halo.addColorStop(0.32, 'rgba(56, 189, 248, 0.95)');
  halo.addColorStop(0.68, 'rgba(37, 99, 235, 0.45)');
  halo.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(activeStrobeX, -h / 2 + 3, 16, 0, Math.PI * 2);
  ctx.fill();

  // Grille LED modules (left active on phase 0, right active on phase 1)
  ctx.fillStyle = wigPhase ? '#38BDF8' : '#0F172A';
  ctx.fillRect(-11, -h / 2 + 1.5, 7, 3);
  ctx.fillStyle = wigPhase ? '#0F172A' : '#38BDF8';
  ctx.fillRect(4, -h / 2 + 1.5, 7, 3);

  // 7. Turn-signal telegraph lamps (amber blink on side mirror + front/rear corner) before lane switch
  if (turnSignalDir && Math.floor(now / 90) % 2 === 0) {
    const sx = turnSignalDir < 0 ? -w / 2 + 2 : w / 2 - 2;
    const mirrorX = turnSignalDir < 0 ? -w / 2 - 2 : w / 2 + 2;
    const points: [number, number, number][] = [
      [sx, -h / 2 + 4, 10],
      [mirrorX, -h / 2 + 24, 9],
      [sx, h / 2 - 4, 10],
    ];
    for (const [lx, ly, r] of points) {
      const sigGrad = ctx.createRadialGradient(lx, ly, 1, lx, ly, r);
      sigGrad.addColorStop(0, 'rgba(254, 240, 138, 1)');
      sigGrad.addColorStop(0.45, 'rgba(245, 158, 11, 0.95)');
      sigGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = sigGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(turnSignalDir < 0 ? -w / 2 + 1 : w / 2 - 5, -h / 2 + 2, 4, 3.5);
    ctx.fillRect(turnSignalDir < 0 ? -w / 2 + 1 : w / 2 - 5, h / 2 - 5.5, 4, 3.5);
  }
}

// ---------------------------------------------------------------------------
// Priority Event: Indonesian Emergency Ambulance (Red-on-White Van + Rotator)
// ---------------------------------------------------------------------------
function drawAmbulance(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isBraking: boolean,
  isWrongWay: boolean,
  now: number
) {
  ctx.save();
  if (isWrongWay) {
    ctx.rotate(Math.PI);
  }

  const rotPhase = Math.floor(now / 110) % 2 === 0;

  // Side mirrors
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-w / 2 - 3, -h / 2 + 18, 3.5, 6);
  ctx.fillRect(w / 2 - 0.5, -h / 2 + 18, 3.5, 6);

  // 1. Crisp pure white ambulance box-van silhouette
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [10, 10, 5, 5]);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Rear ambulance step bumper
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-w / 2 + 4, h / 2 - 4, w - 8, 4);

  // 2. Bold Red Hood & Side Emergency Stripes
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 4, -h / 2 + 3, w - 8, 10, [5, 5, 2, 2]);
  ctx.fill();
  // Thin white centerline accent on hood
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-w / 2 + 8, -h / 2 + 6.5, w - 16, 2.5);

  // Bold red left & right side stripes along van box
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-w / 2 + 1, -h / 2 + 26, 4, h - 34);
  ctx.fillRect(w / 2 - 5, -h / 2 + 26, 4, h - 34);

  // Rear red safety stripe
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-w / 2 + 5, h / 2 - 9, w - 10, 4);

  // 3. Panoramic dark cab windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 14, w - 10, 13, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.fillRect(-w / 2 + 8, -h / 2 + 16, w - 16, 2.5);

  // 4. White medical box roof panel
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 29, w - 12, h - 41, 4);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 5. Bold Red Cross Medical Emblem centered on the roof
  const crossCy = 8;
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(-4, crossCy - 12, 8, 24);
  ctx.fillRect(-12, crossCy - 4, 24, 8);

  // 6. Flashing Red-and-White Roof Rotator Lightbar with Radial Glow Halos
  const barY = -h / 2 + 34;
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(-17, barY - 3.5, 34, 7, 2.5);
  ctx.fill();

  const leftIsRed = rotPhase;
  const lHalo = ctx.createRadialGradient(-9, barY, 1.5, -9, barY, 19);
  if (leftIsRed) {
    lHalo.addColorStop(0, 'rgba(254, 202, 202, 1)');
    lHalo.addColorStop(0.35, 'rgba(239, 68, 68, 0.92)');
    lHalo.addColorStop(1, 'rgba(239, 68, 68, 0)');
  } else {
    lHalo.addColorStop(0, 'rgba(255, 255, 255, 1)');
    lHalo.addColorStop(0.4, 'rgba(226, 232, 240, 0.85)');
    lHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  }
  ctx.fillStyle = lHalo;
  ctx.beginPath();
  ctx.arc(-9, barY, 19, 0, Math.PI * 2);
  ctx.fill();

  const rHalo = ctx.createRadialGradient(9, barY, 1.5, 9, barY, 19);
  if (!leftIsRed) {
    rHalo.addColorStop(0, 'rgba(254, 202, 202, 1)');
    rHalo.addColorStop(0.35, 'rgba(239, 68, 68, 0.92)');
    rHalo.addColorStop(1, 'rgba(239, 68, 68, 0)');
  } else {
    rHalo.addColorStop(0, 'rgba(255, 255, 255, 1)');
    rHalo.addColorStop(0.4, 'rgba(226, 232, 240, 0.85)');
    rHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  }
  ctx.fillStyle = rHalo;
  ctx.beginPath();
  ctx.arc(9, barY, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = leftIsRed ? '#EF4444' : '#FFFFFF';
  ctx.fillRect(-16, barY - 2.5, 14, 5);
  ctx.fillStyle = leftIsRed ? '#FFFFFF' : '#EF4444';
  ctx.fillRect(2, barY - 2.5, 14, 5);

  // Rear auxiliary red strobe accents
  ctx.fillStyle = rotPhase ? '#EF4444' : '#FCA5A5';
  ctx.fillRect(-w / 2 + 7, h / 2 - 13, 6, 3);
  ctx.fillStyle = rotPhase ? '#FCA5A5' : '#EF4444';
  ctx.fillRect(w / 2 - 13, h / 2 - 13, 6, 3);

  // 7. Crisp headlights & taillights (rotated cleanly if isWrongWay)
  drawLights(ctx, w, h, isBraking, false);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Priority Event: VVIP Patwal Police Escort Car (White & Blue + Red/Blue Rotator)
// ---------------------------------------------------------------------------
function drawVvipPatwalEscort(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isBraking: boolean,
  isWrongWay: boolean,
  now: number
) {
  ctx.save();
  if (isWrongWay) {
    ctx.rotate(Math.PI);
  }

  const strobePhase = Math.floor(now / 120) % 2 === 0;

  // Side mirrors
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(-w / 2 - 3, -h / 2 + 19, 3.5, 6);
  ctx.fillRect(w / 2 - 0.5, -h / 2 + 19, 3.5, 6);

  // White sculpted sedan body
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [11, 11, 7, 7]);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Front grille
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-12, -h / 2 + 1, 24, 3);

  // Royal-blue & gold Indonesian Patwal hood/trunk/side livery
  ctx.fillStyle = '#1D4ED8';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 4, w - 10, 14, [6, 6, 2, 2]);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-w / 2 + 6, -h / 2 + 5, 3, 13);
  ctx.fillRect(w / 2 - 9, -h / 2 + 5, 3, 13);

  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(-w / 2 + 1, -h / 2 + 23, 3.5, 34);
  ctx.fillRect(w / 2 - 4.5, -h / 2 + 23, 3.5, 34);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-w / 2 + 1, -h / 2 + 37, 3.5, 5);
  ctx.fillRect(w / 2 - 4.5, -h / 2 + 37, 3.5, 5);

  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(-w / 2 + 5, h / 2 - 14, w - 10, 9);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-w / 2 + 6, h / 2 - 9, w - 12, 2.5);

  // Windshields & cabin roof
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 17, w - 10, 15, 4);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 31, w - 12, 25, 3);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, h / 2 - 22, w - 12, 10, 3);
  ctx.fill();

  ctx.fillStyle = '#1E3A8A';
  ctx.font = '800 6.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PATWAL', 0, -h / 2 + 49);

  // Dual Red/Blue Roof Strobe Rotator + Radial Glow Halos
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-16, -6, 32, 7, 2);
  ctx.fill();

  const leftStrobeColor = strobePhase ? '#EF4444' : '#3B82F6';
  const rightStrobeColor = strobePhase ? '#3B82F6' : '#EF4444';

  const leftHalo = ctx.createRadialGradient(-8, -2.5, 1, -8, -2.5, 18);
  leftHalo.addColorStop(
    0,
    strobePhase ? 'rgba(254, 202, 202, 0.95)' : 'rgba(191, 219, 254, 0.95)'
  );
  leftHalo.addColorStop(
    0.35,
    strobePhase ? 'rgba(239, 68, 68, 0.8)' : 'rgba(59, 130, 246, 0.8)'
  );
  leftHalo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftHalo;
  ctx.beginPath();
  ctx.arc(-8, -2.5, 18, 0, Math.PI * 2);
  ctx.fill();

  const rightHalo = ctx.createRadialGradient(8, -2.5, 1, 8, -2.5, 18);
  rightHalo.addColorStop(
    0,
    strobePhase ? 'rgba(191, 219, 254, 0.95)' : 'rgba(254, 202, 202, 0.95)'
  );
  rightHalo.addColorStop(
    0.35,
    strobePhase ? 'rgba(59, 130, 246, 0.8)' : 'rgba(239, 68, 68, 0.8)'
  );
  rightHalo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightHalo;
  ctx.beginPath();
  ctx.arc(8, -2.5, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = leftStrobeColor;
  ctx.fillRect(-15, -5, 14, 5);
  ctx.fillStyle = rightStrobeColor;
  ctx.fillRect(1, -5, 14, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-2, -5, 4, 5);

  // Wig-wag front headlights & taillights
  ctx.fillStyle = strobePhase ? '#FCA5A5' : '#FEF9C3';
  ctx.fillRect(-w / 2 + 5, -h / 2, 10, 4.5);
  ctx.fillStyle = strobePhase ? '#FEF9C3' : '#93C5FD';
  ctx.fillRect(w / 2 - 15, -h / 2, 10, 4.5);

  ctx.fillStyle = isBraking ? '#EF4444' : '#B91C1C';
  ctx.fillRect(-w / 2 + 5, h / 2 - 4, 10, 4);
  ctx.fillRect(w / 2 - 15, h / 2 - 4, 10, 4);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Priority Event: Black Luxury VVIP Sedan (Indonesian Fender Flags & Tinted Glass)
// ---------------------------------------------------------------------------
function drawVvipLuxurySedan(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isBraking: boolean,
  isWrongWay: boolean,
  now: number
) {
  ctx.save();
  if (isWrongWay) {
    ctx.rotate(Math.PI);
  }

  // Side mirrors with chrome cap
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-w / 2 - 3.5, -h / 2 + 22, 4, 6);
  ctx.fillRect(w / 2 - 0.5, -h / 2 + 22, 4, 6);
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-w / 2 - 3.5, -h / 2 + 22, 4, 1.5);
  ctx.fillRect(w / 2 - 0.5, -h / 2 + 22, 4, 1.5);

  // Sleek obsidian-black executive limousine silhouette
  const bodyGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  bodyGrad.addColorStop(0, '#020617');
  bodyGrad.addColorStop(0.5, '#1E293B');
  bodyGrad.addColorStop(1, '#020617');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [11, 11, 7, 7]);
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Chrome executive front grille
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-10, -h / 2 + 1, 20, 4);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-8, -h / 2 + 2, 16, 2);

  // Long sculpted hood lines
  ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
  ctx.fillRect(-7, -h / 2 + 6, 1.5, 13);
  ctx.fillRect(5.5, -h / 2 + 6, 1.5, 13);

  // Deeply tinted front windshield
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 20, w - 10, 16, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.fillRect(-w / 2 + 8, -h / 2 + 22, w - 16, 2.5);

  // Glossy black executive cabin roof + chrome window beltline
  ctx.fillStyle = '#090D16';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 34, w - 12, 28, 3);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Deeply tinted side privacy glass strips
  ctx.fillStyle = '#020617';
  ctx.fillRect(-w / 2 + 3.5, -h / 2 + 35, 2.5, 25);
  ctx.fillRect(w / 2 - 6, -h / 2 + 35, 2.5, 25);

  // Tinted rear windshield
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 60, w - 10, 12, 4);
  ctx.fill();

  // Separate rear luxury trunk deck + chrome trim + "RI" VIP plate accent
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 4, h / 2 - 16, w - 8, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-10, h / 2 - 4, 20, 2);

  // Tiny Indonesian Merah-Putih (Red-White) flags mounted on both front fenders
  const flutter = Math.sin(now / 75) * 1.4;
  for (const dir of [-1, 1]) {
    const baseX = dir * (w / 2 - 2);
    const poleY = -h / 2 + 12;
    // Chrome flagstaff
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(baseX, poleY);
    ctx.lineTo(baseX + dir * 4, poleY - 3);
    ctx.stroke();

    // Red top half & White bottom half waving outward
    const fx = baseX + dir * 3;
    const fy = poleY - 4;
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(dir < 0 ? fx - 7 : fx, fy - 2.5 + flutter * 0.4, 7, 2.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(dir < 0 ? fx - 7 : fx, fy + flutter * 0.4, 7, 2.5);
  }

  // Crisp executive Xenon/HID headlights & LED taillight bar
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(-w / 2 + 5, -h / 2, 10, 4.5);
  ctx.fillRect(w / 2 - 15, -h / 2, 10, 4.5);

  ctx.fillStyle = isBraking ? '#EF4444' : '#B91C1C';
  ctx.fillRect(-w / 2 + 5, h / 2 - 4, 11, 3.5);
  ctx.fillRect(w / 2 - 16, h / 2 - 4, 11, 3.5);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Priority Event: Heavy Indonesian Damkar Fire Engine (Red + Stripes + Ladder/Cannon)
// ---------------------------------------------------------------------------
function drawFireTruck(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isBraking: boolean,
  isWrongWay: boolean,
  now: number
) {
  ctx.save();
  if (isWrongWay) {
    ctx.rotate(Math.PI);
  }

  const rotPhase = Math.floor(now / 100) % 2 === 0;

  // Heavy side mirrors
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-w / 2 - 4, -h / 2 + 16, 4, 7);
  ctx.fillRect(w / 2, -h / 2 + 16, 4, 7);

  // 1. Extra-long, wide bright-red Fire Engine body
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [8, 8, 5, 5]);
  ctx.fill();
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Heavy chrome front bumper
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-w / 2 + 4, -h / 2, w - 8, 5);

  // 2. White & Neon-Yellow Reflective Side & Hood Stripes
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-w / 2 + 2, -h / 2 + 28, 3.5, h - 36);
  ctx.fillRect(w / 2 - 5.5, -h / 2 + 28, 3.5, h - 36);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-w / 2 + 5.5, -h / 2 + 28, 2, h - 36);
  ctx.fillRect(w / 2 - 7.5, -h / 2 + 28, 2, h - 36);

  // Front hood white/yellow chevron accent
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-w / 2 + 8, -h / 2 + 7, w - 16, 3);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-w / 2 + 12, -h / 2 + 11, w - 24, 2);

  // 3. Panoramic dark cab windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 14, w - 10, 12, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.32)';
  ctx.fillRect(-w / 2 + 8, -h / 2 + 16, w - 16, 2.5);

  // 4. Equipment tank deck + Silver Extension Ladder (left) & Water Cannon Turret (right)
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 8, -h / 2 + 34, w - 16, h - 46, 4);
  ctx.fill();

  // Extension ladder mounted along left-center roof
  const ladX = -13;
  const ladTop = -h / 2 + 38;
  const ladH = h - 54;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(ladX, ladTop, 2.5, ladH);
  ctx.fillRect(ladX + 12, ladTop, 2.5, ladH);
  ctx.fillStyle = '#CBD5E1';
  for (let ry = ladTop + 5; ry < ladTop + ladH - 3; ry += 8) {
    ctx.fillRect(ladX + 2.5, ry, 9.5, 2);
  }

  // Roof Water Cannon Monitor / Nozzle Turret
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(11, -4, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(11, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  // Forward chrome nozzle barrel
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(9.5, -18, 3, 13);

  // Rear yellow/red safety chevron deck
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-w / 2 + 6, h / 2 - 11, w - 12, 6);
  ctx.fillStyle = '#DC2626';
  for (let cx = -w / 2 + 8; cx < w / 2 - 12; cx += 10) {
    ctx.fillRect(cx, h / 2 - 11, 5, 6);
  }

  // 5. Bright Red & Amber Roof Rotator Lightbar with Radial Glow Halos
  const barY = -h / 2 + 30;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-20, barY - 3.5, 40, 7, 2);
  ctx.fill();

  const lRed = rotPhase;
  const lHalo = ctx.createRadialGradient(-11, barY, 1.5, -11, barY, 20);
  lHalo.addColorStop(
    0,
    lRed ? 'rgba(254, 202, 202, 1)' : 'rgba(254, 240, 138, 1)'
  );
  lHalo.addColorStop(
    0.35,
    lRed ? 'rgba(239, 68, 68, 0.94)' : 'rgba(245, 158, 11, 0.92)'
  );
  lHalo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lHalo;
  ctx.beginPath();
  ctx.arc(-11, barY, 20, 0, Math.PI * 2);
  ctx.fill();

  const rHalo = ctx.createRadialGradient(11, barY, 1.5, 11, barY, 20);
  rHalo.addColorStop(
    0,
    !lRed ? 'rgba(254, 202, 202, 1)' : 'rgba(254, 240, 138, 1)'
  );
  rHalo.addColorStop(
    0.35,
    !lRed ? 'rgba(239, 68, 68, 0.94)' : 'rgba(245, 158, 11, 0.92)'
  );
  rHalo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rHalo;
  ctx.beginPath();
  ctx.arc(11, barY, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = lRed ? '#EF4444' : '#F59E0B';
  ctx.fillRect(-19, barY - 2.5, 17, 5);
  ctx.fillStyle = lRed ? '#F59E0B' : '#EF4444';
  ctx.fillRect(2, barY - 2.5, 17, 5);

  // Headlights & Taillights
  drawLights(ctx, w, h, isBraking, false);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Helpers: Headlights, Taillights, Mogok Smoke, Rotors
// ---------------------------------------------------------------------------
function drawLights(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isBraking: boolean,
  isWrongWay: boolean
) {
  if (isWrongWay) {
    // Coming towards player: headlights at bottom
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-w / 2 + 5, h / 2 - 5, 9, 5);
    ctx.fillRect(w / 2 - 14, h / 2 - 5, 9, 5);
  } else {
    // Front headlights at top
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(-w / 2 + 5, -h / 2, 10, 5);
    ctx.fillRect(w / 2 - 15, -h / 2, 10, 5);

    // Rear brake/taillights at bottom
    ctx.fillStyle = isBraking ? '#EF4444' : '#991B1B';
    ctx.fillRect(-w / 2 + 5, h / 2 - 4, 10, 4);
    ctx.fillRect(w / 2 - 15, h / 2 - 4, 10, 4);

    if (isBraking) {
      // Extra brake glow
      ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
      ctx.fillRect(-w / 2 + 2, h / 2 - 2, 14, 6);
      ctx.fillRect(w / 2 - 16, h / 2 - 2, 14, 6);
    }
  }
}

function drawMogokSmokeAndHazards(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  now: number
) {
  const hazardOn = Math.floor(now / 400) % 2 === 0;
  if (hazardOn) {
    const corners = [
      { cx: -w * 0.38, cy: -h * 0.42 },
      { cx: w * 0.38, cy: -h * 0.42 },
      { cx: -w * 0.38, cy: h * 0.42 },
      { cx: w * 0.38, cy: h * 0.42 },
    ];
    for (const { cx, cy } of corners) {
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 9);
      grad.addColorStop(0, 'rgba(254, 240, 138, 1)');
      grad.addColorStop(0.35, 'rgba(245, 158, 11, 0.95)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let s = 0; s < 3; s++) {
    const phase = (now / 700 + s * 0.33) % 1;
    const smokeY = -h / 2 + 4 - phase * 26;
    const smokeX = Math.sin(phase * 6 + s) * 6;
    ctx.fillStyle = `rgba(148, 163, 184, ${(1 - phase) * 0.55})`;
    ctx.beginPath();
    ctx.arc(smokeX, smokeY, 5 + phase * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#F87171';
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MOGOK!', 0, h / 2 + 13);
}

// ---------------------------------------------------------------------------
// Detailed Indonesian Patwal Police Escort Vehicle (Visual Only)
// ---------------------------------------------------------------------------
export function drawPatwalEscortVehicle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  now: number,
  escortBottomY: number
): void {
  const w = 46;
  const h = 78;
  const strobePhase = Math.floor(now / 120) % 2 === 0;
  const pulseAlpha = 0.12 + Math.sin(now / 140) * 0.04;

  ctx.save();

  // 1. Pulsing blue-and-red translucent escort corridor ahead & framing the Patwal escort lane
  const corridorGrad = ctx.createLinearGradient(x - 62, 0, x + 62, 0);
  if (strobePhase) {
    corridorGrad.addColorStop(0, `rgba(239, 68, 68, ${pulseAlpha})`);
    corridorGrad.addColorStop(0.5, 'rgba(59, 130, 246, 0.06)');
    corridorGrad.addColorStop(1, `rgba(59, 130, 246, ${pulseAlpha})`);
  } else {
    corridorGrad.addColorStop(0, `rgba(59, 130, 246, ${pulseAlpha})`);
    corridorGrad.addColorStop(0.5, 'rgba(239, 68, 68, 0.06)');
    corridorGrad.addColorStop(1, `rgba(239, 68, 68, ${pulseAlpha})`);
  }
  ctx.fillStyle = corridorGrad;
  ctx.fillRect(x - 62, 0, 124, escortBottomY);

  // Subtle escort corridor edge lane lines
  ctx.strokeStyle = strobePhase
    ? 'rgba(59, 130, 246, 0.4)'
    : 'rgba(239, 68, 68, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([12, 10]);
  ctx.lineDashOffset = -(now / 16) % 22;
  ctx.beginPath();
  ctx.moveTo(x - 62, 0);
  ctx.lineTo(x - 62, escortBottomY);
  ctx.moveTo(x + 62, 0);
  ctx.lineTo(x + 62, escortBottomY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Translate to Patwal chassis center
  ctx.translate(x, y);

  // 2. Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 3, -h / 2 + 5, w, h, 10);
  ctx.fill();

  // 3. Alternating front wig-wag headlight beams (red / blue)
  const leftHeadColor = strobePhase ? 'rgba(239, 68, 68, 0.34)' : 'rgba(59, 130, 246, 0.34)';
  const rightHeadColor = strobePhase ? 'rgba(59, 130, 246, 0.34)' : 'rgba(239, 68, 68, 0.34)';

  const lBeam = ctx.createLinearGradient(-13, -h / 2, -13, -h / 2 - 75);
  lBeam.addColorStop(0, leftHeadColor);
  lBeam.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lBeam;
  ctx.beginPath();
  ctx.moveTo(-18, -h / 2);
  ctx.lineTo(-8, -h / 2);
  ctx.lineTo(-2, -h / 2 - 75);
  ctx.lineTo(-26, -h / 2 - 75);
  ctx.closePath();
  ctx.fill();

  const rBeam = ctx.createLinearGradient(13, -h / 2, 13, -h / 2 - 75);
  rBeam.addColorStop(0, rightHeadColor);
  rBeam.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rBeam;
  ctx.beginPath();
  ctx.moveTo(8, -h / 2);
  ctx.lineTo(18, -h / 2);
  ctx.lineTo(26, -h / 2 - 75);
  ctx.lineTo(2, -h / 2 - 75);
  ctx.closePath();
  ctx.fill();

  // 4. Side mirrors
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(-w / 2 - 3.5, -h / 2 + 20, 4, 6);
  ctx.fillRect(w / 2 - 0.5, -h / 2 + 20, 4, 6);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-w / 2 - 3.5, -h / 2 + 24, 4, 2);
  ctx.fillRect(w / 2 - 0.5, -h / 2 + 24, 4, 2);

  // 5. Sculpted top-down white police sedan/SUV body
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, [11, 11, 7, 7]);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Front grille & nudge bumper accent
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-12, -h / 2 + 1, 24, 3);

  // 6. Indonesian Patwal Royal-Blue & Gold/Yellow Hood/Trunk Livery Stripes
  ctx.fillStyle = '#1D4ED8'; // royal blue center hood block
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 4, w - 10, 14, [6, 6, 2, 2]);
  ctx.fill();
  // Gold/yellow twin hood & side stripes
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-w / 2 + 6, -h / 2 + 5, 3, 13);
  ctx.fillRect(w / 2 - 9, -h / 2 + 5, 3, 13);
  // Side door royal-blue & gold trim
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(-w / 2 + 1, -h / 2 + 24, 3.5, 36);
  ctx.fillRect(w / 2 - 4.5, -h / 2 + 24, 3.5, 36);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-w / 2 + 1, -h / 2 + 39, 3.5, 5);
  ctx.fillRect(w / 2 - 4.5, -h / 2 + 39, 3.5, 5);

  // Rear trunk royal-blue & gold Korlantas chevron band
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(-w / 2 + 5, h / 2 - 14, w - 10, 9);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-w / 2 + 6, h / 2 - 9, w - 12, 2.5);

  // 7. Tinted Front & Rear Windshields + Side Glass
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 17, w - 10, 15, 4);
  ctx.fill();
  // Glossy windshield highlight
  ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.fillRect(-w / 2 + 8, -h / 2 + 19, w - 16, 3);

  // Cabin roof
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, -h / 2 + 31, w - 12, 25, 3);
  ctx.fill();

  // Side tinted window slivers
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-w / 2 + 4.5, -h / 2 + 33, 2, 20);
  ctx.fillRect(w / 2 - 6.5, -h / 2 + 33, 2, 20);

  // Rear tinted windshield
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 6, h / 2 - 22, w - 12, 10, 3);
  ctx.fill();

  // Micro "PATWAL" badge on roof/hood
  ctx.fillStyle = '#1E3A8A';
  ctx.font = '800 6.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PATWAL', 0, -h / 2 + 49);

  // 8. Animated Dual Red-and-Blue Roof Strobe Lightbar (alternating ~120ms) + glowing halos
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-16, -6, 32, 7, 2);
  ctx.fill();

  const leftStrobeColor = strobePhase ? '#EF4444' : '#3B82F6';
  const rightStrobeColor = strobePhase ? '#3B82F6' : '#EF4444';

  const leftHalo = ctx.createRadialGradient(-8, -2.5, 1, -8, -2.5, 18);
  leftHalo.addColorStop(
    0,
    strobePhase ? 'rgba(254, 202, 202, 0.95)' : 'rgba(191, 219, 254, 0.95)'
  );
  leftHalo.addColorStop(
    0.35,
    strobePhase ? 'rgba(239, 68, 68, 0.8)' : 'rgba(59, 130, 246, 0.8)'
  );
  leftHalo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftHalo;
  ctx.beginPath();
  ctx.arc(-8, -2.5, 18, 0, Math.PI * 2);
  ctx.fill();

  const rightHalo = ctx.createRadialGradient(8, -2.5, 1, 8, -2.5, 18);
  rightHalo.addColorStop(
    0,
    strobePhase ? 'rgba(191, 219, 254, 0.95)' : 'rgba(254, 202, 202, 0.95)'
  );
  rightHalo.addColorStop(
    0.35,
    strobePhase ? 'rgba(59, 130, 246, 0.8)' : 'rgba(239, 68, 68, 0.8)'
  );
  rightHalo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightHalo;
  ctx.beginPath();
  ctx.arc(8, -2.5, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = leftStrobeColor;
  ctx.fillRect(-15, -5, 14, 5);
  ctx.fillStyle = rightStrobeColor;
  ctx.fillRect(1, -5, 14, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-2, -5, 4, 5);

  // 9. Alternating wig-wag front headlight bulbs & crisp rear taillights
  ctx.fillStyle = strobePhase ? '#FCA5A5' : '#FEF9C3';
  ctx.fillRect(-w / 2 + 5, -h / 2, 10, 4.5);
  ctx.fillStyle = strobePhase ? '#FEF9C3' : '#93C5FD';
  ctx.fillRect(w / 2 - 15, -h / 2, 10, 4.5);

  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-w / 2 + 5, h / 2 - 4, 10, 4);
  ctx.fillRect(w / 2 - 15, h / 2 - 4, 10, 4);

  ctx.restore();
}

function drawSupermangLifting(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  now: number
) {
  const flutter = Math.sin(now / 65) * 4;
  const flutter2 = Math.cos(now / 52) * 3;
  const gripSpan = Math.max(16, w * 0.44);

  // Speed wind streaks rushing past lifted vehicle
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
  ctx.lineWidth = 1.6;
  const windOffset = (now / 4) % 28;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 7, -h / 2 + 6 + windOffset * 0.4);
  ctx.lineTo(-w / 2 - 7, -h / 2 + 24 + windOffset * 0.4);
  ctx.moveTo(w / 2 + 7, -h / 2 + 12 + windOffset * 0.4);
  ctx.lineTo(w / 2 + 7, -h / 2 + 30 + windOffset * 0.4);
  ctx.stroke();

  // Flowing bright red cape billowing behind Supermang's shoulders
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(-11, -10);
  ctx.lineTo(11, -10);
  ctx.quadraticCurveTo(16 + flutter2, 16, 12 + flutter, 34);
  ctx.lineTo(0 + flutter * 0.6, 29);
  ctx.lineTo(-12 + flutter, 34);
  ctx.quadraticCurveTo(-16 + flutter2, 16, -11, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#991B1B';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Red boots / legs trailing underneath the cape
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(-7, 6, 5, 13);
  ctx.fillRect(2, 6, 5, 13);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-7.5, 17, 5.5, 6);
  ctx.fillRect(2, 17, 5.5, 6);

  // Golden utility belt
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-8, 4, 16, 3);

  // Muscular outstretched arms gripping left & right car roof edges
  ctx.strokeStyle = '#1D4ED8';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -8);
  ctx.lineTo(-gripSpan, 3);
  ctx.moveTo(10, -8);
  ctx.lineTo(gripSpan, 3);
  ctx.stroke();

  // Hands gripping the roof edges
  ctx.fillStyle = '#FDBA74';
  ctx.beginPath();
  ctx.arc(-gripSpan, 3, 3.2, 0, Math.PI * 2);
  ctx.arc(gripSpan, 3, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Royal-blue hero torso & broad shoulders
  ctx.fillStyle = '#2563EB';
  ctx.beginPath();
  ctx.roundRect(-12, -11, 24, 16, 6);
  ctx.fill();

  // Signature diamond emblem on cape collar / upper back
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(5, -4);
  ctx.lineTo(0, 1);
  ctx.lineTo(-5, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(0, -3.5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Hero head facing forward with black hair & iconic curl
  ctx.fillStyle = '#FDBA74';
  ctx.beginPath();
  ctx.arc(0, -14, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, -14.5, 6.2, Math.PI * 0.85, Math.PI * 2.15);
  ctx.fill();
  // Small forward hair curl
  ctx.fillRect(-1.5, -20, 3, 2.5);
}

