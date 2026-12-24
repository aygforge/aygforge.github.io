// Ten milestone machines and twenty star liveries. Skins never touch stats.
export const VACUUMS = Object.freeze([
  ['M01', 'Mini', 'Mini Sweep', 0, 1, 0, 1], ['M02', 'Ev Ustası', 'Home Pro', 20, 1.12, 2, 1.01], ['M03', 'Turbo', 'Turbo Sweep', 40, 1.26, 4, 1.02],
  ['M04', 'Cyclone', 'Cyclone', 60, 1.42, 5, 1.04], ['M05', 'Endüstri', 'Industrial', 80, 1.61, 7, 1.05], ['M06', 'Road Master', 'Road Master', 100, 1.82, 9, 1.07],
  ['M07', 'Titan', 'Titan', 120, 2.06, 10, 1.08], ['M08', 'Vortex', 'Vortex', 140, 2.32, 12, 1.1], ['M09', 'Gravity', 'Gravity', 160, 2.62, 14, 1.12], ['M10', 'Nova', 'Nova', 180, 2.95, 16, 1.15],
].map(([id, tr, en, unlock, power, range, speed], i) => Object.freeze({ id, i, tr, en, unlock, power, range, speed })));

export const SKINS = Object.freeze([
  ['SK01', 15, 'Nane', 'Mint'], ['SK02', 30, 'Şeftali', 'Peach'], ['SK03', 45, 'Gece Mavisi', 'Midnight Blue'], ['SK04', 60, 'Arı', 'Bumblebee'], ['SK05', 90, 'Okyanus', 'Ocean'],
  ['SK06', 120, 'Karamel', 'Caramel'], ['SK07', 150, 'Karpuz', 'Watermelon'], ['SK08', 180, 'Gökkuşağı', 'Spectrum'], ['SK09', 210, 'Krom', 'Chrome'], ['SK10', 240, 'Kiraz', 'Cherry'],
  ['SK11', 270, 'Asfalt', 'Asphalt'], ['SK12', 300, 'Bakır', 'Copper'], ['SK13', 330, 'Buzul', 'Glacier'], ['SK14', 360, 'Çöl', 'Desert'], ['SK15', 390, 'Nostalji', 'Retro Cream'],
  ['SK16', 420, 'Orman', 'Forest'], ['SK17', 450, 'Galaksi', 'Galaxy'], ['SK18', 480, 'İnci', 'Pearl'], ['SK19', 540, 'Şampiyon', 'Champion'], ['SK20', 600, 'Altın Nova', 'Golden Nova'],
].map(([id, stars, tr, en], i) => Object.freeze({ id, i, stars, tr, en })));
