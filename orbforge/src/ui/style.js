// One stylesheet for every viewport. 1rem is eight interface pixels; every length is a multiple of .125rem, so all edges
// fall on the same grid as the painted frames, icons and letters. Phones use the .compact rules.
const P = '.125rem', ring = c => `box-shadow:0 -${P} 0 ${c},0 ${P} 0 ${c},-${P} 0 0 ${c},${P} 0 0 ${c}`; // one-pixel border with cut corners
const bands = (a, b, c) => `linear-gradient(${a} .125rem,${b} .125rem,${b} calc(100% - .125rem),${c} 0)`;
export const CSS = `
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
:root{--ink:#0B0E17;--txt:#F5FBFA;--dim:#A8BCCA;--brass:#CE993F;--brassL:#FBE698;--aether:#3FD6C6;--arkana:#C5A0FA;--gold:#EAC35E;--bad:#FB9A4B;--ok:#9FCD55;--tap:2.625rem;--sl:0px;--sr:0px;--st:0px;--sb:0px;--bc:#556880}
html,body{height:100%;overflow:hidden;background:#0B0E17;color:var(--txt);font-family:"Forge Pixel",ui-monospace,Menlo,Consolas,monospace;font-weight:400;line-height:1.375;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-text-size-adjust:100%;-webkit-font-smoothing:none;-moz-osx-font-smoothing:grayscale;font-synthesis:none;font-kerning:none;font-variant-ligatures:none}
button,input,select,textarea{font:inherit;color:inherit}button{background:none;border:0;cursor:pointer;text-align:center}
#stage{position:fixed;inset:0;width:100%;height:100%;touch-action:none;display:block;image-rendering:pixelated}
#ui,#hud,#modal,#fly,#toasts{position:fixed;inset:0;pointer-events:none}#ui>*,#hud>*,#modal>*{pointer-events:auto}#fly{z-index:60;overflow:hidden}#toasts{z-index:70}
canvas{image-rendering:pixelated}.ic{display:inline-block;flex:none;vertical-align:middle}
.panel,.card,.well,.btn,.orb,.unit,.corebar,.bar,.screen{image-rendering:pixelated}
h1,h2,h3{font-weight:700;line-height:1.375;text-wrap:balance}h2{font-size:2rem;font-weight:400;line-height:1.125;color:var(--brassL)}h3{font-size:1rem}
.row{display:flex;align-items:center;gap:.5rem}.col{display:flex;flex-direction:column;gap:.5rem}.wrap{flex-wrap:wrap}.grow{flex:1 1 0;min-width:0}.dim{color:var(--dim)}.sm{font-size:1rem}.bad{color:var(--bad)}.ok{color:var(--ok)}.gold{color:var(--gold)}.ark{color:var(--arkana)}.b{font-weight:700}.ctr{text-align:center;justify-content:center}.end{justify-content:flex-end}
.panel{border:1rem solid transparent;border-image:var(--f-panel) 25% fill/1rem;position:relative}
.card,.well,.btn,.orb,.unit,.corebar,.bar{border:.5rem solid transparent;border-image:var(--f-card) 12.5% fill/.5rem}
.card{position:relative;text-align:left}.card.on{border-image-source:var(--f-cardon)}.card.gd{border-image-source:var(--f-cardgold)}
.well,.corebar,.bar,.orb{border-image-source:var(--f-well)}
.btn{border-image-source:var(--f-btn);min-height:var(--tap);padding:0 .25rem;font-weight:700;font-size:1rem;display:inline-flex;align-items:center;justify-content:center;gap:.5rem;line-height:1.25;position:relative;text-shadow:0 .125rem 0 #151B2A}
.btn>span{min-width:0;overflow-wrap:break-word;hyphens:auto}
.btn.go{border-image-source:var(--f-go);color:#0A1F29;text-shadow:0 .125rem 0 #86F2DE}.btn.gd{border-image-source:var(--f-gold);color:#2A1712;text-shadow:0 .125rem 0 #FBE698}.btn.bd{border-image-source:var(--f-bad);text-shadow:0 .125rem 0 #952430}
.btn.big{min-height:3.25rem;padding:0 .75rem}.btn.ico{min-width:var(--tap);padding:0}
@media(hover:hover){.btn:hover:not([disabled]),.tapc:hover{filter:brightness(1.13)}}.btn:active:not([disabled]),.tapc:active{transform:translateY(.125rem);filter:brightness(.92)}
.btn[aria-disabled=true],.btn[disabled]{border-image-source:var(--f-off);color:#7B91A7;text-shadow:none}
.tapc{cursor:pointer}
:focus{outline:none}.kb :focus-visible{outline:.25rem solid #FBE698;outline-offset:.125rem;z-index:3}
.seg{display:flex;gap:.25rem;flex-wrap:wrap}.seg .btn[aria-pressed=true],.seg .btn[aria-selected=true]{border-image-source:var(--f-gold);color:#2A1712;text-shadow:none}
.chip{display:inline-flex;align-items:center;gap:.375rem;background:#151B2A;${ring('var(--bc)')};margin:.125rem;padding:.125rem .5rem;font-size:1rem;white-space:nowrap}
.price{display:inline-flex;align-items:center;gap:.25rem}
.stars{display:inline-flex;gap:.125rem;line-height:0}
/* top bar */
.top{position:absolute;left:0;right:0;top:0;height:var(--top);display:flex;align-items:center;gap:.75rem;padding:.125rem calc(.625rem + var(--sr)) .375rem calc(.625rem + var(--sl));background:#242F43;box-shadow:inset 0 .125rem 0 #394860,inset 0 -.125rem 0 #0B0E17,inset 0 -.25rem 0 #A66E2C,inset 0 -.375rem 0 #EAC35E,inset 0 -.5rem 0 #0B0E17;z-index:20}
.top .btn{min-height:min(var(--tap),calc(var(--top) - .75rem))}
.res{display:flex;align-items:center;gap:.375rem;font-weight:700;font-size:1rem;min-width:0}.res.gold{min-width:4.75rem}.res.ark{min-width:3.75rem}
.wv{font-weight:700;font-size:1rem;white-space:nowrap;display:flex;align-items:center;gap:.5rem}.wv small{font-weight:400;font-size:1rem;color:var(--dim);overflow:hidden;text-overflow:ellipsis}
.corebar{position:relative;width:13rem;height:2.25rem;flex:0 1 auto;min-width:6.5rem}.corebar i{position:absolute;left:-.25rem;top:-.25rem;bottom:-.25rem;max-width:calc(100% + .5rem);background:${bands('#CFFFF1', '#21A29B', '#10404B')}}.corebar.low i{background:${bands('#FFCB72', '#CE3E34', '#5B1525')}}.corebar b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:.375rem;font-size:1rem;font-weight:400;text-shadow:.125rem 0 0 var(--ink),-.125rem 0 0 var(--ink),0 .125rem 0 var(--ink),0 -.125rem 0 var(--ink)}
/* board column */
.tray{position:absolute;display:flex;flex-direction:column;gap:.375rem;z-index:6}
.orbs{display:flex;gap:.25rem;overflow-x:auto;scrollbar-width:none;padding:.125rem}.orbs::-webkit-scrollbar{display:none}
.orb{min-width:max(44px,3.25rem);height:max(44px,3.25rem);display:grid;place-items:center;position:relative;flex:none}.orb.on{border-image-source:var(--f-cardon)}
.orb.free{display:flex;align-items:center;gap:.375rem;padding:0 .25rem}.orb.free::after{content:"";position:absolute;inset:-.5rem;border:.125rem solid #EAC35E;pointer-events:none}
.odds{font-size:1rem;color:var(--dim);display:flex;gap:.25rem .5rem;align-items:center;flex-wrap:wrap;min-height:1.75rem}
/* arena overlays */
.arena{position:absolute;pointer-events:none!important;z-index:5}.arena>*{pointer-events:auto}
.wavebox{position:absolute;right:calc(.625rem + var(--sr));top:.625rem;display:flex;flex-direction:column;align-items:flex-end;gap:.5rem;max-width:62%}
.foes{display:flex;gap:.375rem;flex-wrap:wrap;justify-content:flex-end}.foe{display:flex;align-items:center;gap:.125rem;background:#151B2A;--bc:#952430;${ring('var(--bc)')};padding:0 .375rem 0 .125rem;min-height:max(2.5rem,var(--tapmin,0px))}.foe.elite{--bc:#FB9A4B;background:#37211F}.foe.boss{--bc:#F0693A;background:#2B0E1A}
.bonds{position:absolute;left:.625rem;top:.625rem;display:flex;flex-direction:column;gap:.375rem;align-items:flex-start;max-width:38%}.bond{display:flex;align-items:center;gap:.375rem;background:#151B2A;--bc:#CE993F;${ring('var(--bc)')};padding:.125rem .5rem .125rem .25rem;font-size:1rem;min-height:var(--tapmin,2.125rem)}.bond.off{color:var(--dim);--bc:#394860}.bpair{display:flex;flex-wrap:wrap;gap:.375rem;width:9.5rem}
.hint{position:absolute;left:50%;transform:translateX(-50%);bottom:.625rem;background:#151B2A;--bc:#EAC35E;${ring('var(--bc)')};padding:.375rem .75rem;font-size:1rem;text-align:center;max-width:92%;display:flex;gap:.5rem;align-items:center}
/* reserve strip */
.strip{position:absolute;display:flex;align-items:stretch;gap:.5rem;padding:.625rem calc(.5rem + var(--sr)) calc(.25rem + var(--sb)) .625rem;background:#242F43;box-shadow:inset 0 .125rem 0 #0B0E17,inset 0 .25rem 0 #EAC35E,inset 0 .375rem 0 #A66E2C,inset 0 .5rem 0 #0B0E17;z-index:15}
.rack{flex:1 1 0;min-width:0;display:flex;gap:.25rem;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;align-items:center;touch-action:pan-x}.rack::-webkit-scrollbar{display:none}
.unit{position:relative;width:4.75rem;height:5rem;flex:none;display:grid;place-items:end center;touch-action:pan-x}.unit>.ic:first-child{margin:-.25rem -.5rem .25rem}.unit.on{border-image-source:var(--f-cardon)}.unit.tri{border-image-source:var(--f-cardgold)}.unit.inb{outline:.125rem dashed var(--bad);outline-offset:-.375rem}
.unit .el{position:absolute;left:-.375rem;top:-.375rem;line-height:0}.unit .rl{position:absolute;right:-.375rem;top:-.375rem;line-height:0}.unit .stars{position:absolute;bottom:-.375rem;left:-.5rem;right:-.5rem;justify-content:center;gap:0}.unit.ghost{border-image-source:var(--f-well);opacity:.6}.unit.new{animation:drop .4s steps(6)}@keyframes drop{0%{transform:translateY(-1.5rem);opacity:0}70%{transform:translateY(.25rem)}}
html:not(.compact) .actcol{flex-direction:column;align-items:stretch;justify-content:center;gap:.25rem}html:not(.compact) .actcol .btn{min-height:2.625rem;padding:0 .625rem}.actcol{display:flex;gap:.375rem;align-items:center;flex:none}
/* overlays */
.scrim{position:absolute;inset:0;background:rgba(11,14,23,.8);display:flex;align-items:center;justify-content:center;padding:calc(.625rem + var(--st)) calc(.75rem + var(--sr)) calc(.625rem + var(--sb)) calc(.75rem + var(--sl));z-index:40}
.scrim>.panel{max-width:100%;max-height:100%;display:flex;flex-direction:column;animation:rise .2s steps(5);min-height:0}@keyframes rise{from{transform:translateY(1rem);opacity:0}}
.scroll{overflow:auto;min-height:0;flex:1 1 auto;scrollbar-width:thin;scrollbar-color:#CE993F #0B0E17;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}
.head{display:flex;align-items:center;gap:.625rem;padding-bottom:.5rem;flex:none}.head h2{flex:1 1 0;min-width:0}
.screen{position:absolute;inset:0;display:flex;flex-direction:column;padding:calc(.75rem + var(--st)) calc(1rem + var(--sr)) calc(.75rem + var(--sb)) calc(1rem + var(--sl));z-index:30;background:#151B2A var(--f-tile) 0 0/8rem 8rem}
.grid{display:grid;gap:.5rem}
.drawer{position:absolute;z-index:18;display:flex;flex-direction:column;animation:slide .2s steps(5)}@keyframes slide{from{transform:translateX(1.5rem);opacity:0}}.drawer h2,.detail h2{font-size:1rem;font-weight:700;line-height:1.375}
.offer{display:flex;flex-direction:column;gap:.375rem;min-width:0}.offer .nm{overflow-wrap:anywhere;hyphens:auto;font-weight:700;font-size:1rem;line-height:1.25}.offer .tx{font-size:1rem;color:#D2E0E7;flex:1 1 auto}.offer .btn{width:100%}
.stat{display:grid;grid-template-columns:1fr auto;gap:0 .75rem;font-size:1rem}.stat b{font-weight:400;text-align:right;color:var(--brassL)}
.toast{position:absolute;left:50%;transform:translateX(-50%);background:#151B2A;--bc:var(--brass);${ring('var(--bc)')};padding:.5rem .875rem;font-size:1rem;display:flex;gap:.5rem;align-items:center;max-width:92%;animation:tin .22s steps(4)}.toast.err{--bc:var(--bad)}@keyframes tin{from{opacity:0;transform:translate(-50%,-.75rem)}}
.coach{position:absolute;z-index:45;width:22rem;max-width:calc(100% - 1rem);animation:rise .25s steps(5)}.coach p{font-size:1rem}.ring{position:absolute;z-index:44;border:.25rem solid #FBE698;pointer-events:none!important;box-shadow:0 0 0 .125rem #0B0E17,inset 0 0 0 .125rem #0B0E17;animation:ring .9s steps(1) infinite}@keyframes ring{50%{border-color:#CE993F}}
.bossbar{position:absolute;left:50%;top:calc(var(--top) + .375rem);transform:translateX(-50%);width:min(34rem,56%);z-index:16;text-align:center;pointer-events:none!important}.bossbar .bar{height:1.75rem;position:relative}.bossbar .bar i{position:absolute;inset:-.25rem;transform-origin:left;background:${bands('#FFCB72', '#CE3E34', '#5B1525')}}.bossbar .bar u{position:absolute;left:50%;top:-.375rem;bottom:-.375rem;width:.125rem;background:#FBE698}.bossbar span{font-weight:700;font-size:1rem;text-shadow:.125rem 0 0 var(--ink),-.125rem 0 0 var(--ink),0 .125rem 0 var(--ink),0 -.125rem 0 var(--ink)}
.squad{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(.5rem + var(--sb));display:flex;gap:.5rem;z-index:14;pointer-events:none!important}.sq{min-width:5rem;background:#151B2A;${ring('var(--bc)')};padding:.125rem .25rem .25rem;display:grid;grid-template-columns:auto 1fr;gap:0 .25rem;align-items:center}.sq.dead{filter:grayscale(1);opacity:.5}.sq b{font-size:1rem;font-weight:400;text-align:right}.sq i{grid-column:1/3;height:.375rem;background:#0B0E17;overflow:hidden}.sq i u{display:block;height:100%;transform-origin:left;--c:#6DA745;background:linear-gradient(#D2EB7E .125rem,var(--c) 0)}
.banner{position:absolute;left:0;right:0;top:34%;text-align:center;z-index:25;pointer-events:none!important;animation:ban 1.7s forwards}.banner div{display:inline-block;height:4rem;font-size:2rem;line-height:1.375rem;font-weight:400;white-space:nowrap;border:1.25rem solid transparent;border-image:var(--f-ribbon) 31.25% fill/1.25rem;padding:0 1rem;color:#2A1712;image-rendering:pixelated}@keyframes ban{0%{opacity:0;transform:translateY(-1rem)}10%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0}}
.menu{position:absolute;left:calc(3rem + var(--sl));top:0;bottom:0;width:24rem;display:flex;flex-direction:column;justify-content:center;gap:.625rem;z-index:10}.menu .btn{width:100%}.menu .logo{width:100%;margin-bottom:.5rem}.menu .sub{display:grid;grid-template-columns:1fr 1fr;gap:.625rem}
.prof{position:absolute;right:calc(1rem + var(--sr));top:calc(.75rem + var(--st));z-index:10;display:flex;gap:.625rem;align-items:center}
.dev{position:absolute;right:calc(1rem + var(--sr));bottom:calc(.75rem + var(--sb));z-index:11;font-size:1rem;background:#5B1525;--bc:var(--bad);${ring('var(--bc)')};color:#FFEFB2;padding:.125rem .625rem}
.lock{filter:grayscale(.75) brightness(.72)}
.xpb{height:.75rem;background:#0B0E17;border:.125rem solid #556880;overflow:hidden}.xpb i{display:block;height:100%;background:linear-gradient(#FBE698 .125rem,#CE993F 0)}
.meter{height:.5rem;background:#0B0E17;overflow:hidden}.meter i{display:block;height:100%;background:linear-gradient(#FBE698 .125rem,#CE993F 0)}.meter.ae i{background:linear-gradient(#CFFFF1 .125rem,#21A29B 0)}
input[type=range]{-webkit-appearance:none;appearance:none;background:transparent;width:100%;height:max(2.5rem,var(--tapmin,0px))}input[type=range]::-webkit-slider-runnable-track{height:.75rem;background:#0B0E17;border:.125rem solid #556880}input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:1.25rem;height:2rem;margin-top:-.75rem;background:#3FD6C6;border:.125rem solid #0B0E17;box-shadow:inset .125rem .125rem 0 #CFFFF1,inset -.125rem -.25rem 0 #166F70}input[type=range]::-moz-range-track{height:.75rem;background:#0B0E17;border:.125rem solid #556880}input[type=range]::-moz-range-thumb{width:1rem;height:1.75rem;border-radius:0;background:#3FD6C6;border:.125rem solid #0B0E17;box-shadow:inset .125rem .125rem 0 #CFFFF1,inset -.125rem -.25rem 0 #166F70}
textarea{display:block;width:100%;resize:none;font-size:1rem;line-height:1.375;word-break:break-all;background:#0B0E17;border:.125rem solid #556880;padding:.375rem .625rem;-webkit-user-select:text;user-select:text}
input[type=text],select{background:#0B0E17;border:.125rem solid #556880;border-radius:0;padding:.25rem .625rem;min-height:var(--tap);font-size:1rem;-webkit-user-select:text;user-select:text}
.rot{position:fixed;inset:0;background:#151B2A;z-index:99;display:none;align-items:center;justify-content:center;flex-direction:column;gap:1.25rem;font-size:1rem;text-align:center;padding:2rem}.portrait .rot{display:flex}
.fade{animation:fadein .2s steps(4)}@keyframes fadein{from{opacity:0}}
.five{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));margin-top:.625rem;justify-items:center}.nm2{display:-webkit-box;-webkit-line-clamp:4;hyphens:auto;overflow-wrap:anywhere;width:calc(100% + .5rem);-webkit-box-orient:vertical;overflow:hidden}
.setg{display:grid;grid-template-columns:repeat(auto-fit,minmax(20rem,1fr));gap:.5rem 1.5rem}.setr{display:flex;align-items:center;gap:.75rem;min-height:var(--tap)}.setr>span{flex:1 1 0;font-size:1rem}
.shade{filter:brightness(0) opacity(.75);line-height:0}
.hc{--dim:#D2E0E7;--txt:#fff}.hc .chip,.hc .bond,.hc .foe,.hc .hint,.hc .sq{background:#000;--bc:#fff}.hc .offer .tx{color:#fff}.hc .btn{outline:.125rem solid #D2E0E7;outline-offset:-.375rem}
.calm *,.calm{animation-duration:.01ms!important;transition-duration:.01ms!important}.calm .banner{animation-duration:1.7s!important}
.compact h2{font-size:1rem;font-weight:700;line-height:1.375}.compact .btn.big{min-height:3rem;padding:0 .5rem}.compact .corebar{width:9.5rem}.compact .res.gold{min-width:4rem}.compact .res.ark{min-width:3rem}.compact .unit{width:3.5rem;height:3.625rem}.compact .strip{padding-top:.5rem;padding-bottom:calc(.125rem + var(--sb))}.compact .wavebox{max-width:49%}.compact .foe{min-height:2.25rem}.compact .bossbar span{position:absolute;left:0;right:0;top:.125rem;z-index:1}.compact .bossbar .bar{height:1.5rem}.compact .menu{width:21rem;left:calc(1.5rem + var(--sl));gap:.375rem}.compact .menu .logo{margin-bottom:.125rem}.compact .menu .sub{gap:.375rem}.compact .top{gap:.5rem}.compact .screen{padding-top:calc(.375rem + var(--st));padding-bottom:calc(.375rem + var(--sb))}.compact .head{padding-bottom:.25rem}.compact .bond span.t{display:none}.detail .scroll>*:first-child:not(canvas){padding-right:2.625rem;min-height:2.625rem}.compact .bonds{flex-direction:row;max-width:none;left:.5rem;top:.5rem}.compact .bond{min-height:2.25rem}.compact .strip .btn>span{hyphens:none;overflow-wrap:normal;word-break:normal}
@media(pointer:coarse){:root{--tapmin:44px}.bond,.foe{position:relative}.top .btn::after{content:'';position:absolute;inset:calc(-.5rem - 6px) calc(-.5rem - 1px)}.foe::after,.bond::after{content:'';position:absolute;inset:-7px -3px}.compact .bonds{gap:calc(44px - 2.25rem) .375rem;top:.5rem}.compact .foes{gap:.375rem}}
`;
