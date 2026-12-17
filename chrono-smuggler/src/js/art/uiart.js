/* Hand-authored 5x7 pixel heading font (Latin + Turkish capitals) and
 * 16x16 UI icons. Rendered to canvases / data URLs once and cached. */
(function (G) {
  'use strict';
  const CS = G.CS, Art = CS.Art;
  const F = {
    A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
    C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'], D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
    E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
    G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'], H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'], J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
    K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'], L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
    O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'], R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
    S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
    W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'], X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
    Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'], Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
    '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'], '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'], '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
    '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'], '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
    '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'], '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
    '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'], '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
    'Ç': ['.###.', '#...#', '#....', '#....', '#...#', '.###.', '..#..'], 'Ğ': ['.###.', '.....', '.###.', '#....', '#.###', '#...#', '.###.'],
    'İ': ['..#..', '.....', '.###.', '..#..', '..#..', '..#..', '.###.'], 'Ö': ['#...#', '.....', '.###.', '#...#', '#...#', '#...#', '.###.'],
    'Ş': ['.####', '#....', '.###.', '....#', '####.', '..#..', '.#...'], 'Ü': ['#...#', '.....', '#...#', '#...#', '#...#', '#...#', '.###.'],
    ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'], '.': ['.', '.', '.', '.', '.', '.', '#'], ',': ['..', '..', '..', '..', '..', '.#', '#.'],
    '!': ['#', '#', '#', '#', '#', '.', '#'], '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'], ':': ['.', '#', '.', '.', '.', '#', '.'],
    '-': ['....', '....', '....', '####', '....', '....', '....'], "'": ['#', '#', '.', '.', '.', '.', '.'], '&': ['.##..', '#..#.', '.##..', '.#...', '#.#.#', '#..#.', '.##.#'],
    '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'], '(': ['.#', '#.', '#.', '#.', '#.', '#.', '.#'], ')': ['#.', '.#', '.#', '.#', '.#', '.#', '#.'],
    '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'], '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '.#.##', '#..##'], '#': ['.#.#.', '#####', '.#.#.', '.#.#.', '#####', '.#.#.', '.....'],
    '×': ['.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '.....'],
  };
  const map = { 'Â': 'A', 'Î': 'İ', 'Û': 'U', 'É': 'E', 'Á': 'A' };
  Art.FONT = F;
  /* draw text into a canvas: 1px glyph pixels, 1px spacing, optional drop shadow */
  const textCache = {};
  Art.pixelText = function (str, color, shadow) {
    const s = String(str).toLocaleUpperCase(CS.i18n && CS.i18n.lang === 'tr' ? 'tr-TR' : 'en-US');
    const key = s + '|' + color + '|' + shadow;
    if (textCache[key]) return textCache[key];
    const glyphs = [...s].map((ch) => F[ch] || F[map[ch]] || F['?']);
    const w = glyphs.reduce((a, g) => a + g[0].length + 1, 0) + 1, h = 9;
    const c = Art.canvas(Math.max(1, w), h), g = c.getContext('2d');
    let x = 0;
    glyphs.forEach((gl) => {
      for (let y = 0; y < 7; y++) for (let i = 0; i < gl[y].length; i++) if (gl[y][i] === '#') {
        if (shadow) { g.fillStyle = shadow; g.fillRect(x + i + 1, y + 1, 1, 1); }
      }
      x += gl[0].length + 1;
    });
    x = 0;
    glyphs.forEach((gl) => {
      for (let y = 0; y < 7; y++) for (let i = 0; i < gl[y].length; i++) if (gl[y][i] === '#') { g.fillStyle = color; g.fillRect(x + i, y, 1, 1); }
      x += gl[0].length + 1;
    });
    textCache[key] = c;
    return c;
  };
  Art.pixelTextURL = (str, color, shadow) => {
    const k = 'u|' + str + '|' + color + '|' + shadow;
    return textCache[k] || (textCache[k] = Art.pixelText(str, color, shadow).toDataURL());
  };

  /* ---------- 16x16 UI icons ---------- */
  const PAL = {
    k: '#2a2130', w: '#fbfaf2', y: '#f4c53a', Y: '#b8862a', o: '#e8892e', r: '#d23a3a', R: '#8a1e28', g: '#4fb05a', G: '#2c6a38',
    b: '#4a90d8', B: '#24508a', c: '#7ad8ff', C: '#2a8ab8', p: '#a868d8', P: '#5a3088', s: '#c0c8d4', S: '#6a7482', n: '#a87444', N: '#5e3b24',
    t: '#e6d3a3', T: '#b09a6a', m: '#e04cb0', l: '#8a98b8', d: '#3a3448',
  };
  const ICONS = {
    coin: ['......kkkk......', '....kkyyyykk....', '...kyyyyyyyyk...', '..kyywwyyyyyYk..', '..kywyyYYYyyYk..', '.kyyyyYyyyYyyYk.', '.kyyyyYyyyyyyYk.', '.kyyyyyYYYyyyYk.', '.kyyyyyyyyYyyYk.', '.kyyyyYyyyYyyYk.', '..kyyyyYYYyyYk..', '..kyyyyyyyyYYk..', '...kYyyyyyYYk...', '....kkYYYYkk....', '......kkkk......', '................'],
    crystal: ['.......kk.......', '......kcck......', '.....kcwcck.....', '....kcwcccCk....', '...kcwccccCCk...', '..kccwcccCCCCk..', '..kcccccCCCCCk..', '..kkkkkkkkkkkk..', '..kCcccccCCCCk..', '...kCccccCCCk...', '....kCcccCCk....', '.....kCccCk.....', '......kCCk......', '.......kk.......', '................', '................'],
    rep: ['.......kk.......', '.......kyk......', '......kyyk......', '......kyyyk.....', 'kkkkkkkyyyykkkkk', 'kyyyyyywyyyyyyYk', '.kyyyyywyyyyyYk.', '..kyyyyyyyyyYk..', '...kyyyyyyyYk...', '...kyyyyyyyYk...', '..kyyyYkkYyyYk..', '..kyyYk..kYyYk..', '.kyyYk....kYYk..', '.kyYk......kYk..', '.kkk........kk..', '................'],
    sun: ['.......kk.......', '...k...yy...k...', '....k......k....', '......kkkk......', '.....kyyyyk.....', '....kyywyyYk....', 'kyy.kywyyyYk.yyk', 'kyy.kyyyyyYk.yyk', '....kyyyyYYk....', '.....kyYYYk.....', '......kkkk......', '....k......k....', '...k...yy...k...', '.......kk.......', '................', '................'],
    moon: ['................', '.....kkkk.......', '...kkccck.......', '..kccck.........', '.kcck...........', '.kcck...........', 'kcck............', 'kcck............', 'kcck...........k', 'kccck.........kk', '.kccck.......kck', '.kCccckkkkkkkcck', '..kCCccccccccck.', '...kkCCcccccck..', '.....kkkkkkkk...', '................'],
    gear: ['......kkkk......', '...kk.kssk.kk...', '..ksskkssskssk..', '..kssssssssssk..', '...ksssSSSssk...', '.kksssk..kssskk.', 'kssssk....ksssSk', 'kssssk....kssSSk', '.kksssk..ksSSkk.', '...ksssSSSSSk...', '..kssssssSSSSk..', '..ksskSSSkSSSk..', '...kk.kSSk.kk...', '......kkkk......', '................', '................'],
    book: ['................', '.kkkkkkk.kkkkkk.', 'krrrrrrrkwwwwwwk', 'krRrrrrrkwttttwk', 'krRrrrrrkwwwwwwk', 'krRrrrrrkwttttwk', 'krRryyrrkwwwwwwk', 'krRryyrrkwtttwwk', 'krRrrrrrkwwwwwwk', 'krRrrrrrkwttttwk', 'krRrrrrrkwwwwwwk', 'krRrrrrrkwttwwwk', 'kRRRRRRRkwwwwwwk', '.kkkkkkkkkkkkkk.', '................', '................'],
    news: ['................', '.kkkkkkkkkkkkk..', '.kwwwwwwwwwwwwk.', '.kwkkkkkkkkkkwk.', '.kwwwwwwwwwwwwk.', '.kwkkkkwtttttwk.', '.kwkddkwwwwwwwk.', '.kwkddkwtttttwk.', '.kwkkkkwwwwwwwk.', '.kwwwwwwtttttwk.', '.kwttttwwwwwwwk.', '.kwwwwwwtttttwk.', '.kwttttwwwwwwwkk', '.kwwwwwwwwwwwwwk', '..kkkkkkkkkkkkk.', '................'],
    scroll: ['................', '..kkkkkkkkkkk...', '.ktttttttttTTk..', '.kTkkkkkkkkkTk..', '..ktttttttttk...', '..ktkkkkkktTk...', '..ktttttttttk...', '..ktkkkkktttk...', '..ktttttttttk...', '..ktkkkkkkttk...', '..ktttttttttk...', '..ktkkkkttttk...', '.kkkkkkkkkkkkk..', '.kTttttttttTTk..', '..kkkkkkkkkkk...', '................'],
    target: ['.....kkkkkk.....', '...kkrrrrrrkk...', '..krrwwwwwwrrk..', '.krwwrrrrrrwwrk.', '.krwrrwwwwrrwrk.', 'krwrrwrrrrwrrwrk', 'krwrwrrkkrrwrwrk', 'krwrwrkyykrwrwrk', 'krwrwrkyykrwrwrk', 'krwrwrrkkrrwrwrk', 'krwrrwrrrrwrrwrk', '.krwrrwwwwrrwrk.', '.krwwrrrrrrwwrk.', '..krrwwwwwwrrk..', '...kkrrrrrrkk...', '.....kkkkkk.....'],
    crow: ['................', '.....kkkk.......', '....kddddk......', '...kdwkdddk.....', 'kkkdddddddk.....', '.kokdddddddk....', '..kkddddddddk...', '....kddddddddkk.', '....kdddddddddk.', '.....kdddddddk..', '......kddddkk...', '.......kokk.....', '......kokok.....', '................', '................', '................'],
    wrench: ['..........kkk...', '.........ksssk..', '........ksk.kk..', '........ksk.....', '.......kssk..kk.', '......kssssk.ksk', '.....ksSkssssssk', '....ksSk.kssssk.', '...ksSk...kkkk..', '..ksSk..........', '.ksSk...........', 'ksSk............', 'kSk.............', '.k..............', '................', '................'],
    claw: ['.....kkkkkk.....', '.....kllllk.....', '......kssk......', '......kssk......', '....kkkkkkkk....', '...kllllllllk...', '...klrrrrrrlk...', '...kkllllllkk...', '..ksk......ksk..', '..ksk......ksk..', '.ksk........ksk.', '.ksk........ksk.', '.kssk......kssk.', '..kssk....kssk..', '...kk......kk...', '................'],
    lock: ['................', '.....kkkkkk.....', '....ksssssSk....', '...ksk....kSk...', '...ksk....kSk...', '...ksk....kSk...', '..kkkkkkkkkkkk..', '..kyyyyyyyyyYk..', '..kyywwyyyyyYk..', '..kyyyykkyyyYk..', '..kyyyykkyyyYk..', '..kyyyyykyyyYk..', '..kyyyyyyyyyYk..', '..kYYYYYYYYYYk..', '...kkkkkkkkkk...', '................'],
    check: ['................', '................', '.............kk.', '............kgk.', '...........kggk.', '..........kggk..', '.kk......kggk...', 'kggk....kggk....', 'kgggk..kggk.....', '.kgggkkggk......', '..kgggggk.......', '...kgggk........', '....kgk.........', '.....k..........', '................', '................'],
    cross: ['................', '.kk.........kk..', 'krrk.......krrk.', '.krrk.....krrk..', '..krrk...krrk...', '...krrk.krrk....', '....krrkrrk.....', '.....krrrk......', '....krrkrrk.....', '...krrk.krrk....', '..krrk...krrk...', '.krrk.....krrk..', 'krrk.......krrk.', '.kk.........kk..', '................', '................'],
    pause: ['................', '................', '...kkkk..kkkk...', '...kwwk..kwwk...', '...kwwk..kwwk...', '...kwwk..kwwk...', '...kwwk..kwwk...', '...kwwk..kwwk...', '...kwwk..kwwk...', '...kwwk..kwwk...', '...kwwk..kwwk...', '...kwwk..kwwk...', '...kkkk..kkkk...', '................', '................', '................'],
    sound: ['................', '......kk........', '.....kwk....k...', '....kwwk.....k..', 'kkkkwwwk..k...k.', 'kwwwwwwk...k..k.', 'kwwwwwwk...k..k.', 'kwwwwwwk...k..k.', 'kwwwwwwk...k..k.', 'kkkkwwwk..k...k.', '....kwwk.....k..', '.....kwk....k...', '......kk........', '................', '................', '................'],
    bag: ['................', '.....kkkkkk.....', '....kN....Nk....', '....kN....Nk....', '..kkkkkkkkkkkk..', '.knnnnnnnnnnnNk.', '.knnnnnnnnnnnNk.', '.knnnnkyykknnNk.', '.knnnnkyykknnNk.', '.knnnnnkknnnnNk.', '.knnnnnnnnnnnNk.', '.knnnnnnnnnnnNk.', '.kNNNNNNNNNNNNk.', '..kkkkkkkkkkkk..', '................', '................'],
    clock: ['.....kkkkkk.....', '...kkwwwwwwkk...', '..kwwwwkwwwwwk..', '.kwwwwwkwwwwwwk.', '.kwwwwwkwwwwwwk.', 'kwwwwwwkwwwwwwwk', 'kwwwwwwkwwwwwwwk', 'kwkwwwwkkkkwwkwk', 'kwwwwwwwwwwwwwwk', 'kwwwwwwwwwwwwwwk', '.kwwwwwwwwwwwwk.', '.kwwwwwwwwwwwwk.', '..kwwwwwkwwwwk..', '...kkwwwwwwkk...', '.....kkkkkk.....', '................'],
    trophy: ['................', '..kkkkkkkkkkkk..', 'kkkyyyyyyyyyYkkk', 'kykyywyyyyyyYkyk', 'kykyywyyyyyyYkyk', '.kkyyyyyyyyyYkk.', '...kyyyyyyyYk...', '....kyyyyyYk....', '.....kYyyYk.....', '......kyYk......', '......kyYk......', '....kkkkkkkk....', '....kYYYYYYk....', '...kkkkkkkkkk...', '................', '................'],
    shop: ['................', '..kkkkkkkkkkkk..', '.krrwwrrwwrrwwk.', 'krrwwrrwwrrwwrrk', 'kkkkkkkkkkkkkkkk', '.knnnnnnnnnnnnk.', '.kncccknnkkkkkk.', '.kncwckknkNNNNk.', '.knccckknkNNNNk.', '.kkkkkkknkNNyNk.', '.knnnnnnnkNNNNk.', '.knnnnnnnkNNNNk.', 'kkkkkkkkkkkkkkkk', '................', '................', '................'],
    flask: ['................', '.....kkkkkk.....', '......kwwk......', '......kwwk......', '......kwwk......', '.....kwwwwk.....', '....kwwwwwwk....', '...kwwwwwwwwk...', '..kmmmmmmmmmmk..', '.kmmwmmmmmmmmmk.', '.kmmmmmmmmmmmmk.', '.kmmmmmmmwmmmmk.', '.kPmmmmmmmmmmPk.', '..kkkkkkkkkkkk..', '................', '................'],
    arrow: ['................', '................', '.......kk.......', '.......kwk......', '.......kwwk.....', 'kkkkkkkkwwwk....', 'kwwwwwwwwwwwk...', 'kwwwwwwwwwwwwk..', 'kwwwwwwwwwwwk...', 'kkkkkkkkwwwk....', '.......kwwk.....', '.......kwk......', '.......kk.......', '................', '................', '................'],
    door: ['....kkkkkkkk....', '...knnnnnnnnk...', '...knNNNNNNnk...', '...knNnnnnNnk...', '...knNnnnnNnk...', '...knNNNNNNnk...', '...knnnnnnnnk...', '...knNNNNNNnk...', '...knNnnnyNnk...', '...knNnnnnNnk...', '...knNnnnnNnk...', '...knNNNNNNnk...', '...knnnnnnnnk...', '..kkkkkkkkkkkk..', '................', '................'],
    star: ['.......kk.......', '......kyyk......', '......kyyk......', '.....kyyyyk.....', 'kkkkkkyyyykkkkkk', 'kyyyyyywyyyyyyyk', '.kyyyyywyyyyyyk.', '...kyyyyyyyyk...', '....kyyyyyyk....', '...kyyyyyyyyk...', '...kyyykkyyyk...', '..kyyk....kyyk..', '..kkk......kkk..', '................', '................', '................'],
    globe: ['.....kkkkkk.....', '...kkbbbbbbkk...', '..kbbggbbbbbbk..', '.kbbgggbbggbbbk.', '.kbgggggbgggbbk.', 'kbbbgggbbbggbbbk', 'kbbbbgbbbbbbbbbk', 'kbbbbbbbbggbbbbk', 'kbbbbbbbgggbbbbk', 'kbbbggbbbggbbbbk', '.kbgggbbbbbbbbk.', '.kbbggbbbbbbbbk.', '..kbbbbbbbbbbk..', '...kkbbbbbbkk...', '.....kkkkkk.....', '................'],
    search: ['................', '....kkkkk.......', '...kccccck......', '..kcwwccccck....', '..kcwcccccck....', '..kcccccccck....', '..kcccccccck....', '..kcccccccck....', '...kcccccck.....', '....kkkkkkNk....', '..........kNNk..', '...........kNNk.', '............kNNk', '.............kk.', '................', '................'],
  };
  Art.UI_ICONS = Object.keys(ICONS);
  const urlCache = {};
  Art.uiIcon = function (name) {
    if (urlCache[name]) return urlCache[name];
    const rows = ICONS[name] || ICONS.cross;
    const c = Art.canvas(16, 16), g = c.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); } }));
    urlCache[name] = c.toDataURL();
    return urlCache[name];
  };
  Art.uiIconCanvas = function (name) {
    const rows = ICONS[name] || ICONS.cross;
    const c = Art.canvas(16, 16), g = c.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); } }));
    return c;
  };
})(typeof window !== 'undefined' ? window : globalThis);
