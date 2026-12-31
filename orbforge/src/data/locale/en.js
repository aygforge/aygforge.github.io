export const EN = `
#el Fire / Ice / Volt / Nature / Earth / Water / Light / Shadow
#elp Ember / Rime / Arc / Thorn / Stone / Tidal / Dawn / Night
#role Guardian / Warrior / Marksman / Mage / Assassin / Support
#u.guard Slag Sentry / Rime Shield / Lightning Rod / Bark Warden / Basalt Bulwark / Tide Bulwark / Sapphire Shrine / Night Bulwark
#u.warrior Ember Axe / Frost Claw / Arc Cutter / Thorn Sword / Rock Splitter / Current Blade / Dawn Master / Night Blade
#u.archer Ember Archer / Ice Needle / Volt Lancer / Seed Shooter / Pebble Slinger / Wave Archer / Beam Hunter / Mist Archer
#u.mage Flame Weaver / Rime Engineer / Storm Seer / Spore Weaver / Crystal Master / Tide Sage / Prism Seer / Shade Weaver
#u.assassin Coal Phantom / Cold Trace / Spark Scout / Thorn Shade / Broken Stone / Flow Phantom / Gleam Knife / Dusk
#u.support Ember Healer / Ice Mantle / Volt Technician / Sprout Keeper / Runic Mender / Water Doctor / Lantern Bearer / Night Priest
#skn {e} Bulwark / {e} Cleave / {e} Shot / {e} Burst / {e} Leap / {e} Mend
#diff Easy / Normal / Hard / Nightmare / Cataclysm
#r Conduct / Shatter / Wildfire / Deep Freeze / Sunburst / Decay / Steam / Eclipse
#st Burn / Chill / Shock / Poison / Fracture / Wet / Curse / Light Mark / Steam / Decay / Eclipse
#title Apprentice / Journeyman / Stoker / Foundry Master / Rune Worker / Master Forger / Aether Architect / The Last Forger
#arch Foot soldier / Heavy / Ranged / Runner / Caster / Support
#fam Crystal / Energy / Geometry / Cycle / Fusion / Tactics
#pfam Economy / Energy / Physics / Element yield / Merging / Class combat / Element combat / Defense / Arkana / Hybrid
#doc Balanced / Armored first / Ranged first
#wk Normal / Elite / Boss
#m Ember Crystal / Frost Crystal / Spark Crystal / Bloom Crystal / Stone Crystal / Tide Crystal / Dawn Crystal / Shade Crystal / Dual Lens / Neutralizer / Capacitor / Resonator / Dynamo / Counterweight / Arc Coil / Condenser / Battery / Overflow / Charge Bank / Temperer / Left Vane / Right Vane / Bouncer / Cushion / Magnet / Repeller / Ramp / Roller / One-Way Gate / Brake / Splitter / Twin Mirror / Echo Gate / Lift / Return Spring / Hatch / Relay / Sibling Link / Decanter / Rescue Lens / Ember Infuser / Frost Infuser / Storm Infuser / Bloom Infuser / Stone Infuser / Tide Infuser / Dawn Infuser / Shade Infuser / Prism Mixer / Focus Lens / Salvage Chip / Foundry Seal / Scout Beacon / Artisan Mark / Guardian Key / Marksman Key / Support Key / Wild Relay / Merge Beacon / Overload
@mt
crystal On hit: +{v} {el} charge and +2 energy.
secondEl +{v} charge to the orb’s second strongest element.
neutralize Turns the weakest element charge into energy (up to {v}).
energy On hit: +{v} energy.
resonate Each crystal hit in a row gives +{v} energy.
fastE +{v} energy if the orb hits it fast.
heavyE +{v} energy if a heavy orb hits it.
metalE +{v} energy each time the orb touches a metal module.
slowE +{v} energy if the orb passes slowly.
batteryE The first orb of the wave starts with +{v} energy.
overflowE +{v} energy if the orb has more than {min}.
bankE Carries up to {v} leftover energy over to the next cast.
tripleE +{v} energy once the orb has touched 3 different crystals.
pushL Flings the orb to the left.
pushR Flings the orb to the right.
bounceUp Bounces the orb upward.
cushion Slows the orb down, so portals are easier to hit.
attract Pulls nearby orbs in.
repel Pushes nearby orbs away.
ramp Slides the orb towards the middle of the board.
roller Speeds the orb up in the direction it is going.
gate Open from above only; an orb coming from below turns back. Passing gives +{v} energy.
brake Slows a fast orb to {v} at most.
split Releases a sibling orb with {share}% of the energy.
mirror Splits the orb into two equal halves that part ways.
echoUp Sends the orb back up once.
lift Carries an orb with less than {v} energy back up.
spring Launches the orb upward like a spring.
hatch Hatches a small sibling orb a moment later.
relayE Every orb born from a split gets +{v} energy.
sibling +{v} energy when both siblings reach a portal.
decantE +{v} energy each time the orb is sent back up.
rescueE A stuck orb is guided to your target role and gets +{v} energy.
infuse Turns the orb’s weakest charge into {el} and adds +{v}.
prismMix +{v} charge to the two strongest elements.
focus +{v} charge to your chosen element.
salvage +{v} Gold for each of the first two different hits.
seal An orb landing with {min} or more energy pays +{v} Gold.
scout An orb landing in your target role pays +{v} Gold.
artisan The first cast after beating an elite gives +{v} Arkana (once per region).
keyRole An orb landing in the {role} portal gets +{v} energy.
wildPush Nudges the orb towards the role you own least of.
mergeBeacon +{v} energy if you already own the unit being summoned.
overload After {min} hits the orb gets +{v} energy and lands.
@@orb
ORB01 Normal Orb | Plain and dependable. One is free every wave.
ORB02 Heavy Orb | Heavy, with little bounce. Breaks stones: each gives +5 energy.
ORB03 Echo Orb | Releases a sibling orb at the first crystal or cycle module it touches.
ORB04 Ghost Orb | Passes through the first two pegs but still collects crystals.
ORB05 Magnetic Orb | Is drawn to nearby metal modules.
ORB06 Fire Orb | Starts with 8 fire charge.
ORB07 Prismatic Orb | On landing, gains +2 energy for your two strongest elements.
ORB08 Chaos Orb | Acts either heavy or surging. You are told which before the cast.
ORB09 Frost Orb | Starts with 8 ice charge and falls more slowly.
ORB10 Surge Orb | Each of the first three crystal hits gives +2 energy.
ORB11 Anchor Orb | Barely strays. Vanes push it harder.
ORB12 Twin Orb | Falls as two small siblings that share the energy.
@@f
F01 Ancient Forge | A balanced board. Starts with Capacitor, Left Vane and Focus Lens.
F02 Magma Forge | Heavy orbs get +4 energy. A soft landing bed sits in the middle.
F03 Storm Forge | Orbs born from a split get +4 energy. The launch rail is narrow.
F04 Void Forge | Orbs sent back up get +1 energy. The way down is long and winding.
F05 Life Forge | The first orb starts with +2 nature charge. Many pegs, low speed.
F06 Crystal Forge | Orbs stray less and bounce less.
F07 Sun Forge | The first orb starts with +2 light charge. One gate faces the wrong way.
F08 Chaos Forge | +1 charge to the two strongest elements. Odd angles make aiming hard.
@@b
garden Forgotten Gardens | Roots have wrapped the gears. The forge’s first spark was lit here.
ash Ash Foundries | The cauldrons still boil, but nobody tends them.
frost Frozen Keep | The breath of the last companions still hangs in the ice.
storm Storm Isles | Only lightning travels between the broken bridges.
void Void City | Every forgotten name waits here behind a mask.
core World Core | The heart of Aether still beats. Time to forge it anew.
@@mode
campaign Campaign | Three regions, thirty waves, three bosses.
endless Endless | Waves that never stop. How far can you push your record?
daily Daily Run | Today’s fixed board and rules. The day changes at midnight UTC; records stay on this device.
mastery Mastery | 30 short trials, each with a single goal.
sandbox Sandbox | Unlimited resources, free testing. Earns no progress.
@@s
S01 First Watch | Win 5 waves.
S02 Three in One | Merge 3 times and clear wave 6.
S03 Two Roots | Have 2 element bonds active at once.
S04 Sturdy Fence | Win 5 waves without the core taking damage.
S05 Four Sentries | Beat the boss with at most 4 units on the field.
S06 Four Flames | Field 4 different fire units.
S07 Heavy Hand | Cast the Heavy Orb 5 times.
S08 Boiler Room | Trigger the Steam reaction 3 times.
S09 Fine Work | Upgrade a module to tier 3.
S10 Against the Clock | Beat the boss within 60 seconds.
S11 Double Frost | Field 2 different ice units and clear wave 7.
S12 Glass Storm | Trigger the Shatter reaction 5 times.
S13 Warm Hands | Heal 3 times with Supports.
S14 Unbreakable | Finish wave 5 with at least 80 core health.
S15 Humble Army | Beat the boss without units above 2 stars.
S16 Downpour | Land 6 orbs from a single cast. Orbs start with +18 energy.
S17 Conductor | Trigger the Conduct reaction 5 times.
S18 Four Bows | Field 4 Marksmen.
S19 All-Rounder | Use 3 different module families at once.
S20 Two Gates | Keep at least 2 lanes sealed in the boss wave.
S21 Boomerang | Send orbs back up 5 times.
S22 Whisper | Apply 4 curses.
S23 Black Sun | Trigger the Eclipse reaction 3 times.
S24 Empty Purse | Win 6 waves spending at most 100 Gold.
S25 Twilight | Beat the boss with 3 shadow and 2 light units on the field.
S26 Four Crafts | Have 4 class bonds active at once.
S27 Five Colors | Field 5 different elements.
S28 The Fourth Star | Merge your way to a 4-star unit.
S29 Brimming Orb | Reach 50 energy with one orb. Orbs start with +18 energy.
S30 The Last Four | Beat the final boss with at most 4 units on the field.
@@p
P001 Free Trade | Normal Orbs cost {v} Gold less.
P002 Coppersmith | +{v} Gold every wave.
P003 Elite Fee | +{v} Gold for winning an elite wave.
P004 Boss Share | +{v} Gold for beating a boss.
P005 Salvage | Units sell for {v}% more.
P006 Clean Victory | +{v} Gold if the core takes no damage.
P007 Measured Spending | +{v} Gold if you make at most one paid cast in a wave.
P008 Bench Round | One shop refresh is free every wave.
P009 Savings | +{v} Gold if you hold 100 Gold at the end of a wave.
P010 Shrewd Buyer | The first paid orb of a wave costs {v} Gold less.
P011 First Spark | Every orb starts with +{v} energy.
P012 Fast Contact | The first two fast peg hits give +{v} energy each.
P013 Slow Contact | The first slow peg hit gives +{v} energy.
P014 High Voltage | +{v} energy when an orb reaches 25 energy.
P015 Triad | +{v} energy once an orb has touched 3 crystals.
P016 First Gate | The first orb to land each wave gets +{v} energy.
P017 Weak Current | Orbs landing with less than 12 energy get +{v}.
P018 Early Fire | The first cast of a wave starts with +{v} energy.
P019 Heavy Industry | Heavy orbs get +{v} energy.
P020 Circling Current | +{v} energy each time an orb is sent back up.
P021 Steady Hand | Orbs stray {v}% less.
P022 Wide Rail | Adds two launch positions to the rail.
P023 Lively Bounce | An orb’s first bounce is {v}% stronger.
P024 Greased Hull | Heavy orbs lose {v}% less speed in the air.
P025 Thin Veil | The Ghost Orb passes through one more peg.
P026 Strong Field | Magnets pull {v}% harder.
P027 First Push | The first module hit speeds the orb up by {v}%.
P028 Quick Rescue | Stuck orbs are guided out sooner.
P029 Young Sibling | The first orb born from a split gets +{v} energy.
P030 Closed Circuit | Each return gives another +{v} energy.
P031 Fire Vein | The first fire crystal hit gives +{v} charge.
P032 Ice Vein | The first ice crystal hit gives +{v} charge.
P033 Volt Vein | The first volt crystal hit gives +{v} charge.
P034 Nature Vein | The first nature crystal hit gives +{v} charge.
P035 Earth Vein | The first earth crystal hit gives +{v} charge.
P036 Water Vein | The first water crystal hit gives +{v} charge.
P037 Light Vein | The first light crystal hit gives +{v} charge.
P038 Shadow Vein | The first shadow crystal hit gives +{v} charge.
P039 Twin Resonance | +{v} energy when two elements are nearly equal.
P040 Focus | Every orb starts with {v} charge of your chosen element.
P041 Extra Barracks | +{v} reserve space.
P042 Merge Bonus | The first merge of each wave pays +{v} Gold.
P043 Third Star | Your first 3-star merge gives +{v} Arkana.
P044 Fourth Star | Your first 4-star merge gives +{v} Gold.
P045 Fifth Star | Your first 5-star merge repairs the core by {v}.
P046 Family Call | An orb that matches a unit you own gets +{v} energy.
P047 First Bargain | The first sale of each wave pays +{v} Gold.
P048 Three Crafts | With 3 classes on the field, field capacity +{v}.
P049 Six Colors | With 6 elements on the field, reserve space +{v}.
P050 Veteran | 2-star units have +{v}% health.
P051 Thick Armor | Guardians have +{v}% health.
P052 Ready Shield | Guardians start battle with a {v} shield.
P053 Honed Steel | Warriors have +{v}% attack.
P054 First Blow | A Warrior’s first hit deals +{v}% damage.
P055 Long Reach | Marksmen have +{v} range.
P056 Keen Eye | Marksmen have +{v} points of critical chance.
P057 Quick Casting | Mage skills come {v}% sooner.
P058 Wide Burst | Mage blasts are {v}% wider.
P059 Shadow Step | Assassins attack {v}% faster.
P060 Master Healer | Support healing +{v}%.
P061 Glowing Embers | Burn damage +{v}%.
P062 Bitter Frost | Chill slows by {v} more points.
P063 Long Chain | Chain lightning jumps to +{v} target.
P064 Deep Poison | Poison damage +{v}%.
P065 Stone Skin | Earth units have +{v} armor.
P066 First Rain | Water’s first heal each wave restores +{v}.
P067 Bright Shield | Light barriers are {v}% stronger.
P068 The Night Feeds | Shadow units heal for {v}% of the damage they deal.
P069 Quick Reaction | Reactions happen {v}% more often.
P070 First Reaction | The first reaction of a battle deals +{v}% damage.
P071 Strong Core | Maximum core health +{v}.
P072 Region Repair | Entering a region repairs {v} more core health.
P073 Ready Ranks | The front line starts battle with a {v} shield.
P074 Double Bolt | The first leak of a wave deals {v}% less damage.
P075 Last Curtain | Below half health, the core starts the wave with a {v} shield.
P076 Giant Hunter | Bosses deal {v}% less damage.
P077 Elite Lore | An elite’s first hit on each unit is {v}% weaker.
P078 Clean Hands | Supports remove harmful effects {v} time per wave.
P079 Fallen Banner | When a front-liner falls, the others gain a {v} shield.
P080 Last Sentry | The last unit standing has +{v}% attack.
P081 Elite Vein | +{v} Arkana for winning an elite wave.
P082 Boss Vein | +{v} Arkana for beating a boss.
P083 First Order | The first module in each region costs {v} Arkana less.
P084 First Upgrade | The first upgrade in each region costs {v} Arkana less.
P085 First Socket | The first new slot in each region costs {v} Arkana less.
P086 Second Hand | Modules sell for {v} points more.
P087 Three Families | With 3 module families, the first orb of a wave gets +{v} energy.
P088 Empty Socket | With an empty slot, the free orb gets +{v} energy.
P089 Masterwork | The first hit on a tier 3 module gives +{v} energy.
P090 Fresh Tools | The first hit on a newly placed module gives +{v} energy.
P091 Starlight | With a 3-star unit, the core repairs {v} every wave.
P092 Four Classes | With 4 classes on the field, attack +{v}%.
P093 Four Elements | With 4 elements on the field, health +{v}%.
P094 One of Each | With no duplicates on the field, movement +{v}%.
P095 Tidy Ranks | With 2 front and 2 back units, the front gets a shield worth {v}% of its health.
P096 First Hunt | The first elite of the run pays +{v} Gold.
P097 Boss Contact | The first unit a boss hits gains a {v} shield.
P098 Overflowing Bounty | An orb landing with 50 energy pays +{v} Gold.
P099 Guard the Weak | The unit with the least health starts battle with a {v} shield.
P100 Triple Reaction | If 3 different reactions occur in a battle, the next first orb gets +{v} energy.
@tw
burn2 Burns every enemy it hits. Double burn at 3 stars, a patch of fire at 4.
chill Chills every enemy it hits. Three chills freeze.
chain Lightning jumps to a nearby enemy and shocks it.
poison Poisons every enemy it hits. Double poison at 3 stars.
fracture Cracks the armor of every enemy it hits.
tide Soaks enemies and heals the most wounded ally a little.
barrier Leaves a light mark and gives the most wounded ally a barrier.
drain Curses, and heals itself for part of the damage.
zeal The healed ally hits harder for 4 seconds.
frostveil Gives the healed ally a barrier and chills enemies around it.
overclock The healed ally attacks faster for 4 seconds.
regrowth Healing goes on for 3 more seconds.
harden The healed ally has more armor for 4 seconds.
twinheal Heals a second wounded ally as well.
halo Gives the healed ally a barrier of light.
siphon Steals health from the closest enemy and passes it on.
@skd
guard Draws nearby enemies in and gains a shield.
warrior Cuts two enemies at once.
archer Fires a powerful shot at a distant target.
mage Sets off a blast around the target.
assassin Leaps to casters, supports and ranged enemies in the back, then dodges the next 3 hits.
support Heals the most wounded ally.
@sk3
guard 3 stars: also shields nearby allies.
warrior 3 stars: cuts three enemies at once.
archer 3 stars: the arrow pierces two more enemies.
mage 3 stars: the blast echoes once.
assassin 3 stars: prefers enemies low on health.
support 3 stars: removes harmful effects from the ally.
@sk5
guard 5 stars: protects nearby allies for 3 seconds.
warrior 5 stars: sends a shockwave forward.
archer 5 stars: rains arrows on five targets.
mage 5 stars: drops a giant blast on the thickest crowd.
assassin 5 stars: strikes three times, then pulls back.
support 5 stars: gives every ally a barrier and health.
@esyn
fire.0 Damage +10%
fire.1 Burn lasts 1 s longer
fire.2 A small blast every 8 s
ice.0 Slow +5 points
ice.1 Freezes 15% sooner
ice.2 A wide slow every 12 s
volt.0 Attack speed +8%
volt.1 Chain +1 target
volt.2 A storm strike every 10 s
nature.0 Healing +8%
nature.1 Poison lasts 1 s longer
nature.2 A root helper every 15 s
earth.0 Armor +5
earth.1 12 starting shield
earth.2 A ground shock every 12 s
water.0 Healing +10%
water.1 1 cleanse per wave
water.2 A healing tide every 12 s
light.0 8 starting shield
light.1 Damage +5%
light.2 15 shield every 15 s
shadow.0 Life steal +5%
shadow.1 Curse +5 points
shadow.2 A ghost burst every 12 s
@rsyn
guard Guardian health +{v}%
warrior Warrior attack +{v}%
archer Marksman critical +{v} points
mage Mage cooldown −{v}%
assassin Damage to first target +{v}%
support Healing +{v}%
@rd
conduct Wet + Shock: electricity jumps to two nearby enemies.
shatter Chill + Fracture: heavy extra damage, the ice breaks.
wildfire Poison + Burn: flames spread to two enemies.
deepfreeze Wet + Chill: the enemy freezes for 1 second.
sunburst Light Mark + Burn: light damage all around.
decay Curse + Poison: damage, and less armor for 3 seconds.
steam Burn + Wet: the enemy misses more often for 2 seconds.
eclipse Light Mark + Curse: the enemy takes 10% more damage for 2 seconds.
@ab
pack Three foot soldiers together move faster.
taunt Draws melee units to itself.
statusHit Its hits leave {st}.
sprint Sprints from time to time.
deathZone Leaves a poisonous patch when it dies.
doubleShot Fires two arrows every 4th shot.
snare Roots a unit every 5th hit.
frontArmor Armored against attacks from the front.
heal Heals wounded enemies.
heavy Hits hard but winds up slowly.
rage Attacks harder each time it is hit.
resist Ignores half of all {el} damage.
plated Has thick armor.
zone Leaves a harmful area under your units.
area Its attack hits a small area.
shieldSelf Shields itself at regular intervals.
evade Dodges the first hit.
repair Repairs machines.
knockback Knocks a unit back every 3rd hit.
slowAura Slows nearby units.
slick Cannot be chilled.
hitShield Fully blocks the first two hits.
cone Breathes cold in a wide cone.
deathBurst Bursts into shards when it dies.
charge Charges down a marked lane.
cleanse Removes harmful effects from enemies.
quick Attacks faster.
chain Its shot jumps to a second unit.
tailwind Speeds up nearby enemies.
flank Slips past the front line to attack the back.
strike Calls lightning onto a marked spot.
stun Stuns briefly every 4th hit.
buff Makes nearby enemies attack faster.
aoeHeavy Slow, but hits a wide area.
mist Soaks up part of ranged damage.
curseAura Curses nearby units.
phase Vanishes briefly twice as its health drops.
bigBolt Fires a slow, heavy bolt.
lowHpSprint Speeds up below half health.
spawnShield Enters battle with a shield.
prismShot Every shot carries a different element.
dash Dashes ahead when nobody is in the way.
twoStatus Alternates between burn and chill.
twoLane Sends beams down two lanes at once.
slowHit Its hits slow.
@sa
shield Shields itself.
zone Leaves a harmful area on the ground.
charge Charges down a marked lane.
summon Calls two enemies to its side.
cone Sprays a wide cone in front.
slam Brings a heavy blow down on a marked area.
toggle Turns its armor on and off. Strike while it is off.
push Pushes everyone in front of it back.
aura Slows nearby units.
wall Raises a barrier that can be broken.
chain Fires lightning that jumps between units.
snipe Marks and shoots the unit furthest back.
lane Strikes a marked lane from end to end.
curse Curses several units at once.
phase Cannot be targeted for a moment.
execute Marks and strikes the unit with the least health.
prism Alternates between two elements.
allyShield Shields nearby enemies.
silence Silences Supports for a short time.
volley Shoots several units at once.
pulse Releases a wave across the whole field.
rotate Its armor changes element. The matching element does little.
medics Calls two machines that repair it.
armordrop Its armor drops for a moment. That is your opening.
@bt
B01 Roots surge down a marked lane. Area damage and an even formation work well.
B02 Its crystal armor renews often. Keep hitting without pause.
B03 Take the heavy blows with a Guardian and strike from afar.
B04 Steam covers two lanes. Spread out and bring a Support.
B05 Its icy breath slows the front. Bring a cleansing Support and a sturdy Guardian.
B06 An ice wall blocks the way. Ranged and area damage get past it.
B07 Lightning jumps between units standing close. Spread across the lanes.
B08 Strong winds push the front back. A Guardian and a healer hold the line.
B09 Cleanse the curse and heal the wounded. In phase two it hunts the weakest.
B10 It vanishes twice and calls for help. Mix your classes.
B11 Its armor changes element. Do not rely on just one.
B12 Take down the repair machines and strike when its armor drops.
@e
N01 Moss Raider
N02 Root Shield
N03 Spore Spreader
N04 Thorn Runner
N05 Little Shroom
N06 Sprout Archer
N07 Ivy Hunter
N08 Shell Beetle
N09 Wild Herder
N10 Log Breaker
N11 Ash Worker
N12 Slag Tank
N13 Ember Slinger
N14 Steel Runner
N15 Steam Spider
N16 Furnace Watcher
N17 Rivet Guard
N18 Heat Shade
N19 Solderer
N20 Crane Arm
N21 Snow Guard
N22 Rime Golem
N23 Ice Needler
N24 Frost Fox
N25 Crystal Shell
N26 Frost Weaver
N27 Cracked Statue
N28 Sledder
N29 Snow Lantern
N30 Frozen Helm
N31 Arc Soldier
N32 Rod Golem
N33 Volt Shooter
N34 Gale Raider
N35 Thunder Gull
N36 Cloud Seer
N37 Wind Shell
N38 Lightning Bug
N39 Static Mender
N40 Storm Bell
N41 Mist Sentry
N42 Curse Tower
N43 Shadow Archer
N44 Night Scout
N45 Broken Ghost
N46 Void Spirit
N47 Mask Bearer
N48 Dusk Charger
N49 Soul Binder
N50 Reflector
N51 Aether Pawn
N52 Core Shell
N53 Prism Arrow
N54 Flow Courier
N55 Fusion Beast
N56 Corrupted Prism
N57 Energy Parasite
N58 Core Hunter
N59 Repair Drone
N60 Resonance Keeper
EL01 Root Armor
EL02 Poison Bowl
EL03 Thorn Hound
EL04 Grove Priest
EL05 Cinder Smith
EL06 Crane Golem
EL07 Furnace Keeper
EL08 Pressure Tank
EL09 Rime General
EL10 Crystal Monster
EL11 Winter Seer
EL12 Frost Lance
EL13 Magnetic Warden
EL14 Arc Storm
EL15 Sky Hunter
EL16 Thunder Bell
EL17 The Masked Count
EL18 Soul Vortex
EL19 Void Executioner
EL20 Lost Forger
EL21 Prism Sentinel
EL22 Energy Patrol
EL23 Fusion Breaker
EL24 Aether Parasite
B01 Root Sovereign
B02 Garden Prism
B03 Molten Titan
B04 Eye of the Furnace
B05 Ice Dragon
B06 Rime Queen
B07 Sky Bell
B08 The Windmill
B09 The Masked Forger
B10 Void Devourer
B11 Aether Core
B12 The Last Sentinel
@@pact
calm Calm Road | No extra rule.
rush Hasty Road | +20 Arkana. Enemies move faster for two waves.
repair Repair Road | The core gains +12 health.
bounty Bounty Road | +70 Gold. Enemies have 8% more health for three waves.
forge Craft Road | +25 Gold and +8 Arkana.
@why
orb The orb’s own energy
level Forge level
crystal Crystals
surge Surge Orb
forge Forge trait
stone Broken stone
twin Twin share
split Split share
prism Prism
@err
phase Not possible right now.
gold Not enough Gold.
arkana Not enough Arkana.
orbCap You have reached this wave’s paid cast limit.
inbox Place, merge or sell the waiting units first.
noFree You have used this wave’s free orb.
gone That is no longer possible.
max Already at the highest level.
bag Your module bag is full. Sell or place one.
affUsed You already changed element this wave.
rule This trial’s rules do not allow that.
slot That spot is not open yet.
fieldFull The field is full. Move a unit to the reserve.
reserveFull The reserve is full.
limit No more of those this wave.
locked That slot is locked.
three Pick three identical units to merge.
mismatch All three units need the same name and the same stars.
last You cannot sell your last unit.
noUnits Put at least one unit on the field.
loc It cannot go there.
@line
base Wave reward
even Defense share
elite Elite
boss Boss
clean Clean defense
@res
clear All enemies were defeated.
core The core was destroyed.
boss The boss was left standing.
timeout Time ran out and the rest reached the core.
wipe No units were left and the rest reached the core.
win Thirty waves are behind you.
demo You cleared the last wave of the demo.
quit You ended the run.
@ach
bestWave Reach wave {n}
runsDone Campaigns completed: {n}
merges Merges made: {n}
maxOrbsCast Orbs landed from a single cast: {n}
unitsFound Different units discovered: {n}
orbsTotal Orbs landed in total: {n}
bossKinds Different bosses beaten: {n}
tier3Kinds Different modules raised to tier 3: {n}
star2Made Get a 2-star unit
star3Made Get a 3-star unit
star4Made Get a 4-star unit
star5Made Get a 5-star unit
star4Kinds Different units raised to 4 stars: {n}
runStar4 4-star units made in one run: {n}
runStar5 5-star units made in one run: {n}
star5Kinds Different units raised to 5 stars: {n}
win_easy Complete the campaign on Easy
win_normal Complete the campaign on Normal
win_hard Complete the campaign on Hard
win_nightmare Complete the campaign on Nightmare
win_cataclysm Complete the campaign on Cataclysm
forgeWins Complete the campaign with {n} different forges
forgesOpen Unlock all {n} forges
mastery Mastery trials passed: {n}
@unl
chain6 Touch 6 crystals with one orb.
elite2 Beat 2 elites.
boss1 Beat a boss.
boss3 Beat 3 different bosses.
boss5 Beat 5 different bosses.
star3 Get a 3-star unit.
star4 Get a 4-star unit.
units10 Discover 10 different units.
units20 Discover 20 different units.
voltSyn Activate the volt bond.
merge10 Merge 10 times.
wave3 Reach wave 3.
wave6 Reach wave 6.
wave10 Reach wave 10.
wave15 Reach wave 15.
wave20 Reach wave 20.
bossAsh Beat a boss in the Ash Foundries.
orbs6 Land 6 orbs from one cast, or play 15 runs.
returns20 Send orbs back up 20 times, or beat a boss in Void City.
merge20 Merge 20 times and beat a boss in the Gardens.
bossFrost Beat a boss in the Frozen Keep.
syn5run10 Activate 5 different bonds and play 10 runs.
forge3win Complete the campaign with 3 different forges.
win1 Complete a campaign.
biomeAsh Beat a boss, or play 3 runs.
biomeStorm Beat 2 different bosses, or play 5 runs.
biomeVoid Reach wave 21, or play 8 runs.
diff Complete the campaign on {d}.
scen Pass {n} trials first, or reach wave {w}.
@ui
tagline Drop orbs. Merge units. Protect the core.
continue Continue
newRun New Run
collection Collection
mastery Mastery
settings Settings
credits About
help How to Play
back Back
close Close
ok OK
cancel Cancel
confirm Confirm
next Next
skip Skip
start Start
on On
off Off
free Free
new New
locked Locked
maxed Max
level Level {n}
xp {a} / {b} XP
offline Plays offline
waveN Wave {n}
waveOf Wave {n} / {m}
core Core
gold Gold
arkana Arkana
pause Pause
paused Paused
resume Resume
quitRun End Run
saveExit Save and Exit
quitAsk The run will end and your results will be saved. End it?
speed Speed {n}×
speedTip Battle speed. It does not change the outcome.
chooseMode Choose a mode
difficulty Difficulty
forge Forge
affinity Element
affinityTip An orb that touches no crystal summons a unit of this element. You can change it once per wave.
strategy Target role
strategyTip Decides your starting unit. This role’s portal glows on the board.
seed Run code
seedTip The same code gives the same waves and shop. Leave empty for a random one.
startRun Start the Run
overwrite You have a saved run. Starting a new one ends it.
tutorialRun Start with the tutorial
enemies Enemies: {n}
enemiesTitle This wave
nextWave Next wave
flankWarn Some enemies attack from behind
bossIn Boss: {n}
launch Drop the Orb
aimHint Drag along the rail, then release
oddsTitle Likely result
oddsNote 60 trial casts from this aim. The real one varies slightly.
energy Energy
energyRange Energy {a}–{b}
orbsLeft Paid casts {n}/{m}
noOrbs No orbs left to cast. The shop sells more.
chaosHeavy This orb will act heavy
chaosSurge This orb will surge
castResult Summoned
castReason Why this result?
whyCharge Highest charge: {el}
whyTie A tie, so your chosen element won
whyAff No crystal touched: your chosen element
energyTable Below 18: 1 unit. 18: 2 units. 32: a 2★. 50: a 2★ and 2 units. 76: a 3★ (from region 2).
skipCast Skip to Result
battle Start Battle
battleOn Battle under way
shop Shop
tabOrb Orbs
tabUnit Units
tabMod Modules
tabUp Upgrades
buy Buy
sell Sell
sellFor Sell: {n} Gold
sellForA Sell: {n} Arkana
refresh Refresh
refreshLeft Refreshes {n}/{m}
roleFilter Filter by role (once per wave)
allRoles All
soldOut Bought
owned You own {n}
upgrade Upgrade
upgradeTo Upgrade to tier {n}
openSlot Open a new module slot
moreField Field capacity +1
moreReserve Reserve capacity +2
placeMod Choose a slot
bagTitle Bag
bagEmpty The bag is empty
perOrb {n} per orb
perCast {n} per cast
perWave {n} per wave
modTier Tier {n}
field Field {n}/{m}
reserve Reserve {n}/{m}
inbox Waiting
inboxHint The reserve is full. Merge, sell or make room.
merge Merge
mergeAll Merge All
mergeAsk Uses {n} units and makes {m} new ones.
mergeReady Ready to merge: {n}
mergePick Choose where it stays
toField Put on Field
toReserve Move to Reserve
pickSlot Choose a spot on the field
undo Undo Placement
hp Health
atk Attack
rate Speed
armor Armor
range Range
move Movement
dps Damage per second
skill Skill
bonds Bonds
bondsTip Counts different units on the field. Duplicates do not count.
noBonds Field two different units of the same element or class.
doctrine Attack priority
starN Stars: {n}
perSec {n} per s
cooldown Every {n} s
result Run ended
won Wave won
lostWave The wave got through and the core was hit
runLost The core has fallen
bossLost The boss could not be stopped
runWon Campaign complete
demoWon Demo complete
coreLoss Core −{n}
coreHeal Core +{n}
time Time {n} s
dealt Damage dealt
taken Damage taken
healed Healing
kills Defeated
uptime Standing
reactions Reactions
total Total
unitReport Unit report
choosePassive Choose a power
choosePassiveTip It stays with you until the run ends.
stackN {n}/{m}
rel Suits your squad
chooseChapter Choose your road
chapterTip The core is repaired and you enter a new region.
goEndless Go On Endlessly
finish Collect Rewards
again New Run
sameSeed Try the Same Code
toMenu Main Menu
bestUnit Strongest unit
bestStar Highest star
mergesN Merges {n}
orbsN Orbs landed {n}
waveReached Wave reached
newRecord New record
newUnlock Newly unlocked
newAch New achievements
newAch1 New achievement
rewards Rewards
goal Goal
goalDone Goal met
goalFail Goal not met
passed Passed
units Units
orbs Orbs
modules Modules
passives Powers
foes Enemies
forges Forges
achievements Achievements
records Records
profile Profile
unknown Not discovered yet
bestWave Best wave
playedRuns Runs played
wonRuns Campaigns completed
timePlayed Time in battle
filterAll All
abilities Abilities
phase1 Phase 1
phase2 Phase 2
appears Region
usedN Used {n}×
today Today: {d}
bestToday Best today: {n}
tries Attempts: {n}
sfx Effects
music Music
mute Mute sound
fsOn Full screen
fsOff Leave full screen
fsNo This browser does not allow full screen. If you opened the game from a web address, Add to Home Screen gives you full screen.
motion Reduce motion
motionSys Follow system
shake Screen shake
flash Hit flash
dmgNums Damage numbers
contrast High contrast
autoMerge Merge automatically
amOff Off
amReserve Reserve only
amAll Include the field
quality Visual quality
qAuto Automatic
qLow Low
qMid Medium
qHigh High
language Language
controls Keys
pressKey Press a key
resetKeys Reset Keys
k.cast Drop the orb
k.battle Start battle
k.pause Pause
k.left Aim left
k.right Aim right
k.s1 Speed 1×
k.s2 Speed 2×
k.s3 Speed 3×
k.shop Shop
k.merge Merge all
data Save data
export Export
import Import
exportDone Your save file is ready.
saveTextTip If saving a file is blocked here, copy this text and keep it.
copy Copy
copied Copied.
saveFile Save as File
pickFile Choose File
loadTextTip Paste your saved text here, or choose the file.
importAsk Your current progress will be replaced by the file. Continue?
importBad That file could not be read. Your progress is unchanged.
importDone Save loaded.
resetAll Reset Progress
reset1 All your progress, your collection and your saved run will be erased.
reset2 Last check: erase everything?
saveOff This browser cannot store saves. Progress is lost when the page closes.
saveFixed The save was damaged, so the latest backup was restored.
saveLost The save could not be read. A new profile was created.
fullGame Full Game
demoLabel Demo
demoGate This part opens in the full game.
demoEnd You finished the first ten waves. Five more regions, eight forges and every mode await in the full game.
buyFull Unlock the Full Game
restore Restore Purchase
noStore No store is connected in this build.
storePending The purchase is awaiting approval.
storeCancelled The purchase was not completed.
storeNothing No earlier purchase was found.
storeError The store could not be reached. Try again shortly.
devBuild DEVELOPMENT BUILD
devDemo Behave like the demo
creditsBody Design, code, art and sound were all made for this game. No outside images, fonts, music or recordings were used. No personal data is collected; your progress stays on this device.
rotate Turn your device sideways to play.
sandbox Sandbox
sbSkip Go to wave
sbBoss Boss wave
sbBiome Region
sbReset Reset Sandbox
sbInfo Readings
sbAll All orbs
sbFoe Choose an enemy
miss Miss
block Blocked
phaseUp SECOND PHASE
eliteIn ELITE
bossComing BOSS
readyBoss {b} approaches
hintMerge Three identical units are ready
tut1 Drag along the rail to aim, then drop the orb. The first one is on us.
tut2 The portal an orb lands in decides the class. Crystals decide the element, energy decides the stars.
tut2b Drop one more. Let the third match arrive.
tut3 Three identical units become one with an extra star. Merge them!
tut4 Drag the unit to a glowing spot, or tap it and choose a spot. Guardians stand in front, ranged units behind.
tut5 Start the battle. Your units fight on their own; you watch and set the speed.
tut6 The shop has orbs, units and modules. Modules grow your board, Gold grows your army.
tut7 Spend Arkana to upgrade a module or open a slot. The forge is yours now.
tutSkip Skip Tutorial
tutReplay Replay Tutorial
tutDone Tutorial complete. Happy forging!
help1 Drop an orb: the portal sets the class, crystals the element, energy the stars.
help2 Merge three units with the same name and stars. The highest level is 5 stars.
help3 Different units of the same element or class form bonds.
help4 When two different effects meet on one enemy, a reaction sparks.
help5 Red areas show before they strike. Plan your formation around them.
help6 The core does not heal between waves. Bosses and new regions repair it.
fps Frame {n} ms
power Power {n}
plusE +{n} energy
bootErr The game could not start. Try reloading the page.
discovered Discovered {n}/{m}
stat.speed Speed
stat.role Class
`;
