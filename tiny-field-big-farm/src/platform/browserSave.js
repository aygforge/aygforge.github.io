// Browser storage slots. All access is guarded: storage may be blocked, full or cleared at any time.
const KEY = { main: 'tfbf.save', backup: 'tfbf.backup', previous: 'tfbf.previous', damaged: 'tfbf.damaged' };
export function createBrowserStore(storage = safeStorage()) {
  return {
    kind: 'browser',
    read(slot) { try { return storage?.getItem(KEY[slot]) ?? null; } catch { return null; } },
    write(slot, text) { try { if (!storage) return false; storage.setItem(KEY[slot], text); return storage.getItem(KEY[slot]) === text; } catch { return false; } },
  };
}
function safeStorage() { try { return globalThis.localStorage ?? null; } catch { return null; } }
