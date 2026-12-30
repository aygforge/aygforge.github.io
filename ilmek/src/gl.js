// İLMEK / gl.js: sahne küçük bir ızgaraya çizilir, sonra her piksel gerçek bir ipliğe dönüşür.
const GL = (() => {
  let gl, cv, W = 0, H = 0, S = 4, LW = 0, LH = 0, dpr = 1;
  const F = 21, MAX = 5000, inst = new Float32Array(MAX * F); let n = 0;
  const OV = 9, OMAX = 60000, ov = new Float32Array(OMAX * OV); let on = 0;
  const lights = []; const rips = []; let P = {}, tex = {}, fb = {}, vao = {}, buf = {}, scale = 1;
  const compile = (vs, fs) => {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}, c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < c; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u };
  };
  const QUAD = 'out vec2 v;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=q;gl_Position=vec4(q*2.-1.,0,1);}';
  function init(canvas, atlas) {
    cv = canvas; gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) return false;
    P.spr = compile(`
layout(location=0) in vec4 aP; layout(location=1) in vec4 aU; layout(location=2) in vec4 aM; layout(location=3) in vec4 aF; layout(location=4) in vec4 aG; layout(location=5) in float aK;
uniform vec2 uL; out vec2 vU; flat out vec4 vM; flat out vec4 vF; flat out float vK;
void main(){ vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1); vec2 l=(q-.5)*aP.zw; l.x+=aF.y*(.5-q.y); float c=cos(aF.x),s=sin(aF.x); l=vec2(l.x*c-l.y*s,l.x*s+l.y*c); vec2 p=aP.xy+l; vU=aU.xy+q*aU.zw; vM=aM; vF=vec4(aF.zw,aG.xy); vK=aK; gl_Position=vec4(p.x/uL.x*2.-1.,1.-p.y/uL.y*2.,0,1); }`, `
uniform sampler2D uA; in vec2 vU; flat in vec4 vM; flat in vec4 vF; flat in float vK; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ vec4 c=texture(uA,vU/1024.); if(c.a<.5) discard; ivec2 g=ivec2(gl_FragCoord.xy)&3; float b=float(((g.x^g.y)&1)*8+((g.y&1))*4+(((g.x^g.y)>>1)&1)*2+((g.y>>1)&1)); if(vF.z<1.&&(b+.5)/16.>vF.z) discard;
 vec3 k=mix(c.rgb,vM.rgb,vM.a); float lum=dot(c.rgb,vec3(.33)); o0=vec4(k*vK,vF.x); o1=vec4(vF.y*(lum<.12?.72:1.),vF.w,0.,1.); }`);
    P.gnd = compile(QUAD, `
uniform sampler2D uB; uniform vec2 uL; uniform vec4 uG; uniform float uP; uniform vec2 uBS; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ vec2 p=vec2(gl_FragCoord.x,uL.y-gl_FragCoord.y); vec2 c=floor(p); 
 if(c.y>=uG.y){ float w=.5+.5*sin(c.x*.9+sin(c.y*.23)*.6); vec3 wood=mix(vec3(.13,.08,.055),vec3(.19,.12,.08),w*.5+.25*fract(sin(c.y*12.9)*43758.5)); o0=vec4(wood*uG.w,0.); o1=vec4(.02,0.,1.,1.); return; }
 vec3 t=texelFetch(uB,ivec2(int(c.x),int(mod(c.y-uG.x,uBS.y))),0).rgb; float d=mix(uG.z,1.,smoothstep(uP-6.,uP+4.,c.y)); float g=dot(t,vec3(.3,.5,.2)); t=mix(vec3(g)*vec3(.95,.86,.86),t,mix(.6,1.,d)); o0=vec4(t*d,0.); o1=vec4(.1,0.,0.,1.); }`);
    P.lit = compile(`layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform vec2 uL; out vec2 v; out vec3 k; void main(){ vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.; v=q; k=b.rgb; vec2 p=a.xy+q*a.zw; gl_Position=vec4(p.x/uL.x*2.-1.,1.-p.y/uL.y*2.,0,1);} `, `in vec2 v; in vec3 k; out vec4 o; void main(){ float d=max(0.,1.-dot(v,v)); o=vec4(k*d*d,0.); }`);
    P.ext = compile(QUAD, `uniform sampler2D uC; out vec4 o; void main(){ vec4 c=texelFetch(uC,ivec2(gl_FragCoord.xy),0); o=vec4(c.rgb*c.a,1.); }`);
    P.blur = compile(QUAD, `uniform sampler2D uC; uniform vec2 uD; in vec2 v; out vec4 o; void main(){ vec3 s=texture(uC,v).rgb*.227; s+=(texture(uC,v+uD*1.385).rgb+texture(uC,v-uD*1.385).rgb)*.316; s+=(texture(uC,v+uD*3.23).rgb+texture(uC,v-uD*3.23).rgb)*.0703; o=vec4(s,1.); }`);
    P.fin = compile(QUAD, `
uniform sampler2D uC,uM,uB; uniform vec2 uL; uniform float uS,uT,uH,uFlash,uDanger,uLoom,uDetail; uniform vec2 uK; uniform vec4 uR[8]; uniform vec3 uTint; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
void main(){ vec2 fc=vec2(gl_FragCoord.x,uH-gl_FragCoord.y); vec2 p=fc/uS+uK; vec2 d0=vec2(0.); float sl=0.;
 for(int i=0;i<8;i++){ vec4 r=uR[i]; if(r.w<=0.) continue; vec2 d=p-r.xy; float L=length(d)+.001,a=uT-r.z,R=a*115.,q=(L-R)/10.; if(q*q>9.) continue; float w=exp(-q*q)*r.w*exp(-a*2.4); d0+=d/L*w; sl+=q*w*dot(d/L,vec2(.6,.8)); }
 sl+=(sin(p.x*.045+uT*.5+p.y*.02)+sin(p.y*.06-uT*.37))*.045; p-=d0*1.6;
 vec2 c=floor(p),f=fract(p); ivec2 ic=ivec2(clamp(c,vec2(0.),uL-1.)); ic.y=int(uL.y)-1-ic.y;
 vec4 a=texelFetch(uC,ic,0),m=texelFetch(uM,ic,0); float h=m.r; vec3 col=a.rgb;
 float s1=texelFetch(uM,ic+ivec2(-1,1),0).r,s2=texelFetch(uM,ic+ivec2(-2,2),0).r,s3=texelFetch(uM,ic+ivec2(-3,4),0).r; float sh=max(max((s1-h)*1.25,(s2-h)*1.05-.1),(s3-h)*.95-.3);
 float rim=clamp(h-texelFetch(uM,ic+ivec2(-1,1),0).r,0.,1.)*.32;
 float par=mod(c.y,2.); float noise=h1(c); 
 if(m.b>.5){ float g=.9+.1*sin(p.y*1.7+sin(p.x*3.)*2.); col*=g; }
 else { float y=f.y*2.-1.; float body=sqrt(max(0.,1.-y*y*.93)); float x=fract(f.x+par*.5); float dip=smoothstep(0.,.2,x)*smoothstep(1.,.8,x);
  float ply=.5+.5*sin((x*1.6+f.y*.8)*6.283); float t=mix(.46,1.09,body)*mix(.74,1.,dip); t*=1.+(ply-.5)*.15*uDetail; t*=.93+noise*.13; t*=.965+.07*h1(vec2(c.y,3.)); 
  vec3 k=col*t; k+=pow(body*dip,7.)*.055*(.4+h)*(1.-.5*y); if(m.g>0.){ float sp=pow(.5+.5*sin(noise*60.+uT*3.+c.x*.4+c.y*.7),10.); k+=vec3(1.,.82,.4)*(sp*.75+.1*body)*m.g; } col=mix(col,k,1.); }
 col*=1.+rim; col*=1.-clamp(sh,0.,.62); col*=1.+sl*.75;
 vec2 bu=vec2(p.x/uL.x,1.-p.y/uL.y); vec3 bl=texture(uB,bu).rgb; bl/=1.+max(bl.r,max(bl.g,bl.b))*.85; col=mix(col,a.rgb*1.12,a.a*.55); col+=bl*1.15; 
 vec2 q=fc/vec2(uL.x*uS,uH)-.5; float vg=1.-dot(q,q)*.62; col*=vg; col*=uTint; col+=vec3(1.,.93,.75)*uFlash; col=mix(col,vec3(.62,.05,.05)*(.35+col),uDanger*smoothstep(.28,.72,length(q))); 
 col=col*(1.+col*.12); vec3 hx=max(col-.78,0.); col=min(col,.78)+hx/(1.+hx*2.4); o=vec4(col,1.); }`);
    P.ov = compile(`layout(location=0) in vec4 a; layout(location=1) in vec4 c; layout(location=2) in float m; uniform vec2 uR; out vec2 v; out vec4 k; flat out float M; void main(){ v=a.zw; k=c; M=m; gl_Position=vec4(a.x/uR.x*2.-1.,1.-a.y/uR.y*2.,0,1); }`, `
uniform sampler2D uF; in vec2 v; in vec4 k; flat in float M; out vec4 o;
void main(){ if(M<.5){ float y=v.y,b=sqrt(max(0.,1.-y*y)); float ply=.5+.5*sin(v.x*1.5+y*2.2); vec3 c=k.rgb*(mix(.42,1.08,b)*(.78+.3*ply)); c+=pow(max(0.,1.-abs(y+.35)*1.6),3.)*.18; float al=smoothstep(1.02,.8,abs(y))*k.a; o=vec4(c*al,al); }
 else if(M<1.5){ float t=texture(uF,v).a; o=vec4(k.rgb*texture(uF,v).rgb*k.a,t*k.a); }
 else if(M<2.5){ float d=max(0.,1.-dot(v,v)); o=vec4(k.rgb*d*d*k.a,0.); }
 else { float d=smoothstep(1.,.7,length(v)); o=vec4(k.rgb*d*k.a,d*k.a); } }`);
    const T = (k, min, wrap) => { tex[k] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE); };
    T('atlas', gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas); T('band', gl.NEAREST); T('col', gl.NEAREST); T('meta', gl.NEAREST); T('b1', gl.LINEAR); T('b2', gl.LINEAR); T('font', gl.LINEAR); fb.scene = gl.createFramebuffer(); fb.b1 = gl.createFramebuffer(); fb.b2 = gl.createFramebuffer();
    vao.e = gl.createVertexArray(); vao.s = gl.createVertexArray(); buf.s = gl.createBuffer(); gl.bindVertexArray(vao.s); gl.bindBuffer(gl.ARRAY_BUFFER, buf.s); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW); [[4, 0], [4, 4], [4, 8], [4, 12], [4, 16], [1, 20]].forEach(([c, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, F * 4, o * 4); gl.vertexAttribDivisor(i, 1); });
    vao.l = gl.createVertexArray(); buf.l = gl.createBuffer(); gl.bindVertexArray(vao.l); gl.bindBuffer(gl.ARRAY_BUFFER, buf.l); gl.bufferData(gl.ARRAY_BUFFER, 200 * 32, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); }
    vao.o = gl.createVertexArray(); buf.o = gl.createBuffer(); gl.bindVertexArray(vao.o); gl.bindBuffer(gl.ARRAY_BUFFER, buf.o); gl.bufferData(gl.ARRAY_BUFFER, ov.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 36, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 16); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 36, 32); gl.bindVertexArray(null); return true;
  }
  function resize(w, h, d, s) { // w,h: aygıt pikseli; s: ilmek boyu (aygıt pikseli)
    dpr = d; W = cv.width = w; H = cv.height = h; S = s; LW = Math.ceil(w / s); LH = Math.ceil(h / s);
    const t = (k, f = gl.RGBA8) => { gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.texImage2D(gl.TEXTURE_2D, 0, f, LW, LH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }; t('col'); t('meta'); t('b1'); t('b2');
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.scene); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.col, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tex.meta, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    for (const k of ['b1', 'b2']) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb[k]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex[k], 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  let bandW = 1, bandH = 1;
  const setBand = c => { bandW = c.width; bandH = c.height; gl.bindTexture(gl.TEXTURE_2D, tex.band); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
  const setFont = c => { gl.bindTexture(gl.TEXTURE_2D, tex.font); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
  // o: {x,y merkez; flip,rot,shear,em,hgt,a,gold,mix:[r,g,b,k],k,sx,sy,clip}
  const D = {};
  function spr(name, x, y, o = D) {
    const s = typeof name === 'string' ? Atlas.spr[name] : name; if (!s || n >= MAX) return; let u = s.u, v = s.v, w = s.w, h = s.h, sx = o.sx ?? 1, sy = o.sy ?? 1;
    let dw = Math.max(1, Math.round(w * sx)), dh = Math.max(1, Math.round(h * sy)), cx = Math.round(x - dw / 2) + dw / 2, cyy = Math.round(y - dh / 2) + dh / 2;
    if (o.clip) { const [x0, y0, x1, y1] = o.clip; let l = cx - dw / 2, t = cyy - dh / 2, r = l + dw, b = t + dh; const L = Math.max(l, x0), T0 = Math.max(t, y0), R = Math.min(r, x1), B = Math.min(b, y1); if (R <= L || B <= T0) return; u += (L - l) / sx; v += (T0 - t) / sy; w = (R - L) / sx; h = (B - T0) / sy; dw = R - L; dh = B - T0; cx = (L + R) / 2; cyy = (T0 + B) / 2; }
    const i = n++ * F, m = o.mix; inst[i] = cx; inst[i + 1] = cyy; inst[i + 2] = dw; inst[i + 3] = dh; if (o.flip) { inst[i + 4] = u + w; inst[i + 6] = -w; } else { inst[i + 4] = u; inst[i + 6] = w; } inst[i + 5] = v; inst[i + 7] = h;
    if (m) { inst[i + 8] = m[0]; inst[i + 9] = m[1]; inst[i + 10] = m[2]; inst[i + 11] = m[3]; } else inst[i + 8] = inst[i + 9] = inst[i + 10] = inst[i + 11] = 0;
    inst[i + 12] = o.rot || 0; inst[i + 13] = o.shear || 0; inst[i + 14] = o.em || 0; inst[i + 15] = o.hgt ?? 0.55; inst[i + 16] = o.a ?? 1; inst[i + 17] = o.gold || 0; inst[i + 18] = inst[i + 19] = 0; inst[i + 20] = o.k ?? 1;
  }
  // düz renk dikdörtgen (ilmek koordinatı)
  const pxo = { mix: [0, 0, 0, 1] };
  function rect(x, y, w, h, c, o = D) { if (n >= MAX || w <= 0 || h <= 0) return; const s = Atlas.spr.px, i = n++ * F; inst[i] = x + w / 2; inst[i + 1] = y + h / 2; inst[i + 2] = w; inst[i + 3] = h; inst[i + 4] = s.u + 1; inst[i + 5] = s.v + 1; inst[i + 6] = 0.5; inst[i + 7] = 0.5; inst[i + 8] = c[0]; inst[i + 9] = c[1]; inst[i + 10] = c[2]; inst[i + 11] = 1; inst[i + 12] = o.rot || 0; inst[i + 13] = 0; inst[i + 14] = o.em || 0; inst[i + 15] = o.hgt ?? 0.3; inst[i + 16] = o.a ?? 1; inst[i + 17] = o.gold || 0; inst[i + 18] = inst[i + 19] = 0; inst[i + 20] = o.k ?? 1; }
  function line(x0, y0, x1, y1, th, c, o = D) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1; rect((x0 + x1) / 2 - L / 2, (y0 + y1) / 2 - th / 2, L, th, c, { ...o, rot: Math.atan2(dy, dx) }); }
  const light = (x, y, r, c, k = 1) => { if (lights.length < 1590) lights.push(x, y, r, r, c[0] * k, c[1] * k, c[2] * k, 0); };
  const ripple = (x, y, a, t) => { rips.push([x, y, t, a]); if (rips.length > 8) rips.shift(); };
  // üst katman (aygıt pikseli)
  const vtx = (x, y, u, v, r, g, b, a, m) => { if (on >= OMAX) return; const i = on++ * OV; ov[i] = x; ov[i + 1] = y; ov[i + 2] = u; ov[i + 3] = v; ov[i + 4] = r; ov[i + 5] = g; ov[i + 6] = b; ov[i + 7] = a; ov[i + 8] = m; };
  function yarn(xs, ys, o0, cnt, w, c, a, off = 0) { // ipliği şerit olarak ör
    let px = 0, py = 0, pu = 0, nx0, ny0, u = off; for (let i = 0; i < cnt; i++) { const j = o0 + i, x = xs[j], y = ys[j], a0 = Math.max(0, i - 1), a1 = Math.min(cnt - 1, i + 1); let tx = xs[o0 + a1] - xs[o0 + a0], ty = ys[o0 + a1] - ys[o0 + a0]; const L = Math.hypot(tx, ty) || 1, nx = -ty / L * w, ny = tx / L * w; if (i) { u += Math.hypot(x - px, y - py) / w; vtx(px - nx0, py - ny0, pu, -1, c[0], c[1], c[2], a, 0); vtx(px + nx0, py + ny0, pu, 1, c[0], c[1], c[2], a, 0); vtx(x - nx, y - ny, u, -1, c[0], c[1], c[2], a, 0); vtx(x - nx, y - ny, u, -1, c[0], c[1], c[2], a, 0); vtx(px + nx0, py + ny0, pu, 1, c[0], c[1], c[2], a, 0); vtx(x + nx, y + ny, u, 1, c[0], c[1], c[2], a, 0); } px = x; py = y; nx0 = nx; ny0 = ny; pu = u; }
  }
  const quad = (x, y, w, h, u0, v0, u1, v1, c, a, m) => { vtx(x, y, u0, v0, c[0], c[1], c[2], a, m); vtx(x + w, y, u1, v0, c[0], c[1], c[2], a, m); vtx(x, y + h, u0, v1, c[0], c[1], c[2], a, m); vtx(x, y + h, u0, v1, c[0], c[1], c[2], a, m); vtx(x + w, y, u1, v0, c[0], c[1], c[2], a, m); vtx(x + w, y + h, u1, v1, c[0], c[1], c[2], a, m); };
  const glow = (x, y, r, c, a = 1) => quad(x - r, y - r, r * 2, r * 2, -1, -1, 1, 1, c, a, 2); const dot = (x, y, r, c, a = 1) => quad(x - r, y - r, r * 2, r * 2, -1, -1, 1, 1, c, a, 3);
  const bind = (i, k, u) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1i(u, i); };
  const ripA = new Float32Array(32);
  function begin(g) { // g: {scroll, warpY, dim, loomY, warpK}
    n = 0; on = 0; lights.length = 0; G = g;
  }
  let G = {};
  function flush(t, fx) {
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fb.scene); gl.viewport(0, 0, LW, LH); gl.bindVertexArray(vao.e); gl.useProgram(P.gnd.p); bind(0, 'band', P.gnd.u.uB); gl.uniform2f(P.gnd.u.uL, LW, LH); gl.uniform4f(P.gnd.u.uG, G.scroll, G.warpY, G.dim, G.warpK ?? 1); gl.uniform1f(P.gnd.u.uP, G.loomY); gl.uniform2f(P.gnd.u.uBS, bandW, bandH); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (n) { gl.useProgram(P.spr.p); bind(0, 'atlas', P.spr.u.uA); gl.uniform2f(P.spr.u.uL, LW, LH); gl.bindVertexArray(vao.s); gl.bindBuffer(gl.ARRAY_BUFFER, buf.s); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.subarray(0, n * F)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.b1); gl.bindVertexArray(vao.e); gl.useProgram(P.ext.p); bind(0, 'col', P.ext.u.uC); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (lights.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.lit.p); gl.uniform2f(P.lit.u.uL, LW, LH); gl.bindVertexArray(vao.l); gl.bindBuffer(gl.ARRAY_BUFFER, buf.l); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(lights)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lights.length / 8); gl.disable(gl.BLEND); gl.bindVertexArray(vao.e); }
    gl.useProgram(P.blur.p); for (let i = 0; i < 2; i++) { const s = i ? 2.2 : 1; gl.bindFramebuffer(gl.FRAMEBUFFER, fb.b2); bind(0, 'b1', P.blur.u.uC); gl.uniform2f(P.blur.u.uD, s / LW, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, fb.b1); bind(0, 'b2', P.blur.u.uC); gl.uniform2f(P.blur.u.uD, 0, s / LH); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(P.fin.p); const u = P.fin.u; bind(0, 'col', u.uC); bind(1, 'meta', u.uM); bind(2, 'b1', u.uB); gl.uniform2f(u.uL, LW, LH); gl.uniform1f(u.uS, S); gl.uniform1f(u.uT, t); gl.uniform1f(u.uH, H); gl.uniform1f(u.uFlash, fx.flash || 0); gl.uniform1f(u.uDanger, fx.danger || 0); gl.uniform1f(u.uDetail, S >= 5 ? 1 : 0.4); gl.uniform2f(u.uK, fx.kx || 0, fx.ky || 0); const tn = fx.tint || [1, 1, 1]; gl.uniform3f(u.uTint, tn[0], tn[1], tn[2]);
    ripA.fill(0); rips.forEach((r, i) => ripA.set(r, i * 4)); while (rips.length && t - rips[0][2] > 2.2) rips.shift(); gl.uniform4fv(u.uR, ripA); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (on) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P.ov.p); bind(0, 'font', P.ov.u.uF); gl.uniform2f(P.ov.u.uR, W, H); gl.bindVertexArray(vao.o); gl.bindBuffer(gl.ARRAY_BUFFER, buf.o); gl.bufferSubData(gl.ARRAY_BUFFER, 0, ov.subarray(0, on * OV)); gl.drawArrays(gl.TRIANGLES, 0, on); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null);
  }
  return { init, resize, setBand, setFont, spr, rect, line, light, ripple, yarn, quad, glow, dot, begin, flush, get S() { return S; }, get LW() { return LW; }, get LH() { return LH; }, get W() { return W; }, get H() { return H; }, get dpr() { return dpr; }, get stats() { return { n, on, l: lights.length / 8 }; } };
})();
