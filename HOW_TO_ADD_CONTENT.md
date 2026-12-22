# How to add content to X Y Word Z

Everything you play with is data in **`src/game/content/`**. Add one entry and the engine, level-up
cards, HUD, Collection, hero/stage screens and Test Lab pick it up automatically. No engine edits.

```
src/game/content/
  characters.ts   heroes (robe + shemagh)  shemagh.ts    shemagh drape styles and colors
  abilities.ts    hero specials, Dash,     runAbilities.ts tactical skills (level-up cards)
                  Overdrive settings
  weapons.ts      base weapons             evolutions.ts recipes + evolved weapons
  passives.ts     passive items            behaviors.ts  reusable weapon attack patterns
  enemies.ts      enemies and bosses       enemyAI.ts    movement + attack patterns, beams
  stages.ts       stages, waves, events    tiles.ts      floors, decorations, rock walls, sky
  music.ts        Hijaz chiptune loops     art.ts        weapon icons + projectile sprites
  pickups.ts      ground items             props.ts      breakables + drop tables
  powerups.ts     permanent gold shop      index.ts      registry (warns about broken ids)
```

**Test it instantly:** Settings → turn on **Test Lab**. During a run tap the flask button to give any
weapon, passive or tactical skill, reset cooldowns, fill Petra Overdrive, swap to any hero (**PLAY AS**),
spawn chests or bosses, add levels, skip time, or become invincible.
A typo in an id prints a `[content]` warning in the browser console.

## Pixel art (used everywhere)

Sprites are rows of characters. `.` is transparent; every other character is looked up in `palette`.
A 1px dark outline is added automatically (`outline: null` disables it, or pass a color).

```ts
{ palette: { g: '#63d66a', k: '#10240f' },
  mirror: true,                     // rows are the LEFT half; right half is mirrored
  frames: [ ['..gg', '.ggg', 'gkgg', 'gggg'],
            ['....', '..gg', '.kgg', 'gggg'] ] }  // 2+ frames animate
```

Characters and enemies should face **right** (they are flipped automatically). Petra floors are dark
terracotta: use bright or outlined sprites, and give enemy shots hot colors (orange / rose) so they are
never mistaken for cyan gems.

---

## 1. A new hero (`characters.ts`)

Heroes appear on the select screen in array order. To rename one (for example the `abd` and `alawe`
placeholders), change `name` and `nameAr`; keep the `id` so saves still match.

A hero is a **robe** you draw, a **shemagh** you configure and a **special** you point at. The head, face, agal and the swaying,
tasseled cloth are drawn for you by `drawShemagh()` in `src/game/sprites.ts`.

```ts
{
  id: 'nour', name: 'Nour', nameAr: 'نور', title: 'Star Guide', description: 'Fortune favours her. +20% luck.',
  weapon: 'moon_shuriken',
  special: 'sand_burst',                       // id from abilities.ts
  bonuses: { luck: 0.2, moveSpeed: 0.05 },
  perk: { name: 'Lucky Star', description: '+20% luck, +5% speed.' },  // text on the hero card
  unlock: { gold: 500, stat: 'kills', value: 2000, text: '500 dinars, or defeat 2000 foes' }, // omit = free
  shemagh: { style: 'hood', trim: '#7fe9ff', skin: '#d9a07a' },
  body: robe(                                  // 16 wide: 8 shared rows + 2 rows of feet per frame
    { c: '#1f5a5a', h: '#3f9a90', d: '#123a40', g: '#ffce54', o: '#1b1420' },
    ['...hccccccccd...', '...hccccccccd...', '..hccccggccccd..', '..hcccggggcccd..',
     '..hccccggccccd..', '..hccccccccccd..', '.hccccccccccccd.', '.hccccccccccccd.'],
    ['.gggggggggggggg.', '....oo....oo....'],
    ['.gggggggggggggg.', '.....oo..oo.....'],
  ),
},
```

