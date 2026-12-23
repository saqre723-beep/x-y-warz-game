# How to add content to X Y Word Z

Everything you play with is data in **`src/game/content/`**. Add one entry and the engine, level-up
cards, HUD, Collection, hero/stage screens and Test Lab pick it up automatically. No engine edits.

```
src/game/content/
  characters.ts   heroes (robe + shemagh)  shemagh.ts     shemagh drape styles and colors
  abilities.ts    active hero specials     runAbilities.ts tactical skills (Lv 1–5)
  weapons.ts      base weapons             evolutions.ts  recipes + evolved weapons
  passives.ts     passive items            behaviors.ts   reusable weapon attack patterns
  enemies.ts      enemies and bosses       enemyAI.ts     movement + attack patterns, beams
  stages.ts       stages, waves, events    tiles.ts       floors, decorations, rock walls, sky
  music.ts        Hijaz chiptune loops     art.ts         weapon icons + projectile sprites
  pickups.ts      ground items             props.ts       breakables + drop tables
  powerups.ts     permanent gold shop      index.ts       registry (warns about broken ids)
```

**Test it instantly:** Settings → turn on **Test Lab**. During a run tap the flask button to give any
weapon, passive, or tactical skill, reset cooldowns, fill Petra Overdrive, spawn chests or bosses,
add levels, skip time, or become invincible. A typo in an id prints a `[content]` warning in the console.

## Cartoon Vector Art (`src/game/art/cartoon.ts`)

All sprites use crisp **2D cel-shaded vector paths** with bold dark ink outlines (`INK = '#16101c'`) and
2–3 tone shading, automatically pre-rendered onto HD offscreen caches via `vSprite(w, h, draw, frames)`
for zero per-frame vector cost during 400+ enemy waves:

```ts
import { INK, cartoonEye, celEllipse, vSprite } from '../art/cartoon';

const SLIME_SPRITE = vSprite(15, 13, (g, frame) => {
  const squish = frame === 0 ? 0 : 1.0;
  celEllipse(g, 7.5, 8.0 + squish * 0.5, 5.8 + squish, 4.4 - squish * 0.6, '#5ce070', '#1d8a38', '#c8ffd4', 1.15, INK);
  cartoonEye(g, 5.8, 7.4, 0.9);
  cartoonEye(g, 9.4, 7.4, 0.9);
}, 2);  // 2 animation frames
```

Reusable helpers in `src/game/art/cartoon.ts`:
- `vSprite(w, h, draw, frames = 1, res = 4)` — pre-renders a vector sprite into HD offscreen canvases
- `celRoundRect(g, x, y, w, h, r, base, shadow?, hi?, lw?)` — rounded box with cel shadow & top sheen
- `celEllipse(g, cx, cy, rx, ry, base, shadow?, hi?, lw?)` — oval with curved shadow & specular highlight
- `inkFill(g, fill, lw?, ink?)` — fills and dark-strokes your custom `g.beginPath()` Bézier shape
- `drawFacetedGem`, `flameTongue`, `starPath`, `cartoonEye`

Avoid `ctx.shadowBlur` inside hot draw loops—use `drawGlow()` (`art/draw.ts`) or translucent layered
strokes instead. Characters and enemies should face **right** (flipped automatically). Petra floors are
deep twilight terracotta: use bright rim highlights and bold `#16101c` outlines, and give enemy shots hot
colors (orange / rose) so they never blend into cyan XP gems.

---

## 1. A new hero (`characters.ts`)

A hero is a cel-shaded **body** built with `cartoonBody()` plus a **shemagh**, **body proportions**,
optional **overlays** (glasses, swaying long hair, mustache/beard), a **starting weapon**, and an
**active Special Ability**. `drawHero()` and `drawShemagh()` in `src/game/sprites.ts` render smooth
Bézier cloth folds filled with a cached Jordanian checkered `CanvasPattern`, a glossy double-ring black
Agal, and velocity-swaying fringed tassels (`هدب`).

> Tip: To rename any hero (e.g., `Abd` / `Alawe`), simply edit their `name` and `nameAr` fields in
> `src/game/content/characters.ts`.

```ts
{
  id: 'nour', name: 'Nour', nameAr: 'نور', title: 'Star Guide',
  passiveName: 'Desert Fortune',
  description: 'Fortune favours her. +20% luck, +5% speed.',
  weapon: 'moon_shuriken',
  ability: 'salma_starburst',                  // id from src/game/content/abilities.ts
  bodyWidthScale: 0.96,                        // horizontal build (e.g. 0.72 tiny, 1.4 colossus)
  bodyHeightScale: 1.08,                       // vertical build (e.g. 0.76 tiny, 1.32 tall)
  hitboxScale: 0.95,                           // collision radius multiplier
  glasses: { frame: '#100e18', lens: '#24405c', glint: '#9ffcff' }, // optional glasses + lens glint
  longHair: { color: '#141018', highlight: '#453b60', length: 15, strands: 4 }, // optional swaying hair
  mustache: false,                             // true or '#hex'
  beard: false,                                // true or '#hex'
  bonuses: { luck: 0.2, moveSpeed: 0.05 },     // optional dynamicMods: (player) => StatMods
  unlock: { gold: 500, stat: 'kills', value: 2000, text: '500 dinars, or defeat 2000 foes' }, // omit = unlocked
  shemagh: { style: 'hood', trim: '#7fe9ff', skin: '#d9a07a' },
  body: cartoonBody({
    base: '#1f5a5a', hi: '#46a89e', shadow: '#123a40',
    trim: '#ffce54', belt: '#c91f2a', buckle: '#ffd34d', skin: '#d9a07a',
  }),
},
```

