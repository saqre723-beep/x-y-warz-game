/**
 * Smooth HD 2D Cel-Shaded Cartoon Renderer.
 *
 * Uses native device resolution (clamped DPR <= 2) with high-quality image smoothing while keeping
 * the exact same logical world coordinate space (~280 world units tall) so physics, hitboxes,
 * movement speeds, and camera framing remain 100% identical!
 *
 * Performance: NO ctx.shadowBlur in hot loops; ground tiles and sprites are pre-rendered to
 * offscreen HD caches so 400+ enemy waves run smoothly on mobile phones.
 */
import type { Enemy, Projectile } from '../types';
import { INK } from '../art/cartoon';
import { drawGlow, pixelRing } from '../art/draw';
import { ctx2d, getSprite, makeCanvas } from '../art/sprites';
import { CORE_PICKUPS } from '../content';
import { HERO_H, drawHero, heroMetrics } from '../sprites';
import { TAU, hash2, mulberry32 } from '../util';
import type { Game } from './Game';

const GROUND_SIZE = 384;
const GROUND_RES = 2;
const DECOR_CELL = 72;

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
  size: number;
}

export class Renderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly game: Game;
  private readonly g: CanvasRenderingContext2D;
  private readonly ground: HTMLCanvasElement;
  private vignette: HTMLCanvasElement = makeCanvas(1, 1);
  private motes: Mote[] = [];
  private visible: Enemy[] = [];
  private camX = 0;
  private camY = 0;
  private lastBaseX = 0;
  private lastBaseY = 0;
  private readonly seed: number;
  private observer: ResizeObserver | null = null;
  private readonly onResize = () => this.resize();

  /** Logical world viewport dimensions. */
  private viewW = 480;
  private viewH = 280;
  /** Backing canvas pixels per logical world unit. */
  private worldScale = 2;
  /** CSS pixels per logical world unit (used to map pointer joystick coords cleanly). */
  cssScale = 1;

  constructor(canvas: HTMLCanvasElement, game: Game) {
    this.canvas = canvas;
    this.game = game;
    this.g = ctx2d(canvas);
    this.seed = [...game.stage.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 17) % 100000;

    // Pre-render the stage's seamless carved sandstone floor once onto an HD offscreen canvas!
    this.ground = makeCanvas(GROUND_SIZE * GROUND_RES, GROUND_SIZE * GROUND_RES);
    const gg = ctx2d(this.ground);
    gg.scale(GROUND_RES, GROUND_RES);
    game.stage.ground(gg, GROUND_SIZE, mulberry32(this.seed));

    this.resize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      this.observer = new ResizeObserver(this.onResize);
      this.observer.observe(canvas.parentElement);
    }
  }

  destroy() {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    this.observer?.disconnect();
  }

  resize() {
    const parent = this.canvas.parentElement;
    const cssW = parent?.clientWidth || window.innerWidth;
    const cssH = parent?.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(cssW * dpr));
    const ch = Math.max(1, Math.round(cssH * dpr));

    this.worldScale = Math.max(1, Math.min(cw, ch) / 280);
    this.viewW = cw / this.worldScale;
    this.viewH = ch / this.worldScale;
    this.cssScale = this.worldScale / dpr;

    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
      this.buildVignette(256, 144);
      this.buildMotes(this.viewW, this.viewH);
    }
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.g.imageSmoothingEnabled = true;
    this.g.imageSmoothingQuality = 'high';
    this.game.view.w = this.viewW;
    this.game.view.h = this.viewH;
  }

  private buildVignette(W: number, H: number) {
    this.vignette = makeCanvas(W, H);
    const v = ctx2d(this.vignette);
    const grad = v.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.hypot(W, H) * 0.56);
    grad.addColorStop(0, 'rgba(18, 4, 22, 0)');
    grad.addColorStop(1, 'rgba(18, 4, 22, 0.62)');
    v.fillStyle = grad;
    v.fillRect(0, 0, W, H);
  }

  private buildMotes(W: number, H: number) {
    const a = this.game.stage.ambient;
    this.motes = Array.from({ length: a.count }, () => {
      const color = a.colors[Math.floor(Math.random() * a.colors.length)];
      const base = {
        x: Math.random() * W,
        y: Math.random() * H,
        phase: Math.random() * TAU,
        color,
        size: 0.9 + Math.random() * 1.1,
      };
      if (a.kind === 'ash') return { ...base, vx: 4 + Math.random() * 8, vy: 9 + Math.random() * 12 };
      if (a.kind === 'spark') return { ...base, vx: -5 + Math.random() * 10, vy: -(12 + Math.random() * 18) };
      return { ...base, vx: -8 + Math.random() * 16, vy: -8 + Math.random() * 16 };
    });
  }

  private onScreen(x: number, y: number, m: number) {
    return x > this.camX - m && x < this.camX + this.viewW + m && y > this.camY - m && y < this.camY + this.viewH + m;
  }

  private screenTransform() {
    this.g.setTransform(this.worldScale, 0, 0, this.worldScale, 0, 0);
  }

  private worldTransform() {
    this.g.setTransform(this.worldScale, 0, 0, this.worldScale, -this.camX * this.worldScale, -this.camY * this.worldScale);
  }

  render(dt: number) {
    const { g, game } = this;
    const W = this.viewW;
    const H = this.viewH;
    const p = game.player;
    const settings = game.settings;
    const baseX = p.x - W / 2;
    const baseY = p.y - H / 2;
    let sx = 0;
    let sy = 0;
    if (settings.screenShake && game.shakePower > 0) {
      sx = (Math.random() * 2 - 1) * game.shakePower;
      sy = (Math.random() * 2 - 1) * game.shakePower;
    }
    this.camX = baseX + sx;
    this.camY = baseY + sy;

    // 1. Tiled HD carved Petra sandstone floor (fast aligned blit)
    this.screenTransform();
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    const ox = -(((Math.round(this.camX) % GROUND_SIZE) + GROUND_SIZE) % GROUND_SIZE);
    const oy = -(((Math.round(this.camY) % GROUND_SIZE) + GROUND_SIZE) % GROUND_SIZE);
    for (let x = ox; x < W + 2; x += GROUND_SIZE) {
      for (let y = oy; y < H + 2; y += GROUND_SIZE) {
        g.drawImage(this.ground, x, y, GROUND_SIZE, GROUND_SIZE);
      }
    }

    // 2. World-space entities
    this.worldTransform();
    this.drawDecor();
    for (const pr of game.projectiles) if (pr.active && pr.ground) this.drawProjectile(pr);
    this.drawEffects(true);
    this.drawPickups();
    this.drawProps();
    this.drawActors();
    for (const pr of game.projectiles) if (pr.active && !pr.ground) this.drawProjectile(pr);
    this.drawShots();
    this.drawBeams();
    game.particleSys.draw(g);
    this.drawEffects(false);
    this.drawPlayerBar();
    if (settings.damageNumbers) game.numbers.draw(g);

    // 3. Screen-space canyon walls / night sky, ambient dust motes, lighting & joystick
    this.screenTransform();
    if (game.stage.overlay) {
      game.stage.overlay(g, W, H, this.camX, this.camY, game.time);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    this.drawAmbient(dt, baseX, baseY);
    if (game.freezeTimer > 0) {
      g.fillStyle = 'rgba(100,195,255,0.12)';
      g.fillRect(0, 0, W, H);
    }
    if (game.overdriveTimer > 0 && settings.flashFx) {
      g.fillStyle = `rgba(255, 180, 75, ${0.09 + Math.sin(game.time * 12) * 0.03})`;
      g.fillRect(0, 0, W, H);
    }
    g.drawImage(this.vignette, 0, 0, W, H);
    if (settings.flashFx && game.flashAlpha > 0.01) {
      g.globalAlpha = game.flashAlpha;
      g.fillStyle = game.flashColor;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
    this.drawIndicators();
    this.drawJoystick();
  }

  private glow(x: number, y: number, color: string, radius: number, alpha: number) {
    if (!this.game.settings.flashFx) return;
    this.g.globalCompositeOperation = 'lighter';
    drawGlow(this.g, x, y, color, radius, alpha);
    this.g.globalCompositeOperation = 'source-over';
  }

  private drawDecor() {
    const { g, game } = this;
    const { decorations, decorDensity } = game.stage;
    const total = decorations.reduce((a, d) => a + d.weight, 0);
    const x1 = Math.floor((this.camX + this.viewW) / DECOR_CELL) + 1;
    const y1 = Math.floor((this.camY + this.viewH) / DECOR_CELL) + 1;
    for (let cy = Math.floor(this.camY / DECOR_CELL) - 1; cy <= y1; cy++) {
      for (let cx = Math.floor(this.camX / DECOR_CELL) - 1; cx <= x1; cx++) {
        const h = hash2(cx, cy, this.seed);
        if (h > decorDensity) continue;
        let roll = hash2(cx, cy, this.seed + 1) * total;
        const d = decorations.find((dec) => (roll -= dec.weight) <= 0) ?? decorations[0];
        const x = cx * DECOR_CELL + 8 + hash2(cx, cy, this.seed + 2) * (DECOR_CELL - 16);
        let y = cy * DECOR_CELL + 8 + hash2(cx, cy, this.seed + 3) * (DECOR_CELL - 16);
        if (d.bob) y += Math.sin(game.time * 2 + h * 40) * d.bob;
        const img = getSprite(d.sprite);
        g.globalAlpha = d.alpha ?? 1;
        if (d.spin) {
          g.save();
          g.translate(x, y);
          g.rotate(game.time * d.spin);
          g.drawImage(img.frames[0], -img.w / 2, -img.h / 2, img.w, img.h);
          g.restore();
        } else {
          g.drawImage(img.frames[0], x - img.w / 2, y - img.h / 2, img.w, img.h);
        }
      }
    }
    g.globalAlpha = 1;
  }

  private drawPickups() {
    const { g, game } = this;
    for (const pk of game.pickups) {
      if (!pk.active || !this.onScreen(pk.x, pk.y, 20)) continue;
      const def = pk.def;
      const img = getSprite(def.spriteFor ? def.spriteFor(pk.value) : def.sprite);
      const y = def.magnetic ? pk.y : pk.y + Math.sin(pk.t * 4) * 1.5;
      if (def.glow) this.glow(pk.x, y, def.glow, def.id === CORE_PICKUPS.chest ? 26 : 14, 0.72 + Math.sin(pk.t * 5) * 0.22);
      g.drawImage(img.frames[0], pk.x - img.w / 2, y - img.h / 2, img.w, img.h);
    }
  }

  private drawProps() {
    const { g, game } = this;
    for (const prop of game.props) {
      if (!this.onScreen(prop.x, prop.y, 32)) continue;
      const def = prop.def;
      const img = getSprite(def.sprite, prop.flash > 0 ? '#ffffff' : undefined);
      const frame = Math.floor(game.time * 7 + prop.uid) % img.frames.length;
      if (def.light) this.glow(prop.x, prop.y - 4, def.light, 32, 0.52 + Math.sin(game.time * 9 + prop.uid) * 0.12);
      g.fillStyle = 'rgba(10, 4, 14, 0.36)';
      g.beginPath();
      g.ellipse(prop.x, prop.y + img.h / 2 - 1.5, img.w * 0.42, 2.2, 0, 0, TAU);
      g.fill();
      g.drawImage(img.frames[frame], prop.x - img.w / 2, prop.y - img.h / 2, img.w, img.h);
    }
  }

  private drawActors() {
    const vis = this.visible;
    vis.length = 0;
    for (const e of this.game.enemies) if (e.active && this.onScreen(e.x, e.y, e.radius * 2 + 16)) vis.push(e);
    vis.sort((a, b) => a.y - b.y);
    // Batch smooth oval ground shadows in one pass for 400+ enemy speed
    const g = this.g;
    g.fillStyle = 'rgba(10, 4, 14, 0.34)';
    g.beginPath();
    for (const e of vis) {
      const size = getSprite(e.def.sprite);
      const rx = size.w * e.scale * 0.35;
      const sy = e.y + (size.h * e.scale) / 2 - 1.5 + (e.def.flying ? 3 : 0);
      g.moveTo(e.x + rx, sy);
      g.ellipse(e.x, sy, rx, Math.max(1.8, rx * 0.34), 0, 0, TAU);
    }
    g.fill();

    this.drawDecoys();
    for (const e of vis) this.drawEnemy(e);
    this.drawAfterimages();
    this.drawPlayer();
  }

  private drawDecoys() {
    const { g, game } = this;
    for (const d of game.decoys) {
      if (!this.onScreen(d.x, d.y, 40)) continue;
      const urgent = d.life < 0.85 && Math.floor(game.time * 18) % 2 === 0;
      const tint = urgent ? 'rgba(255,140,80,0.85)' : 'rgba(110,245,255,0.68)';
      pixelRing(g, d.x, d.y + 4, 13 + Math.sin(game.time * 8) * 2, urgent ? '#ff5a3a' : '#7dfcff', 1.6, 2, game.time * 3);
      this.glow(d.x, d.y, urgent ? '#ff6a2a' : '#5ff2ff', 24, 0.55);
      drawHero(
        g,
        game.character,
        d.x,
        d.y + Math.sin(game.time * 7) * 1.2,
        { facing: 1, frame: 0, time: game.time, windX: -0.35, windY: 0 },
        { tint, alpha: 0.78 },
      );
    }
  }

  private drawAfterimages() {
    const { g, game } = this;
    for (const a of game.afterimages) {
      const k = a.life / a.maxLife;
      drawHero(
        g,
        game.character,
        a.x,
        a.y,
        { facing: a.facing, frame: 1, time: game.time, windX: -a.facing * 0.9, windY: 0, spin: a.spin, jumpY: a.jumpY },
        { tint: a.color, alpha: k * 0.45, noOutline: true },
      );
    }
  }

  private drawEnemy(e: Enemy) {
    const { g, game } = this;
    const def = e.def;
    const flash = e.flash > 0 && game.settings.flashFx;
    const img = getSprite(def.sprite, flash ? '#ffffff' : e.freeze > 0 ? 'rgba(125,210,255,0.72)' : undefined);
    const frameTime = def.flying ? 0.13 : 0.24;
    const frame = e.freeze > 0 ? 0 : Math.floor((e.age + e.uid * 0.137) / frameTime) % img.frames.length;
    const src = e.facing < 0 ? img.flipped[frame] : img.frames[frame];
    let bob = 0;
    if (e.freeze <= 0) {
      if (def.flying) bob = Math.sin(e.age * 7 + e.uid) * 1.5 - 2;
      else if (img.frames.length === 1) bob = -Math.abs(Math.sin(e.age * 6 + e.uid));
    }
    const w = img.w * e.scale;
    const h = img.h * e.scale;
    if (e.elite) this.glow(e.x, e.y, '#ffd34d', w * 0.85, 0.75);
    else if (e.boss) this.glow(e.x, e.y, def.color, w * 0.75, 0.55);
    g.drawImage(src, e.x - w / 2, e.y - h / 2 + bob, w, h);

    // Weak-point lock-on crosshair brackets (Abd's Tactical Scan: 1.75x damage)
    if (e.marked > 0) {
      const pad = Math.max(w, h) * 0.52 + 1.5;
      g.strokeStyle = Math.floor(game.time * 10) % 2 === 0 ? '#5ff2ff' : '#ffffff';
      g.lineWidth = 1.35;
      g.lineCap = 'round';
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        g.beginPath();
        g.moveTo(e.x + sx * (pad - 3.2), e.y + sy * pad);
        g.lineTo(e.x + sx * pad, e.y + sy * pad);
        g.lineTo(e.x + sx * pad, e.y + sy * (pad - 3.2));
        g.stroke();
      }
    }
    // Shield-broken spark indicator (Hanbala's Warcry: +35% damage)
    if (e.shattered > 0) {
      g.fillStyle = '#ff6a2a';
      g.beginPath();
      g.arc(e.x, e.y - h / 2 - 3, 2.5, 0, TAU);
      g.fill();
      g.fillStyle = '#ffd34d';
      g.beginPath();
      g.arc(e.x, e.y - h / 2 - 3, 1.3, 0, TAU);
      g.fill();
    }
    // Rounded mini-boss / elite HP bar
    if ((e.elite || e.boss) && e.hp < e.maxHp) {
      const bw = Math.min(34, w);
      g.fillStyle = INK;
      g.beginPath();
      g.roundRect(e.x - bw / 2 - 1, e.y - h / 2 - 6, bw + 2, 4.2, 2);
      g.fill();
      g.fillStyle = e.elite ? '#ffd34d' : '#ff3b5c';
      g.beginPath();
      g.roundRect(e.x - bw / 2, e.y - h / 2 - 5, Math.max(2, bw * Math.max(0, e.hp / e.maxHp)), 2.2, 1.1);
      g.fill();
    }
  }

  private drawPlayer() {
    const { g, game } = this;
    const p = game.player;
    const jumpY = game.heroJumpY();
    const spin = game.heroSpinAngle();
    if (p.iframes > 0.4 && jumpY <= 0 && spin === 0 && Math.floor(game.time * 14) % 2 === 0) return;

    const m = heroMetrics(game.character);
    const aura = game.activeAura;
    this.glow(p.x, p.y - jumpY, aura ?? '#c86a3a', aura ? 58 : 52, aura ? 0.55 : 0.28);
    if (aura) {
      g.globalAlpha = 0.72;
      pixelRing(g, p.x, p.y + 3, m.bodyW * 0.75 + 4 + Math.sin(game.time * 12) * 1.5, aura, 2.2, 3, game.time * 4);
      g.globalAlpha = 1;
    }

    const tint = p.hurt > 0 && game.settings.flashFx ? 'rgba(255,60,80,0.75)' : undefined;
    const frame = p.moving ? Math.floor(p.anim / 0.13) % 2 : 0;
    const shadowRx = Math.max(5.5, m.bodyW * 0.48 * (1 - Math.min(0.45, jumpY / 45)));
    g.fillStyle = 'rgba(10, 4, 14, 0.4)';
    g.beginPath();
    g.ellipse(p.x, p.y + HERO_H / 2 - 0.5, shadowRx, 2.4, 0, 0, TAU);
    g.fill();

    g.globalAlpha = game.dyingAlpha;
    const pose = {
      facing: p.facing,
      frame,
      time: game.time,
      windX: p.windX,
      windY: p.windY,
      glint: game.glintTimer,
      spin,
      jumpY,
    };
    drawHero(g, game.character, p.x, p.y - (frame === 1 && jumpY === 0 ? 1 : 0), pose, { tint });
    g.globalAlpha = 1;

    // Orbiting Nabataean Shield Ward orbs
    if (game.shieldCharges > 0) {
      const orbitR = Math.max(15.5, m.bodyW * 0.85);
      g.globalAlpha = 0.45;
      pixelRing(g, p.x, p.y - 1, orbitR, '#ffd34d', 1.3, 3, -game.time * 2);
      g.globalAlpha = 1;
      for (let i = 0; i < game.shieldCharges; i++) {
        const a = game.time * 3.4 + (i / game.shieldCharges) * TAU;
        const sx = p.x + Math.cos(a) * orbitR;
        const sy = p.y - 1 + Math.sin(a) * orbitR * 0.8;
        g.beginPath();
        g.arc(sx, sy, 3.2, 0, TAU);
        g.fillStyle = '#ffd34d';
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 1.0;
        g.stroke();
        g.fillStyle = '#9ffcff';
        g.beginPath();
        g.arc(sx - 0.5, sy - 0.5, 1.4, 0, TAU);
        g.fill();
      }
    }
  }

  private drawPlayerBar() {
    const { g, game } = this;
    const p = game.player;
    const w = 20;
    const x = p.x - w / 2;
    const y = p.y + 13.5;
    const ratio = Math.max(0, p.hp / p.maxHp);
    g.fillStyle = INK;
    g.beginPath();
    g.roundRect(x - 1.2, y - 1.2, w + 2.4, 4.8, 2.4);
    g.fill();
    g.fillStyle = '#4a101e';
    g.beginPath();
    g.roundRect(x, y, w, 2.4, 1.2);
    g.fill();
    g.fillStyle = ratio > 0.35 ? '#ff3f5e' : '#ff9a2a';
    g.beginPath();
    g.roundRect(x, y, Math.max(0, w * ratio), 2.4, 1.2);
    g.fill();
  }

  private drawProjectile(p: Projectile) {
    const { g, game } = this;
    const reach = Math.max(p.radius, p.boxW / 2) + 32;
    if (!this.onScreen(p.x, p.y, reach)) return;
    if (p.glow) this.glow(p.x, p.y, p.glow, p.ground ? p.radius * 1.5 : Math.max(11, p.radius * 2.2), p.ground ? 0.58 : 0.78);
    if (p.draw) {
      p.draw(p, g, game);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      return;
    }
    if (!p.sprite) return;
    const img = getSprite(p.sprite);
    const frame = img.frames[Math.floor(p.age * 10) % img.frames.length];
    const s = p.scale || 1;
    const dw = img.w * s;
    const dh = img.h * s;
    if (p.angle) {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.angle);
      g.drawImage(frame, -dw / 2, -dh / 2, dw, dh);
      g.restore();
    } else {
      g.drawImage(frame, p.x - dw / 2, p.y - dh / 2, dw, dh);
    }
  }

  private drawShots() {
    const { g, game } = this;
    for (const s of game.shots) {
      if (!this.onScreen(s.x, s.y, 10)) continue;
      this.glow(s.x, s.y, s.color, s.radius * 3.2, 0.85);
      const r = s.radius;
      // Smooth glossy cartoon energy orb with dark ink outline
      g.beginPath();
      g.arc(s.x, s.y, r + 0.5, 0, TAU);
      g.fillStyle = s.color;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 1.25;
      g.stroke();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(s.x - r * 0.25, s.y - r * 0.25, Math.max(0.9, r * 0.42), 0, TAU);
      g.fill();
      // Pulsing danger ring (cyan when slowed by Abd's Tactical Scan!)
      if (game.enemyShotSlowTimer > 0) pixelRing(g, s.x, s.y, r + 2.8, '#5ff2ff', 1.1, 2);
      else if (Math.sin(game.time * 18 + s.x * 0.3) > 0) pixelRing(g, s.x, s.y, r + 2.8, s.color, 1.0, 2);
    }
  }

  /** Telegraph: crisp dashed laser sight. Firing: smooth layered cel beam with bright core. */
  private drawBeams() {
    const { g, game } = this;
    for (const b of game.beams) {
      const { x, y } = b.owner;
      g.save();
      g.translate(x, y);
      g.rotate(b.angle);
      g.lineCap = 'round';
      if (b.age < b.windup) {
        g.globalAlpha = 0.4 + 0.45 * (b.age / b.windup);
        g.strokeStyle = b.color;
        g.lineWidth = 2.0;
        g.setLineDash([7, 6]);
        g.lineDashOffset = -game.time * 55;
        g.beginPath();
        g.moveTo(12, 0);
        g.lineTo(b.length, 0);
        g.stroke();
      } else {
        const left = b.windup + b.duration - b.age;
        const w = Math.max(1.5, b.width * Math.min(1, left * 6, (b.age - b.windup) * 10));
        // Translucent outer bloom
        g.globalAlpha = 0.32;
        g.strokeStyle = b.color;
        g.lineWidth = w * 2.1;
        g.beginPath();
        g.moveTo(8, 0);
        g.lineTo(b.length, 0);
        g.stroke();
        // Crisp dark ink border + vibrant beam body
        g.globalAlpha = 1;
        g.strokeStyle = INK;
        g.lineWidth = w + 2.2;
        g.stroke();
        g.strokeStyle = b.color;
        g.lineWidth = w;
        g.stroke();
        // Hot white center core
        g.strokeStyle = '#ffffff';
        g.lineWidth = Math.max(1.5, w * 0.42);
        g.stroke();
      }
      g.restore();
    }
  }

  private drawEffects(ground: boolean) {
    const { g, game } = this;
    for (const fx of game.effects) {
      if (!!fx.spec.ground !== ground) continue;
      fx.spec.draw(g, Math.min(1, fx.age / fx.spec.life));
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
  }

  private drawAmbient(dt: number, baseX: number, baseY: number) {
    const { g } = this;
    const W = this.viewW;
    const H = this.viewH;
    const dx = baseX - this.lastBaseX;
    const dy = baseY - this.lastBaseY;
    this.lastBaseX = baseX;
    this.lastBaseY = baseY;
    const kind = this.game.stage.ambient.kind;
    const time = this.game.time;
    for (const m of this.motes) {
      const sway = Math.sin(time * 1.7 + m.phase) * 6;
      m.x = (((m.x + (m.vx + sway) * dt - (Math.abs(dx) < W ? dx : 0)) % W) + W) % W;
      m.y = (((m.y + m.vy * dt - (Math.abs(dy) < H ? dy : 0)) % H) + H) % H;
      g.globalAlpha = kind === 'ash' ? 0.42 : 0.35 + 0.55 * Math.abs(Math.sin(time * 3 + m.phase));
      g.fillStyle = m.color;
      g.beginPath();
      g.arc(m.x, m.y, m.size, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  /** Smooth cartoon pointer triangles toward off-screen chests and bosses. */
  private drawIndicators() {
    const { game } = this;
    for (const pk of game.pickups) if (pk.active && pk.def.id === CORE_PICKUPS.chest) this.arrow(pk.x, pk.y, '#ffd34d');
    for (const e of game.enemies) if (e.active && (e.boss || (e.elite && e.chest))) this.arrow(e.x, e.y, e.boss ? '#ff3b5c' : '#ffb13d');
  }

  private arrow(wx: number, wy: number, color: string) {
    const { g } = this;
    const W = this.viewW;
    const H = this.viewH;
    const sx = wx - this.camX;
    const sy = wy - this.camY;
    if (sx >= 0 && sx <= W && sy >= 0 && sy <= H) return;
    const a = Math.atan2(sy - H / 2, sx - W / 2);
    const t = Math.min((W / 2 - 12) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - 12) / Math.abs(Math.sin(a) || 1e-6));
    const x = W / 2 + Math.cos(a) * t;
    const y = H / 2 + Math.sin(a) * t;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath();
    g.moveTo(7, 0);
    g.lineTo(-5, 5.5);
    g.lineTo(-3, 0);
    g.lineTo(-5, -5.5);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.lineJoin = 'round';
    g.stroke();
    g.restore();
  }

  /** Sleek smooth cartoon floating virtual joystick. */
  private drawJoystick() {
    const { g, game } = this;
    const j = game.input.joystick;
    if (!j.active || !game.settings.showJoystick) return;
    const k = this.cssScale;
    const ox = j.ox / k;
    const oy = j.oy / k;
    const r = j.radius / k;

    g.save();
    // Translucent outer ring base
    g.globalAlpha = 0.22;
    g.fillStyle = '#ffd9a8';
    g.beginPath();
    g.arc(ox, oy, r, 0, TAU);
    g.fill();

    g.globalAlpha = 0.72;
    g.strokeStyle = '#ffd9a8';
    g.lineWidth = 2.0;
    g.beginPath();
    g.arc(ox, oy, r, 0, TAU);
    g.stroke();

    // Clamped glossy thumb knob
    const dx = (j.x - j.ox) / k;
    const dy = (j.y - j.oy) / k;
    const len = Math.hypot(dx, dy);
    const cl = len > r ? r / len : 1;
    const kx = ox + dx * cl;
    const ky = oy + dy * cl;
    const kr = Math.max(5.5, r * 0.38);

    g.globalAlpha = 0.88;
    const knob = g.createRadialGradient(kx - kr * 0.3, ky - kr * 0.3, kr * 0.1, kx, ky, kr);
    knob.addColorStop(0, '#ffffff');
    knob.addColorStop(0.55, '#ffe8c2');
    knob.addColorStop(1, '#d9985a');
    g.fillStyle = knob;
    g.beginPath();
    g.arc(kx, ky, kr, 0, TAU);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.stroke();
    g.restore();
  }
}