Milestone `stat` options: `kills, bestTime (s), bestLevel, bossKills, victories, chests, gold, runs, evolutions`.

### Body proportions, hair, glasses and beard

All optional. Add any of these to a hero:

| Field | What it does | Example |
| --- | --- | --- |
| `bodyWidthScale`, `bodyHeightScale` | size of the whole hero (standard is 16 × 21 px) | giant `1.4 / 1.32`, tiny `0.72 / 0.76` |
| `headWidthScale`, `headHeightScale` | shemagh size; defaults to the body scale | big head on a small body `0.92` |
| `hitboxScale` | collision radius | `0.7` = harder to hit |
| `glasses` | `true` or `{ frame, lens }` colors, with an automatic glint | `{ frame: '#5a3a1a' }` |
| `longHair` | `true` or `{ color, shine, length }`; strands sway on a spring | `{ length: 20 }` |
| `mustache`, `beard` | `true` or a color | `'#8a8a92'` for grey |

Scaled heroes are drawn on their own pixel grid, so the checks stay crisp. For the cleanest robe, draw
`body` at its final size: `round(16 × bodyWidthScale)` wide and
`round(21 × bodyHeightScale) - round(11 × headHeightScale)` rows (feet included). Any other size is fitted.

A perk that reacts to health uses `dynamic`; the numbers are added to `bonuses`:

```ts
perk: { name: 'Last Stand', description: 'Up to +50% damage as HP drops.', dynamic: (hp) => ({ might: 0.5 * (1 - hp) }) },
```

### Shemagh options

| Field | What it does | Default |
| --- | --- | --- |
| `style` | drape: `classic`, `scout`, `hood`, `litham`, `wrapped`, `goggles` | required |
| `red`, `white` | the two weave colors | `#c91f2a` + `#e03131`, `#f4f1ea` |
| `agal` | the black double ring | `#151518` |
| `trim` | embroidery on styles that have it | gold |
| `goggles` | `{ frame, lens }` colors for the `goggles` style | brass / cyan |
| `tailLength` | multiplies the length of the trailing cloth | `1` |
| `skin`, `beard` | face colors | |

A black-and-white keffiyeh, for example: `shemagh: { style: 'classic', red: '#1c1c22' }`.
To recolor **every** hero at once, edit `SHEMAGH_COLORS` in `shemagh.ts`.

### Your own drape style (`shemagh.ts`)

Add a key to `SHEMAGH_STYLES`: a 16-wide stencil and its tails. The body starts at row 11.

```ts
  shoulder: {
    rows: [
      '.....wwwwww.....',   // w = woven cloth   s = cloth in shadow   f = fringe
      '....wwwwwwww....',   // A = agal          a = agal highlight
      '...AAaAAAaAAA...',   // t = trim          k = skin   e = eye   b = beard
      '...wwwwwwwwww...',   // G = goggle frame  L = lens
      '...AAAaAAAaAA...',
      '..wwwwwwwwwwww..',
      '..swwkkkkkkkww..',
      '..swwkkekkekww..',
      '..swwkkkkkkkww..',
      '..sswwkkkkwww...',
      '...ssswwwwww....',
    ],
    tails: [{ x: 3, y: 8, length: 16, width: 5 }],  // anchor point, length, cloth width
  },
```

Then use `shemagh: { style: 'shoulder' }`. Sway, checkers and tassels are automatic.

---

## 2. A new weapon (`weapons.ts`)

Pick a behavior from `behaviors.ts` (`whip`, `orbit`, `bolt`, `arcAxe`, `nova`, `flask`,
`chainLightning`, `boomerang`, `radialBurst`, `singularity`, `frostAura`), import it, and add to `WEAPONS`:

```ts
{
  id: 'moon_shuriken',                       // unique id
  name: 'Moon Shuriken',
  description: 'A fan of silver stars.',
  icon: { palette: { s: '#dfe6f2', c: '#3ef2ff' }, frames: [['..s..', '..s..', 'sscss', '..s..', '..s..']] },
  color: '#dfe6f2',
  base: { damage: 9, cooldown: 1.2, amount: 3, speed: 180, duration: 0.9, pierce: 2, knockback: 30 },
  levels: [                                  // levels 2..8 (max level = levels.length + 1)
    { text: '+1 star', amount: 1 },
    { text: '+4 damage', damage: 4 },
    { text: 'Faster throws', cooldown: -0.15 },
    { text: '+1 star', amount: 1 },
    { text: '+4 damage', damage: 4 },
    { text: '+1 pierce', pierce: 1 },
    { text: '+2 stars', amount: 2 },
  ],
  behavior: fan({ arc: 0.22 }),              // see below
},
```

Stats: `damage, cooldown (s), amount, area (×), speed (px/s, or rad/s for orbit), duration (s), pierce,
knockback, hitDelay (s before re-hitting), critChance, critMult`. `tags: ['fire']` benefits from burn
bonuses. `rarity` changes how often it appears on cards.

### A brand-new attack pattern (`behaviors.ts`)

(Add this to `behaviors.ts` with `import { P_STAR } from './art';`, then `import { fan } from './behaviors';`
where you use it.) A behavior has `fire(w, api, stats)` (each cooldown) and/or
`update(w, api, stats, dt)` (every frame). `api` is the **GameAPI** in `types.ts`.

```ts
export function fan(o: { arc: number }): WeaponBehavior {
  return {
    fire(w, api, s) {
      const base = api.player.facing > 0 ? 0 : Math.PI;
      for (let i = 0; i < s.amount; i++) {
        const a = base + (i - (s.amount - 1) / 2) * o.arc;
        api.spawn({
          ...hitStats(w, s),                 // damage, knockback, crit, attribution
          x: api.player.x, y: api.player.y,
          vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed,
          radius: 4 * s.area, pierce: s.pierce, life: s.duration,
          sprite: P_STAR, spin: 12, glow: '#8ef2ff',
        });
      }
      api.sfx('shoot');
    },
  };
}
```

Projectiles also support `ax/ay` (gravity), `box`, `hitDelay`, `slow`, `freeze`, `ground: true`,
`update`, `draw` (custom pixels), `onHit` and `onExpire`. `life: Infinity` makes persistent auras.

## 3. A new passive (`passives.ts`)

```ts
{
  id: 'lucky_scarab',
  name: 'Lucky Scarab',
  description: '+10% luck and gold per level.',
  color: '#ffd34d',
  icon: { palette: { y: '#ffd34d', w: '#fff6c0' }, frames: [['.yyy.', 'ywyyy', 'yyyyy', '.yyy.']] },
  levels: repeat({ luck: 0.1, greed: 0.1 }),  // or list 5 different objects
},
```

Stat keys: `might, area, projSpeed, duration, amount, cooldown, moveSpeed, maxHp, armor, regen, magnet,
luck, growth, greed, revival, reroll, skip, banish, crit, burn, attackSpeed, evasion, knockResist, slowResist`. Percent stats are fractions
(`0.1` = +10%). `cooldown` is a reduction.

## 4. An evolution (`evolutions.ts`)

Max-level `base` weapon + `passive` (any level) + Treasure Chest ⇒ `weapon`.

```ts
{
  base: 'moon_shuriken',
  passive: 'lucky_scarab',
  weapon: {
    id: 'eclipse_storm',
    name: 'Eclipse Storm',
    description: 'A full circle of midnight stars.',
    icon: { palette: { s: '#c38bff' }, frames: [['.s.s.', 's.s.s', '.sss.', 's.s.s', '.s.s.']], outline: '#ffd34d' },
    color: '#c38bff',
    base: { damage: 34, cooldown: 0.8, amount: 14, speed: 200, duration: 1.1, pierce: 6 },
    levels: [],
    behavior: fan({ arc: (Math.PI * 2) / 14 }),
  },
},
```

