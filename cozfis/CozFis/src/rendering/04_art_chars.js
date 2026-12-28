'use strict';
/* ---- 04_art_chars.js ---- */
/* =====================================================================
   04_art_chars.js : oyuncu/NPC piksel karakterleri (katmanlı: ten, saç, kıyafet, şapka)
   pozlar: idle0/1, walk0-3, hold, charge, cast, reel0/1, catch, sad  — ve portreler
   ===================================================================== */
const CH_W = 20, CH_H = 31;
function outfitOf(look) { return typeof look.outfit === 'string' ? (OUTFITS.find(o => o.id === look.outfit) || OUTFITS[0]) : look.outfit; }

// İsim çevirilerinden bağımsız karakter ayrıntıları. Mevcut look nesnesi değişmez.
const Tailor=(()=>{
 const navy='#26374a',gold='#ffcc66',cream='#fff1cd',red='#c74b39',teal='#267472',leather='#85472d';
 const crew={
   zeynep:[teal,red,'float'],nihat:['#244c6b',cream,'fish'],bora:['#793e29',gold,'tool'],
   bahar:[red,cream,'kerchief'],efe:[navy,gold,'captain'],fatma:['#c35948',gold,'flour'],
   selin:['#78345c','#ffcb83','flower'],kerem:[leather,'#b3c6d0','tool'],hasan:['#51384e',gold,'mayor'],
   halil:['#5d4234','#ed8749','tea'],ali:['#53583a','#f9b53f','float'],mert:[navy,'#64cac2','wave'],
   elif:[teal,'#fc7965','flower'],selcuk:[navy,gold,'captain']
 };
 const roles=new WeakMap();
 function role(l){
   if(l.portRole && crew[l.portRole])return crew[l.portRole];
   if(typeof l.outfit==='string')return null;
   if(!roles.has(l)){
     const id=Object.keys(NPCS).find(k=>NPCS[k].look===l||NPCS[k].look.outfit===l.outfit);
     roles.set(l,crew[id]||null);
   }
   return roles.get(l);
 }
 function locks(P,st,H,L,D){
   for(let x=5;x<12;x++){
     if(st!==6)P(x,2,x<7?L:H);
     if(x<=8)P(x,3,x===6?light(L,.16):L);
   }
   P(4,5,D);P(5,6,D);P(7,5,L);
   if(st===0){P(6,1,H);P(7,1,L);P(11,5,L);P(8,4,D);}
   if(st===1){for(let i=0;i<4;i++){P(4+i*2,2,L);P(5+i*2,1,i%2?H:L);}}
   if(st===2){for(let x=7;x<=11;x++)P(x,4+(x>9?1:0),L);P(12,6,D);}
   if(st===3||st===7){
     for(let i=0;i<(st===3?9:5);i++){P(3,6+i,i<4?L:H);P(4,6+i,i===5?L:D);}
     P(3,9,light(L,.12));P(6,6,H);
     if(st===7){P(11,5,L);P(12,7,H);}
   }
   if(st===4){P(2,4,red);P(3,4,gold);P(2,7,L);P(2,8,L);P(3,10,D);P(1,10,L);}
   if(st===5){P(4,2,red);P(5,2,gold);P(3,1,L);P(10,4,L);}
   if(st===6)for(let i=0;i<5;i++){P(4+2*i,2+i%2,L);P(3+2*i,4+i%2,D);}
 }
 function hat(P,id){
   const line=(a,b,y,c)=>{for(let x=a;x<=b;x++)P(x,y,c);};
   switch(id){
    case 'klasik':line(2,14,4,'#626d3d');line(3,7,4,'#b3c779');P(5,1,'#f17e44');P(6,2,cream);P(11,2,'#566033');break;
    case 'bere':line(7,9,0,cream);P(8,1,'#ffe2a5');P(5,3,'#88bdd4');P(7,2,'#86c2e7');P(12,4,navy);break;
    case 'hasir':line(1,15,4,'#c98939');line(3,13,3,red);line(2,8,4,gold);for(let x=6;x<12;x+=2)P(x,1,cream);P(5,2,'#fff4ab');break;
    case 'kaptan':line(4,13,3,navy);line(8,14,4,navy);line(7,11,2,gold);P(9,1,navy);P(9,2,navy);P(5,3,gold);break;
    case 'usta':line(3,14,4,'#255650');line(4,12,3,leather);P(6,2,red);P(7,2,cream);P(10,3,gold);P(8,1,'#81b889');break;
    case 'flat':case 'kasket':line(6,10,1,'#a58665');line(8,14,4,'#433845');line(5,8,2,'#c29a6c');P(4,3,leather);P(11,3,gold);break;
    case 'denizci_bere':line(4,12,4,cream);P(5,3,'#416196');P(7,2,'#5166a9');P(8,0,red);P(9,4,navy);P(10,3,gold);break;
    case 'cicek_taci':for(let x=4;x<=12;x+=4){line(x-1,x+1,3,x===8?cream:'#fe8178');P(x,2,'#ffacc0');P(x,3,gold);P(x+1,4,teal);}break;
    case 'fener_beresi':line(4,12,4,'#493367');line(8,11,2,leather);line(8,11,3,'#fab84d');P(9,2,cream);P(10,2,cream);P(5,3,'#b18acb');break;
    case 'bandana':line(4,12,4,'#892838');line(5,10,2,'#f47951');P(4,5,red);P(3,6,red);P(2,6,'#943042');P(8,3,cream);break;
   }
 }
 function suit(p,l,o,a,b,t,L,R){
   const c=o.shirt,d=o.shirt2,job=role(l),y=t+1;
   for(const x of [L,R]){
     p.rect(x,26,2,1,light(o.pants,.23));p.rect(x,29,3,1,dark(o.shoes,.3));
     p.set(x+2,28,light(o.shoes,.45));p.set(x,27,dark(o.shoes,.1));
   }
   p.rect(a,y,1,21-y,dark(c,.3));p.rect(a+1,y,1,2,light(c,.22));
   if(!(o.wf27||o.pat==='overalls'||o.pat==='apron')){
     p.rect(a,21,b-a+1,1,dark(d,.36));p.set(b-1,21,gold);
   }
   if(o.pat==='apron'||o.pat==='overalls'){
     p.rect(7,18,5,3,dark(o.apron,.25));p.rect(7,18,5,1,light(o.apron,.32));p.set(8,19,gold);
     p.set(7,y,gold);p.set(11,y,gold);p.rect(6,22,7,1,dark(o.apron,.18));
     if(o.pat==='apron')p.rect(7,23,6,1,c);
   }
   switch(o.id){
    case 'tisort':p.rect(a+1,18,2,1,cream);p.rect(11,y+1,1,2,cream);p.set(11,y,gold);break;
    case 'yelek':p.rect(5,16,3,4,'#495536');p.rect(5,16,3,1,'#c0a36a');p.set(6,17,gold);p.rect(11,y,1,6,leather);break;
    case 'ekose':p.rect(7,y,1,6,'#ee7952');p.rect(5,17,7,1,'#803039');p.set(7,17,cream);p.set(11,19,cream);break;
    case 'kazak':case 'orgu_hirka':
     for(let k=0;k<3;k++){p.set(7,15+k*2,cream);p.set(6,16+k*2,d);}
     if(o.id==='orgu_hirka'){p.rect(10,14,2,8,leather);p.set(11,16,gold);p.set(11,19,gold);}
     else p.rect(a,20,b-a+1,1,'#92724e');break;
    case 'yagmurluk':
     p.rect(a-1,t-2,3,6,'#cc7821');p.rect(a,t-1,3,3,'#ffe667');p.rect(10,15,1,8,navy);
     p.rect(a,20,b-a+1,1,cream);p.rect(6,17,3,2,'#b96d1e');p.set(7,17,gold);
     for(const x of [L,R])p.rect(x,25,2,2,'#f8ba38');break;
    case 'denizci':p.line(6,t,10,17,cream);p.line(10,17,12,t,cream);for(let x of [7,11])for(let j of [17,20])p.set(x,j,gold);break;
    case 'kuzey':for(let x=5;x<=11;x++){p.set(x,16,x%2?cream:navy);p.set(x,20,cream);}break;
    case 'tropik':p.rect(5,16,4,1,'#ff965c');p.rect(6,15,1,3,gold);p.set(7,16,cream);p.set(11,19,gold);break;
    case 'cizgili':p.rect(6,t,6,1,red);p.set(7,y,red);p.set(8,y+1,red);break;
    case 'tulum':p.rect(6,17,2,6,o.pants);p.set(7,17,gold);p.rect(6,20,6,1,'#8db8d7');break;
    case 'keten':p.line(6,t,9,16,cream);p.rect(10,y,1,7,'#b38e63');p.set(11,18,leather);p.rect(6,17,3,1,d);break;
    case 'festival_tisort':p.ellipse(8,17,3,3,'#d94d39');p.rect(6,17,5,1,cream);p.rect(8,15,1,5,gold);break;
   }
   // Deri olta kesesi ve çapraz askı. Önlüklerin cebi ayrı çizilir.
   if(['tisort','yelek','tropik','keten'].includes(o.id)){
     const x=a-1;
     p.line(x+2,18,9,t,leather);p.line(x+2,19,9,t+1,'#c88548');
     p.rect(x,18,4,4,'#6c3d30');p.rect(x,18,4,2,'#c48245');p.set(x+1,19,'#ffd675');p.set(x+2,18,'#eca963');
   }
   p.set(L,23,dark(o.pants,.4));p.set(R+1,23,light(o.pants,.19));
   p.set(R,24,light(o.pants,.08));p.set(R+2,27,o.shoes);
   if(job){
     const [base,trim,mark]=job;
     p.rect(a,t,6,1,base);p.set(7,y,trim);p.set(8,y+1,base);
     p.rect(6,17,3,3,base);p.set(7,18,trim);
     if(mark==='float'){p.rect(7,15,1,4,cream);p.set(7,16,red);}
     if(mark==='tool'){p.rect(6,15,1,4,leather);p.rect(7,16,1,4,'#b2d4d8');}
     if(mark==='mayor'||mark==='captain'){p.line(5,y,11,20,trim);p.set(11,y,gold);}
     if(mark==='flower'){p.rect(5,y,3,2,cream);p.set(6,y,red);}
     if(mark==='flour'||mark==='kerchief')p.rect(7,22,6,1,trim);
   }
 }
 function face(p,l,y,pose,skin,shade){
   const job=role(l),hc=HAIR_COLORS[l.hairColor]||HAIR_COLORS[0];
   p.rect(5,y+7,2,2,skin);p.set(6,y+8,shade);
   const blush=mix(skin,'#eb6251',.4);
   if(pose!=='sad'&&pose!=='catch'){
     p.rect(9,y+6,1,2,skin);p.set(8,y+7,navy);
     if(!(pose==='idle1'&&l._blink))p.set(8,y+6,'#291e2c');
     p.set(7,y+6,light(skin,.3));p.set(10,y+7,light(skin,.15));
     p.set(9,y+5,mix(shade,hc[0],.3));p.set(11,y+5,shade);
   }
   if(!l.beard){p.set(6,y+10,shade);p.set(7,y+11,shade);p.set(9,y+12,shade);}
   p.set(7,y+8,blush);p.set(8,y+8,blush);p.set(13,y+7,light(skin,.15));
   if(!l.beard&&!l.mustache&&pose!=='catch'&&pose!=='sad'){
     p.rect(9,y+9,4,2,skin);p.rect(10,y+10,2,1,'#843838');p.set(12,y+9,'#843838');
   }
   if(l.beard){p.set(6,y+10,light(l.beardColor||hc[0],.28));p.set(8,y+12,dark(l.beardColor||hc[0],.22));}
   if(job&&job[2]==='flower'){p.set(5,y+8,gold);p.set(5,y+9,cream);}
 }
 function portrait(p,l,o,hc,skin,shade){
   const job=role(l),hair=hc[0],hi=hc[1],st=l.hair;
   const blush=mix(skin,'#ed7760',.4);
   for(const d of [-1,1]){
     const a=20+d*5;
     p.rect(a-2,16,6,5,skin);
     p.rect(a-1,17,4,3,'#fff6da');p.rect(a,17,3,4,'#302032');p.rect(a-1,16,4,1,'#342035');
     p.set(a,17,'#fff6dc');p.set(a+1,20,'#945444');
     p.rect(a-1,14,4,1,dark(hair,.3));
     p.rect(20+d*7-1,21,3,2,blush);
     if(!l.beard)p.set(20+d*7,24,shade);
   }
   p.rect(21,21,2,2,shade);p.set(22,21,light(skin,.17));
   if(l.beard){
     const c=l.beardColor||hair;
     for(let j=0;j<7;j++){
       const x=13+j*2,b=29+Math.round(3*Math.sin(j*.53));
       p.line(x,b-4,x+1,b,light(c,.14));p.set(x+1,b,dark(c,.26));
     }
   }else if(l.mustache){
     for(let d of [-1,1]){p.line(20,23,20+d*6,25,dark(hair,.32));p.rect(19+d*5,23,3,1,hi);}
   }else{
     p.rect(16,24,10,3,skin);
     const w=job&&['flour','wave','kerchief'].includes(job[2])?4:3;
     p.rect(21-w,25,w*2,1,'#88413b');p.set(20-w,24,'#88413b');p.set(21+w,24,'#88413b');
     p.rect(20,26,3,1,blush);
   }
   if(!l.hat||l.hat==='none'||l.hat==='cicek_taci'){
     if(l.hat!=='cicek_taci')for(let i=0;i<4;i++){
       const a=11+i*4,b=(st===1||st===6)?4+(i%2):6+Math.abs(i-2);
       p.line(a,b,a+3,b-2,hi);p.set(a,b+1,light(hi,.16));
     }
     for(let i=0;i<5;i++){const a=11+i*3;p.line(a,10,a+(st===2?4:1),11+(i+st)%3,hair);}
   }
   if([3,4,5,7].includes(st)){p.rect(9,12,2,6,hi);p.set(10,13,light(hi,.24));}
   if(st===3||st===7)p.line(9,19,10,st===3?30:24,hi);
   if(st===4){p.line(5,14,4,20,hi);p.rect(7,11,3,2,red);p.set(8,11,gold);}
   if(st===5&&l.hat==='none'){p.rect(10,5,7,2,red);p.set(12,5,gold);}
   if(st===6&&l.hat==='none')for(let i=0;i<6;i++)p.ellipse(10+4*i,6+i%2,2,2,hi);
   switch(l.hat){
     case 'hasir':for(let i=8;i<33;i+=3)p.rect(i,9,1,3,'#e4ab4c');p.rect(12,5,16,1,cream);p.rect(8,7,24,2,red);break;
     case 'kaptan':p.rect(8,7,24,2,navy);p.rect(16,4,9,2,gold);p.rect(19,2,3,6,navy);p.rect(11,8,2,2,gold);break;
     case 'kasket':case 'flat':p.line(10,7,19,2,'#b09770');p.line(19,2,29,7,'#937659');p.rect(8,9,23,1,'#8d714f');p.rect(11,9,2,2,gold);break;
     case 'bandana':p.rect(9,9,22,1,'#ff9475');p.poly([[9,9],[1,12],[4,16],[10,11]],red);for(let i=10;i<31;i+=5)p.rect(i,7,2,2,cream);break;
     case 'usta':p.rect(10,7,20,2,leather);p.rect(21,7,4,3,gold);p.rect(8,10,23,1,'#81a777');break;
     case 'cicek_taci':for(let i=9;i<33;i+=5){p.rect(i-1,7,3,4,i%2?'#ef7770':cream);p.rect(i,8,2,2,gold);}break;
     case 'denizci_bere':p.rect(8,9,24,1,red);p.rect(18,8,4,4,gold);p.rect(19,9,2,2,navy);p.rect(11,5,7,1,'#4a688d');break;
     case 'fener_beresi':p.rect(8,9,24,1,'#936cb1');p.rect(17,7,7,6,leather);p.rect(18,8,5,4,gold);p.rect(19,8,3,3,cream);break;
   }
   if(!o.wf27){
     for(const d of [-1,1]){
       const x=20+d*6,c=job?job[0]:o.shirt2;
       p.line(x,32,20+d,36,c);p.line(x+d,32,20+2*d,36,light(c,.22));
     }
     const trim=job?job[1]:gold;
     if(['rain','buttons','overalls','apron'].includes(o.pat))for(const x of [14,26])p.rect(x,35,2,2,trim);
     if(o.id==='orgu_hirka')p.rect(19,35,3,5,leather);
     if(o.id==='cizgili')p.rect(17,33,6,2,red);
     if(o.id==='festival_tisort'){p.rect(16,36,9,1,cream);p.rect(20,34,1,5,gold);}
     if(o.id==='yagmurluk')for(const x of [9,26])p.rect(x,37,5,2,cream);
   }
   if(!job)return;
   const [base,trim,mark]=job;
   p.rect(9,36,5,3,base);p.rect(10,36,3,1,trim);
   if(mark==='mayor'||mark==='flour'||mark==='tea'){
     const frame=mark==='mayor'?navy:leather;
     for(const x of [12,22]){
       p.rect(x,15,8,1,frame);p.rect(x,16,1,5,frame);p.rect(x+7,16,1,5,frame);p.rect(x+1,21,6,1,frame);
       p.set(x+1,16,cream);
     }
     p.rect(20,17,2,1,frame);
   }
   if(mark==='float'||mark==='fish'){p.rect(12,33,2,6,cream);p.rect(12,34,2,2,red);p.rect(25,33,2,7,leather);}
   if(mark==='tool'){p.rect(12,32,3,8,leather);p.rect(12,36,3,2,trim);p.rect(26,32,3,8,leather);p.rect(26,36,3,2,trim);}
   if(mark==='flower'||mark==='kerchief'){p.ellipse(10,22,1.5,2,gold);p.rect(10,22,1,2,cream);p.ellipse(10,10,3,2,trim);p.ellipse(13,9,2,3,base);p.rect(11,9,2,2,gold);}
   if(mark==='captain'||mark==='mayor'){p.rect(25,34,4,5,gold);p.rect(26,34,2,3,red);p.line(8,35,12,35,gold);}
   if(mark==='wave'){p.rect(13,32,14,2,navy);p.line(15,33,12,38,teal);}
   if(l.scarf){p.rect(14,32,13,2,l.scarf);p.rect(14,34,3,4,l.scarf);p.rect(14,36,3,1,cream);}
 }
 return {locks,hat,suit,face,portrait};
})();

