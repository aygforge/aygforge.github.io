# Design decisions

Where the GDD left room or an earlier choice changed, this is what was picked and why.

## Balance data: unchanged

| Value | GDD | Shipped | Reason |
|---|---|---|---|
| Field prices, rewards, growth times | §3.1 | Same | No dead end in any bot profile; early goals met |
| Tool, soil, helper and market costs | §4.1–4.4 | Same | As above |
| Finale goal | 8,000,000 | Same | Reached 1:46 after the last field by the active bot |

The very efficient bot finishes in 27:25, below the 35–75 minute goal; the mixed bot takes 48:59. Prices were **not** raised: the bot never hesitates, and the brief forbids stretching time with cost. A human session should decide.

## Rules

- **Fast strokes are not lost.** Only 12 tile centres count per tick; the rest of a fast stroke carries into the next ticks (at most 60 waiting). Otherwise a quick sweep would leave gaps.
- **Tick order:** player, helpers, growth, then achievements and finale. This gives the player first pick of a contested tile.
- **Helpers take turns.** All share one 44-tick (2.2 s) cycle at evenly spaced moments, so a new helper fits in without a random start. Within a field they take the lowest tile number.
- **Dialogs pause the farm**, so reading settings never costs or earns anything.
- **Numbers round down** when shortened (1.99K, not 2K), so a price never looks affordable too early. Full values are in the tooltip. Turkish units: B, Mn, Mr.

## Save

- Four slots: current, backup, previous (before import or start over, can be restored) and damaged (kept for rescue).
- Export and import work as a file and as plain text, because some places block downloads.
- A save from a newer game version is kept and reported, never overwritten silently.
- Clock time is never used for progress.

## Screen and art

- **Flat grid under 2.5D art.** Plants were shortened and moved so that each drawing stays in its own tile. The top row also accepts the pointer on the 6–14 px of leaves above it, because that is what players see and aim at.
- **3×2 layout** with the farmhouse above the lane between the first two fields, so it can grow through six stages without touching a field.
- **Five cards stay visible at 135% scale** through a tighter card layout instead of scrolling.
- **Fonts:** Fredoka and Nunito, embedded, SIL Open Font License. System fonts broke the look and differed between computers.
- **No music and no music slider,** since no track was supplied. A slider for nothing would be a fake control.
- **Upright phones get their own layout.** Mobile is not a release target, but people open a shared file on a phone first.
- **No CSP tag in the page.** It protected little in a page that loads nothing, and broke viewers that add code. The desktop shell blocks the network itself.
- **Artwork is baked on the CPU,** and phones also draw the final picture there. Tens of thousands of small paths are a risk for a phone's graphics driver, and inside an app such a failure closes the whole app.
- **No scroll zoom.** The automatic camera always shows everything that can be used.

## Desktop

- The page can only call `read(slot)` and `write(slot, text)` on four fixed names. The main process checks sender, name, size and JSON.
- The shell cannot resolve any host name. Without this, Electron tried to download spelling dictionaries even with spell checking off. A future Steam or online feature would have to open this on purpose.
- Steam is a disabled placeholder. The game never says otherwise.
