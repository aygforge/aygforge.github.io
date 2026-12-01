// Minimap / full map: fog-of-war drawing from domain fog + topology (read-only).
import { DIRS, cellKey } from '../dungeon/grid.js';

const KIND_COLORS = {
  entrance: '#7fae6a', combat: '#c0473a', elite: '#b05ab0', boss: '#e0b040', workshop: '#d8a050', safe: '#6d9ac0', cache: '#7fae6a', event: '#9a7ad0', corridor: null,
};

export function drawMap(canvas, { topology, fog, pose, revealAll = false, cell = null, center = true, scale = 1 }) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || canvas.width, hgt = canvas.clientHeight || canvas.height;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hgt * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(hgt * dpr); }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, hgt);
  ctx.fillStyle = 'rgba(14,9,6,0.92)';
  ctx.fillRect(0, 0, w, hgt);
  const seen = new Set(fog.seen);
  const visited = new Set(fog.visited);
  const cs = cell || Math.min(w, hgt) / (center ? 7.5 : Math.max(topology.width, topology.height) + 1) * scale;
  const ox = center ? w / 2 - (pose.x + 0.5) * cs : (w - topology.width * cs) / 2;
  const oy = center ? hgt / 2 - (pose.y + 0.5) * cs : (hgt - topology.height * cs) / 2;
  const pad = cs * 0.18;
  for (const r of topology.rooms) {
    const k = cellKey(r.x, r.y);
    const isSeen = revealAll || seen.has(k);
    if (!isSeen) continue;
    const vis = visited.has(k);
    const x = ox + r.x * cs, y = oy + r.y * cs;
    ctx.fillStyle = vis ? '#8a6a48' : 'rgba(110,84,58,0.55)';
    ctx.fillRect(x + pad, y + pad, cs - pad * 2, cs - pad * 2);
    ctx.fillStyle = vis ? '#8a6a48' : 'rgba(110,84,58,0.55)';
    for (let d = 0; d < 4; d++) {
      if (!r.edges[d]) continue;
      const g = topology.gates.find((gt) => (gt.from === r.id || gt.to === r.id) && gt.state !== 'open' && (gt.dir === d || (gt.to === r.id && (gt.dir + 2) % 4 === d)));
      ctx.fillStyle = g ? '#c0473a' : (vis ? '#8a6a48' : 'rgba(110,84,58,0.55)');
      const dx = DIRS[d].dx, dy = DIRS[d].dy;
      const cx = x + cs / 2 + dx * (cs / 2 - pad / 2), cy = y + cs / 2 + dy * (cs / 2 - pad / 2);
      const ww = dx ? pad + 1 : cs * 0.34, hh = dy ? pad + 1 : cs * 0.34;
      ctx.fillRect(cx - ww / 2, cy - hh / 2, ww, hh);
    }
    const col = KIND_COLORS[r.kind];
    if (col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + cs / 2, y + cs / 2, cs * 0.17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1a0e07'; ctx.lineWidth = 1.2; ctx.stroke();
    }
  }
  // player arrow
  const px = ox + (pose.x + 0.5) * cs, py = oy + (pose.y + 0.5) * cs;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate((pose.facing * Math.PI) / 2);
  ctx.beginPath();
  ctx.moveTo(0, -cs * 0.32); ctx.lineTo(cs * 0.22, cs * 0.22); ctx.lineTo(0, cs * 0.1); ctx.lineTo(-cs * 0.22, cs * 0.22); ctx.closePath();
  ctx.fillStyle = '#ffd27a'; ctx.fill();
  ctx.strokeStyle = '#1a0e07'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(216,176,80,0.6)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, w - 1.5, hgt - 1.5);
}

export const MAP_KIND_COLORS = KIND_COLORS;
