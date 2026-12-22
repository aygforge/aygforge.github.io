/* The viewer runs the game's own modules but must never touch a player's save: storage is inert on this page. Import first. */
try { const P = Storage.prototype; P.getItem = () => null; P.setItem = P.removeItem = P.clear = () => {}; } catch { /* worker: no storage */ }
