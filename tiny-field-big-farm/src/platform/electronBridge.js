// The preload script exposes exactly two functions; every argument is validated again in the main process.
export function createElectronStore(bridge = globalThis.farmBridge) {
  if (!bridge?.read || !bridge?.write) return null;
  return {
    kind: 'desktop',
    read(slot) { try { return bridge.read(slot); } catch { return null; } },
    write(slot, text) { try { return bridge.write(slot, text) === true; } catch { return false; } },
  };
}
