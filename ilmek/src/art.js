// İLMEK / art.js: bütün görseller burada, harf harf dokunmuş yarım motifler.
// Her satır sol yarıdır; son sütun simetri eksenidir.
const PAL = {
  k: '#1c1310', w: '#efe2c4', W: '#fffaf0', r: '#c02a2f', R: '#741a22', o: '#e06a2a', y: '#eeb232', Y: '#ffe08a',
  g: '#4a8f55', G: '#22493a', t: '#35b3a6', T: '#1c6166', b: '#2f5cb0', B: '#182c5c', l: '#8cc4ec', p: '#7c2f62', P: '#e2788e',
  n: '#8a5431', N: '#4c2b1b', s: '#b3a894', S: '#645a52', e: '#cda066', v: '#9a7fb8', V: '#4f3a66', d: '#d8ccb0', D: '#8f8471',
};
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const RGB = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, hex(v)]));

const ART = {
/* ---------- KURT: hızlı diş ---------- */
kurt1: `
......k
.....bl
.....bl
b...bbl
bb..bbb
blbbYbb
.bbbbbb
...bbbw
bb..bbw
.bbbbwb
..bbwbb
....bwb
....bbw
..bbbwb
.bbbbbw
bb..bbb
.....bb
....bbb
.....bl
......l`,
kurt2: `
.........k
........kl
.......bll
..b....bll
..bb..bbbl
..blb.bbbb
..bllbbYbb
...bbbYYbb
....bbbbbb
.w...bbbbw
bbb..bbbwl
.bbbbbbwlb
..bbbbbbwl
......bbbw
......bbwl
......bwlb
.w..bbbbwl
bbbbbbbbbw
.bbbb.bbbb
.......bbb
......bbbb
.....bblbb
......bblb
.......bbl
.........l`,
kurt3: `
...............k
..............kk
.............lll
............blll
...b........bbll
...bb......bbbbl
...blb.....bbbbb
...bllb..bbbbbbb
...bbllbbbbYYbbb
....bblbbbbYkbbb
.....bbbbbbbbbbb
......bbbbbbbbbb
.........bbbbbbw
..w.......bbbbwl
.wbb..bb.bbbbwly
wbbbbbbbbbbbwlyr
.lbbbblbbbbbbwly
..lbbb.bbbbbbbwl
.........bbbbbbw
..........bbbbbb
..........bbbwbw
..........bbwlwb
..........bwlylw
..w......bbbwlwb
.wbb..bbbbbbbwbb
wbbbbbbbbbbbbbbb
.lbbbbblb.bbbbbb
..lbbb.....bbbbb
............bbbb
...........bblbb
..........bblwbb
..........blwlbb
..........bblwbl
...........bblwl
............bbll
..............ll`,
/* ---------- KOÇ: tos ve set ---------- */
koc1: `
..www....
.wyywww..
wyw.wyyw.
wy...wyww
wyw..eeee
.wyw.ekee
..w..eeee
......eew
.ee.eeewr
eeeeewwrw
...eewrrr
...eewwrw
...eeewwr
.eeeeewww
eee.eeeww
e.....eee
.......ee`,
koc2: `
...wwww....
..wyyyyww..
.wyywwyyyw.
wyyw..wyyww
wyw....wyyy
wyyw..eeeyy
.wyyw.ekeee
..ww..eeeee
.......eeek
..e...eeeew
.eee.eeeewr
eeeeeeewwrw
.eeeeeewrrr
....eewwrrw
....eewrrwy
....eewwrrw
...eeeewwrr
.eeeeeeewwr
eeeeeeeeeww
.eee..eeeee
..e.....eee
.........ee`,
koc3: `
....wwwwww......
..wwyyyyyyww....
.wyyyyyyyyyyw...
.wyyowwwwoyyyw..
wyyow....woyyww.
wyyw..ww..woyyww
wyyw.wyyw..woyyy
wyyow.wyw..eeeyy
.wyyowyyw.eeeeee
.wwyyyyw..ekkeee
...wwww...ekWeee
..........eeeeee
...........eeeek
....e.....eeeeek
...eee..eeeeeeew
..eeeeeeeeeewwwr
.eeeeeeeeewwrrrw
eeeeee.eeewrrwww
nee...eeewwrwwyr
......eeewrrwyrr
......eeewwrwwyr
......eeeewrrwww
.......eeewwrrrw
...e..eeeeewwwrr
..eeeeeeeeeeewww
.eeeeeeeeeeeeeww
eeeeee.eeeeeeeee
nee......eeeeeee
...........eeeee
.............eee
..............ee`,
/* ---------- GÖZ: ışın ---------- */
goz1: `
.......b
......bb
b....bbW
bb..bbWW
..bbbWWl
..bbWWll
.bbWWllb
bbWWllbk
.bbWWllb
..bbWWll
..bbbWWl
bb..bbWW
b....bbW
......bb
.b...b.b
.bb..b..
..b.....`,
goz2: `
..........y
.........yb
........bbb
b......bbbW
bb....bbbWW
.bb..bbbWWW
..b.bbbWWWl
...bbbWWWll
..bbbWWWllb
.bbbWWWllbb
bbbWWWllbbk
bbWWWllbbkk
bbbWWWllbbk
.bbbWWWllbb
..bbbWWWllb
...bbbWWWll
..b.bbbWWWl
.bb..bbbWWW
bb....bbbWW
b..b...bbbW
...bb...bbb
....b..b.yb
.......bb.y
........b..`,
goz3: `
..............y
.............yy
......y.....ybb
.....yb....bbbb
b.....bb..bbbbW
bb.....b.bbbbWW
ybb.....bbbbWWW
..bb...bbbbWWWl
...bb.bbbbWWWll
....bbbbbWWWlll
.....bbbWWWlllb
....bbbWWWlllbb
..bbbbWWWlllbbb
ybbbbWWWlllbbbk
bbbbWWWlllbbbkk
bbbWWWlllbbbkkW
bbbbWWWlllbbbkk
ybbbbWWWlllbbbk
..bbbbWWWlllbbb
....bbbWWWlllbb
.....bbbWWWlllb
....bbbbbWWWlll
...bb.bbbbWWWll
..bb...bbbbWWWl
ybb.....bbbbWWW
bb...b...bbbbWW
b....yb...bbbbW
......yb...bbbb
...........bybb
..........bb.yy
.........yb...y
..........y....`,
/* ---------- AKREP: zehir ---------- */
akrep1: `
.kk......
k.kk.....
kk.k.....
.kkk.....
..kk...oo
...kk.ooo
....kooYo
o....oooo
.oo.ooook
...oooook
.oooooook
o..oooook
.oo.ooook
o....oook
......ook
......ooo
.....oo..
.....o...
.....oo..
......kkk`,
akrep2: `
..kkk......
.kk.kk.....
kk...kk....
kkk.kkk....
.kkkkk.....
...kkk...oo
....kkk.ooo
.....kkoooo
o.....oooYo
.oo...ooooo
...ooooooko
.....oooook
.ooooooooko
o....oooook
...oooooook
.oo..oooook
o.....oookk
.......oook
.......oooo
......ooo..
.....oo....
.....oo....
.....ooo...
......oookk
........kkk`,
akrep3: `
...kkkk.........
..kkykkk........
.kky..kkk.......
kky....kk.......
kkk..kkkk.......
.kkkkkkkk.......
..kkkkkk........
....kkkk......oo
......kkk...oooo
.......kkk.ooooo
o.......kkoooYYo
yo.......ooooYoo
.ooo.....ooooooo
...ooo..oooooook
.....oooooookkoo
o.......ooookoko
yoo...oooookkooy
..oooooooooookoy
........ooookkoo
o....ooooooookok
yoo.ooo.oooookko
..ooo....ooookok
.........ooookko
o......oooooookk
yoo..ooo..oooook
..ooo......ooook
...........ooooo
..........oooo..
.........ooo....
........ooo.....
........ooo.....
........oooo....
.........oookkkk
...........kkkyy
..............yy`,
/* ---------- KUŞ: tüy yağmuru ---------- */
kus1: `
.........y
........tt
........kt
........tt
.......ttt
t...ttttty
tttttttttt
YtYttttttY
.t.YtYtttt
....t.YttY
.......ttt
......ttYt
......t.tt
.....t...t`,
kus2: `
............y
...........yy
..........ttt
..........tkt
..........ttt
.........tttt
t....tttttttY
tttttttttttYt
YtttttttttttY
.YtYtttttttYt
..t.YtYttttty
......tYttttt
........YtttY
.........tttt
........tttYt
.......tttYtt
.......tY.ttt
......tY..tYt
...........Yt`,
kus3: `
..................y
.................yy
................yyr
...............tttr
...............tkkt
...............tWkt
...............tttt
..............ttttt
t........ttttttttty
tt...ttttttttttttyY
ttttttttttttttttyYr
YtttttttttttttttyYr
YYtttttttttttttttyY
.oYYttttttttttttyYr
..oYYttYttttttttyYr
...oYtYoYYttttttty.
....ooY.oYYttttttty
.....o...oYttYttttY
..........oYYoYtttt
...........oo.Ytttt
.............ttttYt
............tttYttY
...........tttYtttt
..........tttY.tttY
..........ttY..ttYt
.........tty...tYtt
.........ty....Yttt
................ytt
.................yt`,
/* ---------- ELİBELİNDE: ana ---------- */
eli1: `
.......w
......ww
......rr
.....rry
......rr
.rrr...r
rr.rrrrr
r...rrrw
rr...rrr
.rr.rrwr
...rrrrw
...rrwrr
..rrrrwr
..rrwrrw
.rrwrwrr
.rrrrrrr
.ww.ww.w`,
eli2: `
..........w
........www
.......wwyw
........rrr
.......rryy
.......rryy
........rrr
..rrr....rr
.rrwrrrrrrr
rrw..rrrrwr
rr....rrwyw
rrw...rrrwr
.rrwrrrrrrr
...rr..rrwr
......rrwrw
.....rrrrwr
....rrwrwrr
....rrrwrrw
...rrwrrrwr
..rrwrwrwrr
..rrrrrrrrr
..yyyyyyyyy
..w.w.w.w.w`,
eli3: `
...............y
............y.yy
...........yywww
...........wwwyw
..........wwyywy
...........rrrrr
..........rrryyy
..........rryyky
..........rryyyy
...........rrrrr
....rrr......rrr
..rrrwrrr...rrrr
.rrwwwwrrrrrrrrr
rrwwyywwrrrrrwrr
rwwy..yww.rrwyww
rwwy...yw.rwwyyr
rrwwy..ww.rrwyww
.rrwwyww.rrrrwrr
..rrwwwrrrrrrrrr
....rrrrr..rrwrr
..........rrwyww
.........rrrrwrr
........rrwrrrrw
.......rrwywrrwy
......rrrrwrrrrw
.....rrwrrrrwrrr
....rrwywrrwywrr
...rrrrwrrrrwrrw
..rrwrrrrwrrrrwy
..rwywrrwywrrrrw
..rrrrrrrrrrrrrr
..yryryryryryryr
..yyyyyyyyyyyyyy
..w.w.w.w.w.w.w.`,
/* ---------- EJDER: ateş ---------- */
ejder1: `
.....g.gg
.y...gggy
.gy..gYgg
.ggg.gggg
g.gggggoo
gg..ggggo
.gggggggy
y..gggggo
gg.ggggyo
ggggggggo
.gg.ggggy
....ggggo
.gg..gggy
gggggggoo
g.gg..ggg
......ggo
.....gg..
......ggy`,
ejder2: `
......y..ggg
......gggggg
.......gggyg
.y.....gYYgg
.gy....ggggg
.ggg...ggggo
g.ggg.ggggoo
gg.gggggggoy
ggg..ggggggo
yggggggggyoo
.yggggggggyo
..y.ggggggoy
gg...gggggyo
gggggggggooy
yggg.gggggyo
.y....ggggoy
.......ggggo
.ggg..gggggy
ggggggggggoo
yg..yggggggy
.........ggo
.......ggg..
......ggg...
.......gggy.
.........ggy`,
ejder3: `
.........y....ggg
.........gy..gggg
.........ggggggyg
..........ggggggg
...........gYYggg
...........gkYggg
............ggggo
y...........ggggo
gy...........gggo
ggy.........ggggy
gGgy.......gggggo
gGGgg.....gggggoo
ggGGgg..gggggggoy
gGGGGggggggggggoo
ggGGGGggGggggggyo
gyGGgGGGGgggggooy
yggGGggGGGggggoyo
.gyGGGggGGggggooy
.y.ggGGgggggggyoo
...yggggg..ggggoy
....y.gg...ggggoo
......y....ggggyo
..gg......gggggoo
.gggg...ggggggooy
ggggggggggggggyoo
yggy.ggggggggggoy
y.y...yy..gggggoo
...........ggggyo
............ggggo
............ggggy
...........gggg..
..........gggg...
..........ggg....
..........gggg..o
...........gggggy
.............gyyy
..............yyy`,
/* ---------- YILDIZ ve SANDIK ---------- */
yildiz: `
........y
.......yY
.......yY
.....y.yY
..yyyyyYW
...yYYYWW
....yYWWr
yyyyYWWrr
.yYYWWrry
yyyyYWWrr
....yYWWr
...yYYYWW
..yyyyyYW
.....y.yY
.......yY
.......yY
........y`,
sandik: `
..yyyyyyy
.ynnnnnnn
ynnwnnnwn
ynwrwnwrw
ynnwnnnwn
ynnnnnnnn
yyyyyyyyy
yNNNNNyYY
yyyyyyyYk
yNNNNNyYY
ynnnnnnyy
ynnwnnnnn
ynwrwnnwn
ynnwnnwrw
ynnnnnnwn
.yyyyyyyy
..NN....N`,
/* ---------- DÜŞMANLAR ---------- */
guveA: `
d....
dd..d
ddDdS
DddSS
.dDSk
..dSS
.dd.S
.d..D`,
guveB: `
.....
....d
..dDS
.dddS
ddDSk
dDdSS
.d..S
....D`,
tirtilA: `
..sW
.sWW
.kWW
..WW
.sWW
.DDD
.sWW
..WW
.sWW
..DD
...s`,
tirtilB: `
...s
..WW
.kWW
.sWW
..WW
.DDD
..WW
.sWW
..WW
.DDD
..ss`,
bocekA: `
S...kk
.S.kSk
..kkkk
S.VVVk
.SVvVk
..VVVk
SSVVvk
..VVVk
.SVvVk
S.VVVk
...VVk`,
bocekB: `
.S..kk
..SkSk
S.kkkk
.SVVVk
..VvVk
SSVVVk
..VVvk
.SVVVk
S.VvVk
..VVVk
...VVk`,
igneciA: `
.....W
.....s
....PP
...PPk
W..PPP
.s.PPP
..pPPP
...pPP
W..pPP
.sspPP
....pp
.....s`,
igneciB: `
.....W
.....s
....PP
...PPk
...PPP
W..PPP
.sPPPP
...pPP
...pPP
WsspPP
....pp
.....s`,
fareA: `
.....P
....ss
.PPsks
.PPsss
..ssss
.S.sss
..Seee
..eeeo
..eoee
..eeee
...eeo
.S.sss
S....s
.....P
....P.
.....P`,
fareB: `
.....P
....ss
.PPsks
.PPsss
..ssss
...sss
.SSeee
..eeeo
..eoee
..eeee
...eeo
..Ssss
.S...s
.....P
.....P
....P.`,
cekirgeA: `
g......
.g..ggg
..g.gkg
...gggg
g..ggYg
.g.gGgg
..ggggG
G..gGgg
gG.gggG
.gGgGgg
..GgggG
.G..ggg
G....gg
G.....g`,
makasA: `
.......s
......sW
W....sW.
sW...sW.
.sW.sW..
.sWWsW..
..sWsW..
...sWW..
....sWW.
....WyyW
...WWWyW
..rr..WW
.rrrr..W
rr..rr..
rr..rr..
.rrrr...
..rr....`,
makasB: `
......sW
......sW
.....sWW
.....sW.
.....sW.
.....sW.
.....sWW
.....sWW
......sW
.....Wyy
....WWWy
...rr.WW
..rrrr..
.rr..rr.
.rr..rr.
..rrrr..
...rr...`,
};
// Patronlar: elle değil, kuralla dokunur (kilim gibi), sonra simetri alınır.
const bossMoth = wing => { // Ana Güve 61x47
  const W = 31, H = 47, g = Array.from({ length: H }, () => Array(W).fill('.'));
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  const cy = 18 + wing * 2, sx = wing ? 0.86 : 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (W - 1 - x) / sx, u = dx / 30;
    const top = cy - 9 - u * (wing ? 3 : 9) + Math.abs(((dx + 1) % 8) - 4) * 0.35 * u, bot = cy + 7 + Math.sin(u * 2.6) * 8 - (u > 0.8 ? (u - 0.8) * 40 : 0) + Math.abs((dx % 6) - 3) * 0.6;
    if (dx > 1 && dx <= 30 && y >= top && y <= bot) {
      const e = Math.min(y - top, bot - y, (30 - dx) * 1.3), ex = dx - 18, ey = y - cy + 1, d = Math.abs(ex) + Math.abs(ey);
      let c = e < 1.2 ? 'd' : e < 2.4 ? 'S' : (((dx + y) | 0) % 6 < 1 || ((dx - y + 96) | 0) % 6 < 1) ? 'D' : 's';
      if (d <= 7.5) c = d <= 1.5 ? 'W' : d <= 3.5 ? 'k' : d <= 5 ? 'r' : d <= 6.3 ? 'y' : 'k';
      put(x, y, c);
    }
    const lx = dx / 22, ly = (y - cy - 14) / 11; // alt kanat
    if (dx > 2 && lx * lx + ly * ly < 1 && y > cy + 4 && g[y][x] === '.') { const q = lx * lx + ly * ly; put(x, y, q > 0.82 ? 'd' : q > 0.62 ? 'V' : ((dx + y) | 0) % 4 < 1 ? 'D' : 'S'); }
  }
  for (let y = 6; y < 44; y++) { const w = y < 13 ? 3.4 - Math.abs(y - 9.5) * 0.35 : y < 21 ? 4.6 : 4.6 - (y - 21) * 0.16; for (let i = 0; i <= w; i++) put(W - 1 - i, y, y < 13 ? 'V' : i > w - 1 ? 'k' : y < 21 ? ((y + i) % 2 ? 'd' : 'w') : y % 4 < 2 ? 'V' : 'v'); }
  put(28, 9, 'r'); put(28, 10, 'Y'); put(27, 9, 'r'); put(27, 10, 'r');
  for (let i = 0; i < 8; i++) { put(28 - i * 0.9, 6 - i * 0.8, 'S'); if (i % 2) put(27 - i * 0.9, 7 - i * 0.8, 'd'); }
  return g.map(r => r.join('')).join('\n');
};
const bossMakas = open => { // Kör Makas 45x53
  const W = 23, H = 53, g = Array.from({ length: H }, () => Array(W).fill('.'));
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  for (let i = 0; i < 31; i++) { const k = 1 - i / 31, bend = open * Math.pow(k, 0.9) * 17, w = 2.2 + (1 - k) * 2.8; for (let j = -w; j <= w; j += 0.5) { const x = W - 3 - bend + j * 0.9; put(x, i, j > w - 1.2 ? 'W' : j < -w + 1.2 ? 'S' : (i % 7 === 3 && Math.abs(j) < 1.1) ? 'r' : 's'); } }
  for (let a = 0; a < 6.283; a += 0.04) for (let r = 5; r < 8.6; r += 0.4) put(W - 11 - open * 2 + Math.cos(a) * r * 0.95, 43 + Math.sin(a) * r, r > 7.8 ? 'R' : r < 5.6 ? 'R' : ((a * 6) | 0) % 3 ? 'r' : 'o');
  for (let y = 27; y < 38; y++) for (let x = W - 5 + (y - 27) * -0.45; x < W; x++) put(x, y, y > 35 ? 'R' : (x + y) % 5 ? 'S' : 'D');
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 0; x++) if (Math.abs(x) + Math.abs(y) < 5) put(W - 1 + x, 30 + y, Math.abs(x) + Math.abs(y) < 2 ? 'k' : Math.abs(x) + Math.abs(y) < 3 ? 'Y' : 'y');
  return g.map(r => r.join('')).join('\n');
};
ART.anaA = bossMoth(0); ART.anaB = bossMoth(1); ART.korA = bossMakas(1); ART.korB = bossMakas(0);

