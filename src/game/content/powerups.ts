/** Permanent upgrades bought with gold. Cost of the next level = cost × (owned + 1). */
import type { PowerUpDef, SpriteDef } from '../types';
import { PASSIVES } from './passives';

const icon = (palette: Record<string, string>, rows: string[]): SpriteDef => ({ palette, frames: [rows] });
const passiveIcon = (id: string) => PASSIVES.find((p) => p.id === id)!.icon;

export const POWERUPS: PowerUpDef[] = [
  { id: 'might', name: 'Might', description: '+5% damage per rank.', icon: passiveIcon('treasury_ruby'), maxLevel: 5, cost: 100, perLevel: { might: 0.05 } },
  { id: 'max_hp', name: 'Max HP', description: '+10% max HP per rank.', icon: passiveIcon('heart_of_the_rose'), maxLevel: 5, cost: 100, perLevel: { maxHp: 0.1 } },
  { id: 'armor', name: 'Armor', description: '-1 damage taken per rank.', icon: passiveIcon('nabataean_shield'), maxLevel: 3, cost: 250, perLevel: { armor: 1 } },
  {
    id: 'regen', name: 'Regen', description: '+0.15 HP/s per rank.', maxLevel: 5, cost: 100, perLevel: { regen: 0.15 },
    icon: icon({ g: '#4ae07a', w: '#d6ffe0' }, ['...gggg...', '...gwgg...', '...gwgg...', 'ggggwggggg', 'gwwwwggggg', 'gggggggggg', '...gggg...', '...gggg...', '...gggg...']),
  },
  { id: 'cooldown', name: 'Cooldown', description: '-2.5% cooldown per rank.', icon: passiveIcon('brass_astrolabe'), maxLevel: 4, cost: 200, perLevel: { cooldown: 0.025 } },
  { id: 'area', name: 'Area', description: '+5% attack size per rank.', icon: passiveIcon('siq_prism'), maxLevel: 4, cost: 150, perLevel: { area: 0.05 } },
  {
    id: 'proj_speed', name: 'Proj. Speed', description: '+10% projectile speed per rank.', maxLevel: 3, cost: 100, perLevel: { projSpeed: 0.1 },
    icon: icon({ c: '#5ff2ff', w: '#ffffff' }, ['......c...', '......cc..', 'w.ccccccc.', '..cccccccc', 'w.ccccccc.', '......cc..', '......c...']),
  },
  {
    id: 'duration', name: 'Duration', description: '+10% effect duration per rank.', maxLevel: 3, cost: 150, perLevel: { duration: 0.1 },
    icon: icon({ g: '#d9a441', s: '#e8d8a0', w: '#ffffff' }, ['ggggggggg', '.gwwwwwg.', '.gsssssg.', '..gsssg..', '...gsg...', '....g....', '...gwg...', '..gwswg..', '.gssssg..', 'ggggggggg']),
  },
  { id: 'amount', name: 'Amount', description: '+1 projectile.', icon: passiveIcon('double_seal'), maxLevel: 1, cost: 1800, perLevel: { amount: 1 } },
  { id: 'move_speed', name: 'Move Speed', description: '+5% movement per rank.', icon: passiveIcon('nomad_sandals'), maxLevel: 4, cost: 120, perLevel: { moveSpeed: 0.05 } },
  { id: 'magnet', name: 'Magnet', description: '+25% pickup range per rank.', icon: passiveIcon('lodestone_charm'), maxLevel: 3, cost: 100, perLevel: { magnet: 0.25 } },
  {
    id: 'luck', name: 'Luck', description: '+10% luck (crits, chests, cards).', maxLevel: 3, cost: 200, perLevel: { luck: 0.1 },
    icon: icon({ g: '#3ed66a', l: '#8cf0a8', s: '#2a7a3a' }, ['.gg...gg.', 'gllg.gllg', 'glggggglg', '.gggsggg.', '...sss...', '.gggsggg.', 'glgggsglg', 'gllg.sllg', '.gg..s.g.', '.....ss..']),
  },
  {
    id: 'growth', name: 'Growth', description: '+5% XP per rank.', maxLevel: 5, cost: 150, perLevel: { growth: 0.05 },
    icon: icon({ a: '#d4ffde', b: '#3ee66e', c: '#178a44' }, ['...ab...', '..aabb..', '.aaabbb.', 'aaaabbbc', 'aaabbbcc', '.aabbcc.', '..abcc..', '...cc...']),
  },
  {
    id: 'greed', name: 'Greed', description: '+10% gold per rank.', maxLevel: 5, cost: 150, perLevel: { greed: 0.1 },
    icon: icon({ y: '#ffd34d', w: '#fff6c0', o: '#b7771a' }, ['...yyyy..', '..ywyyyo.', '...oooo..', '.yyyy....', 'ywyyyyoyy', '.ooooyywo', 'yyyy..oo.', 'ywyyo....', '.ooo.....']),
  },
  {
    id: 'revive', name: 'Revive', description: 'Rise once per run with 50% HP.', maxLevel: 1, cost: 900, perLevel: { revival: 1 },
    icon: icon({ w: '#ffffff', y: '#ffd34d', o: '#ff8a2a' }, ['w.......w', 'ww..y..ww', 'www.o.www', '.wwyoyww.', '..wyoyw..', '...ooo...', '...yoy...', '..o.o.o..', '....o....']),
  },
  {
    id: 'reroll', name: 'Reroll', description: '+2 level-up rerolls per rank.', maxLevel: 3, cost: 150, perLevel: { reroll: 2 },
    icon: icon({ w: '#eef0ff', k: '#2a1a40', s: '#9aa0c0' }, ['.wwwwwww.', 'wkwwwwwkw', 'wwwwwwwww', 'wwwwkwwww', 'wwwwwwwww', 'wkwwwwwkw', 'swwwwwwws', '.sssssss.']),
  },
  {
    id: 'skip', name: 'Skip', description: '+2 level-up skips per rank.', maxLevel: 3, cost: 100, perLevel: { skip: 2 },
    icon: icon({ c: '#5ff2ff' }, ['c...c....', 'cc..cc...', 'ccc.ccc..', 'cccccccc.', 'ccc.ccc..', 'cc..cc...', 'c...c....']),
  },
  {
    id: 'banish', name: 'Banish', description: '+2 card banishes per rank.', maxLevel: 3, cost: 150, perLevel: { banish: 2 },
    icon: icon({ r: '#ff4a5a', w: '#ffd0d0' }, ['rr.....rr', 'rwr...rrr', '.rwr.rrr.', '..rwrrr..', '...rrr...', '..rrrrr..', '.rrr.rrr.', 'rrr...rrr', 'rr.....rr']),
  },
];
