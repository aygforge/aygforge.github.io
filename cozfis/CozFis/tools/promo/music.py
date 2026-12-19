# CozFis tanıtım müziği — tamamen özgün, numpy ile sentezlenir (lisanslı içerik yok)
import numpy as np, wave, sys
SR=44100; BPM=100; B=60/BPM; DUR=float(sys.argv[2]) if len(sys.argv)>2 else 52.0
N=int(SR*DUR); L=np.zeros(N); R=np.zeros(N)
def hz(m): return 440*2**((m-69)/12)
def env(n,a=0.005,d=0.3,s=0.0,rel=0.05):
    t=np.arange(n)/SR; e=np.exp(-t/d)*(1-s)+s; at=int(a*SR); e[:at]*=np.linspace(0,1,at) if at>0 else 1
    rl=int(rel*SR); e[-rl:]*=np.linspace(1,0,rl); return e
def add(sig,t0,pan=0.0,g=1.0):
    i=int(t0*SR); j=min(N,i+len(sig)); 
    if i>=N: return
    s=sig[:j-i]*g; L[i:j]+=s*(1-pan)/1.0; R[i:j]+=s*(1+pan)/1.0
def bell(m,dur=1.2):
    n=int(dur*SR); t=np.arange(n)/SR; f=hz(m)
    s=np.sin(2*np.pi*f*t)+.45*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/.25)+.25*np.sin(2*np.pi*f*5.4*t)*np.exp(-t/.08)
    return s*env(n,.002,.55)
def pluck(m,dur=.6,bright=1.0):
    n=int(dur*SR); t=np.arange(n)/SR; f=hz(m)
    s=np.sin(2*np.pi*f*t)+.3*bright*np.sin(2*np.pi*2*f*t)+.12*bright*np.sin(2*np.pi*3*f*t)
    return s*env(n,.003,.22)
def pad(ms,dur):
    n=int(dur*SR); t=np.arange(n)/SR; s=np.zeros(n)
    for m in ms:
        for dt in (-.06,.06): s+=np.sin(2*np.pi*hz(m)*(1+dt/100)*t)
    e=np.minimum(1,t/.4)*np.minimum(1,(dur-t)/.5); return s*e/len(ms)
def bass(m,dur):
    n=int(dur*SR); t=np.arange(n)/SR; f=hz(m)
    s=np.sin(2*np.pi*f*t)+.25*np.sign(np.sin(2*np.pi*f*t))*.3
    return s*env(n,.005,.35,.25,.06)
rng=np.random.default_rng(7)
def jingle(dur=.09):
    n=int(dur*SR); s=rng.standard_normal(n); s=np.diff(np.concatenate([[0],s]))  # parlak gürültü
    t=np.arange(n)/SR; s+= .6*np.sin(2*np.pi*6200*t)+.4*np.sin(2*np.pi*8300*t)
    return s*np.exp(-t/.03)
def kick(): n=int(.18*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(90*np.exp(-t*18)+45)*t)*np.exp(-t/.09)
# akorlar (F majör): F C Dm Bb  |  sakin bölüm: F Am Bb C
festive=[[53,57,60],[48,52,55],[50,53,57],[46,50,53]]
calm=[[53,57,60],[45,48,52],[46,50,53],[48,52,55]]
# özgün melodi (yarı-vuruş birimleri, None=es)
melA=[72,74,76,None,77,76,74,72,  71,72,74,None,72,None,None,None, 69,71,72,74,72,71,69,67, 69,None,72,None,74,None,None,None]
melB=[69,None,72,74,72,69,67,None, 65,67,69,None,67,65,64,None, 62,64,65,67,69,None,72,None, 71,None,69,67,69,None,None,None]
EVENT_END=float(sys.argv[3]) if len(sys.argv)>3 else 21.0; END=DUR-4.2
bar=4*B; t=0.0; k=0
while t<END:
    sec = 'fest' if t<EVENT_END else 'calm'
    ch=(festive if sec=='fest' else calm)[k%4]
    add(pad([c+12 for c in ch],bar+.3),t,0,.10)
    for q in range(4):
        add(bass(ch[0]-12 if q%2==0 else ch[2]-12, B*.95), t+q*B, 0, .22)
        if sec=='fest': add(kick(),t+q*B,0,.30)
    if sec=='fest':
        for e in range(8): add(jingle(), t+e*B/2+ (B/4 if e%2 else 0), .35*(1 if e%2 else -1), .07 if e%2 else .05)
    mel = melA if (k//2)%2==0 else melB
    half=mel[(k%2)*16:(k%2)*16+16]
    for i,m in enumerate(half):
        if m is None: continue
        tt=t+i*B/4*2/2  # 8'lik
        tt=t+i*(bar/16)
        if sec=='fest': add(bell(m+12,1.0),tt,.15,.13); add(pluck(m,.4,.6),tt,-.1,.07)
        else: add(pluck(m,.7,1.0),tt,.1,.15); add(bell(m+24,.6),tt,-.2,.025)
    t+=bar; k+=1
# kapanış: F majör akor + çan
for i,m in enumerate([65,69,72,77,81]): add(bell(m,3.5),END+.05+i*.09,(i-2)*.15,.12)
add(pad([53,57,60,65],4.0),END,0,.14); add(bass(41,3.5),END,0,.25)
# karışım: yumuşak sıkıştırma + giriş/çıkış
mix=np.stack([L,R],1); mix/=np.max(np.abs(mix))+1e-9; mix=np.tanh(mix*1.4)/np.tanh(1.4)
fi=int(.6*SR); mix[:fi]*=np.linspace(0,1,fi)[:,None]; fo=int(1.2*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix*=0.85
with wave.open(sys.argv[1],'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
print('ok',DUR)
