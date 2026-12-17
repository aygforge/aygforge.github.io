/* 40 normal customers (8 archetypes x 5), 20 special story customers, Basil Crowe.
 * look: body,skin,hair,hairColor,hat,hatColor,beard,glasses,outfit,c1,c2,acc,accColor,age,extra */
(function (G) {
  'use strict';
  const CS = G.CS;
  CS.Archetypes = {
    collector: { budget: [1.15, 1.6], cap: 28, patience: [3, 4], tol: 1.05, open: [0.72, 0.85], gen: 0.6, know: 0.8, haggle: 0.4, trust: 0.6, rarity: { C: 0.5, U: 1.4, R: 2.2, A: 3, E: 2.5 }, impulsive: 0.25 },
    historian: { budget: [0.95, 1.3], cap: 20, patience: [3, 4], tol: 1.0, open: [0.7, 0.82], gen: 0.5, know: 0.95, haggle: 0.5, trust: 0.7, rarity: { C: 1, U: 1.3, R: 1.5, A: 2, E: 0.6 }, impulsive: 0.15 },
    haggler: { budget: [0.75, 1.05], cap: 11, patience: [4, 5], tol: 0.92, open: [0.55, 0.68], gen: 0.2, know: 0.6, haggle: 0.95, trust: 0.4, rarity: { C: 1.6, U: 1.2, R: 0.7, A: 0.4, E: 0.8 }, impulsive: 0.3 },
    wealthy: { budget: [1.45, 2.2], cap: 50, patience: [2, 3], tol: 1.15, open: [0.8, 0.92], gen: 0.9, know: 0.5, haggle: 0.2, trust: 0.6, rarity: { C: 0.4, U: 1, R: 2, A: 3, E: 1.5 }, impulsive: 0.5 },
    techie: { budget: [1.0, 1.4], cap: 22, patience: [3, 4], tol: 1.02, open: [0.7, 0.82], gen: 0.5, know: 0.8, haggle: 0.5, trust: 0.5, rarity: { C: 1, U: 1.2, R: 1.4, A: 1.6, E: 2 }, impulsive: 0.35, era: 'future' },
    mystery: { budget: [0.8, 1.8], cap: 25, patience: [2, 4], tol: 1.0, open: [0.6, 0.9], gen: 0.5, know: 0.9, haggle: 0.6, trust: 0.3, rarity: { C: 0.8, U: 1, R: 1.4, A: 2, E: 3 }, impulsive: 0.6 },
    hasty: { budget: [0.95, 1.3], cap: 14, patience: [1, 2], tol: 1.08, open: [0.8, 0.92], gen: 0.6, know: 0.3, haggle: 0.3, trust: 0.5, rarity: { C: 1.4, U: 1.1, R: 0.9, A: 0.7, E: 0.8 }, impulsive: 0.8 },
    nostalgic: { budget: [0.9, 1.3], cap: 14, patience: [3, 5], tol: 1.04, open: [0.7, 0.85], gen: 0.8, know: 0.6, haggle: 0.4, trust: 0.8, rarity: { C: 1.6, U: 1.2, R: 0.8, A: 0.6, E: 1.2 }, impulsive: 0.4 },
  };
  CS.ARCH_LIST = Object.keys(CS.Archetypes);

  const NORMAL = `
n01|collector|ww,egypt|Mildred Vane|Mildred Vane|slim,0,bun,c8c8d0,-,-,-,monocle,dress,7a4a9a,e8d8f0,pendant,e8b830,2,blush
n02|collector|rome,japan|Archibald Fenwick|Archibald Fenwick|avg,1,slick,5a4030,tophat,2a2a30,handlebar,-,suit,2a2a38,e8e0d0,bowtie,b02838,1,
n03|collector|egypt,ww|Rosa Delgado|Rosa Delgado|slim,3,bun,1e1410,-,-,-,-,dress,c0402e,f0c8a0,scarf,e8b830,0,
n04|collector|japan,future|Kenji Okabe|Kenji Okabe|avg,1,short,1a1a22,-,-,-,square,vest,3a4a5a,dcdcd0,tie,4a6aa8,1,
n05|collector|viking,rome|Hilde Brandt|Hilde Brandt|broad,0,braids,e8c060,-,-,-,-,tunic,3a6a4a,c8b890,pendant,c0803a,1,freckles
n06|historian|rome,egypt|Prof. Amos Lark|Prof. Amos Lark|round,1,bald,b8b8b8,-,-,long,round,coat,6a5a3a,e8e0c8,-,-,2,
n07|historian|viking,japan|Dr. Selma Ruiz|Dr. Selma Ruiz|slim,2,short,3a2418,-,-,-,square,coat,2e4a6a,e8e8e0,necklace,d8d8e0,1,
n08|historian|ww,rome|Tobias Wren|Tobias Wren|slim,0,thin,8a6a4a,-,-,-,round,vest,6a4a2a,e8e0d0,bowtie,2a6a8a,1,
n09|historian|viking,egypt|Ingrid Solheim|Ingrid Solheim|avg,0,ponytail,d8b878,-,-,-,-,coat,7a2a2a,e0d0c0,scarf,4a6aa8,0,
n10|historian|egypt,japan|Farid Haddad|Farid Haddad|avg,3,short,1e1814,-,-,full,round,suit,4a4a3a,e8e0d0,tie,8a2a2a,1,
n11|haggler|ww,viking|Gus Pickett|Gus Pickett|broad,2,short,5a3a22,cap,4a5a3a,stubble,-,apron,6a6a5a,8a6a4a,-,-,1,
n12|haggler|rome,ww|Marta Kowal|Marta Kowal|round,1,curly,6a2a1a,-,-,-,-,apron,8a3a3a,e8d8c0,-,-,1,blush
n13|haggler|ww,future|"Slim" Doyle|"Sıska" Doyle|slim,2,short,2a1e14,cowboy,8a5a32,mustache,-,vest,8a6040,d8c8a8,badge,c8c8d0,1,scar
n14|haggler|egypt,viking|Nell Barnaby|Nell Barnaby|avg,0,bun,9a9a9a,-,-,-,round,dress,5a6a4a,d8c8a8,scarf,8a4a8a,2,
n15|haggler|rome,japan|Rocco Bellini|Rocco Bellini|avg,2,slick,141010,-,-,goatee,-,suit,4a3a3a,e8d8c8,tie,c8a030,1,
n16|wealthy|egypt,rome|Lady Penelope Ashcombe|Leydi Penelope Ashcombe|slim,0,bun,d8a860,flowers,e85a8a,-,-,dress,3a5a9a,f0e8f8,necklace,f0f0f8,1,blush
n17|wealthy|future,japan|Count Lazlo Varga|Kont Lazlo Varga|slim,6,slick,101014,-,-,-,monocle,suit,2a1a2a,d0c0d0,bowtie,8a1a2a,1,long
n18|wealthy|japan,egypt|Duchess Imelda Ross|Düşes Imelda Ross|round,1,wavy,8a2a1a,beret,6a1a4a,-,-,dress,6a1a4a,f0d8e8,pendant,40c0b0,1,
n19|wealthy|viking,ww|Baron Otto Kessler|Baron Otto Kessler|round,0,bald,a8a8a8,-,-,handlebar,-,suit,3a3a4a,e8e8e0,badge,e8b830,2,wide
n20|wealthy|future,rome|Vivienne Moreau|Vivienne Moreau|slim,4,wavy,1a1010,-,-,-,shades,dress,c8a040,f8f0d8,necklace,e8e8f0,0,
n21|techie|future,ww|Zed Kapoor|Zed Kapoor|slim,3,spiky,1a1a2a,-,-,-,goggles,jumpsuit,3a4a6a,9ad8f0,-,-,0,
n22|techie|future,japan|Juno Park|Juno Park|slim,1,short,2a2a3a,-,-,-,visor,jumpsuit,6a3a8a,e8e0f8,monobadge,-,0,
n23|techie|future,viking|Max Brennan|Max Brennan|broad,1,short,7a4a2a,cap,c83a32,stubble,square,tunic,3a6a3a,c8c8b8,-,-,0,
n24|techie|future,egypt|Ada Quist|Ada Quist|avg,0,bun,b8483a,-,-,-,goggles,apron,4a4a5a,a8a8b8,-,-,1,freckles
n25|techie|future,rome|Leo Byte|Leo Byte|slim,2,curly,2a1a14,headband,38e0f0,-,-,jumpsuit,2a6a6a,d8f8f0,-,-,0,
n26|mystery|*|The Gentleman in Grey|Gri Beyefendi|slim,1,none,-,hood,5a5a62,-,shades,coat,4a4a52,8a8a92,-,-,1,
n27|mystery|*|Madame Noir|Madam Noir|slim,2,long,141014,beret,1a1a20,-,shades,dress,1a1a24,6a4a7a,necklace,c0c0d0,1,
n28|mystery|*|Mr. Nobody|Bay Hiç Kimse|avg,0,slick,3a3a3a,bowler,1e1e24,mustache,-,suit,2a2a30,e0e0e0,tie,6a1a1a,1,
n29|mystery|*|Sable|Sable|avg,4,mohawk,a83ac8,-,-,-,-,coat,2a2a3a,8a3aa8,pendant,a8e8f0,0,scar
n30|mystery|*|The Whisperer|Fısıltıcı|slim,7,none,-,hood,3a4a3a,-,-,robe,2a3a2a,7a9a6a,pendant,7cff5a,1,
n31|hasty|*|Dash Delaney|Dash Delaney|slim,1,spiky,c86a2a,cap,2a5a9a,-,-,tunic,2a5a9a,e8e8e0,-,-,0,freckles
n32|hasty|*|Penny Quick|Penny Quick|slim,0,ponytail,e8c860,-,-,-,-,coat,c83a5a,f0e0e8,scarf,f0f0f0,0,blush
n33|hasty|*|Hugo Rush|Hugo Rush|avg,2,slick,2a1e14,-,-,-,square,suit,3a3a5a,e0e0e8,tie,c03030,1,
n34|hasty|*|Tess Hurry|Tess Hurry|avg,3,short,141010,-,-,-,-,vest,4a7a4a,e8e0c8,scarf,e8b830,0,
n35|hasty|*|Courier Kip|Kurye Kip|slim,1,short,8a5a2a,cap,c8a030,-,-,jumpsuit,7a5a2a,e8c860,badge,e8e8e8,0,
n36|nostalgic|ww,viking|Grandpa Walt|Walt Dede|round,0,thin,d8d8d8,-,-,mustache,round,vest,8a6a4a,e8e0c8,-,-,2,
n37|nostalgic|rome,egypt|Aunt Dora|Dora Teyze|round,1,curly,b8b8c0,-,-,-,round,dress,6a8a5a,f0e8d0,necklace,f0f0f0,2,blush
n38|nostalgic|viking,ww|Old Captain Finn|Yaşlı Kaptan Finn|broad,1,short,c8c8c8,cap,1e2e4a,full,-,coat,1e2e4a,e8e0c8,-,-,2,
n39|nostalgic|japan,rome|Rosie Bloom|Rosie Bloom|avg,0,wavy,c85a2a,flowers,e8b830,-,-,dress,e88a9a,f8e8e8,-,-,0,freckles
n40|nostalgic|egypt,ww|Elmer Gray|Elmer Gray|slim,1,thin,a8a8a8,-,-,-,square,vest,5a5a6a,e8e8e0,bowtie,3a6a3a,2,`;

  const SPECIAL = `
s01|ww|Professor Buckley|Profesör Buckley|avg,1,thin,c8c8c8,bowler,4a3a2a,handlebar,round,suit,5a4030,e8dcc0,bowtie,9a2a2a,2,
s02|ww|Madame Cassidy|Madam Cassidy|slim,0,wavy,c8402a,cowboy,6a2a4a,-,-,dress,8a2a4a,f0d8c8,necklace,e8b830,1,blush
s03|rome|Edgar Whitmore|Edgar Whitmore|avg,0,short,6a4a2a,-,-,sideburns,square,coat,2e4a3a,e8e0c8,tie,6a2a2a,1,
s04|rome|Claudia Marcellus|Claudia Marcellus|slim,1,bun,2a1a10,laurel,4a8a3a,-,-,toga,e8e0d0,8a2a3a,necklace,e8b830,1,
s05|viking|Bjorn Frost|Bjørn Frost|broad,0,braids,d8a050,hornhelm,8a8a98,long,-,fur,8a6a4a,5a3a2a,pendant,e89a2c,1,
s06|viking|Astrid Rune|Astrid Rune|avg,0,braids,f0d890,headband,3a5a8a,-,-,tunic,3a5a8a,c8b890,pendant,aadff0,0,paint+feather
s07|egypt|Dr. Nadia Karim|Dr. Nadia Karim|slim,3,ponytail,1e1410,pith,d8c8a0,-,round,coat,c8b080,f0e8d0,scarf,40c0b0,1,
s08|egypt|Salim Anwar|Salim Anwar|avg,4,short,141010,nemes,e8b830,goatee,-,robe,e8e0d0,3068d2,collarE,e8b830,1,
s09|japan|Akiko Mori|Akiko Mori|slim,0,bun_long,141418,-,-,-,-,kimono,a82a3a,f2a2c2,-,e8b830,1,blush
s10|japan|Ren Takahashi|Ren Takahashi|avg,1,topknot,141418,-,-,stubble,-,kimono,2a3a5a,8a8aa8,-,-,1,scar
s11|future|Dr. Nova Vector|Dr. Nova Vector|slim,1,mohawk,38e0f0,-,-,-,visor,jumpsuit,e8e8f0,38e0f0,monobadge,-,0,
s12|future|Unit-73|Ünite-73|avg,6,none,-,antenna,9aa8b8,-,-,armor,b9c5d5,6a7a8a,monobadge,-,0,robot+jaw
s13|*|Agent Meridian|Ajan Meridyen|slim,2,slick,1a1a20,-,-,-,shades,suit,1e1e28,d8d8e0,tie,1e1e28,1,jaw
s14|*|Victor Pendulum|Victor Pendulum|avg,0,curly,6a6a6a,tophat,3a2a4a,handlebar,monocle,suit,5a3a6a,e8d8b8,pendant,c79c3e,2,
s15|*|Miss Yesterday|Dünkü Hanım|slim,0,long,e8e0d8,flowers,b8a0c8,-,-,dress,b8a0c8,f8f0f8,necklace,e8e8f0,1,
s16|*|Oscar Oddity|Oscar Tuhaf|round,2,spiky,58a848,beret,c83a5a,mustache,goggles,vest,c85a2a,e8d040,bowtie,3068d2,1,freckles
s17|*|Pixel Pete|Piksel Pete|slim,1,short,e85a2a,cap,3a3ac8,-,square,jumpsuit,3a3ac8,e8e840,-,-,0,freckles
s18|*|Elias Quill|Elias Quill|slim,0,thin,4a3a2a,-,-,goatee,round,coat,3a2a1a,e8dcc0,scarf,6a2a2a,2,long
s19|*|Henry Paradox|Henry Paradoks|avg,1,short,2a2a2a,cap,2a3a7a,mustache,-,coat,2a3a7a,d8d8e8,badge,e8b830,1,
s20|*|Lady Continuum|Leydi Süreklilik|slim,5,wavy,e8e8f0,halo,ffffff,-,-,dress,4a2a8a,c8b8f8,pendant,38e0f0,1,`;

  const BASIL = [
    'slim,0,slick,141018,-,-,handlebar,-,vest,6a4a2a,b8a888,-,-,1,long',
    'slim,0,slick,141018,-,-,handlebar,-,suit,3a4a3a,d8d0b8,tie,6a3a2a,1,long',
    'slim,0,slick,141018,-,-,handlebar,-,suit,2a5a3a,e8e0c8,bowtie,c8a030,1,long',
    'slim,0,slick,141018,tophat,1e2a1e,handlebar,-,suit,1e4a2e,e8e0c8,bowtie,c8a030,1,long',
    'slim,0,slick,141018,tophat,1e2a1e,handlebar,monocle,suit,1e4a2e,f0e8d0,pendant,e8b830,1,long',
    'slim,0,slick,141018,tophat,c8a030,handlebar,monocle,suit,0e3a20,f8f0d8,pendant,e8b830,1,long',
  ];

  const normal = [], special = [];
  const en = {}, tr = {};
  NORMAL.trim().split('\n').forEach((l) => {
    const p = l.split('|');
    normal.push({ id: p[0], arch: p[1], eras: p[2] === '*' ? null : p[2].split(','), look: p[5], nameKey: 'cust.' + p[0] });
    en['cust.' + p[0]] = p[3]; tr['cust.' + p[0]] = p[4];
  });
  SPECIAL.trim().split('\n').forEach((l) => {
    const p = l.split('|');
    special.push({ id: p[0], era: p[1] === '*' ? null : p[1], look: p[4], nameKey: 'cust.' + p[0] });
    en['cust.' + p[0]] = p[2]; tr['cust.' + p[0]] = p[3];
  });
  en['cust.basil'] = 'Basil Crowe'; tr['cust.basil'] = 'Basil Crowe';
  CS.i18n.add('en', en); CS.i18n.add('tr', tr);
  CS.Customers = {
    normal, special, basilLooks: BASIL,
    byId: Object.fromEntries(normal.concat(special).map((c) => [c.id, c])),
    get(id) { return this.byId[id]; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
