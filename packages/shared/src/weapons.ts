/** Weapon, oil/fire, Fingers of God and pickup data. Balancing edits this file only;
 * the simulation reads every number from here (or from a dev room's live overrides).
 *
 * Slots 0-2 are the operators' weapons; their marked numbers come from the design
 * brief, the rest are tuned for the role named beside them. Slots 3 and 4 are
 * prototypes that only development rooms hand out. */
export type FireMode = 'semi' | 'auto' | 'pump';
export type Delivery = 'hitscan' | 'projectile';
export type WeaponCategory =
  'sidearm' | 'rifle' | 'scattergun' | 'marksman' | 'launcher';
/** A shot's view kick in degrees: [up, right]. */
export type RecoilStep = readonly [pitch: number, yaw: number];
export interface WeaponStats {
  id: string;
  name: string;
  category: WeaponCategory;
  tier: number;
  role: string;
  mode: FireMode;
  delivery: Delivery;
  /** Damage per pellet (hitscan) or direct-hit damage (projectile). */
  damage: number;
  pellets: number;
  /** 'cone' scatters pellets at random; 'rings' lays them out evenly, then turns and
   * nudges the whole pattern a little for each shot. */
  pelletPattern: 'cone' | 'rings';
  /** Rounds per minute, exact over time even when a shot takes a fraction of a tick. */
  rpm: number;
  magazine: number;
  reserveMax: number;
  reserveStart: number;
  /** Magazine reload with a round still chambered, and from empty. */
  reloadTime: number;
  reloadEmpty: number;
  /** When the magazine leaves, the new one seats (the rounds move here) and the action
   * is racked (empty reloads only), as fractions of the reload. */
  reloadMarks: { out: number; in: number; rack: number };
  /** Above 0 the weapon loads one shell at a time and ignores the magazine times:
   * `reloadStart`, then this long per shell, then `reloadEnd` to close the action. */
  reloadPerRound: number;
  reloadStart: number;
  reloadEnd: number;
  /** Damage falloff: full until `falloffStart` (the effective range), then linear to
   * `falloffMin` × at `falloffEnd`. Nothing is hit beyond `range`. */
  falloffStart: number;
  falloffEnd: number;
  falloffMin: number;
  range: number;
  /** Critical multiplier on a 'head' hit; robot weak points carry their own. */
  headshot: number;
  /** Cone half-angles in degrees. The four after `spreadAds` are penalties added by
   * running at sprint speed, being airborne, sliding and wall-running. */
  spreadHip: number;
  spreadAds: number;
  spreadMove: number;
  spreadAir: number;
  spreadSlide: number;
  spreadWall: number;
  /** Spread gained per shot, its ceiling, and how fast it settles (degrees/s). */
  /** Share of the movement and sustained-fire spread that remains when fully aimed. */
  adsSpreadScale: number;
  /** Movement spread grows with speed in every state (+0.5 of a sprint in the air) and
   * ignores spreadAir, spreadSlide and spreadWall: the prototypes' original rule. */
  spreadBySpeed: boolean;
  bloomPerShot: number;
  bloomMax: number;
  bloomRecover: number;
  /** Typical kick in degrees. Live edits of these scale `recoilPattern`. */
  recoilPitch: number;
  recoilYaw: number;
  /** View kick of each shot of a burst; the last eight entries repeat. */
  recoilPattern: readonly RecoilStep[];
  /** Kick multiplier when fully aimed. */
  recoilAds: number;
  /** The view starts to settle this long after the last shot, at this many degrees/s. */
  recoilDelay: number;
  recoilRecover: number;
  /** Ground-speed multipliers while held / while aiming down sights. */
  moveSpeed: number;
  adsMoveSpeed: number;
  /** Firing or aiming suppresses ground sprint. */
  blocksSprint: boolean;
  adsTime: number;
  adsZoom: number;
  /** Raise time after switching, time to put away, and sprint-to-fire delay. */
  drawTime: number;
  holsterTime: number;
  sprintToFire: number;
  projectileSpeed: number;
  projectileGravity: number;
  projectileLife: number;
  splashRadius: number;
  splashDamage: number;
  /** Ignites oil and sets targets burning. */
  incendiary: boolean;
}
/** Traits every bullet-firing weapon shares. */
const HITSCAN = {
  delivery: 'hitscan',
  projectileSpeed: 0,
  projectileGravity: 0,
  projectileLife: 0,
  splashRadius: 0,
  splashDamage: 0,
  incendiary: false,
} as const;
/** The operators' weapons never change how the operator moves, and hold most of their
 * precision when aimed on the move. */
