export const INTERNAL_WIDTH = 480;
export const INTERNAL_HEIGHT = 270;
export const MAGAZINE_SIZE = 8;
export const TARGET_MISSION_SECONDS = 390;

export const DIFFICULTIES = {
  recruit: {
    label: 'RECRUIT', enemyHealth: 0.72, enemyDamage: 0.35, enemyAccuracy: 0.42,
    enemyCadence: 1.4, reloadTime: 0.82, aimAssist: 1.18, score: 0.85,
  },
  operative: {
    label: 'OPERATIVE', enemyHealth: 1, enemyDamage: 0.62, enemyAccuracy: 0.68,
    enemyCadence: 1.15, reloadTime: 1.05, aimAssist: 1, score: 1,
  },
  nightmare: {
    label: 'NIGHTMARE', enemyHealth: 1.42, enemyDamage: 1, enemyAccuracy: 0.84,
    enemyCadence: 0.82, reloadTime: 1.28, aimAssist: 0.88, score: 1.35,
  },
};

export const ENEMY_TYPES = {
  stalker: {
    name: 'Cable Stalker', sprite: 'stalker', health: 38, damage: 7,
    cooldown: 3.1, points: 120, width: 2.8, height: 4.5, headY: 1.35,
  },
  spitter: {
    name: 'Slag Spitter', sprite: 'spitter', health: 52, damage: 10,
    cooldown: 3.8, points: 170, width: 3.25, height: 4.3, headY: 1.25,
  },
  brute: {
    name: 'Reactor Brute', sprite: 'brute', health: 150, damage: 15,
    cooldown: 4.4, points: 550, width: 4.3, height: 5.5, headY: 1.5,
  },
  archon: {
    name: 'The Iron Hierophant', sprite: 'archon', health: 1450, damage: 18,
    cooldown: 2.65, points: 7500, width: 6.6, height: 8.2, headY: 2.45, boss: true,
  },
};

const wave = (delay, ...enemies) => ({ delay, enemies });
const e = (type, x, y, distance, origin = 'corner') => ({ type, x, y, distance, origin });
const civ = (delay, x, distance, origin = 'door') => ({ delay, civilian: true, x, y: 0, distance, origin });
const ally = (delay, x, distance, origin = 'door') => ({ delay, friendly: true, x, y: 0, distance, origin });
const prop = (delay, kind, x, distance) => ({ delay, prop: kind, x, y: 0, distance });

