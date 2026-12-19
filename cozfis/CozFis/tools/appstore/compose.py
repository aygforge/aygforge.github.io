# App Store görselleri: gerçek oyun ekranı + piksel çerçeve + İngilizce başlık. Oyun görüntüsü ölçeklenmez (1:1 piksel).
import json, os, sys, random
from PIL import Image, ImageDraw, ImageFont
HERE=os.path.dirname(os.path.abspath(__file__)); L=json.load(open(os.path.join(HERE,'layout.json')))
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
LOGO=Image.open('/home/user/aygforge.github.io/cozfis/CozFis/store/GooglePlay/CozFis_Logo_Balikli_1x.png').convert('RGBA')
def font(sz,w='Bold'):
    f=ImageFont.truetype(os.path.join(HERE,'fonts/pixelify.ttf'),sz); f.set_variation_by_name(w); return f
SHOTS=[('01','Relax, Fish & Discover','01_fishing',((22,70,110),(10,34,64))),
       ('02','Your Cozy Coastal Escape','02_town',((40,92,120),(16,44,70))),
       ('03','Discover Unique Fish','03_fish',((18,96,110),(8,46,64))),
       ('04','Explore Beautiful Waters','04_explore',((16,66,128),(8,30,72))),
       ('05','Complete Your Collection','05_collection',((70,46,92),(32,20,50))),
       ('06','Upgrade Your Fishing Gear','06_gear',((92,52,34),(44,24,20))),
       ('07','Experience Every Season','07_season',((64,52,96),(26,22,48))),
       ('08','New Year Lanterns 2027','08_event',((26,34,80),(10,12,36)))]
SEASONS=['SPRING','SUMMER','AUTUMN','WINTER']
GOLD=(242,193,78); GOLD_D=(168,116,28); INK=(22,14,34); CREAM=(255,246,221)
def bg(W,H,c1,c2,seed,snow=False):
    im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im); B=16
    for y in range(0,H,B):  # basamaklı (piksel) gradyan
        k=y/H; d.rectangle([0,y,W,y+B],fill=tuple(int(c1[i]+(c2[i]-c1[i])*k) for i in range(3)))
    R=random.Random(seed)
    for _ in range(int(W*H/9000)):
        x=R.randrange(0,W)//8*8; y=R.randrange(0,H)//8*8; s=8*R.choice([1,1,1,2]); a=R.randint(40,110)
        col=(235,244,255) if snow else (255,240,200)
        base=im.getpixel((min(x,W-1),min(y,H-1))); mix=tuple(int(base[i]+(col[i]-base[i])*a/255) for i in range(3))
        d.rectangle([x,y,x+s-1,y+s-1],fill=mix)
    return im
def frame(im,x,y,w,h,s=8):
    d=ImageDraw.Draw(im)
    d.rectangle([x+3*s,y+3*s,x+w+3*s+2*s,y+h+3*s+2*s],fill=(0,0,0))  # sert piksel gölge
    # katmanlar: koyu dış hat, altın, koyu altın iç hat
    for k,col in ((3,INK),(2,GOLD),(1,GOLD_D)):
        o=k*s; d.rectangle([x-o,y-o,x+w-1+o,y+h-1+o],fill=col)
    # piksel köşe kesimleri
    for (cx,cy,sx,sy) in ((x-3*s,y-3*s,1,1),(x+w-1+3*s,y-3*s,-1,1),(x-3*s,y+h-1+3*s,1,-1),(x+w-1+3*s,y+h-1+3*s,-1,-1)):
        pass
    d.rectangle([x-s,y-s,x+w-1+s,y+h-1+s],fill=GOLD_D)
def title_lines(text,maxw,sz):
    f=font(sz); words=text.split(); lines=[]; cur=''
    for w_ in words:
        t=(cur+' '+w_).strip()
        if f.getlength(t)<=maxw or not cur: cur=t
        else: lines.append(cur); cur=w_
    lines.append(cur); return f,lines
def draw_title(d,lines,f,x,y,align,lh,s):
    for i,ln in enumerate(lines):
        w=f.getlength(ln); xx=x-w/2 if align=='c' else x; yy=y+i*lh
        for dx,dy in ((s,s),(s,0),(0,s),(2*s,2*s)): d.text((xx+dx,yy+dy),ln,font=f,fill=INK)
        d.text((xx,yy),ln,font=f,fill=CREAM)
def side_size(pw):
    sz=124
    while True:
        ok=True
        for sh in SHOTS:
            f,lines=title_lines(sh[1],pw,sz)
            if max(f.getlength(l) for l in lines)>pw or len(lines)>3: ok=False
        if ok: return sz
        sz-=4
def logo(scale): return LOGO.resize((LOGO.width*scale,LOGO.height*scale),Image.NEAREST)
def compose(dev,d,shot):
    num,text,key,(c1,c2)=shot; W,H=d['W'],d['H']; ev=key=='08_event'
    im=bg(W,H,c1,c2,hash((dev,num))&0xffff,snow=ev or key=='07_season'); dr=ImageDraw.Draw(im)
    raw=os.path.join(HERE,'raw',dev)
    if key=='07_season':
        tiles=[Image.open(os.path.join(raw,'07_season_%d.png'%i)).convert('RGB') for i in range(4)]
        tw,th=tiles[0].size; gap=32; gw,gh=2*tw+gap,2*th+gap
    else:
        g=Image.open(os.path.join(raw,key+'.png')).convert('RGB'); gw,gh=g.size
    if d['mode']=='side':
        gx=d['panel']; gy=(H-gh)//2
    else:
        gx=(W-gw)//2; gy=d['band']
    frame(im,gx,gy,gw,gh)
    if key=='07_season':
        dr.rectangle([gx,gy,gx+gw-1,gy+gh-1],fill=INK)
        fl=font(56)
        for i,t in enumerate(tiles):
            tx=gx+(i%2)*(tw+gap); ty=gy+(i//2)*(th+gap); im.paste(t,(tx,ty))
            lw=fl.getlength(SEASONS[i]); px,py=tx+28,ty+28
            dr.rectangle([px,py,px+lw+48,py+88],fill=INK); dr.rectangle([px+8,py+8,px+lw+40,py+80],fill=GOLD)
            dr.text((px+24,py+12),SEASONS[i],font=fl,fill=INK)
    else:
        im.paste(g,(gx,gy))
    # başlık
    if d['mode']=='side':
        pw=d['panel']-64-48-40; sz=side_size(pw); f,lines=title_lines(text,pw,sz)
        lh=int(sz*1.12); lg=logo(3); block=lh*len(lines)+56+lg.height; ty=(H-block)//2
        draw_title(dr,lines,f,64,ty,'l',lh,8)
        im.paste(lg,(64,ty+lh*len(lines)+56),lg)
    else:
        sz=150 if d['band']>=350 else 140; f,lines=title_lines(text,W-260,sz)
        lh=int(sz*1.1); ty=(d['band']-lh*len(lines))//2-int(sz*0.14)
        draw_title(dr,lines,f,W//2,ty,'c',lh,8)
    out=os.path.join(OUT,dev); os.makedirs(out,exist_ok=True)
    p=os.path.join(out,'CozFis_%s_%s_%dx%d.png'%(dev,num,W,H)); im.save(p,optimize=True); return p
if __name__=='__main__':
    only=sys.argv[2] if len(sys.argv)>2 else None
    for dev,d in L.items():
        for sh in SHOTS:
            if only and only not in (dev,sh[0]): continue
            print(compose(dev,d,sh))