const OPERATOR = {
  moveSpeed: 1,
  adsMoveSpeed: 1,
  sprintToFire: 0,
  blocksSprint: false,
  adsSpreadScale: 0.4,
  spreadBySpeed: false,
} as const;
/** Slots 4 and 5 keep the prototype's spread rules. */
const PROTOTYPE_SPREAD = { adsSpreadScale: 1, spreadBySpeed: true } as const;
const MAGAZINE = { reloadPerRound: 0, reloadStart: 0, reloadEnd: 0 } as const;
/** The prototypes' original kick: constant climb with a fixed left/right drift. */
const drift = (pitch: number, yaw: number): RecoilStep[] =>
  [0.55, -0.4, 0.85, -0.7, 0.3, -0.9, 0.75, -0.2].map((k) => [pitch, yaw * k]);
export const WEAPONS: readonly WeaponStats[] = [
  {
    ...HITSCAN,
    ...OPERATOR,
    ...MAGAZINE,
    id: 'kestrel',
    name: 'KESTREL-9',
    category: 'sidearm',
    tier: 1,
    role: 'Precision sidearm',
    // Brief: semi, 360 rpm, 32 damage, x1.75, 15 / 90, 1.35 s / 1.65 s reloads.
    mode: 'semi',
    damage: 32,
    pellets: 1,
    pelletPattern: 'cone',
    rpm: 360,
    magazine: 15,
    reserveMax: 90,
    reserveStart: 90,
    reloadTime: 1.35,
    reloadEmpty: 1.65,
    // The magazine seats at about 0.8 s, so a late cancel keeps the rounds.
    reloadMarks: { out: 0.18, in: 0.6, rack: 0.82 },
    // Brief: effective 35 m, maximum 120 m. A long tail keeps it a fallback marksman.
    falloffStart: 35,
    falloffEnd: 85,
    falloffMin: 0.6,
    range: 120,
    headshot: 1.75,
    // Accurate first shot and a standing hip cone inside a torso at 15 m.
    spreadHip: 0.9,
    spreadAds: 0.1,
    // Low penalties: the most dependable weapon in mid-air.
    spreadMove: 0.5,
    spreadAir: 0.8,
    spreadSlide: 0.4,
    spreadWall: 0.5,
    // Full-speed clicking gains 0.15 degrees a shot; a short pause clears it.
    bloomPerShot: 0.65,
    bloomMax: 1.5,
    bloomRecover: 3,
    // Moderate climb that settles between aimed shots.
    recoilPitch: 1.2,
    recoilYaw: 0.25,
    recoilPattern: [
      [1.2, 0.1],
      [1.25, -0.2],
      [1.3, 0.22],
      [1.3, -0.25],
      [1.3, 0.18],
      [1.3, -0.22],
      [1.3, 0.25],
      [1.3, -0.15],
    ],
    recoilAds: 0.75,
    recoilDelay: 0.07,
    recoilRecover: 15,
    // Brief: aim 0.15 s, equip 0.22 s. The quickest weapon to put away.
    adsTime: 0.15,
    adsZoom: 1.2,
    drawTime: 0.22,
    holsterTime: 0.16,
  },
  {
    ...HITSCAN,
    ...OPERATOR,
    ...MAGAZINE,
    id: 'riveter',
    name: 'RIVETER-30',
    category: 'rifle',
    tier: 2,
    role: 'Automatic rifle',
    // Brief: auto, 720 rpm, 21 damage, x1.6, 30 / 180, 1.85 s / 2.25 s reloads.
    mode: 'auto',
    damage: 21,
    pellets: 1,
    pelletPattern: 'cone',
    rpm: 720,
    magazine: 30,
    reserveMax: 180,
    reserveStart: 180,
    reloadTime: 1.85,
    reloadEmpty: 2.25,
    reloadMarks: { out: 0.2, in: 0.58, rack: 0.8 },
    // Brief: effective 55 m, maximum 180 m.
    falloffStart: 55,
    falloffEnd: 120,
    falloffMin: 0.6,
    range: 180,
    headshot: 1.6,
    // Wider than the sidearm at the hip, almost as tight when aimed.
    spreadHip: 1.4,
    spreadAds: 0.15,
    // Effective on the move: most of a sprinting hip magazine lands at 10 m.
    spreadMove: 0.6,
    spreadAir: 0.9,
    spreadSlide: 0.4,
    spreadWall: 0.5,
    // The cone opens over a dozen shots, so four- to six-round bursts stay tight.
    bloomPerShot: 0.24,
    bloomMax: 1.2,
    bloomRecover: 1.8,
    // Straight climb for the opening burst, then a right drift and a slow weave.
    recoilPitch: 0.45,
    recoilYaw: 0.2,
    recoilPattern: [
      [0.45, 0],
      [0.45, 0.03],
      [0.45, -0.03],
      [0.45, 0.05],
      [0.45, 0.12],
      [0.42, 0.18],
      [0.4, 0.2],
      [0.38, 0.16],
      [0.34, -0.12],
      [0.32, -0.2],
      [0.32, -0.2],
      [0.32, -0.12],
      [0.34, 0.1],
      [0.32, 0.2],
      [0.32, 0.2],
      [0.32, 0.12],
    ],
    recoilAds: 0.7,
    // Longer than the 0.083 s between shots: held fire never settles by itself.
    recoilDelay: 0.12,
    recoilRecover: 14,
    // Brief: aim 0.20 s, equip 0.32 s.
    adsTime: 0.2,
    adsZoom: 1.35,
    drawTime: 0.32,
    holsterTime: 0.22,
  },
  {
    ...HITSCAN,
    ...OPERATOR,
    id: 'breaker',
    name: 'BREAKER-8',
    category: 'scattergun',
    tier: 3,
    role: 'Heavy scattergun',
    // Brief: cycled semi, 90 rpm, 10 x 12 damage, x1.25, 8 / 48, 0.48 s a shell.
    mode: 'pump',
    damage: 12,
    pellets: 10,
    pelletPattern: 'rings',
    rpm: 90,
    magazine: 8,
    reserveMax: 48,
    reserveStart: 48,
    reloadTime: 0,
    reloadEmpty: 0,
    reloadMarks: { out: 0, in: 1, rack: 1 },
    reloadPerRound: 0.48,
    // Turning it over and closing the action make the first shell a commitment.
    reloadStart: 0.35,
    reloadEnd: 0.3,
    // Brief: effective 12 m, maximum 55 m. Almost harmless past 28 m.
    falloffStart: 12,
    falloffEnd: 28,
    falloffMin: 0.15,
    range: 55,
    headshot: 1.25,
    // Every pellet lands on a standing target at 5 m; aiming buys about a third more reach.
    spreadHip: 3.4,
    spreadAds: 2.5,
    // The pattern barely opens on the move: it is the traversal weapon.
    spreadMove: 0.3,
    spreadAir: 0.5,
    spreadSlide: 0.15,
    spreadWall: 0.2,
    bloomPerShot: 0,
    bloomMax: 0,
    bloomRecover: 10,
    // One heavy shove, mostly settled before the action has cycled.
    recoilPitch: 3.6,
    recoilYaw: 0.6,
    recoilPattern: [
      [3.6, 0.4],
      [3.6, -0.5],
      [3.6, 0.6],
      [3.6, -0.4],
      [3.6, 0.5],
      [3.6, -0.6],
      [3.6, 0.4],
      [3.6, -0.5],
    ],
    recoilAds: 0.8,
    recoilDelay: 0.12,
    recoilRecover: 10,
    // Brief: aim 0.25 s, equip 0.38 s. The slowest to put away.
    adsTime: 0.25,
    adsZoom: 1.15,
    drawTime: 0.38,
    holsterTime: 0.28,
  },
  {
    ...HITSCAN,
    ...MAGAZINE,
    ...PROTOTYPE_SPREAD,
    id: 'longline',
    name: 'LONGLINE DMR',
    category: 'marksman',
    tier: 4,
    role: 'Marksman rifle',
    mode: 'semi',
    damage: 52,
    pellets: 1,
    pelletPattern: 'cone',
    rpm: 150,
    magazine: 8,
    reserveMax: 48,
    reserveStart: 32,
    reloadTime: 2.1,
    reloadEmpty: 2.1,
    reloadMarks: { out: 0.2, in: 0.72, rack: 0.85 },
    falloffStart: 45,
    falloffEnd: 100,
    falloffMin: 0.75,
    range: 200,
    headshot: 2.25,
    spreadHip: 2,
    spreadAds: 0.05,
    spreadMove: 2.5,
    spreadAir: 2.5,
    spreadSlide: 2.5,
    spreadWall: 2.5,
    bloomPerShot: 1,
    bloomMax: 3,
    bloomRecover: 6,
    recoilPitch: 2.8,
    recoilYaw: 0.6,
    recoilPattern: drift(2.8, 0.6),
    recoilAds: 0.65,
    recoilDelay: 0.15,
    recoilRecover: 10,
    moveSpeed: 0.93,
    adsMoveSpeed: 0.7,
    blocksSprint: true,
    adsTime: 0.28,
    adsZoom: 2.4,
    drawTime: 0.55,
    holsterTime: 0.2,
    sprintToFire: 0.22,
  },
  {
    ...MAGAZINE,
    ...PROTOTYPE_SPREAD,
    id: 'slag',
    name: 'SLAG LAUNCHER',
    category: 'launcher',
    tier: 5,
    role: 'Heavy incendiary launcher',
    mode: 'semi',
    delivery: 'projectile',
    damage: 85,
    pellets: 1,
    pelletPattern: 'cone',
    rpm: 60,
    magazine: 4,
    reserveMax: 16,
    reserveStart: 8,
    reloadTime: 2.8,
    reloadEmpty: 2.8,
    reloadMarks: { out: 0.2, in: 0.72, rack: 0.85 },
    falloffStart: 0,
    falloffEnd: 0,
    falloffMin: 1,
    range: 144,
    headshot: 1,
    spreadHip: 0.6,
    spreadAds: 0.2,
    spreadMove: 0.6,
    spreadAir: 0.6,
    spreadSlide: 0.6,
    spreadWall: 0.6,
    bloomPerShot: 0,
    bloomMax: 0,
    bloomRecover: 10,
    recoilPitch: 5,
    recoilYaw: 0.8,
    recoilPattern: drift(5, 0.8),
    recoilAds: 0.65,
    recoilDelay: 0.15,
    recoilRecover: 10,
    moveSpeed: 0.85,
    adsMoveSpeed: 0.75,
    blocksSprint: true,
    adsTime: 0.3,
    adsZoom: 1.35,
    drawTime: 0.7,
    holsterTime: 0.25,
    sprintToFire: 0.3,
    projectileSpeed: 48,
    projectileGravity: 9,
    projectileLife: 3,
    splashRadius: 4,
    splashDamage: 70,
    incendiary: true,
  },
];
export const ALL_WEAPONS = (1 << WEAPONS.length) - 1;
/** Mission setting: the weapon ids an operator starts with. */
export const LOADOUTS = {
  mission: ['kestrel', 'riveter', 'breaker'],
  development: WEAPONS.map((w) => w.id),
} as const satisfies Record<string, readonly string[]>;
/** Owned-slot bitmask of a loadout (bit n = WEAPONS[n]). */
export const loadoutMask = (name: keyof typeof LOADOUTS) =>
  WEAPONS.reduce(
    (mask, w, slot) =>
      (LOADOUTS[name] as readonly string[]).includes(w.id)
        ? mask | (1 << slot)
        : mask,
    0,
  );
