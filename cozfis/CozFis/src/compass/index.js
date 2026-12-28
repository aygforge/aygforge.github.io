'use strict';
const Compass=(()=>{
const {box,beam,panel,roof,facade,door,pane,canopy}=Waterfront,
 ink='#3e2830',oak='#754233',wood='#a45a38',honey='#d68b50',cream='#fff0c6',gold='#ffca65',teal='#276067',mint='#73c1b5',rose='#cb5038',navy='#213f49';
const tr=s=>{const a=s.split('|');return a[['tr','en','es','de','fr','pt-BR'].indexOf(I18N.lang)]||a[1]||a[0]};
const names=s=>tr(s).split('/'),pick=(s,i)=>names(s)[i], button=(a,label,i='',c='')=>`<button class="btn ${c}" data-a="cp" data-c="${a}" data-i="${i}">${label}</button>`,
 pix=(url,cls='')=>`<img class="pix ${cls}" src="${url}" alt="">`, open=(page,i)=>UI.openPanel('Compass',{page,i}),warn=m=>UI.toastNow(m,'warn'), pay=n=>img('coin',1,'ic')+' '+fmt(n),
 D=()=>S.compass, idle=()=>SETTINGS.reduced?'idle0':'idle'+(Math.floor(Game.t*1.45)%2),t=()=>SETTINGS.reduced?0:Game.t;
const common='Pusula/Adalar/Defter/Atölye/Evim/Teknem/Çık/Gir/Al/Kullan/Üzerinde/Geri/Ücretsiz/Balık tut/Sohbet/Keşfet/Kaydet/Değiştir/Yükselt/Düzenle/İlerle/İskele/İpucu|Compass/Islands/Journal/Workshop/My home/My boat/Leave/Enter/Buy/Use/Equipped/Back/Free/Fish/Talk/Explore/Save/Change/Upgrade/Decorate/Next/Pier/Hint|Brújula/Islas/Diario/Taller/Mi casa/Mi barco/Salir/Entrar/Comprar/Usar/En uso/Volver/Gratis/Pescar/Hablar/Explorar/Guardar/Cambiar/Mejorar/Decorar/Siguiente/Muelle/Pista|Kompass/Inseln/Logbuch/Werkstatt/Zuhause/Boot/Verlassen/Eintreten/Kaufen/Nutzen/Aktiv/Zurück/Gratis/Angeln/Reden/Erkunden/Speichern/Ändern/Ausbauen/Einrichten/Weiter/Steg/Tipp|Boussole/Îles/Carnet/Atelier/Maison/Bateau/Sortir/Entrer/Acheter/Utiliser/Équipé/Retour/Gratuit/Pêcher/Parler/Explorer/Sauver/Changer/Améliorer/Décorer/Suite/Quai/Indice|Bússola/Ilhas/Diário/Oficina/Casa/Barco/Sair/Entrar/Comprar/Usar/Em uso/Voltar/Grátis/Pescar/Falar/Explorar/Salvar/Trocar/Melhorar/Decorar/Avançar/Cais/Dica';
const L=i=>pick(common,i), title=()=>tr('Pusula Adaları|Compass Isles|Islas Brújula|Kompassinseln|Îles Boussole|Ilhas Bússola');
const fresh=()=>({v:2,stamps:[],pal:-1,float:-1,floats:[],figures:[],prows:{},grand:false,saleDay:0,bakeDay:0,baked:0,hatsView:false,visited:{},album:{},bells:{},quests:{},loot:{},shells:0,mods:{},room:0,owned:[0,3,6,9,12,15],layout:[{i:0,x:168,y:232,r:0},{i:3,x:290,y:240,r:0},{i:6,x:430,y:228,r:0},{i:9,x:152,y:144,r:0},{i:12,x:250,y:264,r:0}],paint:[0,1,2],tea:0,rides:0,best:0,last:null,flag:-1,styles:{},rest:0});
function purchase(price,fn,shells=0){
 if(S.cash<price)return warn(_t('sys.paran_yetmiyor'));
 if(D().shells<shells)return warn(shellLabel()+' × '+shells);
 let r=Tx.run('compass',()=>{if(price)spend(price,'gear');D().shells-=shells;fn();return {ok:true}});
 if(r.ok)Sound.sfx(price?'buy':'click');else warn(r.msg);return r.ok
}
const hairLabels='Örgü/Dalgalı/Asimetrik/İkiz topuz|Braid/Waves/Undercut/Twin buns|Trenza/Ondas/Degradado/Moños|Zopf/Wellen/Undercut/Dutt-Duo|Tresse/Ondulé/Dégradé/Chignons|Trança/Ondas/Degradê/Coques';
const styleLabels='Mercan elbise/Kaptan ceketi/Lavanta önlük/Kıyı parkası/Mimoza etek/Boğaz yeleği/Ay tunik/Fenerci montu|Coral dress/Captain jacket/Lavender apron/Coast parka/Mimosa skirt/Strait vest/Moon tunic/Beacon coat|Vestido coral/Chaqueta capitán/Delantal lavanda/Parka/Falda mimosa/Chaleco/Túnica lunar/Abrigo|Korallenkleid/Kapitänsjacke/Lavendelschürze/Parka/Mimosenrock/Weste/Mondtunika/Mantel|Robe corail/Veste marine/Tablier lavande/Parka/Jupe mimosa/Gilet/Tunique lune/Manteau|Vestido coral/Jaqueta/Avental lavanda/Parka/Saia mimosa/Colete/Túnica lunar/Casaco';
const dyes=[['#de515c','#94355a','buttons'],['#286589','#163653','buttons'],['#9d78bc','#664277','overalls'],['#3c9d91','#185b60','rain'],['#ffb948','#c86737','flower'],['#914433','#482b39','vest'],['#495391','#222947','nordic'],['#e48044','#713442','plaid']];
dyes.forEach(([shirt,shirt2,pat],i)=>OUTFITS.push({id:'cp'+i,get name(){return pick(styleLabels,i)},start:i<2,price:i<2?undefined:180+i*106,shirt,shirt2,apron:shirt2,pat,pants:i%2?'#33405a':'#f0d3ac',shoes:oak,gender:i%2?'m':'f'}));
const outfits=(l,start)=>OUTFITS.filter(o=>(start?o.start:S.wardrobe.outfits.includes(o.id))&&(!o.gender||o.gender===(l.gender||'m'))).sort((a,b)=>+!!b.gender-+!!a.gender);
const sexes='Kız/Erkek|Girl/Boy|Chica/Chico|Frau/Mann|Fille/Garçon|Menina/Menino', gender=l=>`<div class="cc"><span>${tr('Karakter|Character|Personaje|Figur|Personnage|Personagem')}</span><div class="opts">${['f','m'].map((g,i)=>button('gender',pick(sexes,i),g,g===(l.gender||'m')?'on':'')).join('')}</div></div>`;
const hairMenu=l=>`<div class="cc"><span>${_t('ui.sac')}</span><div class="opts">${(l.gender==='f'?[8,11,3,4,5,7,9,6,2,0]:[0,1,2,10,6,9,3,4]).map(i=>button('hair',i<8?HAIR_STYLES[i]:pick(hairLabels,i-8),i,i===l.hair?'on':'')).join('')}</div></div>`;
const dh=drawHair;drawHair=function(p,l,x,y,h){
 const i=l.hair;if(i<8||!i)return dh(...arguments);
 dh(p,{...l,hair:[4,6,2,7][i-8]},x,y,h);
 const [a,b]=HAIR_COLORS[l.hairColor]||HAIR_COLORS[0];
 if(i===8){for(let j=0;j<5;j++){p.ellipse(x+3+j%2,y+8+2*j,2,2,dark(a,.2));p.set(x+2+j%2,y+7+2*j,b);p.set(x+4+j%2,y+8+j*2,dark(a,.48))}p.rect(x+2,y+16,3,2,gold)}
 if(i===9){for(let j=0;j<3;j++){p.ellipse(x+3+j%2,y+6+3*j,2.3,2.5,a);p.set(x+2,y+6+3*j,b);p.set(x+3,y+6+3*j,light(b,.18))}p.set(x+11,y+5,b)}
 if(i===10){p.rect(x+3,y+4,3,5,dark(a,.34));p.line(x+3,y+6,x+6,y+5,b);p.rect(x+7,y+1,6,2,b);p.rect(x+8,y+1,2,1,light(b,.2))}
 if(i===11){for(let k of [4,12]){p.ellipse(x+k,y+2,2.4,2.5,a);p.set(x+k,y,b);p.set(x+k-1,y+1,light(b,.19));p.rect(x+k-1,y+4,2,1,rose)}}
};
const fp=Tailor.farmPortrait,fc=Tailor.farmCloth;
Tailor.farmPortrait=(p,l)=>{fp(p,l);let [a,b]=HAIR_COLORS[l.hairColor]||HAIR_COLORS[0];
 if(l.hair===8)for(let i=0;i<6;i++){p.ellipse(8+i%2,15+3*i,3,3,a);p.rect(6+i%2,14+3*i,2,1,b);p.rect(7,31,4,2,gold)}
 if(l.hair===9)for(let x of [9,31])for(let i=0;i<5;i++){p.ellipse(x+i%2,11+3*i,3.5,3.5,a);p.set(x-1,10+3*i,b)}
 if(l.hair===10){p.rect(9,12,3,6,dark(a,.35));p.line(9,15,12,13,b);if(l.hat==='none')p.ellipse(23,8,8,4,b)}
 if(l.hair===11)for(let x of [9,31]){p.ellipse(x,7,5,5,a);p.rect(x-2,4,3,1,b);p.rect(x-1,11,3,2,rose)}
 if(l.gender==='f'){p.rect(11,22,2,3,gold);p.rect(27,22,2,3,gold);p.line(14,16,15,17,ink);p.line(27,16,26,17,ink)}
 if(/^cp/.test(l.outfit)){p.poly([[11,32],[18,37],[19,34]],cream);p.poly([[29,32],[22,37],[21,34]],cream);p.rect(19,36,3,3,gold);
 let d=dyes[+l.outfit[2]][1];for(let X of [10,26]){p.rect(X,34,4,3,d);p.rect(X,34,4,1,light(d,.5));p.set(X+2,35,gold)}}
};
Tailor.farmCloth=(p,l,y)=>{fc(p,l,y);if(!/^cp/.test(l.outfit))return;
 let [a,b]=dyes[+l.outfit[2]];
 p.rect(5,16+y,1,5,dark(a,.33));p.set(6,16+y,light(a,.37));p.rect(11,16+y,2,1,light(b,.37));p.set(11,17+y,gold);
 if(+l.outfit[2]%2===0){p.poly([[6,18+y],[13,18+y],[15,24],[4,24]],b);p.rect(6,20,7,3,a);p.rect(5,23,9,1,cream);p.set(8,21,gold)}
 else {p.rect(6,16+y,2,4,b);p.rect(7,17+y,2,1,gold);p.rect(7,20,6,1,oak);p.rect(11,20,2,1,gold)}
};
const cpCC=Game.scenes.CharacterCreator, ccEnter=cpCC.enter;
cpCC.enter=function(a){ccEnter.call(this,a);this.look.gender=this.look.gender||'m';if(!a.look){this.look.hat='none';this.look.outfit='cp1'}UI.charCreator(this)};
const shellLabel=()=>tr('Sedef|Nacre|Nácar|Perlmutt|Nacre|Nácar');
const islandNames='Sedef Adası/Lavanta Burnu/Kehribar Resifi/Ayaz Feneri/Yıldız Atolü/Fener Çarşısı/Başak Bahçeleri|Pearl Isle/Lavender Cape/Amber Reef/Frost Light/Star Atoll/Lantern Market/Harvest Gardens|Isla Nácar/Cabo Lavanda/Arrecife Ámbar/Faro Helado/Atolón Estelar/Mercado/Jardines|Perlinsel/Lavendelkap/Bernsteinriff/Eislicht/Sternatoll/Laternenmarkt/Gärten|Île Nacre/Cap Lavande/Récif Ambre/Phare du Gel/Atoll Stellaire/Marché/Jardins|Ilha Pérola/Cabo Lavanda/Recife Âmbar/Farol Gelado/Atol Estelar/Mercado/Jardins';
const island=i=>pick(islandNames,i);
const fishNames='İnci kaya balığı/Sedef kefali/Gül hanisi/Kum çipurası/Lavanta barbunu/Mor kuyruk/Çiçek lapini/Menekşe vatozu/Bal damlası/Alev papağanı/Kehribar akyası/Kızıl yelken/Buz pisi/Kar beneklisi/Kutup levreği/Mavi kurt/Ay pulcuğu/Kuyruklu yıldız/Gece opahı/Gök mızrağı|Pearl goby/Nacre mullet/Rose bass/Sand bream/Lilac mullet/Violet tail/Floral wrasse/Pansy ray/Honey drop/Flame parrot/Amber jack/Scarlet sail/Ice sole/Snow dot/Polar bass/Blue wolf/Moon scale/Comet/Midnight opah/Sky spear|Gobio perla/Lisa nácar/Lubina rosa/Sargo de arena/Salmonete lila/Cola violeta/Tordo floral/Raya violeta/Gota de miel/Loro de fuego/Medregal ámbar/Vela escarlata/Lenguado polar/Peca de nieve/Lubina ártica/Lobo azul/Escama lunar/Cometa/Opah nocturno/Lanza celeste|Perlgrundel/Perlmuttäsche/Rosenbarsch/Sandbrasse/Fliederbarbe/Violettschwanz/Blütenlippfisch/Veilchenrochen/Honigtropfen/Flammenpapagei/Bernsteinmakrele/Scharlachsegel/Eissohle/Schneefleck/Polarbarsch/Blauwolf/Mondschuppe/Komet/Nachtopah/Himmelsspeer|Gobie perlé/Mulet nacré/Bar rose/Dorade des sables/Rouget lilas/Queue violette/Labre fleuri/Raie violette/Goutte de miel/Perroquet de feu/Sériole ambrée/Voile écarlate/Sole glacée/Tache de neige/Bar polaire/Loup bleu/Écaille lunaire/Comète/Opah de nuit/Lance céleste|Góbio pérola/Tainha nácar/Robalo rosa/Sargo da areia/Salmonete lilás/Cauda violeta/Bodião floral/Arraia violeta/Gota de mel/Papagaio de fogo/Olhete âmbar/Vela escarlate/Linguado de gelo/Pinta de neve/Robalo polar/Lobo azul/Escama lunar/Cometa/Opah da noite/Lança celeste';
const waters='Sığlık/Kemer/Derinlik|Shoals/Arch/Deep|Bajío/Arco/Fondo|Sandbank/Bogen/Tiefe|Banc/Arche/Fond|Baixio/Arco/Fundo';
const baits='Krill/Sedef kaşık/Işıklı yem|Krill/Pearl spoon/Glow bait|Krill/Cuchara/Cebo luminoso|Krill/Perlblinker/Leuchtköder|Krill/Cuillère/Leurre lumineux|Krill/Colher/Isca luminosa';
const rods='Söğüt/Kırlangıç/Kutup yıldızı|Willow/Swallow/Polaris|Sauce/Golondrina/Polaris|Weide/Schwalbe/Polaris|Saule/Hirondelle/Polaris|Salgueiro/Andorinha/Polaris';
const baitIDs=['krill','pearl','glow'], rodIDs=['willow','swallow','polaris'];
const spots=[], fids=[], school=i=>fids.slice(i*4,i*4+4);
const paintSets=[['#206576','#64c4be','#ec8370'],['#4f4280','#aa99e7','#ffb3cd'],['#a9432a','#f79a38','#267d85'],['#264579','#66acf1','#b2ecfb'],['#382765','#986dbd','#f0ae57'],['#326872','#57afa4','#d6643f'],['#39664b','#9aba69','#eaa545']];
for(let j=0;j<3;j++){
 let id=baitIDs[j],c=paintSets[j+1],b={id,get name(){return pick(baits,j)},purchase_price:[4,7,10][j],consumed_per_cast:1};
 BAIT[id]=b;BAITS.push(b);PAID_BAITS.push(id);Object.defineProperty(BAIT_HINT,id,{get:()=>title()+' · '+pick(waters,j)});
 ic('bait_'+id,p=>{
  p.line(10,1,10,12,navy);p.line(10,12,6,14,navy);p.line(6,14,4,11,navy);
  if(j===0){for(let k=0;k<5;k++){let x=4+k,y=3+k;p.ellipse(x,y,2,2,k%2?rose:'#ec8060');p.set(x,y-1,cream);p.set(x-2,y+1,honey)}p.set(3,3,ink);p.line(8,7,12,6,rose);p.line(8,8,12,10,rose)}
  if(j===1){p.ellipse(8,6,5,5,'#83649e');p.ellipse(8,5,4,4,'#9edbbc');p.ellipse(7,4,3,3,cream);p.set(6,3,'#ffffff');p.rect(4,10,8,1,gold)}
  if(j===2){p.ellipse(8,6,4,5,teal);p.ellipse(8,6,3,4,mint);p.rect(7,3,2,6,cream);p.rect(5,1,6,2,gold);p.rect(6,9,5,2,gold)}
 });
 id=rodIDs[j];RODS.push({id,get name(){return pick(rods,j)},power:[2,4,5][j],price:[520,4900,15400][j],energy:[6,5,4][j]});ROD_COL.push(c);HARBOUR_RODS.push([c[1],c[0],c[2],gold,5]);
 ic('rod_'+id,p=>{
  let [a,b,t]=c;
  for(let k=0;k<3;k++)p.line(4,29-k,34,3-k,k===1?b:a);
  p.line(34,3,34,20,'#97cdd8');
  for(let k=0;k<4;k++){let x=12+6*k,y=21-5*k;p.line(x-1,y-1,x+1,y+1,t);p.set(x,y-1,gold)}
  for(let k=0;k<4;k++)p.line(2,27+k,12,18+k,k===1?honey:oak);
  p.line(15,18,19,23,a);p.ellipse(20,22,6,6,a);p.ellipse(20,21,5,5,gold);p.ellipse(20,21,4,4,b);p.rect(19,20,2,2,cream);
  p.line(21,22,26,25,a);p.rect(25,24,3,3,t);
  p.ellipse(34,19,3,4,[rose,teal,gold][j]);p.rect(32,19,5,2,cream);p.set(34,14,t)
 },40,32)
}
const gs=Shop.gearState; Shop.gearState=function(kind,id){let j=rodIDs.indexOf(id);if(kind!=='rod'||j<0||this.owns(kind,id))return gs.call(this,kind,id);if(!this.owns('rod',['old_bamboo','fiberglass','professional'][j]))return 'locked';return S.cash>=RODS.find(x=>x.id===id).price?'buy':'poor'};
for(let i=0;i<5;i++){
 let reg='cp_sea'+i;REGION[reg]={id:reg,get name(){return island(i)},fish_ids:[],spot_ids:[]};
 for(let j=0;j<4;j++){
  let n=i*4+j,id='cp_f'+n,power=[1,1,2,2,1,2,2,3,1,2,3,4,2,2,3,4,2,3,4,5][n],size=10+power*9+j*3,band=['near','mid','far','far'][j],c=paintSets[i];
  fids.push(id);REGION[reg].fish_ids.push(id);
  FISH[id]={id,get name_tr(){return pick(fishNames,n)},home_region:reg,base_price:[0,14,28,56,98,166][power]+i*3+j*2,power,minimum_rod_power:Math.max(1,power-1),preferred_cast_band:band,weather_boost:null,favored_baits:[baitIDs[Math.min(2,j)],['worm','shrimp','fish','deep'][j]],size_game_range:{length_cm:[size-7,size*2],weight_kg:[.1*power,power*power+1]},season_boost:null,season_modifier:1,sprite_key:id,silhouette_key:id+'_silhouette',get encyclopedia_tr(){return island(i)},event:'compass'};
  FIGHT_STYLE[id]=['steady','zigzag','jumper','diver','dart'][(i+j)%5];
  FISH_ART[id]={winterDetail:true,L:[30,43,51,61][j]+i,D:[.34,.23,.38,.28,.27,.24,.36,.44,.46,.35,.23,.24,.23,.28,.31,.19,.37,.2,.46,.17][n],mx:.29+j*.04,tl:j===3?.22:.17,nose:n===19?1.2:.64,ped:.28,back:c[0],side:j%2?c[2]:c[1],fin:j%2?c[1]:c[2],belly:cream,tailEdge:c[0],tailTip:gold,tail:['round','fork','dfork','fork'][j],tailH:n===17?1.8:1.12,barbels:n===4||n===0,wing:n===7?{c:c[1],ray:c[0]}:null,bill:n===19?13:0,eye:{u:.12,v:.23},ring:gold,dorsal:[[.27,.72,n===11?.9:.18+j*.08,j%2?'spiny':'round']],anal:[[.55,.83,.24,'tri']],pat:[[
    {t:'vbarsdots',u0:.25,u1:.87,v0:-.85,v1:.4,w:2,n:4+i,c:dark(c[1],.33)},
    {t:'lat',v:-.05,w:1,curve:.28,c:light(c[2],.42)},
    {t:'oblique',v0:-.88,v1:.09,slope:.46,per:6,w:1,c:dark(c[0],.08)},
    {t:'wavy',v0:-.9,v1:.2,per:8,w:1,amp:1.6,c:light(c[1],.32)}
   ][j],{t:'dots',c:j%2?cream:c[0],d:.12,v0:-.8,v1:.3,u0:.22,u1:.94,seed:n+13},{t:'dotsrow',u0:.25,u1:.84,n:4+j,v:.26,r:.86,c:gold},...(i%2?[{t:'blotch',u:.78,v:-.2,ru:2,rv:2,c:c[0]}]:[])]}
 }
 for(let j=0;j<3;j++){let id='cp_s'+i+j;spots.push(id);REGION[reg].spot_ids.push(id);SPOTS[id]={id,get name(){return pick(waters,j)},region_id:'sakin_liman',cast_band:['near','mid','far'][j],base_bite_chance:.82,weights:Object.fromEntries(school(i).map((fid,k)=>[fid,[[58,25,14,3],[22,43,26,9],[12,18,41,29]][j][k]])),event:'compass'}}
}
const lake=Farm.Lake, lks=lake.isSpot,lkr=lake.record;
lake.isSpot=id=>lks(id)||spots.includes(id);
lake.record=function(id,size){if(!fids.includes(id))return lkr.call(this,id,size);
 let a=D().album,rec=a[id]||(a[id]={n:0,cm:0,kg:0}),r={isNew:!rec.n,isRecord:!!rec.n&&size.cm>rec.cm};
 rec.n++;rec.cm=Math.max(rec.cm,size.cm);rec.kg=Math.max(rec.kg,size.kg);S.stats.manualCatches++;S.today.manualCatches++;if(r.isNew||rec.n%4===0)D().shells++;return r};

// Original hulls. Deck anchors stay in boat-local coordinates for the vanilla rod, crew and automation.
const hullNames='İmbat yelkenlisi/Kırlangıç katamaranı/Kuzey araştırma gemisi|Imbat sailboat/Swallow catamaran/Northern research ship|Velero/Catamarán/Buque polar|Segelboot/Katamaran/Polarschiff|Voilier/Catamaran/Navire polaire|Veleiro/Catamarã/Navio polar';
const hullIDs=['imbat','swift','boreal'];
hullIDs.forEach((id,i)=>{
 const def={id,get name(){return pick(hullNames,i)},price:[4400,15300,48900][i],initial_storage:8+i*7,max_storage:16+i*8,slots:i+1,default_motor:i+1,base_access:[],upgrades:{['motor_'+ROMAN_S[i+2]]:[900,2600,6400][i],['storage_'+(12+8*i)]:400+700*i,['storage_'+(16+8*i)]:1250+1700*i,hull_I:480+i*860,hull_II:1320+i*1750,navigation_II:1700+i*1250}};
 const ups=Object.entries(def.upgrades).map(([key,price])=>({key,price,...parseUpg(key)}));for(let u of ups)u.req=ups.find(v=>v.type===u.type&&v.val<u.val)?.key||null;
 V3.maxStops[id]=i>0?2:1;BOAT_NAV0[id]=1;BOAT_INFO[id]={tier:i+1,nav0:1,ups};BOATS.push(def);BOAT[id]=def
});
const paintNames='Lagun/Gülkurusu/Bal peteği/Kutup/Mor ötesi/Günbatımı|Lagoon/Rose/Honeycomb/Polar/Ultraviolet/Sunset|Laguna/Rosa/Miel/Polar/Violeta/Ocaso|Lagune/Rose/Honig/Polar/Violett/Abend|Lagon/Rose/Miel/Polaire/Violet/Couchant|Lagoa/Rosa/Mel/Polar/Violeta/Poente';
const coats=['#1aa9ac','#cb5975','#ed9d35','#8bbce3','#7953af','#ec6a3f'].map((a,i)=>{
 const id='cp_coat'+i,c=[a,dark(a,.48),light(a,.48)];BOAT_COLORS.push({id,get name(){return pick(paintNames,i)},c,price:390+i*145});
 ic('bc_'+id,p=>{p.rect(2,5,12,8,a);p.rect(2,10,12,3,c[1]);p.rect(1,4,14,2,c[2]);p.rect(5,7,5,2,cream)});return id
});
const modIDs=['prop','sonar','net','lamp','flag','ring'],modNames='Sürat pervanesi/Yankı iskandili/Toplama ağı/Pruva feneri/Kırlangıç flama/Can simidi|Propeller/Sonar/Net/Bow light/Pennant/Lifebuoy|Hélice/Sonar/Red/Farol/Banderín/Salvavidas|Schraube/Sonar/Netz/Lampe/Wimpel/Rettungsring|Hélice/Sonar/Filet/Lanterne/Fanion/Bouée|Hélice/Sonar/Rede/Lanterna/Flâmula/Boia';
const modTip='Denizde +18 hız/Güçlü türlere +%25 ağırlık/Seyirde geniş toplama alanı/Gece seferinde +1 sedef/Süs/Süs|Sea speed +18/Strong fish weight +25%/Wider pickup range/Night voyage +1 nacre/Decor/Decor|Velocidad +18/Peso de selección +25%/Mayor alcance/Noche +1 nácar/Adorno/Adorno|Tempo +18/Starke Arten +25%/Mehr Reichweite/Nacht +1 Perlmutt/Deko/Deko|Vitesse +18/Espèces fortes +25%/Portée accrue/Nuit +1 nacre/Déco/Déco|Velocidade +18/Espécies fortes +25%/Mais alcance/Noite +1 nácar/Enfeite/Enfeite';
const modPrices=[880,1460,620,740,170,220],mod=(k,b=S?.boats.active)=>!!(b&&S?.compass?.mods[b]?.[k]===1);
const origCfg=boatCfgOf, origParts=boatParts;
boatCfgOf=id=>({...origCfg(id),pennant:S?.compass?.flag??-1,extras:modIDs.filter(k=>mod(k,id))});
function boatBuild(i,cfg){
 let w=116+i*26,h=108+i*8,deck=h-29,B=new PB(w,h),F=new PB(w,h),[a,b,c]=(BOAT_COLORS.find(q=>q.id===cfg.color)||BOAT_COLORS[0]).c,d=deck;
 B.rect(8,d-6,w-19,9,oak);B.rect(10,d-5,w-23,3,honey);
 if(!i){
  beam(B,49,7,4,d-6);B.line(51,9,104,d-3,oak);B.line(50,10,10,d-6,oak);
  B.poly([[48,12],[47,d-18],[9,d-12],[22,52]],cream);
  B.poly([[55,16],[61,41],[98,d-14],[54,d-18]],cream);
  for(let y=20;y<63;y++){const m=(y-12)/52;B.rect(47-25*m,y,25*m,1,Math.floor(y/9)%2?a:c)}
  B.line(49,d-15,10,d-10,ink);B.poly([[51,6],[32,10],[51,14]],rose);
  B.poly([[62,35],[79,51],[63,49]],a);B.rect(59,52,27,2,gold)
 } else {
  const x=i===1?22:30,Y=d-(i===1?30:38),W=i===1?50:66;
  if(i===2){beam(B,x+10,Y-32,5,34);B.rect(x-3,Y-26,29,2,ink);B.rect(x+6,Y-35,13,5,cream);box(B,x+33,Y-16,14,18,rose);B.rect(x+32,Y-16,16,4,navy);
  for(let k=0;k<3;k++){B.line(x+12,Y-26,x+33+k*10,Y-3,navy);B.set(x+12,Y-31,gold)}}
  B.poly([[x,Y],[x+W-8,Y],[x+W+7,d],[x,d]],cream);
  for(let j=0;j<(i===1?3:4);j++){let X=x+4+14*j;box(B,X,Y+4,12,13,teal);B.rect(X+1,Y+5,10,6,'#6ec8df');B.line(X+2,Y+10,X+7,Y+5,cream);B.rect(X+3,Y+18,8,1,wood)}
  beam(B,x-4,Y-3,W,5,a);B.rect(x,Y+21,W-3,6,c);B.rect(x-2,Y+25,W+4,2,oak);
  if(i===1){B.poly([[10,d+6],[136,d],[121,d+21],[21,d+21]],b);B.rect(16,d+10,108,4,cream);B.line(12,d-28,24,Y+5,navy);B.line(16,d-5,13,d-29,navy)}
 }
 if(cfg.nav>1){B.rect(19,d-42,2,38,navy);B.rect(12,d-44,16,3,cream);B.rect(18,d-46,4,2,rose)}
 for(let k=0;k<1+(cfg.storage>12);k++){box(B,8+16*k,d-14,15,12,wood);B.rect(10+16*k,d-12,11,3,honey);B.rect(14+16*k,d-9,3,5,gold)}
 box(B,2,d-7,9,24,navy);B.rect(3,d-5,7,4,cfg.motor>i+1?gold:rose);
 F.poly([[6,d-3],[w-30,d-2],[w-3,d-10],[w-14,d+11],[w-31,d+20],[18,d+20]],a,(x,y)=>y>d+13?b:y>d+11?cream:(y-d)%4===0?mix(a,b,.3):a);
 F.line(6,d-4,w-30,d-3,ink);F.line(w-30,d-3,w-3,d-11,ink);F.rect(7,d-3,w-37,3,honey);F.line(w-30,d-2,w-4,d-10,gold);
 for(let x=19;x<w-20;x+=14){F.ellipse(x,d+5,3,3,cfg.hull?gold:c);F.ellipse(x,d+5,2,2,navy);F.set(x,d+4,cream)}
 if(cfg.hull>=2)F.rect(18,d+10,w-42,2,gold);
 if(cfg.name){let n=cfg.name.slice(0,12),s=textWidth(n);box(F,w/2-s/2-3,d,6+s,10,cream);drawText(F,n,w/2-s/2,d+2,oak)}
 if(cfg.ornament)ornamentPB(F,cfg.ornament.slice(4),w-24,d-18);
 cutEdges(B);cutEdges(F);B.outline(null,.55);F.outline(null,.55);
 return {back:B,front:F,w,h,deck,stand:[w-41,d+2],water:d+16,motor:[3,d+14],mounts:[[14,d],[31,d],[48,d]]}
}
boatParts=function(id,cfg){
 const i=hullIDs.indexOf(id),v=i<0?origParts(id,cfg):boatBuild(i,cfg);
 const F=v.front,B=v.back,w=v.w,d=v.deck,e=k=>cfg.extras?.includes(k),j=coats.indexOf(cfg.color);
 if(j>=0)for(let x=15;x<w-18;x++){let y=d+9+Math.round(1.7*Math.sin(x/(2+j)));if(F.has(x,y)&&(!cfg.name||Math.abs(x-w*.6)>26))F.set(x,y,[cream,gold,mint,navy,gold,cream][j])}
 if(e('lamp')){beam(F,w-14,d-23,2,17);box(F,w-17,d-25,8,10,gold);F.rect(w-15,d-23,4,5,cream);F.rect(w-18,d-26,10,2,ink)}
 if(e('flag')){B.rect(9,d-36,2,36,oak);B.poly([[10,d-36],[26,d-33],[20,d-30],[26,d-27],[10,d-26]],rose);B.rect(13,d-33,3,4,cream)}
 if(cfg.pennant>=0){let n=cfg.pennant;B.rect(11,d-62,2,53,navy);B.rect(10,d-63,4,4,gold);
 B.poly([[13,d-60],[40,d-60],[35,d-50],[40,d-39],[13,d-39]],gold);
 B.poly([[14,d-59],[38,d-59],[33,d-50],[38,d-40],[14,d-40]],colors[n]);stamp(B,badges[n],24,d-50)}
 if(e('sonar')){B.rect(22,d-31,2,31,navy);B.ellipse(23,d-32,7,3,cream);B.rect(20,d-33,6,2,mint);B.rect(22,d-37,2,4,rose)}
 if(e('net')){for(let a=0;a<5;a++){F.line(25+a*3,d,31+a*2,d+11,oak);F.line(29+a*2,d+11,40-a*2,d,gold)}}
 if(e('prop')){F.ellipse(6,d+5,5,5,navy);F.rect(3,d+3,6,3,gold);F.set(5,d+2,cream)}
 if(e('ring')){F.ellipse(18,d+4,6,6,ink);F.ellipse(18,d+4,5,5,rose,(x,y)=>Math.abs(x-18)<2||Math.abs(y-d-4)<2?cream:rose);F.ellipse(18,d+4,2.5,2.5,navy)}
 return v
};
const oldWeights=Selector.weights;Selector.weights=function(s,o){
 let r=oldWeights.call(this,s,o);if(o.auto)return r;
 const sea=spots.includes(s)||SPOTS[s].region_id!=='sakin_liman', sonar=sea&&mod('sonar');
 if(!sonar&&!rodIDs.includes(S.gear.rod))return r;
 for(let x of r.list){
 let f=FISH[x.id];if(sonar&&f.power>=3)x.w*=1.25;
 if((S.gear.rod==='swallow'&&f.preferred_cast_band==='far')||(S.gear.rod==='polaris'&&f.power>=4))x.w*=1.35
 }
 r.total=sum(r.list.map(x=>x.w));for(let x of r.list)x.p=x.w/r.total;return r
};

// Native resolution pixel buffers shared with the Sakin Liman house.
let nativeBoards;
function timberSource(){
 if(!nativeBoards){nativeBoards=new PB(640,360);Waterfront.room(nativeBoards,[],true)}
 return nativeBoards
}
function slab(dst,src,x,y,w,h,X,Y){
 for(let j=0;j<h;j++)dst.d.set(src.d.subarray((y+j)*src.w+x,(y+j)*src.w+x+w),(Y+j)*dst.w+X)
}
function shadePatch(p,x,y,w,h,tint,alpha){
 const palette=new Map();
 for(let j=Math.max(0,y|0);j<Math.min(p.h,y+h);j++)for(let i=Math.max(0,x|0);i<Math.min(p.w,x+w);i++){
  let k=j*p.w+i,c=p.d[k];if(!c)continue;
  if(!palette.has(c))palette.set(c,U32(mix(u32hex(c),tint,alpha)));
  p.d[k]=palette.get(c)
 }
}
function wainscot(p,v,c,kind){
 let src=timberSource();slab(p,src,0,0,640,242,0,0);
 slab(p,src,0,195,640,77,0,149);
 if(kind===2){
  for(let j=0;j<15;j++)for(let x=(j%2)*14-28;x<640;x+=28){
   let a=mix(c,'#7b483a',ihash(x,j,v)*.19),y=10*j;
   p.rect(x,y,28,10,dark(c,.26));p.rect(x+1,y+1,27,9,a);p.rect(x+1,y+1,26,1,light(c,.19));
   p.rect(x+3,y+5,9,1,light(a,.09));p.rect(x+18,y+7,5,1,dark(a,.08))
  }
 }else{
  shadePatch(p,0,0,640,149,c,kind===1||kind===4?.76:.42);
  if(kind===3)for(let y=45;y<148;y+=24)for(let x=y%48;x<640;x+=48){
   const b=mix('#eaba7b',c,.53);
   for(let s of [-1,1]){p.line(x,y-4,x+4*s,y,b);p.line(x,y+4,x+4*s,y,b)}
   p.rect(x-1,y-1,2,2,b)
  }
 }
 beam(p,0,145,640,8,wood);
 for(let X of [0,625,...([[226,410],[220,431],[382],[173],[223,382],[243,451],[],[],[220,454],[],[178,443],[178,412],[254,463],[311,431],[218,420],[191,362],[219,490],[],[173], [241,411],[],[202,341,571],[124,350,535]][v]||[])]){
  for(let j=0;j<7;j++){p.line(X+6,77-j,X-31,40-j,oak);p.line(X+8,77-j,X+45,40-j,oak)}
  beam(p,X,35,14,184,oak);beam(p,X-2,37,18,12,wood);beam(p,X-1,194,16,18,wood)
 }
 slab(p,src,0,21,640,43,0,0);
}
function decking(p,v,y,c,k,b){
 let src=timberSource(),sea=[1,3,6,17,20,24,25].includes(v);
 for(let j=y;j<360;j+=80)slab(p,src,0,276,640,Math.min(80,360-j),0,j);
 if(sea||k===3)shadePatch(p,0,y,640,360-y,c,.24);
 if([1,5,7,8,18,19,23,26,27].includes(v)){
  for(let j=0;j<17;j++)for(let x=0;x<640;x+=24){
   let z=y+j*10,base=mix(c,b,(x/24+j)%2?.65:.29),a=mix(base,'#744334',ihash(x,j,v)*.12);
   p.rect(x,z,24,10,dark(a,.28));p.rect(x+1,z+1,23,9,a);p.rect(x+1,z+1,23,1,light(a,.3));
   p.rect(x+1,z+2,1,7,light(a,.12));p.rect(x+4,z+9,20,1,dark(a,.10));
   if(k===2&&(x/24+j)%2){let u=x+12;p.poly([[u-5,z+5],[u,z+3],[u+5,z+5],[u,z+8]],dark(a,.18));p.rect(u-1,z+5,2,1,light(a,.15))}
  }
 }
 if(!sea)beam(p,0,y-9,640,10,oak);
 shadePatch(p,0,y,640,5,'#342230',.38);shadePatch(p,0,y+5,640,3,'#342230',.14)
}
function harborView(p,x,y,w,h,n,seed){
 let a=new PB(w,h),r=(...z)=>a.rect(...z),f=Math.floor(h*.58),late=n===1,night=n===3;
 const top=night?'#344175':late?'#ef9770':'#65c2e2',low=night?'#e6a396':late?'#ffdf9b':'#ffe6b3';
 for(let k=0;k<f;k++)r(0,k,w,1,mix(top,low,Math.floor(16*k/f)/16));
 a.ellipse(w*.74,h*.25,10,10,cream);a.ellipse(w*.74,h*.25,7,7,night?'#efc683':'#ffdc87');
 for(let i=0;i<w/86;i++){
  let X=18+94*i,Y=14+Math.floor(ihash(i,0,seed)*f*.4);
  if(night){for(let l=0;l<26;l++)a.set(ihash(i,l,1)*w,ihash(l,i,3)*f,cream);continue}
  for(let j=0;j<4;j++){a.ellipse(X+j*9,Y,9,3+j%3*2,'#fff6db');r(X+j*9-6,Y+1,13,3,'#ece0ce')}
 }
 for(let i=0;i<w;i++)for(let j=0;j<3;j++){
  let H=4+(3-j)*Math.min(h*.16,24)*(.56+.33*Math.cos(i/(17+9*j)+seed+j)+.16*Math.cos(i/8)+ihash(i>>1,j,2)*.08);
  r(i,f-H,1,Math.ceil(H+1),n===2?['#87aaa7','#668d80','#51785e'][j]:late?['#d5866d','#ad6366','#73485b'][j]:['#98bec9','#72a4b1','#487787'][j])
 }
 if(n===2){
  for(let j=f;j<h;j++)r(0,j,w,1,mix('#c4d87b','#7da854',Math.floor((j-f)/6)*6/(h-f)));
  for(let i=0;i<w;i+=11)pine(a,i,f+3,10+ihash(i,2,seed)*16,'#40775a','#2f584d',false);
  for(let i=0;i<w*.4;i++)r(ihash(i,1,seed)*w,f+ihash(i,9,34)*(h-f),3+i%8,1,i%3?'#7fa253':'#f1df8e');
  if(seed!==9||x%4<2)house(a,Math.floor(w*.48),f+13,26,16,cream,rose);Harbour.tree(a,Math.floor(w*(x%4<2?.30:.68)),f+15,11+x%7,"summer")
 }else{
  for(let j=f;j<h;j++)r(0,j,w,1,mix(night?'#51628f':late?'#f6bb78':'#64bdc7',night?'#23314d':late?'#90607b':'#286885',(j-f)/(h-f)));
  for(let i=0;i<w*.93;i++){
   let X=ihash(i,9,seed)*w,Y=f+ihash(seed,3,i)*(h-f);r(X,Y,2+i%14,1,i%5===0||Math.abs(X-w*.73)<14?cream:late?'#eea76d':'#86d0d0')
  }
  if(w>=116){
   let X=Math.round(w*.24);a.ellipse(X,f,30,4,'#536b59');Harbour.beacon(a,X,f,Math.floor(h*.19));
  }
  let u=Math.floor(w*.66),z=f+Math.min(20,Math.floor(h*.24));r(u,z-25,1,26,oak);
  a.poly([[u-2,z],[u-2,z-22],[u-16,z]],cream);a.poly([[u+2,z],[u+2,z-16],[u+13,z]],honey);
  a.poly([[u-18,z+1],[u+17,z+1],[u+11,z+6],[u-13,z+6]],oak);r(u-15,z+2,28,1,honey)
 }
 p.blit(a,Math.round(x),Math.round(y))
}
// Derive a single-pixel, upper-left bevel on broad material patches only.
// Tiny details such as the original eyes, icon contours and text are kept intact.
function cutEdges(p){
 let w=p.w,d=p.d,src=d.slice(),tones=new Map();
 for(let i=w+1;i<d.length-w-1;i++){
  let c=src[i];if(!c||c!==src[i-1]&&c!==src[i+1]||c!==src[i-w]&&c!==src[i+w])continue;
  let top=c!==src[i-w]&&c===src[i+w]&&c===src[i+w*2],left=c!==src[i-1]&&c===src[i+1]&&c===src[i+2];
  let bottom=c!==src[i+w]&&c===src[i-w]&&c===src[i-2*w],right=c!==src[i+1]&&c===src[i-1]&&c===src[i-2];
  if(!top&&!left&&!bottom&&!right)continue;
  let k=tones.get(c);
  if(!k){
   let a=u32hex(c),value=((c&255)+((c>>8)&255)*2+((c>>16)&255))/4;
   k=value<67?[c,c,c,c]:[U32(light(a,.25)),U32(light(a,.14)),U32(dark(a,.21)),U32(dark(a,.15))];tones.set(c,k)
  }
  d[i]=k[top?0:left?1:bottom?2:3]
 }
 return p
}
function upholstery(p,x,y,w,h,a){
 panel(p,x,y,w,h,a);p.rect(x+3,y+2,w-6,1,light(a,.4));
 for(let z=x+9;z<x+w-4;z+=13){p.rect(z,y+(h>>1),2,2,dark(a,.3));p.set(z,y+(h>>1),gold)}
}
function velvet(p,x,y,w,h,a){
 for(let side of [-1,1]){
  let X=side===-1?x:x+w;
  for(let k=0;k<h;k++){
   let f=k/h,wi=Math.round(f<.64?9+24*Math.cos(f*2.43):10+(f-.64)*27);
   for(let j=0;j<wi;j++){
    let t=j/wi,c=t<.22?dark(a,.25):t<.4?a:t<.56?light(a,.22):t<.71?dark(a,.1):light(a,.11);
    p.set(X-j*side,y+k,j===wi-1||j===0?ink:k<6||k>h-6?honey:c)
   }
  }
  let Y=Math.floor(y+h*.64),X2=X-(side===1?12:2);
  beam(p,X2,Y,16,5,honey);p.rect(X2+2,Y+1,12,2,gold);p.rect(X2+7,Y+4,1,7,cream);p.rect(X2+6,Y+10,3,5,gold)
 }
 beam(p,x-6,y-5,w+14,6,oak)
}
function freshPot(p,x,y,s,c){
 x=Math.round(x);y=Math.round(y);
 let h=Math.round(18*s),w=Math.round(15*s);
 if(p.h===360&&y>198)p.ellipse(x,y,w+4,3,'#663d2e');
 for(let i=-1;i<=1;i++){
  let u=x+i*Math.floor(12*s),v=y-h-Math.round((i===0?24:12)*s);
  p.line(x,y-h,u,v,'#395942');Harbour.leaves(p,u,v,Math.max(7,Math.round(10*s)),'summer',u);
  if(c)for(let j=-1;j<2;j++){
   let X=u+j*5,Y=v+j*j*4-4;p.ellipse(X,Y,3,3,j===0?cream:c);p.rect(X-1,Y-1,2,2,gold)
  }
 }
 for(let j=0;j<h;j++){
  let d=w-Math.floor((h-j)/4);p.rect(x-d,y-j,d*2,1,ink);
  p.rect(x-d+1,y-j,2*d-2,1,j<3?oak:'#bd5937');p.rect(x-d+2,y-j,4,1,honey);p.rect(x+d-5,y-j,4,1,'#924632')
 }
 beam(p,x-w-2,y-h,w*2+4,6,'#dd7541');p.rect(x-w+3,y-h+7,w*2-6,2,'#f0ae58')
}
function brass(p,x,y,r,c){
 for(let j=0;j<12;j++){
  let u=x+Math.round(Math.cos(j*Math.PI/6)*r),v=y+Math.round(Math.sin(j*Math.PI/6)*r);
  p.rect(u-1,v-1,3,3,oak);p.set(u,v,c)
 }
}
function vessel(p,x,y,s,c){
 let w=Math.round(15*s),h=w*2;
 for(let j=0;j<h;j++){
  let a=Math.max(2,Math.floor(w*Math.sqrt(1-Math.pow(j/h*1.75-.91,2))));
  p.rect(x-a,y-j,a*2,1,ink);p.rect(x-a+1,y-j,a*2-2,1,c);p.rect(x-a+2,y-j,Math.max(1,a*.27),1,light(c,.27));
  p.rect(x+a*.45,y-j,a*.4,1,dark(c,.3));if(j>h*.27&&j<h*.34||j===w)p.rect(x-a+1,y-j,2*a-2,1,cream)
 }
 for(let j=-1;j<=1;j++)p.rect(x+j*w*.55-1,y-w-4,3,3,gold);
 beam(p,x-w*.58,y-h-4,1.16*w,6,c);p.rect(x-w*.42,y-h-3,w*.84,2,ink);p.rect(x-w*.52,y-h+6,2,5,cream)
}
function bench(p,x,y,w,h,c,k){
 p.ellipse(x+w/2,y,w/2+6,4,'#613a31');
 box(p,x,y-h,w,h,c);beam(p,x-3,y-7,w+6,8,oak);beam(p,x-5,y-h-5,w+10,9,honey);beam(p,x-3,y-h+3,w+6,5,wood);
 let n=Math.max(1,Math.round(w/36)),dx=Math.floor((w-8)/n);
 for(let j=0;j<n;j++){
  let X=x+4+dx*j,Y=y-h+9,H=h-17;panel(p,X,Y,dx,H,c);
  if(k===1){
   for(let u=4;u<dx-2;u+=7){p.rect(X+u,Y+2,1,H-4,dark(c,.38));p.rect(X+u+1,Y+3,1,H-6,light(c,.18))}
   if(j%2===1&&H>=19)stamp(p,'cp_shell',X+(dx>>1),Y+(H>>1))
  }else if(k===2){
   box(p,X+2,Y+2,dx-4,H-4,'#5096a1','#243f4b');
   p.rect(X+3,Y+4,dx-6,H*.4,'#80bfc3');p.rect(X+4,Y+H-6,dx-8,2,'#337382');
   for(let a=0;a<3;a++)p.line(X+6+a,Y+H-5,X+dx-11+a,Y+4,'#c7e9dc')
  }else{
   panel(p,X+3,Y+3,dx-6,H-6,light(c,.07));box(p,X+dx/2-4,Y+5,8,4,gold,oak);p.rect(X+dx/2-3,Y+5,5,1,cream)
  }
 }
 for(let i of [x-1,x+w-4])beam(p,i,y-h+4,5,h-9,oak)
}
function finishShop(p,f,v){
 // Cornice and raking light bands use the same stepped colours as Waterfront.home.
 if(![1,6,7,14,17,20,23,24,25,26,27].includes(v)){
  slab(p,timberSource(),0,30,640,34,0,0);
  for(let i of [0,625]){beam(p,i,30,15,13,oak);p.rect(i+4,35,3,3,honey)}
 }
 const windows=[[[277,373]],[[110,226]],[[72,152],[196,260]],[[246,349]],[[237,364]],[],[[263,434]],[[271,382]],[[56,182]],[[38,113],[263,331]],[[201,324]],[[201,330]],[[257,364]],[[508,568]],[[90,181],[400,481]],[[203,307]],[[53,181]],[[246,394]],[],[[267,364]],[[300,411]],[[394,498]],[],[],[[161,234]],[[250,334]],[],[]][v];
 let tones=new Map();
 for(let [x,X] of windows)for(let y=159;y<291;y++){
  let dx=Math.round((y-160)*.66);
  for(let j=x;j<X;j++){
   if(j-dx<0||Math.abs(j-(X+x)*.5)<4)continue;
   let i=y*640+j-dx,c=p.d[i],d=Math.min(j-x,X-j),n=d<4?1:d<11?2:3;
   let key=c*8+n;if(!tones.has(key))tones.set(key,U32(mix(u32hex(c),'#ffe59b',n*.041)));
   p.d[i]=tones.get(key)
  }
 }
 cutEdges(f)
}
function exhibitFish(p,x,y,s,c){
 const id=s>67?(c==='#eb8050'?10:2):[1,5,6,8,10,12,16,18][Math.abs(Math.floor(x*13+y))%8];
 let f=fishPB('cp_f'+id),w=Math.floor(s*1.25),h=Math.min(s*.65,Math.floor(w*f.h/f.w))|0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let z=f.get(Math.floor((i+.5)*f.w/w),Math.floor((j+.5)*f.h/h));
  if(z)p.set(x-w*.55+i,y-(h>>1)+j,z)
 }
}
function brassView(p){
 let a=new PB(124,124);
 harborView(a,0,0,124,124,0,29);
 for(let j=-62;j<62;j++)for(let i=-62;i<62;i++)if(i*i+j*j<62*62)p.set(320+i,125+j,a.get(62+i,62+j));
 brass(p,320,125,73,gold);beam(p,257,123,126,5,wood);beam(p,317,64,5,123,wood)
}
function railWear(p){
 for(let j=0;j<10;j++){
  let x=412+j*19,c=['#bd5241','#e9a539',teal,'#40618c',rose,'#854979',cream,'#689069','#9e423e',navy][j];
  p.rect(x+9,80,1,11,ink);p.line(x+9,88,x-2,98,oak);p.line(x+9,88,x+20,98,oak);
  let H=135+j%3*8;
  p.poly([[x-5,98],[x+4,92],[x+14,92],[x+23,98],[x+20,114],[x+17,113],[x+18,H],[x,H],[x+1,112],[x-2,114]],ink);
  p.poly([[x-4,99],[x+4,93],[x+15,93],[x+21,99],[x+18,111],[x+15,110],[x+17,H-2],[x+1,H-2],[x+2,108],[x-2,111]],c);
  p.line(x-2,100,x+5,94,light(c,.5));p.rect(x+3,106,2,H-110,dark(c,.19));p.rect(x+7,96,1,H-101,light(c,.35));p.rect(x+11,111,2,H-117,dark(c,.19));
  p.poly([[x+4,93],[x+12,93],[x+8,100]],cream);
  for(let y=102;y<119;y+=5)p.rect(x+8,y,2,2,gold);p.rect(x+1,H-5,16,2,light(c,.45));
  if(j===1||j===7)for(let Y=112;Y<131;Y+=5)p.rect(x+1,Y,15,2,cream)
 }
 beam(p,402,152,211,7,oak);
 for(let x=409;x<604;x+=33){
  let c=[teal,honey,rose,navy][x%4];box(p,x,160,29,17,c);beam(p,x-1,159,31,5,light(c,.19));p.rect(x+9,167,11,5,cream);p.rect(x+11,169,7,1,oak)
 }
}
function frock(p,x,y,a,b,k){
 for(let j=0;j<26;j++){
  let w=9+Math.floor(j*.36);
  for(let i=-w;i<=w;i++){
   let n=(i+w)/(2*w),t=Math.floor(n*11),c=t%3===0?dark(a,.23):t%3===2?light(a,.14):a;
   if(j===18||j===21)c=b;if(j===24)c=dark(a,.32);p.set(x+i,y-43+j,c)
  }
 }
 p.rect(x-8,y-48,17,3,light(b,.2));p.rect(x-1,y-48,4,3,cream);
 for(let j=0;j<3;j++)p.rect(x-1,y-61+j*4,2,2,gold);
 for(let d of [-1,1]){
  p.line(x+d*8,y-74,x+d*17,y-68,light(a,.5));
  p.line(x+d*8,y-72,x+d*2,y-63,cream);
  p.rect(x+d*8-1,y-62,2,10,dark(a,.32));p.rect(x+d*14-2,y-57,5,3,b)
 }
 if(k)for(let j=-1;j<=1;j++)bloom(p,x+j*9,y-32,b)
}
function fitting(p){
 let {beam,ring,box,bar,r,l,dress,curtain,V,M,Y,P,D,B,I,C,O}=studio(p,2);
 for(let x of [86,188,290]){
  ring(x,110,46,I,B);ring(x,110,42,O,'#87b6bb');box(x-46,110,92,94,B,I,1);box(x-42,107,84,96,'#87b6bb',O,2);r(x-40,105,80,14,'#87b6bb');
  for(let j=0;j<78;j++)r(x-40,119+j,80,1,mix('#87b6bb','#c6e4dc',Math.floor(j/13)*.12));
  bar(x-38,154,x+24,92,6,'#c6e9e9');bar(x-36,164,x+27,101,2,C);
  for(let u=-1;u<=1;u+=2){beam(x+u*44-3,108,7,93,B);beam(x+u*44-4,103,9,7,O)}
 }
 beam(29,198,318,20,V);
 for(let j=0;j<3;j++){dress(86+j*102,197,[M,V,D][j],j===1?P:Y,1);for(let k=0;k<2;k++)panel(p,37+102*j+k*50,202,48,12,'#8f453e')}
 curtain(25,47,328,168,'#b13f44');beam(14,39,350,10,O);
 for(let j=0;j<7;j++){
  let x=15+49*j;for(let u=0;u<49;u++){
   let h=Math.floor(5+Math.sin(u*Math.PI/49)*12);r(x+u,48,1,h,'#932f40');r(x+u,49,1,h*.55,'#ba4142');r(x+u,47+h,1,2,Y);
  }
  r(x,49,2,12,B);r(x-1,58,4,6,Y)
 }
}
function dryDock(p){
 let {I,W,O,A,B,C,Y,U,Z,D,T,H,V,M,P,L,N,r,l,e,q,beam,box,ring,bar}=studio(p,3);
 // Riveted clinker planks converging around the upturned bow.
 for(let X of [249,477]){beam(X,184,24,52,W);beam(X-9,229,43,9,O);beam(X-4,184,31,11,A);r(X+4,196,2,27,B)}
 for(let j=0;j<6;j++){
  let x=217+j*36;
  beam(x,99,4,34,O);r(x+1,101,1,30,B)
 }
 beam(212,98,194,4,W);r(213,103,191,2,C);
 let pts=[[197,126],[412,131],[574,94],[545,160],[477,190],[248,190]];
 q(I,...pts);
 p.poly([[203,130],[411,135],[569,99],[542,157],[476,187],[250,187]],M,(x,y)=>{
  let d=y-131+Math.max(0,x-411)*.224,a=Math.floor(d%9);
  if(d<5)return '#d88744';
  if(d<9)return '#883929';
  if(y>177-Math.max(0,x-477)*.42)return y>182?'#392f3a':'#69352c';
  if(y>167-Math.max(0,x-477)*.42)return cream;
  return ['#87392f','#fc9161','#d95a37','#d95a37','#d95a37','#d95a37','#d95a37','#d95a37','#bc482e'][a]
 });
 for(let j=0;j<7;j++){
  let X=265+j*34,Y=151-Math.max(0,X-411)*.23;
  ring(X,Y,10,I,B);ring(X,Y,7,Y%1?O:W,Z,1);r(X-4,Y-4,8,3,'#408591');l(X-4,Y+2,X+1,Y-3,C);
  r(X-17,Y+10,2,2,O);r(X-17,Y+9,2,1,B)
 }
 for(let j=0;j<3;j++)bar(411,131-j,572,95-j,2,[I,B,O][j]);
 bar(552,103,544,70,4,O);q(M,[544,70],[520,74],[546,79]);
 box(304,80,102,51,C,I,2);
 for(let i=0;i<3;i++){
  let x=314+i*28;box(x,89,24,26,'#4d8da3',D,2);r(x+2,91,20,9,'#90c8cf');bar(x+3,108,x+17,92,3,'#d9f5ee');l(x+9,110,x+20,99,C);beam(x-1,114,26,4,B)
 }
 beam(297,75,116,9,D);beam(304,123,103,7,T);beam(314,58,10,18,O);beam(311,55,16,5,W);
 for(let j=0;j<2;j++){let x=437+j*40;beam(x,110-j*9,5,16,O)}
 bar(435,110,495,96,4,O);ring(446,118,13,I,C);ring(446,118,9,M,D);
 for(let d of [-1,1]){r(443,116+10*d,6,5,M);r(444+10*d,115,5,5,M)}
}
function ovenBricks(p,x,y,c){
 const {r,l,bar,e,beam,q,W,A,I,C,Y,M,O,B}=studio(p,9);
 for(let j=0;j<7;j++){
  let z=j*12+35;
  for(let i=0;i<3;i++){let X=x-37+i*25;r(X,z,24,10,j%2?c:W);r(X,z,23,1,A)}
 }
 for(let i=-90;i<=90;i++)for(let j=-88;j<36;j++){
  let dist=Math.hypot(i,Math.min(0,j));
  if(dist>88||dist<53)continue;
  let rad=Math.atan2(Math.max(0,-j)+0.0001,i);
  let t=dist<63?0:1,a=t?Math.floor(rad*6):Math.floor(rad*8);
  let z=j>0?j%13:((rad*(t?6:8))%1)*13;
  let col=t?[A,B,'#c37941'][a%3]:['#863934','#a74b30'][a%2];
  p.set(x+i,y+j,z<1.3||dist>86||dist<56||dist>62&&dist<65?O:z<3||dist>84?light(col,.23):col)
 }
 for(let k=-4;k<=4;k++){
  let h=12+(k*k*17+9)%27,X=x+k*10;
  q('#ec5434',[X-10,y+22],[X-3,y+11],[X-1,y+16],[X+3,y+20-h],[X+10,y+21]);e(X,y+16,5,6+h*.23,Y);e(X,y+19,3,6,C)
 }
 for(let i=-4;i<5;i++){r(x+10*i-4,y+23,10,5,I);r(x+10*i-3,y+23,8,2,M)}
 beam(x-95,y+28,190,9,W)
}
function rafters(v){
 const p=new PB(640,inset);
 if([1,6,7,14,17,20,23,24,25,26,27].includes(v)){
  let sea=v===23||v===26||v===27;
  const c=sea?['#213f49','#31436e','#171439'][v===23?0:v===26?1:2]:v===14||v===20?'#265451':v===1?'#204558':oak;
  p.rect(0,0,640,inset,c);
  if(v===27){for(let j=0;j<24;j++)p.set(ihash(j,1,2)*640,ihash(j,2,1)*26,cream)}
  else if(v===26||v===23){for(let i=0;i<640;i+=9){let a=ihash(i,1,v);p.rect(i,0,9,26,mix(c,v===26?'#29598e':navy,a*.62))}}
  else{
   for(let x=0;x<640;x+=32){panel(p,x,0,32,20,c);p.rect(x+4,5,2,2,honey)}
   beam(p,0,13,640,13,dark(c,.15));
  }
 }else slab(p,timberSource(),0,4,640,26,0,0);
 return p
}
function solids(p,v){
 let {I,W,O,A,B,C,Y,U,Z,D,T,H,V,M,P,L,N,r,l,e,q,beam,box,ring,bar,shine,rand}=studio(p,281+v);
 if(v===8){
  // Hammered copper, cauldron rim and brass fasteners.
  for(let j=0;j<69;j++){
   let w=Math.round(Math.sqrt(1-Math.pow(j/71,2))*72);
   for(let i=-w;i<=w;i++){
    let a=i/w+ihash(j>>2,i>>2,1)*.045;
    r(355+i,150+j,1,1,a<-.86?'#90422c':a<-.72?'#c06538':a<-.63?'#ffd18a':a<-.37?'#ed9956':a<.21?'#c36a3e':a<.53?'#ad4d33':'#85392a')
   }
  }
  e(355,146,77,16,O);e(355,145,76,15,B);e(355,145,69,12,U);
  for(let i=-4;i<=4;i++){
   let x=355+i*14,y=170-i*i*.56;e(x,y,3,3,O);e(x-1,y-1,2,2,Y);
   r(x,143+Math.cos(i*31)*5,7,2,'#ffde96')
  }
 }
 if(v===13){
  for(let j=0;j<3;j++){let y=66+j*29,x=460+j*16;for(let i=x;i<576-17*j;i+=15){
   l(i,y,i+7,20+y,oak);l(i+1,y,i+8,y+20,cream);r(i+8,y+7,2,2,wood)
  }}
  for(let X of [57,254,463,518,572]){
   for(let i=0;i<7;i++)l(X-15+i*5,175,X-21+i*7,195,i%2?A:B);
   r(X-14,171,28,2,B);r(X-14,168,25,2,Y);
   for(let k=0;k<22;k++)r(X-14+rand()*25,216+rand()*6,3,1,B)
  }
 }
 if(v===17){
  for(let j=0;j<4;j++){let y=j*7+182;r(120,y,244,1,dark(T,.18));r(120,y+1,244,1,light(H,.42))}
  for(let x=125;x<386;x+=34){ring(x,191,7,O,Y);ring(x,191,5,Z,D,1);r(x-2,188,3,2,U)}
  for(let j=1;j<5;j++){l(268,57+j*19,268-19*j,171,'#dbb673');l(278,83+j*12,274+j*15,162,'#d9a566')}
 }
 if(v===18)for(let j=0;j<3;j++){
  let x=190+j*140;
  for(let X of [x+4,x+106]){beam(X,72,5,127,oak);for(let y of [79,107,151,185])r(X+1,y,2,2,Y)}
  for(let i=0;i<22;i++){let X=x+14+Math.floor(rand()*84),Y=189+Math.floor(rand()*8);e(X,Y,4,3,Z);e(X,Y-1,3,2,T)}
  for(let i=0;i<6;i++)bar(x+17+i*14,79,x+17+i*14,88,1,U)
 }
 if(v===22){
  // Inlaid brass meridians and coastlines on a parchment globe.
  let sea='#69a8af';ring(451,122,83,ink,honey,2);ring(451,122,77,oak,sea,4);
  for(let j=-71;j<=71;j++)for(let k=-71;k<=71;k++){
   if(j*j+k*k>71*71)continue;
   let n=vnoise2(j/17,k/12,13)*.7+vnoise2(j/5,k/7,5)*.3;
   let c=n>.66?'#b37a49':n>.55?'#edbf77':n>.51?'#fce1a6':sea;
   if(k%18===0||Math.round(j/Math.sqrt(1-k*k/5400))%20===0)c=mix(c,'#8a4939',.5);
   if(j+k>43)c=dark(c,.15);p.set(451+j,122+k,c)
  }
  brass(p,451,122,79,Y);stamp(p,'cp',454,119)
 }
 if(v===23){
  for(let x=6;x<635;x+=10){
   let z=ihash(x,11,2);r(x,0,9,10+z*23,'#14323f');q(D,[x,18],[x+9,14],[x+5,37+z*17]);
   l(x+3,26,x+5,33+z*16,T)
  }
  for(let j=0;j<42;j++){
   let X=j<10?rand()*68:350+rand()*286,Y=198+rand()*23;
   e(X,Y,7,5,Z);e(X,Y-2,6,4,D);r(X-3,Y-5,5,1,H)
  }
 }
 if(v===24){
  for(let j=0;j<850;j++){let X=Math.floor(rand()*640),Y=134+Math.floor(rand()*70);
   if((X>182&&X<430)||(X>446&&Y>173))continue;
   l(X,Y,X+1,Y-5,N);r(X,Y-7,2,5,j%3?'#834c98':'#f3bfd8');r(X,Y-7,2,1,'#fad6ec')
  }
 }
 if(v===26){
  for(let j=0;j<3;j++){
   let x=25+j*84,y=113+j%2*30;
   beam(x-2,y+102,82,9,D);r(x+2,y+3,74,3,'#dbf8ff');r(x+4,y+6,3,96,'#c2eef6');
   for(let i=0;i<19;i++)r(x+9+rand()*60,y+6+rand()*89,1,2,U);
   for(let i=0;i<6;i++)l(x+9+i,y+35,x+36+i,y+8,H)
  }
 }
 if(v===27){
  bar(294,165,524,64,3,C);bar(304,185,526,90,3,oak);
  for(let j=0;j<4;j++){let X=344+j*48,H=130-j*21;bar(X-2,H,X+16,H+38,2,cream);bar(X+3,H,X+21,H+38,2,oak)}
  brass(p,410,138,16,C);brass(p,117,119,39,C);r(527,56,2,13,C)
 }
 if(v===20)for(let j=0;j<3;j++){
  let x=285+j*132,y=156+j%2*17;
  for(let k=0;k<6;k++)Harbour.leaves(p,x+Math.round(24*Math.sin(k*4)),y-51+Math.round(14*Math.cos(k*4)),15,j===1?'autumn':'summer',k+15);
  for(let k=0;k<8;k++)bloom(p,x+Math.cos(k*4)*23,y-53+Math.sin(k*4)*17,j===1?cream:rose)
 }
}
function islandWindows(p,i,k){

 for(let x of [21,111]){

  p.rect(x+3,227,40,34,'#407480');p.rect(x+3,227,40,17,'#83bdc2');
  for(let j=0;j<3;j++){p.line(x+4+j,242,x+14+j,229,'#bae2de');p.line(x+24+j,242,x+36+j,229,'#bae2de')}
  beam(p,x+2,242,42,4,oak);beam(p,x+21,225,4,20,wood);beam(p,x+2,259,42,5,wood);
  if(i===2||i===5&&k===3){
   for(let j=0;j<3;j++){let X=x+7+11*j;p.line(X,258,X+6,222,ink);p.line(X+1,258,X+7,222,honey);p.ellipse(X+4,251,3,3,cream);p.ellipse(X+4,251,2,2,navy)}
  }else if(i===6&&k===4){
   for(let j=0;j<6;j++){let X=x+5+6*j;box(p,X,246+j%3,6,14-j%3,[rose,cream,honey,teal][j%4]);p.rect(X+1,250+j%2,4,2,gold)}
  }else{
   stamp(p,x===21?['cp_shell','decor_cicek','fishI','cp','star','wardrobe','decor_cicek'][i]:'cp',x+12,251);
   stamp(p,x===21?'star':['cp_shell','decor_cicek','fishI','cp','star','decor','farm_sprout'][i],x+32,251)
  }
  Waterfront.planter(p,x,277,46,i===3?'winter':'spring')
 }
}

// Compass art is rasterized by the same PB and cached in the same Atlas as the port.
const cache=(k,f)=>Atlas.get('cp:'+k,f), stamp=(p,n,x,y)=>p.blit(iconPB(n),x-8,y-8);
ic('cp',p=>{p.ellipse(8,8,7,7,gold);p.ellipse(8,8,6,6,navy);p.ellipse(8,8,4,4,teal);p.poly([[4,13],[7,7],[10,9]],cream);p.poly([[7,7],[12,2],[10,9]],'#ff7160');p.rect(7,7,2,2,gold)});
ic('cp_shell',p=>{for(let j=-3;j<=3;j++){p.line(8,13,8+2*j,3+Math.abs(j),teal);p.ellipse(8+2*j,5+Math.abs(j),1.7,3,mint)}p.poly([[1,8],[15,8],[9,14],[7,14]],'#9cced7');p.ellipse(8,10,3,3,cream);p.set(7,9,'#ffffff')});
function bloom(p,x,y,c){for(let j=0;j<5;j++)p.ellipse(x+Math.cos(j*1.25)*2.6,y+Math.sin(j*1.25)*2.6,2,2,c);p.rect(x-1,y-1,2,2,gold)}
function planter(p,x,y,w,c){
 box(p,x,y,w,12,wood);beam(p,x-2,y-2,w+4,4,honey);
 for(let j=0;j<w-4;j+=5){p.rect(x+j+3,y+3,1,7,oak);p.ellipse(x+j+3,y-4,4,5,j%2?'#467043':'#74a044');bloom(p,x+j+3,y-7-(j%4),j%3?c:cream)}
}
function lantern(p,x,y,c=rose){
 beam(p,x-5,y-1,10,4,oak);p.ellipse(x,y+8,7,8,c);p.ellipse(x,y+8,4,7,light(c,.42));p.rect(x-2,y+4,3,8,gold);p.rect(x-5,y+14,10,3,ink);p.rect(x-1,y+17,2,5,c)
}
function label(p,x,y,n,c=teal,w=128){
 let s=textWidth(n,2)<w-9?2:1;box(p,x-w/2,y,w,21,c,ink,2);p.rect(x-w/2+3,y+2,w-6,1,light(c,.42));for(let a of [-1,1])p.rect(x+a*(w/2-5),y+9,2,3,gold);drawText(p,n,x-textWidth(n,s)/2,y+(s===2?5:8),cream,s,ink)
}
const themes=['#4e9f8e','#937ec4','#cf673d','#588bb8','#62598f','#177774','#779855'];
function view(i,g,cam,surf,spot=0){
 const dp=RT.light(),base=themes[i],c=paintSets[i],sky=[mix('#43afe4',base,.25),'#bee9f6',i===3?'#dbfafd':'#ffdf96'],pal={sky,sea:[mix('#4ed5d1',c[1],.3),mix('#196592',c[0],.46),'#112d58']},key='cp'+i;
 REGION_PAL[key]=pal;
 if(dp==='night'){
  g.drawImage(skyCanvas(key+':moon',['#13204c','#455d91','#9994c8'],'sunny',surf),0,0);
  let x=501-Math.floor(cam*.03);
  g.drawImage(cache('moon',()=>{let p=new PB(36,36);p.ellipse(18,18,16,16,cream);p.ellipse(23,15,14,14,0);return p}),x,55);
  if(i===3||i===4)for(let j=0;j<640;j+=3){let y=Math.round(65+Math.sin(j*.014+t()*.34)*23),h=17+Math.round(13*Math.cos(j*.021));g.fillStyle=i===3?'#7cffe03c':'#e388ee3c';g.fillRect(j,y,3,h);g.fillStyle='#b7ffe64f';g.fillRect(j,y+h,3,2)}
 }else drawSky(g,key,sky,'sunny',surf,cam);
 let far=cache('m'+i,()=>{
 let p=new PB(1120,180);for(let k=0;k<3;k++)for(let x=0;x<p.w;x++){
 const h=Math.floor((32+21*Math.cos(x/53+i)+14*Math.sin(x/24+i*2)+6*Math.sin(x/11)+3*Math.sin(x/3))*(i===3?1.6:1)*(1-k*.24)+9);let y=180-h+k*3;
 p.rect(x,y,1,h,mix('#c3e6ec',c[0],.24+.19*k));if(i===3&&h>67)p.rect(x,y,1,(h-65)*.48,cream)
 }
 return p});
 let mid=cache('l'+i,()=>{
 let p=new PB(1600,160);
 for(let k=0;k<9;k++){
 let x=k*191+50,y=150-((k*9)%16);
 for(let j=-80;j<80;j++){
 let h=Math.round(6+21*Math.cos(j/53)+3*Math.sin(j/5)+4*Math.cos(j/11));p.rect(x+j,160-h,1,h,mix(base,'#204060',.45));p.rect(x+j,160-h,1,4,i===3?'#d4f4f7':light(base,.18));if(j%7===0)p.rect(x+j,165-h,1,5,base)
 }
 for(let j=-3;j<=3;j++){
 let X=x+j*16,Y=133+Math.round(Math.abs(j)*4);
 if(i===2||i===0){if(j%2)palm(p,X,Y,15+Math.abs(j)*4,Math.sign(j));else Harbour.tree(p,X,Y,10+Math.abs(j),"summer")}else if(i===3)pine(p,X,Y,35+j*4,teal,navy,true);else Harbour.tree(p,X,Y,11+Math.abs(j)*2,i===4?"autumn":"spring");
 if(j%2===0)house(p,X+4,Y,14,10+(k%3)*5,cream,c[2])
 }
 if(k%2===0)house(p,x+10,135,24,21,cream,c[2]);else{for(let a=0;a<3;a++)cypress(p,x+15+a*5,127,26+a*6,base,c[0])}
 }
 return p});
 g.drawImage(far,-Math.floor(cam*.16),surf-188);g.drawImage(mid,-Math.floor(cam*.42),surf-160);vista(i,g,cam,surf);
 if(dp!=='day'){g.fillStyle=dp==='night'?'#1e245e88':'#ee774930';g.fillRect(0,0,640,surf)}
 drawWater(g,key,pal,'sunny',surf,cam);drawSurface(g,key,pal,surf,cam);
 for(let j=0;j<88;j++){let x=Math.round((j*77+Math.cos(j+t())*5+3000-cam*.63)%675)-16,y=surf+2+(j*31)%(360-surf);g.fillStyle=j%3?'#fffde643':'#bcf9e087';g.fillRect(x,y,4+j%13,1)}
 if(dp==='night'||i===4){for(let j=0;j<48;j++){let x=(j*73+5000-Math.round(cam/6))%660,y=surf-54-j*17%125;g.fillStyle=Math.sin(t()*2+j)>.3?cream:'#c2ddff70';g.fillRect(x,y,1+j%2,1+j%2)}}
 if(i===3)seasonFx(g,'winter',.008,LH);
 return pal
}
function boards(p,x,y,w){
 for(let j=0;j<w;j+=46){beam(p,x+j+3,y-21,8,57,oak);p.rect(x+j+2,y-18,10,4,honey);p.rect(x+j+2,y+19,10,4,honey)}
 beam(p,x,y-16,w,4,wood);beam(p,x,y+9,w,9,oak);
 for(let j=0;j<w;j+=16){beam(p,x+j,y,16,12,j%32?wood:honey);p.rect(x+j+2,y+7,7,1,oak);p.set(x+j+13,y+3,navy)}
}
function front(o,i,k){
 const {name,icon}=o,c=paintSets[i],a=[themes[i],c[2],c[0],wood][k%4];
 return cache('f'+i+k+name,()=>{
 let p=new PB(178,300),top=[170,154,181,163][k%4];
 facade(p,mix(c[1],cream,.63),top,a);
 beam(p,124,top-49,21,48,oak);for(let j=0;j<6;j++)p.rect(125,top-48+j*6,18,2,wood);beam(p,121,top-52,27,6,rose);
 roof(p,top-32,39,a,15+6*(k%3));
 if(k%2){p.poly([[35,top],[89,top-58],[143,top]],oak);p.poly([[42,top],[89,top-51],[136,top]],light(a,.25));for(let x=0;x<3;x++)p.rect(80+x*7,top-28,4,20,cream)}
 for(let y of [top+7,282])beam(p,4,y,170,8,wood);
 for(let x of [9,161])beam(p,x,top+12,8,153-top+129,wood);
 for(let x of [21,111])pane(p,x,224,46,48,oak)
 islandWindows(p,i,k);door(p,89,218,36,a);canopy(p,14,196,150,11,a);label(p,89,173,name,dark(a,.32),152);
 for(let x of [19,159])lantern(p,x,209,k%2?teal:rose);
 p.ellipse(89,top-33,21,21,ink);p.ellipse(89,top-33,19,19,gold);p.ellipse(89,top-33,17,17,dark(a,.34));stamp(p,icon,89,top-33);
 if(i===3){p.rect(3,top+4,172,4,cream);for(let x=5;x<177;x+=8)p.rect(x,top+8,2,3+x%7,cream)}
 return p})
}
const furniture='Mercan kanepe/Okuma koltuğu/Şezlong/Çay masası/Yazı masası/Piyano/Limon ağacı/Lavanta kasası/Palmiye/Duvar saati/Deniz tablosu/Kaptan dümeni/Kilim/Hasır halı/Yıldız halı/Kitaplık/Vitrin/Akvaryum/Şömine/Abajur/Gramofon/Kedi yatağı/Yelken maketi/Yıldız dürbünü|Coral sofa/Armchair/Deck chair/Tea table/Desk/Piano/Lemon tree/Lavender box/Palm/Clock/Seascape/Helm/Kilim/Straw rug/Star rug/Bookcase/Display case/Fish tank/Fireplace/Floor lamp/Gramophone/Cat bed/Model sailboat/Telescope|Sofá coral/Sillón/Tumbona/Mesa de té/Escritorio/Piano/Limonero/Lavanda/Palmera/Reloj/Marina/Timón/Kilim/Alfombra de paja/Alfombra estelar/Librería/Vitrina/Acuario/Chimenea/Lámpara/Gramófono/Cama de gato/Velero/Telescopio|Korallensofa/Sessel/Liegestuhl/Teetisch/Schreibtisch/Klavier/Zitronenbaum/Lavendel/Palme/Wanduhr/Seebild/Steuerrad/Kelim/Strohmatte/Sternenteppich/Bücherregal/Vitrine/Aquarium/Kamin/Stehlampe/Grammofon/Katzenbett/Modellboot/Fernrohr|Canapé corail/Fauteuil/Transat/Table à thé/Bureau/Piano/Citronnier/Lavande/Palmier/Horloge/Marine/Barre/Kilim/Natte/Tapis étoilé/Bibliothèque/Vitrine/Aquarium/Cheminée/Lampadaire/Gramophone/Panier du chat/Voilier/Télescope|Sofá coral/Poltrona/Espreguiçadeira/Mesa de chá/Escrivaninha/Piano/Limoeiro/Lavanda/Palmeira/Relógio/Paisagem marinha/Leme/Kilim/Tapete de palha/Tapete estelar/Estante/Cristaleira/Aquário/Lareira/Luminária/Gramofone/Cama de gato/Veleiro/Telescópio';
const fw=[102,53,72,69,84,94,54,52,54,34,72,46,130,100,138,76,72,84,91,40,46,60,66,62,48,104,82,62,98,94,48,52,68,102,56,80,99,139,72,104,...Array(28).fill(84)],fh=[46,48,43,37,49,63,77,34,81,44,46,46,24,22,25,94,84,62,75,73,48,30,60,62,98,79,58,81,91,90,76,64,68,50,91,44,67,31,25,69,...Array(28).fill(52)],layer=i=>(i>=9&&i<12)||i===35||i>=40?2:(i>=12&&i<15)||i===37?0:1;
function item(i){
 if(i>=24)return cache("item"+i,()=>furnitureArt(i));
 return cache('item'+i,()=>{
 let w=fw[i],h=fh[i],p=new PB(w,h),x=w>>1,a=[rose,teal,'#7956a1'][i%3],b=dark(a,.36);
 const legs=()=>{for(let X of [6,w-11])beam(p,X,h-24,5,24,oak)};
 if(i<2){legs();box(p,3,2,w-6,h-12,b,ink,2);for(let j=7;j<w-10;j+=30){box(p,j,5,Math.min(29,w-8-j),25,a,b);p.rect(j+6,7,14,2,light(a,.27));p.rect(j+10,14,3,2,gold)}beam(p,4,26,w-8,11,a);for(let X of [0,w-13]){beam(p,X,19,13,21,b);beam(p,X,19,13,7,a)}p.poly([[13,19],[22,10],[30,21],[21,29]],cream);bloom(p,21,20,rose)}
 if(i===2){for(let j=0;j<4;j++){p.line(8,j,31,33+j,oak);p.line(12,42-j,64,26-j,wood);p.line(21,26-j,58,42-j,wood)}
 for(let j=0;j<21;j++){p.line(10+j,j*.32,28+j,25,j%8<4?a:cream);p.rect(28+j,24,22,5,j%8<4?a:cream)}}
 if(i===3||i===4){legs();beam(p,1,h-24,w-2,8,honey);beam(p,5,h-17,w-10,5,wood);if(i===4){panel(p,9,34,27,12,wood);p.rect(20,36,5,2,gold);stamp(p,'book',47,16);stamp(p,'decor_gaz_lambasi',66,16)}else stamp(p,'decor_cay_seti',x,6)}
 if(i===5){legs();box(p,5,0,w-10,49,oak);panel(p,10,5,w-20,20,wood);beam(p,1,25,w-2,19,ink);for(let j=6;j<w-6;j+=4){p.rect(j,28,3,12,cream);if(j%12!==2)p.rect(j-1,28,2,7,ink)}stamp(p,'book',x,16);p.rect(x-4,57,10,4,gold)}
 if(i===6||i===8){beam(p,x-3,17,6,53,wood);for(let j=0;j<9;j++){let X=x+Math.sin(j*2)*15,Y=21+Math.cos(j*2)*11;
 if(i===6){p.ellipse(X,Y,11,10,j%2?'#487543':'#74a74d');p.ellipse(X+1,Y,3,4,gold);p.set(X,Y-1,cream)}
 else{p.poly([[x,12],[X,Y-5],[X*1.1,Y+15]],j%2?teal:'#6a9c59');p.line(x,12,X,Y,light(teal,.43))}}
 box(p,x-12,h-19,24,19,rose);beam(p,x-15,h-22,30,7,honey);p.rect(x-10,h-10,20,3,cream)}
 if(i===7){planter(p,3,21,46,'#b388ed');for(let j=6;j<48;j+=7){p.rect(j,6,1,12,teal);p.ellipse(j,6+j%5,3,6,j%2?'#9363c1':'#c79aff')}}
 if(i===9){box(p,5,9,24,34,wood);p.ellipse(17,34,4,5,gold);for(let r of [16,14,12])p.ellipse(17,16,r,r,[cream,oak,gold][(r-12)/2]);p.line(17,16,17,7,ink);p.line(17,16,23,19,ink)}
 if(i===10){box(p,0,0,w,h,gold,oak,3);box(p,5,5,w-10,h-10,'#89cfe5',cream,2);p.rect(7,28,w-14,11,teal);p.ellipse(50,17,6,6,gold);lighthouse(p,21,30,14,cream,rose);p.poly([[29,27],[37,12],[37,27]],cream);p.line(27,29,42,29,oak)}
 if(i===11){p.ellipse(x,x,16,16,oak);p.ellipse(x,x,12,12,0);for(let j=0;j<8;j++){let X=x+Math.cos(j*.7854)*20,Y=x+Math.sin(j*.7854)*20;p.line(x,x,X,Y,wood);p.ellipse(X,Y,2,2,honey)}p.ellipse(x,x,5,5,gold)}
 if(layer(i)===0){a=i===13?honey:a;for(let j=0;j<4;j++)p.ellipse(x,h/2,x-1-j*6,h/2-j*2,[b,cream,a,b][j]);for(let j=-2;j<=2;j++)stamp(p,i===14?'star':i===13?'cp_shell':'decor_cicek',x+j*15,h/2)}
 if(i===15||i===16){box(p,3,3,w-6,h-3,i===15?oak:teal);for(let y=5;y<h-12;y+=26){beam(p,2,y,w-4,6,honey);if(i===15){for(let j=9;j<w-10;j+=6){let H=11+j%9;beam(p,j,y+26-H,6,H,[a,teal,cream,gold][j%5%4]);p.rect(j+1,y+22,4,1,gold)}}else for(let j=0;j<3;j++)stamp(p,['cp_shell','decor_gaz_lambasi','cp','decor_sise_gemi'][j+y%3>3?1:j+y%3],16+j*20,y+16)}beam(p,0,h-7,w,7,wood)}
 if(i===17){box(p,2,6,w-4,47,teal);p.rect(5,10,w-10,35,'#59b5c1');for(let j=0;j<5;j++)seagrass(p,9+j*14,45,14+j*2,'#3c8168');stamp(p,'fishI',38,26);p.rect(8,11,3,30,'#bdfafa');beam(p,0,3,w,6,oak);beam(p,0,49,w,13,wood)}
 if(i===18){box(p,5,19,w-10,55,'#b96242');for(let j=0;j<6;j++)for(let k=0;k<4;k++)p.rect(8+k*19+j%2*5,23+j*8,16,6,honey);beam(p,1,14,w-2,9,oak);box(p,21,34,49,40,ink,oak,3);for(let k=-2;k<3;k++){p.ellipse(x+k*7,61,6,10+k%2*4,rose);p.ellipse(x+k*7,65,4,5,gold)}stamp(p,'decor_cicek',18,6);stamp(p,'cp',70,6)}
 if(i===19){beam(p,x-2,23,4,47,oak);beam(p,x-11,67,22,6,wood);p.poly([[10,1],[30,1],[39,30],[1,30]],gold);p.rect(1,27,38,3,rose);p.rect(14,3,7,22,cream)}
 if(i===20){box(p,3,31,40,17,wood);p.ellipse(x,31,18,4,ink);p.ellipse(x,31,6,2,rose);p.poly([[7,30],[7,14],[33,0],[42,18],[14,19],[12,31]],honey);p.ellipse(35,10,9,10,gold);p.ellipse(36,10,6,7,oak);p.rect(17,39,12,4,gold)}
 if(i===21){p.ellipse(x,21,30,9,a);p.ellipse(x,18,27,7,cream);p.ellipse(x,15,17,7,honey);p.ellipse(16,11,9,9,honey);for(let X of [9,20]){p.rect(X,1,4,6,wood);p.rect(X,11,3,1,ink)}p.set(16,13,rose)}
 if(i===22){p.poly([[1,42],[65,42],[54,53],[10,53]],wood);beam(p,29,2,3,43,oak);p.poly([[27,6],[27,39],[4,39]],cream);p.poly([[34,9],[34,39],[58,39]],mint);p.rect(31,3,11,5,rose);beam(p,12,54,41,6,oak)}
 if(i===23){for(let k=-1;k<=1;k++)for(let j=0;j<4;j++)p.line(27+j,23,26+k*20+j,61,wood);for(let j=0;j<10;j++)p.line(6,27+j,54,4+j,j<3?gold:teal);p.ellipse(54,9,5,9,gold);p.ellipse(56,8,4,7,navy);p.rect(54,4,2,4,mint)}
 cabinetDetail(p,i);p.outline(null,.44);return p})
}

// Nora • new silhouettes, also supported by the stock wardrobe and portrait system.
const coastWear='Kırmızı denizci/Mavi çizgili/Limon yağmurluk/Dalgıç tulumu/Yakamoz pelerini/İzci ceketi/Gül bahçesi/Gece vardiyası/Çilek önlüğü/Kılavuz kabanı/Şeftali kimono/Turna kimono/Deniz köpüğü/Korsan yeleği/Güneş pançosu/Kuzey kazağı|Red sailor/Blue sailor/Lemon slicker/Diver suit/Moon cape/Ranger jacket/Rose garden/Night shift/Berry apron/Pilot coat/Peach kimono/Crane kimono/Sea foam/Pirate vest/Sun poncho/North knit|Marinera roja/Rayas azules/Impermeable/Traje de buzo/Capa lunar/Explorador/Rosal/Turno nocturno/Delantal/Abrigo/Kimono rosa/Kimono grulla/Espuma/Chaleco pirata/Poncho solar/Jersey polar|Matrosin/Seestreifen/Regenmantel/Taucheranzug/Mondumhang/Pfadfinder/Rosengarten/Nachtschicht/Schürze/Lotsenmantel/Pfirsichkimono/Kranichkimono/Meerschaum/Piratenweste/Sonnenponcho/Nordpullover|Marinière rouge/Marinière bleue/Ciré jaune/Plongée/Cape de lune/Veste de piste/Jardin rose/Nuit/Tablier/Manteau/Kimono pêche/Kimono grue/Écume/Gilet pirate/Poncho solaire/Pull nordique|Marinheira/Listras azuis/Capa amarela/Mergulho/Capa lunar/Explorador/Rosário/Turno da noite/Avental/Casaco/Quimono rosa/Quimono azul/Espuma/Colete pirata/Poncho solar/Suéter polar';
const capNames='Kedi kulakları/Liman fötrü/Kurdeleli hasır/Aşçı külahı/Dalgıç gözlüğü/Çilek beresi/Korsan şapkası/Gün tüyü|Cat ears/Harbor fedora/Straw bow/Chef hat/Dive goggles/Berry cap/Tricorn/Sun feather|Orejas/Sombrero/Lazo de paja/Gorro chef/Gafas de buceo/Fresa/Tricornio/Pluma|Katzenohren/Filzhut/Strohschleife/Kochmütze/Tauchbrille/Erdbeere/Dreispitz/Feder|Oreilles/Feutre/Paille/Toque/Masque/Fraise/Tricorne/Plume|Orelhas/Chapéu/Laço de palha/Chapéu de chef/Óculos/Morango/Tricórnio/Pluma';
const dressPalette=[
 ['#f2ebd3','#bb3a4c','buttons'],['#244573','#f3dbab','vest'],['#f7bb23','#974a2d','rain'],['#20525d','#59e0cb','overalls'],
 ['#71488d','#e9b0d7','nordic'],['#467855','#c7ad5c','vest'],['#ef7092','#932e4b','flower'],['#424579','#83dcec','buttons'],
 ['#f68666','#fff2cb','apron'],['#286aa4','#efb049','buttons'],['#f5a381','#c64662','flower'],['#6289a2','#193a6f','plaid'],
 ['#4bc8bd','#fff3b8','rain'],['#742a37','#341f31','vest'],['#e8843a','#7d3737','nordic'],['#b63546','#f0db9e','nordic']
];
const coastFits=dressPalette.map(([shirt,shirt2,pat],i)=>({id:'kc'+i,get name(){return pick(coastWear,i)},price:i<2?36:86+47*i,shirt,shirt2,pat,apron:shirt2,pants:[navy,oak,'#69334d','#253443'][i%4],shoes:i%3?ink:wood,gender:[0,4,6,8,10,12].includes(i)?'f':[1,5,7,9,11,13].includes(i)?'m':null}));
const coastHats=Array.from({length:8},(_,i)=>({id:'kh'+i,get name(){return pick(capNames,i)},price:35+i*31}));
OUTFITS.push(...coastFits);HATS.push(...coastHats);
const oldCostume=Tailor.farmCloth,oldFace=Tailor.farmPortrait,oldCap=drawHat;
Tailor.farmCloth=function(p,l,y){
 oldCostume(p,l,y);if(!/^kc/.test(l.outfit))return;
 let i=+l.outfit.slice(2),[a,b]=dressPalette[i],z=15+y;
 if(coastFits[i].gender==='f'||i===2||i===9){
 p.poly([[5,z+2],[12,z+2],[15,24],[3,24]],dark(a,.2));p.rect(5,z+3,8,5,a);p.rect(4,23,10,1,b);p.rect(6,22,1,2,cream)}
 if(i<2){for(let j=2;j<7;j+=2)p.rect(5,z+j,8,1,b);p.poly([[5,z],[12,z],[9,z+4]],navy);p.rect(8,z+2,2,3,rose)}
 if(i===2||i===9){for(let j=0;j<3;j++)for(let x of [7,11])p.set(x,z+1+j*2,i===2?navy:gold);p.rect(5,z,8,1,cream)}
 if(i===3){p.rect(7,z+1,5,4,ink);p.rect(8,z+2,3,2,mint);p.rect(5,z+6,8,1,gold);p.rect(3,z,2,6,navy)}
 if(i===4||i===14){p.poly([[4,z],[12,z],[15,z+5],[9,z+8],[2,z+5]],a);p.line(3,z+5,9,z+7,b);p.line(9,z+7,13,z+5,b);p.rect(8,z,2,2,gold)}
 if([5,7,13].includes(i)){p.line(5,z,12,z+5,oak);p.rect(5,z+5,8,2,ink);p.rect(8,z+5,3,2,gold);p.rect(5,z+2,3,2,b)}
 if([6,8,12].includes(i)){p.rect(6,z+1,6,6,b);p.rect(8,z+2,3,3,rose);p.set(9,z+2,LIME);p.rect(5,22,8,1,cream)}
 if(i===10||i===11){p.line(5,z,12,z+5,b);p.line(12,z,6,z+5,cream);p.rect(5,z+4,8,3,b);p.set(10,z+5,gold)}
 p.rect(4,z+2,1,4,dark(a,.31));p.rect(12,z+2,1,4,dark(a,.38));p.rect(5,z+1,2,1,light(a,.39));
 if(coastFits[i].gender==='f'){p.set(6,21,light(a,.42));p.rect(11,22,2,1,dark(a,.2))}
 if(i===15){p.rect(5,z+2,8,3,b);for(let k=5;k<=12;k+=2)p.set(k,z+3,a)}
};
const LIME='#6caa55';
function newCap(p,n,x,y,s){
 const R=(u,v,w,h,c)=>p.rect(x+u*s,y+v*s,w*s,h*s,c),E=(u,v,a,b,c)=>p.ellipse(x+u*s,y+v*s,a*s,b*s,c),Q=(c,...pts)=>p.poly(pts.map(([u,v])=>[x+u*s,y+v*s]),c);
 if(n===0){R(3,3,11,1,ink);for(let u of [3,10]){Q(ink,[u,5],[u+1,0],[u+4,5]);R(u+1,2,1,2,'#ff999d')}}
 if(n===1){R(4,1,9,4,'#604038');R(5,0,7,3,wood);R(2,4,13,1,oak);R(4,3,9,1,navy);R(11,3,2,1,gold)}
 if(n===2){E(8,3,6,3,gold);R(0,4,16,2,honey);R(1,4,15,1,cream);R(3,3,11,1,rose);R(2,2,3,3,rose);R(6,2,2,3,rose);R(4,3,2,1,cream)}
 if(n===3){R(4,2,9,4,'#d4ddea');for(let j=0;j<3;j++)E(5+j*3.4,2,3,2,cream);R(4,4,9,1,'#ffffff')}
 if(n===4){R(2,2,13,3,navy);for(let X of [4,10]){R(X-1,0,6,5,ink);R(X,1,4,3,mint);R(X+1,1,1,2,cream)}}
 if(n===5){E(8,3,6,3,rose);R(3,4,11,1,'#882c44');R(6,0,5,1,LIME);R(8,0,1,2,LIME);for(let u=5;u<13;u+=3)R(u,2,1,1,gold)}
 if(n===6){Q(ink,[0,1],[5,2],[7,0],[10,0],[12,2],[16,1],[14,5],[2,5]);R(2,4,13,1,gold);R(7,1,3,2,cream);R(8,2,1,1,ink)}
 if(n===7){R(3,3,11,2,teal);Q(honey,[3,5],[0,0],[5,1],[6,4]);R(2,1,2,1,gold);R(5,3,2,2,rose);R(11,4,2,1,gold)}
 if(n===1||n===3||n===5){R(5,1,3,1,n===1?honey:cream);R(12,2,1,2,n===3?'#a0adbb':oak)}
 if(n===2||n===6)R(3,5,11,.5,oak);
 if(n===4)for(let X of [5,11])R(X+1,2,1,1,cream)
}
drawHat=function(p,id,x,y){if(/^kh/.test(id))return newCap(p,+id.slice(2),x,y,1);return oldCap(...arguments)};
Tailor.farmPortrait=function(p,l){oldFace(p,l);if(/^kc/.test(l.outfit)){
 let i=+l.outfit.slice(2),[a,b]=dressPalette[i];
 p.poly([[10,32],[19,37],[30,32],[26,37],[20,39],[14,37]],b);p.rect(18,36,4,3,gold);
 if(i<2||i===15)for(let x of [8,26])p.rect(x,37,7,2,b);
 if(i===4||i===14)p.rect(12,34,16,2,b)
 }if(/^kh/.test(l.hat))newCap(p,+l.hat.slice(2),4,1,2)
};
function outfitPic(o,hat=false){
 const a={...S.player,...(hat?{hat:o.id}:{outfit:o.id,hat:'none'})};
 return hat?portraitUrl(a,2):Atlas.url('kiyi:suit'+lookKey(a),()=>personPB(a,'idle0'),4)
}

// Nora's fitting mirror. Changes are temporary until the player chooses Wear / Buy.
const tryLabel=()=>tr('Dene|Try on|Probar|Anprobe|Essayer|Provar');
function fittingList(){
 return D().hatsView?coastHats:coastFits.filter(q=>!q.gender||q.gender===S.player.gender)
}
function mirror(i){
 let choices=fittingList(),n=choices.length,j=(i+n)%n,o=choices[j],slot=D().hatsView?'hat':'outfit',l={...S.player,[slot]:o.id};
 let owned=S.wardrobe[slot+'s'].includes(o.id),on=S.player[slot]===o.id;
 let label=owned?L(9):L(8)+' '+pay(o.price);
 let result='<div class="cpMirror"><div><canvas width="234" height="92" id="fitting"></canvas></div><div><b>'+esc(o.name)+'</b><small>'+(j+1)+' / '+n+'</small><div class="cpNav">'+button('fit','◀',(j+n-1)%n)+button('fit','▶',(j+1)%n)+'</div>'+(on?'✓ '+L(10):button('tailor',label,o.id,'g'))+button('local',L(11))+'</div></div>';
 requestAnimationFrame(()=>{
  let c=document.getElementById('fitting');if(!c)return;
  let g=c.getContext('2d'),p=new PB(234,92),{r,beam,e,curtain,shine,ring,box,rug}=studio(p,8);
  r(0,0,234,92,'#8d485c');
  for(let x=0;x<234;x+=12){r(x,0,5,71,'#a4485a');r(x+8,0,2,71,'#773e5f')}
  for(let x of [41,117,193]){
   ring(x,31,31,oak,cream,2);box(x-29,29,59,44,cream,cream);e(x,32,26,27,mint);r(x-26,31,53,42,mint);shine(x+18,22);shine(x-19,37,2);
  }
  r(0,71,234,21,wood);beam(0,69,234,5,honey);e(117,81,134,10,gold);e(117,81,130,8,'#972e54');
  for(let x of [41,117,193]){
    beam(x-29,30,4,41,wood);beam(x+25,30,4,41,wood);beam(x-30,68,60,4,honey);
    for(let j=0;j<3;j++)p.line(x-23+j,48,x+8+j,17,'#b7e4d9')
   }
   beam(0,0,234,7,oak);Waterfront.rug(p,6,73,222,'#972e54');
   let stage=cutEdges(p).canvas();g.imageSmoothingEnabled=false;
  let last=-1;
  function tick(tm){
   if(!c.isConnected)return;
   let f=SETTINGS.reduced?0:Math.floor(tm/140);
   if(f!==last){g.drawImage(stage,0,0);last=f;
    for(let [k,pose] of ['idle'+(f>>2)%2,'walk'+f%4,'reel'+f%2].entries()){
     g.fillStyle='#38183177';g.fillRect(27+76*k,80,28,4);actor(g,l,41+76*k,82,k===2,pose)
    }
   }
   if(!SETTINGS.reduced)requestAnimationFrame(tick)
  }
  tick(performance.now())
 });
 return result
}

// One silhouette per island, drawn in sea space between the fishing boat and the distant village.
function monument(i){
 const p=new PB(214,166),c=paintSets[i],G='#52896a';
 const ledge=(x,y,w,a,b)=>{
  for(let j=-w;j<=w;j++){
   let Y=y+Math.round(9*(j/w)**2+Math.sin(j*.31)*2+Math.sin(j*.12)*2);
   p.rect(x+j,Y,1,163-Y,b);p.rect(x+j,Y,1,5+j%2,a);
   if(j%4===0)p.rect(x+j,Y+7,2,3+j%3,dark(b,.16))
  }
 };
 if(i===0){
  // Travertine reef, shell and pearl.
  ledge(106,131,98,'#fbd193','#a77561');
  palm(p,32,142,55,-1);palm(p,177,146,68,1);palm(p,193,147,38,1);
  for(let j=-5;j<=5;j++){
   let a=j*.227,x=107+Math.sin(a)*61,y=135-Math.cos(a)*69,r=16-Math.abs(j)*.7;
   for(let k=0;k<4;k++){
    p.ellipse(x,y,r-k*2,r-k*2,[oak,cream,'#f5b6a6','#db8384'][k]);
    for(let m=-r+k*2;m<=r-k*2;m++)p.line(x+m*Math.cos(a),y+m*Math.sin(a),107+m*.28,139,[oak,cream,'#f5b6a6','#db8384'][k])
   }
  }
  for(let l=0;l<3;l++)p.ellipse(107,140,62-l*4,15-l*4,[oak,'#facb9b','#af6567'][l]);
  for(let l=0;l<4;l++)p.ellipse(108-l*1.4,117-l*1.5,23-l*2.7,23-l*2.7,['#543555','#9b8fb6','#b8edea','#fff0da'][l]);
  p.ellipse(100,109,5,5,'#ffffff');p.rect(105,116,3,3,'#ffffff');
  for(let j=0;j<12;j++)bloom(p,43+j*11,150+j%2*4,j%3?rose:cream);
 }
 if(i===1||i===6){
  ledge(109,110,94,G,'#74536a');
  for(let j=0;j<4;j++){let x=32+49*j;cypress(p,x,124,55-6*j,'#648e63','#295661')}
  p.poly([[81,121],[94,45],[120,45],[134,121]],oak);p.poly([[85,118],[96,46],[118,46],[130,118]],cream);
  p.poly([[111,49],[118,49],[130,118],[118,118]],'#dfb080');
  for(let j=0;j<5;j++){p.rect(94+j*5,82+j%3*8,6,2,honey);p.rect(85+j*8,112,7,4,wood)}
  p.poly([[77,51],[107,24],[137,51]],oak);p.poly([[82,48],[107,26],[130,48]],rose);beam(p,79,49,57,7,wood);
  pane(p,101,78,12,16,oak);beam(p,77,99,61,5,oak);
  for(let j=80;j<138;j+=6)p.rect(j,91,2,9,oak);p.rect(79,90,58,2,honey);
  for(let j=0;j<6;j++)for(let k=0;k<89;k++){let x=16+k*2,y=Math.round(116+j*8+Math.cos(x/40+j*.5)*5);p.rect(x,y,2,7,'#4e624d');p.rect(x,y-5-k%3,2,9,(i===6?[gold,honey,cream]:['#86589f','#c891ff','#e2c0f5'])[(k*7+j*2+Math.floor(k/5))%3])}
 }
 if(i===2){
  // Arch with a spring spilling through the sandstone.
  for(let x=22;x<=199;x++){
   let top=57+Math.round(33*((x-104)/90)**2+Math.sin(x/9)*8+Math.sin(x/4)*4);
   let end=Math.abs(x-107)<39?Math.round(135-Math.sqrt(39**2-(x-107)**2)):161;
   for(let y=top;y<=end;y++){
    let h=Math.floor((y+3*Math.cos(x/12))/10);
    p.set(x,y,y-top<5?'#ffe293':end-y<4?oak:['#d55d37','#f49748','#c75536','#e37c37','#fea748','#bc503c'][h%6])
   }
   if(x<68||x>146)p.rect(x,134+x%4,1,25,c[0])
  }
  for(let x of [142,149,156]){let y=70+Math.round(8*Math.sin(x/10));p.rect(x,y,7,162-y,'#69cddb');p.rect(x+1,y,3,160-y,'#b7fcf5');p.ellipse(x,157,10,5,cream)}
  palm(p,62,76,32,-1);palm(p,118,67,41,1);
  for(let k=0;k<9;k++){let x=k<5?22+k*10:122+k*8;coral(p,x,155,12+k%4*5,k%2?'#fd9673':'#ff5357')}
 }
 if(i===3||i===5){
  ledge(106,119,90,cream,'#547597');for(let j=-3;j<=3;j++)if(j)pine(p,106+24*j,137,Math.round(52+15*Math.sin(j*4)),teal,navy,i===3);
  for(let y=57;y<=139;y++){let w=11+(y-57)*.17,a=Math.floor((y-55)/17)%2?rose:cream;p.rect(106-w,y,2*w+2,1,navy);p.rect(108-w,y,2*w-2,1,a);p.rect(106+w*.37,y,w*.52,1,dark(a,.21))}
  for(let y of [70,97,124])pane(p,99,y,9,13,oak);
  beam(p,84,50,45,8,navy);box(p,93,29,27,23,gold,navy,3);p.rect(100,33,8,16,cream);p.rect(111,31,2,19,navy);
  p.poly([[85,30],[106,15],[127,30]],rose);beam(p,86,28,41,4,navy);p.rect(105,9,2,8,navy);p.rect(106,9,12,6,rose);
  for(let j=-2;j<=2;j++)p.rect(105+10*j,43,2,11,navy);p.rect(85,43,43,2,navy);
  house(p,56,141,36,23,cream,rose);house(p,132,140,27,18,cream,rose)
 }
 if(i===4){
  ledge(108,131,95,'#d7a0c6','#684379');
  for(let k=-2;k<=2;k++){
   let X=106+k*29,H=117-Math.abs(k)*27,Y=147-H;
   box(p,X-15,Y+27,31,H-25,'#b27ca0',navy,2);
   for(let j=-1;j<=1;j++){p.rect(X+j*9-2,Y+33,5,Math.max(8,H-38),navy);p.rect(X+j*9-1,Y+35,3,Math.max(6,H-43),gold)}
   p.ellipse(X,Y+21,16,16,navy);p.ellipse(X,Y+21,14,14,'#517caa');p.ellipse(X-3,Y+18,9,11,'#71bbd7');
   beam(p,X-18,Y+23,37,5,honey);beam(p,X-18,138,37,5,wood);
   p.rect(X,Y-1,1,10,navy);stamp(p,'star',X,Y)
  }
  for(let j=0;j<20;j++)p.line(94,76+j,159,27+j,[navy,honey,cream,'#6482c5','#433b89'][Math.min(4,j>>2)]);
  p.ellipse(158,37,10,14,gold);p.ellipse(160,36,8,12,navy);p.ellipse(162,33,4,7,mint);p.rect(162,28,3,4,cream);
  p.ellipse(106,94,27,27,navy);p.ellipse(106,94,24,24,honey);p.ellipse(106,94,20,20,'#493871');stamp(p,'cp',106,94)
 }
 p.rect(0,161,214,5,0);p.rect(15,160,185,1,cream);
 return cutEdges(p)
}
function vista(i,g,cam,surf){
 let x=490-Math.round(cam*.235),y=surf-161,tm=t();
 if(surf<140)return;
 g.drawImage(cache('vista'+i,()=>monument(i)),x-106,y);
 if(i===1||i===6){
  let frame=Math.floor(tm*8)%48;
  g.drawImage(cache('vanes'+frame,()=>{let p=new PB(110,110);
   for(let k=0;k<4;k++){
    let a=(frame/48+k)*Math.PI/2,point=(d,w)=>[55+Math.cos(a)*d-Math.sin(a)*w,55+Math.sin(a)*d+Math.cos(a)*w];
    p.poly([point(13,0),point(51,0),point(51,10),point(13,10)],oak);
    p.poly([point(15,1),point(50,1),point(50,9),point(15,9)],cream);
    for(let n=1;n<=51;n++)if(n%6===0||n===51)p.line(...point(n,0),...point(n,10),honey);
    p.line(55,55,...point(51,0),oak);p.line(55,55,...point(51,-1),oak)
   }p.ellipse(55,55,6,6,oak);p.ellipse(55,55,4,4,gold);return p}),x-54,y-2)
 }
 if(i===2){g.fillStyle='#fcffed';for(let j=0;j<11;j++)g.fillRect(x+36+j*2,y+76+Math.floor((tm*62+37*j)%74),1,7)}
 if(i===3||i===5){g.save();g.globalAlpha=.34;g.globalCompositeOperation='lighter';let w=Math.round(Math.cos(tm)*185);
 for(let j=0;j<Math.abs(w);j+=2){g.fillStyle='rgba(255,235,135,'+(1-j/Math.abs(w))+')';g.fillRect(x+j*Math.sign(w),y+38-j*.09,2,5+j*.17)}g.drawImage(FarmArt.glow(36,'#ffc44a'),x-36,y+3);g.restore()}
 if(i===0||i===4)for(let j=0;j<5;j++){let X=x-25+j*13,Y=y+(i===4?45:94)+Math.round(Math.sin(j*3)*11);g.fillStyle=cream;let r=Math.round(Math.max(0,Math.sin(tm*2.8-j*2))*4);if(r){g.fillRect(X-r,Y,r*2+1,1);g.fillRect(X,Y-r,1,r*2+1)}}
}
// Distinct near, middle and offshore silhouettes. Drawn outside of the playable casting corridor.
function shoal(i,k){
 const p=new PB(640,360),c=paintSets[i],base=themes[i];
 if(k===0){
  for(let j=0;j<2;j++){
   let x=j?614:0;
   p.ellipse(x,241,66,15,dark(base,.4));p.ellipse(x,236,67,10,'#f9d796');p.ellipse(x,232,49,9,light(base,.22));
   if(i===3){pine(p,x+6,233,65,teal,navy,true);p.ellipse(x,233,57,6,cream)}
   else if(i===1||i===4){treeRound(p,x+4,234,29,light(c[1],.3),base);for(let l=-4;l<5;l++)bloom(p,x+l*7,229-l%3*3,c[2])}
   else{palm(p,x-5,234,74,j?-1:1);palm(p,x+14,234,42,j?1:-1)}
   for(let l=-2;l<=2;l++){p.ellipse(x+l*17,242+l%2*2,5,3,wood);p.ellipse(x+l*17,241+l%2*2,4,2,cream)}
  }
 }else if(k===1){
  for(let x of [23,591]){
   beam(p,x,161,11,99,oak);beam(p,x+1,157,9,5,wood);beam(p,x-2,169,15,7,honey);beam(p,x-2,201,15,6,honey);beam(p,x-2,227,15,7,honey);
   p.rect(x+4,158,2,13,navy);lantern(p,x+5,135,c[2]);p.rect(x+1,236,9,23,teal);
   p.line(x+6,176,x<50?-1:640,204,oak);p.line(x+6,178,x<50?-1:640,206,honey)
  }
  for(let x of [19,55,586,624])coral(p,x,316,21,c[2]);
 }else{
  p.poly([[35,293],[157,311],[139,339],[51,329]],'#174054');p.line(35,293,157,311,'#75a9a5');
  for(let j=0;j<4;j++)p.line(79+j,314,99+j,257,teal);
  p.line(99,259,39,295,'#528d92');p.poly([[94,265],[82,291],[60,282]],'#427788');
  for(let j=0;j<5;j++)p.ellipse(58+j*19,306+j*3,3,3,navy);
  p.rect(582,194,3,41,ink);p.poly([[582,195],[554,202],[582,207]],rose);p.ellipse(583,235,15,10,rose);p.rect(569,230,28,5,cream);p.line(583,245,563,350,navy)
 }
 return cutEdges(p)
}

// Near edge of each set. The walkable strip ends at y=279. Keep the centre
// open for the player's feet, with oversized close-ups near the camera.
function apron(v){
 let p=new PB(640,360);
 const {I,W,O,A,B,C,Y,U,Z,D,T,H,V,M,P,L,N,r,l,e,q,beam,box,ring,bar,grad,shine,plant,vine,jar,rack,bottles,books,barrel,wheel,bread,pie,pot,cup,desk,table,stool,fish,rand}=studio(p,v+93);
 const cloth=(x,y,w,c,b=C)=>{
  q(I,[x+14,y],[x+w-12,y],[x+w,y+33],[x,y+33]);q(c,[x+15,y+2],[x+w-13,y+2],[x+w-2,y+31],[x+2,y+31]);
  for(let X=x+22;X<x+w-20;X+=19){r(X,y+5,7,22,b);r(X+2,y+8,3,16,c)}
  r(x,y+31,w,15,dark(c,.18));for(let j=0;j<w;j+=10){r(x+j,y+43,5,8,b);r(x+j,y+31,5,2,C)}
 },rail=(x,w,c=W)=>{
  for(let i=x;i<x+w;i+=36)beam(i,302,10,60,c);
  beam(x-4,299,w+8,15,c);beam(x-4,296,w+8,8,B)
 },float=(x,y,c)=>{
  bar(x,y-32,x,y+20,3,I);r(x-2,y-32,5,6,c);e(x,y,9,16,I);e(x,y,7,14,c);r(x-7,y-4,15,9,U);r(x-5,y-8,2,7,C)
 },crate=(x,y,w,c=W)=>{
  q(O,[x+12,y],[x+w-8,y],[x+w,y+31],[x,y+31]);
  beam(x+7,y,w-12,7,c);beam(x,y+21,w,42,c);beam(x,y+19,w,9,A);
  for(let i=x+9;i<x+w-5;i+=16){r(i,y+32,2,28,O);r(i+4,y+24,2,2,U)}
 },flowers=(x,y,w,c)=>{
  for(let j=10;j<w;j+=31)plant(x+j,y+2+rand()*13,1.06+rand()*.44,j%2?c:P);crate(x,y,w,N)
 },cake=(x,y,c)=>{table(x,y+50,92);cloth(x-6,y-20,104,c);pie(x+25,y+4,P);cup(x+67,y+9)},
 scroll=(x,y)=>{
  q(O,[x+11,y],[x+92,y],[x+104,y+31],[x,y+31]);q(C,[x+12,y+2],[x+91,y+2],[x+102,y+30],[x+2,y+30]);
  for(let j=0;j<4;j++){r(x+19,y+6+5*j,26,2,A);r(x+58,y+6+5*j,24,2,A)}r(x+50,y+2,3,29,W)
 },roll=(x,y,c)=>{box(x-11,y-46,22,46,c);r(x-7,y-46,4,44,light(c,.23));r(x-9,y-18,18,6,Y);e(x,y-46,11,5,O);e(x,y-46,10,4,C);e(x,y-46,5,3,c)},
 rope=(x,y)=>{for(let j=0;j<6;j++){e(x,y-j*6,34,9,O);e(x,y-1-j*6,32,8,B);e(x,y-j*6,23,4,W);for(let k=-22;k<27;k+=11)l(x+k-2,y+4-j*6,x+k,y+7-j*6,C)}};
 switch(v){
 case 0:barrel(24,319);for(let j=0;j<4;j++)bar(9+10*j,276,3+21*j,193+13*j,4,j%2?T:B);
 crate(495,297,160,D);for(let j=0;j<6;j++)float(514+j*21,302+(j%2)*7,[P,T,Y][j%3]);break;
 case 1:crate(-12,284,166,Z);for(let j=0;j<3;j++)fish(25+46*j,294-j*3,35,[P,H,T][j]);rope(597,317);barrel(635,307,T);break;
 case 2:cloth(-38,285,166,V);for(let j=0;j<4;j++)roll(j*26+8,309,[T,P,V,M][j]);
 plant(629,307,1.7,P);stool(582,335,V);break;
 case 3:rail(-12,125,Z);wheel(10,304,47,W,O);rope(112,323);beam(485,290,162,32,A);beam(505,318,156,31,W);bar(510,313,625,283,10,B);break;
 case 4:table(465,345,208);cloth(455,277,215,T);jar(593,289,V,1.3);scroll(477,274);cup(551,297);plant(3,288,1.52,P);break;
 case 5:crate(-12,293,205);for(let j=0;j<11;j++)bread(13+29*(j%6)+(j>=6?12:0),295+13*(j>=6),j%2);cake(563,304,M);break;
 case 6:rail(-20,195);flowers(-15,298,183,V);cake(469,309,V);plant(633,284,1.58,V);break;
 case 7:for(let i=0;i<2;i++){let x=408+121*i;crate(x,291,121);for(let j=0;j<9;j++){let X=x+16+22*(j%5)+(j>4?8:0),y=288+15*(j>4);e(X,y,12,12,O);e(X,y,10,10,i?M:Y);r(X-6,y-7,4,3,C);e(X+3,y-10,5,2,N)}}barrel(18,321,L);break;
 case 8:table(-15,348,192);cloth(-5,281,176,T);for(let x of [10,45,80,115])jar(x,307,U,1.44);barrel(582,319);barrel(627,302,D);break;
 case 9:cake(25,297,T);stool(145,338,M);cake(571,324,M);break;
 case 10:rail(460,210);pot(597,297,V,1.38);plant(503,294,1.14,Y);wheel(24,323,48,A,O);break;
 case 11:for(let j=0;j<3;j++)cloth(464,265+j*24,188,[V,T,M][j]);crate(-9,296,119);for(let j=0;j<4;j++)roll(9+25*j,313,[Y,P,V,T][j]);break;
 case 12:rack(-12,266,160,106,2,W,books);scroll(480,291);cup(589,317);break;
 case 13:for(let x of [11,60,568,615]){barrel(x,323);e(x,281,20,9,C);for(let j=0;j<27;j++)r(x-15+rand()*30,277+rand()*6,2,2,Y)}
 wheel(521,324,37,B,W);break;
 case 14:flowers(-11,290,160,Y);flowers(491,285,180,M);break;
 case 15:table(-20,361,232);cloth(-8,289,215,V);for(let j=0;j<7;j++)roll(j*24+6,310+4*Math.sin(j),[T,H,V,P,M,B,U][j]);plant(635,309,1.32,H);break;
 case 16:for(let j=0;j<4;j++)beam(-24-j*11,277+14*j,226,16,j%2?B:A);wheel(593,320,41,A,O);break;
 case 17:barrel(5,314);rope(57,325);rail(423,232,D);ring(530,302,34,Z,U);ring(530,302,24,M,D);for(let j of [-1,1]){r(522,295+j*28,17,14,M);r(523+j*28,293,14,17,M)}break;
 case 18:crate(-6,285,148,T);bottles(4,301,138,3);plant(625,302,1.4,null);jar(583,311,H,1.44);break;
 case 19:for(let j=0;j<5;j++)pot(461+40*j,311+Math.sin(j*3)*8,[T,V,P,W,Y][j],1+rand()*.62);pot(31,320,A,1.7);break;
 case 20:flowers(-9,289,145,U);for(let j=0;j<9;j++){let x=457+j*24,y=311+rand()*20;e(x,y,22,14,N);e(x,y,18,10,T);bloom(p,x,y-4,j%2?P:U)}break;
 case 21:cloth(-12,290,197,M);for(let j=0;j<4;j++)cup(18+j*36,304,U);pot(157,301,V);stool(539,342,W);pot(611,322,W,1.42);break;
 case 22:table(450,345,200);scroll(475,275);jar(607,287,T);bottles(0,320,90,2);bar(603,266,625,224,4,C);break;
 case 23:for(let j=0;j<16;j++){let X=j<7?j*16:520+(j-7)*16,y=264+rand()*59,c=[V,H,'#7abbcd'][j%3];q(I,[X-19,360],[X-16,y+19],[X,y],[X+16,y+23],[X+14,360]);q(c,[X-16,360],[X-13,y+19],[X,y+4],[X+14,y+23],[X+12,360]);q(U,[X-12,y+21],[X,y+6],[X+1,y+24]);r(X-9,y+23,2,22,U)}break;
 case 24:for(let j=0;j<105;j++){let x=rand()*303;x=x<115?x:x+337;let y=248+rand()*80;bar(x,359,x+14,y,2,N);e(x+14,y,4,14,j%3?V:'#b98dd9');r(x+13,y-10,3,5,P)}break;
 case 25:rail(-6,225,Z);for(let j=0;j<8;j++)float(j*26+8,302+Math.sin(j)*5,j%2?Y:M);rope(594,320);break;
 case 26:for(let x of [0,75,518,592]){box(x,282,75,78,'#71bddd',U);q(H,[x,282],[x+74,282],[x,330]);bar(x+5,329,x+60,289,5,U);fish(x+39,309,40,Z)}break;
 case 27:table(0,344,230);cloth(-14,280,250,Z);scroll(50,277);ring(193,284,26,Y,Z);for(let j=0;j<8;j++)shine(193+Math.cos(j)*15,284+Math.sin(j)*16,2);wheel(636,289,48,Y,V);break;
 }
 let [cv,g]=mkCanvas(640,132);g.drawImage(p.canvas(),0,-228);g.globalCompositeOperation='source-atop';g.fillStyle='#25173735';g.fillRect(0,0,640,132);
 return cv
}

// Kıyı • set construction. Coordinates are native 640x360. The lower promenade is playable.
// Draw the host between the backdrop and the shop's foreground, the player in front of both.
const venues=['shop','market','boutique','yard','homegoods','bakery','teahouse','greengrocer','dairy','cafe','home','wear','books','mill','flowers','style','furniture','dock','bait','pottery','garden','tea','library','craft','lavender','gear','trade','star'];
const venue=q=>q.shop===1?24:venues.indexOf(q.id);
const stills=new Map();
function studio(p,seed){
 const I=ink,W=wood,O=oak,A='#bd7342',B=honey,C=cream,Y=gold,U='#fff9dd',Z='#213f49',D='#276067',T='#317977',H='#72bdb2',V='#965273',M='#cf5038',P='#ed8673',L='#649248',N='#315e42';
 const rand=mulberry(333+seed*41),r=(x,y,w,h,c)=>p.rect(x,y,w,h,c),l=(...q)=>p.line(...q),e=(...q)=>p.ellipse(...q),q=(c,...a)=>p.poly(a,c),beam=(x,y,w,h,c=W)=>Waterfront.beam(p,Math.round(x),Math.round(y),Math.round(w),Math.round(h),c),
 box=(x,y,w,h,c,b=I,n=2)=>{r(x,y,w,h,b);r(x+n,y+n,w-2*n,h-2*n,c)},
 ring=(x,y,s,a,b,n=3)=>{e(x,y,s,s,a);e(x,y,s-n,s-n,b)},
 bar=(x,y,X,Y,w,c)=>{let d=Math.hypot(X-x,Y-y)||1,a=(Y-y)*w/d*.5,b=(x-X)*w/d*.5;q(c,[x+a,y+b],[X+a,Y+b],[X-a,Y-b],[x-a,y-b])},
 grad=(x,y,w,h,c,b)=>{for(let j=0;j<h;j++)r(x,y+j,w,1,mix(c,b,Math.floor(j/3)*3/h))},
 shine=(x,y,s=4)=>{l(x-s,y,x+s,y,C);l(x,y-s,x,y+s,C);r(x-1,y-1,3,3,U)},
 woodgrain=(x,y,w,h,c)=>{r(x,y,w,h,c);for(let i=0;i<w*h/156;i++)r(x+rand()*(w-16),y+rand()*h,4+rand()*11,1,rand()>.5?dark(c,.12):light(c,.14))},
 wall=(c,kind=0)=>wainscot(p,seed,c,kind),
 floor=(y,c,k=0,b=dark(c,.29))=>decking(p,seed,y,c,k,b),
 rug=(x,y,w,c,b=B)=>Waterfront.rug(p,x-w,y-13,w*2,c),
 view=(x,y,w,h,n=0)=>harborView(p,x,y,w,h,n,seed),
 window=(x,y,w,h,n=0,a=O)=>{box(x-5,y-5,w+10,h+11,B,I);view(x,y,w,h,n);for(let j=x+w/2;j<x+w;j+=w/2)beam(j-3,y,6,h,a);beam(x,y+h*.39,w,5,a);beam(x-11,y+h,w+22,9,a)},
 curtain=(x,y,w,h,a)=>velvet(p,x,y,w,h,a),
 frame=(c=W)=>{beam(0,32,640,13,W);for(let x of [0,625])beam(x,40,15,181,O)},
 lamp=(x,y,a=Y)=>{Waterfront.lamp(p,x,0,y);beam(x-5,33,10,5,B)},
 flags=(x,y,w,cs=[M,C,T],steps=14)=>{for(let j=0;j<=w;j++){let f=y+Math.round(Math.sin(j/w*Math.PI)*21);r(x+j,f,1,2,O);if(j>6&&j<w-9&&j%steps===0){let X=x+j;q(cs[(j/steps)%cs.length],[X-steps*.38,f],[X+steps*.38,f],[X,f+15]);r(X-2,f+3,4,2,C)}}},
 plant=(x,y,s=1,c=M)=>freshPot(p,x,y,s,c),
 vine=(x,y,h,c=L)=>{for(let j=0;j<h;j+=3){let X=x+Math.round(Math.sin(j/10)*5);r(X,y+j,2,5,N);if(j%6===0){let d=j%12?1:-1;q(j%4?c:N,[X,y+j],[X+10*d,y+j-4],[X+7*d,y+j+6],[X+2*d,y+j+8]);if(j%18===0)bloom(p,X,y+j+1,P)}}},
 jar=(x,y,c=T,s=1)=>{let w=8*s,h=19*s;box(x-w,y-h,w*2,h,c,I,1);r(x-w+2,y-h+2,3,h-5,light(c,.39));r(x-w+1,y-h*.67,w*2-2,7,C);r(x-2,y-h*.67+2,5,3,W);beam(x-w,y-h-4,2*w,5,B)},
 rack=(x,y,w,h,rows,c,fn)=>{box(x,y,w,h,dark(c,.5),I);for(let X of [x,x+w-8])beam(X,y,8,h,c);beam(x-4,y-3,w+8,8,c);
 for(let j=1;j<=rows;j++){let Y=y+(h-5)/rows*j;beam(x-2,Y-3,w+4,7,c);fn(x+9,Math.floor(Y)-4,w-18,j)}},
 bottles=(x,y,w,j)=>{for(let k=10;k<w-5;k+=20)jar(x+k,y,[T,M,V,H,A,B][(j*5+Math.floor(k/20))%6],.76+rand()*.34)},
 books=(x,y,w,j)=>{for(let k=0;k<w-5;){let a=5+Math.round(rand()*4),h=15+Math.round(rand()*11);box(x+k,y-h,a,h,[V,A,M,T,B,'#5780aa'][Math.floor(rand()*6)],I,1);r(x+k+1,y-h+4,a-2,2,C);r(x+k+1,y-5,a-2,1,Y);k+=a}},
 barrel=(x,y,c=A)=>{e(x,y-22,23,23,O);box(x-20,y-43,40,42,c,O);for(let j=-16;j<=16;j+=7)r(x+j,y-39,2,36,dark(c,.4));for(let z of [10,34])beam(x-22,y-z-2,44,6,Z);e(x,y-41,20,5,B);e(x,y-41,16,3,O)},
 wheel=(x,y,s,a=A,b=O,z=0)=>{ring(x,y,s,I,b,2);ring(x,y,s-5,a,dark(b,.34),4);for(let j=0;j<12;j++){let u=j*Math.PI/6+z;bar(x,y,x+Math.sin(u)*(s-6),y+Math.cos(u)*(s-6),5,a);e(x+Math.sin(u)*(s-3),y+Math.cos(u)*(s-3),2,2,C)}ring(x,y,11,I,B);ring(x,y,6,O,Y,2)},
 bread=(x,y,n=0)=>{e(x,y-6,14,7,O);e(x,y-7,13,7,'#ed9439');e(x,y-10,10,4,'#ffd279');for(let k=-6;k<10;k+=6)bar(x+k,y-12,x+k-4,y-6,2,n?C:W)},
 pie=(x,y,c)=>{e(x,y-2,18,4,O);box(x-14,y-17,28,16,c,I);for(let j=0;j<2;j++)r(x-12,y-6-7*j,24,3,U);for(let j=-10;j<12;j+=7)e(x+j,y-17,4,4,U);e(x,y-21,4,4,M);r(x,y-26,2,4,N)},
 pot=(x,y,c=T,s=1)=>vessel(p,Math.round(x),Math.round(y),s,c),
 cup=(x,y,c=U)=>{e(x,y,13,3,O);e(x+8,y-7,6,5,c);e(x+8,y-7,4,3,O);e(x,y-8,9,8,c);e(x,y-10,9,3,C);e(x,y-10,7,2,W)},
 desk=(x,y,w,h,c=A,k=0)=>bench(p,x,y,w,h,c,k),
 table=(x,y,w,c=A)=>{for(let X of [x+8,x+w-17])beam(X,y-38,9,38,c);beam(x+7,y-14,w-14,6,c);beam(x-3,y-41,w+6,11,c)},
 stool=(x,y,c=M)=>{for(let X of [x-11,x+7])beam(X,y-25,6,25,W);beam(x-11,y-12,23,4,B);e(x,y-24,19,8,I);e(x,y-27,18,6,c);e(x-3,y-29,12,2,light(c,.3))},
 awning=(x,y,w,a,b=C)=>{beam(x,y-2,w,9,W);canopy(p,x-4,y+6,w+8,Math.round(w/16),a,b);beam(x,y+27,w,4,O)},
 board=(x,y,w,h,c=D)=>{box(x,y,w,h,W);box(x+5,y+5,w-10,h-10,c,B);for(let j=0;j<h-22;j+=10){r(x+13,y+12+j,6,4,j%3?P:Y);r(x+24,y+12+j,w*.25+rand()*w*.24,2,C);r(x+w-22,y+12+j,10,3,B)}},
 dress=(x,y,a,b,k=0)=>{beam(x-3,y-85,6,85,O);beam(x-18,y-5,36,6,B);e(x,y-84,7,6,C);
 q(I,[x-21,y-68],[x-6,y-79],[x+6,y-79],[x+21,y-68],[x+14,y-49],[x+11,y-51],[x+22,y-14],[x-21,y-14],[x-11,y-51],[x-14,y-49]);
 q(a,[x-18,y-68],[x-5,y-77],[x+5,y-77],[x+18,y-68],[x+13,y-53],[x+8,y-56],[x+18,y-17],[x-18,y-17],[x-7,y-56],[x-13,y-53]);
 q(b,[x-10,y-74],[x,y-63],[x+10,y-74],[x+5,y-78],[x,y-70],[x-5,y-78]);r(x-10,y-50,20,5,b);r(x-17,y-23,34,4,b);frock(p,x,y,a,b,k)},
 gear=(x,y,w,h)=>{box(x,y,w,h,O);for(let i=0;i<4;i++){let Y=y+11+i*22;beam(x+8,Y,w-16,6,A);for(let X=x+17;X<x+w-15;X+=16){r(X,Y+2,2,15,B);r(X-4,Y+13,10,6,i%2?Z:T)}}},
 fish=(x,y,s,c)=>exhibitFish(p,x,y,s,c);
 return {I,W,O,A,B,C,Y,U,Z,D,T,H,V,M,P,L,N,r,l,e,q,beam,box,ring,bar,grad,shine,woodgrain,wall,floor,rug,view,window,curtain,frame,lamp,flags,plant,vine,jar,rack,bottles,books,barrel,wheel,bread,pie,pot,cup,desk,table,stool,awning,board,dress,gear,fish,rand}
}
// Merchant foot, entrance, stamp position. The seal sits on a different object in every room.
const plan=[
[156,220,346,475,148],[488,224,282,93,128],[520,221,211,306,123],[89,221,359,485,94],[442,219,303,104,143],[422,218,266,138,147],[554,219,314,192,182],
[320,215,150,470,138],[147,221,412,375,123],[242,216,474,96,111],[538,220,246,120,129],[92,222,361,474,149],[485,218,302,201,165],[369,226,142,121,130],[240,226,400,474,163],
[443,217,215,102,145],[261,220,504,421,89],[516,226,127,272,152],[100,224,306,455,155],[379,219,171,508,137],[106,226,435,249,118],[279,227,516,132,148],[160,225,413,508,134],
[125,223,315,424,142],[527,222,161,336,151],[326,213,479,135,120],[486,225,232,152,159],[202,223,372,519,114]];
const inset=26;for(let slot of plan)slot[4]+=inset;
function construct(v){
 let p=new PB(640,360),f=new PB(640,360),front=studio(f,v),fx=[],props=[];
 const {I,W,O,A,B,C,Y,U,Z,D,T,H,V,M,P,L,N,r,l,e,q,beam,box,ring,bar,grad,shine,woodgrain,wall,floor,rug,view,window,curtain,frame,lamp,flags,plant,vine,jar,rack,bottles,books,barrel,wheel,bread,pie,pot,cup,desk,table,stool,awning,board,dress,gear,fish,rand}=studio(p,v);
 const obj=(i,x,y,s=1)=>props.push([i,x,y,s]),glow=(x,y,n=38,c='#ffaf51')=>fx.push(['glow',x,y,n,c]),mist=(x,y)=>fx.push(['mist',x,y]),fan=(x,y,s)=>fx.push(['fan',x,y,s]),
 hang=(x,y,a)=>{lamp(x,y,a);glow(x,y+7)}, rail=(y,c)=>{for(let x=5;x<640;x+=34)beam(x,y,6,54,c);beam(0,y,640,8,c)},
 oven=(x,y,a)=>{let restore=p.d.slice((y+1)*640);beam(x-41,0,82,y-60,a);for(let j=0;j<6;j++)r(x-38,j*14,76,2,O);
 e(x,y-41,91,85,O);e(x,y-41,86,81,a);r(x-91,y-42,182,43,O);r(x-86,y-43,172,41,a);
 for(let j=0;j<=16;j++){let t=j*Math.PI/16;bar(x+69*Math.cos(t),y-35-69*Math.sin(t),x+87*Math.cos(t),y-35-87*Math.sin(t),10,j%2?A:B)}
 e(x,y-35,60,57,W);e(x,y-35,52,51,I);r(x-52,y-40,104,32,I);for(let j=-4;j<=4;j++){let X=x+j*10,h=20+Math.round(rand()*24);q(M,[X-10,y-11],[X+3,y-10-h],[X+12,y-12]);e(X,y-19,6,h*.4,Y)}p.d.set(restore,(y+1)*640);beam(x-98,y-12,196,13,W);ovenBricks(p,x,y-35,a);glow(x,y-37,70,'#ff7440');fx.push(['embers',x,y-24])},
 ladder=(x,y,h,c)=>{for(let j=0;j<h;j+=16)beam(x+j*.25,y-j,41,6,c);for(let d of [0,40]){bar(x+d,y,x+d+h*.25,y-h,8,O);bar(x+d,y,x+d+h*.25,y-h,4,B)}},
 net=(x,y,w,h)=>{for(let j=0;j<=w;j+=9){let Y=Math.sin(j*Math.PI/w)*h;for(let a=0;a<=Y;a++){let X=Math.round(j+Math.sin(a*.2)*3);if(a%2===0)r(x+X,y+a,1,2,C);if(a%11===0)r(x+X,y+a,8,1,B)}if(j%27===0)e(x+j,y+Y,4,5,M)}},
 lamps=(...xs)=>xs.forEach((x,j)=>hang(x,73+j%2*18,seedColor())),
 seedColor=()=>[T,M,V,Z,W][v%5],
 cart=(x,y,a,b)=>{for(let X of [x+23,x+136]){beam(X,y-122,7,105,W);wheel(X,y,19,A,O)}desk(x,y-10,164,39,a,1);awning(x-7,y-151,180,b)},
 bookshelf=(x,y,w,h)=>rack(x,y,w,h,Math.floor(h/31),W,books),
 timber=(x,y,w,h)=>{woodgrain(x,y,w,h,A);beam(x,y,w,6,W);beam(x,y+h-5,w,5,W);for(let j=9;j<h-4;j+=11)r(x,y+j,w,1,W)},
 sail=(x,y,s=1)=>{beam(x-3,y-125*s,6,125*s,O);q(U,[x-5,y-119*s],[x-9,y-10*s],[x-116*s,y-9*s]);q(C,[x+6,y-99*s],[x+10,y-10*s],[x+83*s,y-15*s]);q(M,[x,y-125*s],[x+40,y-117*s],[x,y-108*s]);for(let j=0;j<3;j++)l(x-10-j*13,y-106*s+j*13,x-10-j*29,y-11*s,B)},
 rods=(x,y,n)=>{
  beam(x-8,y-54,n*19+3,7,O);
  for(let j=0;j<n;j++){let X=x+j*19,h=87+j%3*8;
   Waterfront.displayRod(p,X,y-9,h,(j+3)%8);l(X+9,y-8-h,X+14,y-44,C);
   e(X+14,y-48,3,6,I);e(X+14,y-49,2,4,j%2?M:T);r(X+12,y-48,4,2,U)
  }
  beam(x-10,y,n*19+10,8,A);beam(x-10,y-13,n*19+10,5,A)
 },
 jars=(x,y,n)=>{for(let j=0;j<n;j++)jar(x+j*23,y,[M,B,T,V,L][j%5])};
 switch(v){
 case 0: // Mia. Alpine tackle lodge, glowing bait wall, lake through a circular opening.
 wall('#38716e',1);floor(213,'#b6764a');frame(O);ring(320,125,79,I,A,6);ring(320,125,69,B,Z);
 brassView(p);
 box(25,61,198,102,W);beam(21,56,205,8,B);box(31,67,186,90,Z,B);fish(134,109,99,H);for(let j=0;j<8;j++){r(50+j*21,142,2,8,B);e(50+j*21,142,4,5,j%2?M:Y)}
 rack(434,53,169,85,3,O,bottles);rods(419,212,10);barrel(49,223);plant(244,221,.77);rug(318,246,89,T);net(185,43,99,37);lamps(91,405);
 front.desk(78,232,143,44,T,1);front.jar(97,182,B);front.jar(197,182,M);break;
 case 1: // Victor. Quayside auction with suspended scale and ice beds.
 view(0,0,640,207);floor(202,'#6897a1',1,'#94bac1');rail(156,D);
 for(let x of [4,188,436,618])beam(x,0,16,219,D);awning(0,27,640,T);flags(173,52,302,[M,U,D],25);
 for(let j=0;j<3;j++){let x=55+j*53;l(x,59,x,93+j*12,O);fish(x,105+j*12,33,[T,M,'#5285a8'][j])}
 for(let j=0;j<2;j++){let x=30+j*171,Y=185+j*22;desk(x,Y+36,167,35,D,2);q(Z,[x,Y],[x+13,Y-30],[x+154,Y-30],[x+167,Y]);for(let k=0;k<100;k++)r(x+14+rand()*137,Y-27+rand()*26,4,3,k%2?U:'#9ee6e9');for(let k=0;k<3;k++)fish(x+39+k*46,Y-13,34,[M,T,'#4784a9'][k])}
 beam(535,64,4,39,I);ring(536,116,25,O,U);brass(p,536,116,19,O);l(536,116,524,106,M);e(536,116,3,3,O);for(let d of [-1,1])l(536,138,536+d*35,164,I);beam(498,163,76,7,D);board(379,93,63,77);barrel(604,235);net(222,57,147,45);front.desk(427,233,129,41,Z,1);front.fish(528,179,24,P);break;
 case 2: // Nora. A scalloped fitting stage, velvet drapes and brass mirrors.
 wall('#d89193',3);floor(213,'#ffcf9d',1,'#df9984');
 fitting(p);
 rug(185,242,162,'#af3f65');beam(391,57,8,158,O);beam(405,73,215,9,B);
 railWear(p);
 lamps(359,559);plant(375,229,1.36,P);front.desk(462,235,141,51,V);front.pot(580,179,T,.64);break;
 case 3: // Hugo's drydock
 wall('#355164',2);view(196,35,440,153);floor(209,'#957356',3);
 for(let X of [12,173,614]){beam(X,0,18,224,Z);for(let j=0;j<8;j++)r(X+6,43+j*22,4,5,B)}
 beam(0,35,640,22,Z);for(let j=0;j<15;j++)q(j%2?Y:O,[j*44,39],[j*44+22,39],[j*44+11,51],[j*44-11,51]);
 gear(34,80,120,102);barrel(178,226);beam(258,192,16,41,W);beam(489,191,16,38,W);
 for(let X of [281,504]){for(let k=0;k<16;k++)ring(X,55+k*6,4,Z,B,2);bar(X,142,X-27,178,4,I)}
 dryDock(p);ladder(522,236,110,B);hang(107,61,M);front.desk(32,231,119,47,D,1);front.jar(53,179,M);break;
 case 4: // Tim's showroom
 wall('#9eb089',3);floor(213,'#b37248');window(237,58,131,122,1);curtain(233,53,141,130,T);
 beam(0,40,640,14,O);bookshelf(512,49,108,161);obj(18,112,215,1.4);obj(9,110,104,1.18);obj(0,304,222,1.31);obj(19,204,223,1.16);
 rug(270,242,188,M);front.table(210,249,92);front.cup(241,207);plant(39,224,1.3);hang(405,95);glow(111,178,59);
 front.desk(394,231,102,44,W);front.pot(472,183,V,.63);break;
 case 5: // Rosa's oven 
 wall('#be6344',2);floor(214,'#cf7653',2,'#fcba78');frame(W);oven(144,210,'#8c3d39');timber(18,211,224,19);
 board(251,63,94,109);rack(464,58,157,151,4,W,(x,y,w,j)=>{for(let k=x+16;k<x+w;k+=32)j%2?bread(k,y):pie(k,y,j===2?M:A)});
 for(let i=0;i<3;i++)barrel(292+i*30,227-i%2*17);hang(339,65);hang(440,82);flags(32,34,257,[U,M,C]);
 front.desk(357,231,123,47,M);front.desk(486,234,120,60,W,2);for(let i=0;i<3;i++)front.pie(505+i*38,168,[V,M,B][i]);front.bread(376,179);break;
 case 6: // Otto's cat terrace under a wisteria tree
 view(0,0,640,210,1);floor(206,'#ad6852',3);rail(162,W);bar(60,221,82,64,32,W);bar(76,96,203,34,21,W);bar(72,118,9,77,19,W);
 bar(62,221,83,64,14,A);bar(58,219,76,85,6,B);
 for(let k=0;k<19;k++){
  let X=k*21,Y=10+Math.round(Math.sin(k*.65)*16);
  Harbour.leaves(p,X,Y,37,'summer',k);
  if(k%2===0)vine(X,Y+19,28+rand()*47,'#79457a')
 }
 for(let k=0;k<82;k++){
  let x=rand()*381,y=32+Math.sin(x*.064)*17;
  for(let j=0;j<4;j++){e(x+j%2*3,y+j*4,4-j*.5,4,j%2?'#a772b9':'#725486');r(x-1,y+j*4-2,2,2,'#ffcadf')}
 }
 beam(464,49,16,173,O);beam(614,49,16,173,O);awning(436,42,200,M);flags(272,52,237);
 for(let x of [161,364]){stool(x-48,226,T);stool(x+48,229,T);table(x-39,223,78,W);cup(x+18,181);pot(x-12,181,T,.61);mist(x+18,170)}
 rug(174,253,122,M);plant(42,227,1.3);front.desk(496,232,114,46,W,1);front.cup(584,181);mist(584,164);break;
 case 7: // greengrocer under a canvas market tent
 view(0,0,640,205,2);floor(205,'#b18b5a',2,'#d0ac71');for(let X of [37,228,404,591])beam(X,0,13,218,W);awning(0,29,640,L);flags(118,53,400,[M,B,T],24);
 for(let side of [0,1])for(let k=0;k<3;k++)for(let j=0;j<2;j++){
 let X=21+side*401+j*98,Y=111+k*42;
 box(X,Y-11,92,45,O,I);for(let m=0;m<29;m++){
 let x=X+11+rand()*71,y=Y-5+rand()*21;let c=['#ee4540','#97bd4f','#8e469a','#ff8b34','#ffc442','#458853'][(k*2+j+side*3)%6];
 e(x,y,6,6,dark(c,.33));e(x,y-2,5,5,c);r(x-2,y-4,3,2,C);l(x,y-5,x+3,y-8,N)}
 beam(X-2,Y+16,96,16,A);r(X+36,Y+19,20,9,C);r(X+42,Y+22,9,2,W)}
 for(let X of [41,569])plant(X,236,1.28,Y);front.desk(251,227,138,47,L,1);front.jar(271,175,M);front.jar(364,175,A);hang(229,70,L);break;
 case 8: // vaulted dairy with copper kettle & butter churn
 wall('#c3d6bb',2);floor(206,'#709c95',1,'#b3cdad');for(let X of [18,229,458,613])beam(X,0,13,214,D);
 window(49,66,147,108,2,D);beam(0,39,640,14,D);
 for(let j=0;j<3;j++){let x=472,y=91+j*54;beam(x,y,136,8,W);for(let k=0;k<3;k++){let X=x+22+k*42;box(X-19,y-21,38,21,B,W);e(X,y-20,19,6,Y);for(let m=0;m<5;m++)e(X-12+m*6,y-6-j-m%2*6,2,2,A)}}
 beam(285,0,9,213,W);beam(277,64,161,10,W);for(let X of [311,399]){l(X,72,X,146,I);e(X,145,5,6,Z)}
 e(355,155,76,65,O);e(355,154,73,62,'#bb6648');e(335,162,37,44,A);e(355,145,77,16,B);e(355,145,69,12,U);mist(341,123);mist(370,128);
 for(let x of [237,430,559]){pot(x,235,'#9eb9c2',1.3);r(x-11,211,22,6,D)}
 front.desk(74,232,134,48,D);for(let k=0;k<3;k++)front.jar(97+k*16,179,U,.85);hang(258,95);break;
 case 9: // pie café in an old railway carriage
 wall('#7f3b40',4);floor(215,'#9a4835',1,'#edad76');
 for(let j=0;j<5;j++){let X=10+126*j;box(X,56,116,118,Z,B,4);view(X+7,62,102,106,2);r(X+7,89,102,6,B);beam(X-5,47,127,12,O);beam(X,165,116,9,A)}
 for(let j=0;j<3;j++){let X=321+j*104;box(X,155,101,63,M,O);for(let k=0;k<6;k++)beam(X+3+k*16,158,15,36,'#ab404f');beam(X,193,102,14,M);table(X+12,227,76,O);cup(X+26,184);pie(X+65,184,M);mist(X+26,170)}
 board(24,79,107,93);for(let X of [151,373,578])hang(X,79,W);
 front.desk(160,229,140,47,T,1);front.pie(182,177,M);front.cup(279,176);plant(74,223,1.3,C);rug(133,249,94,T);break;
 case 10: // cottage clockmaker showroom
 wall('#718886',3);floor(213,'#996543');frame(W);
 for(let X of [53,168]){box(X,92,69,126,W);box(X+8,104,53,107,O,B);beam(X-6,206,81,13,W);ring(X+34,106,39,O,B);ring(X+34,106,31,W,C);
 for(let j=0;j<12;j++)r(X+33+24*Math.cos(.524*j),105+24*Math.sin(.524*j),3,3,O);
 l(X+34,106,X+46,96,O);l(X+34,106,X+22,89,O);fx.push(['clock',X+34,144])}
 window(289,64,141,97,2,W);curtain(284,62,149,104,M);obj(5,354,224,1.25);obj(20,383,150,.84);rug(362,246,144,V);obj(1,254,229,1.2);
 for(let j=0;j<3;j++){obj(9,490+j*46,94+j%2*12,.97)}
 front.desk(480,226,116,43,W);front.jar(568,178,T);hang(262,73,M);break;
 case 11: // loom with striped woven tapestry
 wall('#e0a971',1);floor(217,'#945f48');frame(O);window(38,66,128,101,2);
 for(let j=0;j<2;j++){let X=193+j*125;beam(X,38,120,12,W);r(X+8,50,104,147,j?D:V);
 for(let k=0;k<9;k++){let y=51+15*k;for(let x=0;x<8;x++){let d=X+14+x*13;q((k+x)%2?B:P,[d,y],[d+6,y+6],[d,y+12],[d-6,y+6])}}
 for(let x=0;x<25;x++)r(X+10+4*x,187,2,12+x%2*3,C)}
 for(let X of [455,585])beam(X,56,15,170,W);for(let y of [66,111,193])beam(443,y,170,14,A);
 for(let x=471;x<581;x+=4)r(x,76,2,117,C);
 for(let j=0;j<8;j++)r(470,140+j*6,115,6,[M,B,V,P][j%4]);
 rug(316,241,144,D);dress(407,220,M,C,1);dress(242,222,T,Y);lamps(33,438);
 front.desk(30,235,123,45,V);front.jar(54,185,B);break;
 case 12: // mezzanine reading nook
 wall('#2f4652',3);floor(219,'#754342');bookshelf(0,36,231,185);bookshelf(397,42,234,171);
 window(254,54,122,126,1);curtain(249,53,131,131,'#893d46');beam(0,41,640,14,W);ladder(101,231,167,A);
 obj(1,280,229,1.3);obj(19,348,223,1.4);glow(348,143,72);rug(303,247,122,'#a54749');
 for(let j=0;j<11;j++)beam(366+j%3*4,214-j*6,45-j%4,7,[T,M,B][j%3]);
 front.desk(428,234,140,48,W);front.books(514,180,43,1);plant(596,225,1.12);hang(242,83);break;
 case 13: // grist mill, three interlocking wheels & canvas sacks 
 wall('#be804d',4);floor(219,'#b97b42',3);
 for(let j=0;j<3;j++){let X=26+j*258;beam(X,31,16,191,W);bar(X,126,X+88,41,13,W)}beam(0,41,640,14,O);
 window(319,70,95,95,2);box(41,61,205,150,O);fan(120,139,70);fan(218,97,34);fan(216,174,36);
 q(O,[447,58],[600,58],[543,156],[493,156]);q(B,[459,66],[588,66],[537,149],[500,149]);for(let j=0;j<3;j++)beam(445+j*17,58+j*29,158-j*34,8,W);
 beam(505,145,23,48,W);beam(457,185,144,19,O);
 for(let X of [57,254,463,518,572]){
 e(X,199,28,32,O);e(X,198,25,30,'#e4b371');e(X-4,187,18,14,C);beam(X-13,166,25,6,W);r(X-19,201,38,12,M);stamp(p,'farm_sprout',X,207)}
 hang(282,74);front.desk(300,234,134,42,W,1);front.jar(328,186,C);break;
 case 14: // glasshouse
 view(0,0,640,211,2);floor(207,'#d89362',2,'#ffd8a5');
 for(let x=0;x<640;x+=80){beam(x,0,7,214,T);bar(x,78,x+80,33,6,T);bar(x+12,136,x+67,90,3,U)}
 beam(0,75,640,8,D);
 for(let j=0;j<14;j++){let X=9+j*48;vine(X,0,68+rand()*58);if(j%2===0){l(X,20,X,139,O);plant(X,141,1.03,[M,P,V,Y][j/2%4])}}
 for(let j=0;j<3;j++){let x=362+j*55,y=164+j*33;timber(x,y,245-j*55,30);for(let k=x+20;k<601;k+=40)plant(k,y,.92,[M,P,V,Y,U][Math.floor(rand()*5)])}
 plant(38,227,2);plant(102,228,1.55,V);plant(338,228,1.1,P);front.desk(170,237,131,41,T,1);front.plant(274,192,.79,Y);break;
 case 15: // tailor's bleached linen room and mechanical sewing machine
 wall('#b98181',3);floor(211,'#d59e75');frame('#713a4e');window(208,56,153,135);curtain(204,49,162,149,V);
 for(let j=0;j<3;j++){let X=32+j*49;beam(X,57,47,153,W);for(let n=0;n<9;n++){let a=[P,H,T,M,V,C][(n+j)%6];beam(X+3,68+15*n,41,15,a);e(X+35,74+n*15,7,7,B);e(X+35,74+n*15,3,3,O)}}
 dress(300,215,P,C,1);dress(234,220,D,B);rug(281,239,109,V);
 box(390,54,204,94,O,B);for(let y of [91,133]){beam(395,y,195,7,A);jars(411,y-2,8)}
 table(506,227,108);beam(520,178,76,8,Z);box(556,139,22,43,Z);beam(522,137,59,16,Z);r(524,145,8,18,Z);r(527,163,1,15,O);fan(577,151,20);front.desk(380,229,121,43,V);front.jar(399,181,P);hang(193,79);break;
 case 16: // timber workshop, tools, sawbench, lumber
 wall('#84533f',1);floor(212,'#b48754',3);window(41,60,159,116,2);beam(0,41,640,13,O);
 gear(293,57,199,101);for(let j=0;j<6;j++){let x=498+j*23;bar(x,214,x-24,69-j%3*11,21,O);bar(x,214,x-24,69-j%3*11,17,[A,B,W][j%3])}
 for(let j=0;j<4;j++){let y=186+12*j;timber(31,y,143,13);ring(32,y+4,10,O,B);ring(32,y+4,6,W,B,1)}
 table(349,226,153);fan(417,172,32);beam(342,181,173,7,A);obj(1,563,225,1.1);front.desk(202,232,119,39,W,1);front.jar(296,188,L);hang(219,77);
 for(let j=0;j<65;j++)r(312+rand()*211,220+rand()*27,4,2,B);break;
 case 17: // sailmaker at the slipway
 view(0,0,640,249);floor(237,'#a2725d',3);sail(271,184,1.16);
 q(Z,[55,175],[314,174],[432,149],[387,217],[110,217]);q(H,[71,180],[315,180],[418,158],[381,208],[117,208]);beam(91,178,211,6,U);for(let x=125;x<386;x+=34)ring(x,194,7,Y,Z,2);
 for(let j=0;j<2;j++){let X=12+j*585;beam(X,0,28,250,O);for(let i=0;i<5;i++)beam(X-3,163+i*6,34,7,B)}
 beam(0,36,640,13,W);net(402,46,150,71);flags(12,43,268,[D,C,M],17);barrel(49,221);barrel(424,219);hang(570,67);
 front.desk(463,241,111,43,D);front.jar(552,193,M);break;
 case 18: // underground bait laboratory
 wall('#214552',2);floor(212,'#456467',2,'#577a76');rack(14,45,156,94,3,T,bottles);
 for(let j=0;j<3;j++){
 let x=190+j*140;beam(x+48,0,14,88,A);box(x,66,114,145,Z,B);grad(x+8,76,98,128,[H,P,'#929ce3'][j],D);
 for(let k=0;k<5;k++)seagrass(p,x+19+k*17,205,16+k*5,L);r(x+11,79,4,96,C);beam(x-4,60,122,16,T);beam(x-4,197,122,15,T);
 fx.push(['glint',x+22,81,77,96]);fx.push(['swim',x+56,128,4+j*5]);glow(x+54,100,58,['#44ffb5','#f89d60','#8899fe'][j])}
 front.desk(33,237,116,45,T,2);front.jar(131,187,H);front.jar(51,187,M);barrel(608,237);break;
 case 19: // pottery kiln and cobalt glazed urns
 wall('#e0aa77',2);floor(209,'#be6a43',2,'#e89266');oven(125,209,'#97483b');
 beam(0,40,640,14,D);rack(430,53,189,155,3,D,(x,y,w,j)=>{for(let k=0;k<5;k++)pot(x+16+34*k,y,[D,B,H,U,M][(k+j)%5],.68+rand()*.34)});
 window(263,72,121,94,1);beam(233,180,62,49,W);e(264,183,44,9,O);e(264,179,40,7,A);pot(264,176,'#dc613e',1.5);
 for(let X of [42,572,520])pot(X,235,D,1.45);front.desk(328,232,109,46,T,2);front.pot(348,180,U,.73);hang(420,80);break;
 case 20: // bonsai garden with bamboo water spout 
 view(0,0,640,209,2);floor(218,'#b28c64',3);
 for(let x=0;x<121;x+=19){beam(x,0,11,217,N);for(let j=0;j<7;j++)beam(x-1,34*j+x%15,13,5,L)}
 for(let j=0;j<3;j++){let x=285+j*132,y=156+j%2*17;
  table(x-42,222,87,W);pot(x,185,T,.84);bar(x,162,x+18,128,12,O);bar(x+18,130,x-5,99,9,W);
  for(let m=0;m<10;m++){let X=x+Math.sin(m*3)*35,Y=y-50+Math.cos(m*5)*25;e(X,Y,16,10,N);e(X,Y-5,14,8,j===1?'#e998a4':L);if(m%2===1)bloom(p,X,Y-8,j===1?U:M)}
 }
 e(191,210,58,19,O);e(191,206,55,16,H);bar(142,99,199,126,14,N);bar(142,99,199,126,10,L);r(197,127,7,78,'#8cded6');fx.push(['water',197,129,7,74]);
 front.desk(46,236,110,42,W,1);front.plant(74,189,.69,P);plant(600,237,1.44,M);vine(342,0,88);vine(610,0,119);break;
 case 21: // tea salon, low cushions and tiled stove 
 wall('#3a6d66',3);floor(214,'#ae6845');window(369,56,186,117,1);curtain(363,50,197,136,M);
 rack(30,62,159,133,3,W,(x,y,w,j)=>{for(let k=0;k<4;k++)pot(x+18+k*35,y,k%2?C:M,.84)});
 frame(W);rug(448,224,157,M);rug(147,255,108,D);
 for(let X of [382,483]){table(X,225,83,W);cup(X+14,182);pot(X+41,183,M,.61);cup(X+67,182);mist(X+41,156);e(X+39,231,32,8,O);e(X+39,228,30,7,V)}
 pot(104,220,A,1.39);plant(596,221,1.37,P);
 for(let X of [75,212,341,457,574]){r(X,0,2,78,I);lantern(p,X,71,X%3?M:T);glow(X,83)}
 front.desk(225,235,105,43,W);front.cup(249,186);mist(250,167);break;
 case 22: // antiquarian bookshop in a docked barge
 wall('#4d3843',4);floor(215,'#81503b');bookshelf(8,36,110,182);bookshelf(207,42,139,171);bookshelf(550,33,83,188);
 ring(451,122,83,I,B);ring(451,122,76,W,'#d6b377');
 for(let j=0;j<19;j++){let x=451+rand()*71-32,y=122+rand()*67-33;e(x,y,10+rand()*17,14,rand()>.5?L:N)}
 for(let j=-3;j<=3;j++){r(385,122+j*8,132,1,A);r(451+j*13,68,1,112,B)}
 stamp(p,'cp',452,120);beam(366,197,167,9,B);bar(450,168,462,202,8,W);
 ladder(232,222,163,B);obj(20,395,205,1.12);obj(23,537,229,1.15);
 for(let k=0;k<6;k++)beam(290+k%3*5,215-k*8,71,8,[M,T,B][k%3]);hang(169,90);rug(221,242,113,D);
 front.desk(104,237,112,45,W);front.books(114,187,29,1);break;
 case 23: // sea glass cave, gradients and crystalline columns
 grad(0,0,640,243,'#173467','#72ebcf');floor(209,'#457d86',2,'#61979d');
 for(let j=0;j<29;j++){let x=j*24,y=34+rand()*58;e(x,27,29,y*.7,Z);q(D,[x-12,38],[x+16,38],[x+8,y+45])}
 for(let j=0;j<15;j++){let x=j<9?350+rand()*250:rand()*83,y=216,h=40+rand()*91;let c=[H,'#71bceb','#c687dd',U][j%4];
 q(I,[x-27,y],[x-17,y-h],[x+7,y-h-30],[x+24,y-h],[x+21,y]);
 q(c,[x-24,y-3],[x-15,y-h],[x+6,y-h-26],[x+21,y-h],[x+18,y-3]);
 q(dark(c,.28),[x+4,y-3],[x+6,y-h-26],[x+21,y-h],[x+18,y-3]);l(x-12,y-h,x-21,y-12,U)}
 for(let x of [205,247,287,326]){r(x,0,1,135,C);pot(x,137+x%28,x%2?H:V,.82);glow(x,114,42,'#75eaff')}
 for(let j=0;j<16;j++)e(318+j*19,218,13,6,j%2?Z:D);
 fx.push(['glint',20,54,571,150]);front.desk(61,237,137,43,T,2);front.pot(174,190,P,.7);break;
 case 24: // lavender drying loft
 view(0,0,640,205,1);for(let j=0;j<9;j++)for(let k=0;k<80;k++){let x=k*8,y=139+j*8+Math.sin(x*.02)*6;r(x,y,8,6,j%2?'#855889':'#bc77cc');r(x+2,y-5,2,8,'#ebb5e9')}
 floor(209,'#b87958');for(let x of [17,174,436,607])beam(x,0,13,222,W);beam(0,39,640,12,O);
 for(let j=0;j<22;j++){let x=14+29*j,Y=63+16*Math.sin(j);r(x,49,2,14,L);for(let k=-3;k<4;k++){bar(x,55,x+k*3,Y+19,2,N);e(x+k*3,Y+23+k%2*6,3,11,k%2?'#c68bcc':'#815192')}r(x-6,65,13,4,Y%2?B:C)}
 cart(224,221,V,'#a86fb1');jars(244,165,6);for(let x of [56,117,424]){barrel(x,225);plant(x,186,1.03,V)}
 front.desk(473,234,112,44,V,1);front.jar(498,185,V);hang(188,107);break;
 case 25: // open reef hideout
 view(0,0,640,217);floor(218,'#bd8754',3);rail(176,O);
 for(let x of [30,240,395,592])beam(x,40,13,191,W);for(let j=0;j<90;j++){let x=7*j;q(j%2?A:B,[x-8,36],[x+21,36],[x+11,66+rand()*23])}
 for(let x of [8,57,510,582,625])coral(p,x,233,32+rand()*13,M);box(82,80,132,117,D,O);fish(150,144,78,'#eb8050');net(393,64,143,77);rods(433,214,5);barrel(213,225);barrel(548,228);hang(240,92,M);hang(400,104,T);
 front.desk(260,224,136,44,'#bb5240',1);front.jar(277,175,T);break;
 case 26: // snow cave and transparent ice blocks
 grad(0,0,640,248,'#2d4a81','#91cee8');floor(219,'#9ebbd8',2,'#b2dbe4');
 for(let j=0;j<5;j++)for(let x=j%2*40-45;x<640;x+=84)box(x,23+j*40,84,40,mix('#4b80b0','#a9d5ec',j*.22+rand()*.1),'#36618d');
 window(292,69,130,108,3,D);for(let x=0;x<640;x+=12){let h=50+rand()*42;q('#cbefff',[x-5,35],[x+15,35],[x,h]);l(x,41,x,h,U)}
 for(let j=0;j<3;j++){let x=25+j*84;box(x,113+j%2*30,78,111,'#70bed8',U);fish(x+41,174+j%2*19,50,'#3878a2');bar(x+5,187,x+65,130,5,'#beebfa');bar(x+12,199,x+67,147,2,U)}
 pine(p,596,230,121,T,Z,true);barrel(333,228);hang(440,90,D);fx.push(['glint',20,60,593,156]);
 front.desk(412,237,152,46,D,2);front.fish(532,174,25,P);break;
 case 27: // planetarium
 grad(0,0,640,220,'#171439','#624f96');floor(215,'#333251',2,'#624e71');
 for(let j=0;j<122;j++){let x=rand()*640,y=rand()*216;if(j%7)r(x,y,2,2,C);else shine(x,y)}
 for(let j=1;j<=3;j++)for(let x=0;x<640;x++){
 let d=(x-320)/(314-38*j);if(Math.abs(d)<=1){let y=205-(185-41*j)*Math.sqrt(1-d*d);r(x,y,1,3,j===2?B:V)}}
 for(let x of [4,595]){beam(x,0,41,233,Z);for(let y of [58,177,211])beam(x-4,y,48,10,B)}
 ring(117,119,43,B,'#3e3774');stamp(p,'star',117,120);for(let j=0;j<8;j++){let a=j*.785;l(117,119,117+36*Math.cos(a),119+36*Math.sin(a),B)}
 for(let X of [318,410,485])bar(409,139,X,227,11,A);
 bar(291,175,532,70,36,I);bar(291,175,532,70,30,B);bar(304,169,521,75,23,V);bar(313,161,509,76,4,P);
 for(let j=0;j<4;j++)bar(344+j*48,130-j*21,362+j*48,168-j*21,9,B);
 e(530,70,16,24,Y);e(533,70,12,19,D);e(535,64,6,10,H);ring(410,138,21,O,B);stamp(p,'cp',410,137);
 fx.push(['glint',33,48,558,135]);rug(395,245,164,V);bookshelf(35,160,95,63);front.desk(144,235,111,47,'#433064');front.pot(164,183,V,.61);break;
 default:wall(T);floor(213,W);
 }
 solids(p,v);finishShop(p,f,v);
 return {cap:rafters(v).canvas(),back:p.canvas(),top:f.canvas(),props,fx,rim:apron(v)}
}

function interior(sc,g){
 g.imageSmoothingEnabled=false;let v=sc.v,layout=plan[v],n=stills.get(v),tm=t();
 if(!n){n=construct(v);if(stills.size>=7)stills.delete(stills.keys().next().value);stills.set(v,n)}
 g.drawImage(n.cap,0,0);g.save();g.translate(0,inset);paintSet(g,n);
 const [X,Y]=layout;
 actor(g,sc.q.npc?.look||residents[0].look,X,Y-23,sc.x<X);
 g.drawImage(n.top,0,0);
 for(let [type,x,y,s,c] of n.fx){
  g.save();
  if(type==='glow'){g.globalCompositeOperation='lighter';g.globalAlpha=.36+Math.sin(tm*5+x)*.04;g.drawImage(FarmArt.glow(s,c),x-s,y-s)}
  if(type==='mist'||type==='embers')for(let j=0;j<18;j++){
   let k=(tm*.72+j/18)%1;g.globalAlpha=.8*(1-k);g.fillStyle=type==='mist'?cream:gold;
   g.fillRect(Math.round(x+Math.cos(k*8+tm)*(k+1)*3+(type==='mist'?0:Math.sin(j*7)*31)),Math.round(y-k*(type==='mist'?31:58)),2+j%3,3)}
  if(type==='fan'){
   let tick=Math.round(tm*9)%30;
   let pic=cache('gear'+s+tick,()=>{let p=new PB(s*2+6,s*2+6),a=studio(p,3);a.wheel(s+3,s+3,s,a.A,a.O,tick*Math.PI/180);return p});
   g.drawImage(pic,x-s-3,y-s-3)
  }
  if(type==='glint'){g.fillStyle='#fffbe4';for(let j=0;j<33;j++){let X=x+j*71%s,Y=y+j*53%c,k=Math.round(Math.max(0,Math.sin(tm*2+j))*4);g.fillRect(X-k,Y,2*k,1);g.fillRect(X,Y-k,1,k*2)}}
  if(type==='clock'){let X=x+Math.round(12*Math.sin(tm*3));g.fillStyle=gold;g.fillRect(X-4,y+41,9,11);pxLine(g,x,y,X,y+45,gold)}
  if(type==='swim'){let pic=fishSprite('cp_f'+s);g.drawImage(pic,Math.round(x-30+Math.sin(tm+s)*14),Math.round(y+Math.cos(tm*1.5+s)*15),60,28)}
  if(type==='water'){for(let j=0;j<15;j++){let X=x+(j*19)%s,Y=y+Math.floor((tm*66+j*19)%c);g.fillStyle='#d8fcf5be';g.fillRect(X,Y,2,8)}}
  g.restore()
 }
 g.restore();
 let x=Math.round(sc.x),y=Math.round(sc.y);
 follow(g,x,y,sc.dir,sc.walk,1.5);g.fillStyle='#33193962';g.fillRect(x-14,y-2,28,5);actor(g,S.player,x,y,sc.dir<0,sc.walk?'walk'+Math.floor(tm*9)%4:idle());
 g.drawImage(n.rim,0,228);
 if(typeof sealArt==='function')sealArt(sc,g,tm)
}

function paintSet(g,n){
 g.drawImage(n.back,0,0);
 for(let [id,x,y,s] of n.props){let w=Math.round(fw[id]*s),h=Math.round(fh[id]*s);g.drawImage(item(id),Math.round(x-w/2),y-h,w,h)}
}

// Neighbourhoods and landings. Shops and NPCs share one routing table for the street and the atlas.
const shopLabels='Deniz camı/Lavanta evi/Resif avı/Buz tüccarı/Yıldız evi/Terzi/Marangoz/Tersane/Yemci/Seramikçi/Çiçekçi/Çay evi/Sahaf|Sea glass/Lavender/Reef rods/Ice trade/Star house/Tailor/Carpenter/Shipwright/Bait shop/Pottery/Florist/Tea room/Bookshop|Cristal/Lavanda/Cañas/Hielo/Estrellas/Sastre/Ebanista/Astillero/Cebos/Cerámica/Flores/Tetería/Libros|Seeglas/Lavendel/Riff/Eishaus/Sterne/Schneider/Tischler/Werft/Köder/Keramik/Blumen/Tee/Bücher|Verre/Lavande/Récif/Glace/Étoiles/Tailleur/Menuisier/Chantier/Appâts/Poterie/Fleurs/Thé/Livres|Vidro/Lavanda/Recife/Gelo/Estrelas/Alfaiate/Marceneiro/Estaleiro/Iscas/Cerâmica/Flores/Chá/Livros';
const shops=['craft','flowers','gear','trade','star','style','furniture','dock','bait','pottery','garden','tea','library'];
const residents=['Mira','Alya','Rafi','Ivar','Nova','Lina','Theo','Vera','Nuri','Maya','Dora','Sami','Ada'].map((name,i)=>({name,look:{name,portRole:['mert','selin','zeynep','nihat','efe','bahar','kerem','selcuk','halil','fatma','elif','ali','hasan'][i],skin:(2*i+Math.floor(i/3))%6,body:i%2,hair:[8,11,10,6,9,7,1,4,2,5,3,0,9][i],hairColor:[3,4,1,6,7,2,0,3,5,0,4,2,7][i],hat:['none','none','hasir','bere','none','cicek_taci','kasket','kaptan','hasir','none','none','denizci_bere','none'][i],outfit:'cp'+(i*3%8),beard:i===3||i===6,mustache:i===11}}));
const bellName=()=>tr('Rüzgâr çanları|Wind chimes|Campanas|Windspiel|Carillon|Sinos'), dockName=()=>tr('Seferler|Voyages|Viajes|Reisen|Voyages|Viagens');
function points(i){
 let ids=i===5?[5,6,7,8]:i===6?[9,10,11,12]:[i];
 let pts=[{id:'return',name:i<5?dockName():L(11),icon:'anchor'}];
 for(let j of ids)pts.push({id:shops[j],shop:j,name:pick(shopLabels,j),icon:['cp_shell','decor_cicek','cast','market','star','wardrobe','homegoods','yard','bait_krill','decor','farm_sprout','teahouse','book'][j],npc:residents[j]});
 if(i<5)pts.push({id:'bell',icon:'decor_ruzgar_cani',name:bellName()},{id:'fish',icon:'cast',name:L(13)},{id:'loot',icon:'cp_shell',name:shellLabel()});
 return pts.map((a,k)=>({...a,x:136+k*262,k}))
}
const floor=()=>Math.round(Math.min(267,V5.view.y1-59)),walk=d=>`<button class="btn mv walk" data-hold="${d}">${img(d<0?'left':'right',2)}</button>`;
function controls(sc,mid,right,left){
 UI.bottom.innerHTML=`<div class="bl">${left??walk(-1)+walk(1)}</div><div class="bc">${mid}</div><div class="br">${right}</div>`;UI.bindHolds(sc)
}
const leave=()=>button('leave',img('exit',2)+' '+L(6)),atlasBtn=()=>button('atlas',img('cp',2)+' '+L(0),'','g'),goLand=(i,k=1)=>go('Isles',{i,k});
function heading(s){UI.sceneui.innerHTML='<div class="cpLoc">'+esc(s)+'</div>'}
const street=Game.scenes.Isles={
 enter({i,k}){
  this.i=i;this.pts=points(i);this.x=this.pts[k].x;this.dir=1;this.move=0;this.target=null;this.near=this.pts[k];this.cam=clamp(this.x-310,0,700);
  D().visited[i]=1;Save.soon();Sound.setScene('town','sunny');this.bar();
  if(i<5&&!D().bells[i]&&k!==2){
   const guide=D().quests[i]?bellName()+' · '+sequences[i]:found(i)?residents[i].name+' · '+L(14):'→  '+L(13)+'  ·  0/1';
   UI.toastNow(guide,'info',D().quests[i]?'decor_ruzgar_cani':found(i)?'book':'fishI')
  }
 },
 bar(){heading(island(this.i));controls(this,this.near?button('act',img(this.near.icon,2)+esc(this.near.name),'','g big'):'',atlasBtn()+leave())},
 input(d){this.move=d;if(d)this.target=null},
 tap(x){let wx=this.cam+x;let o=this.pts.find(q=>Math.abs(q.x-wx)<92);this.target=o||{x:clamp(wx,32,1308)};this.move=0},
 interact(){
 let q=this.near;if(!q)return;this.target=null;this.move=0;let i=this.i;
 if(q.id==='return')return i<5?open('atlas'):this.leave();
 if(q.id==='fish')return go('FarmLake',{cp:i,spot:0});
 if(q.id==='bell')return openBell(i);
 if(q.id==='loot'){if(D().loot[i]===S.day)return warn(tr('Yarın yeni sedefler gelir.|More nacre tomorrow. |Más mañana.|Morgen wieder.|Demain.|Amanhã.'));purchase(0,()=>{D().loot[i]=S.day;D().shells+=3});return UI.toastNow('+3 '+shellLabel(),'good','cp_shell')}
 go('ShopRoom',{q,from:'Isles',i})
 },
 leave(){if(this.i===6)go('FarmTown',{at:'flowers'});else go('Town',{at:this.i===5?'shop':'harbor'})},
 update(dt){
 if(UI.modalOpen()||Game.photo)return;let d=this.target?this.target.x-this.x:0;this.walk=!!(this.move||d);
 if(this.walk){this.dir=this.move||Math.sign(d);this.x=clamp(this.x+this.dir*(this.move?dt*159:Math.min(Math.abs(d),dt*246)),32,1308)}
 this.cam=Math.round(clamp(this.x-310,0,700));
 const near=this.pts.find(q=>Math.abs(this.x-q.x)<72);if(near!==this.near){this.near=near;this.bar()}
 if(this.target&&Math.abs(this.target.x-this.x)<1){let o=this.target;this.target=null;if(o.id)this.interact()}
 },
 render(g){
 let i=this.i,cam=this.cam,y=floor(),dp=RT.light(),time=t(),c=paintSets[i];
 view(i,g,cam,y-26);
 const deck=cache('deck'+i,()=>{let p=new PB(1344,132);boards(p,0,44,1344);
 for(let x=0;x<1344;x+=29){p.rect(x,65,6,20,oak);p.rect(x+6,65,2,20,honey);p.rect(x+2,87,8,2,c[1])}
 for(let x=8;x<1344;x+=262){
 if(i===3)pine(p,x,43,43,teal,navy,true);else if(i===2)palm(p,x,43,39,-1);else Harbour.tree(p,x,43,15,i===1?'spring':'summer');
 planter(p,x+12,32,29,c[2])}return p});
 g.drawImage(deck,-cam,y-44);
 for(let q of this.pts){let x=q.x-cam;if(x< -120||x>770)continue;
 if(q.shop!=null){g.drawImage(front(q,i,q.k),x-89,y-296);
 }else if(q.id==='bell'){
 const art=cache('bell'+i,()=>{let p=new PB(138,170);
 for(let X of [13,115]){beam(p,X,45,10,125,wood);beam(p,X-4,137,18,33,oak);beam(p,X-4,145,18,4,gold)}
 roof(p,18,29,themes[i],46);p.ellipse(69,27,16,16,oak);stamp(p,'cp',69,27);
 for(let j=0;j<3;j++){let X=39+j*30,Y=68+j*11;p.rect(X,51,2,Y-51,ink);p.ellipse(X,Y+9,10,12,[rose,teal,honey][j]);beam(p,X-12,Y+11,24,6,gold);p.rect(X-1,Y+17,3,11,oak);p.rect(X-3,Y+27,7,13,c[2])}return p});
 g.drawImage(art,x-69,y-170);
 if(D().bells[i]){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.5;g.drawImage(FarmArt.glow(48,'#f8b644'),x-48,y-181);g.restore()}
 }else if(q.id==='loot'){
 let got=D().loot[i]===S.day;g.drawImage(cache('box'+got,()=>{let p=new PB(78,53);box(p,4,18,70,34,wood,ink,2);beam(p,2,got?2:14,74,11,honey);for(let x of [12,60])beam(p,x,16,6,36,gold);if(!got)stamp(p,'cp_shell',39,28);return p}),x-39,y-53)
 }else{
 let boat=ship();if(q.id==='return'&&i<5){g.drawImage(boat.back,x-89,y-boat.water-10);g.drawImage(boat.front,x-89,y-boat.water-10)}
 g.drawImage(cache('post'+q.name,()=>{let p=new PB(126,86);beam(p,59,13,8,73,wood);label(p,63,19,q.name,c[0],112);stamp(p,q.icon,63,10);return p}),x-63,y-86);
 if(q.id==='fish'){npcFisher(g,'ali',q.x+66,y+4,y+32,11,cam,false,'cp_sea'+i)}
 }
 }
 if(dp!=='day'){g.fillStyle=dp==='night'?'#23214f52':'#ed704023';g.fillRect(0,0,640,360)}
 for(let q of this.pts){let x=q.x-cam;if(x< -120||x>770)continue;
 if(q.npc){if(dp!=='day'){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.44;for(let dx of [-70,70])g.drawImage(FarmArt.glow(43,'#ff9534'),x+dx-43,y-120);g.restore()}
 drawPerson(g,q.npc.look,idle(),x+56,y+3,this.x<q.x+56)}
 if(!q.npc&&q===this.near&&!Game.photo)Waterfront.badge(g,x,Math.max(V5.view.y0+68,y-(q.npc?211:q.id==='bell'?181:108))+Math.round(Math.sin(time*3)*2),q.icon)
 }
 follow(g,this.x-cam,y+6,this.dir,this.walk);drawPerson(g,S.player,this.walk?'walk'+Math.floor(Game.t*9)%4:idle(),this.x-cam,y+6,this.dir<0);
 for(let j=0;j<20;j++){g.fillStyle=j%2?gold:cream;g.globalAlpha=Math.max(0,Math.sin(time+j));g.fillRect(Math.round((151*j+2000-cam+Math.sin(j+time)*12)%660),Math.round(y-16-j*27%130+Math.sin(j+time)*8),2,2)}g.globalAlpha=1
 }
};
function ship(){let b=S.boats.active;return b&&!Fleet.onMission(b)?boatSprite(b):boatSprite('imbat',{name:'',motor:1,nav:1,storage:8,color:'coral'})}
const lakeScene=Game.scenes.FarmLake,le=lakeScene.enter,lr=lakeScene.render,lb=UI.A.backTown;
lakeScene.enter=function(p){this.cp=p.cp;this.isles=p.cp==null?null:REGION['cp_sea'+p.cp].spot_ids;le.call(this,p)};
UI.A.backTown=function(d){if(Game.scene===lakeScene&&lakeScene.isles){if(!Fishing.locked())goLand(lakeScene.cp,3);return}return lb.call(this,d)};
lakeScene.render=function(g,dt){
 if(!this.isles)return lr.call(this,g,dt);
 let y=236,i=this.cp,k=this.idx,tm=t(),progress=this.trans?clamp(this.trans/1.4,0,1):0;
 let travel=this.trans&&!SETTINGS.reduced?this.transDir*(progress*progress*(3-2*progress)-(this.trans>.8?1:0)):0;
 let speed=this.trans&&!SETTINGS.reduced?Math.sin(progress*Math.PI)*this.transDir:0;
 let cam=Math.round(55+(k+travel)*411),pal=view(i,g,cam,y,k),c=paintSets[i];
 g.drawImage(cache('bed'+i+k,()=>{let p=new PB(640,124);for(let x=0;x<640;x++){let Y=106+Math.floor(7*Math.cos(x/60+k));p.rect(x,Y,1,124-Y,navy);if(x%26===0)seagrass(p,x,Y+1,16+x%32,c[0]);if(x%94===0)coral(p,x,Y,10,c[2])}return p}),0,y);
 for(let j=0;j<6;j++){let f=fishSprite(school(i)[(k+j)%4]);g.globalAlpha=.36;g.drawImage(f,Math.round(655-(tm*(11+j)+j*113)%740),y+14+j*14,Math.round(f.width*.7),Math.round(f.height*.7))}g.globalAlpha=1;
 let z=k+travel;
 for(let j=0;j<3;j++){let off=Math.round((j-z)*640);if(Math.abs(off)<640)g.drawImage(cache('shoal'+i+j,()=>shoal(i,j)),off,0)}
 let b=ship(),px=168+Math.round(speed*34),by=Math.round(y-b.water+Math.sin(tm*1.6)*1.5),bx=px-b.stand[0],py=by+b.stand[1];
 if(speed){g.fillStyle='#e6fff4bb';for(let j=0;j<22;j++){let age=(tm*1.75+j*.13)%1;g.fillRect(Math.round((speed>0?bx+12:bx+b.w-12)-speed*age*80),Math.round(y-3-Math.sin(age*Math.PI)*(j%5)*1.7),2+j%6,1+j%2)}}
 g.drawImage(b.back,bx,by);let pose=fishingPose(Fishing.phase,Fishing.t);drawPerson(g,S.player,pose,px,py);g.drawImage(b.front,bx,by);
 let h=handPt(S.player,pose,px,py);this.tipPt=drawRod(g,h[0],h[1],pose,Fishing.rodBend(),S.gear.rod);
 drawUnderTint(g,pal,y);drawSurface(g,'cp'+i,pal,y,cam);Fishing.render(g,0);
 if(V5.Loc)V5.Loc.set(island(i)+' · '+SPOTS[this.spotId()].name);Fishing.renderHUD(g)
};
const sail=Game.scenes.Sailing={
 enter({i}){
 this.i=i;this.y=1;this.lane=1;this.d=0;this.n=0;this.brake=0;this.items=Array.from({length:9},(_,j)=>({lane:(i+j*2+Math.floor(j/3))%3,rock:j===2||j===6,x:475+171*j,done:false}));
 this.speed=124+(S.boats.active?Boats.stats(S.boats.active).motor*8:0)+(mod('prop')?18:0);
 Sound.setScene('sea','sunny');Sound.sfx('horn');this.bar()
 },
 bar(){heading(island(this.i)+' · '+shellLabel()+' '+this.n+'/7');controls(this,button('auto',tr('Doğrudan var|Skip crossing|Llegar|Anlegen|Accoster|Chegar')),button('lane','▼',1,'big'),button('lane','▲',-1,'big'))},
 input(d){if(d)this.lane=clamp(this.lane+d,0,2)},
 tap(x,y){this.lane=clamp(Math.round((y-145)/53),0,2)},
 update(dt){
 if(UI.modalOpen()||Game.photo)return;this.d+=dt*this.speed*(this.brake>0?.46:1);this.brake-=dt;this.y+=clamp(this.lane-this.y,-3.5*dt,3.5*dt);
 for(let q of this.items){if(!q.done&&q.x-this.d<=131){q.done=true;if(Math.abs(q.lane-this.y)<(q.rock?.42:mod('net')?.85:.54)){if(q.rock){this.brake=1;Sound.sfx('splash')}else{this.n++;Sound.sfx('coin');this.bar()}}}}
 if(this.d>1880)this.arrive()
 },
 arrive(){
 if(Game.scene!==this)return;
 let n=this.n+(mod('lamp')&&RT.light()==='night'&&this.d>1700?1:0);
 purchase(0,()=>{D().rides++;D().best=Math.max(D().best,this.n);D().shells+=n;D().visited[this.i]=1});goLand(this.i);if(n)UI.toastNow('+'+n+' '+shellLabel(),'good','cp_shell')
 },
 render(g){
 view(this.i,g,Math.round(this.d*.6),119);let b=ship(),Y=145+this.y*53;
 for(let l=0;l<3;l++){
 let y=145+l*53;g.fillStyle='#fffee554';for(let x=0;x<680;x+=42)g.fillRect(x-Math.floor(this.d%42),y+17,19,1);
 g.fillStyle=this.lane===l?'#fff4bd66':'#29517845';g.fillRect(0,y-32,640,49)}
 for(let q of this.items){let x=Math.round(q.x-this.d),y=q.lane*53+145;if(x>670||q.done)continue;
 if(q.rock){g.drawImage(cache('rock',()=>{let p=new PB(48,36);p.poly([[1,31],[11,10],[24,2],[35,9],[47,31]],navy);p.poly([[2,30],[12,12],[24,4],[20,16]],'#99828a');p.rect(0,31,48,2,cream);return p}),x-24,y-30)}
 else g.drawImage(iconCanvas('cp_shell'),x-14,y-23+Math.round(Math.sin(t()*4)*3),28,28)}
 let sc=Math.min(.86,110/b.w),x=127-b.w*sc,y=Math.round(Y-b.water*sc);
 g.save();g.translate(Math.round(x),y);g.scale(sc,sc);g.drawImage(b.back,0,0);drawPerson(g,S.player,idle(),...b.stand);g.drawImage(b.front,0,0);g.restore();
 g.fillStyle=cream;g.fillRect(30,Math.round(V5.view.y0+47),580,3);g.fillStyle=gold;g.fillRect(30,Math.round(V5.view.y0+47),Math.round(580*this.d/1880),3)
 }
};
const roomNames='Kış bahçesi/Çatı katı/Kaptan salonu|Sunroom/Loft/Captain’s hall|Galería/Ático/Salón|Wintergarten/Dachboden/Kapitänssaal|Véranda/Grenier/Salon|Varanda/Sótão/Salão';
// New rooms keep the same curtain construction, bay scenery, plank and joist scale as Home.
function roomArt(r,paint,shop){
 const p=new PB(640,360),src=timberSource(),accent=themes[paint],night=RT.light()!=='day';
 const posts=[[0,110,520,625],[0,150,476,625],[0,272,356,625]][r];
 Waterfront.room(p,posts,true);
 shadePatch(p,0,72,640,122,accent,.28);
 slab(p,src,0,195,640,10,0,184);
 for(let x=0;x<640;x+=16)panel(p,x,193,16,19,wood);
 beam(p,0,205,640,10,oak);
 for(let j=0;j<145;j+=80)slab(p,src,0,276,640,Math.min(80,145-j),0,215+j);
 shadePatch(p,0,215,640,5,ink,.32);
 for(let x of posts){
  beam(p,x,60,15,154,oak);beam(p,x-2,63,19,15,wood);beam(p,x-2,198,19,17,wood);
  for(let j=0;j<7;j++){
   p.line(x+5,104-j,x-34,65-j,oak);p.line(x+8,104-j,x+47,65-j,oak)
  }
 }
 let panes=r===2?[[54,176],[405,176]]:r===1?[[194,252]]:[[144,352]];
 for(let [x,w] of panes){
  box(p,x-4,80,w+8,99,oak,ink,2);harborView(p,x,84,w,88,night?3:r===1?1:0,31+r);
  for(let j=0;j<=(w>202?4:2);j++)beam(p,x+w*j/(w>202?4:2)-2,82,5,91,wood);
  beam(p,x,119,w,5,wood);beam(p,x-7,172,w+14,9,honey);
  velvet(p,x-5,83,w+10,91,accent);
  if(!r){Waterfront.planter(p,x+39,178,71,'spring');Waterfront.planter(p,x+w-111,178,72,'spring')}
  if(!night)for(let Y=216;Y<300;Y++){
   let X=x+26-Math.floor((Y-174)*.58);
   for(let j=0;j<w-52;j++)if(j%60>6){let v=p.get(X+j,Y);p.set(X+j,Y,U32(mix(u32hex(v),'#ffe7a6',.11)))}
  }
 }
 if(r===1){
  for(let s of [-1,1])for(let j=0;j<11;j++)p.line(320,4+j,320+s*304,76+j,oak);
  beam(p,283,57,74,13,wood);stamp(p,'cp',320,63)
 }
 if(r===2){
  let {ring}=studio(p,0);ring(321,132,31,oak,honey,2);ring(321,132,26,ink,teal,2);
  brass(p,321,132,28,gold);stamp(p,'cp',321,132)
 }
 for(let X of [42,596]){
  Waterfront.lamp(p,X,59,52);
  if(!r)freshPot(p,X,210,1.12,rose);
  else Waterfront.planter(p,X-20,205,40,'spring')
 }
 return p
}
function cabinetDetail(p,i){
 const w=p.w,h=p.h;
 if([0,1,33].includes(i)){
  let col=i===0?rose:teal;
  for(let j=8;j<w-19;j+=27)upholstery(p,j,6,Math.min(26,w-7-j),20,col);
  beam(p,6,25,w-12,7,light(col,.12));p.rect(8,33,w-16,2,dark(col,.38));
  for(let x of [17,w-17]){
   p.poly([[x-7,17],[x+1,10],[x+8,19],[x-2,27]],cream);bloom(p,x,18,i===0?teal:rose)
  }
 }
 if(i===6||i===27){
  p.rect(0,0,w,49,0);beam(p,(w>>1)-3,24,6,34,wood);
  for(let j=0;j<5;j++){
   let x=(w>>1)+Math.round(Math.sin(2.5*j)*12),y=26+Math.round(Math.cos(2.5*j)*10);
   Harbour.leaves(p,x,y,10,'summer',j);
   p.ellipse(x,y-1,4,4,oak);p.ellipse(x,y-2,3,3,i===6?gold:'#f48727');p.rect(x-2,y-4,2,1,cream)
  }
 }
 if(i===8){
  for(let j=0;j<8;j++){let x=(w>>1)+Math.round(Math.cos(j*.8)*13),y=13+Math.round(Math.sin(j*.8)*7);Harbour.leaves(p,x,y,7,'summer',j)}
 }
 if(i===9||i===24)brass(p,i===9?17:24,i===9?16:24,i===9?10:15,cream);
 if(i===18){
  for(let j=0;j<5;j++)for(let k=0;k<4;k++){let x=j%2*6+7+k*18,y=23+j*9;
   if(y<33||x<17||x>67){p.rect(x,y,14,1,'#ffbf71');p.rect(x,y+5,16,1,wood)}}
  beam(p,18,32,55,5,wood);beam(p,11,70,68,5,oak)
 }
 if(i===12||i===13||i===37){
  p.rect(0,0,w,h,0);Waterfront.rug(p,5,Math.max(0,(h-26)>>1),w-10,[rose,teal,honey][i===37?1:i-12])
 }
 if(i===30){p.rect(0,0,w,h-7,0);Harbour.beacon(p,23,68,37)}
 if(i===32){beam(p,8,45,49,3,honey);stamp(p,'cp_shell',28,39)}
 if(i===36){for(let k=0;k<4;k++)p.rect(29+Math.floor(Math.cos(k)*13),40+k*3,14,1,'#aeeddf')}
 return cutEdges(p)
}

const shopGoods={shop:['rod_light','bait_shrimp','reel_basic','hook_standard'],market:['fishI','market','farm_basket','bait_fish'],bakery:['bakery','farm_pans','farm_milk','farm_coffee'],boutique:['wardrobe','paint','decor_cicek'],yard:['boat','anchor','upg_motor','yard'],homegoods:['decor_gaz_lambasi','decor_dumen','decor_kitaplar','decor_sise_gemi'],teahouse:['farm_coffee','decor_cay_seti','decor_cicek']};
function actor(g,l,x,y,flip,pose=idle(),s=2){g.save();g.translate(Math.round(x),Math.round(y));g.scale(s,s);drawPerson(g,l,pose,0,0,flip);g.restore()}
const counter=Game.scenes.ShopRoom={
 enter({q,from,i}){
  this.q=q;this.from=from;this.i=i;this.v=venue(q);let a=plan[this.v];
  this.x=a[2];this.y=Math.min(282,Math.max(260,V5.view.y1-48));this.target=null;this.move=0;this.dir=a[0]>this.x?1:-1;this.walk=false;
  Sound.setScene('home');this.bar()
 },
 bar(){let q=this.q,k=this.v,stamp=D().stamps.includes(k);heading(q.name);
 let extra=button('local',img(stamp?'book':'star',1)+' '+(k<7?localTitle(k):stamp?passportName():collectText()),'','localShop');
 controls(this,button('trade',esc(q.npc?.name||q.name),'','big g')+extra,(q.shop!=null?button('talk',L(14)):button('atlas',img('cp',2)))+leave());
 UI.bottom.classList.add('kiyiBar')},
 exit(){UI.bottom.classList.remove('kiyiBar')},
 input(d){this.move=d;if(d)this.target=null},
 tap(x,y){
  const [X,Y,,ax,ay]=plan[this.v];
  let special=Math.hypot(x-ax,y-ay)<39,buy=!special&&Math.abs(x-X)<76&&y<Y+24+inset;
  this.target={x:clamp(special?ax:buy?X:x,25,615),y:clamp(special||buy?265:y,258,Math.min(296,Math.max(260,V5.view.y1-48))),buy,special};this.move=0
 },
 update(dt){
  if(UI.modalOpen()||Game.photo)return;
  let q=this.target,dx=q?q.x-this.x:this.move,dy=q?q.y-this.y:0,d=Math.hypot(dx,dy);this.walk=!!d;
  if(dx)this.dir=Math.sign(dx);
  if(this.move)this.x=clamp(this.x+this.move*dt*190,25,615);
  else if(q){let step=Math.min(1,dt*262/(d||1));this.x+=dx*step;this.y+=dy*step;
   if(step===1){this.target=null;this.walk=false;if(q.buy)this.interact();if(q.special)specialOpen(this)}}
 },
 leave(){if(this.from==='Isles')return goLand(this.i,this.q.k);go(this.from,{at:this.q.id})},
 interact(){let q=this.q;this.move=0;this.target=null;this.walk=false;if(q.shop!=null)return open('store',q.shop);if(this.from==='FarmTown')return farmOpen(Farm.POINT[q.id]);return townOpen(TOWN_DOORS.find(d=>d.id===q.id))},
 render(g){interior(this,g)}
};
const townOpen=Game.scenes.Town.interact.bind(Game.scenes.Town),farmOpen=UI.farmOpen;
Game.scenes.Town.interact=function(d){d=d||this.near;if(d&&shopGoods[d.id]){this.input(0);Sound.sfx('door');if(d.id==='yard')S.flags.sawBoatyard=true;return go('ShopRoom',{q:{...d,npc:NPCS[d.npc]},from:'Town'})}return townOpen(d)};
UI.farmOpen=function(q){if(q.npc&&['greengrocer','dairy','mill','cafe','home','wear','flowers','books'].includes(q.id))return go('ShopRoom',{q:{...q,name:Farm.T('pt.'+q.id),npc:Farm.C.npcs[q.npc]},from:'FarmTown'});return farmOpen(q)};
// Furniture coordinates are feet, aligned on a 4px grid. Each item has one persistent owner and one position.
const room=Game.scenes.CabinRoom={
 enter({r,pick}){this.r=r||0;this.sel=pick??null;this.flip=false;this.x=348;this.dir=1;this.move=0;this.target=null;Sound.setScene('home');this.bar()},
 bar(){let i=this.sel;heading(pick(roomNames,this.r)+(i==null?'':' · '+plaque(i)));
 if(i!=null){controls(this,button('rotate','↔ '+tr('Çevir|Flip|Girar|Spiegeln|Inverser|Virar'))+button('pack',img('chest',1)+' '+tr('Kaldır|Store|Guardar|Lagern|Ranger|Guardar')),button('cancel',L(11)),button('catalog',img('decor',2)+' '+L(19)));return}
 controls(this,button('catalog',img('decor',2)+L(19),'','g big'),button('rooms',img('home',2)+' '+L(4))+leave())},
 leave(){go('Home')},input(d){this.move=d;this.target=null},
 list(){return D().layout.filter(q=>q.r===this.r).sort((a,b)=>layer(a.i)-layer(b.i)||a.y-b.y)},
 tap(x,y){
 if(this.sel!=null){let i=this.sel,l=layer(i),X=clamp(Math.round(x/4)*4,24+Math.ceil(fw[i]/2),616-Math.ceil(fw[i]/2)),Y=clamp(Math.round(y/4)*4,l===2?124:l===0?228:212,l===2?184:268);
 if(this.list().some(o=>o.i!==i&&layer(o.i)===l&&Math.abs(o.y-Y)<(l===2?44:20)&&Math.abs(o.x-X)<(fw[i]+fw[o.i])/2-3))return warn(tr('Biraz yana kaydır.|Move a little further.|Mueve un poco.|Etwas verschieben.|Décale un peu.|Mova um pouco.'));
 if(purchase(0,()=>{D().layout=D().layout.filter(o=>o.i!==i);D().layout.push({i,x:X,y:Y,r:this.r,flip:this.flip})})){this.sel=null;this.bar()}return}
 let q=this.list().reverse().find(o=>Math.abs(o.x-x)<fw[o.i]/2+3&&y>o.y-fh[o.i]-3&&y<=o.y+4);
 if(q){this.select(q.i);return}this.target=clamp(x,30,610)
 },
 select(i){this.sel=i;this.flip=!!D().layout.find(o=>o.i===i)?.flip;this.move=0;this.target=null;this.bar();UI.toastNow(tr('Yeni yerine dokun.|Tap its new spot.|Toca el destino.|Platz antippen.|Touche sa place.|Toque no destino.'),'info')},
 update(dt){if(UI.modalOpen()||Game.photo)return;let d=this.target==null?0:this.target-this.x;this.walk=!!(d||this.move);if(this.walk){this.dir=this.move||Math.sign(d);this.x=clamp(this.x+this.dir*(this.move?dt*150:Math.min(Math.abs(d),dt*200)),30,610)}},
 render(g){
 let r=this.r,i=this.sel,a=D().paint[r];g.drawImage(cache('room'+r+a+RT.light(),()=>roomArt(r,a)),0,0);
 let list=this.list();
 if(i!=null){let l=layer(i);g.fillStyle='#75f4be47';g.fillRect(24,l===2?108:207,592,l===2?79:63);for(let x=24;x<612;x+=16){g.fillStyle='#fff9da9b';g.fillRect(x,l===2?182:263,8,2)}}
 function draw(q){let j=q.i,w=fw[j],h=fh[j];g.save();g.translate(q.x,q.y);if(q.flip)g.scale(-1,1);
 if(layer(j)===1){g.fillStyle='#3d1b304c';g.fillRect(-w/2+3,-3,w-1,6)}
 if(j===i){g.globalAlpha=.6;g.strokeStyle=gold;g.strokeRect(-w/2-2,-h-2,w+4,h+4)}
 g.drawImage(item(j),-Math.floor(w/2),-h);
 if(j===17){let ids=Object.keys(D().album);if(ids.length){
 let fish=fishSprite(ids[Math.floor(t()/12)%ids.length]);g.fillStyle='#59b5c1';g.fillRect(-19,-44,38,18);
 g.save();g.translate(Math.round(Math.sin(t()*.76)*19),-36+Math.round(Math.cos(t()*1.4)*3));if(Math.cos(t()*.76)>0)g.scale(-1,1);g.drawImage(fish,-13,-6,26,12);g.restore();
 for(let k=0;k<3;k++){g.fillStyle=cream;g.fillRect(27+k*2,-21-Math.round((k*11+t()*9)%25),1,2)}
 }}
 if(j===18||j===19){g.globalCompositeOperation='lighter';g.globalAlpha=.38+Math.sin(t()*6)*.06;g.drawImage(FarmArt.glow(54,'#ff9937'),-54,j===18?-75:-107)}g.restore()}
 for(let q of list)if(q.y<=250||layer(q.i)===0)draw(q);
 follow(g,this.x,252,this.dir,this.walk,1.6);actor(g,S.player,this.x,252,this.dir<0,this.walk?'walk'+Math.floor(t()*8)%4:idle());
 for(let q of list)if(q.y>250&&layer(q.i))draw(q);
 if(i!=null&&!list.some(o=>o.i===i))g.drawImage(item(i),300-fw[i]/2,164-fh[i]/2)
 }
};
window.addEventListener('keydown',e=>{if(e.defaultPrevented||UI.modalOpen()||Game.photo||e.repeat)return;if((e.code==='KeyE'||e.code==='Enter')&&[counter,street,reef].includes(Game.scene))Game.scene.interact();if(e.code==='Escape'&&[street,counter,room,reef].includes(Game.scene))Game.scene.leave()});

// A walk-through glass tunnel. The collection uses sightings, it never withdraws fish from the player's bag.
const museumName=()=>tr('Mavi Salon|Blue Hall|Sala Azul|Blauer Saal|Galerie bleue|Salão Azul');
const colors=['#159399','#9a61bd','#d25c32','#4987bb','#493677'];
const badges=['cp_shell','decor_cicek','fishI','star','cp'];
function reefFloor(i){
 const p=new PB(640,360),c=paintSets[i],rand=mulberry(6288+i);
 for(let y=0;y<360;y++)p.rect(0,y,640,1,mix(light(c[1],.25),mix(c[0],'#122c4b',.57),Math.min(1,Math.pow(y/310,.7))));
 for(let j=0;j<20;j++){
  let x=Math.floor(rand()*640),y=240-Math.floor(rand()*65),w=20+rand()*42;
  p.ellipse(x,243,w,244-y,dark(c[0],.18));p.ellipse(x,y+7,w*.6,10,mix(c[0],c[1],.3))
 }
 for(let x=0;x<640;x++){
  let y=225+Math.round(Math.sin(x*.03)*6+Math.cos(x*.01)*9);
  p.rect(x,y,1,60,'#142b48');p.rect(x,y,1,11,mix(honey,c[2],.53));p.rect(x,y,1,3,cream);
  if(x%7===0)p.rect(x,y+4,3,3,wood);
 }
 for(let j=0;j<42;j++){
  let x=Math.floor(rand()*640),y=239-Math.round(rand()*16);
  if(j%3===0)coral(p,x,y,18+Math.round(rand()*28),j%2?c[2]:'#e99275');else seagrass(p,x,y,14+Math.round(rand()*24),j%2?'#326368':'#53967f')
 }
 for(let j=0;j<8;j++){
  let x=j*81+8,y=240;
  p.ellipse(x,y,24,13,navy);p.ellipse(x,y-5,20,9,teal);p.ellipse(x+2,y-7,16,5,'#447281');
  stamp(p,j%2?'cp_shell':'star',x+17,238)
 }
 return p
}
function arch(i){
 let p=new PB(640,360),c=colors[i];
 for(let x of [0,320,640]){
  for(let j=0;j<225;j++){
    let w=14+Math.max(0,Math.floor(85*Math.pow(Math.max(0,(93-j)/93),2)));
    p.rect(x-w,j,2*w,1,navy);p.rect(x-w+3,j,2*w-6,1,dark(teal,.36));
    p.rect(x-w+5,j,3,1,honey);p.rect(x+w-8,j,3,1,honey)
  }
  for(let y of [72,204]){beam(p,x-20,y,40,8,wood);beam(p,x-23,y+8,46,6,honey)}
  box(p,x-21,216,42,50,navy,ink,2);beam(p,x-24,246,48,13,teal);
  for(let j=92;j<195;j+=21)p.ellipse(x,j,2,2,honey);
 }
 for(let x of [46,274,366,594]){p.rect(x,57,2,30,navy);lantern(p,x,86,c)}
 beam(p,0,44,640,13,teal);beam(p,0,55,640,4,honey);
 for(let x=0;x<640;x+=40){beam(p,x,251,40,46,wood);p.rect(x+6,255,2,2,navy);p.rect(x+12,262,22,1,honey)}
 for(let x=0;x<640;x+=80){beam(p,x-3,229,6,33,teal);p.rect(x-4,230,8,4,gold)}
 beam(p,0,226,640,6,oak);beam(p,0,229,640,3,honey);
 beam(p,0,276,640,84,navy);beam(p,0,280,640,7,teal);
 slab(p,timberSource(),0,198,640,62,0,298);for(let x=0;x<640;x+=80){panel(p,x+4,291,72,51,dark(c,.55));panel(p,x+9,296,62,40,dark(c,.46));stamp(p,badges[i],x+40,310);for(let a of [16,64])p.rect(x+a,302,2,2,gold)}
 label(p,320,52,island(i),dark(c,.4),172);
 return p
}
const reef=Game.scenes.ReefGallery={
 enter({i=0}){this.i=i;this.x=i*640+264;this.cam=i*640;this.move=0;this.target=null;this.dir=1;this.fish=[];Sound.setScene('home');this.bar()},
 bar(){const i=this.i;heading(island(i)+' · '+found(i)+'/4');controls(this,button('tank',img('left',1),-1)+button('reefinfo',img('book',1)+' '+L(2),'','g')+button('tank',img('right',1),1),leave())},
 input(d){this.move=d;if(d)this.target=null},
 leave(){go('Home');open('log')},
 interact(){open('specimen',this.i)},
 tap(x,y){
 let fish=this.fish.find(q=>Math.abs(q.x-x)<q.w/2+12&&Math.abs(q.y-y)<q.h/2+12);
 if(fish)return open('specimen',fish.i);
 this.target=clamp(this.cam+x,24,3176);this.move=0
 },
 update(dt){
 if(UI.modalOpen())return;
 let d=this.target==null?0:this.target-this.x;this.walk=!!(d||this.move);
 if(this.walk){this.dir=this.move||Math.sign(d);this.x=clamp(this.x+this.dir*(this.move?dt*190:Math.min(Math.abs(d),dt*340)),24,3176)}
 this.cam=Math.round(clamp(this.x-320,0,2560));let i=Math.floor(this.x/640);if(i!==this.i){this.i=i;this.bar()}
 },
 render(g){
 const cam=this.cam,tm=t();this.fish=[];
 for(let i=Math.floor(cam/640);i<=Math.min(4,Math.floor((cam+639)/640));i++){
  const dx=640*i-cam;
  g.save();g.translate(dx,0);g.beginPath();g.rect(0,0,640,360);g.clip();
  g.drawImage(cache('reef'+i,()=>reefFloor(i)),0,0);
  for(let j=0;j<10;j++){
   let x=-80+j*80+Math.round(Math.sin(tm*.39+j)*19);
   g.fillStyle='#c4fff018';g.beginPath();g.moveTo(x,0);g.lineTo(x+32,0);g.lineTo(x+123,221);g.lineTo(x+65,221);g.fill()
  }
  for(let j=0;j<74;j++){
   let x=Math.round((j*103+Math.sin(j+tm)*5+655)%645),y=Math.round(238-((j*37+tm*(8+j%13))%207));
   g.fillStyle='#affffa66';g.fillRect(x,y,1+j%3,1+j%3);if(j%3===2){g.fillStyle='#e1ffff99';g.fillRect(x,y,2,1)}
  }
  school(i).forEach((id,j)=>{
   let rec=D().album[id],a=(.39+.046*j)*tm+j*4.5+i,x=160+(j%2)*320+Math.round(65*Math.sin(a)),y=117+Math.floor(j/2)*63+Math.round(8*Math.cos(a*2)),f=rec?fishSprite(id):fishSil(id);
   let z=Math.min(2,134/f.width,58/f.height),w=Math.round(z*f.width),h=Math.round(z*f.height);
   g.save();g.translate(x,y);if(Math.cos(a)>0)g.scale(-1,1);if(!rec)g.globalAlpha=.23;
   g.drawImage(f,-Math.floor(w/2),-Math.floor(h/2),w,h);g.restore();
   this.fish.push({x:dx+x,y,w,h,i})
  });
  g.drawImage(cache('arch'+i+I18N.lang,()=>arch(i)),0,0);
  g.globalCompositeOperation='lighter';g.globalAlpha=.32;
  for(let x of [46,274,366,594])g.drawImage(FarmArt.glow(47,'#ffaa48'),x-47,48);
  g.restore()
 }
 actor(g,S.player,this.x-cam,269,this.dir<0,this.walk?'walk'+Math.floor(t()*9)%4:idle())
 }
};
const pennant=()=>tr('Ada flaması|Island pennant|Bandera isleña|Inselwimpel|Fanion de l’île|Flâmula da ilha');
function displaySchool(i){
 const full=found(i)===4;
 return row(img(badges[i],2),island(i)+' · '+found(i)+'/4',pennant(),full?button('flag',D().flag===i?L(10):L(9),i,'g'):img('lock',2))+
 grid(school(i).map(id=>{let r=D().album[id],f=FISH[id];return card(pix((r?fishSprite(id):fishSil(id)).toDataURL(),'hero'),r?f.name_tr:'???',r?r.n+' × · '+r.cm+' cm · '+fmtKg(r.kg):BAND_TR[f.preferred_cast_band]+' · '+img('rod_light',1)+' '+f.minimum_rod_power,r?pay(f.base_price):BAIT[f.favored_baits[0]].name,!!r)}))+
 '<div class="cpNav">'+button('reef',museumName(),i,'g')+button('page',L(2),'log')+'</div>'
}

// Furniture and shop prints, indexed after the original 24. Prints are generated from the actual interiors.
const timberNames='Sarkaçlı saat/Salıncak/Plak dolabı/Mandalina ağacı/Balıkçı tezgâhı/Dikiş masası/Deniz feneri/Ay lambası/Çay arabası/Mavi sedir/Kayık kitaplık/Deniz duvarlığı/Su bahçesi/Yelken halı/Uzun minder/Çiçekli bisiklet|Pendulum clock/Swing/Record cabinet/Tangerine/Fishing bench/Sewing table/Lighthouse/Moon lamp/Tea cart/Blue couch/Boat shelf/Sea plaque/Water garden/Sail rug/Cushion/Bloom bike|Péndulo/Columpio/Discos/Mandarino/Banco de pesca/Costura/Faro/Luna/Carrito/Sofá azul/Estante barco/Placa/Jardín acuático/Alfombra/Cojín/Bici floral|Standuhr/Schaukel/Plattenregal/Mandarine/Angelbank/Nähtisch/Leuchtturm/Mondlicht/Teewagen/Sofa/Bootsregal/Wandbild/Wassergarten/Segelteppich/Kissen/Blumenrad|Pendule/Balançoire/Vinyles/Mandarinier/Établi/Couture/Phare/Lune/Chariot/Canapé/Étagère/Plaque/Bassin/Tapis/Coussin/Vélo fleuri|Pêndulo/Balanço/Balcão de discos/Tangerina/Bancada/Costura/Farol/Lua/Carrinho/Sofá/Estante barco/Placa/Jardim de água/Tapete/Almofada/Bicicleta';
const printText=()=>tr('Hatıra|Print|Lámina|Andenken|Souvenir|Lembrança');
const houseWare=Array.from({length:16},(_,i)=>24+i);
const furnitureCost=[360,270,480,145,325,285,125,145,110,220,390,75,420,175,45,330];
function venueLabel(i){
 if(i<7)return TOWN_DOORS.find(q=>q.id===venues[i]).name;
 if(i<15)return Farm.T('pt.'+venues[i]);
 return pick(shopLabels,i<23?i-10:i-23)
}
function frameArt(i){
 let c=stills.get(i)||construct(i);
 let [v,g]=mkCanvas(84,52);g.imageSmoothingEnabled=false;
 for(let k=0;k<5;k++){g.fillStyle=[ink,honey,wood,gold,cream][k];g.fillRect(k,k,84-2*k,52-2*k)}
 g.save();g.beginPath();g.rect(6,6,72,40);g.clip();g.translate(6,6);g.scale(72/640,40/242);g.translate(0,-38);paintSet(g,c);g.drawImage(c.top,0,0);g.restore();
 let a=plan[i];g.fillStyle=teal;g.fillRect(34,46,16,5);g.fillStyle=gold;g.fillRect(37,48,10,1);
 return v
}
function furnitureArt(id){
 if(id>=40)return frameArt(id-40);
 let p=new PB(fw[id],fh[id]),{I,W,O,A,B,C,Y,U,Z,D,T,H,V,M,P,L,N,r,l,e,q,beam,box,ring,bar,plant,table,jar,cup,wheel,books,fish}=studio(p,id);
 switch(id-24){
 case 0:box(8,24,32,72,W);box(12,38,24,43,O,B);r(23,42,2,26,Y);ring(24,68,6,B,Y,1);beam(3,89,42,8,W);ring(24,24,23,O,Y);ring(24,24,18,W,C);l(24,24,24,10,I);l(24,24,33,30,I);break;
 case 1:for(let x of [15,87]){bar(x,3,x-12,78,5,O);bar(x,3,x+9,78,4,W);r(x,5,2,53,B)}beam(7,3,88,7,A);beam(10,55,82,9,W);beam(22,48,56,9,T);plant(83,66,.5,P);break;
 case 2:box(2,21,78,35,O);for(let j=0;j<20;j++)r(5+j*3,25,2,25,[H,M,B,C][j%4]);beam(0,17,82,7,A);ring(66,14,13,Z,I);ring(66,14,6,C,M);break;
 case 3:beam(27,14,7,55,W);for(let j=0;j<21;j++){let x=30+Math.cos(j*4)*20,y=29+Math.sin(j*7)*18;e(x,y,10,9,j%2?L:N);e(x,y-4,4,4,'#ff9126');r(x-2,y-6,2,2,Y)}beam(15,57,31,22,T);beam(12,56,37,7,H);break;
 case 4:table(6,90,85);box(12,3,74,46,D,W);fish(51,24,39,H);jar(74,47,M,.7);jar(24,47,B,.7);break;
 case 5:table(6,87,82);box(56,12,18,34,Z);beam(21,11,44,12,Z);wheel(67,21,15,B,W);r(26,20,2,20,W);beam(11,39,64,8,D);break;
 case 6:lighthouse(p,23,68,59,U,M);beam(1,68,46,6,O);break;
 case 7:beam(24,32,4,28,W);beam(11,56,29,6,B);e(25,22,21,21,Y);e(33,17,18,17,0);stamp(p,'star',34,22);break;
 case 8:for(let x of [14,53]){wheel(x,58,9,Z,A);beam(x-2,22,5,34,W)}beam(3,49,61,6,T);beam(2,24,64,6,T);cup(18,20);jar(46,22,B,.85);break;
 case 9:for(let x of [8,87])beam(x,31,8,17,W);beam(4,4,94,34,D);for(let x of [14,40,66])beam(x,9,24,24,T);beam(4,29,93,9,H);for(let x of [0,88])beam(x,20,13,21,D);bloom(p,29,18,C);bloom(p,74,18,C);break;
 case 10:q(O,[1,90],[3,29],[28,0],[54,29],[55,90]);q(D,[7,81],[8,28],[28,6],[48,28],[48,81]);for(let y of [52,81]){books(9,y,34);beam(1,y,54,6,A)}stamp(p,'cp',28,18);break;
 case 11:box(0,1,79,42,B);box(4,5,71,34,D,C);fish(43,22,44,P);break;
 case 12:e(49,52,48,14,O);e(49,48,47,13,A);e(49,47,40,10,H);for(let x of [16,24,72]){seagrass(p,x,45,24,N);bloom(p,x,34,M)}fish(49,47,13,M);break;
 case 13:for(let j=0;j<4;j++)e(69,15,69-j*7,15-j*2,[D,C,T,Z][j]);for(let x of [35,69,102])stamp(p,x===69?'cp':'anchor',x,15);break;
 case 14:e(36,13,35,11,O);e(36,11,34,10,P);for(let x of [13,36,59])bloom(p,x,10,C);break;
 case 15:for(let x of [22,80])wheel(x,48,19,T,I);
 for(let [x,y,u,v] of [[22,48,48,47],[48,47,34,18],[34,18,22,48],[48,47,71,23],[71,23,34,24],[80,48,68,11]])bar(x,y,u,v,4,M);
 beam(22,16,23,6,O);beam(60,9,18,5,O);plant(86,29,.59,P);break;
 }
 cabinetDetail(p,id);p.outline(null,.48);return p
}
const buddies='Tarçın/Misket/Poyraz/Boncuk';
function animal(i,k){
 let p=new PB(32,23),{I,W,O,A,B,C,Y,U,Z,D,T,H,V,M,P,L,N,r,l,e,q,beam}=studio(p,i),a=[B,A,U,W][i],b=[A,W,'#bbcedb',O][i],h=k===1?1:0;
 if(i===2){
 e(14,14,10,6,I);e(14,13,9,5,U);e(19,9,6,6,I);e(19,9,5,5,U);
 q(Y,[23,8],[31,10],[23,12]);e(20,8,1.4,1.4,I);q(Z,[2,11+h],[13,11],[17,16],[6,16]);r(11+h,18,2,5,B);r(17-h,18,2,5,B);l(6,13,13,15,H);r(18,5,4,1,C);return cutEdges(p)
 }
 for(let j=0;j<11;j++)e(9-j*.65,14-j*(i===3?.38:1)+Math.sin(j*.5+k),2,2,j<6?b:a);
 for(let x of [9,20]){r(x+h,16,4,6,b);r(x+h,20,4,2,C)}
 e(14,14+h,10,6,a);e(18,15+h,6,5,C);
 for(let x of [17,24]){if(i<2){q(b,[x-3,7],[x+2,0],[x+4,7]);r(x,3,2,3,P)}else e(x,6,4,4,b)}
 e(21,10+h,8,7,a);if(i===1)e(18,8+h,4,4,U);if(i===3)e(21,10+h,8,4,O);
 e(23,13+h,5,3,C);for(let x of [19,25])r(x,9+h,2,k===2?1:3,I);
 r(22,12+h,2,2,O);r(16,16+h,9,2,i===0?T:M);r(22,17+h,2,2,Y);if(i===0)for(let u of [7,10,13])r(u,11+h,1,3,O);
 if(i===1){e(15,7+h,3,6,W);e(26,7+h,3,5,W)}
 if(i===3){l(21,14+h,17,13+h,C);l(24,14+h,28,13+h,C)}
 p.outline(null,.4);return cutEdges(p)
}
function follow(g,x,y,dir=1,walking=false,scale=1){
 const i=D()?.pal;if(i==null||i<0)return;
 const tm=t(),step=walking?Math.floor(tm*8)%2:tm%4>3.72?2:0;
 let X=x-dir*(24*scale);if(X<14||X>626)X=x+dir*24*scale;
 g.save();g.translate(Math.round(X),Math.round(y-(i===2?Math.sin(tm*3)*2:0)));g.scale(dir<0?-scale:scale,scale);
 g.fillStyle='#2c182c47';g.fillRect(-11,-2,23,4);g.drawImage(cache('pal'+i+step,()=>animal(i,step)),-16,-22);g.restore()
}
const floatLabels='Turp/Tombik/Karpuz/Ördek/Deniz kızı/Korsan|Radish/Puffer/Melon/Duck/Mermaid/Pirate|Rábano/Globo/Melón/Pato/Sirena/Pirata|Rettich/Kugel/Melone/Ente/Nixe/Pirat|Radis/Ballon/Melon/Canard/Sirène/Pirate|Rabanete/Balão/Melancia/Pato/Sereia/Pirata';
function floatArt(i){
 let p=new PB(18,21),{I,W,O,A,B,C,Y,U,Z,D,T,H,V,M,P,L,N,r,l,e,q,beam}=studio(p,i);
 r(8,13,2,8,I);e(9,12,7,6,I);e(9,11,6,6,[M,B,L,Y,V,Z][i]);r(5,13,8,2,C);
 if(i===0){e(7,4,2,4,L);e(12,4,3,2,N)}
 if(i===1){for(let j=0;j<5;j++)r(5+j*2,4+j%2,1,3,O);r(9,8,2,2,I);r(13,11,4,2,M)}
 if(i===2){e(9,11,5,4,M);for(let j=0;j<4;j++)r(6+j*2,9+j%2*2,1,1,I)}
 if(i===3){e(11,6,4,4,Y);r(12,5,1,2,I);r(14,7,4,2,M);r(1,8,4,3,Y)}
 if(i===4){q(H,[9,7],[2,2],[7,1],[9,3],[13,1],[16,3]);r(6,9,6,2,H)}
 if(i===5){r(8,0,2,15,I);r(9,0,8,6,M);r(12,2,3,2,U)}
 r(5,8,2,2,U);r(7,16,4,1,O);return cutEdges(p)
}
const vanillaBob=drawBobber;
drawBobber=function(g,x,y,bite){let i=S?.compass?.float;if(i==null||i<0||!Fishing.ctx)return vanillaBob(...arguments);g.drawImage(cache('float'+i,()=>floatArt(i)),x-9,y-13)};

// Shop specials. One stamp per location gives one picture that can be mounted at home.
const localLabels='Şamandıralar/Mezat/Yeni sezon/Pruva süsü/Koleksiyon/Fırın/Dostlar|Floats/Auction/New season/Figurehead/Collection/Oven/Friends|Flotadores/Subasta/Temporada/Mascarón/Colección/Horno/Amigos|Posen/Auktion/Kollektion/Bugfigur/Möbel/Ofen/Freunde|Flotteurs/Enchère/Saison/Proue/Collection/Four/Amis|Boias/Leilão/Temporada/Proa/Coleção/Forno/Amigos';
const localTitle=i=>i<7?pick(localLabels,i):passportName();
const passportName=()=>tr('Damga defteri|Stamp book|Sellos|Stempelbuch|Tampons|Selos');
const collectText=()=>tr('Damgayı al|Collect stamp|Recoger sello|Stempeln|Tamponner|Carimbar');
const coast=()=>tr('Kıyı Hikâyeleri|Coastal Tales|Relatos costeros|Küstengeschichten|Récits du rivage|Contos da costa');
const motifs='Denizatı/Deniz yıldızı/Martı/Deniz ejderi|Seahorse/Starfish/Gull/Sea dragon|Caballito/Estrella/Gaviota/Dragón|Seepferd/Stern/Möwe/Drache|Hippocampe/Étoile/Mouette/Dragon|Cavalo-marinho/Estrela/Gaivota/Dragão';
const meta=()=>D().stamps.length;
const plaque=i=>i<24?pick(furniture,i):i<40?pick(timberNames,i-24):printText()+' · '+venueLabel(i-40);
const iconPic=(key,maker)=>pix(Atlas.url('cp:'+key,maker,3),'hero');
function fig(i){
 let p=new PB(31,29),{I,W,O,A,B,C,Y,U,Z,D,T,H,V,M,P,L,N,r,l,e,q,beam}=studio(p,i);
 beam(4,24,22,5,W);r(6,25,18,2,Y);
 if(i===0||i===3){let c=i===3?H:Y;e(13,16,6,8,c);e(17,8,6,6,c);e(23,10,6,2,B);r(19,6,2,2,I);q(M,[13,5],[8,1],[9,10],[5,13],[13,19]);r(13,13,2,5,C);if(i===3)q(T,[15,12],[1,3],[1,18],[10,15]);}
 if(i===1){for(let j=0;j<5;j++){let u=j*1.257;q(M,[15+14*Math.sin(u),13-13*Math.cos(u)],[15+7*Math.cos(u),14+6*Math.sin(u)],[15-7*Math.cos(u),14-6*Math.sin(u)])}e(15,14,4,4,Y)}
 if(i===2){p.blit(animal(2,0),0,2);q(C,[16,16],[1,1],[10,18])}
 p.outline(null,.44);return cutEdges(p)
}
const coastParts=boatParts;
boatParts=function(id,cfg){let o=coastParts(id,cfg);if(cfg.prow>=0)o.front.blit(fig(cfg.prow),o.w-31,o.deck-34);return o};
const beforeCoast=boatCfgOf;boatCfgOf=id=>({...beforeCoast(id),prow:S?.compass?.prows?.[id]??-1});
const sealPB=done=>{let p=new PB(26,26),{I,W,O,A,B,C,Y,U,Z,D,T,H,V,M,P,L,N,r,l,e,q,beam,ring}=studio(p,4);ring(13,13,13,I,done?T:Y,2);ring(13,13,9,done?H:O,done?D:M,1);stamp(p,done?'check':'star',13,13);return p};
function sealArt(sc,g,tm){
 if(Game.photo)return;
 let [,,,x,y]=plan[sc.v],got=D().stamps.includes(sc.v);
 if(got)return;
 y+=Math.round(Math.sin(tm*3)*2);g.drawImage(cache('shopSeal',()=>sealPB(false)),x-13,y-13);
 for(let j=0;j<3;j++){let X=x+Math.round(18*Math.cos(tm+j*2.1)),Y=y+Math.round(18*Math.sin(tm+j*2.1));g.fillStyle=cream;g.fillRect(X-2,Y,5,1);g.fillRect(X,Y-2,1,5)}
}
function getStamp(i){
 if(Game.scene!==counter||counter.v!==i||D().stamps.includes(i))return;
 let ok=purchase(0,()=>{D().stamps.push(i);D().owned.push(i+40);D().shells+=2});
 if(ok){Sound.sfx('fanfare');UI.toastNow(printText()+' · '+meta()+'/28  +2 '+shellLabel(),'good','star');counter.bar()}
}
function specialOpen(sc){heatStart=performance.now();getStamp(sc.v);open('local',sc.v)}
const entry=()=>'<div class="cpNav">'+button('page',img('star',1)+' '+passportName()+' '+meta()+'/28','stamps')+button('page',img('fishI',1)+' '+localTitle(6),'pals')+'</div>';
function passport(){
 let h=row(img('star',2),coast()+' · '+meta()+'/28',tr('Her dükkândaki parlak yıldıza dokun. Resmi evine as, 2 sedef kazan.|Touch each shop star for a wall print and 2 nacre.|Toca la estrella para ganar un cuadro y 2 nácares.|Stern antippen für Bild und 2 Perlmutt.|Touche chaque étoile pour un tableau et 2 nacres.|Toque na estrela para ganhar um quadro e 2 nácares.'),button('page',L(4),'rooms','g'));
 h+=row(img('cp_shell',2),localTitle(6),'7 · Misket &nbsp; 14 · Poyraz &nbsp; 21 · Boncuk &nbsp; 28 · '+shell(50),meta()===28&&!D().grand?button('grand',L(8),'','g'):button('page',localTitle(6),'pals'));
 for(let [a,b,name] of [[0,7,REGION.sakin_liman.name],[7,15,Farm.T('town')],[15,19,island(5)],[19,23,island(6)],[23,28,title()]]){
 if(a>=7&&(ComingSoon.isles&&a>=15||ComingSoon.farm&&(a===7||a===19))){h+='<h4>'+esc(name)+' · '+ComingSoon.word()+'</h4>';continue}
 h+='<h4>'+esc(name)+'</h4>'+grid(venues.slice(a,b).map((_,j)=>{let i=a+j,ok=D().stamps.includes(i);return card(ok?hero(i+40):img('lock',2),venueLabel(i),ok?'✓':i>=23?island(i-23):'',ok?button('page',L(4),'rooms'):'',ok)}))
 }return h
}
const palPage=()=>'<div class="cpHint">'+tr('Bir dost seç. Kasabada, adalarda ve evinde peşinden gelsin. Yeni dostlar için dükkân yıldızlarını topla.|Choose a friend to follow you. Collect shop stars for more friends.|Elige compañía. Busca estrellas en las tiendas.|Wähle einen Begleiter. Sammle Ladensterne.|Choisis un compagnon. Cherche les étoiles.|Escolha um amigo. Colete estrelas nas lojas.')+'</div>'+grid(buddies.split('/').map((name,i)=>{
 let a=D().pal===i,ok=meta()>=i*7;return card(iconPic('animal'+i,()=>animal(i,0)),name,i?img('star',1)+' '+Math.min(meta(),i*7)+' / '+i*7:L(12),ok?button('pal',a?tr('Eve gönder|Send home|A casa|Heimschicken|Renvoyer|Para casa'):tr('Birlikte gez|Follow|Seguir|Mitnehmen|Suivre|Seguir'),i,a?'g':''):img('lock',2),a)
}))+'<div class="cpNav">'+button('page',passportName()+' '+meta()+'/28','stamps')+'</div>';
const activeOr=(yes,no)=>yes?'✓ '+L(10):no;
function localShop(i){
 let a=D(),stamped=a.stamps.includes(i),h=row(stamped?hero(i+40):img('star',2),venueLabel(i),stamped?printText()+' ✓ · '+meta()+'/28':printText()+' + '+shell(2),stamped?button('page',passportName(),'stamps'):button('stamp',collectText(),i,'g'));
 if(i>=7)return h+passport();
 if(i===0||i===3){
 let boat=S.boats.active,sea=i===3;
 if(sea&&!boat)return h+button('page',L(5),'dock','g');
 let selected=sea?a.prows[boat]:a.float,stock=sea?a.figures:a.floats;
 return h+grid(names(sea?motifs:floatLabels).map((n,k)=>{
 let own=stock.includes(k),on=selected===k,price=sea?175+k*110:22+k*18;
 return card(iconPic((sea?'fig':'float')+k,()=>sea?fig(k):floatArt(k)),n,own?'✓':pay(price),button(sea?'figure':'float',activeOr(on,own?L(9):L(8)),k,on?'g':''),own)
 }))+ (selected>=0?button(sea?'figure':'float',tr('Çıkar|Remove|Quitar|Ablegen|Retirer|Remover'),selected):'')
 }
 if(i===1){
 let stock=Object.keys(Inv.species(['bag'])).filter(f=>FISH[f]&&!S.favorites[f]);
 h+='<p class="cpHint">'+tr('Her gün çantandaki bir balığı iki kat taban fiyatına sat. Favoriler korunur.|Sell one fish per day for twice its base price. Favorites excluded.|Un pez al día por el doble. Sin favoritos.|Ein Fisch pro Tag zum Doppelpreis. Keine Favoriten.|Un poisson par jour au double du prix. Hors favoris.|Um peixe por dia pelo dobro. Favoritos protegidos.')+'</p>';
 return h+(a.saleDay===S.day?'✓':!stock.length?button('atlas',L(1)):grid(stock.map(f=>card(pix(fishUrl(f,1),'hero'),FISH[f].name_tr,'× '+Inv.count(['bag'],f),button('bid',pay(FISH[f].base_price*2),f,'g')))))
 }
 if(i===2){
 function wears(kind,list){let hat=kind==='hat';return grid(list.filter(q=>!q.gender||q.gender===S.player.gender).map(o=>{
  let own=S.wardrobe[kind+'s'].includes(o.id),on=S.player[kind]===o.id;
  return card(pix(outfitPic(o,hat),'hero'),o.name,own?'✓':pay(o.price),button('fit',on?'✓ '+L(10):tryLabel(),fittingList().indexOf(o),on?'g':''),own)
 }))}
 return h+'<div class="cpNav">'+button('closet','✦ '+wardrobe(),0,a.hatsView?'':'g')+button('closet','✦ '+tr('Şapka|Hat|Sombrero|Hut|Chapeau|Chapéu'),1,a.hatsView?'g':'')+button('page',L(17),'style')+'</div><br>'+(a.hatsView?wears('hat',coastHats):wears('outfit',coastFits))
 }
 if(i===4)return h+catalog(houseWare,.2);
 if(i===5)return h+breadGame();
 return h+palPage()
}
let heatStart=0;
const heat=()=>Math.round(50-48*Math.cos((performance.now()-heatStart)*.0024));
function breadGame(){
 let done=D().bakeDay===S.day;
 return '<div class="cpOven">'+hero(32)+'<b>'+tr('Rosa’nın sıcak çöreği|Rosa’s bun|Pan de Rosa|Rosas Brötchen|Brioche de Rosa|Pão da Rosa')+'</b><p>'+
 tr('Günde bir kez. Tam yeşilde çıkarırsan +20, diğer türlü +8 enerji. Enerjin doluysa sonra gel.|Once daily. Stop on green for 20 energy, otherwise 8.|Una vez al día. Verde +20, fuera +8.|Täglich. Grün +20, sonst +8 Energie.|Chaque jour. Vert +20, sinon +8.|Uma vez por dia. Verde +20, senão +8.')+'</p>'+
 (done?'✓ '+img('energy',2)+' +'+D().baked:'<div class="cpHeat"><i></i></div>'+button('bake',tr('Fırından çıkar|Take out|Sacar|Herausnehmen|Sortir|Retirar'),'','g big'))+'</div>'
}
let heatFrame=0;
function ovenLoop(){
 cancelAnimationFrame(heatFrame);
 function tick(){let el=document.querySelector('.cpHeat i');if(!el)return;el.style.left=heat()+'%';heatFrame=requestAnimationFrame(tick)}
 heatFrame=requestAnimationFrame(tick)
}
function localAct(c,id,i,sc){
 let a=D(),v=sc===counter?sc.v:-1;
 if(c==='pal'&&i>=0&&i<4&&meta()>=i*7)return purchase(0,()=>a.pal=a.pal===i?-1:i);
 if(c==='grand'&&meta()===28&&!a.grand)return purchase(0,()=>{a.shells+=50;a.grand=true});
 if(v<0)return;
 if(c==='local'){heatStart=performance.now();return open('local',v)}
 if(c==='stamp')return getStamp(v);
 if(c==='bake'&&v===5&&a.bakeDay!==S.day){
 if(full())return warn(tr('Enerjin dolu.|Energy full.|Energía llena.|Energie voll.|Énergie pleine.|Energia cheia.'));
 let n=Math.abs(heat()-50)<=13?20:8;return purchase(0,()=>{Energy.add(n);a.bakeDay=S.day;a.baked=n})
 }
 if(c==='bid'&&v===1&&a.saleDay!==S.day&&FISH[id]&&!S.favorites[id]&&Inv.count(['bag'],id)>0){
 return purchase(0,()=>{let n=FISH[id].base_price*2;Inv.remove(['bag'],id,1);S.cash+=n;S.stats.totalSales+=n;S.stats.marketSales+=n;S.stats.fishSoldMarket++;S.today.marketIncome+=n;a.saleDay=S.day})
 }
 if(c==='fit'&&v===2&&fittingList()[i])return open('fit',i);
 if(c==='closet'){a.hatsView=!!i;return UI.renderPanel()}
 if(c==='tailor'&&v===2){
 let k=id.startsWith('kh')?'hat':'outfit',q=(k==='hat'?coastHats:coastFits).find(x=>x.id===id);
 if(!q||q.gender&&q.gender!==S.player.gender)return;
 if(!S.wardrobe[k+'s'].includes(id)&&!toastResult(Shop.buyCosmetic(k,id)))return;
 S.player[k]=id;Save.now();UI.renderPanel(true);return
 }
 if((c==='figure'&&v===3)||(c==='float'&&v===0)){
 let isFig=v===3,b=S.boats.active;if(!Number.isInteger(i)||i<0||i>=(isFig?4:6))return;if(isFig&&(!b||Fleet.onMission(b)))return warn(_t('sys.tekne_gerekli'));
 let own=isFig?a.figures:a.floats;
 return purchase(own.includes(i)?0:isFig?175+i*110:22+i*18,()=>{
 if(!own.includes(i))own.push(i);
 if(isFig)a.prows[b]=a.prows[b]===i?-1:i;else a.float=a.float===i?-1:i
 })
 }
}

// Small postcards double as the fast-travel buttons for the original town.
const harborNames=()=>tr('Liman|Port|Puerto|Hafen|Port|Porto'),previews=[];
function postcard(i){
 if(!previews[i]){
 let [cv,g]=mkCanvas(240,100),n=stills.get(i)||construct(i);
 g.imageSmoothingEnabled=false;g.scale(.375,.375);g.translate(0,-18);
 paintSet(g,n);
 g.drawImage(n.top,0,0);previews[i]=cv.toDataURL()
 }return previews[i]
}
function harborGuide(){
 const notes='6 şamandıra/Günlük balık satışı ×2/16 kıyafet · 8 şapka/4 pruva süsü/16 ev eşyası/Günlük çörek · +8 veya +20/4 yol arkadaşı|6 floats/Daily fish sale ×2/16 outfits · 8 hats/4 figureheads/16 home pieces/Daily bun · +8 or +20/4 companions|6 flotadores/Venta diaria ×2/16 trajes · 8 gorros/4 mascarones/16 muebles/Bollo diario · +8 o +20/4 amigos|6 Posen/Tagesverkauf ×2/16 Outfits · 8 Hüte/4 Bugfiguren/16 Möbelstücke/Gebäck · +8 oder +20/4 Begleiter|6 flotteurs/Vente du jour ×2/16 tenues · 8 chapeaux/4 figures de proue/16 meubles/Brioche · +8 ou +20/4 amis|6 boias/Venda diária ×2/16 roupas · 8 chapéus/4 figuras de proa/16 móveis/Pão diário · +8 ou +20/4 amigos';
 return entry()+grid(venues.slice(0,7).map((id,i)=>button('visit','<img alt="" src="'+postcard(i)+'"><b>'+esc(venueLabel(i))+'</b><small>'+pick(notes,i)+'</small>',i,'cpVisit'+(D().stamps.includes(i)?' g':''))))
}

// Chart, field notes and local trading
const pages=['atlas','log','rooms','dock','style'], wardrobe=()=>tr('Görünüm|Style|Estilo|Stil|Style|Visual'),money=()=>pay(S.cash)+' '+img('cp_shell',1,'ic')+' '+D().shells;
const need=i=>[0,1,2,3,4][i],found=i=>school(i).filter(f=>D().album[f]).length,bells=()=>Object.keys(D().bells).length;
function lock(i){
 if(i===0)return '';
 if(i===4&&![0,1,2,3].every(k=>D().bells[k]))return bellName()+' · '+bells()+'/4';
 if(i<4&&!D().bells[i-1])return island(i-1)+' · '+bellName();
 if(i>=2&&(!S.boats.active||Fleet.onMission(S.boats.active)))return _t('sys.tekne_gerekli');
 if(i>=3&&Boats.stats(S.boats.active).nav<1)return UPG_TR.navigation+' I';
 if(rodOf().power<need(i))return GEAR_TR.rod+' ≥ '+need(i);
 return ''
}
const shell=n=>img('cp_shell',1,'ic')+' '+n;
const card=(hero,name,desc,cta,own=false)=>`<div class="cpCard ${own?'cpOwn':''}">${hero}<b>${esc(name)}</b><small>${desc}</small>${cta}</div>`,
 row=(hero,name,desc,cta)=>`<div class="cpRow">${hero}<div><b>${esc(name)}</b><small>${desc}</small></div>${cta}</div>`,
 hero=i=>pix(Atlas.url('cp:item'+i,()=>item(i)), 'hero'),
 grid=a=>'<div class="cpGrid">'+a.join('')+'</div>',
 story=(n,txt)=>`<div class="cpStory">${pix(portraitUrl(n.look,2))}<div><b>${esc(n.name)}</b><br>${esc(txt)}</div></div>`;
const chartPos=[[67,49],[194,27],[278,80],[157,112],[44,115]];
function chart(){
 let p=new PB(342,163);Harbour.water(p,['#61ced1','#237f98','#255578'],'sunny');
 for(let k=0;k<300;k++){let x=ihash(k,3,8)*342,y=ihash(4,k,8)*163;p.rect(x,y,k%7+1,1,k%3?'#7fcacc':'#9fe1d8')}
 for(let j=0;j<5;j++){
 let [x,y]=chartPos[j],c=paintSets[j];let [X,Y]=chartPos[(j+1)%5];
 for(let a=0;a<1;a+=.055)p.rect(lerp(x,X,a),lerp(y,Y,a)+Math.sin(a*Math.PI)*12,3,2,cream);
 for(let k=0;k<4;k++)p.ellipse(x,y+4-k,39-k*3,14-k*2,[mint,cream,honey,themes[j]][k]);
 for(let k=-1;k<=1;k++){let X=x+16*k;if(j===3)pine(p,X,y,21+3*k,teal,navy,true);else if(j===0||j===2)palm(p,X,y,16+4*k,k);else treeRound(p,X,y,10,c[1],c[0])}
 if(j===3||j===0)lighthouse(p,x-5,y+2,22,cream,c[2]);else if(j===4)stamp(p,'star',x,y-10);else house(p,x-9,y+4,18,13,cream,c[2])
 }
 for(let j=0;j<8;j++){let a=j*Math.PI/4;p.poly([[293+Math.cos(a)*24,26+Math.sin(a)*24],[293+Math.cos(a+1.57)*4,26+Math.sin(a+1.57)*4],[293-Math.cos(a+1.57)*4,26-Math.sin(a+1.57)*4]],j%2?gold:cream)}
 stamp(p,'cp',293,26);p.poly([[147,74],[158,58],[158,74]],cream);p.poly([[160,74],[160,62],[173,74]],rose);p.poly([[142,76],[176,76],[169,82],[149,82]],oak);return p
}
const chartHint=()=>tr('Şeride dokun, sedef topla. Kayalar yavaşlatır.|Tap a lane for nacre. Rocks slow you down.|Toca el carril. Las rocas frenan.|Spur antippen. Felsen bremsen.|Touche une voie. Les rochers freinent.|Toque na faixa. Rochas reduzem a velocidade.');
function atlas(i){
 let req=lock(i),ride=S.boats.active&&!Fleet.onMission(S.boats.active)?BOAT[S.boats.active].name:tr('Posta yelkenlisi|Mail boat|Barco postal|Postboot|Navire postal|Barco postal');
 return `<div class="cpStrip">${button("page",img("star",1)+" "+harborNames(),"harbour","g")}${[5,6].map(k=>button('district',img(k===5?'shop':'farm_bus',1)+' '+island(k),k)).join('')}${button('page',img('wardrobe',1)+' '+wardrobe(),'style')}</div><div class="cpSplit"><div class="cpMap">${pix(Atlas.url('cp:chart',chart))}${chartPos.map(([x,y],j)=>`<button class="${i===j?'on':''}" style="left:${x/3.42}%;top:${(y+19)/1.63}%" data-a="cp" data-c="isle" data-i="${j}">${img(D().bells[j]?'check':lock(j)?'lock':'anchor',1)} ${island(j)}</button>`).join('')}</div><div class="cpSide"><h3>${island(i)}</h3>${img('fishI',1)} ${found(i)}/4 · ${img('decor_ruzgar_cani',1)} ${bells()}/5<p>${req?img('lock',1)+' '+esc(req):esc(ride)+' · '+L(12)}</p>${req?button('page',L(2),'log'):button('sail',img('boat',2)+' '+L(15),i,'g big')}<p>${req?tr('Önceki adanın çanlarını çal. Dükkânda ipucu var.|Ring the previous chimes. Ask the shopkeeper for clues.|Toca las campanas anteriores.|Spiele das vorige Windspiel.|Sonne le carillon précédent.|Toque os sinos anteriores.'):chartHint()}</p></div></div>`
}
const instructions=()=>tr('Her adada bir tür yakala. Dükkânda sohbet et, çan sırasını öğren. Sağ uçtaki sandığa her gün uğra.|Catch one species per island. Talk in the shop for the chime code. Check the far chest daily.|Pesca en cada isla. Habla en la tienda para el código. Busca el cofre diario.|Angle auf jeder Insel. Im Laden gibt es den Code. Täglich zur Truhe.|Pêche sur chaque île. Demande le code en boutique. Coffre quotidien à droite.|Pesque em cada ilha. Pergunte na loja pelo código. Baú diário à direita.');
const sequences=['132','2131','3123','23132','123213'];
let tones='';
function openBell(i){tones='';open('bell',i)}
function journal(){
 let a=D().album;
 return '<div class="cpNav">'+button('reef',img('fishI',2)+' '+museumName(),0,'g')+'</div>'+story(residents[0],instructions())+row(img('cp_shell',2),shellLabel()+' × '+D().shells, tr('Sefer / en iyi|Voyages / best|Viajes / récord|Reisen / Rekord|Voyages / record|Viagens / recorde')+' · '+D().rides+' / '+D().best+' · '+Object.keys(a).length+'/20',button('atlas',L(1)))+
 [0,1,2,3,4].map(i=>`<h4>${island(i)} · ${found(i)}/4 ${found(i)===4?button('pageFlag',pennant(),i,'g'):''} ${D().bells[i]?'✓':D().quests[i]?sequences[i]:''}</h4>`+grid(school(i).map(id=>{
 let r=a[id],f=FISH[id];return card(pix((r?fishSprite(id):fishSil(id)).toDataURL(),'hero'),r?f.name_tr:'???',r?r.n+' × · '+r.cm+' cm · '+fmtKg(r.kg):BAND_TR[f.preferred_cast_band]+' · '+img('rod_light',1)+' '+f.minimum_rod_power, r?pay(f.base_price):BAIT[f.favored_baits[0]].name,!!r)}))).join('')
}
const requests='Sığlıkta parlayan gümüş pulları gördün mü? Kayıt defterine adadan bir tür ekle./Bahçemde her çiçek bir balığın adını taşır. Buradan bir balık çiz bana./Resifin rengini ancak bir balığın pullarında yakalayabilirsin. Birini bul./Fenerin sis düdüğü sustu. Burada bir balık yakalarsan çanları birlikte uyandırırız./Beş adayı birleştiren son sesi arıyorum. Atolde bir tür keşfet./Dalgadan ilham alan kesimlerimi dene. Her görünümü ayrı saklarım./Evin güneş alan tarafında limon ağacına yer aç./Ağa takılan sedefler teknenin hızından daha değerli olabilir./Derinde ışıklı yem kullan. Kıyıda krill daha iyi iş görür./Sedef tozu, sırrıma o deniz rengini veriyor./Fidanlarım tuza dayanır. Bir tanesini salona götür./Bir demlik, bir günlük yorgunluğu alır./Adaların ilk haritasını dedem çizdi. Beşinciyi gündüz göremezmiş.|Show me one species from this island in your log./Each flower here bears a fish name. Find one local fish./Catch a fish to show me the colors of our reef./Catch a local fish to wake the chimes./Find a species here for the last sound of the atoll./I keep a separate look for each character./Make room for a lemon tree by the window./A net makes it easier to gather nacre./Use glow bait in deep water, krill in the shallows./Nacre gives my glaze its sea color./My plants can handle the salt air./One pot of tea per day./My grandfather charted these islands. He drew the fifth under moonlight.|Muéstrame un pez de la isla./Cada flor lleva el nombre de un pez. Pesca uno aquí./Pesca un pez del arrecife para ver sus colores./Pesca un pez para despertar las campanas./Descubre una especie del atolón./Guardo un estilo para cada personaje./Pon un limonero junto a la ventana./Una red ayuda a recoger nácar./Usa cebo luminoso en aguas profundas y krill en la orilla./El nácar da color al esmalte./Mis plantas resisten la sal./Una tetera al día./Mi abuelo dibujó la quinta isla bajo la luna.|Zeig mir einen Fisch von hier./Jede Blume trägt einen Fischnamen. Fange einen Fisch hier./Zeig mir mit einem Fang die Farben des Riffs./Wecke die Glocken mit einem Fang./Entdecke eine Art im Atoll./Ich merke mir jeden Stil./Ein Zitronenbaum passt ans Fenster./Ein Netz hilft beim Sammeln von Perlmutt./Leuchtköder für die Tiefe, Krill am Ufer./Perlmutt färbt meine Glasur./Meine Pflanzen vertragen Salz./Eine Kanne Tee am Tag./Mein Opa zeichnete die fünfte Insel bei Mondlicht.|Montre-moi un poisson du coin./Chaque fleur porte un nom de poisson. Prends-en un ici./Pêche pour voir les couleurs du récif./Une prise réveillera le carillon./Découvre une espèce du lagon./Je garde un style par personnage./Place un citronnier près de la fenêtre./Un filet aide à ramasser la nacre./Leurre lumineux au fond, krill au bord./Ma glaçure doit sa couleur à la nacre./Mes plantes supportent le sel./Une théière par jour./Mon grand-père a dessiné la dernière île au clair de lune.|Mostre um peixe da ilha./Cada flor tem o nome de um peixe. Pesque um aqui./Pesque para ver as cores do recife./Acorde os sinos com uma captura./Descubra uma espécie no atol./Guardo um visual por personagem./Ponha um limoeiro junto à janela./A rede ajuda a colher nácar./Use isca luminosa no fundo e krill na margem./O nácar dá cor ao meu esmalte./Minhas plantas resistem ao sal./Uma chaleira por dia./Meu avô desenhou a quinta ilha ao luar.';
function talk(i){
 const npc=residents[i],ok=D().quests[i];let s=story(npc,pick(requests,i));
 if(i<5)return s+row(img('decor_ruzgar_cani',2),island(i),L(13)+' · '+Math.min(found(i),1)+'/1',ok?'<b>'+sequences[i]+' ✓</b>':button('quest',L(22)+' +'+shell(4),i,'g'))+instructions();
 return s+button('trade',pick(shopLabels,i),'','g')
}
const roomCost=[0,740,2450],price=i=>[0,195,230,0,290,970,0,120,250,0,185,320,0,135,430,0,410,720,810,280,560,330,680,1050,...furnitureCost][i]||0;
function rooms(){
 return '<div class="cpNav">'+button('reef',img('fishI',1)+' '+museumName(),0,'g')+'</div>'+[0,1,2].map((r)=>row(pix(Atlas.url('cp:roomprev'+r,()=>roomArt(r,r,false)),'cpShip'),pick(roomNames,r),D().layout.filter(q=>q.r===r).length+' · '+(r===0?L(12):r<=D().room?'✓':pay(roomCost[r])),r<=D().room?button('room',L(7),r,'g'):r===D().room+1?button('expand',L(18),r):img('lock',2))).join('')+
 row(img('energy',2),tr('Dinlen|Rest|Descanso|Pause|Repos|Descansar'),'+'+(5+5*D().room)+' · '+tr('Günde bir|Daily|Diario|Täglich|Par jour|Diário'),D().rest===S.day?'✓':button('rest',img('sleep',2)))+button('home',_t('world.ev'))
}
function catalog(ids=fw.map((_,i)=>i).filter(i=>i<40||D().owned.includes(i)),sale=0){
 let edit=Game.scene===room;
 return (edit?`<div class="cpStrip">${themes.map((c,i)=>button('paint','<span style="background:'+c+';width:2.6em;height:1.1em;display:block;border:1px solid #4c3b30"></span>',i,D().paint[room.r]===i?'g':'')).join('')}</div>`:'')+
 grid(ids.map(i=>{let own=D().owned.includes(i),q=D().layout.find(o=>o.i===i);return card(hero(i),plaque(i),q?pick(roomNames,q.r):own?'✓':pay(Math.floor(price(i)*(1-sale))),own?(edit?button('place',L(19),i,'g'):button('page',L(4),'rooms')):button('furn',L(8),i),own)}))
}
let draft=null,draftStyles={};
function profile(){
 const o=draft;
 const s=(k,a)=>`<div class="cc"><span>${_t(k==='skin'?'ui.ten':'ui.sac_rengi')}</span><div class="opts">${a.map(([c],i)=>button(k,'<span style="display:block;width:1.3em;height:1.3em;background:'+c+'"></span>',i,o[k]===i?'on':'')).join('')}</div></div>`;
 return `<div class="cpProfile"><div>${pix(portraitUrl(o,2))}<br>${pix(Atlas.url('cp:pose'+lookKey(o),()=>personPB(o,'idle0'),4))}</div><div>${gender(o)+hairMenu(o)+s('skin',SKINS)+s('hairColor',HAIR_COLORS)}<div class="cc"><span>${_t('ui.beden')}</span><div class="opts">${BODY_TYPES.map((n,i)=>button('body',n,i,o.body===i?'on':'')).join('')}</div></div><div class="opts">${outfits(o,false).map(q=>button('outfit',q.name,q.id,o.outfit===q.id?'on':'')).join('')}</div><br><div class="opts">${HATS.filter(h=>S.wardrobe.hats.includes(h.id)).map(h=>button('hat',h.name,h.id,o.hat===h.id?'on':'')).join('')}</div></div></div>`
}
const coatLabel=()=>tr('Kaplamalar|Paintwork|Pinturas|Lackierung|Peintures|Pinturas');
function skins(){
 const b=S.boats.active;if(!b)return dock();
 return grid(BOAT_COLORS.filter(x=>x.price||S.cosmetics.boatColors.includes(x.id)).sort((a,b)=>+coats.includes(b.id)-+coats.includes(a.id)).map(({id,name,price})=>{
 let cfg={...boatCfgOf(b),color:id},own=S.cosmetics.boatColors.includes(id),on=S.boats.byId[b].color===id;
 let pic=Atlas.url('cp:skin'+b+JSON.stringify(cfg),()=>{let q=boatParts(b,cfg),p=new PB(q.w,q.h);p.blit(q.back,0,0);p.blit(q.front,0,0);return p});
 return card(pix(pic,'hero'),name,own?'✓':pay(price),button('coat',on?L(10):own?L(9):L(8),id,on?'g':''),own)
 }))
}
function dock(){
 let b=S.boats.active;
 let html='<div class="cpNav">'+button('yard',_t('world.bora_nin_tekne_atolyesi'),'','g')+button('sea',img('map',2)+' '+dockName())+'</div>';
 if(b){html+=row(pix(boatThumb(b),'cpShip'),BOAT[b].name,UPG_TR.motor+' '+ROMAN_S[Boats.stats(b).motor],button('page',img('paint',2)+' '+coatLabel(),'coats','g'));
 html+=grid(modIDs.map((id,i)=>{let own=D().mods[b]?.[id],on=mod(id);return card(img(['upg_motor','sensing','auto1','decor_gaz_lambasi','decor_sampiyon_flama','boat'][i],2),pick(modNames,i),pick(modTip,i),button('mod',on?'✓ '+L(10):own?L(9):pay(modPrices[i]),i,on?'g':''),own)}))}
 return html+grid(BOATS.map(q=>card(pix(boatThumb(q.id),'hero'),q.name,UPG_TR.motor+' '+ROMAN_S[q.default_motor],button('boat',q.id===b?L(10):Boats.owned(q.id)?L(9):pay(q.price),q.id,q.id===b?'g':''),Boats.owned(q.id))))
}
const native=(p,txt)=>`<button class="btn g" data-a="openPanel" data-p="${p}">${txt}</button>`;
const shopList={1:[7,8,13,19],6:[1,2,4,5,16,17,18,21],9:[9,10,11,14,20,22],10:[6,7,8,19]};
const special=[10,11,14,17,18,20,21,22,23],cost=i=>4+special.indexOf(i)*2;
function store(i){
 const name=pick(shopLabels,i);
 let s=story(residents[i],i<5?instructions():pick(requests,i));
 if(i<5)s+=button('talk',L(14)+' · '+bellName(),i,'g')+' ';
 if(shopList[i])return s+catalog(shopList[i],.2);
 if(i===0||i===4)return s+grid(special.filter(k=>i===4?k>18:k<=18).map(k=>card(hero(k),pick(furniture,k),shell(cost(k)),D().owned.includes(k)?'✓':button('craft',L(3),k,'g'))))+
 row(img('cp_shell',2),shellLabel(),shell(3)+' → '+pay(18),button('redeem',L(17)));
 if(i===3){let stock=fids.filter(f=>Inv.count(Market.sources(false),f)>0&&!S.favorites[f]);return s+stock.map(f=>row(pix(fishUrl(f,1)),FISH[f].name_tr,'× '+Inv.count(Market.sources(false),f),button('sell',pay(Math.round(FISH[f].base_price*1.2)),f,'g'))).join('')+native('FishMarket',_t('world.nihat_in_balik_hali'))}
 if(i===2)return s+rodIDs.map((id,j)=>{let o=RODS.find(x=>x.id===id),state=Shop.gearState('rod',id);
 return row(img('rod_'+id,2),o.name, _t('ui.guc_n_n_enerji_atis',[o.power,o.energy,Math.floor(Energy.cap()/o.energy)])+' · '+['−1 '+img('energy',1),BAND_TR.far+' +35%',img('fishI',1)+' IV+ +35%'][j],state==='equipped'?'✓':state==='locked'?img('lock',1)+RODS[[0,2,4][j]].name:button('rod',state==='owned'?L(9):pay(o.price),id))}).join('')+native('TackleShop',_t('world.zeynep_in_olta_dukkani'));
 if(i===5)return s+button('page',wardrobe(),'style','g')+grid(OUTFITS.filter(o=>o.gender&&o.gender===(S.player.gender||'m')).map(o=>card(pix(Atlas.url('cp:cloth'+lookKey(S.player)+o.id,()=>personPB({...S.player,outfit:o.id},'idle0'),3),'hero'),o.name,'',S.wardrobe.outfits.includes(o.id)?button('outfitNow',L(9),o.id):button('suit',pay(o.price),o.id))));
 if(i===7)return s+dock();
 if(i===8)return s+baitIDs.map(id=>row(img('bait_'+id,2),BAIT[id].name,BAIT_HINT[id]+' · × '+S.baitStock[id],button('bait','5 × '+pay(Shop.baitCost(id,5)),id))).join('');
 if(i===11)return s+row(img('decor_cay_seti',2),name,'+18 '+img('energy',1),D().tea===S.day?'✓':button('tea',pay(22),'','g'));
 return s+journal()
}
function setPage(page,i=0){
 if(page==='style'){draft=deepClone(S.player);draftStyles=deepClone(D().styles)}
 if(page==='atlas')i=clamp(i,0,4);
 open(page,i)
}
UI.P.Compass=function({page,i=0}){
 const label={fit:tryLabel()+' · '+venueLabel(2),harbour:REGION.sakin_liman.name,local:localTitle(i),stamps:passportName(),pals:localTitle(6),specimen:museumName(),coats:coatLabel(),atlas:title(),log:L(2),rooms:L(4),catalog:L(19),style:wardrobe(),dock:L(5),store:pick(shopLabels,i),talk:residents[i]?.name,bell:bellName()}[page];
 let h='';
 if(page==='atlas')h=atlas(i)+entry();
 if(page==='fit')h=mirror(i);
 if(page==='harbour')h=harborGuide();
 if(page==='local'){h=localShop(i);if(i===5)ovenLoop()}
 if(page==='stamps')h=passport();
 if(page==='pals')h=palPage();
 if(page==='log')h=journal();if(page==='specimen')h=displaySchool(i);
 if(page==='rooms')h=rooms();
 if(page==='catalog')h=catalog();
 if(page==='style')h=profile();
 if(page==='dock')h=dock();if(page==='coats')h=skins();
 if(page==='store')h=store(i);
 if(page==='talk')h=talk(i);
 if(page==='bell'){
 const ok=D().bells[i],s=sequences[i];
 h=story(residents[i],ok?island(i)+' ✓':D().quests[i]?tr('Sırayla dokun|Tap in order|Toca en orden|Der Reihe nach|Dans cet ordre|Toque na ordem')+' · '+s.split('').join('   '):instructions());
 if(!ok&&D().quests[i])h+='<h3 style="text-align:center">'+(tones.padEnd(s.length,'·').split('').join('   '))+'</h3><div class="cpNav">'+[1,2,3].map(x=>button('tone',img('decor_ruzgar_cani',3)+' '+x,x,'big')).join('')+'</div>';
 if(ok)h+=row(img('star',2),island(i),i===4?title()+' ✓':island(i+1),button('isle',L(1),(i+1)%5,'g'))
 }
 let foot='<div class="cpNav">'+(page==='style'?button('apply',L(16),'','g'):'')+pages.slice(0,4).map((p,k)=>button('page',img(['cp','book','home','boat'][k],1)+' '+L([1,2,4,5][k]),p,p===page?'g':'')).join('')+'<span class="cpNum">'+money()+'</span></div>';
 return {title:label,html:h,foot,icon:'cp',cls:'wide cp'}
};
const oldNew=newState;
newState=function(l){let s=oldNew(l);s.player.gender=s.player.gender||'m';return s};
const mig=Save.migrate;Save.migrate=function(st){
 let s=mig.call(this,st);s.compass.v=2;for(let id of ['cp0','cp1'])if(!s.wardrobe.outfits.includes(id))s.wardrobe.outfits.push(id);
 return s
};
const val=Save.validate;Save.validate=function(st){
 let e=val.call(this,st),a=st.compass;
 const uniqueRange=(list,n)=>Array.isArray(list)&&list.length<=n&&new Set(list).size===list.length&&list.every(i=>Number.isInteger(i)&&i>=0&&i<n);
 if(!a||!uniqueRange(a.owned,68)||!uniqueRange(a.floats,6)||!uniqueRange(a.figures,4)||!uniqueRange(a.stamps,28)||a.float!==-1&&!a.floats.includes(a.float)||!a.prows||typeof a.prows!=='object'||Object.values(a.prows).some(i=>i!==-1&&!a.figures.includes(i))||a.pal>Math.floor(a.stamps.length/7)||a.grand&&a.stamps.length<28)e.push('KiyiStock');
 if(!a||!Array.isArray(a.stamps)||a.stamps.some(v=>!Number.isInteger(v)||v<0||v>27||!Array.isArray(a.owned)||!a.owned.includes(v+40))||new Set(a.stamps).size!==a.stamps.length||!Array.isArray(a.floats)||!Array.isArray(a.figures)||!a.prows||!Number.isInteger(a.pal)||a.pal< -1||a.pal>3)e.push('Kiyi');
 if(!a||!Array.isArray(a.owned)||!Array.isArray(a.layout)||!Number.isInteger(a.shells)||a.shells<0||!Number.isInteger(a.room)||a.room<0||a.room>2||a.layout.some(o=>!o||!fw[o.i]||!a.owned.includes(o.i)||!Number.isFinite(o.x)||!Number.isFinite(o.y)||o.r>a.room)||new Set(a.layout.map(o=>o?.i)).size!==a.layout.length)e.push('Compass');
 return e
};
function changeLook(k,v){
 let cc=Game.scene===cpCC,o=cc?cpCC.look:draft;
 if(!o)return;
 if(k==='gender'){
 if(o.gender===v)return;
 if(!cc){const prev=deepClone(o);delete prev.name;draftStyles[o.gender||'m']=prev}
 const keep=!cc&&draftStyles[v];Object.assign(o,keep||{gender:v,hair:v==='f'?8:0,body:v==='f'?0:1,hat:'none',outfit:v==='f'?'cp0':'cp1'});o.gender=v
 }else{o[k]=['hat','outfit'].includes(k)?v:+v}
 if(cc){let z=UI.sceneui.querySelector('.scroll'),top=z?.scrollTop;UI.charCreator(cpCC);let n=UI.sceneui.querySelector('.scroll');if(n)n.scrollTop=top||0}else UI.renderPanel(true)
}
function toastResult(r){if(!r?.ok)warn(r?.msg||_t('sys.paran_yetmiyor'));return r?.ok}
const full=()=>{Energy.sync();return S.energy>=Energy.cap()};
UI.A.cp=function(d){
 const c=d.c,id=d.i,i=Number(id),a=Dsafe(),sc=Game.scene,b=S?.boats.active;
 function Dsafe(){return S?.compass}
 if(['gender','hair','skin','hairColor','hat','body','outfit'].includes(c))return changeLook(c,id);
 if(!a)return;
 if(['fit','stamp','local','pal','tailor','closet','bake','float','figure','bid','grand'].includes(c))return localAct(c,id,i,sc);
 if(c==='apply'){Object.assign(S.player,draft);a.styles=draftStyles;Save.now();UI.closePanel();return}
 if(c==='reef')return go('ReefGallery',{i});
 if(c==='pageFlag')return open('specimen',i);
 if(c==='reefinfo')return reef.interact();
 if(c==='tank'){reef.x=((reef.i+i+5)%5)*640+320;reef.target=null;reef.move=0;reef.update(0);return}
 if(c==='flag'&&found(i)===4)return purchase(0,()=>{a.flag=a.flag===i?-1:i;Atlas.drop('boat:');Atlas.drop('bthumb:')});
 if(c==='leave')return sc.leave();
 if(c==='act'||c==='trade')return sc.interact();
 if(c==='talk')return open('talk',counter.q.shop);
 if(c==='page')return setPage(id);
 if(c==='atlas'||c==='isle')return setPage('atlas',c==='isle'?i:sc===street&&sc.i<5?sc.i:0);
 if(c==='visit'&&Number.isInteger(i)&&i>=0&&i<7&&!Fishing.locked()){let door=TOWN_DOORS.find(q=>q.id===venues[i]);go('Town',{at:door.id});Game.scene.interact(door);return}
 if(c==='district')return goLand(i);
 if(c==='sail'){let why=lock(i);if(why)return warn(why);if(a.visited[i]&&Game.scene===street&&street.i===i)return UI.closePanel();return go('Sailing',{i})}
 if(c==='auto')return sail.arrive();
 if(c==='lane')return sail.input(i);
 if(c==='quest'){
 if(!found(i))return warn(island(i)+' · '+L(13));
 if(!a.quests[i])purchase(0,()=>{a.quests[i]=1;a.shells+=4});UI.renderPanel(true);return
 }
 if(c==='tone'){
 let k=UI.args.i;if(!a.quests[k]||a.bells[k])return;tones+=id;
 if(!sequences[k].startsWith(tones)){tones='';Sound.sfx('error')}
 else if(tones===sequences[k]){purchase(0,()=>{a.bells[k]=1;a.shells+=6;if(k===4){if(!a.owned.includes(23))a.owned.push(23);if(!S.cosmetics.boatColors.includes(coats[4]))S.cosmetics.boatColors.push(coats[4])}});Sound.sfx('fanfare');UI.toastNow(k===4?pick(furniture,23)+' · '+pick(paintNames,4):'+6 '+shellLabel(),'good','star')}
 UI.renderPanel(true);return
 }
 if(c==='rooms'||c==='catalog')return open(c);
 if(c==='room'&&i<=a.room)return go('CabinRoom',{r:i});
 if(c==='home')return go('Home');
 if(c==='expand'&&i===a.room+1)return UI.buy(pick(roomNames,i),'home',roomCost[i],L(18),()=>({ok:!!purchase(roomCost[i],()=>a.room=i)}));
 if(c==='furn'&&i>=0&&i<40&&!a.owned.includes(i)){let priceNow=Math.floor(price(i)*(['store','local'].includes(UI.args.page) ? .8 : 1));return purchase(priceNow,()=>a.owned.push(i))}
 if(c==='place'&&a.owned.includes(i)){UI.closePanel();room.select(i);return}
 if(c==='paint')return purchase(0,()=>a.paint[room.r]=i);
 if(c==='pack'&&room.sel!=null){purchase(0,()=>a.layout=a.layout.filter(o=>o.i!==room.sel));room.sel=null;room.bar();return}
 if(c==='cancel'){room.sel=null;room.bar();return}
 if(c==='rotate'){room.flip=!room.flip;let o=a.layout.find(q=>q.i===room.sel);if(o)purchase(0,()=>o.flip=room.flip);return}
 if(c==='yard'){S.flags.sawBoatyard=true;
 if(!inTownLike()){let d=TOWN_DOORS.find(x=>x.id==='yard');go('ShopRoom',{q:{...d,npc:NPCS[d.npc]},from:'Town'})}
 return UI.openPanel('Boatyard')}
 if(c==='sea'){if(b&&Fleet.onMission(b))return warn(_t('scene.aktif_tekne_filo_gorevinde'));if(!b)return warn(_t('sys.tekne_gerekli'));return go('SeaMap',{})}
 if(c==='boat'){
 if(Fleet.onMission(id))return warn(_t('scene.aktif_tekne_filo_gorevinde'));
 if(Boats.owned(id))return toastResult(Boats.setActive(id));
 return UI.buy(BOAT[id].name,'boat',BOAT[id].price,L(5),()=>{let r=Boats.buy(id);if(r.ok)Boats.setActive(id);return r})
 }
 if(c==='coat'&&b){
 if(Fleet.onMission(b))return warn(_t('scene.aktif_tekne_filo_gorevinde'));
 let q=BOAT_COLORS.find(x=>x.id===id);
 if(S.cosmetics.boatColors.includes(id))return Boats.setColor(b,id);
 return UI.buy(q.name,'bc_'+id,q.price,BOAT[b].name,()=>{let r=Shop.buyCosmetic('boatColor',id);if(r.ok)Boats.setColor(b,id);return r})
 }
 if(c==='mod'&&b){if(Fleet.onMission(b))return warn(_t('scene.aktif_tekne_filo_gorevinde'));let k=modIDs[i],m=a.mods[b]||(a.mods[b]={});return purchase(m[k]?0:modPrices[i],()=>{m[k]=m[k]===1?2:1;Atlas.drop('bthumb:'+b);Atlas.drop('boat:'+b)})}
 if(c==='craft'&&!a.owned.includes(i))return purchase(0,()=>a.owned.push(i),cost(i));
 if(c==='redeem')return purchase(0,()=>{S.cash+=18},3);
 if(c==='sell'&&!S.favorites[id]&&Inv.count(Market.sources(false),id)>0)return purchase(0,()=>{let n=Math.round(FISH[id].base_price*1.2);Inv.remove(Market.sources(false),id,1);S.cash+=n;S.stats.totalSales+=n;S.stats.marketSales+=n;S.stats.fishSoldMarket++;S.today.marketIncome+=n});
 if(c==='rod'){if(Shop.owns('rod',id))return Shop.equip('rod',id);return UI.A.buyGear.call(UI,{k:'rod',id})}
 if(c==='suit')return toastResult(Shop.buyCosmetic('outfit',id));
 if(c==='outfitNow')return UI.A.wear.call(UI,{k:'outfit',id});
 if(c==='bait')return toastResult(Shop.buyBait(id,5));
 if((c==='tea'||c==='rest')&&a[c]!==S.day){
 if(full())return warn(tr('Enerjin dolu.|Energy full.|Energía llena.|Energie voll.|Énergie pleine.|Energia cheia.'));
 return purchase(c==='tea'?22:0,()=>{a[c]=S.day;Energy.add(c==='tea'?18:5+a.room*5)})
 }
};
for(let k of ['townBar','homeBar','farmTownBar']){
 let old=UI[k];UI[k]=function(sc){old.call(UI,sc);let right=UI.bottom.querySelector('.br');if(right&&!right.querySelector('.cpHub'))right.insertAdjacentHTML('afterbegin',button(k==='homeBar'?'rooms':'atlas',img(k==='homeBar'?'decor':'cp',2)+'<span>'+ (k==='homeBar'?L(4):L(0))+'</span>','','cpHub'))}
}
for(let [k,page] of Object.entries({TackleShop:'atlas',FishMarket:'atlas',Bakery:'atlas',Teahouse:'atlas',TownMap:'atlas',FarmGuide:'atlas',Wardrobe:'style',Decor:'rooms',Boatyard:'dock',HomeGoods:'rooms',Encyclopedia:'log',Boutique:'style'})){
 let prev=UI.P[k];if(!prev)continue;UI.P[k]=function(...args){const p=prev.apply(this,args);
 if(!S.trip&&!Fishing.ctx&&!['Sailing','MainMenu'].includes(Game.sceneName)){
 let c=['TownMap','FarmGuide'].includes(k)?button('district',island(k==='FarmGuide'?6:5),k==='FarmGuide'?6:5):'';
 if(Game.scene===counter&&counter.v<7)c+=button('local',img('star',1)+' '+localTitle(counter.v));
 p.html='<div class="cpNav">'+button('page',img('cp',1)+' '+({atlas:title(),style:wardrobe(),rooms:L(4),dock:L(5),log:title()})[page],page,'g')+c+'</div>'+p.html}
 return p}
}
const navOld=UI.fishBarUpdate;UI.fishBarUpdate=function(){navOld.call(this);if(Game.scene===lakeScene&&lakeScene.isles){let e=UI.bottom.querySelector('.v5x');if(e)e.textContent=L(21)}};
const dayOld=Dayparts.scene;Dayparts.scene=function(){return [street,counter,room,sail,reef].includes(Game.scene)?RT.light():dayOld.call(this)};
const oldRL=UI.relocalize;UI.relocalize=function(){oldRL.call(UI);let sc=Game.scene;if(sc===street){sc.pts=points(sc.i);sc.near=sc.pts[sc.near?.k]}if([street,counter,room,sail,reef].includes(sc))sc.bar()};
// Keep the original save intact. Only a fresh Compass profile can inherit its old slot.
const idbGet=Save.idbGet.bind(Save),idbPut=Save.idbPut.bind(Save),readAll=Save.readAll;
const legacyLS=Save.LS;
for(const k of ['LS','LSB','LSP'])Save[k]+='_kiyi';
Save.idbGet=k=>idbGet('kiyi_'+k);
Save.idbPut=(k,v)=>idbPut('kiyi_'+k,v);
Save.readAll=async function(){
 const list=await readAll.call(this);
 if(!list.length)for(const str of [await idbGet('pusula_main'),this.lsGet(legacyLS+'_pusula')])if(str)list.push({src:'VC25',str,...this.unpack(str)});
 if(!list.length)for(const str of [await idbGet('main'),this.lsGet(legacyLS)])if(str)list.push({src:'VC24',str,...this.unpack(str)});
 return list
};
function track(name,p){
 if(!S.compass||['MainMenu','CharacterCreator','Sailing'].includes(name))return;
 let last=null;
 if(name==='ReefGallery')last={tank:p.i||0};
 if(name==='CabinRoom')last={room:p.r||0};
 if(name==='Isles')last={i:p.i,k:p.k};
 if(name==='FarmLake'&&p.cp!=null)last={i:p.cp,k:3};
 if(name==='ShopRoom'&&p.from==='Isles')last={i:p.i,k:p.q.k};
 if(last||D().last){D().last=last;Save.soon()}
}
function resume(){
 let a=D()?.last;if(!a)return false;
 if(Number.isInteger(a.tank)&&a.tank>=0&&a.tank<=4){go('ReefGallery',{i:a.tank});return true}
 if(Number.isInteger(a.room)&&a.room>=0&&a.room<=D().room){go('CabinRoom',{r:a.room});return true}
 if(Number.isInteger(a.i)&&a.i>=0&&a.i<7&&D().visited[a.i]){goLand(a.i,clamp(a.k|0,0,4));return true}
 return false
}
return {floatLabels,motifs,buddies,plan,follow,venue,venueLabel,animal,floatArt,fig,coastFits,coastHats,plaque,fresh,spots,mod,gender,hairMenu,outfits,item,track,resume}
})();

