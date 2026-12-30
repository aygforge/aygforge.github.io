// Placeholder only. No Steamworks SDK is included or called; achievements are local.
// A real integration would replace this object and be tested against a Steam app id.
export const steam = Object.freeze({ available: false, status: 'not-integrated', unlock() { return false; } });
