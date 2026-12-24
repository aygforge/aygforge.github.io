import { buildLevel } from '../src/content/levels.js'; import { Sim, equipment } from '../src/game/sim.js'; import { autoplay } from '../src/game/bot.js';
const run=(id,st,m,style='direct')=>{const t0=performance.now();const l=buildLevel(id),s=new Sim(l,equipment({power:st,range:st,speed:st},m));const a=autoplay(s,style);const ms=performance.now()-t0;console.log('L'+id,'stat',st,'M'+(m+1),style,s.captured+'/'+s.total,'80%',(a.s80/60).toFixed(0),'90%',(a.s90/60).toFixed(0),'100%',(a.s100/60).toFixed(0),'coins',s.coins,'us/tick',(ms*1000/s.tick).toFixed(1));};
for(const [id,st,m] of [[1,0,0],[2,2,0],[3,4,0],[5,6,0],[9,10,0],[10,12,0],[50,35,2],[100,70,4],[150,100,7],[195,130,9],[200,130,9],[200,0,0],[191,0,0]]) run(id,st,m);
run(1,0,0,'average');run(1,0,0,'slow');