/* ---------- eşya simgeleri: 13x13, yarım ---------- */
const ICON = {
puskul: `
...yyy|..y..y|..y..y|...yyy|...ooo|..rrrr|..rrrr|.rrRrr|.rrRrr|.rRrrR|.rRrrR|.r.r.r|.r.r.r`,
astar: `
......|.wwwww|wweeww|wwwwww|weewwe|wwwwww|wweeww|wwwwww|weewwe|wwwwww|wweeww|.wwwww|......`,
kil: `
s....s|.s..s.|.ss.s.|..sss.|...sss|....yy|....rr|....yy|...sss|..sss.|.ss.s.|.s..s.|s....s`,
igne: `
.....W|....WS|....W.|....WS|.....W|.....W|.....W|.....W|.....s|.....s|.....s|.....s|......`,
mum: `
.....y|....yY|....oY|.....y|.....k|...eee|..eYee|..eYee|..eeee|..eYee|..eeee|..neee|...nnn`,
makara: `
.nnnnn|nnnnnn|..rrrr|..RRRR|..rrrr|..RRRR|..rrrr|..RRRR|..rrrr|..RRRR|nnnnnn|.nnnnn|......`,
cay: `
.....g|....gg|...ggY|.g..gg|gg...g|gYg..g|ggggYg|.gg.gg|...ggY|.gg.gg|gYgg.g|gg...G|.....G`,
tuz: `
......|.....W|....Wl|...Wll|..WllW|..WlWl|.WllWW|.WWWls|.WlWss|..Wsss|...sss|....ss|......`,
boncuk: `
......|...bbb|..bbbb|.bbWWW|bbWWll|bbWlbb|bbWlbk|bbWlbb|bbWWll|.bbWWW|..bbbb|...bbb|......`,
cingirak: `
.....y|....yk|....yy|...yyy|..yYyy|..yYyy|.yyYyy|.yYyyy|.yyyyy|yyyyyy|.....k|....kk|......`,
kor: `
......|.....y|.y..yY|.oy.oY|..ooyo|.oorro|.orrkr|orrkkk|orkkrk|.rrkkk|..rrrr|...RRR|......`,
zehir: `
....nn|....ee|...sss|....sg|...sgg|..sggg|.sgYgg|sggYgG|sggggg|sgGggY|sggggg|.sgggG|..ssss`,
uc: `
......|W.....|sW....|.sW...|.ssW..|..sW..|..ssWW|...ssW|....ry|...rrr|..rr.r|..rrrr|......`,
dis: `
.nn...|..nn..|...nnn|...www|..wwww|..wwwW|..wwwW|..wwWW|...wWW|...wWW|....WW|....WW|.....W`,
mendil: `
r....r|rr..rr|.rrrrr|..rrww|.rrwwr|rrwwrr|rwwrrw|rrwwrr|.rrwwr|..rrww|.rr.rr|rr...r|r.....`,
kapan: `
......|.ssssS|.s....|.s..yy|.s..yY|.s...y|nnnnnn|neenen|nnnnnn|nenene|nnnnnn|.nnnnn|......`,
saman: `
y....y|.y..y.|.yy.yy|..y.y.|..yyyy|...yyy|..rrrr|...yyy|..yyyy|..y.y.|.yy.yy|.y..y.|y....y`,
kirkayak: `
.....o|p...op|.p.opp|..pppY|p..ppp|.ppppY|..pppp|pppppY|..pppp|.ppppY|p..ppp|.pppp.|p...pp`,
kirkit: `
...n.n|...n.n|...n.n|..nnnn|..eeee|..nnnn|....nn|....nn|....ee|....nn|....nn|....nn|......`,
kok: `
....gg|...g.g|.....r|....rr|...rrr|..rrrr|..rRrr|.r.rrr|r..rRr|..r.rr|.r..r.|r...r.|....r.`,
tarak: `
......|nnnnnn|neyeny|nnnnnn|n.n.nn|n.n.n.|n.n.n.|n.n.n.|n.n.n.|n.n.n.|n.n.n.|......|......`,
can: `
......|......|..rr..|.rrrr.|rrPrrr|rPPrrr|rrrrrr|.rrrrr|..rrrr|...rrr|....rr|.....r|......`,
anka: `
.....y|....yo|....or|y..oor|oy.orr|oooorr|roorrY|.rrrYb|..rrbY|...rrb|....rr|....or|.....o`,
sahmeran: `
.....y|...y.y|...yyy|...www|...wkw|....ww|...gYg|..gg.Y|.gg.gg|.gY.g.|.ggg..|..Yggg|....gg`,
hizir: `
......|....yy|..yygg|.ygggg|yggwww|yggwyy|yggwww|.ygggg|..yygg|....yy|....g.|...g..|..g...`,
dokuz: `
..yy..|.y..yy|y..yy.|.yyy.y|.yy.yy|y..yy.|y.yy.r|y..yy.|.yy.yy|.yyy.y|y..yy.|.y..yy|..yy..`,
altin: `
......|...yyy|..yYYy|.yYyyk|yYyykk|yYyyyk|yYyykk|yYyyyk|yYyykk|.yyyyy|..yyyy|...yyy|......`,
nal: `
......|..sssW|.ssWWs|.ss...|sks...|ss....|ss....|sks...|ss....|.ss...|.sks..|..ss..|......`,
/* tezgâh parçaları */
c_genis: `
n..rby|n..rby|nnnnnn|n..rby|n..rby|nwwwww|n..rby|nwwwww|n..rby|nwwwww|nnnnnn|n.....|n.....`,
c_gobek: `
.....y|....yr|...yrr|..yrrw|.yrrww|yrrwwb|rrwwbY|yrrwwb|.yrrww|..yrrw|...yrr|....yr|.....y`,
c_capraz: `
r.....|rr...b|.rr.bb|..rrbb|...rb.|..bbr.|.bb.rr|bb...r|.bb.rr|..bbr.|...rb.|..rrbb|.rr..b`,
c_ayna: `
.yyyyy|.y...l|yy..ll|y..lll|y.lllW|y.llWl|yllWll|y.llll|y.llll|yy.lll|.y..ll|.yyyyy|....yy`,
c_mekik: `
.....n|....nn|...nnn|...nee|..nerr|..neRR|..nerr|..neRR|..nerr|...nee|...nnn|....nn|.....n`,
c_yildiz: `
.....y|.....y|y...yY|.yyyyY|..yYYW|..yYWr|.yYWrr|..yYWr|..yYYW|.yyyyY|y...yY|.....y|.....y`,
c_ig: `
.....n|.....n|.....n|...rrr|..rrrr|.rRrrR|.rrRrr|.rRrrR|..rrrr|.eeeee|nnnnnn|.....n|.....n`,
c_kazan: `
......|.g..r.|..g.r.|kkkkkk|SrrgrR|kkkkkk|.kSkkk|.kSkkk|.kSkkk|.kkkkk|..kkkk|.k..o.|.oy.yo`,
c_kan: `
.....r|.....r|....rr|....rr|...rrr|..rrrr|..rPrr|.rPPrr|.rPrrr|.rrrrR|.rrrRR|..rRRR|...RRR`,
c_zincir: `
...sss|..s..s|..s..s|...sss|...yyy|..y..y|..y..y|...yyy|...sss|..s..s|..s..s|...sss|......`,
c_sandik: `
......|.yyyyy|ynnnnn|ynwrwn|ynnnnn|yyyyyy|yNNNyk|yyyyyy|ynnnnn|ynwrwn|ynnnnn|.yyyyy|......`,
c_ucleme: `
......|.....r|....rr|...rry|....rr|.....r|.b...g|bb..gg|bYb.gY|bb..gg|.b...g|......|......`,
/* çeyiz: kalıcı donanım */
g_mekik: `
.....#|....##|...###|..##kk|..#kww|..#kkk|..#kww|..#kkk|..#kww|..##kk|...###|....##|.....#`,
g_kirkit: `
..#.#.|..#.#.|..#.#.|.#####|.#kkkk|.#####|....##|....#k|....##|....#k|....##|....##|......`,
g_tarak: `
......|######|#k#k#k|######|#.#.#.|#.#.#.|#.#.#.|#.#.#.|#.#.#.|#.#.#.|#.#.#.|......|......`,
g_ig: `
.....#|.....#|...###|..#w#w|.#w#w#|.##w#w|.#w#w#|..#w#w|.#####|######|.....#|.....#|.....#`,
/* arayüz */
ip: `
......|...rrr|..rRrr|.rRrrR|rRrrRr|rrrRrr|rrRrrR|rRrrRr|.rrRrr|..rrrr|...rrr|......|......`,
dugme: `
......|...eee|..eYYY|.eYeee|eYeeee|eYekke|eYekke|eYeeee|.eYeee|..eeee|...eee|......|......`,
bohca: `
....r.|...rr.|....rr|.....R|...rrr|..rrwr|.rrwyw|rrrrwr|rrwrrr|rwywrr|rrwrrw|.rrrrr|..RRRR`,
yumak: `
......|...###|..#w##|.#w##w|#w##w#|###w##|##w##w|#w##w#|.##w##|..####|...###|......|......`,
sokucu: `
W....W|sW..Ws|.sWWs.|..ss..|..ss..|.ryyr.|rr..rr|r....r|rr..rr|.rrrr.|......|......|......`,
tas: `
......|...sss|..sWss|.sWsss|.sssss|ssssss|sssssS|sssssS|.ssssS|.sssSS|..sSSS|......|......`,
};

