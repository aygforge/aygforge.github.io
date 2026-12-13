import Phaser from 'phaser';
import { audio, SFX } from '../platform/AudioService.js';
import { app } from '../game/AppState.js';
import { text } from '../ui/widgets.js';
import { queueEventManifests, ensureAnims } from '../events/EventAssets.js';
import { LM_EN } from '../lang.js';

const IMAGES = {
  chef: 'chefs/chef.png',
  tomato: 'enemies/tomato.png',
  pepper: 'enemies/pepper.png',
  egg: 'enemies/egg.png',
  potato: 'enemies/potato.png',
  armored_potato: 'enemies/armored_potato.png',
  salt: 'enemies/salt.png',
  giant_tomato: 'bosses/giant_tomato.png',
  potato_king: 'bosses/potato_king.png',
  mushroom: 'enemies/mushroom.png',
  mushroom_guard: 'enemies/mushroom_guard.png',
  onion: 'enemies/onion.png',
  giant_mushroom: 'bosses/giant_mushroom.png',
  dish_omelet: 'kitchen/dish_omelet.png',
  // V1.0 chapter 4–12 enemies, bosses, dishes
  broccoli: 'enemies/broccoli.png',
  carrot: 'enemies/carrot.png',
  cheese: 'enemies/cheese.png',
  chili: 'enemies/chili.png',
  dough: 'enemies/dough.png',
  eggplant: 'enemies/eggplant.png',
  garlic: 'enemies/garlic.png',
  glazed_tomato: 'enemies/glazed_tomato.png',
  leek: 'enemies/leek.png',
  noodle: 'enemies/noodle.png',
  olive: 'enemies/olive.png',
  pastry: 'enemies/pastry.png',
  pickle: 'enemies/pickle.png',
  rice: 'enemies/rice.png',
  royal_mushroom: 'enemies/royal_mushroom.png',
  royal_noodle: 'enemies/royal_noodle.png',
  royal_tomato: 'enemies/royal_tomato.png',
  sauce: 'enemies/sauce.png',
  sesame: 'enemies/sesame.png',
  soy: 'enemies/soy.png',
  spice: 'enemies/spice.png',
  spinach: 'enemies/spinach.png',
  spiral: 'enemies/spiral.png',
  turmeric: 'enemies/turmeric.png',
  wrap: 'enemies/wrap.png',
  // V1.7 special-attack enemies (two wing frames for flyers), projectiles and class icons
  salt_sniper: 'enemies/salt_sniper.png',
  chili_artillery: 'enemies/chili_artillery.png',
  sauce_bomber: 'enemies/sauce_bomber.png',
  flying_mushroom: 'enemies/flying_mushroom.png',
  flying_mushroom_f2: 'enemies/flying_mushroom_f2.png',
  flying_sesame: 'enemies/flying_sesame.png',
  flying_sesame_f2: 'enemies/flying_sesame_f2.png',
  royal_flying_noodle: 'enemies/royal_flying_noodle.png',
  royal_flying_noodle_f2: 'enemies/royal_flying_noodle_f2.png',
  charging_olive: 'enemies/charging_olive.png',
  charging_carrot: 'enemies/charging_carrot.png',
  // V1.8-D episode 4 / 8 / 11 variants
  garlic_slinger: 'enemies/garlic_slinger.png',
  charging_broccoli: 'enemies/charging_broccoli.png',
  charging_potato: 'enemies/charging_potato.png',
  flying_tomato: 'enemies/flying_tomato.png',
  flying_tomato_f2: 'enemies/flying_tomato_f2.png',
  spice_dart: 'enemies/spice_dart.png',
  flying_rice: 'enemies/flying_rice.png',
  flying_rice_f2: 'enemies/flying_rice_f2.png',
  proj_garlic_clove: 'fx/proj_garlic_clove.png',
  proj_spice_dart: 'fx/proj_spice_dart.png',
  proj_salt: 'fx/proj_salt.png',
  proj_pepper_seed: 'fx/proj_pepper_seed.png',
  proj_sauce_ball: 'fx/proj_sauce_ball.png',
  ico_ranged: 'fx/ico_ranged.png',
  ico_flying: 'fx/ico_flying.png',
  ico_charger: 'fx/ico_charger.png',
  curry_sultan: 'bosses/curry_sultan.png',
  dough_golem: 'bosses/dough_golem.png',
  feast_lord: 'bosses/feast_lord.png',
  giant_wrap: 'bosses/giant_wrap.png',
  layered_borek: 'bosses/layered_borek.png',
  pan_guardian: 'bosses/pan_guardian.png',
  spaghetti_king: 'bosses/spaghetti_king.png',
  spicy_noodle_dragon: 'bosses/spicy_noodle_dragon.png',
  stew_golem: 'bosses/stew_golem.png',
  dish_borek: 'kitchen/dish_borek.png',
  dish_curry: 'kitchen/dish_curry.png',
  dish_feast: 'kitchen/dish_feast.png',
  dish_noodle: 'kitchen/dish_noodle.png',
  dish_pasta: 'kitchen/dish_pasta.png',
  dish_pizza: 'kitchen/dish_pizza.png',
  dish_special_pan: 'kitchen/dish_special_pan.png',
  dish_stew: 'kitchen/dish_stew.png',
  dish_wrap: 'kitchen/dish_wrap.png',
  oil_normal: 'oils/oil_normal.png',
  oil_big: 'oils/oil_big.png',
  oil_cold: 'oils/oil_cold.png',
  // V1.8-A pot objects, HUD stars, ability icons (tools/gen-v18.mjs)
  oil_bomb: 'oils/oil_bomb.png',
  oil_yellow_star: 'oils/star_yellow.png',
  oil_red_star: 'oils/star_red.png',
  oil_health_pickup: 'oils/health_pickup.png',
  hud_star_yellow: 'ui/hud_star_yellow.png',
  hud_star_red: 'ui/hud_star_red.png',
  ab18_attack_damage: 'ui/ab18_attack_damage.png',
  ab18_bounce: 'ui/ab18_bounce.png',
  ab18_claw_size: 'ui/ab18_claw_size.png',
  ab18_crit_chance: 'ui/ab18_crit_chance.png',
  ab18_crit_damage: 'ui/ab18_crit_damage.png',
  ab18_floor_is_lava: 'ui/ab18_floor_is_lava.png',
  ab18_frostbite: 'ui/ab18_frostbite.png',
  ab18_health_boost: 'ui/ab18_health_boost.png',
  ab18_knockback: 'ui/ab18_knockback.png',
  ab18_lifesteal: 'ui/ab18_lifesteal.png',
  ab18_multishot: 'ui/ab18_multishot.png',
  ab18_power_duo: 'ui/ab18_power_duo.png',
  ab18_recycling: 'ui/ab18_recycling.png',
  ab18_spiked_armor: 'ui/ab18_spiked_armor.png',
  ab18_split_shot: 'ui/ab18_split_shot.png',
  ab18_star_power: 'ui/ab18_star_power.png',
  cat_catch: 'ui/cat_catch.png',
  cat_attack: 'ui/cat_attack.png',
  cat_pan: 'ui/cat_pan.png',
  cat_defense: 'ui/cat_defense.png',
  cat_control: 'ui/cat_control.png',
  pan: 'kitchen/pan.png',
  dish_menemen: 'kitchen/dish_menemen.png',
  dish_fries: 'kitchen/dish_fries.png',
  flame1: 'kitchen/flame1.png',
  flame2: 'kitchen/flame2.png',
  bubble: 'kitchen/bubble.png',
  battle_bg: 'kitchen/battle_bg.png',
  counter: 'kitchen/counter.png',
  stove: 'kitchen/stove.png',
  pot: 'kitchen/pot.png',
  restaurant_bg: 'kitchen/restaurant_bg.png',
  // V1.2 UI icons
  ic_dungeon: 'ui/ic_dungeon.png',
  ic_energy: 'ui/ic_energy.png',
  ic_gear: 'ui/ic_gear.png',
  ic_hand: 'ui/ic_hand.png',
  ic_levels: 'ui/ic_levels.png',
  ic_parts: 'ui/ic_parts.png',
  ic_play: 'ui/ic_play.png',
  ic_quests: 'ui/ic_quests.png',
  ic_seal: 'ui/ic_seal.png',
  ic_settings: 'ui/ic_settings.png',
  ic_shop: 'ui/ic_shop.png',
  ic_star: 'ui/ic_star.png',
  ic_tower: 'ui/ic_tower.png',
  ic_upgrade: 'ui/ic_upgrade.png',
  flag_tr: 'ui/flag_tr.png',
  flag_en: 'ui/flag_en.png',
  heart: 'ui/heart.png',
  heart_empty: 'ui/heart_empty.png',
  shield: 'ui/shield.png',
  coin: 'ui/coin.png',
  star: 'ui/star.png',
  star_empty: 'ui/star_empty.png',
  fast: 'ui/fast.png',
  spark: 'ui/spark.png',
};

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  preload() {
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 150, height / 2, 4, 16, 0xffd84a).setOrigin(0, 0.5);
    this.add.rectangle(width / 2, height / 2, 304, 22).setStrokeStyle(2, 0xfff4dc);
    text(this, width / 2, height / 2 - 40, (LM_EN ? "Ladle Master" : 'Kepçe Ustası'), 30);
    this.load.on('progress', (v) => (bar.width = 300 * v));
    queueEventManifests(this); // seasonal events: manifest-driven assets (Event Asset Registry)
    this.load.setPath('assets/');
    this.load.atlas('pilot', 'ui/pilot.png', 'ui/pilot.json');
    for (const [k, f] of Object.entries(IMAGES)) this.load.image(k, f);
    for (const k of SFX) this.load.audio(k, `audio/${k}.wav`);
    this.load.audio('music', 'audio/music.wav');
  }
  create() {
    audio.attach(this.game, app.save.settings);
    ensureAnims(this); // event sprite-sheet animations (from the manifest)
    this.scene.start('Menu');
  }
}
