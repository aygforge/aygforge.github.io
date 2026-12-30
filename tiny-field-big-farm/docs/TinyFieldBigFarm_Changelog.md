# Changelog

## 1.0.1 – 2026-12-30

After a report that the page does not open.

- Upright phones: the field was squeezed out of view. There is now a layout with the field above and the cards below.
- Removed the strict content rule (CSP) from the page. It blocked code that viewers and previews add, and could leave an empty screen.
- A page that cannot start now says so, instead of staying plain green.
- Works in browsers a few years old (built for Chrome 88, Firefox 98, Safari 15.4; not tested on them).
- One message instead of two when a browser blocks saving.

## 1.0.0 – 2026-12-30

First complete version.

- Six fields, six crops, 169 tiles; 7 tool levels, 9 soil, 8 helper and 10 market ranks; Grand Harvest finale; 12 local achievements.
- Mouse, keyboard and basic touch control; English and Turkish; 85–135% interface size; reduced motion.
- Original Canvas art and generated sound; asset viewer.
- Automatic save with backup, export, import, start over and restore.
- Electron shell with atomic save files.

### Fixed before release

- Desktop: the save was written but always read back as empty, so every start began a new farm. Found by the restart test.
- Desktop: Electron tried to download spelling dictionaries. The shell is now cut off from the network.
- Tall crops leaned into the tile behind them.
- Achievement messages were cut off.
- Cards wrapped and the panel scrolled at 135%.
- Escape could reach the game behind an open dialog.