/* ---------- motif zeminleri ---------- */
const CELLBG = { kurt: ['#d9c49a', '#a8322f'], koc: ['#7d1f27', '#d79a35'], goz: ['#e6d5ad', '#1f3f7e'], akrep: ['#d5b467', '#6d2a2a'], kus: ['#7a2747', '#e3a63a'], eli: ['#1f3c5e', '#d9b25a'], ejder: ['#8e2b22', '#efd08a'], yildiz: ['#17222f', '#c2852c'], sandik: ['#28505a', '#d9b765'] };

/* ---------- atlas ---------- */
const Atlas = (() => {
  const SZ = 1024, spr = {}; let cv, cx, px = 1, py = 1, rowH = 0, img;
  const rowsOf = src => src.replace(/^\n/, '').split(/[|\n]/).map(s => s.trim()).filter(Boolean);
  const mirror = (src, even) => rowsOf(src).map(r => r + [...r].reverse().join('').slice(even ? 0 : 1));
  function grid(rows, map = {}, outline = null) { // -> {w,h,data}
    const o = outline ? 1 : 0, w = rows[0].length + o * 2, h = rows.length + o * 2, d = new Uint8ClampedArray(w * h * 4);
    const at = (x, y) => { const c = rows[y - o]?.[x - o]; return c && c !== '.' ? c : null; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let c = at(x, y), rgb; if (c) rgb = map[c] ? (typeof map[c] === 'string' && map[c].length > 1 ? hex(map[c]) : RGB[map[c]]) : RGB[c]; else if (o && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) rgb = RGB[outline] || hex(outline); if (rgb) { const i = (y * w + x) * 4; d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255; } }
    return { w, h, d };
  }
  function place(name, g) {
    if (px + g.w + 1 > SZ) { px = 1; py += rowH + 1; rowH = 0; } if (py + g.h > SZ) throw Error('atlas dolu: ' + name);
    cx.putImageData(new ImageData(g.d, g.w, g.h), px, py); spr[name] = { u: px, v: py, w: g.w, h: g.h, d: g.d }; px += g.w + 1; rowH = Math.max(rowH, g.h); return spr[name];
  }
  function cellGrid(kind, n = 22) { // kilim göbeği: basamaklı baklava zemin + motif
    const [bg, fr] = CELLBG[kind], B = hex(bg), F = hex(fr), d = new Uint8ClampedArray(n * n * 4), c = (n - 1) / 2;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const ax = Math.abs(x - c), ay = Math.abs(y - c), m = Math.floor(ax / 2) + Math.floor(ay / 2), edge = x === 0 || y === 0 || x === n - 1 || y === n - 1; let q = B;
      if (m >= Math.floor(n * 0.4)) q = F; if (m === Math.floor(n * 0.4) - 1) q = B.map(v => v * 0.62); if (m >= Math.floor(n * 0.4) + 2) q = B; if (edge) q = B.map(v => v * 0.45);
      const i = (y * n + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
    }
    const s = grid(mirror(ART[kind + '1'] || ART[kind]), {}, 'k'); const ox = Math.floor((n - s.w) / 2), oy = Math.floor((n - s.h) / 2);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const j = (y * s.w + x) * 4; if (!s.d[j + 3]) continue; const X = x + ox, Y = y + oy; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const i = (Y * n + X) * 4; d[i] = s.d[j]; d[i + 1] = s.d[j + 1]; d[i + 2] = s.d[j + 2]; }
    return { w: n, h: n, d };
  }
  // ikinci yol renkleri: aynı motif, başka kazandan boya
  const PATHMAP = { kurtA: { b: '#8f2b34', l: '#f2a28a', w: 'Y' }, kurtB: { b: '#2a2740', l: '#8d7ec9', w: 'v' }, kocA: { e: '#c65a2c', n: '#8b3417', y: 'Y' }, kocB: { e: '#6f7f8f', n: '#434f5e', y: 'w' }, gozA: { b: '#d9822b', l: 'Y', k: 'R' }, gozB: { b: '#1f6d6f', l: 't', k: 'p' }, akrepA: { o: '#4d7d3a', y: 'Y', k: '#142a1c' }, akrepB: { o: '#c03a2b', y: 'W' }, kusA: { t: '#e9dcc0', Y: 'r', o: 'k' }, kusB: { t: '#8a4b2a', Y: 'w', o: 'y' }, eliA: { r: '#2f5cb0', y: 'Y' }, eliB: { r: '#3f8b4f', y: 'Y' }, ejderA: { g: '#c4392b', G: 'R', o: 'Y', y: 'o' }, ejderB: { g: '#2f5fae', G: 'B', o: 'l', y: 'W' } };
  function build() {
    cv = document.createElement('canvas'); cv.width = cv.height = SZ; cx = cv.getContext('2d', { willReadFrequently: true }); px = py = 1; rowH = 0;
    place('px', { w: 3, h: 3, d: new Uint8ClampedArray(36).fill(255) });
    for (const k of ['kurt', 'koc', 'goz', 'akrep', 'kus', 'eli', 'ejder']) { for (const t of [1, 2, 3]) place(k + t, grid(mirror(ART[k + t]), {}, 'k')); for (const p of 'AB') { place(k + 3 + p, grid(mirror(ART[k + 3]), PATHMAP[k + p], 'k')); place(k + 4 + p, grid(mirror(ART[k + 3]), PATHMAP[k + p], 'y')); } }
    for (const k of ['guveA', 'guveB', 'tirtilA', 'tirtilB', 'bocekA', 'bocekB', 'igneciA', 'igneciB', 'fareA', 'fareB', 'makasA', 'makasB', 'cekirgeA']) { place(k, grid(mirror(ART[k]), {}, 'k')); place(k + '*', grid(mirror(ART[k]), {}, 'y')); }
    for (const k of ['anaA', 'anaB', 'korA', 'korB']) place(k, grid(mirror(ART[k]), {}, 'k'));
    for (const k of ['sandik', 'yildiz']) place(k, grid(mirror(ART[k]), {}, 'k')); for (const k of Object.keys(CELLBG)) for (const n of [22, 20]) place('c' + n + k, cellGrid(k, n));
    for (const [n, c, c2] of [['b0', 'e', 'n'], ['b1', 'b', 'l'], ['b2', 'p', 'P'], ['b3', 'y', 'Y'], ['b4', 'r', 'Y']]) place(n, grid(mirror(ICON.bohca), { r: c, R: 'k', w: c2, y: 'W' }, 'k'));
    place('tuy', grid(['.W.', 'WtW', 'WtW', '.t.', '.t.'], {}, 'k')); place('toplu', grid(['r', 's', 's', 's'], {}, null)); place('ates', grid(['.y.', 'yYy', '.y.'])); place('boncukm', grid(['.b.', 'bWb', '.b.'], {}, null));
    img = cx.getImageData(0, 0, SZ, SZ); return cv;
  }
  /* arayüz simgesi: her piksel bir ilmek */
  const cache = {};
  function icon(name, scale = 4, map) {
    const key = name + scale + (map ? JSON.stringify(map) : ''); if (cache[key]) return cache[key]; let g;
    if (ICON[name]) g = grid(mirror(ICON[name]), map || {}, 'k'); else { const s = spr[name]; if (!s) { console.warn('simge yok', name); return ''; } g = s; }
    const c = document.createElement('canvas'), n = scale; c.width = g.w * n; c.height = g.h * n; const x = c.getContext('2d');
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const q = (j * g.w + i) * 4; if (!g.d[q + 3]) continue; const f = 0.93 + ((i * 7 + j * 13) % 5) * 0.03, R = g.d[q] * f, G = g.d[q + 1] * f, B = g.d[q + 2] * f; x.fillStyle = `rgb(${R * 0.62},${G * 0.6},${B * 0.6})`; x.fillRect(i * n, j * n, n, n); x.fillStyle = `rgb(${R},${G},${B})`; const o = j % 2 ? 1 : 0; x.fillRect(i * n + (o ? 0 : 0.5), j * n + 0.4, n - 0.5, n - 1.2); x.fillStyle = `rgba(255,250,235,.16)`; x.fillRect(i * n + 0.6, j * n + 0.5, n - 1.4, 0.9); }
    return (cache[key] = c.toDataURL());
  }
  const put = (n, g) => place(n, g);
  return { build, put, spr, icon, SZ, grid, mirror, cellGrid, get img() { return img; }, get canvas() { return cv; } };
})();
