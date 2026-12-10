// data/episodes.js — migrated from DeliveRogue.html (Phase 01 Core Migration); playable flags updated in Phase 06 / 07.
// District identity / themes live in data/districts.js; chapter lists in data/chapters.js.

/** Episodes (Coffee + BRG / SUS / DON playable since Phase 06; DES / PIZ / VEG since Phase 07; FSH / KUM / TAC since Phase 08). */
export const EPISODES = [
  { id: 'coffee', name: 'Coffee District', n: 1, playable: true },
  { id: 'burger', name: 'MegaBoyBurger', n: 2, playable: true },
  { id: 'sushi', name: 'Asabi Sushi', n: 3, playable: true },
  { id: 'doner', name: 'Dönerse Senindir', n: 4, playable: true },
  { id: 'dessert', name: 'Çok Şeker Patisserie', n: 5, playable: true },
  { id: 'pizza', name: 'Ekşimaya', n: 6, playable: true },
  { id: 'veg', name: 'Fazla Yeşil', n: 7, playable: true },
  { id: 'fish', name: 'Dümen Restoran', n: 8, playable: true },
  { id: 'kumpir', name: 'Kumpir Komutanlığı', n: 9, playable: true },
  { id: 'taco', name: 'Taco Tornado', n: 10, playable: true },
];