Milestone `stat` options: `kills, bestTime (s), bestLevel, bossKills, victories, chests, gold, runs, evolutions`.

### Body proportion & appearance flags

| Field | What it does | Default |
| --- | --- | --- |
| `bodyWidthScale` | scales torso/shoulders width (`0.72` slim → `1.4` colossus) | `1` |
| `bodyHeightScale` | scales height; tall-slim builds (`bh > bw + 0.15`) stretch legs/coat | `1` |
| `hitboxScale` | scales player collision radius (`0.7` tiny scout → `1.25` colossus) | `1` |
| `glasses` | `true` or `{ frame, lens, glint }` rectangular pixel glasses with animated gleam | off |
| `longHair` | `true` or `{ color, highlight, length, strands }` swaying hair strands under shemagh | off |
| `mustache`, `beard` | `true` or `'#hex'` facial hair overlays drawn on the face stencil | off |
| `dynamicMods` | `(player) => StatMods` evaluated live every frame (e.g. Hanbala's Berserker Grit) | none |

### Shemagh options

| Field | What it does | Default |
| --- | --- | --- |
| `style` | drape: `classic`, `hood`, `litham`, `wrapped`, `goggles`, `knotted`, `imperial` | required |
| `red`, `white` | the two weave colors | `#c91f2a` + `#e03131`, `#f4f1ea` |
| `agal` | the black double ring | `#151518` |
| `trim` | embroidery on styles that have it | gold |
| `goggles` | `{ frame, lens }` colors for the `goggles` style | brass / cyan |
| `tailLength` | multiplies the length of the trailing cloth | `1` |
| `headScale` | overrides the automatic head scale ratio | auto |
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
luck, growth, greed, revival, reroll, skip, banish, crit, burn`. Percent stats are fractions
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

## 7. Active Hero Special Abilities (`abilities.ts`)

Every hero triggers their `ability` via **Q / Space**, the bottom-right circular Special button, or **Auto-Cast**.
Add an entry to `ABILITIES` in `src/game/content/abilities.ts` and point any character's `ability` field to its `id`:

```ts
{
  id: 'solar_flare',
  name: 'Solar Flare',
  nameAr: 'وهج الشمس',
  description: 'Blinds nearby foes and boosts attack speed for 3s.',
  color: '#ffd34d',
  cooldown: 11,
  icon: { palette: { y: '#ffd34d', w: '#ffffff' }, frames: [['..y..', '.ywy.', 'ywwwy', '.ywy.', '..y..']] },
  shouldAutoCast: (api) => api.inRadius(api.player.x, api.player.y, 120).length > 0,
  activate(api) {
    api.sfx('nova');
    api.addBuff('solar', 3, { attackSpeed: 0.4 }, '#ffd34d');
    for (const e of api.inRadius(api.player.x, api.player.y, 100)) api.damage(e, 45 * (1 + api.stats.might), { knockback: 180 });
  },
},
```

Helpful `GameAPI` methods for abilities: `addBuff`, `callout`, `clearEnemyShotsIn`, `slowEnemyShots`,
`setInvuln`, `dashMove`, `leap`, `spinHero`, `glintGlasses`, `spawnDecoy`, `addShield`, `vacuumRadius`,
`reduceWeaponTimers`.

## 8. Tactical Run Abilities (`runAbilities.ts`)

Tactical skills appear during level-ups (Lv 1–5) and fill the 2 Tactical Skill slots beside Passives.
Add an entry to `RUN_ABILITIES` in `src/game/content/runAbilities.ts`:

```ts
{
  id: 'sand_spikes',
  name: 'Sand Spikes',
  nameAr: 'أشواك الرمل',
  description: 'Periodically erupts sandstone spikes under nearby foes.',
  color: '#ff9a5a',
  icon: { palette: { s: '#ff9a5a', w: '#ffe8c0' }, frames: [['..w..', '.sws.', '.sss.', 'sssss']] },
  levels: [
    { cooldown: 10, power: 40, radius: 45, text: 'Erupts spikes every 10s.' },
    { cooldown: 8.5, power: 55, radius: 55, text: 'Stronger spikes every 8.5s.' },
    { cooldown: 7, power: 75, radius: 65, text: 'Wide spikes every 7s.' },
    { cooldown: 5.5, power: 95, radius: 75, text: 'Rapid spikes every 5.5s.' },
    { cooldown: 4.5, power: 120, radius: 85, text: 'Relentless spikes every 4.5s.' },
  ],
  trigger(_inst, api, lvl) {
    const target = api.nearest(api.player.x, api.player.y, 1, 140)[0];
    if (!target) return;
    api.sfx('slam');
    api.particles(target.x, target.y, '#ff9a5a', 14, 80);
    for (const e of api.inRadius(target.x, target.y, lvl.radius ?? 50)) api.damage(e, lvl.power * (1 + api.stats.might));
  },
},
```

## 9. Pickups, props and PowerUps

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
