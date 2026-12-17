/* Script order shared by the dev loader, the standalone build and node tests. */
const LOGIC = [
  'core/core.js', 'core/config.js', 'core/i18n.js',
  'data/items.js', 'data/customers.js', 'data/riftdata.js', 'data/events.js', 'data/stories.js', 'data/progress.js', 'data/dialogue.js', 'data/strings.js',
  'systems/state.js', 'systems/shop.js', 'systems/rift.js', 'systems/world.js',
];
const VIEW = [
  'art/pixel.js', 'art/icons.js', 'art/characters.js', 'art/paint.js', 'art/scenes.js', 'art/uiart.js',
  'audio/audio.js', 'ui/ui.js', 'ui/screens.js', 'main.js',
];
module.exports = { LOGIC, VIEW, ALL: LOGIC.concat(VIEW) };
