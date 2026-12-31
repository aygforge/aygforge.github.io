// Skeleton only. Every call answers "no right" until the owner connects a real, verified store SDK.
window.OrbforgeStore = {
  async query() { return false; },                       // true only for a verified full-game right
  async purchase() { return { verified: false }; },      // { verified: true } only after the receipt was checked, { pending: true } while the store waits
  async restore() { return { verified: false }; }
};
