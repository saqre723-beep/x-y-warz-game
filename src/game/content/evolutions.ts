/**
 * Evolution recipes: a max-level `base` weapon + the `passive` (any level) + a Treasure Chest
 * turns into `weapon`. Evolved weapons are defined right here, next to their recipe.
 */
import type { EvolutionDef } from '../types';
import { ICON_CRIMSON_LASH, ICON_HALO, ICON_INFERNO, ICON_OASIS_ZERO, ICON_STARFALL, ICON_TEMPEST, ICON_TWIN_CRESCENT, ICON_X, P_GIANT_CRESCENT, P_INFERNO_FLASK, P_ROYAL_KHANJAR, P_STAR, P_XBLADE } from './art';
import { bolt, chainLightning, flask, frostAura, orbit, radialBurst, singularity, whip } from './behaviors';

export const EVOLUTIONS: EvolutionDef[] = [
  {
    base: 'desert_lash',
    passive: 'heart_of_the_rose',
    weapon: {
      id: 'crimson_rose_lash',
      name: 'Crimson Rose Lash',
      description: 'Twin rose-red sweeps that crit and steal life.',
      icon: ICON_CRIMSON_LASH,
      color: '#ff3b5c',
      base: { damage: 52, cooldown: 0.95, amount: 2, area: 1.55, knockback: 90, critChance: 0.25, critMult: 2 },
      levels: [],
      behavior: whip({ color: '#ff3b5c', edge: '#ffd0d8', lifesteal: 0.1, sweepBoth: true }),
    },
  },
  {
    base: 'orbiting_khanjars',
    passive: 'brass_astrolabe',
    weapon: {
      id: 'royal_khanjar_halo',
      name: 'Royal Khanjar Halo',
      description: 'A permanent, furious ring of royal daggers.',
      icon: ICON_HALO,
      color: '#ffd76a',
      base: { damage: 26, cooldown: 1, amount: 7, area: 1.35, speed: 4.6, hitDelay: 0.3, knockback: 60 },
      levels: [],
      behavior: orbit({ sprite: P_ROYAL_KHANJAR, glow: '#ffb02e', radius: 42, permanent: true }),
    },
  },
  {
    base: 'nabataean_bolt',
    passive: 'lodestone_charm',
    weapon: {
      id: 'starfall_of_petra',
      name: 'Starfall of Petra',
      description: 'A ceaseless beam of homing starlight.',
      icon: ICON_STARFALL,
      color: '#ffd34d',
      base: { damage: 30, cooldown: 0.1, amount: 1, speed: 250, duration: 1.3, pierce: 4, knockback: 15 },
      levels: [],
      behavior: bolt({ sprite: P_STAR, glow: '#ffb92e', homing: 9, spread: 0.7, beam: '#ffe9a0' }),
    },
  },
  {
    base: 'crescent_axe',
    passive: 'siq_prism',
    weapon: {
      id: 'twin_crescent_storm',
      name: 'Twin Crescent Storm',
      description: 'Giant piercing crescents launched all around.',
      icon: ICON_TWIN_CRESCENT,
      color: '#d7a8ff',
      base: { damage: 60, cooldown: 1.8, amount: 9, area: 1.9, speed: 150, duration: 1.8, knockback: 70 },
      levels: [],
      behavior: radialBurst({ sprite: P_GIANT_CRESCENT, glow: '#9a4bff' }),
    },
  },
  {
    base: 'frost_incense',
    passive: 'nabataean_shield',
    weapon: {
      id: 'midnight_oasis_zero',
      name: 'Midnight Oasis Zero',
      description: 'A shattering midnight ice prison that freezes foes.',
      icon: ICON_OASIS_ZERO,
      color: '#bff4ff',
      base: { damage: 17, cooldown: 3.2, amount: 1, area: 1, hitDelay: 0.35 },
      levels: [],
      behavior: frostAura({ color: '#d8fbff', inner: '#2f8cff', radius: 68 }),
    },
  },
  {
    base: 'lantern_flask',
    passive: 'double_seal',
    weapon: {
      id: 'al_khazneh_inferno',
      name: 'Al-Khazneh Inferno',
      description: 'Roaring blue-amber infernos that expand and hunt.',
      icon: ICON_INFERNO,
      color: '#4f9bff',
      tags: ['fire'],
      base: { damage: 17, cooldown: 2.4, amount: 4, area: 1.45, duration: 3.6, hitDelay: 0.3 },
      levels: [],
      behavior: flask({
        sprite: P_INFERNO_FLASK,
        colors: ['#ffd76a', '#3a8bff', '#122a86'],
        glow: '#2f6bff',
        radius: 22,
        grow: 5,
        drift: 16,
      }),
    },
  },
  {
    base: 'canyon_lightning',
    passive: 'treasury_ruby',
    weapon: {
      id: 'tempest_of_ad_deir',
      name: 'Tempest of Ad-Deir',
      description: 'Relentless storm chains that detonate on crowds.',
      icon: ICON_TEMPEST,
      color: '#6ff7ff',
      base: { damage: 55, cooldown: 0.6, amount: 3, area: 1.1, pierce: 3, knockback: 40 },
      levels: [],
      behavior: chainLightning({ color: '#6ff7ff', jumpRange: 62, blast: 24 }),
    },
  },
  {
    base: 'xy_cross',
    passive: 'nomad_sandals',
    weapon: {
      id: 'xy_word_z_singularity',
      name: 'X-Y Word Z Singularity',
      description: 'Colossal crossed blades that drag foes inward.',
      icon: ICON_X,
      color: '#ff45d8',
      base: { damage: 68, cooldown: 2.1, amount: 1, area: 1.7, speed: 165, duration: 2.6, knockback: 25 },
      levels: [],
      behavior: singularity({ sprite: P_XBLADE, colors: ['#3ef2ff', '#ff45d8'] }),
    },
  },
];
