// Sunreef Run — world constants, island layout, ring course and runway.
// Every number here is original to this game; the course is hand-placed so a
// full lap weaves between the islands and ends on the runway approach.
export const CONFIG = {
  title: 'Sunreef Run',
  worldRadius: 1800,
  seaLevel: 0,
  ceiling: 620,

  // Flight model.
  minSpeed: 18,
  maxSpeed: 78,
  throttleRate: 0.55,
  pitchRate: 1.8,
  maxPitchUp: 0.55,
  maxPitchDown: 0.45,
  rollRate: 2.4,
  maxRoll: 0.95,
  turnRate: 0.55,
  stallSpeed: 22,

  // Fuel and damage.
  fuelStart: 100,
  fuelDrainBase: 0.26,
  fuelDrainThrottle: 0.52,
  ringFuelBonus: 4,
  integrityStart: 100,
  hardLandingDamage: 35,

  // Scoring.
  ringPoints: 500,
  landingPoints: 1000,
  fuelPointRate: 10,
  parSeconds: 180,

  // Start pose: south of the islands, heading north toward ring 1.
  start: { x: 0, y: 140, z: 350, heading: 0, speed: 42, throttle: 0.65 },

  // Runway 09 on the mesa island: flat top at y = 58, strip along z.
  runway: {
    centerX: 0,
    centerZ: -350,
    length: 260,
    width: 22,
    topY: 58,
    southZ: -220,
    northZ: -480,
  },

  // Islands: x, z, radius, height, kind. The mesa is the runway island.
  islands: [
    { x: 0, z: -350, radius: 420, height: 58, kind: 'mesa' },
    { x: -700, z: 200, radius: 260, height: 95, kind: 'cone' },
    { x: 620, z: 380, radius: 300, height: 130, kind: 'mountain' },
    { x: -260, z: 820, radius: 200, height: 55, kind: 'cone' },
    { x: 880, z: -520, radius: 230, height: 75, kind: 'cone' },
    { x: 180, z: 1080, radius: 190, height: 45, kind: 'cone' },
    { x: -980, z: -820, radius: 250, height: 105, kind: 'cone' },
  ],

  // Ring course in order: weave through the islands, finish on the approach.
  rings: [
    { x: 0, y: 140, z: 120 },
    { x: -320, y: 150, z: -60 },
    { x: -560, y: 160, z: -420 },
    { x: -150, y: 150, z: -750 },
    { x: 420, y: 140, z: -620 },
    { x: 0, y: 100, z: -140 },
  ],
  ringRadius: 14,
  ringTube: 1.3,

  colors: {
    skyTop: 0x3f9be0,
    skyHorizon: 0xcfeefb,
    sea: 0x1e8fbf,
    sand: 0xf2d8a0,
    grass: 0x58b368,
    grassDark: 0x3f9a52,
    rock: 0x8a7f72,
    snow: 0xf4f8fb,
    runway: 0x3a3f46,
    marking: 0xf8f8f0,
    fuselage: 0xf5f7fa,
    wingCoral: 0xff6b4a,
    accentTeal: 0x14b8a6,
    canopy: 0x1d4e89,
  },
};