## 5. An enemy (`enemies.ts`)

```ts
{
  id: 'sand_slime', name: 'Sand Slime', description: 'Gooey and relentless.',
  hp: 40, speed: 20, damage: 9, xp: 3, radius: 6, color: '#63d66a',
  sprite: { mirror: true, palette: { g: '#63d66a', k: '#10240f' },
    frames: [['....', '..gg', '.ggg', 'ggkg', 'gggg'], ['..gg', '.ggg', '.gkg', '.ggg', '.ggg']] },
  // optional:
  ai: wobble(0.5, 4),
  attacks: [aimedShot({ cooldown: 3, count: 1, speed: 70, damage: 8, color: '#ff5a7a' })],
},
```

- **Movement** (`ai`): `chase` (default), `wobble`, `blink`, `ambush({ range, burst, rest })`, `keepDistance`, `bossMove`.
- **Attacks**: `aimedShot, radialShots, spiralShots, dashAttack, summon`, and `letterBeams({ letters: ['X', 'Y'], colors, … })`
  for telegraphed sweeping lasers. New letters are just lists of angles in `LETTERS` (`enemyAI.ts`).
- Bosses use `boss: true`, `ai: bossMove`, `scale: 2`. `knockResist` (0–1) makes enemies sturdier.

## 6. A stage (`stages.ts`)

Copy an existing stage object and change:

- `id, name, nameAr, description, accent`, optional `unlock` (same shape as heroes)
- `ground`: a painter `(ctx, size, rng) => void` for a **seamless** `size × size` texture (`tiles.ts`; reuse
  `slabs()` with your own colors)
- `overlay` (optional): scenery along the screen edges, e.g. `rockWalls([...layers], lanterns)` or `bloodMoonSky()`
- `terrain` (optional): `(x, y) => speed multiplier`, e.g. `0.7` in water (`siqWater`)
- `decorations` / `decorDensity`: non-colliding props, optionally with `spin` or `bob`
- `props`: `[propId, weight]` breakables
- `ambient`: `{ kind: 'ash' | 'spark' | 'mote', colors, count }`
- `music`: a `MusicTrack` (`music.ts`): space-separated 16th notes (`C#4`, `Eb4`, `.` rest, `-` sustain).
  Hijaz on D is `D Eb F# G A Bb C`.
- `hpScale`, `duration` (900 = 15 min), `finalBoss` (enemy id)
- `waves`: `wave(atSecond, [[enemyId, weight]], spawnInterval, batchSize, minAlive)`
- `events`: any order, timed on the 15-minute clock (Quick mode compresses it):
  - `{ at: 60, type: 'elite', enemy, hpMult?, count? }`: drops a chest
  - `{ at: 180, type: 'miniboss', enemy, hpMult? }`: drops a chest
  - `{ at: 90, type: 'swarm', enemy, count }`: fast horizontal rush
  - `{ at: 150, type: 'ring', enemy, count }`: encircling trap
  - `{ at: 330, type: 'wall', enemy, count }`: walls closing in
  - `{ at: 8, type: 'message', text }`

## 7. Active abilities

### A hero special (`abilities.ts`)

Add to `ABILITIES`, then set `special: 'sand_burst'` on a hero. The button, cooldown ring, auto-cast and hero
card come for free.

```ts
{
  id: 'sand_burst',
  name: 'Sand Burst',
  nameAr: 'انفجار الرمل',
  description: 'Blasts foes away, stuns them for 1s and grants a short speed boost.',
  icon: AB_SLAM,                               // any sprite, about 11 × 10 px
  color: '#e8c698',
  cooldown: 10,
  auto: { range: 90, min: 6 },                 // auto-cast when 6 foes (or a boss) are within 90 px
  activate(api) {
    const { x, y } = api.player;
    const r = 90 * (1 + api.stats.area);
    api.sfx('slam');
    api.shake(6);
    shockwave(api, x, y, r, '#fff0c8', '#c8905a');
    for (const e of api.inRadius(x, y, r)) {
      api.damage(e, abilityPower(api, 25), { knockback: 300 });  // scales with level and damage
      api.stun(e, 1);
    }
    api.addBuff('sand_rush', 3, { moveSpeed: 0.3 }, '#e8c698');
  },
},
```