function drawHair(pb, look, ox, oy, hat) {
  const hc = HAIR_COLORS[look.hairColor] || HAIR_COLORS[0]; const H = hc[0], HL = hc[1], HD = dark(hc[0], 0.25);
  const st = look.hair | 0; const P = (x, y, c) => pb.set(ox + x, oy + y, c || H);
  const cap = () => { for (let x = 5; x <= 11; x++) P(x, 2); for (let x = 4; x <= 12; x++) { P(x, 3); P(x, 4, x > 9 ? H : H); } for (let x = 4; x <= 7; x++) P(x, 5); P(4, 6); P(4, 7); P(5, 6); P(4, 8, HD); for (let x = 6; x <= 10; x++) P(x, 2, x === 8 ? HL : H); P(7, 3, HL); P(8, 3, HL); };
  switch (st) {
    case 0: cap(); P(11, 5); P(12, 5, HD); break;
    case 1: cap(); [5, 7, 9, 11].forEach(x => { P(x, 1); P(x, 0, HD); }); P(12, 5); P(10, 5, HD); break;
    case 2: cap(); for (let x = 8; x <= 12; x++) P(x, 5); P(12, 6); P(9, 4, HL); P(10, 4, HL); P(7, 4, HD); break;
    case 3: cap(); for (let y = 5; y <= 15; y++) { P(3, y); P(4, y); P(5, y, y > 11 ? HD : H); } P(6, 6); P(11, 5); P(2, 10, HD); P(2, 12, HD); break;
    case 4: cap(); P(11, 5); for (let y = 4; y <= 11; y++) { P(2, y, y % 3 ? H : HD); P(3, y); } P(1, 9); P(1, 10); P(3, 4, '#c84a6a'); P(3, 5, '#c84a6a'); break;
    case 5: cap(); pb.ellipse(ox + 5, oy + 1.5, 2.6, 2.1, H); P(5, 0, HL); P(6, 1, HL); P(11, 5); P(12, 6, HD); break;
    case 6: for (let y = 1; y <= 6; y++) for (let x = 3; x <= 13; x++) { const ins = (y > 1 || (x > 4 && x < 12)) && !(y > 4 && x > 7) && !(y === 6 && x > 5); if (ins) P(x, y, ihash(x, y, 7) < 0.3 ? HL : (ihash(x, y, 3) < 0.25 ? HD : H)); } for (let y = 6; y <= 10; y++) { P(3, y); P(4, y, HD); } P(2, 4); P(14, 3, H); P(8, 0); P(10, 0); P(6, 0); break;
    case 7: cap(); for (let y = 5; y <= 10; y++) { P(3, y); P(4, y); P(5, y, HD); } for (let x = 8; x <= 12; x++) P(x, 5); P(12, 6); P(12, 7); P(3, 11, HD); P(4, 11, HD); break;
  }
  Tailor.locks(P,st,H,HL,HD);
}
function drawHat(pb, id, ox, oy) {
  const P = (x, y, c) => pb.set(ox + x, oy + y, c);
  switch (id) {
    case 'klasik': { const c = '#6f7a4a', d = '#535c36', l = '#8a9660'; for (let y = 0; y <= 3; y++) for (let x = 5; x <= 11; x++) P(x, y, y === 0 && (x === 5 || x === 11) ? null : (y === 3 ? d : (x === 6 ? l : c))); for (let x = 3; x <= 13; x++) P(x, 4, x === 3 || x === 13 ? d : c); P(4, 5, d); P(12, 5, d); break; }
    case 'bere': { const c = '#3a6a9a', d = '#2a4e74', l = '#5a8aba'; for (let y = 1; y <= 4; y++) for (let x = 4; x <= 12; x++) { if (y === 1 && (x < 6 || x > 10)) continue; P(x, y, y === 4 ? d : (x % 2 ? c : l)); } P(8, 0, '#e8e2d0'); P(7, 0, '#d8d2c0'); P(9, 0, '#d8d2c0'); break; }
    case 'hasir': { const c = '#e8cf7a', d = '#c8aa52', b = '#b84a3a'; for (let y = 0; y <= 3; y++) for (let x = 5; x <= 11; x++) { if (y === 0 && (x === 5 || x === 11)) continue; P(x, y, y === 3 ? b : ((x + y) % 2 ? c : d)); } for (let x = 1; x <= 15; x++) P(x, 4, (x % 2) ? c : d); P(1, 5, d); P(15, 5, d); break; }
    case 'kaptan': { const w = '#f4f2ea', g = '#d8d4c8'; for (let y = 0; y <= 3; y++) for (let x = 4; x <= 12; x++) { if (y === 0 && (x < 5 || x > 11)) continue; P(x, y, y === 3 ? '#1e2230' : (y === 0 ? g : w)); } for (let x = 9; x <= 14; x++) P(x, 4, '#1a1c26'); P(8, 1, '#e8b830'); P(8, 2, '#c89820'); break; }
    case 'usta': { const c = '#4a7a5a', d = '#355a42'; for (let y = 0; y <= 3; y++) for (let x = 5; x <= 11; x++) { if (y === 0 && (x === 5 || x === 11)) continue; P(x, y, y === 3 ? d : c); } for (let x = 3; x <= 13; x++) P(x, 4, d); P(6, 1, '#e8483a'); P(9, 0, '#f2d030'); P(10, 2, '#3a8ae8'); P(7, 2, '#f0f0f0'); break; }
    case 'kasket': case 'flat': { const c = '#6a6258', d = '#4e4840'; for (let y = 2; y <= 4; y++) for (let x = 4; x <= 12; x++) { if (y === 2 && (x < 5 || x > 11)) continue; P(x, y, y === 4 ? d : c); } for (let x = 10; x <= 14; x++) P(x, 4, d); break; }
    case 'denizci_bere': { const c = '#2a3a66', d = '#1c2848'; for (let y = 1; y <= 4; y++) for (let x = 4; x <= 12; x++) { if (y === 1 && (x < 6 || x > 10)) continue; P(x, y, y === 4 ? '#f4f0e4' : (x % 3 ? c : d)); } P(8, 0, '#c4473f'); P(7, 0, '#c4473f'); break; }
    case 'cicek_taci': { const fl = ['#f26a8a', '#f2d030', '#f4f0f8', '#c87af0']; for (let x = 4; x <= 12; x++) { P(x, 3, '#4a8a3a'); if (x % 2 === 0) { P(x, 2, fl[(x / 2) % 4]); P(x, 1, light(fl[(x / 2) % 4], .3)); } } break; }
    case 'fener_beresi': { const c = '#6a3a8a', d = '#4a2a6a'; for (let y = 1; y <= 4; y++) for (let x = 4; x <= 12; x++) { if (y === 1 && (x < 6 || x > 10)) continue; P(x, y, y === 4 ? d : ((x + y) % 2 ? c : light(c, .15))); } P(8, -0, '#f6d838'); P(8, 0, '#ffe870'); P(7, 0, '#f2a830'); P(9, 0, '#f2a830'); break; }
    case 'bandana': { const c = '#c8423a', d = '#9a2e28'; for (let y = 2; y <= 4; y++) for (let x = 4; x <= 12; x++) { if (y === 2 && (x < 5 || x > 11)) continue; P(x, y, (x + y) % 3 === 0 ? '#f0e0d0' : c); } P(3, 4, d); P(2, 5, d); P(2, 4, c); P(3, 6, d); break; }
  }
  if(id==='klasik'){
    for(let x=5;x<=11;x++)P(x,3,x<8?'#9d5028':'#70402e');
    P(5,1,'#e9a548');P(6,2,'#ffd57b');P(7,3,'#ffcb68');P(8,1,'#94ad64');
    for(let x=4;x<12;x++)P(x,4,x<7?'#b7c17c':'#758b4b');
  }
  if(id==='bere'){
    for(let x=4;x<=12;x++)P(x,4,x%2?'#27637b':'#2e7594');
    P(10,3,'#f7d08c');P(11,3,'#b7623e');P(10,4,'#b7623e');P(11,4,'#e7a54d');
  }
  Tailor.hat(P,id);
}
/* pose: {frame name} -> el noktası döndürür */
function personPB(look, pose) {
  const pb = new PB(CH_W, CH_H);
  const sk = SKINS[look.skin] || SKINS[0], SK = sk[0], SD = sk[1];
  const of = outfitOf(look);
  const broad = look.body === 1;
  const walk = pose.startsWith('walk') ? (+pose[4]) : -1;
  const bob = (walk === 1 || walk === 3 || pose === 'idle1') ? 1 : 0;
  const sad = pose === 'sad' ? 1 : 0;
  const oy = 1 + bob + sad; const ox = 0;
  const P = (x, y, c) => pb.set(ox + x, y, c);
  /* bacaklar */
  const pants = of.pants, pantsD = dark(pants, 0.25), shoe = of.shoes;
  let lA = 6, lB = 9;
  if (walk === 0) { lA = 5; lB = 10; } else if (walk === 2) { lA = 9; lB = 6; }
  const legTop = 22, legBot = 27;
  for (let y = legTop; y <= legBot; y++) { P(lA, y, pantsD); P(lA + 1, y, pantsD); }
  for (let y = legTop; y <= legBot; y++) { P(lB, y, pants); P(lB + 1, y, y === legTop ? pantsD : pants); }
  for (const [lx, c] of [[lA, dark(shoe, 0.2)], [lB, shoe]]) { P(lx, 28, c); P(lx + 1, 28, c); P(lx + 2, 28, c); P(lx, 29, dark(c, 0.3)); P(lx + 1, 29, dark(c, 0.3)); P(lx + 2, 29, dark(c, 0.3)); }
  /* gövde */
  const tx0 = broad ? 4 : 5, tx1 = broad ? 12 : 11; const ty0 = 13 + oy - 1, ty1 = 21;
  const sh = of.shirt, sh2 = of.shirt2;
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    let c = x === tx0 ? dark(sh, 0.2) : sh;
    if (of.pat === 'plaid') c = ((x % 3 === 0) || (y % 3 === 0)) ? sh2 : (x === tx0 ? dark(sh, .2) : sh);
    else if (of.pat === 'knit') c = (y % 2) ? dark(sh, 0.08) : sh;
    else if (of.pat === 'vest') c = (x <= tx0 + 1 || x >= tx1 - 1 || y > ty1 - 3) ? sh2 : sh;
    else if (of.pat === 'nordic') c = (y === ty0 + 2 || y === ty0 + 4) ? sh2 : (y === ty0 + 3 ? ((x % 2) ? sh2 : sh) : sh);
    else if (of.pat === 'flower') c = ihash(x, y, 4) < 0.18 ? sh2 : (ihash(x, y, 8) < 0.1 ? '#f8f4e8' : sh);
    else if (of.pat === 'buttons' && x === 9) c = (y % 2) ? '#e8c050' : dark(sh, 0.15);
    else if (of.pat === 'rain') c = x === 9 ? sh2 : sh;
    else if (of.pat === 'stripes') c = (y % 2) ? sh2 : (x === tx0 ? dark(sh, 0.15) : sh);
    else if (of.pat === 'logo') c = (y >= ty0 + 2 && y <= ty0 + 4 && x >= 8 && x <= 10) ? sh2 : (x === tx0 ? dark(sh, .2) : sh);
    if (y === ty0 && x > tx0 + 1 && x < tx1 - 1) c = light(c, 0.18);
    if (y === ty1) c = dark(c, 0.18);
    P(x, y, c);
  }
  if (of.pat === 'rain') { for (let x = tx0; x <= tx1; x++) { P(x, 22, sh); P(x, 23, x === tx0 ? dark(sh, .2) : sh); } P(9, 22, sh2); }
  if (of.pat === 'apron' || of.pat === 'overalls') {
    const ac = of.apron; for (let y = ty0 + 2; y <= (of.pat === 'apron' ? 24 : 21); y++) for (let x = 7; x <= tx1; x++) P(x, y, x === 7 ? dark(ac, 0.15) : ac);
    P(8, ty0, ac); P(8, ty0 + 1, ac); P(11, ty0, ac); P(11, ty0 + 1, ac);
    if (of.pat === 'overalls') { P(9, ty0 + 3, '#e8c050'); for (let y = 22; y <= 26; y++) { P(lA, y, dark(ac, .25)); P(lA + 1, y, dark(ac, .25)); P(lB, y, ac); P(lB + 1, y, ac); } }
  }
  if(of.id==='wf27_red_winter_coat'){
    for(let x=tx0;x<=tx1;x++){P(x,ty1,'#fff6da');P(x,ty1-1,'#772d3a');}
    for(let y=ty0;y<ty1-1;y++){P(8,y,'#832538');P(9,y,y%2?'#ffc061':'#e04942');}
    P(7,ty0,'#fff6da');P(10,ty0,'#fff6da');P(11,ty0+1,'#ffca62');
  }else if(of.id==='wf27_ice_blue_sweater'){
    for(let x=tx0;x<=tx1;x++){P(x,ty1,'#28547f');P(x,ty0+3,'#4987ac');P(x,ty0+2+(x%2)*2,'#457298');}
    for(const x of [7,11]){P(x,ty0+3,'#fffdeb');P(x,ty0+2,'#fffdeb');P(x,ty0+4,'#fffdeb');}
  }
  if(of.id==='tisort'||of.id==='yelek'){
    const vest=of.id==='yelek', c=vest?sh2:'#315d8e';
    for(const x of [lA,lB]){
      P(x,26,dark(pants,.34));P(x+1,26,light(pants,.15));P(x+1,28,'#a76441');P(x+2,28,'#c38757');
    }
    for(let x=tx0;x<=tx1;x++){P(x,21,'#69452e');P(x,20,dark(c,.25));}
    P(tx1-1,21,'#e7b765');
    for(let x=tx0+1;x<tx1;x++)P(x,ty0,c);
    P(9,ty0,'#ffedbe');P(10,ty0,'#f4cb86');
    if(vest){
      for(let x=tx0;x<9;x++)for(let y=ty0+1;y<20;y++)P(x,y,x===tx0?'#405336':'#7b914a');
      pb.rect(tx0,17,4,3,'#4e6136');pb.rect(tx0,17,4,1,'#b49b59');P(tx0+2,18,'#ffdd92');
      P(tx1,16,'#e0ad55');
    }else{
      P(tx0+1,16,'#579ad5');P(tx0+1,17,'#579ad5');
      pb.rect(tx0,19,tx1-tx0+1,1,'#92c2dc');P(tx0,19,c);
      P(11,ty0+2,'#fff6c7');
    }
  }
  Tailor.suit(pb,look,of,tx0,tx1,ty0,lA,lB);
  if(Tailor.farmCloth)Tailor.farmCloth(pb,look,oy-1);
  if (look.scarf) { for (let x = 6; x <= 11; x++) P(x, ty0, look.scarf); P(6, ty0 + 1, look.scarf); P(5, ty0 + 2, dark(look.scarf, .2)); }
  if(look.scarf==='#c8323a'){
    P(6,ty0+2,'#ffda85');P(6,ty0+3,'#ab2c39');P(6,ty0+4,'#ffead5');P(9,ty0,'#ffd787');
  }
  /* kafa */
  const hy = oy - 1; // kafa üst ofseti
  for (let y = 3; y <= 11; y++) for (let x = 4; x <= 12; x++) {
    if ((y === 3 || y === 11) && (x === 4 || x === 12)) continue;
    P(x, y + hy, x <= 5 ? SD : SK);
  }
  P(13, 7 + hy, SK); P(13, 8 + hy, SD); // burun
  P(6, 7 + hy, SD); P(6, 8 + hy, dark(SD, 0.15)); // kulak
  P(7, 12 + hy, SD); P(8, 12 + hy, SD); // boyun
  const eyeC = '#241a26';
  if (sad) { P(9, 8 + hy, eyeC); P(11, 8 + hy, eyeC); P(10, 10 + hy, dark(SD, 0.3)); P(11, 10 + hy, dark(SD, 0.3)); }
  else if (pose === 'catch') { P(9, 7 + hy, eyeC); P(11, 7 + hy, eyeC); P(9, 6 + hy, eyeC); P(11, 6 + hy, eyeC); P(10, 9 + hy, '#9a3a3a'); P(11, 9 + hy, '#9a3a3a'); P(10, 10 + hy, '#c86060'); }
  else { const blink = pose === 'idle1' && look._blink; P(9, 7 + hy, eyeC); P(11, 7 + hy, eyeC); if (!blink) { P(9, 6 + hy, eyeC); P(11, 6 + hy, eyeC); } P(10, 9 + hy, dark(SD, 0.25)); P(11, 9 + hy, dark(SD, 0.15)); }
  P(12, 8 + hy, mix(SK, '#e86a6a', 0.35));
  if (look.beard) { const bc = look.beardColor || (HAIR_COLORS[look.hairColor] || HAIR_COLORS[0])[0]; for (let y = 9; y <= 12; y++) for (let x = 6; x <= 12; x++) { if (y === 12 && (x < 8 || x > 11)) continue; if (y === 9 && x < 9) continue; P(x, y + hy, (x + y) % 3 ? bc : dark(bc, 0.15)); } P(10, 9 + hy, dark(bc, 0.2)); }
  if (look.mustache) { const bc = (HAIR_COLORS[look.hairColor] || HAIR_COLORS[0])[0]; for (let x = 9; x <= 12; x++) P(x, 9 + hy, bc); }
  if((of.id==='tisort'||of.id==='yelek')&&!look.beard&&!look.mustache){
    P(7,8+hy,mix(SK,'#f36f58',.42));P(8,8+hy,mix(SK,'#f36f58',.35));
    P(6,7+hy,light(SK,.28));P(8,11+hy,SD);P(9,11+hy,SD);
    if(!sad&&pose!=='catch'){P(10,9+hy,SK);P(11,9+hy,SK);P(11,10+hy,'#864536');P(12,9+hy,'#954b3c');}
  }
  Tailor.face(pb,look,hy,pose,SK,SD);
  /* saç + şapka */
  const tmp = new PB(CH_W, CH_H);
  drawHair(tmp, look, 0, hy, look.hat);
  if (look.hat && look.hat !== 'none') { for (let y = 0; y <= 4 + hy; y++) for (let x = 0; x < CH_W; x++) if (y < 3 + hy) tmp.d[y * CH_W + x] = 0; drawHat(tmp, look.hat, 0, hy); }
  pb.blit(tmp, 0, 0);
  /* kollar */
  const sleeve = of.pat === 'rain' ? sh : (of.pat === 'vest' ? sh : sh); const shortS = of.id === 'tisort' || of.id === 'tropik';
  const armC = (k) => (shortS && k > 1) ? SK : dark(sleeve, 0.08);
  let hand = null; const ay = ty0 + 1;
  const arm = (pts) => { pts.forEach((p, k) => { P(p[0], p[1], armC(k)); P(p[0], p[1] + 1, dark(armC(k), 0.12)); }); };
  switch (pose) {
    case 'hold': case 'reel0': case 'reel1': {
      arm([[9, ay], [10, ay + 1], [11, ay + 2], [12, ay + 2], [13, ay + 2]]); P(14, ay + 2, SK); P(14, ay + 3, SD); hand = [14, ay + 2];
      if (pose === 'reel0') { P(12, ay + 4, SK); P(11, ay + 4, sleeve); } else if (pose === 'reel1') { P(13, ay + 5, SK); P(12, ay + 4, sleeve); }
      break;
    }
    case 'charge': arm([[9, ay], [8, ay - 1], [7, ay - 2], [7, ay - 3]]); P(7, ay - 4, SK); P(6, ay - 4, SK); hand = [7, ay - 4]; break;
    case 'cast': arm([[10, ay], [11, ay - 1], [12, ay - 2], [13, ay - 3]]); P(14, ay - 4, SK); P(14, ay - 3, SD); hand = [14, ay - 4]; break;
    case 'catch': arm([[10, ay], [11, ay - 1], [12, ay - 3], [12, ay - 5]]); P(12, ay - 6, SK); P(13, ay - 6, SK); arm([[6, ay], [6, ay - 2], [7, ay - 4]]); P(7, ay - 6, SK); hand = [10, ay - 7]; break;
    default: {
      const sw = walk === 0 ? 1 : walk === 2 ? -1 : 0;
      if (walk >= 0) { P(6 - sw, ay + 1, dark(sleeve, 0.3)); P(6 - sw, ay + 2, dark(sleeve, 0.3)); P(6 - sw, ay + 4, SD); }
      for (let k = 0; k < 5; k++) { P(9 + (k > 2 ? sw : 0), ay + k, armC(k + 1)); P(10 + (k > 2 ? sw : 0), ay + k, dark(armC(k + 1), 0.1)); }
      P(9 + sw, ay + 5, SK); P(10 + sw, ay + 5, SD); hand = [10 + sw, ay + 5];
    }
  }
  if(of.id==='tisort'||of.id==='yelek'){
    P(9,ay,light(sh,.24));P(10,ay+1,of.id==='tisort'?'#264e7a':dark(sh,.2));
    if(pose==='reel1')P(12,ay+5,SD);
  }
  if(hand){
    const [hx,hy]=hand;
    P(hx,hy,light(SK,.09));P(hx,hy+1,SD);
    if(['hold','reel0','reel1'].includes(pose)){
      P(hx-1,hy,SK);P(hx-2,hy,light(sh,.38));P(hx-2,hy+1,dark(sh,.16));
    }else if(pose.startsWith('idle')||walk>=0){
      P(hx,hy-1,shortS?SK:light(sh,.3));P(hx+1,hy-1,shortS?SD:dark(sh,.12));
    }
  }
  if(walk>=0 || pose.startsWith('idle') || pose==='sad'){
    const x=hand[0]-1, cuff=shortS?ay+1:ay+3;
    P(8,ay,dark(sh,.35));P(8,ay+1,dark(sh,.35));
    P(x,cuff,shortS?'#ffedc5':light(sh,.4));P(x+1,cuff,shortS?'#e9cea3':light(sh,.16));
    P(x-1,cuff+1,shortS?SD:dark(sh,.18));P(x,hand[1],SD);
  }
  pb.outline(null, 0.6);
  pb._hand = hand;
  return pb;
}
const POSES = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'hold', 'charge', 'cast', 'reel0', 'reel1', 'catch', 'sad'];
const lookKey = l => JSON.stringify([l.portRole,l.gender,l.skin, l.hair, l.hairColor, l.body, l.outfit, l.hat, l.beard, l.mustache, l.scarf,l.beardColor,l._blink]);
function personSprite(look, pose, flip) {
  const key = 'p:' + lookKey(look) + ':' + pose + (flip ? ':f' : '');
  return Atlas.get(key, () => { const pb = personPB(look, pose); const r = flip ? pb.flipX() : pb; const c = r.canvas(); c._hand = flip ? [CH_W - 1 - pb._hand[0], pb._hand[1]] : pb._hand; return c; });
}
function handOf(look, pose) { return personSprite(look, pose)._hand; }