export type WeaponStat = {
  [K in keyof WeaponStats]: WeaponStats[K] extends number ? K : never;
}[keyof WeaponStats];
/** Inclusive live-edit bounds for the dev panel; the codec rejects anything outside. */
export const WEAPON_LIMITS: Record<
  Exclude<WeaponStat, 'tier'>,
  readonly [number, number]
> = {
  damage: [1, 300],
  pellets: [1, 16],
  rpm: [20, 1500],
  magazine: [1, 200],
  reserveMax: [0, 999],
  reserveStart: [0, 999],
  reloadTime: [0, 6],
  reloadEmpty: [0, 6],
  reloadPerRound: [0, 3],
  reloadStart: [0, 3],
  reloadEnd: [0, 3],
  falloffStart: [0, 300],
  falloffEnd: [0, 300],
  falloffMin: [0, 1],
  range: [5, 400],
  headshot: [1, 5],
  spreadHip: [0, 15],
  spreadAds: [0, 15],
  spreadMove: [0, 15],
  spreadAir: [0, 15],
  spreadSlide: [0, 15],
  spreadWall: [0, 15],
  adsSpreadScale: [0, 1],
  bloomPerShot: [0, 5],
  bloomMax: [0, 15],
  bloomRecover: [0, 60],
  recoilPitch: [0, 15],
  recoilYaw: [0, 10],
  recoilAds: [0, 1],
  recoilDelay: [0, 1],
  recoilRecover: [0, 90],
  moveSpeed: [0.5, 1.2],
  adsMoveSpeed: [0.3, 1],
  adsTime: [0.02, 1],
  adsZoom: [1, 4],
  drawTime: [0.05, 2],
  holsterTime: [0, 2],
  sprintToFire: [0, 1],
  projectileSpeed: [0, 200],
  projectileGravity: [0, 40],
  projectileLife: [0, 10],
  splashRadius: [0, 12],
  splashDamage: [0, 300],
};
export type WeaponOverrides = Partial<
  Record<string, Partial<Pick<WeaponStats, keyof typeof WEAPON_LIMITS>>>
