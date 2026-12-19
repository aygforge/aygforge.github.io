# Kareleri 1920x1080 tanıtım düzenine yerleştirir: oyun görüntüsü + alt altyazı bandı
import json, sys, os, math
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SRC, OUT, LANG = sys.argv[1], sys.argv[2], sys.argv[3]
HERE=os.path.dirname(os.path.abspath(__file__))
CAPS=json.load(open(os.path.join(HERE,'captions.json'),encoding='utf8'))[LANG]
TL=json.load(open(os.environ['CUT']))['frames'] if os.environ.get('CUT') else json.load(open(os.path.join(SRC,'timeline.json')))['frames']
W,H=1920,1080; GW,GH=1664,936; GX,GY=(W-GW)//2,14
EVENT={'event','ship','wtown','wbay','tree','end_event'}
ENDCARD={'end','end_event'}
F1=ImageFont.truetype(os.path.join(HERE,'fonts/fredoka_700.ttf'),50); F2=ImageFont.truetype(os.path.join(HERE,'fonts/fredoka_600.ttf'),30)
os.makedirs(OUT,exist_ok=True)
def bg(event):
    im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im)
    top,bot=((24,30,58),(14,40,52)) if event else ((26,20,38),(16,34,46))
    for y in range(H):
        k=y/H; d.line([(0,y),(W,y)],fill=tuple(int(top[i]+(bot[i]-top[i])*k) for i in range(3)))
    return im
BG={True:bg(True),False:bg(False)}
def cap_img(key):
    t,s=CAPS[key]; im=Image.new('RGBA',(W,H-GY-GH),(0,0,0,0)); d=ImageDraw.Draw(im)
    bw=max(d.textlength(t,font=F1),d.textlength(s,font=F2))+120
    x0=(W-bw)/2; d.rounded_rectangle([x0,4,x0+bw,H-GY-GH-8],radius=18,fill=(24,14,34,235),outline=(242,193,78,255),width=4)
    cx=W/2
    for dx,dy in((0,4),):
        d.text((cx+dx,18+dy),t,font=F1,fill=(0,0,0,200),anchor='ma')
    d.text((cx,18),t,font=F1,fill=(255,246,221,255),anchor='ma')
    d.text((cx,78),s,font=F2,fill=(255,217,138,255),anchor='ma')
    return im
CAPIMG={k:cap_img(k) for k in CAPS}
# altyazı geçişleri: aynı yazı ardışık bölümlerde sürüyorsa solup yeniden gelmez
keys=[f['cap'] for f in TL]; alpha=[0.0]*len(keys); FADE=7
i=0
while i<len(keys):
    j=i
    while j<len(keys) and keys[j]==keys[i]: j+=1
    if keys[i]:
        for k in range(i,j): alpha[k]=max(0.0,min(1.0,(k-i+1)/FADE,(j-k)/FADE))
    i=j
SNOW=[((x*397)%W,(x*211)%H,1+(x%3)) for x in range(90)]
def work(idx):
    f=TL[idx]; key=f['cap']; ev=key in EVENT
    im=BG[ev].copy()
    if ev:
        d=ImageDraw.Draw(im)
        for (x,y,s) in SNOW:
            yy=(y+idx*(1.2+s*.5))%H; xx=(x+8*math.sin(idx/25+x))%W
            if GX-6<xx<GX+GW+6 and yy<GY+GH+6: continue
            d.rectangle([xx,yy,xx+s*2,yy+s*2],fill=(235,242,255))
    src=Image.open(os.path.join(SRC,'%05d.jpg'%f.get('src',idx))).convert('RGB')
    if key in ENDCARD:  # ana menünün alttaki teknik yazısını gizle
        import numpy as np
        a=np.asarray(src).astype(float); y0,y1,x0,x1=950,1045,360,1560
        k=np.linspace(0,1,y1-y0)[:,None,None]
        ker=np.ones(31)/31; sm=lambda r: np.stack([np.convolve(np.pad(r[:,c],15,mode='edge'),ker,'valid') for c in range(3)],1)
        top=sm(a[y0-6:y0,x0:x1].mean(0)); bot=sm(a[y1:y1+6,x0:x1].mean(0))
        a[y0:y1,x0:x1]=top[None]*(1-k)+bot[None]*k
        src=Image.fromarray(a.astype('uint8'))
    g=src.resize((GW,GH),Image.LANCZOS)
    sh=Image.new('RGBA',(GW+24,GH+24),(0,0,0,0)); ImageDraw.Draw(sh).rounded_rectangle([12,12,GW+12,GH+12],radius=10,fill=(0,0,0,150)); sh=sh.filter(ImageFilter.GaussianBlur(8))
    im.paste(sh,(GX-12,GY-6),sh)
    frame=Image.new('RGB',(GW+8,GH+8),(242,193,78) if ev else (110,80,50)); im.paste(frame,(GX-4,GY-4)); im.paste(g,(GX,GY))
    if key and alpha[idx]>0:
        c=CAPIMG[key].copy(); a=c.getchannel('A').point(lambda v:int(v*alpha[idx])); c.putalpha(a)
        im.paste(c,(0,GY+GH),c)
    im.save(os.path.join(OUT,'%05d.jpg'%idx),quality=94)
    return idx
if __name__=='__main__':
    n=len(TL); only=[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else range(n)
    with Pool(6) as p: p.map(work,only,chunksize=8)
    print('kare',len(list(only)))
