/**
 * Keyboard (WASD / arrows) plus a floating virtual joystick that appears wherever the screen is
 * touched, so the game can be played one-handed.
 */
import type { Settings } from '../meta/save';
import type { ActionId } from '../types';

export interface JoystickState {
  active: boolean;
  /** CSS px relative to the canvas. */
  ox: number;
  oy: number;
  x: number;
  y: number;
  radius: number;
}

const MOVE_KEYS: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

const ACTION_KEYS: Record<string, ActionId> = {
  KeyQ: 'special', Space: 'special', ShiftLeft: 'dash', ShiftRight: 'dash', KeyE: 'overdrive',
};

export class Input {
  readonly joystick: JoystickState = { active: false, ox: 0, oy: 0, x: 0, y: 0, radius: 44 };
  private jx = 0;
  private jy = 0;
  private keys = new Set<string>();
  private pointerId: number | null = null;
  private cleanup: (() => void)[] = [];
  private readonly el: HTMLElement;
  private readonly settings: () => Settings;

  constructor(el: HTMLElement, settings: () => Settings, onPauseKey: () => void, onAction: (a: ActionId) => void) {
    this.el = el;
    this.settings = settings;
    const on = <K extends keyof WindowEventMap>(
      target: Window | HTMLElement, type: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions,
    ) => {
      target.addEventListener(type, fn as EventListener, opts);
      this.cleanup.push(() => target.removeEventListener(type, fn as EventListener, opts));
    };

    on(window, 'keydown', (e) => {
      // Leave keys alone while a form control (e.g. Test Lab dropdowns) has focus.
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
      if (MOVE_KEYS[e.code]) {
        this.keys.add(e.code);
        if (e.code.startsWith('Arrow')) e.preventDefault();
      }
      const action = ACTION_KEYS[e.code];
      if (action) {
        if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) e.preventDefault();
        if (!e.repeat) onAction(action);
      }
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) onPauseKey();
    });
    on(window, 'keyup', (e) => this.keys.delete(e.code));
    on(window, 'blur', () => {
      this.keys.clear();
      this.reset();
    });
    on(el, 'pointerdown', (e) => this.down(e));
    on(el, 'pointermove', (e) => this.move(e));
    on(el, 'pointerup', (e) => this.up(e));
    on(el, 'pointercancel', (e) => this.up(e));
    on(el, 'lostpointercapture', (e) => this.up(e));
  }

  private local(e: PointerEvent) {
    const r = this.el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private down(e: PointerEvent) {
    if (this.pointerId !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    this.pointerId = e.pointerId;
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      // Capture is an optimisation only.
    }
    const p = this.local(e);
    const j = this.joystick;
    j.active = true;
    j.ox = j.x = p.x;
    j.oy = j.y = p.y;
    j.radius = 44 * this.settings().joystickSize;
  }

  private move(e: PointerEvent) {
    if (e.pointerId !== this.pointerId) return;
    const p = this.local(e);
    const j = this.joystick;
    const full = j.radius / Math.max(0.3, this.settings().joystickSensitivity);
    let dx = p.x - j.ox;
    let dy = p.y - j.oy;
    let len = Math.hypot(dx, dy);
    // Drag the base along so reversing direction stays instant.
    const limit = Math.max(full, j.radius) * 1.25;
    if (len > limit) {
      j.ox += (dx / len) * (len - limit);
      j.oy += (dy / len) * (len - limit);
      dx = p.x - j.ox;
      dy = p.y - j.oy;
      len = limit;
    }
    j.x = p.x;
    j.y = p.y;
    const dead = 0.1;
    let mag = Math.min(1, len / full);
    mag = mag < dead ? 0 : Math.min(1, ((mag - dead) / (1 - dead)) * 1.15);
    this.jx = len ? (dx / len) * mag : 0;
    this.jy = len ? (dy / len) * mag : 0;
  }

  private up(e: PointerEvent) {
    if (e.pointerId === this.pointerId) this.reset();
  }

  /** Releases the joystick (used when a modal opens). */
  reset() {
    this.pointerId = null;
    this.joystick.active = false;
    this.jx = 0;
    this.jy = 0;
  }

  vector(): { x: number; y: number } {
    let kx = 0;
    let ky = 0;
    for (const code of this.keys) {
      kx += MOVE_KEYS[code][0];
      ky += MOVE_KEYS[code][1];
    }
    kx = Math.sign(kx);
    ky = Math.sign(ky);
    if (kx || ky) {
      const l = Math.hypot(kx, ky);
      return { x: kx / l, y: ky / l };
    }
    return { x: this.jx, y: this.jy };
  }

  destroy() {
    this.cleanup.forEach((fn) => fn());
    this.cleanup = [];
  }
}