Useful GameAPI calls: `addBuff(id, seconds, stats, auraColor?)`, `during(seconds, (dt, k) => …)`,
`after(delay, fn)`, `dash`, `hop`, `spinHero`, `afterimage`, `gleam`, `guard` (invulnerable), `stun`, `slow`,
`mark` (weak point), `breakGuard`, `clearShotsNear`, `slowShots`, `pullGems`, `taunt`, and `wards`
(absorbed hits). `DASH` and `OVERDRIVE` at the top of the file hold the shared Dash and Petra Overdrive numbers.

### A tactical skill (`runAbilities.ts`)

Add to `RUN_ABILITIES`. It joins the level-up cards, HUD, Collection and Test Lab. `levels` holds the
**absolute** values of each level.

```ts
{
  id: 'thorn_ring',
  name: 'Thorn Ring',
  nameAr: 'طوق الشوك',
  description: 'Spikes erupt around you.',
  icon: RA_OASIS,
  color: '#a8f08a',
  levels: [
    { text: 'Every 9s', cooldown: 9, power: 20, radius: 50 },
    { text: 'Stronger', cooldown: 9, power: 32, radius: 55 },
    { text: 'Every 7s', cooldown: 7, power: 40, radius: 60 },
    { text: 'Stronger', cooldown: 7, power: 55, radius: 66 },
    { text: 'Every 5s', cooldown: 5, power: 70, radius: 74 },
  ],
  fire(a, api, s) {
    const { x, y } = api.player;
    const foes = api.inRadius(x, y, s.radius!);
    if (!foes.length) return false;            // nothing near: try again in half a second
    shockwave(api, x, y, s.radius!, '#d8ffc0', '#4a8a4a');
    for (const e of foes) api.damage(e, abilityPower(api, s.power!), { weapon: a, knockback: 80 });
  },
},
```

`weapon: a` credits the damage in the pause menu. Use `update(a, api, s, dt)` for something that runs
constantly. The number of slots is `MAX_RUN_ABILITIES` in `src/game/constants.ts`.

## 8. Pickups, props and PowerUps

- **Pickup** (`pickups.ts`): `{ id, name, sprite, magnetic?, glow?, sound?, collect: (api, value) => … }`.
  `CORE_PICKUPS` names the ones the engine drops itself (gem, gold, food, chest).
- **Prop** (`props.ts`): `{ id, name, sprite, hp, light?, drops: [{ pickup, weight, value? }] }`
- **PowerUp** (`powerups.ts`): `{ id, name, description, icon, maxLevel, cost, perLevel: { might: 0.05 } }`

Global tuning (XP curve, base speed, caps) lives in `src/game/constants.ts`.

---

## Build, offline and Android

```bash
npm run dev        # live editing
npm run build      # single self-contained dist/index.html (+ manifest, sw.js, icons)
```

The single-file Vite plugin already sets `base: './'`, so `dist/` works from any folder or WebView.
The service worker (`public/sw.js`) is cache-first; bump `CACHE` when you add static files.

**Android APK with Capacitor** (`capacitor.config.json` is included):

```bash
npm run build
npm install @capacitor/core @capacitor/android && npm install -D @capacitor/cli
npx cap add android
npx cap sync
npx cap open android     # Build > Build APK(s) in Android Studio
```

For a landscape-only APK add `android:screenOrientation="sensorLandscape"` to the activity in
`android/app/src/main/AndroidManifest.xml`.