>;
/** The effective table: data plus a dev room's live overrides (identical on both ends). */
export function weaponTable(overrides?: WeaponOverrides): WeaponStats[] {
  return WEAPONS.map((base) => {
    const w = { ...base, ...overrides?.[base.id] };
    if (w.recoilPitch !== base.recoilPitch || w.recoilYaw !== base.recoilYaw) {
      const pitch = w.recoilPitch / base.recoilPitch,
        yaw = w.recoilYaw / base.recoilYaw;
      w.recoilPattern = base.recoilPattern.map(([p, y]) => [
        p * pitch,
        y * yaw,
      ]);
    }
    return w;
  });
}
/** ASSUMPTION: oil is applied by a thrown flask that bursts into a slick and coats
 * nearby targets. Incendiary hits (Slag Launcher, explosions, Fingers of God, other
 * fire) ignite it; fire burns only where there is fuel, so spread follows oil.
 * Rain shortens outdoor burn times; rooms (roofed interiors) are sheltered. */
export const OIL = {
  flaskStart: 2,
  flaskMax: 3,
  throwSpeed: 18,
  throwUp: 3,
  gravity: 18,
  cooldown: 0.8,
  flaskLife: 4,
  puddleRadius: 3,
  puddleSeconds: 25,
  coatRadius: 2.5,
  coatSeconds: 12,
  /** Pre-placed spills at the level's `oil` markers refill after they burn away. */
  spillRespawn: 30,
} as const;
export const FIRE = {
  burnSeconds: 7,
  dps: 22,
  /** Entities keep burning after leaving the flames; oiled targets burn longer/hotter. */
  afterburnSeconds: 3.5,
  afterburnDps: 10,
  oiledAfterburnSeconds: 7,
  oiledDamageScale: 1.5,
  damageInterval: 0.25,
  spreadDelay: 0.4,
  /** Fire jumps between oil slicks whose edges are at most this far apart. */
  spreadGap: 1,
  /** Fires lit by a strike or blast with no oil under them burn briefly. */
  bareSeconds: 2.5,
  bareRadius: 1.6,
  maxPuddles: 24,
  maxFires: 24,
  /** Outdoor burn time × (1 − rain × rainFactor). */
  rainFactor: 0.45,
} as const;
/** ASSUMPTION: Fingers of God is an ultimate. It charges from damage dealt to
 * hostiles plus a slow trickle; when full, Q calls five beams from the sky in a
 * hand-shaped pattern around the aim point. Each beam lands after a telegraph,
 * damages, ignites oil and leaves a short bare fire. A roof above the point stops
 * the beam at the roof. */
