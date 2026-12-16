'use strict';
// Dünya koordinatlarında çizilen kıyı katmanları. Bütün desenler konum tabanlıdır.
const Islets=(()=>{
 const ink='#263849',cream='#fff1ce',foam='#e0fbf6',red='#be4935',brass='#ecae52';
 function mountains(p,y,h,c,seed,ice){
   let a=-40;
   for(let j=0;a<p.w;j++){
     const w=100+Math.floor(ihash(j,seed,2)*137),x=a+Math.floor(w*(.31+.32*ihash(j,seed,1)));
     const t=y-Math.floor(h*(.46+ihash(j,3,seed)*.54)),b=a+w;
     const shade=dark(c,.13),sun=light(c,.18);
     for(let i=a;i<b;i++){
       const u=i<x?(x-i)/(x-a):(i-x)/(b-x);
       const top=Math.round(t+(y-t)*u**1.1+9*(fbm(i*.059,j+seed,3)-.5));
       const cut=Math.min(y,Math.round(top+(y-top)*(.32+.31*Math.sin(i*.043+seed))));
       p.vline(i,top,y,i<x?c:shade);
       if(i<x)p.vline(i,top,cut,sun);
       if(ice&&top<t+h*.21){
         const end=Math.round(top+(t+h*.21-top)*(.35+vnoise(i*.11,seed)));
         p.vline(i,top,end,i<x?'#eef6f2':'#acc9d8');
       }
     }
     a+=Math.round(w*.62);
   }
 }
 function pine(p,x,y,h,s,far=false){
   const w=Math.max(3,Math.round(h*.26)),win=s==='winter';
   const shade=far?'#325966':'#163f45',mid=far?'#477174':'#216058',lit=far?'#689492':s==='autumn'?'#9b9547':'#50865d';
   p.rect(x-1,y-h,3,h,far?shade:'#63463b');
   for(let k=4;k>=0;k--){
     const top=y-h+Math.round(k*h*.144),r=Math.max(2,Math.round(w*(.33+.17*k)));
     for(let i=-r;i<=r;i++){
       const u=Math.abs(i)/r,b=top+Math.round(h*(.34-.06*u)+ihash(i>>1,k,x)*3);
       const a=top+Math.round(u**.8*h*.25);
       p.vline(x+i,a,b,shade);
       p.rect(x+i,a,1,Math.max(1,Math.round((b-a)*(i<1?.74:.4))),mid);
       p.rect(x+i,a,1,1+Math.round((b-a)*.24),win?(i<0?snow:'#96bfcd'):i<0?lit:mid);
     }
   }
 }
 const snow='#ecf6f5';
 function palm(p,x,y,h,d,s){
   const a=x+d,b=y-h;
   for(let i=0;i<h;i++){
     const cx=x+Math.round(d*(i/h)**2),r=i<h*.25?3:2;
     p.rect(cx-r,y-i,2*r+1,1,i%6?'#955940':'#693d37');p.rect(cx-r,y-i,2,1,i%6?'#d7995b':'#805049');
   }
   for(let j=0;j<10;j++){
     const dx=(j%2?1:-1)*(12+Math.floor(ihash(x,j,2)*26)),rise=10+ihash(j,x,3)*24,fall=rise+(j-4)*4;
     for(let i=0;i<=Math.abs(dx);i++){
       const u=i/Math.abs(dx),xx=a+i*Math.sign(dx),yy=Math.round(b-rise*1.6*u+fall*u*u);
       const n=Math.round((2+Math.sin(u*3)*7)*(i%4?.94:.54)*(1-u*.46));
       p.line(xx,yy,xx+Math.sign(dx)*2,yy+n,j<6?'#186456':'#24824f');
       p.rect(xx,yy,1,2,j<5?'#67aa4c':s==='autumn'?'#d6b64b':'#abcf4d');
     }
   }
   for(const i of [-4,0,3])p.ellipse(a+i,b+2+i%3,3,4,i?'#7c492e':'#dc8c3f');
 }
 function shelf(p,a,b,base,h,c,grass,seed,profile='flat'){
   const shades=[light(c,.32),light(c,.13),c,dark(c,.16),dark(c,.32),dark(c,.46)];
   const span=b-a;
   for(let x=a;x<=b;x++){
     const u=(x-a)/span,edge=Math.min(u,1-u);
     const mound=profile==='peak'?Math.sin(Math.PI*u)**.65:profile==='sand'?Math.sin(Math.PI*u)**.5:Math.min(1,(edge*6)**.48);
     const top=Math.round(base-h*mound*(.84+.31*fbm(x*.033,seed,3))+(vnoise(x*.17,seed)-.5)*3);
     const foot=base+Math.round(2*Math.sin(x*.05));
     if(top>foot)continue;
     if(profile==='sand'){
       p.vline(x,top,foot,c);p.rect(x,top,1,3,cream);p.rect(x,foot-2,1,3,'#d69961');
       if(x%9===0)p.rect(x,top+4,3,1,'#e7b673');
     }else{
       const depth=foot-top;
       for(let y=top;y<=foot;y++){
         const k=x+Math.floor((y-base)*.27)+Math.round(Math.sin(y*.17+x*.02)*2);
         const seam=Math.floor((y+vnoise(x*.04,4)*9)/24);
         const band=Math.floor((k+seam*5)/13),t=(k+1300+seam*5)%13;
         const z=ihash(band,seed+seam,7)*1.85+(t>9?1:t<2?-.68:0)+(y>base-8?.85:0)+(u>.68?.86:0);
         const fiss=(y+400+Math.round(x*.12+4*Math.sin(x*.04)))%17;
         p.set(x,y,shades[clamp(Math.floor(z+1+(fiss===0?.86:0)),0,5)]);
       }
       const lip=Math.min(depth,Math.round(2+6*vnoise(x*.1,seed+12)));
       p.rect(x,top,1,lip+1,grass?dark(grass,.3):shades[2]);p.rect(x,top,1,Math.max(1,lip-2),grass||shades[0]);
       if(grass&&x%7<3)p.rect(x,top-2,1,3,grass);
     }
     if(x%19<13)p.rect(x,foot,1,1,foam);
     if(x%29<12)p.set(x,foot+3,'#89cbca');
   }
 }
 function cottage(p,x,y,w,c,winter,roof=red){
   const h=Math.round(w*.62),a=x-(w>>1),b=y-h;
   Waterfront.box(p,a,b,w,h,c,ink);
   for(let i=2;i<w-1;i+=5)p.rect(a+i,b,1,h-1,dark(c,.19));
   p.rect(a+w*.72,b,w*.25,h-1,dark(c,.22));
   p.rect(x+w*.18,b-h*.56,4,h*.56,ink);p.rect(x+w*.18-1,b-h*.56,6,2,cream);
   p.poly([[a-4,b],[x,b-h*.65],[a+w+4,b]],winter?snow:roof);
   p.poly([[a+3,b],[x,b-h*.44],[a+w-4,b]],dark(c,.19));
   p.rect(x-2,b-4,4,4,brass);p.rect(a-3,b,w+6,2,ink);
   for(const z of [a+3,a+w-10]){
     Waterfront.box(p,z,b+5,7,9,'#ffd577',ink);p.rect(z+3,b+5,1,8,ink);p.rect(z+1,b+9,5,1,ink);
   }
   Waterfront.box(p,x-4,y-h*.66,8,Math.ceil(h*.66),dark(roof,.4),ink);
   p.set(x+1,y-4,cream);
   if(w>31){
     p.rect(a+1,b+2,w-2,2,dark(c,.31));p.rect(x-5,y-2,10,2,'#704331');
     p.line(a-3,b-1,x,b-h*.65-1,winter?'#abc8d5':ink);
     p.line(x,b-h*.65-1,a+w+3,b-1,ink);
     p.line(a+1,b-2,x,b-h*.65+1,winter?snow:light(roof,.31));
     p.rect(x-2,b-6,4,5,ink);p.rect(x-1,b-5,2,3,brass);
     for(const z of [a+3,a+w-10]){
        p.rect(z-1,b+14,9,2,dark(c,.52));
        p.rect(z-1,b+14,9,1,winter?snow:cream);
        p.rect(z+1,b+6,2,2,'#fff2bf');
     }
   }
 }
 function sail(p,x,y,r,c){
   p.rect(x,y-r,1,r,ink);p.poly([[x-2,y-r+3],[x-2,y-6],[x-r*.55,y-6]],cream);
   p.poly([[x+2,y-r+8],[x+r*.34,y-6],[x+2,y-6]],c);
   p.poly([[x-r*.65,y-5],[x+r*.55,y-5],[x+r*.43,y],[x-r*.46,y]],ink);
   p.rect(x-r*.49,y-4,r*.9,1,c);p.rect(x,y-r,6,2,red);
 }
 function ship(p,x,y,w){
   p.poly([[x,y-15],[x+w*.8,y-13],[x+w,y-18],[x+w-10,y],[x+5,y]],ink);
   p.rect(x+6,y-5,w-16,4,red);p.rect(x+9,y-31,27,17,cream);p.rect(x+5,y-32,35,3,ink);
   for(let i=0;i<5;i++)p.rect(x+11+i*5,y-27,3,5,'#46798c');
   p.rect(x+13,y-44,7,12,red);p.rect(x+12,y-46,9,4,deep);
   for(const dx of [45,81]){p.rect(x+dx,y-45,2,31,ink);p.line(x+dx,y-42,x+dx+24,y-15,ink);p.rect(x+dx,y-44,10,3,brass);}
   for(let i=0;i<4;i++)p.rect(x+40+16*i,y-22,15,8,i%2?'#438487':'#cf6b3f');
 }
 const deep='#1f4558';
 function skyline(f,m,s,rid){
   const y=SURF,ice=s==='winter'||rid==='sisli_kuzey',north=rid==='sisli_kuzey',rock=rid==='kayalik_adalar',sun=rid==='gunes_adalari';
   const c=REGION_PAL[rid],hue=mix(c.sky[1],c.land2,.34);
   if(rid==='derin_mavi'){
     for(const [x,w,h] of [[12,128,18],[636,54,20],[678,82,34]])shelf(f,x,x+w,y,h,'#7f9eb9',null,x,'peak');
     sail(m,363,y,29,'#de785b');sail(m,792,y,41,'#87bcd0');
     return;
   }
   if(sun){
     for(const [x,w,h] of [[-86,205,46],[296,237,89],[487,96,39],[624,175,61]])shelf(f,x,x+w,y,h,'#719da4','#599487',23,'peak');
     for(const a of [51,374,622,917]){
       shelf(m,a-69,a+78,y,9,'#edcb8b',null,a,'sand');
       for(let j=0;j<4;j++)palm(m,a-38+j*18,y-6,19+j*4,j<2?-7:8,s);
     }
     return;
   }
   mountains(f,y,north?169:rock?84:110,hue,17+rid.length,ice);
   if(rock){
     for(let i=0;i<7;i++){
       const x=i*155-46;
       shelf(m,x,x+108+i*9,y,35+30*ihash(i,5,8),'#908476',ice?snow:'#77874c',i,'peak');
     }
   }else{
     const k=north?98:rid==='serin_akintilar'?45:68;
     for(let i=0;i<m.w;i++){
       const v=Math.round(y-k*(.22+.75*fbm(i*.009,17,3))*(.85+.23*Math.sin(i*.026)));
       m.vline(i,v,y,north?'#3c5f65':rid==='yesil_koy'?'#44826a':'#547976');
       if(i%8===0)pine(m,i,v+7,13+(i*11%13),s,true);
       if(i%3===0)m.rect(i,y-6,3,5,'#3a686b');
     }
     if(rid==='serin_akintilar')ship(m,836,y,111);
     if(rid==='yesil_koy')for(let i=0;i<7;i++)cottage(m,273+i*31,y-5-i%3*7,25,i%2?cream:'#e4a55c',ice);
   }
 }
 function arch(p,x,y,ice){
   const rock='#b48461',cap=ice?snow:'#87934e';
   shelf(p,x-127,x-46,y,92,rock,cap,121);
   shelf(p,x+43,x+138,y,87,rock,cap,145);
   for(let i=-95;i<=95;i++){
     const v=Math.abs(i)/95,t=y-114+Math.round(v*v*32+fbm(i*.053,8,3)*13);
     const q=Math.min(1,Math.abs(i)/68);
     const b=Math.min(y-5,y-84+Math.round(78*q**3+5*vnoise(i*.15,45)));
     const lip=Math.max(0,Math.round(12*(1-q**5)));
     for(let j=t;j<=b;j++){
       const seam=Math.floor((j+vnoise(i*.05,4)*6)/16);
       const k=i+Math.floor((j-y)*i*.006)+seam*4;
       const plane=ihash(Math.floor(k/12),seam,66);
       p.set(x+i,j,j>b-lip*.7?'#804e43':j>b-lip?'#99624c':
          (k+240)%12<2?'#a77354':plane<.35?'#bc845e':plane<.76?'#ca946b':'#d49c72');
     }
     p.rect(x+i,t,1,6,cap);
     p.rect(x+i,t+6,1,2,'#eac18a');
   }
   for(const d of [-1,1])Harbour.leaves(p,x+d*65,y-97,13,ice?'winter':'summer',d);
 }
 function render(f,m,p,bed,s,rid){
   const y=SURF+5,w=s==='winter',cap=w?snow:s==='autumn'?'#c08a3c':'#78a44c';
   if(rid!=='sakin_liman')skyline(f,m,s,rid);
   const coast=(a,b,h,c,j,top=cap,form)=>shelf(p,a,b,y,h,c,top,j,form);
   const grove=(x,n,step,b,h)=>{for(let j=0;j<n;j++)pine(p,x+step*j,y-b,h+Math.floor(ihash(x,j,8)*27),s);};
   const shrubs=(x,n,step,b,r)=>{for(let j=0;j<n;j++)Harbour.leaves(p,x+j*step,y-b-j%3*4,r,s,x+j);};
   switch(rid){
    case 'sakin_liman':
     coast(-65,358,20,'#ecc484',1,null,'sand');shrubs(22,5,24,19,18);
     for(const x of [149,312]){
       p.rect(x,y-45,3,35,ink);
       for(let k=-23;k<=23;k++)p.vline(x+k,y-48+Math.floor(Math.abs(k)*.56),y-34,k%12<6&&k%12>=-5?red:cream);
       Waterfront.beam(p,x-16,y-16,31,4,'#975138');
     }
     for(let x=608;x<793;x+=28){Waterfront.beam(p,x,y-29,6,25,'#7f4935');p.rect(x,y-25,6,2,cream);}
     Waterfront.beam(p,596,y-19,200,8,'#ae6941');cottage(p,642,y-19,47,'#d79758',w,deep);
     for(const x of [680,715,772])p.rect(x,y-32,9,13,'#af6c39');
     coast(1150,1530,34,'#887d70',6,null);
     Harbour.beacon(p,1382,y-29,61);cottage(p,1430,y-28,46,cream,w);
     break;
    case 'yesil_koy':
     coast(-64,194,75,'#9b8969',5);coast(415,584,61,'#9b8969',9);
     for(const x of [9,51,83,139,456,503,541])Harbour.tree(p,x,y-(x<200?64:51),19+x%7,s);
     shrubs(2,8,20,67,14);shrubs(440,6,21,53,12);
     for(let x=78;x<101;x++){
       const a=66-Math.abs(89-x);p.rect(x,y-a,1,a-5,x%7===0?foam:x%5<2?'#b1e9ea':'#6ec6ce');
     }
     for(let i=0;i<8;i++)p.ellipse(72+i*5,y-6,7,4+i%3,foam);
     coast(621,946,44,'#928472',10);grove(665,11,22,36,37);shrubs(670,7,34,35,12);
     cottage(p,821,y-36,43,'#bb623a',w,deep);
     coast(1284,1587,117,'#887e5b',8);grove(1352,6,24,95,30);shrubs(1330,9,19,102,16);
     break;
    case 'kayalik_adalar':
     for(let j=0;j<7;j++){const x=j*66-27;coast(x,x+75,26+Math.round(ihash(j,39,7)*44),'#a37f68',23+j,j%2?cap:null,'peak');}
     arch(p,753,y,w);
     coast(1215,1560,76,'#aa805e',15);shrubs(1294,7,32,67,13);
     Waterfront.beam(p,1300,y-86,167,26,'#a27457');
     for(let j=0;j<6;j++)p.rect(1310+j*27,y-86,3,21,'#724334');
     for(let j=0;j<5;j++)cottage(p,1315+34*j,y-63,34,j%2?'#e9ba73':cream,w);
     for(let j=0;j<2;j++){
       const x=1343+j*76,v=y-140;
       Waterfront.box(p,x-12,v,24,54,cream,ink);p.poly([[x-16,v],[x,v-15],[x+16,v]],red);p.rect(x-4,v+31,8,17,deep);
       for(let k=0;k<4;k++){
         const a=.45+k*Math.PI*.5,dx=Math.sin(a),dy=Math.cos(a);
         for(let i=0;i<5;i++)p.line(x+dx*8+dy*i,v+9+dy*8-dx*i,x+dx*30+dy*i,v+9+dy*30-dx*i,i===0?ink:'#dbaf75');
         p.line(x,v+9,x+dx*30,v+9+dy*30,ink);
       }p.ellipse(x,v+9,3,3,red);
     }
     break;
    case 'serin_akintilar':
     coast(-44,212,75,'#78818a',9,w?snow:'#619176');grove(35,3,17,67,26);
     Harbour.beacon(p,128,y-66,67);cottage(p,87,y-62,37,cream,w,deep);
     for(const x of [545,865]){coast(x,x+134,54,'#657183',x);grove(x+26,5,20,45,33);}
     sail(p,1105,y-4,51,'#cb6a37');sail(p,1460,y-4,32,'#358da6');
     break;
    case 'sisli_kuzey':
     for(const [a,b,h] of [[-64,199,136],[410,559,108]]){
       coast(a,b,h,'#597082',a,snow);grove(a+38,5,17,h-12,21);
     }
     coast(580,969,16,'#526170',79,snow);
     for(let i=0;i<5;i++){
       const x=626+i*67;
       for(let k=-20;k<=20;k+=10)Waterfront.beam(p,x+k,y-32,4,32,'#694641');
       Waterfront.beam(p,x-31,y-32,64,6,'#805147');
       cottage(p,x,y-32,50,i===3?'#df9c48':i%2?'#9e3837':'#c24b3d',true);
     }
     for(let i=0;i<7;i++){
       const x=1036+i*74,h=[28,67,47,16,23,76,36][i];
       p.poly([[x-45,y],[x-12,y-h],[x+19,y-h*.78],[x+41,y]],'#83b7d8');
       p.poly([[x-45,y],[x-12,y-h],[x+6,y-h*.53],[x-9,y]],'#c4e7f4');
       p.poly([[x-27,y-h*.54],[x-12,y-h],[x+19,y-h*.78],[x+6,y-h*.53]],snow);
       p.poly([[x-9,y-h*.12],[x+6,y-h*.53],[x+17,y-h*.48],[x+7,y]],'#a9d3eb');
       p.line(x-12,y-h,x+19,y-h*.78,cream);
       for(let j=0;j<4;j++)p.rect(x-29+j*15,y-9-j%2*3,10,2,'#bde6ed');
       p.line(x-42,y-1,x+42,y-1,foam);
     }
     break;
    case 'gunes_adalari':
     for(const [l,r,n] of [[-65,437,7],[650,920,4],[1326,1585,5]]){
       coast(l,r,23,'#f5cf85',n,null,'sand');
       for(let j=0;j<n;j++)palm(p,l+41+Math.floor((r-l-84)*j/(n-1)),y-10,48+(j*17)%38,j%2?19:-22,s);
       shrubs(l+40,n,Math.floor((r-l-80)/n),16,12);
     }
     for(const x of [100,349,1377]){
       for(let i=-15;i<=15;i+=15)p.rect(x+i,y-32,4,28,'#724332');
       cottage(p,x,y-30,44,'#cc8845',false,'#a16a31');p.rect(x-22,y-30,44,4,cream);
     }
     break;
    case 'derin_mavi':
     coast(28,176,38,'#657286',61,null,'peak');
     for(const x of [365,1165]){
       p.poly([[x-10,y-5],[x-5,y-16],[x+5,y-16],[x+10,y-5]],red);p.rect(x-7,y-10,14,3,cream);
       p.rect(x-1,y-37,3,23,ink);p.rect(x-5,y-32,10,6,red);p.ellipse(x,y-37,4,4,brass);p.rect(x-1,y-39,2,3,cream);
     }
     ship(p,898,y-4,126);
     break;
   }
   // Sığlıklarda kıyı taşları ve mercan dalları.
   for(let x=11;x<bed.w;x+=19+Math.floor(ihash(x,4,51)*44)){
     let j=0;while(j<bed.h&&!bed.has(x,j))j++;
     if(j>=bed.h)continue;
     const c=dark(REGION_PAL[rid].sea[0],.52);
     for(let k=0;k<4;k++){
       const a=x+k*5,b=j+6+Math.floor(ihash(x,k,4)*6);
       bed.ellipse(a,b,5+k,4+k,c);bed.ellipse(a-1,b-2,4+k,2+k,light(c,.24));
     }
     if((rid==='gunes_adalari'||rid==='derin_mavi')&&ihash(x,1,2)<.6){
       const pink=x%2?'#fc8277':'#ffb05b';
       for(let i=-2;i<=2;i++){
         const h=4+Math.floor(ihash(x,i,29)*14),u=x+i*5;
         bed.line(x,j+5,u,j-h+4,pink);bed.rect(u,j-h,2,6,pink);bed.rect(u,j-h-1,2,2,cream);
       }
     }
   }
 }
 return {render,mountains,cottage,pine};
})();