/* ---------- Portre (40×40) ---------- */
function portraitPB(look) {
  const pb = new PB(40, 40);
  const sk = SKINS[look.skin] || SKINS[0], SK = sk[0], SD = sk[1];
  const of = outfitOf(look);
  const hc = HAIR_COLORS[look.hairColor] || HAIR_COLORS[0], H = hc[0], HL = hc[1], HD = dark(H, 0.25);
  /* omuzlar */
  pb.ellipse(20, 41, 17, 10, of.shirt, (x, y) => x < 12 ? dark(of.shirt, 0.15) : (of.pat === 'plaid' && (x % 4 === 0 || y % 4 === 0) ? of.shirt2 : (of.pat === 'flower' && ihash(x, y, 2) < 0.15 ? of.shirt2 : of.shirt)));
  if (of.pat === 'apron' || of.pat === 'overalls') { pb.rect(14, 33, 12, 7, of.apron); pb.rect(14, 31, 2, 3, of.apron); pb.rect(24, 31, 2, 3, of.apron); }
  if (of.pat === 'vest') { pb.rect(6, 33, 7, 7, of.shirt2); pb.rect(27, 33, 7, 7, of.shirt2); }
  if (of.pat === 'buttons') { for (let y = 33; y < 40; y += 2) pb.set(20, y, '#e8c050'); }
  if (of.pat === 'nordic') { for (let x = 6; x < 34; x++) pb.set(x, 35, (x % 2) ? of.shirt2 : of.shirt); pb.rect(6, 34, 28, 1, of.shirt2); pb.rect(6, 36, 28, 1, of.shirt2); }
  if (of.pat === 'rain') { pb.rect(19, 32, 2, 8, of.shirt2); }
  if (of.pat === 'stripes') { for (let y = 32; y < 40; y += 2) for (let x = 2; x < 38; x++) if (pb.has(x, y)) pb.set(x, y, of.shirt2); }
  if (of.pat === 'logo') { pb.ellipse(20, 36, 3, 2.5, of.shirt2); }
  if (look.scarf) { pb.rect(13, 30, 14, 3, look.scarf); pb.rect(13, 33, 3, 4, dark(look.scarf, .2)); }
  if(of.id==='wf27_red_winter_coat'){
    for(const d of [-1,1])for(let i=0;i<3;i++)pb.line(19+d*8,32+i,20+d*3,36+i,'#fff5dc');
    pb.rect(19,36,2,4,'#7e2740');pb.rect(19,37,2,2,'#ffce68');
  }else if(of.id==='wf27_ice_blue_sweater'){
    for(let x=6;x<34;x++)pb.set(x,35+Math.abs(x%6-3),'#326291');
  }
  if(look.scarf==='#c8323a'){pb.rect(13,34,3,1,'#ffe799');pb.rect(13,37,3,2,'#b53042');}
  /* boyun & kafa */
  pb.rect(16, 26, 8, 6, SD);
  pb.ellipse(20, 17, 10.5, 11.5, SK, (x, y) => x < 13 ? SD : (x > 25 && y > 18 && y < 24 ? mix(SK, '#f08a7a', 0.12) : SK));
  pb.ellipse(10, 19, 2, 3, SD);
  /* saç kapağı */
  const hairTop = (x, y) => (ihash(x, y, 5) < 0.12 ? HL : (x < 14 ? HD : H));
  const st = look.hair | 0;
  if (st === 6) pb.ellipse(20, 11, 14, 10, H, hairTop); else pb.ellipse(20, 11, 11.5, 7.5, H, hairTop);
  if (st === 3 || st === 7) { pb.rect(8, 10, 5, st === 3 ? 22 : 16, H); pb.rect(27, 10, 4, st === 3 ? 12 : 12, HD); }
  if (st === 4) { pb.ellipse(6, 18, 3, 8, H); pb.rect(7, 10, 3, 4, '#c84a6a'); }
  if (st === 5) pb.ellipse(14, 4, 5, 4, H, hairTop);
  if (st === 1) for (let x = 11; x <= 29; x += 3) { pb.set(x, 3, H); pb.set(x + 1, 3, H); pb.set(x, 2, HD); }
  if (st === 2) { for (let x = 16; x <= 30; x++) for (let y = 9; y <= 12 - Math.floor((x - 16) / 5); y++) pb.set(x, y, H); }
  if (st === 0 || st === 7) for (let x = 20; x <= 29; x++) pb.set(x, 11, H);
  /* yüz */
  const E = '#241a26';
  for (const ex of [16, 24]) { pb.rect(ex - 1, 17, 4, 3, '#fbf8f2'); pb.rect(ex + 1, 17, 2, 3, E); pb.set(ex + 1, 17, '#5a4a6a'); pb.rect(ex - 1, 16, 4, 1, E); pb.set(ex + 2, 18, '#ffffff'); }
  pb.rect(14, 14, 4, 1, HD); pb.rect(23, 14, 4, 1, HD);
  pb.set(22, 21, SD); pb.set(22, 22, SD); pb.set(21, 23, SD);
  pb.rect(18, 25, 5, 1, '#8a3a3a'); pb.set(17, 24, '#8a3a3a'); pb.set(23, 24, '#8a3a3a'); pb.rect(19, 26, 3, 1, '#c86868');
  pb.rect(12, 22, 2, 1, mix(SK, '#f06a6a', 0.4)); pb.rect(27, 22, 2, 1, mix(SK, '#f06a6a', 0.4));
  if (look.beard) { const bc = look.beardColor || H; pb.ellipse(20, 26, 9.5, 6, bc, (x, y) => (y < 25 && x > 16 && x < 24) ? null : ((x + y) % 3 ? bc : dark(bc, 0.15))); for (let y = 24; y <= 26; y++) for (let x = 17; x <= 23; x++) if (y === 25 || y === 26) pb.set(x, y, y === 25 ? '#8a3a3a' : bc); pb.rect(16, 23, 9, 1, bc); }
  if (look.mustache) { pb.rect(16, 23, 9, 2, H); pb.set(15, 24, H); pb.set(25, 24, H); }
  /* şapka */
  const hat = look.hat;
  if (hat === 'klasik') { pb.ellipse(20, 7, 10, 6, '#6f7a4a'); pb.rect(5, 9, 30, 3, '#535c36'); pb.rect(11, 3, 16, 1, '#8a9660'); }
  if (hat === 'bere') { pb.ellipse(20, 8, 12, 7, '#3a6a9a', (x) => x % 2 ? '#3a6a9a' : '#5a8aba'); pb.rect(8, 9, 24, 3, '#2a4e74'); pb.ellipse(20, 1.5, 3, 2, '#e8e2d0'); }
  if (hat === 'hasir') { pb.ellipse(20, 6, 8, 5, '#e8cf7a', (x, y) => (x + y) % 2 ? '#e8cf7a' : '#c8aa52'); pb.rect(12, 8, 16, 2, '#b84a3a'); pb.rect(1, 10, 38, 2, '#d8bc62'); }
  if (hat === 'kaptan') { pb.ellipse(20, 6, 12, 5, '#f4f2ea'); pb.rect(8, 8, 24, 3, '#1e2230'); pb.rect(18, 3, 4, 4, '#e8b830'); pb.rect(20, 11, 13, 2, '#1a1c26'); }
  if (hat === 'usta') { pb.ellipse(20, 7, 10, 6, '#4a7a5a'); pb.rect(5, 9, 30, 3, '#355a42'); pb.set(14, 5, '#e8483a'); pb.set(20, 3, '#f2d030'); pb.set(25, 6, '#3a8ae8'); }
  if (hat === 'denizci_bere') { pb.ellipse(20, 8, 12, 7, '#2a3a66', (x) => x % 3 ? '#2a3a66' : '#1c2848'); pb.rect(8, 9, 24, 3, '#f4f0e4'); pb.ellipse(20, 1.5, 3, 2, '#c4473f'); }
  if (hat === 'cicek_taci') { pb.rect(9, 8, 22, 2, '#4a8a3a'); ['#f26a8a', '#f2d030', '#f4f0f8', '#c87af0', '#f26a8a', '#f2d030'].forEach((c, i) => pb.ellipse(11 + i * 3.6, 7, 2, 2, c)); }
  if (hat === 'fener_beresi') { pb.ellipse(20, 8, 12, 7, '#6a3a8a', (x, y) => (x + y) % 2 ? '#6a3a8a' : '#7a4a9a'); pb.rect(8, 9, 24, 3, '#4a2a6a'); pb.ellipse(20, 1.5, 3, 2.5, '#ffe870'); pb.set(20, 1, '#ffffff'); }
  if (hat === 'kasket') { pb.ellipse(20, 8, 11, 5, '#6a6258'); pb.rect(18, 10, 16, 2, '#4e4840'); }
  if (hat === 'flat') { pb.ellipse(20, 8, 11, 5, '#6a6258'); pb.rect(18, 10, 16, 2, '#4e4840'); }
  if (hat === 'bandana') { pb.ellipse(20, 9, 11, 5.5, '#c8423a', (x, y) => (x + y) % 4 === 0 ? '#f0e0d0' : '#c8423a'); pb.rect(5, 11, 5, 3, '#9a2e28'); }
  if(hat==='klasik'){
    pb.rect(10,7,20,3,'#77412e');pb.rect(10,7,20,1,'#ab5932');
    pb.rect(6,10,28,1,'#9eab68');pb.line(9,3,13,8,'#f1ad4d');
    pb.rect(8,3,3,2,'#ffdb72');pb.rect(13,7,3,3,'#edaf53');pb.set(14,8,'#ffe4a6');
  }
  if(hat==='bere'){
    for(let x=8;x<32;x+=2)pb.rect(x,9,1,3,'#3d7094');
    pb.rect(24,8,5,4,'#a85e34');pb.rect(25,9,3,2,'#eeb96a');
  }
  if(of.id==='tisort'||of.id==='yelek'){
    const c=of.id==='tisort'?'#305c8f':of.shirt2;
    pb.line(13,32,19,35,c);pb.line(19,35,26,32,c);pb.rect(18,35,5,1,c);
    for(let x=5;x<35;x++)if(pb.has(x,38))pb.set(x,38,of.id==='tisort'?'#98cce3':'#a0945a');
    for(const x of [12,26])pb.rect(x,21,3,2,mix(SK,'#ed7356',.36));
    for(const x of [15,24]){pb.rect(x,17,3,4,E);pb.set(x,17,'#fff9d9');pb.set(x+1,20,'#744c3c');}
    if(of.id==='yelek'){pb.rect(9,35,6,4,'#576a39');pb.rect(9,35,6,1,'#b3ac6a');pb.set(12,37,'#f7cc7b');}
    else {pb.rect(26,35,4,1,'#eaf5e7');pb.set(27,34,'#eaf5e7');pb.set(27,36,'#eaf5e7');}
  }
  Tailor.portrait(pb,look,of,hc,SK,SD);
  if(Tailor.farmPortrait)Tailor.farmPortrait(pb,look);
  pb.outline(null, 0.55);
  return pb;
}
const portraitUrl = (look, sc) => Atlas.url('portrait:' + lookKey(look), () => portraitPB(look), sc || 2);

