/**
 * Draws the world into a small "logical" canvas that CSS upscales with nearest-neighbour
 * filtering, giving crisp pixel art and very low fill-rate cost on phones.
 */
import type { Enemy, Projectile } from '../types';
import { drawGlow, pixelRing } from '../art/draw';
import { ctx2d, getSprite, makeCanvas } from '../art/sprites';
import { TAU, hash2, mulberry32 } from '../util';
import { CORE_PICKUPS } from '../content';
import { MARK_SPRITE } from '../content/art';
import { drawHero, heroMetrics } from '../sprites';
import type { Game } from './Game';

const GROUND_SIZE = 384;
const DECOR_CELL = 72;
const GHOST_SIZE = 88;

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
  /** CSS pixels per logical pixel. */
  cssScale = 1;

  constructor(canvas: HTMLCanvasElement, game: Game) {
    this.canvas = canvas;
    this.game = game;
    this.g = ctx2d(canvas);
    this.seed = [...game.stage.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 17) % 100000;
    this.ground = makeCanvas(GROUND_SIZE, GROUND_SIZE);
    game.stage.ground(ctx2d(this.ground), GROUND_SIZE, mulberry32(this.seed));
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
    const dpr = window.devicePixelRatio || 1;
    const zoom = Math.max(1, Math.round(Math.min(cssW * dpr, cssH * dpr) / 280));
    const W = Math.ceil((cssW * dpr) / zoom);
    const H = Math.ceil((cssH * dpr) / zoom);
    this.cssScale = zoom / dpr;
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
      this.buildVignette(W, H);
      this.buildMotes(W, H);
    }
    this.canvas.style.width = `${W * this.cssScale}px`;
    this.canvas.style.height = `${H * this.cssScale}px`;
    this.g.imageSmoothingEnabled = false;
    this.game.view.w = W;
    this.game.view.h = H;
  }

  private buildVignette(W: number, H: number) {
    this.vignette = makeCanvas(W, H);
    const v = ctx2d(this.vignette);
    const grad = v.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.56);
    grad.addColorStop(0, 'rgba(16,4,20,0)');
    grad.addColorStop(1, 'rgba(16,4,20,0.66)');
    v.fillStyle = grad;
    v.fillRect(0, 0, W, H);
  }

  private buildMotes(W: number, H: number) {
    const a = this.game.stage.ambient;
    this.motes = Array.from({ length: a.count }, () => {
      const color = a.colors[Math.floor(Math.random() * a.colors.length)];
      const base = { x: Math.random() * W, y: Math.random() * H, phase: Math.random() * TAU, color, size: Math.random() < 0.25 ? 2 : 1 };
      if (a.kind === 'ash') return { ...base, vx: 4 + Math.random() * 8, vy: 9 + Math.random() * 12 };
      if (a.kind === 'spark') return { ...base, vx: -5 + Math.random() * 10, vy: -(12 + Math.random() * 18) };
      return { ...base, vx: -8 + Math.random() * 16, vy: -8 + Math.random() * 16 };
    });
  }

  private onScreen(x: number, y: number, m: number) {
    return x > this.camX - m && x < this.camX + this.canvas.width + m && y > this.camY - m && y < this.camY + this.canvas.height + m;
  }

  render(dt: number) {
    const { g, game } = this;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const p = game.player;
    const settings = game.settings;
    const baseX = Math.round(p.x - W / 2);
    const baseY = Math.round(p.y - H / 2);
    let sx = 0;
    let sy = 0;
    if (settings.screenShake && game.shakePower > 0) {
      sx = Math.round((Math.random() * 2 - 1) * game.shakePower);
      sy = Math.round((Math.random() * 2 - 1) * game.shakePower);
    }
    this.camX = baseX + sx;
    this.camY = baseY + sy;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    const ox = -(((this.camX % GROUND_SIZE) + GROUND_SIZE) % GROUND_SIZE);
    const oy = -(((this.camY % GROUND_SIZE) + GROUND_SIZE) % GROUND_SIZE);
    for (let x = ox; x < W; x += GROUND_SIZE) for (let y = oy; y < H; y += GROUND_SIZE) g.drawImage(this.ground, x, y);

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

    g.setTransform(1, 0, 0, 1, 0, 0);
    if (game.stage.overlay) {
      game.stage.overlay(g, W, H, this.camX, this.camY, game.time);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    this.drawAmbient(dt, baseX, baseY);
    if (game.freezeTimer > 0) {
      g.fillStyle = 'rgba(100,185,255,0.12)';
      g.fillRect(0, 0, W, H);
    }
    if (game.abilities.overdriveActive) {
      // Warm rose-gold light, pulsing with the faster music.
      g.globalAlpha = 0.11 + Math.abs(Math.sin(game.time * 7)) * (settings.flashFx ? 0.06 : 0);
      g.fillStyle = '#ffa070';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
    g.drawImage(this.vignette, 0, 0);
    if (settings.flashFx && game.flashAlpha > 0.01) {
      g.globalAlpha = game.flashAlpha;
      g.fillStyle = game.flashColor;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
    this.drawIndicators();
    this.drawJoystick();
  }

  private worldTransform() {
    this.g.setTransform(1, 0, 0, 1, -this.camX, -this.camY);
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
    const x1 = Math.floor((this.camX + this.canvas.width) / DECOR_CELL) + 1;
    const y1 = Math.floor((this.camY + this.canvas.height) / DECOR_CELL) + 1;
    for (let cy = Math.floor(this.camY / DECOR_CELL) - 1; cy <= y1; cy++) {
      for (let cx = Math.floor(this.camX / DECOR_CELL) - 1; cx <= x1; cx++) {
        const h = hash2(cx, cy, this.seed);
        if (h > decorDensity) continue;
        let roll = hash2(cx, cy, this.seed + 1) * total;
        const d = decorations.find((dec) => (roll -= dec.weight) <= 0) ?? decorations[0];
        const x = cx * DECOR_CELL + 8 + Math.floor(hash2(cx, cy, this.seed + 2) * (DECOR_CELL - 16));
        let y = cy * DECOR_CELL + 8 + Math.floor(hash2(cx, cy, this.seed + 3) * (DECOR_CELL - 16));
        if (d.bob) y += Math.round(Math.sin(game.time * 2 + h * 40) * d.bob);
        const img = getSprite(d.sprite);
        g.globalAlpha = d.alpha ?? 1;
        if (d.spin) {
          g.save();
          g.translate(x, y);
          g.rotate(game.time * d.spin);
          g.drawImage(img.frames[0], -img.w / 2, -img.h / 2);
          g.restore();
        } else {
          g.drawImage(img.frames[0], Math.round(x - img.w / 2), Math.round(y - img.h / 2));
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
      if (def.glow) this.glow(pk.x, y, def.glow, def.id === CORE_PICKUPS.chest ? 24 : 12, 0.75 + Math.sin(pk.t * 5) * 0.25);
      g.drawImage(img.frames[0], Math.round(pk.x - img.w / 2), Math.round(y - img.h / 2));
    }
  }

  private drawProps() {
    const { g, game } = this;
    for (const prop of game.props) {
      if (!this.onScreen(prop.x, prop.y, 32)) continue;
      const def = prop.def;
      const img = getSprite(def.sprite, prop.flash > 0 ? '#ffffff' : undefined);
      const frame = Math.floor(game.time * 7 + prop.uid) % img.frames.length;
      if (def.light) this.glow(prop.x, prop.y - 4, def.light, 28, 0.5 + Math.sin(game.time * 9 + prop.uid) * 0.12);
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.fillRect(Math.round(prop.x - img.w / 2 + 1), Math.round(prop.y + img.h / 2 - 2), img.w - 2, 2);
      g.drawImage(img.frames[frame], Math.round(prop.x - img.w / 2), Math.round(prop.y - img.h / 2));
    }
  }

  private drawActors() {
    const vis = this.visible;
    vis.length = 0;
    for (const e of this.game.enemies) if (e.active && this.onScreen(e.x, e.y, e.radius * 2 + 16)) vis.push(e);
    vis.sort((a, b) => a.y - b.y);
    // All shadows in one pass (single fill style) keeps large hordes cheap.
    const g = this.g;
    g.fillStyle = 'rgba(0,0,0,0.38)';
    for (const e of vis) {
      const size = getSprite(e.def.sprite);
      const w = size.w * e.scale;
      g.fillRect(Math.round(e.x - w * 0.3), Math.round(e.y + (size.h * e.scale) / 2 - 2 + (e.def.flying ? 3 : 0)), Math.round(w * 0.6), 2);
    }
    for (const e of vis) this.drawEnemy(e);
    this.drawStatus(vis);
    this.drawGhosts();
    // The hero always draws on top so the shemagh stays visible inside a swarm.
    this.drawPlayer();
  }

  private drawEnemy(e: Enemy) {
    const { g, game } = this;
    const def = e.def;
    const flash = e.flash > 0 && game.settings.flashFx;
    const img = getSprite(def.sprite, flash ? '#ffffff' : e.freeze > 0 ? 'rgba(130,205,255,0.72)' : undefined);
    const frameTime = def.flying ? 0.13 : 0.24;
    const frame = e.freeze > 0 ? 0 : Math.floor((e.age + e.uid * 0.137) / frameTime) % img.frames.length;
    const src = e.facing < 0 ? img.flipped[frame] : img.frames[frame];
    let bob = 0;
    if (e.freeze <= 0) {
      if (def.flying) bob = Math.sin(e.age * 7 + e.uid) * 1.5 - 2;
      else if (img.frames.length === 1) bob = -Math.abs(Math.sin(e.age * 6 + e.uid));
    }
    const w = Math.round(img.w * e.scale);
    const h = Math.round(img.h * e.scale);
    if (e.elite) this.glow(e.x, e.y, '#ffd34d', w * 0.8, 0.8);
    else if (e.boss) this.glow(e.x, e.y, def.color, w * 0.75, 0.55);
    if (e.scale === 1) g.drawImage(src, Math.round(e.x - w / 2), Math.round(e.y - h / 2 + bob));
    else g.drawImage(src, Math.round(e.x - w / 2), Math.round(e.y - h / 2 + bob), w, h);
    if ((e.elite || e.boss) && e.hp < e.maxHp) {
      const bw = Math.min(30, w);
      g.fillStyle = '#10040a';
      g.fillRect(Math.round(e.x - bw / 2) - 1, Math.round(e.y - h / 2) - 5, bw + 2, 4);
      g.fillStyle = e.elite ? '#ffd34d' : '#ff3b5c';
      g.fillRect(Math.round(e.x - bw / 2), Math.round(e.y - h / 2) - 4, Math.ceil(bw * Math.max(0, e.hp / e.maxHp)), 2);
    }
  }

  private marks = new Map<number, HTMLCanvasElement>();

  /** Lock-on brackets pre-scaled per enemy size, so marking a whole horde stays cheap. */
  private markImage(size: number): HTMLCanvasElement {
    let c = this.marks.get(size);
    if (!c) {
      c = makeCanvas(size, size);
      ctx2d(c).drawImage(getSprite(MARK_SPRITE).frames[0], 0, 0, size, size);
      this.marks.set(size, c);
    }
    return c;
  }

  /** Lock-on brackets and stun stars. */
  private drawStatus(vis: Enemy[]) {
    const { g, game } = this;
    const pulse = Math.floor(game.time * 6) % 2;
    for (const e of vis) {
      if (e.mark > 0) {
        const s = Math.max(15, Math.round(e.radius * 2.6)) + pulse * 2;
        g.drawImage(this.markImage(s), Math.round(e.x - s / 2), Math.round(e.y - s / 2));
      }
      if (e.stun > 0) {
        g.fillStyle = '#ffe95a';
        for (let i = 0; i < 3; i++) {
          const a = game.time * 7 + (i / 3) * TAU;
          g.fillRect(Math.round(e.x + Math.cos(a) * (e.radius + 1)) - 1, Math.round(e.y - e.radius * 1.5 + Math.sin(a) * 2) - 1, 2, 2);
        }
      }
    }
  }

  /** Each silhouette is painted once onto its own small canvas, then only blitted. */
  private drawGhosts() {
    const { g, game } = this;
    for (const gh of game.ghosts) {
      if (gh.t <= 0) continue;
      gh.img ??= makeCanvas(GHOST_SIZE, GHOST_SIZE);
      if (gh.fresh) {
        gh.fresh = false;
        const c = ctx2d(gh.img);
        c.clearRect(0, 0, GHOST_SIZE, GHOST_SIZE);
        const pose = { facing: gh.facing, frame: gh.frame, time: game.time, windX: game.player.windX, windY: game.player.windY, hairX: game.player.hairX, hairY: game.player.hairY };
        drawHero(c, game.character, GHOST_SIZE / 2, GHOST_SIZE / 2, pose, { tint: gh.color, outline: gh.color });
      }
      g.globalAlpha = Math.max(0, gh.t / 0.28) * 0.55;
      g.drawImage(gh.img, Math.round(gh.x) - GHOST_SIZE / 2, Math.round(gh.y) - GHOST_SIZE / 2);
    }
    g.globalAlpha = 1;
  }

  /** Rising embers and a pulsing ring for the newest colored buff. */
  private drawAura(m: { w: number; h: number }) {
    const { g, game } = this;
    const buff = [...game.buffs].reverse().find((b) => b.color);
    if (!buff) return;
    const p = game.player;
    const color = buff.color!;
    const fade = Math.min(1, buff.left * 2);
    this.glow(p.x, p.y, color, 34 + Math.sin(game.time * 10) * 4, 0.9 * fade);
    const feet = p.y + m.h / 2 - 2;
    g.globalAlpha = 0.8 * fade;
    for (let i = 0; i < 12; i++) {
      const k = (game.time * 1.6 + i * 0.283) % 1;
      const x = p.x + Math.sin(i * 2.1 + game.time * 2) * (m.w * 0.62) * (1 - k * 0.4);
      g.fillStyle = i % 3 ? color : '#fff6d0';
      const size = k < 0.5 ? 2 : 1;
      g.fillRect(Math.round(x), Math.round(feet - k * (m.h + 6)), size, size + 1);
    }
    pixelRing(g, p.x, feet, m.w * 0.75 + Math.sin(game.time * 8) * 1.5, color, 1, 3, game.time * 3);
    g.globalAlpha = 1;
  }

  private drawPlayer() {
    const { g, game } = this;
    const p = game.player;
    const m = heroMetrics(game.character);
    if (p.iframes > 0.4 && Math.floor(game.time * 14) % 2 === 0) return;
    this.glow(p.x, p.y, '#c86a3a', 52, 0.3);
    this.drawAura(m);
    const tint = p.hurt > 0 && game.settings.flashFx ? 'rgba(255,60,80,0.75)' : undefined;
    const frame = p.moving ? Math.floor(p.anim / 0.13) % 2 : 0;
    const hop = p.hop ? Math.sin((p.hop.t / p.hop.seconds) * Math.PI) * p.hop.height : 0;
    const shadow = m.w * (0.78 - hop * 0.01);
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(Math.round(p.x - shadow / 2), Math.round(p.y + m.h / 2 - 1), Math.round(shadow), 2);
    g.globalAlpha = game.dyingAlpha;
    const pose = {
      facing: p.facing, frame, time: game.time, windX: p.windX, windY: p.windY - (hop > 0 ? 0.5 : 0), hairX: p.hairX, hairY: p.hairY, gleam: p.gleam,
    };
    drawHero(g, game.character, p.x, p.y - hop - (frame === 1 ? 1 : 0), pose, { tint });
    if (p.gleam > 0 && game.character.glasses) this.glow(p.x + p.facing * 2, p.y - m.h * 0.15, '#bffbff', 22, Math.min(1, p.gleam * 1.5));
    g.globalAlpha = 1;
    // Shield Ward plates orbit the hero, one per absorbed hit.
    for (let i = 0; i < game.wards; i++) {
      const a = game.time * 2.4 + (i / game.wards) * TAU;
      const x = Math.round(p.x + Math.cos(a) * (m.w * 0.75 + 6));
      const y = Math.round(p.y + Math.sin(a) * (m.h * 0.35 + 4));
      this.glow(x, y, '#ffce54', 10, 0.8);
      g.fillStyle = '#3a1810';
      g.fillRect(x - 3, y - 4, 6, 8);
      g.fillStyle = '#ffce54';
      g.fillRect(x - 2, y - 3, 4, 5);
      g.fillRect(x - 1, y + 2, 2, 1);
      g.fillStyle = '#7fe9ff';
      g.fillRect(x - 1, y - 2, 2, 2);
    }
  }

  private drawPlayerBar() {
    const { g, game } = this;
    const p = game.player;
    const w = 18;
    const x = Math.round(p.x - w / 2);
    const y = Math.round(p.y + heroMetrics(game.character).h / 2 + 3);
    const ratio = Math.max(0, p.hp / p.maxHp);
    g.fillStyle = '#05020a';
    g.fillRect(x - 1, y - 1, w + 2, 4);
    g.fillStyle = '#4a0f1a';
    g.fillRect(x, y, w, 2);
    g.fillStyle = ratio > 0.35 ? '#ff3b5c' : '#ff9a2a';
    g.fillRect(x, y, Math.ceil(w * ratio), 2);
  }

  private drawProjectile(p: Projectile) {
    const { g, game } = this;
    const reach = Math.max(p.radius, p.boxW / 2) + 32;
    if (!this.onScreen(p.x, p.y, reach)) return;
    if (p.glow) this.glow(p.x, p.y, p.glow, p.ground ? p.radius * 1.5 : Math.max(10, p.radius * 2.2), p.ground ? 0.6 : 0.8);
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
    if (p.angle) {
      const c = Math.cos(p.angle) * s;
      const n = Math.sin(p.angle) * s;
      g.setTransform(c, n, -n, c, Math.round(p.x) - this.camX, Math.round(p.y) - this.camY);
      g.drawImage(frame, -img.w / 2, -img.h / 2);
      this.worldTransform();
    } else {
      g.drawImage(frame, Math.round(p.x - (img.w * s) / 2), Math.round(p.y - (img.h * s) / 2), Math.round(img.w * s), Math.round(img.h * s));
    }
  }

  private drawShots() {
    const { g, game } = this;
    for (const s of game.shots) {
      if (!this.onScreen(s.x, s.y, 8)) continue;
      this.glow(s.x, s.y, s.color, s.radius * 3, 0.9);
      const r = s.radius;
      const x = Math.round(s.x);
      const y = Math.round(s.y);
      g.fillStyle = '#14061c';
      g.fillRect(x - r - 1, y - r, r * 2 + 2, r * 2);
      g.fillRect(x - r, y - r - 1, r * 2, r * 2 + 2);
      g.fillStyle = s.color;
      g.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2);
      g.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2);
      g.fillStyle = '#ffffff';
      g.fillRect(x - 1, y - 1, 2, 2);
      // Flickering halo marks hostile orbs apart from coins and gems.
      if (Math.sin(game.time * 18 + x * 0.3) > 0) pixelRing(g, x, y, r + 3, s.color, 1, 2);
    }
  }

  /** Telegraph: thin flickering line. Firing: colored beam with a white core. */
  private drawBeams() {
    const { g, game } = this;
    for (const b of game.beams) {
      const { x, y } = b.owner;
      const c = Math.cos(b.angle);
      const s = Math.sin(b.angle);
      g.setTransform(c, s, -s, c, Math.round(x) - this.camX, Math.round(y) - this.camY);
      if (b.age < b.windup) {
        g.globalAlpha = 0.35 + 0.4 * (b.age / b.windup);
        g.fillStyle = b.color;
        const offset = Math.floor(game.time * 40) % 8;
        for (let d = 12 + offset; d < b.length; d += 8) g.fillRect(d, -1, 4, 2);
      } else {
        const left = b.windup + b.duration - b.age;
        const w = Math.max(1, Math.round(b.width * Math.min(1, left * 6, (b.age - b.windup) * 10)));
        g.globalAlpha = 0.28;
        g.fillStyle = b.color;
        g.fillRect(8, -w, b.length, w * 2);
        g.globalAlpha = 1;
        g.fillRect(8, -Math.ceil(w / 2), b.length, w);
        g.fillStyle = '#ffffff';
        g.fillRect(8, -Math.max(1, Math.round(w / 5)), b.length, Math.max(1, Math.round(w / 5)) * 2);
      }
      g.globalAlpha = 1;
    }
    this.worldTransform();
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
    const W = this.canvas.width;
    const H = this.canvas.height;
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
      g.globalAlpha = kind === 'ash' ? 0.45 : 0.35 + 0.55 * Math.abs(Math.sin(time * 3 + m.phase));
      g.fillStyle = m.color;
      g.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
      if (kind === 'mote' && m.size === 2) {
        g.globalAlpha *= 0.35;
        g.fillRect(Math.round(m.x) - 1, Math.round(m.y) - 1, 4, 4);
      }
    }
    g.globalAlpha = 1;
  }

  /** Arrows pointing toward off-screen chests and bosses. */
  private drawIndicators() {
    const { game } = this;
    for (const pk of game.pickups) if (pk.active && pk.def.id === CORE_PICKUPS.chest) this.arrow(pk.x, pk.y, '#ffd34d');
    for (const e of game.enemies) if (e.active && (e.boss || (e.elite && e.chest))) this.arrow(e.x, e.y, e.boss ? '#ff3b5c' : '#ffb13d');
  }

  private arrow(wx: number, wy: number, color: string) {
    const { g } = this;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const sx = wx - this.camX;
    const sy = wy - this.camY;
    if (sx >= 0 && sx <= W && sy >= 0 && sy <= H) return;
    const a = Math.atan2(sy - H / 2, sx - W / 2);
    const t = Math.min((W / 2 - 10) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - 10) / Math.abs(Math.sin(a) || 1e-6));
    const x = W / 2 + Math.cos(a) * t;
    const y = H / 2 + Math.sin(a) * t;
    const tri = (size: number, fill: string) => {
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * size, y + Math.sin(a) * size);
      g.lineTo(x + Math.cos(a + 2.4) * size, y + Math.sin(a + 2.4) * size);
      g.lineTo(x + Math.cos(a - 2.4) * size, y + Math.sin(a - 2.4) * size);
      g.closePath();
      g.fill();
    };
    tri(8, '#10040c');
    tri(5, color);
  }

  private drawJoystick() {
    const { g, game } = this;
    const j = game.input.joystick;
    if (!j.active || !game.settings.showJoystick) return;
    const k = this.cssScale;
    const ox = j.ox / k;
    const oy = j.oy / k;
    const r = j.radius / k;
    g.globalAlpha = 0.55;
    pixelRing(g, ox, oy, r, '#ffd9a8', 2);
    g.globalAlpha = 0.18;
    g.fillStyle = '#ffd9a8';
    g.beginPath();
    g.arc(ox, oy, r, 0, TAU);
    g.fill();
    const dx = (j.x - j.ox) / k;
    const dy = (j.y - j.oy) / k;
    const len = Math.hypot(dx, dy);
    const cl = len > r ? r / len : 1;
    const kx = Math.round(ox + dx * cl);
    const ky = Math.round(oy + dy * cl);
    const kr = Math.max(4, Math.round(r * 0.38));
    g.globalAlpha = 0.75;
    g.fillStyle = '#fff0da';
    g.beginPath();
    g.arc(kx, ky, kr, 0, TAU);
    g.fill();
    pixelRing(g, kx, ky, kr, '#6a3230', 2);
    g.globalAlpha = 1;
  }
}
