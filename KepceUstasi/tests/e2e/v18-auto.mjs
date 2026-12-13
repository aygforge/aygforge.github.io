// V1.8-A smoke helper. A battle now opens a free card pick right after the first formation (and card screens between
// waves use the star prices). Smokes that are NOT about cards install this init script: window.__v18pick() closes the
// card screen through the real controller API with KEEP STARS (so the older smokes measure the same stats as before;
// window.__v18pick(true) buys the first affordable card instead), and the battle-start pick is resolved the same way
// automatically unless window.__V18_MANUAL = true. Nothing here touches ads, purchases or the save format.
export const V18_AUTO = `(() => {
  window.__v18pick = (buy = false) => {
    const c = window.__KEPCE__?.controller;
    if (!c || c.phase !== 'SKILL_CHOICE') return false;
    const info = c.choiceInfo();
    const card = buy && info.offer.find((x) => x.affordable && x.valid);
    return card ? c.chooseSkill(card.id, info.offerSeq) : c.skipSkill(info.offerSeq);
  };
  setInterval(() => {
    const c = window.__KEPCE__?.controller;
    // V1.8-C: the optional mid-wave pick is closed the same way (keep stars) for smokes that are not about cards
    if (window.__V18_MANUAL || !c || c.phase !== 'SKILL_CHOICE' || !['start', 'mid'].includes(c.run?.offer?.kind)) return;
    window.__v18pick();
  }, 120);
})();`;
export const v18Auto = (page) => page.addInitScript(V18_AUTO);
