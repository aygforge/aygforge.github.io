import '../platform/compat.js';
import './fonts.css';
import './assetViewer.css';
import { cpuContext } from '../platform/device.js';
import { paintCrop, paintProduce, CROP_VARIANTS } from '../render/crops.js';
import { paintTool } from '../render/tools.js';
import { paintFarmstead, FARM_BOUNDS, FARM_STAGES, MILL_HUB, MILL_POS, paintMillSails } from '../render/buildings.js';
import { paintWorker, WORKERS } from '../render/workers.js';
import { ICON_IDS, paintIcon, paintPlotSign } from '../render/icons.js';
import { CROP_IDS } from '../data/crops.js';
import { PLOTS } from '../data/plots.js';
import { TOOL_PATTERNS } from '../data/toolPatterns.js';
import { en } from '../i18n/en.js';

const root = document.getElementById('gallery');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
let count = 0;
/** Every tile below calls the same paint function the game uses; nothing here is a picture of an asset. */
function tile(grid, label, w, h, ox, oy, zoom, paint) {
  const f = el('figure'), cv = el('canvas'), d = 2;
  cv.width = w * zoom * d; cv.height = h * zoom * d; cv.style.width = `${w * zoom}px`; cv.style.height = `${h * zoom}px`;
  const c = cpuContext(cv); c.scale(zoom * d, zoom * d); c.translate(ox, oy); paint(c);
  f.append(cv, el('figcaption', '', label)); grid.append(f); count++;
}
function section(title, note, cls = '') { const s = el('section'), g = el('div', `grid ${cls}`); s.append(el('h2', '', title), el('p', '', note), g); root.append(s); return g; }

root.append(el('h1', '', 'Tiny Field, Big Farm - Asset Viewer'));
const intro = el('p', 'intro'); root.append(intro);
const crops = section('Crops: 6 crops x 4 growth stages', 'Seed, young, growing, ripe. The apple tree keeps its trunk through every stage.', 'four');
for (const id of CROP_IDS) for (let s = 0; s < 4; s++) tile(crops, `${en[`crop.${id}`]} - ${['seed', 'young', 'growing', 'ripe'][s]}`, 76, 92, 38, 76, 2, (c) => paintCrop(c, id, s, 0));
const vars = section('Natural variants', `Each stage has ${CROP_VARIANTS} seeded variants so rows never look stamped.`);
for (const id of CROP_IDS) for (let v = 0; v < CROP_VARIANTS; v++) tile(vars, `${en[`crop.${id}`]} ripe ${v + 1}`, 76, 92, 38, 76, 1.2, (c) => paintCrop(c, id, 3, v));
const prod = section('Harvested produce', 'Flying harvest tokens and field emblems.');
for (const id of CROP_IDS) tile(prod, en[`crop.${id}`], 34, 40, 17, 21, 3, (c) => paintProduce(c, id));
const tools = section('Harvest tools: 7 levels', 'Tool rank and exact harvest footprint.');
TOOL_PATTERNS.forEach((p, r) => tile(tools, `${en[`tool.${r}`]} - ${p.length}`, 108, 100, 53, 47, 1.7, (c) => paintTool(c, r)));
const homes = section('Farmstead: 6 stages', 'One stage per opened field.', 'wide');
for (let s = 0; s < FARM_STAGES; s++) { const b = FARM_BOUNDS[s]; tile(homes, `Stage ${s + 1}`, b.w, b.h, -b.x, -b.y, 0.95, (c) => { paintFarmstead(c, s); if (s === 5) { c.translate(MILL_POS.x + MILL_HUB.x, MILL_POS.y + MILL_HUB.y); paintMillSails(c, 0.4); } }); }
const signs = section('Field markers', 'Open and locked signs for the six fields.');
PLOTS.forEach((p, i) => { tile(signs, en[`plot.${p.id}`], 60, 72, 30, 64, 2, (c) => paintPlotSign(c, i)); });
tile(signs, 'Locked field', 60, 72, 30, 64, 2, (c) => paintPlotSign(c, 1, true));
const crew = section('Helpers: 8 farmhands', 'Standing, walking and cutting poses share one rig.');
WORKERS.forEach((_, i) => tile(crew, `Helper ${i + 1}`, 48, 58, 21, 51, 2.4, (c) => paintWorker(c, i, i % 3 === 1 ? 0.25 : 0, i % 3 === 2 ? 0.5 : 0)));
const icons = section('Interface icons', 'Upgrade categories, currency, basket, lock, pause, achievements and the finale.');
for (const id of ICON_IDS) tile(icons, id, 68, 68, 34, 34, 1.5, (c) => paintIcon(c, id));
intro.textContent = `${count} previews, drawn live by the game's own Canvas code. AygForge original artwork; no image files.`;
document.documentElement.dataset.ready = String(count);
