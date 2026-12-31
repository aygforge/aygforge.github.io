import { t } from '../dom.js';
import { FURNITURE } from '../../content/data.js';
export const placedN = (S, id) => S.furn.filter((f) => f.fid === id).length;
export const fits = (id) => t('mount.' + FURNITURE[id].mount) + ' · ' + t('kind.' + FURNITURE[id].kind);
export const moved = (S, id) => t('furn.have', S.depot[id] || 0, placedN(S, id));
