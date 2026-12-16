'use strict';
// Meydan ve liman. Statik parçalar genTown'a, duyurular yerelleştirilmiş kasaba önbelleğine gider.
const Quay=(()=>{
 const {box,panel,beam,sign,canopy,pane}=Waterfront;
 const ink='#372d38',teal='#28666b',deep='#1d414e',pine='#346755',copper='#b85c3e',oak='#734135',gold='#f4b954',cream='#ffecc4',snow='#eefaff';
 function tiles(p,x,y,r,h,c,winter){
   for(let i=0;i<h;i++){
     const a=Math.round(r*(.16+.84*(i/h)**1.25));
     for(let j=-a;j<=a;j++){
       const tile=Math.floor((j+((i/5|0)%2)*5)/10);
       const v=j>a*.37?dark(c,.24):ihash(tile,i/5|0,x)<.5?c:light(c,.08);
       p.set(x+j,y+i,Math.abs(j)===a?ink:winter&&j<=-a+4?snow:i%5===4?dark(v,.34):i%5===0?light(v,.23):v);
     }
   }
   beam(p,x-r,y+h-1,2*r+1,6,oak);
   if(winter)p.rect(x-r,y+h-2,2*r+1,3,snow);
 }
 function planter(p,x,y,w,s){
   beam(p,x,y,w,9,copper);beam(p,x-1,y-1,w+2,4,oak);
   for(let i=2;i<w-1;i+=3){
     const a=x+i,b=y-3-Math.floor(ihash(i,x,9)*6);
     p.rect(a-1,b,4,y+1-b,i%2?pine:'#75914a');
     p.rect(a,b-1,2,3,s==='winter'?snow:s==='autumn'?gold:[cream,'#e55646','#fc8d75'][i%5%3]);
     p.set(a+2,b+2,'#aec86b');
   }
 }
 function notices(p,x,g,w,key,s){
   const cx=x+w/2;
   for(const u of [x+4,x+w-10]){beam(p,u,g-98,7,98,oak);box(p,u-2,g-10,11,10,deep,ink);}
   panel(p,x+7,g-85,w-14,53,'#a9693f');
   for(let i=1;i<6;i++)p.rect(x+10,g-83+8*i,w-20,1,'#905439');
   tiles(p,cx,g-128,w/2+3,24,teal,s==='winter');
   sign(p,cx,g-105,w+2,key,deep);
   beam(p,x+2,g-37,w-3,6,oak);planter(p,x+9,g-10,w-18,s);
   if(key==='birlik')for(let j=0;j<3;j++){
     const a=x+11+j*14,b=g-78+(j===1?3:0);
     box(p,a,b,12,22,cream,oak);p.rect(a+5,b,2,3,copper);p.rect(a+2,b+6,8,1,teal);
     p.rect(a+2,b+9,6,1,oak);p.ellipse(a+6,b+15,3,3,j===1?gold:teal);
   }
 }
 function square(p,s){
   const winter=s==='winter';
   // Kireçtaşı kaide ve yeşil bakır çan kulesi.
   const x=1821;
   p.ellipse(x,296,34,5,'#816b59');
   box(p,x-23,151,47,145,'#dfab73',ink,2);
   for(let y=155;y<293;y+=8){
     p.rect(x-21,y,43,7,'#f7d499');
     for(let j=-19+(y%16>7?9:1);j<19;j+=14)p.rect(x+j,y,1,7,'#eab979');
     p.rect(x+11,y,10,7,'#c38960');
   }
   for(const d of [-1,1]){
     beam(p,x+d*19-3,149,6,146,oak);
     beam(p,x+d*14-3,113,6,41,teal);
   }
   for(const y of [151,203,282,290])beam(p,x-26,y,53,7,oak);
   p.ellipse(x,133,7,10,ink);p.ellipse(x,134,6,10,gold);
   p.rect(x-9,139,19,4,oak);p.rect(x-8,139,16,2,gold);p.rect(x-1,143,3,4,ink);p.rect(x-1,113,3,15,ink);
   tiles(p,x,75,33,37,teal,winter);
   p.rect(x-1,55,3,24,deep);p.ellipse(x,74,5,4,gold);
   p.poly([[x+2,55],[x+26,59],[x+2,64]],'#c24c39');p.rect(x+2,56,4,7,cream);
   for(const [r,c] of [[22,ink],[20,teal],[18,gold],[16,cream]])p.ellipse(x,180,r,r,c);
   for(let j=0;j<12;j++){
     const t=j*Math.PI/6;p.rect(x-1+Math.round(13*Math.sin(t)),179+Math.round(13*Math.cos(t)),2,2,oak);
   }
   for(let j=0;j<2;j++){p.line(x,180+j,x-7,173+j,ink);p.line(x,180+j,x+9,174+j,deep);}
   p.ellipse(x,180,2,2,copper);
   for(const v of [x-8,x+7]){p.ellipse(v,227,5,7,oak);pane(p,v-5,226,11,20,oak);}
   panel(p,x-10,255,21,27,teal);p.rect(x-1,258,2,18,cream);
   p.ellipse(x,262,3,3,gold);p.line(x-7,269,x,275,gold);p.line(x+7,269,x,275,gold);
   planter(p,x-22,280,45,s);
   // Şenlik köşkü ve afişler
   const m=1690;
   for(const u of [1654,1720]){beam(p,u,184,8,110,oak);beam(p,u-2,278,12,17,teal);}
   tiles(p,m,146,48,34,copper,winter);sign(p,m,181,92,'meydan',teal);
   canopy(p,1645,201,90,9,'#b24436');
   for(let j=0;j<=58;j++){
     const y=219+Math.round(12*Math.sin(j*Math.PI/58));p.set(1662+j,y,ink);
     if(j%10===4)p.poly([[1659+j,y],[1666+j,y],[1662+j,y+9]],[gold,teal,copper][Math.floor(j/10)%3]);
   }
   panel(p,1652,259,78,36,'#ab5a38');beam(p,1649,255,84,7,oak);
   for(let u=1657;u<1720;u+=21)panel(p,u,265,18,25,teal);
   for(const u of [1654,1704])planter(p,u,247,22,s);
   p.rect(m-2,129,3,20,ink);p.poly([[m,129],[m+19,133],[m,139]],teal);
   // Mermer havuz. Turkuaz sır ve çift kademeli su perdesi.
   const f=1762;
   p.ellipse(f,295,36,6,'#806956');
   for(const [y,r] of [[282,34],[249,17]]){
     if(y===249){box(p,f-5,250,11,32,'#deb586',oak);p.rect(f-3,252,4,29,cream);beam(p,f-9,270,19,6,teal);}
     for(let j=9;j>=0;j--)p.ellipse(f,y+j,r,r/4,j===9?ink:j>6?deep:j>1?'#bd875c':cream);
     p.ellipse(f,y,r-3,r/4-2,teal);p.ellipse(f,y+1,r-5,r/4-3,'#64ced0');
     for(let j=-r+6;j<r-5;j+=7)p.rect(f+j,y+Math.round(Math.sqrt(r*r-j*j)/4)+2,3,2,'#ffe0a2');
   }
   for(const d of [-1,1])for(let i=0;i<30;i++){
     const a=f+d*(13+Math.round(9*Math.sin(i*.052)));
     p.rect(a-1,251+i,3,1,'#4da7bf');p.set(a,251+i,'#baf3e9');
   }
   p.ellipse(f,244,7,7,deep);p.ellipse(f,240,4,5,gold);
   for(let j=-12;j<=12;j++){const y=225+Math.round(j*j*.16);p.rect(f+j,y,1,3,'#74cddd');p.set(f+j,y,snow);}
   p.rect(f-1,225,3,12,'#b5fafc');
 }
 function spray(g,cam,t){
   const x=1762-cam;if(x< -40||x>680||SETTINGS.reduced)return;
   g.fillStyle='#eafff8';
   for(const d of [-1,1])for(let j=0;j<5;j++){
     const k=(j*.2+t*.8)%1;
     g.fillRect(x+d*Math.round(13+9*Math.sin(k*1.55)),251+Math.round(29*k),1,3);
     g.fillRect(x+d*(20+Math.round(k*9)),281-Math.round(Math.sin(k*Math.PI)*6),2,1);
   }
 }
 function jetty(p,g,s){
   for(let x=2379;x<2928;x+=60){
     for(let j=0;j<6;j++)p.line(x+4,g+38+j,x+47,g+3+j,j?oak:'#db995c');
     beam(p,x,g+1,10,63,oak);p.rect(x+1,g+43,8,21,'#314a58');
     for(let j=0;j<3;j++)p.rect(x-1,g+10+3*j,12,2,'#d4a169');
     if((x-2379)%120===0){beam(p,x,g-16,10,17,oak);p.rect(x,g-16,10,3,cream);}
   }
   beam(p,2358,g-5,574,10,'#aa603a');
   for(let x=2362;x<2927;x+=16){p.rect(x,g-4,1,6,oak);p.set(x+3,g-2,cream);}
   for(const x of [2491,2651,2811]){
     beam(p,x-2,g-75,6,70,deep);beam(p,x-6,g-16,14,11,teal);
     box(p,x-7,g-73,16,18,gold,deep,2);p.rect(x-3,g-70,5,11,cream);
     p.poly([[x-10,g-72],[x+1,g-82],[x+12,g-72]],teal);p.rect(x,g-84,2,4,gold);
   }
 }
 return {square,notices,spray,jetty};
})();