/* ---------- küçük canlılar ---------- */
function catPB(f) {
  const pb = new PB(14, 10); const c = '#d88a4a', d = '#a8642e', l = '#f0b070';
  pb.rect(2, 4, 8, 4, c); pb.rect(3, 3, 6, 1, l); pb.rect(9, 1, 4, 4, c); pb.set(9, 0, d); pb.set(12, 0, d); pb.set(11, 2, '#2a2020'); pb.set(12, 3, '#e87a7a');
  for (let i = 0; i < 4; i += 1) pb.set(3 + i * 2, 4, d);
  const lg = f ? [2, 5, 7, 9] : [3, 4, 8, 9]; lg.forEach(x => { pb.set(x, 8, d); pb.set(x, 9, d); });
  pb.set(1, 3 - (f ? 1 : 0), c); pb.set(0, 2 - (f ? 1 : 0), c); pb.set(1, 4, c);
  pb.outline(null, 0.5); return pb;
}
function gullPB(f) {
  const pb = new PB(13, 7); const w = '#f4f4f0', g = '#a8b0b8', k = '#2a2a30';
  pb.rect(4, 3, 5, 2, w); pb.set(9, 3, w); pb.set(10, 3, '#e8b030'); pb.set(8, 2, w); pb.set(9, 2, k);
  if (f === 0) { pb.line(1, 0, 4, 3, g); pb.line(12, 0, 8, 3, g); pb.set(1, 0, k); pb.set(12, 0, k); }
  else if (f === 1) { pb.rect(1, 3, 3, 1, g); pb.rect(9, 3, 3, 1, g); }
  else { pb.line(1, 6, 4, 4, g); pb.line(12, 6, 8, 4, g); }
  pb.set(3, 4, g); pb.outline(null, 0.45); return pb;
}
function gullStandPB() { const pb = new PB(10, 9); pb.rect(2, 2, 5, 3, '#f4f4f0'); pb.rect(3, 3, 4, 2, '#a8b0b8'); pb.rect(6, 0, 3, 3, '#f4f4f0'); pb.set(8, 1, '#2a2a30'); pb.set(9, 1, '#e8b030'); pb.set(1, 3, '#a8b0b8'); pb.set(4, 5, '#e8b030'); pb.set(4, 6, '#e8b030'); pb.set(5, 5, '#e8b030'); pb.set(5, 6, '#e8b030'); pb.outline(null, 0.45); return pb; }

// Keep fitting-room thumbnails separate from animation frames with hand anchors.
let fittingKey;
function fittingRoom(look,kind,it) {
  const key=lookKey(look);
  if(fittingKey!==key){Atlas.drop('tailor:');fittingKey=key;}
  const model=it ? {...look,[kind]:it.id} : look;
  const head=kind==='hat';
  return Atlas.url('tailor:'+(head?'head:':'full:')+lookKey(model),
    ()=>head ? portraitPB(model) : personPB(model,'idle0'), head?2:5);
}
