import { ELEMENTS, ROLES, ROLE, EL } from './elements.js';
import { CFG } from '../core/config.js';
// Element twist of each role skill: data-driven, so 48 archetypes behave differently and not only by colour.
const TWIST = {
  fire:   { offense: 'burn2', support: 'zeal' },
  ice:    { offense: 'chill', support: 'frostveil' },
  volt:   { offense: 'chain', support: 'overclock' },
  nature: { offense: 'poison', support: 'regrowth' },
  earth:  { offense: 'fracture', support: 'harden' },
  water:  { offense: 'tide', support: 'twinheal' },
  light:  { offense: 'barrier', support: 'halo' },
  shadow: { offense: 'drain', support: 'siphon' }
};
export const UNITS = [];
for (const role of ROLES) for (const element of ELEMENTS) {
  UNITS.push(Object.freeze({
    id: 'U_' + role + '_' + element, key: role + ':' + element, role, element,
    nameKey: 'u.' + role + '.' + element, skillKey: 'sk.' + role + '.' + element,
    baseStats: CFG.role[role], skillIds: [ROLE[role].skill, TWIST[element][role === 'support' ? 'support' : 'offense']],
    status: EL[element].status, assetId: 'unit/' + role + '/' + element
  }));
}
export const UNIT_BY_KEY = Object.fromEntries(UNITS.map(u => [u.key, u]));
export const TWISTS = TWIST;
export const TWIST_HANDLERS = ['burn2', 'chill', 'chain', 'poison', 'fracture', 'tide', 'barrier', 'drain', 'zeal', 'frostveil', 'overclock', 'regrowth', 'harden', 'twinheal', 'halo', 'siphon'];
