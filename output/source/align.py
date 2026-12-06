import re,subprocess,json
S=["17 yaşındaki bir kız…","yaklaşık 3 bin metre yükseklikten Amazon ormanlarına düştü.","Ve hayatta kaldı.","Adı Juliane Koepcke’ydi.","24 Aralık 1971’de annesiyle birlikte Peru’da LANSA 508 seferine bindi.","Uçak şiddetli bir fırtınanın içine girdi.","Ardından uçağın sağ kanadına yıldırım çarptı.","Kısa süre sonra uçak havada parçalanmaya başladı.","Juliane kendini bir anda uçağın dışında buldu.","Hâlâ üçlü koltuk sırasına bağlıydı.","Ve yaklaşık 3 bin metre aşağıdaki Amazon ormanlarına doğru düşüyordu.","Sonrasını hatırlamıyordu.","Gözlerini açtığında ormanın içindeydi.","Köprücük kemiği kırılmıştı, vücudunda yaralar vardı ve bir gözü neredeyse tamamen şişmişti.","Ama hayattaydı.","Uçaktaki 92 kişiden hayatta kalan tek kişi Juliane olmuştu.","Fakat kurtulmak için hâlâ Amazon ormanlarından çıkması gerekiyordu.","Ailesi yıllarca bu bölgede çalışan biyologlardı.","Babası ona kaybolursa akan suyu takip etmesini öğretmişti.","Çünkü küçük bir dere sonunda daha büyük bir nehre…","nehir de insanlara ulaşabilirdi.","Juliane de tam olarak bunu yaptı.","Günler boyunca yürüdü, derelerde ilerledi ve yalnızca birkaç şekerle hayatta kalmaya çalıştı.","Üzerinden geçen arama uçaklarını duyabiliyordu.","Ama sık orman örtüsü yüzünden onu göremiyorlardı.","On birinci gün bir tekne buldu.","Ardından bölgede çalışan insanlar tarafından fark edildi ve kurtarıldı.","17 yaşındaki Juliane, yaklaşık 3 bin metrelik düşüşten…","ve Amazon’da geçen 11 günden sağ çıkmıştı.","İnanması güç ama bu gerçekten yaşandı."]
rep={'17':'on yedi','3':'üç','24':'yirmi dört','1971':'bin dokuz yüz yetmiş bir','508':'beş yüz sekiz','92':'doksan iki','11':'on bir'}
def syl(s):
    s=re.sub(r'\d+',lambda m:rep[m.group()],s); s=s.replace('Juliane','yuliyane').replace('Koepcke','köpke').replace('LANSA','lansa')
    return len(re.findall(r'[aeıioöuüâAEIİOÖUÜ]',s))
syls=[syl(s) for s in S]
out=subprocess.run(['ffmpeg','-hide_banner','-i','narr.mp3','-af','silencedetect=n=-38dB:d=0.25','-f','null','-'],capture_output=True,text=True).stderr
st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',out)]; en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',out)]
# speech segments: from en[i] to st[i] (first silence starts at 0)
segs=[]
for i in range(len(en)):
    a=en[i]; b=st[i+1] if i+1<len(st) else 123.6
    segs.append((a,b))
N=len(segs); M=len(S)
rate=sum(syls)/sum(b-a for a,b in segs)
import math
INF=1e18
dp=[[INF]*(N+1) for _ in range(M+1)]; bk=[[0]*(N+1) for _ in range(M+1)]
dp[0][0]=0
for i in range(1,M+1):
  for j in range(1,N+1):
    for k in range(j):
      if dp[i-1][k]>=INF: continue
      d=segs[j-1][1]-segs[k][0]
      gaps=sum(segs[t+1][0]-segs[t][1] for t in range(k,j-1))
      c=(math.log((d-gaps)*rate/syls[i-1]))**2*10+ gaps*0.5
      if dp[i-1][k]+c<dp[i][j]: dp[i][j]=dp[i-1][k]+c; bk[i][j]=k
j=N; res=[]
for i in range(M,0,-1):
  k=bk[i][j]; res.append((segs[k][0],segs[j-1][1])); j=k
res=res[::-1]
for s,(a,b),y in zip(S,res,syls): print(f"{a:7.2f} {b:7.2f} {y:3d} {(b-a)/y:.3f} {s}")
json.dump([[a,b,s] for s,(a,b) in zip(S,res)],open('timing.json','w'),ensure_ascii=False)