// The camera spends roughly 3.5 minutes travelling and another 2–4 minutes
// resolving combat holds, producing the requested five-to-ten-minute mission.
export const STAGES = [
  {
    id: 'surface', title: 'SURFACE BREACH', objective: 'SECURE THE FACILITY ENTRANCE',
    from: [0, 3.2, 16], mid: [-2, 3.5, -18], to: [0, 3.2, -54], duration: 24, holdAt: .7,
    palette: 0x7d2d18, environment: 'exterior',
    pre: [wave(5, e('stalker', -6, 0, 23, 'behind'), e('stalker', 5, 1.5, 31, 'balcony'))],
    waves: [
      wave(0, e('stalker', -5, 0, 18, 'door'), e('stalker', 4.5, 0, 22, 'corner')),
      wave(3.3, e('spitter', 0, 2.3, 34, 'window'), e('stalker', 7, 0, 20, 'behind')),
      civ(5.5, -7, 16, 'door'), prop(6.4, 'barrel', 3, 18),
      wave(7.2, e('stalker', -3, 0, 17, 'vent'), e('spitter', 6, 1.8, 27, 'balcony')),
    ],
  },
  {
    id: 'security', title: 'SECURITY CHECKPOINT', objective: 'BREAK THE LOCKDOWN',
    from: [0, 3.2, -54], mid: [3, 3.1, -82], to: [-1, 3.1, -119], duration: 24, holdAt: .68,
    palette: 0x9a451d, environment: 'checkpoint',
    pre: [wave(4.5, e('stalker', 5, 0, 21, 'door'), e('spitter', -5, 1.8, 32, 'window'))],
    waves: [
      wave(0, e('stalker', -6.5, 0, 18, 'corner'), e('stalker', 6, 0, 19, 'door')),
      prop(1.4, 'crate', 1.5, 17), wave(3, e('spitter', -2, 2.4, 29, 'balcony'), e('stalker', 5, 0, 24, 'behind')),
      ally(5.2, 7, 15, 'door'), wave(6.8, e('spitter', 5.5, 0, 23, 'vent'), e('stalker', -5, 0, 20, 'corner')),
    ],
  },
  {
    id: 'labs', title: 'BIOLOGICAL LABORATORIES', objective: 'FIND THE REACTOR ACCESS LIFT',
    from: [-1, 3.1, -119], mid: [-4, 3.4, -155], to: [2, 3.2, -197], duration: 27, holdAt: .7,
    palette: 0x4f7b58, environment: 'labs',
    pre: [wave(4, e('stalker', -5, 1.7, 26, 'window'), e('stalker', 6, 0, 21, 'door'))],
    waves: [
      wave(0, e('spitter', -6, 0, 22, 'behind'), e('stalker', 2, 0, 17, 'vent')),
      civ(2.2, -7.5, 14, 'door'), prop(2.8, 'barrel', 5, 20),
      wave(4.1, e('stalker', -4, 2.5, 31, 'balcony'), e('spitter', 5, 1.6, 27, 'window')),
      wave(7.6, e('stalker', -6.5, 0, 18, 'corner'), e('stalker', 0, 0, 22, 'behind'), e('spitter', 6.5, 0, 25, 'door')),
    ],
  },
  {
    id: 'waste', title: 'TOXIC PROCESSING', objective: 'CROSS THE SLUDGE REFINERY',
    from: [2, 3.2, -197], mid: [4, 5.2, -235], to: [-2, 4.2, -279], duration: 28, holdAt: .66,
    palette: 0x99c21f, environment: 'waste',
    pre: [wave(5, e('spitter', 6.5, 1.7, 34, 'balcony'), e('stalker', -5, -1, 18, 'vent'))],
    waves: [
      prop(0, 'barrel', -3.5, 17), prop(.3, 'barrel', 4, 21),
      wave(.8, e('stalker', -6, 0, 19, 'behind'), e('spitter', 5.5, 0, 24, 'corner')),
      wave(4, e('spitter', -5, 2.6, 32, 'balcony'), e('stalker', 1, -1, 16, 'vent')),
      civ(5.9, 7, 15, 'door'), wave(7.5, e('stalker', -7, 0, 20, 'corner'), e('stalker', 6, 0, 18, 'behind'), e('spitter', 0, 1.5, 28, 'window')),
    ],
  },
  {
    id: 'tunnels', title: 'MAINTENANCE VEINS', objective: 'SURVIVE THE BLACKOUT',
    from: [-2, 4.2, -279], mid: [0, 2.4, -317], to: [1, 2.5, -358], duration: 26, holdAt: .64,
    palette: 0x3a3c35, environment: 'tunnels', blackout: true,
    pre: [wave(3.8, e('stalker', -4, -1, 17, 'vent'), e('stalker', 4, 0, 20, 'corner'))],
    waves: [
      wave(0, e('stalker', -6, 0, 16, 'behind'), e('stalker', 6, -1, 18, 'vent')),
      wave(2.6, e('spitter', 0, 1.4, 25, 'window'), e('stalker', -4.5, 0, 20, 'corner')),
      prop(4.4, 'crate', 3, 16), civ(5.2, 6.5, 13, 'door'),
      wave(6.5, e('stalker', -6.5, 0, 19, 'door'), e('spitter', 5.5, 0, 22, 'behind'), e('stalker', 0, -1, 15, 'vent')),
    ],
  },
  {
    id: 'reactor', title: 'PRIMARY REACTOR', objective: 'DESTROY THE REACTOR WARDEN',
    from: [1, 2.5, -358], mid: [-4, 5.5, -395], to: [0, 5.8, -437], duration: 30, holdAt: .7,
    palette: 0xf07718, environment: 'reactor', miniboss: true,
    pre: [wave(5, e('spitter', -7, 3.2, 34, 'balcony'), e('spitter', 7, 3.2, 34, 'balcony'))],
    waves: [
      wave(0, e('stalker', -6, 0, 18, 'corner'), e('stalker', 6, 0, 18, 'behind')),
      prop(1.2, 'barrel', -3, 19), prop(1.5, 'barrel', 4, 21),
      wave(3.2, e('spitter', -6, 2.2, 28, 'balcony'), e('spitter', 6, 2.2, 28, 'balcony')),
      wave(6.7, e('brute', 0, 0, 25, 'door')),
    ],
  },
  {
    id: 'descent', title: 'ABYSSAL ELEVATOR', objective: 'DESCEND BELOW THE FOUNDATION',
    from: [0, 5.8, -437], mid: [0, 13, -458], to: [0, 7, -476], duration: 24, holdAt: .56,
    palette: 0x842414, environment: 'elevator',
    pre: [wave(3, e('stalker', -5, -1, 18, 'vent'), e('spitter', 5, 3.2, 27, 'balcony'))],
    waves: [
      wave(0, e('stalker', -6, 0, 16, 'corner'), e('stalker', 6, 0, 17, 'corner')),
      wave(2.8, e('spitter', -5, 3.5, 27, 'balcony'), e('spitter', 5, 3.5, 27, 'balcony')),
      wave(5.5, e('stalker', -6, -1, 16, 'vent'), e('stalker', 0, 0, 20, 'door'), e('stalker', 6, -1, 16, 'vent')),
    ],
  },
  {
    id: 'temple', title: 'THE BURIED SANCTUM', objective: 'BREACH THE INNER SEAL',
    from: [0, 7, -476], mid: [5, 5.5, -515], to: [-1, 5.2, -554], duration: 29, holdAt: .69,
    palette: 0xa12a18, environment: 'temple',
    pre: [wave(4.5, e('spitter', -6, 2.8, 32, 'balcony'), e('stalker', 6, 0, 19, 'behind'))],
    waves: [
      wave(0, e('stalker', -7, 0, 17, 'corner'), e('stalker', 7, 0, 18, 'corner')),
      prop(1.1, 'barrel', 0, 20), wave(3.1, e('spitter', -5, 2.8, 29, 'balcony'), e('spitter', 5, 2.8, 29, 'balcony')),
      ally(5.5, -7, 14, 'door'), wave(7, e('brute', 0, 0, 27, 'door'), e('stalker', -6, 0, 19, 'behind'), e('stalker', 6, 0, 19, 'behind')),
    ],
  },
  {
    id: 'boss', title: 'THE INVERSION NAVE', objective: 'KILL THE IRON HIEROPHANT',
    from: [-1, 5.2, -554], mid: [0, 5.8, -580], to: [0, 5.5, -611], duration: 24, holdAt: .74,
    palette: 0xd0441e, environment: 'boss', finalBoss: true,
    pre: [wave(5, e('stalker', -6, 0, 19, 'corner'), e('spitter', 6, 2.3, 30, 'balcony'))],
    waves: [
      wave(0, e('stalker', -7, 0, 18, 'corner'), e('stalker', 7, 0, 18, 'corner')),
      wave(3, e('spitter', -6, 2.5, 28, 'balcony'), e('spitter', 6, 2.5, 28, 'balcony')),
      wave(6.5, e('archon', 0, 0, 33, 'door')),
      wave(14, e('stalker', -7, 0, 18, 'behind'), e('spitter', 7, 1.5, 23, 'vent')),
      wave(22, e('stalker', -6, 0, 17, 'corner'), e('stalker', 6, 0, 17, 'corner')),
    ],
  },
];

export const TOTAL_TRAVEL_DURATION = STAGES.reduce((total, stage) => total + stage.duration, 0);
