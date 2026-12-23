# Google Play mağaza görselleri: gerçek oyun ekranı 1:1 + piksel çerçeve + yerelleştirilmiş başlık
import json, os, sys, random
from PIL import Image, ImageDraw, ImageFont
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(os.path.join(HERE,'../..'))
L=json.load(open(os.path.join(HERE,'layout.json'))); TX=json.load(open(os.path.join(HERE,'texts.json'),encoding='utf8'))
RAW=sys.argv[1]; OUT=sys.argv[2]; LANGS=sys.argv[3].split(',') if len(sys.argv)>3 else list(TX)
LOGO=Image.open(os.path.join(ROOT,'store/GooglePlay/CozFis_Logo_Balikli_1x.png')).convert('RGBA')
FONT=os.path.join(ROOT,'tools/appstore/fonts/pixelify.ttf')
def font(sz,w='Bold'):
    f=ImageFont.truetype(FONT,sz); f.set_variation_by_name(w); return f
KEYS=['01_fishing','02_town','03_fish','04_explore','05_collection','06_gear','07_season','08_event']
COL=[((22,70,110),(10,34,64)),((40,92,120),(16,44,70)),((18,96,110),(8,46,64)),((16,66,128),(8,30,72)),((70,46,92),(32,20,50)),((92,52,34),(44,24,20)),((64,52,96),(26,22,48)),((26,34,80),(10,12,36))]
GOLD=(242,193,78); GOLD_D=(168,116,28); INK=(22,14,34); CREAM=(255,246,221)
def bg(W,H,c1,c2,seed,snow=False,B=16,P=8):
    im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im)
    for y in range(0,H,B):
        k=y/H; d.rectangle([0,y,W,y+B],fill=tuple(int(c1[i]+(c2[i]-c1[i])*k) for i in range(3)))
    R=random.Random(seed)
    for _ in range(int(W*H/9000)):
        x=R.randrange(0,W)//P*P; y=R.randrange(0,H)//P*P; s=P*R.choice([1,1,1,2]); a=R.randint(40,110)
        col=(235,244,255) if snow else (255,240,200); base=im.getpixel((min(x,W-1),min(y,H-1)))
        d.rectangle([x,y,x+s-1,y+s-1],fill=tuple(int(base[i]+(col[i]-base[i])*a/255) for i in range(3)))
    return im
def frame(im,x,y,w,h,s):
    d=ImageDraw.Draw(im); d.rectangle([x+3*s,y+3*s,x+w+5*s,y+h+5*s],fill=(0,0,0))
    for k,col in ((3,INK),(2,GOLD),(1,GOLD_D)): o=k*s; d.rectangle([x-o,y-o,x+w-1+o,y+h-1+o],fill=col)
def fit(text,maxw,sz):
    while font(sz).getlength(text)>maxw: sz-=2
    return sz
def title(d,text,cx,y,sz,s):
    f=font(sz); w=f.getlength(text); x=cx-w/2
    for dx,dy in ((s,s),(s,0),(0,s),(2*s,2*s)): d.text((x+dx,y+dy),text,font=f,fill=INK)
    d.text((x,y),text,font=f,fill=CREAM)
def shot(lang,dev,d,i):
    T=TX[lang]; W,H=d['W'],d['H']; key=KEYS[i]; s=6 if W<2000 else 8
    im=bg(W,H,*COL[i],seed=i*7+W,snow=key in('07_season','08_event')); dr=ImageDraw.Draw(im); raw=os.path.join(RAW,lang,dev)
    if key=='07_season':
        tiles=[Image.open(os.path.join(raw,'07_season_%d.png'%k)).convert('RGB') for k in range(4)]; tw,th=tiles[0].size; gap=32; gw,gh=2*tw+gap,2*th+gap
    else:
        g=Image.open(os.path.join(raw,key+'.png')).convert('RGB'); gw,gh=g.size
    gx=(W-gw)//2; gy=d['band']; frame(im,gx,gy,gw,gh,s)
    if key=='07_season':
        dr.rectangle([gx,gy,gx+gw-1,gy+gh-1],fill=INK); fs=int(th*0.075); fl=font(fs); pad=fs//3
        for k,t in enumerate(tiles):
            tx=gx+(k%2)*(tw+gap); ty=gy+(k//2)*(th+gap); im.paste(t,(tx,ty))
            lw=fl.getlength(T['s'][k]); px,py=tx+pad*2,ty+pad*2
            dr.rectangle([px,py,px+lw+4*pad,py+fs+2*pad],fill=INK); dr.rectangle([px+pad//2,py+pad//2,px+lw+3.5*pad,py+fs+1.5*pad],fill=GOLD)
            dr.text((px+2*pad,py+pad*0.6),T['s'][k],font=fl,fill=INK)
    else: im.paste(g,(gx,gy))
    base=int(d['band']*0.5); sz=fit(T['t'][i],W-2*int(W*0.06),base)
    title(dr,T['t'][i],W//2,(d['band']-sz)//2-int(sz*0.2),sz,max(3,sz//20))
    return im
def feature(lang,d):
    T=TX[lang]; g=Image.open(os.path.join(RAW,lang,'feature','feature.png')).convert('RGB'); im=g.copy(); dr=ImageDraw.Draw(im)
    lg=LOGO.resize((LOGO.width*3,LOGO.height*3),Image.NEAREST); lx=(im.width-lg.width)//2; ly=58
    im.paste(lg,(lx,ly),lg)
    sz=fit(T['tag'],im.width-160,30); f=font(sz); w=f.getlength(T['tag']); px=(im.width-w)/2; py=ly+lg.height+22
    dr.rectangle([px-22,py-10,px+w+22,py+sz+14],fill=INK); dr.rectangle([px-18,py-6,px+w+18,py+sz+10],fill=GOLD)
    dr.text((px,py-2),T['tag'],font=f,fill=INK)
    return im
if __name__=='__main__':
    for lang in LANGS:
        o=os.path.join(OUT,lang); os.makedirs(o,exist_ok=True)
        for dev,d in L.items():
            if d['mode']=='feature': p=os.path.join(o,'CozFis_%s_feature_graphic_1024x500.png'%lang); feature(lang,d).save(p,optimize=True); print(p); continue
            for i in range(8):
                p=os.path.join(o,'CozFis_%s_%s_%02d_%dx%d.png'%(lang,dev,i+1,d['W'],d['H'])); shot(lang,dev,d,i).save(p,optimize=True); print(p)