export const FINGERS = {
  charge: 600,
  passivePerSecond: 2,
  range: 150,
  count: 5,
  spread: 4,
  telegraph: 1,
  stagger: 0.12,
  damage: 160,
  radius: 3,
  minScale: 0.4,
  skyHeight: 60,
} as const;
/** ASSUMPTION: an ammo crate refills a share of every owned weapon's reserve and one
 * oil flask. World crates sit on the level's `ammo` markers and respawn; robots and
 * dummies drop a smaller crate on death. */
export const PICKUPS = {
  radius: 1.4,
  respawnSeconds: 20,
  reserveFraction: 0.4,
  dropFraction: 0.25,
  dropSeconds: 30,
  maxDrops: 16,
} as const;
/** Match modes decide team damage. ASSUMPTION: the co-op mission mode is the only
 * mode so far, and operators cannot hurt each other (dev rooms can override). */
export const MATCH_MODES = {
  coop: { friendlyFire: false },
} as const;
export type MatchMode = keyof typeof MATCH_MODES;
export const COMBAT = {
  maxHealth: 100,
  respawnSeconds: 3,
  dummyHealth: 200,
  dummyResetSeconds: 2,
  /** Lag compensation rewinds targets by the shooter's view, capped here. */
  maxRewindMs: 200,
  historyTicks: 40,
  /** Sprint is suppressed this long after a shot (a weapon-related slowdown hook). */
  sprintBlockSeconds: 0.35,
  /** A press this long before the weapon is ready still fires. */
  triggerBufferSeconds: 0.12,
  /** The scattergun's action starts to move once this share of the interval is left. */
  cyclePoint: 0.7,
} as const;
