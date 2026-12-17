/* Load the DOM-free logic layer into a fresh node context. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { LOGIC } = require('./manifest');
module.exports = function load(extra) {
  const ctx = { console, Math, JSON, Date, setTimeout, clearTimeout };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of LOGIC.concat(extra || [])) {
    const p = path.join(__dirname, '..', 'src', 'js', f);
    if (!fs.existsSync(p)) { console.warn('missing', f); continue; }
    vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f });
  }
  const mem = {};
  ctx.CS.Game.storage = { get: (k) => (k in mem ? mem[k] : null), set: (k, v) => { mem[k] = v; }, remove: (k) => { delete mem[k]; }, _mem: mem };
  return ctx.CS;
};
