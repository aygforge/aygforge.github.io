// Hidden Seed policy (Phase 05): the technical seed is infrastructure. Normal players never see it;
// it is shown only in Debug/QA profiles (URL flag ?debug=1 / ?qa=1 or a debug profile). Pure.
export function showTechnicalSeed({ debug = false, qa = false, debugProfile = false } = {}) {
  return !!(debug || qa || debugProfile);
}
