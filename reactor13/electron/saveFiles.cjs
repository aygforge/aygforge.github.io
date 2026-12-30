// Fixed-name save files in one directory. Writes are serialized and atomic; the previous good save becomes the backup.
const fs = require('node:fs/promises');
const path = require('node:path');

const LIMIT = 2 * 1024 * 1024;
/** Shape check only. The game's own validator decides what a save means. */
function looksLikeSave(text) {
  if (typeof text !== 'string' || text.length === 0 || text.length > LIMIT) return false;
  try { const v = JSON.parse(text); return Boolean(v) && typeof v === 'object' && Number.isInteger(v.version) && typeof v.career === 'object'; } catch { return false; }
}
function createSaveFiles(dir) {
  const main = path.join(dir, 'reactor13-save.json'); const backup = path.join(dir, 'reactor13-save.backup.json'); const temp = path.join(dir, 'reactor13-save.tmp'); const bad = path.join(dir, 'reactor13-save.unreadable.json');
  let queue = Promise.resolve();
  const read = async (f) => { try { return await fs.readFile(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
  async function write(text) {
    if (!looksLikeSave(text)) return false;
    await fs.mkdir(dir, { recursive: true });
    const h = await fs.open(temp, 'w'); try { await h.writeFile(text, 'utf8'); await h.sync(); } finally { await h.close(); }
    const old = await read(main);
    if (looksLikeSave(old)) { await fs.copyFile(main, backup); } else if (old !== null) await fs.copyFile(main, bad); // keep what we could not read
    await fs.rename(temp, main);
    return true;
  }
  return {
    files: { main, backup, temp, bad },
    async load() { await queue; return { main: await read(main), backup: await read(backup) }; },
    save(text) { const r = queue.then(() => write(text)).catch(() => false); queue = r; return r; },
    idle: () => queue,
  };
}
module.exports = { createSaveFiles, looksLikeSave };
