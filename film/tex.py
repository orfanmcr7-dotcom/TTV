# marbles, paintings and book spines, all generated
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng=np.random.default_rng(5); N=1024
def noise(n,seed,oct=6,pers=.5):
    r=np.random.default_rng(seed); out=np.zeros((n,n)); a=1; f=3
    for o in range(oct):
        g=r.random((f,f)); x=np.arange(n)*f/n; i=x.astype(int); t=x-i; t=t*t*(3-2*t); j=(i+1)%f
        A=g[np.ix_(i,i)];B=g[np.ix_(i,j)];C=g[np.ix_(j,i)];D=g[np.ix_(j,j)]; tx=t[None,:];ty=t[:,None]
        out+=a*((A*(1-tx)+B*tx)*(1-ty)+(C*(1-tx)+D*tx)*ty); a*=pers; f*=2
    return (out-out.min())/(out.max()-out.min())
def warp(im,sx,sy):
    y,x=np.mgrid[0:N,0:N]; return im[(y+sy).astype(int)%N,(x+sx).astype(int)%N]
def marble(name,base,veins,clouds,seed):
    c=np.ones((N,N,3))*np.array(base,float); cl=noise(N,seed,5)[...,None]; c=c*(1-cl*.0)+ (np.array(clouds,float)-c)*(cl**2)*.55
    for k,(col,width,amt) in enumerate(veins):
        w1,w2=noise(N,seed+10*k+1,6)-.5,noise(N,seed+10*k+2,6)-.5; f=warp(noise(N,seed+10*k+3,4,.45),w1*330,w2*330); d=np.abs(f-.5); m=np.exp(-(d/width)**1.1)*amt*(.25+.75*noise(N,seed+10*k+4,4)**1.5)
        c+= (np.array(col,float)-c)*np.clip(m,0,1)[...,None]
    Image.fromarray(np.clip(c,0,255).astype('uint8')).save(f'tex/{name}.png')
marble('calacatta',(243,240,234),[((150,146,142),.012,.85),((184,152,104),.007,.6),((120,118,118),.004,.7)],(226,222,216),3)
marble('nero',(22,22,25),[((220,214,204),.0045,.95),((150,120,80),.004,.6)],(40,40,46),11)
marble('verde',(24,58,46),[((150,190,165),.006,.7),((210,220,205),.003,.75)],(12,36,30),23)
marble('azul',(196,204,212),[((92,108,130),.014,.75),((240,240,240),.01,.7)],(160,174,190),31)
marble('crema',(222,206,182),[((178,148,112),.012,.55),((245,236,220),.012,.6)],(206,186,158),47)
# paintings
def paint(i,pal,mode):
    im=Image.new('RGB',(768,768),pal[0]); d=ImageDraw.Draw(im,'RGBA'); r=np.random.default_rng(100+i)
    if mode=='field':
        y=0
        for c in pal[1:]:
            h=int(r.uniform(120,260)); pts=[(0,y)]+[(x,y+r.normal(0,14)) for x in range(0,800,60)]+[(768,y+h+20),(0,y+h+20)]; d.polygon(pts,fill=c); y+=h
    if mode=='arcs':
        for k in range(9): c=pal[1+k%(len(pal)-1)]; x,y,s=r.uniform(0,768),r.uniform(0,768),r.uniform(120,420); a=r.uniform(0,360); d.pieslice((x-s,y-s,x+s,y+s),a,a+r.choice([90,180]),fill=c)
    if mode=='strokes':
        for k in range(70):
            c=pal[1+int(r.integers(len(pal)-1))]; x,y=r.uniform(-50,800),r.uniform(-50,800); a=r.normal(.5,.35); L=r.uniform(120,420); pts=[(x+np.cos(a)*t*L-np.sin(a)*np.sin(t*3)*30,y+np.sin(a)*t*L+np.cos(a)*np.sin(t*3)*30) for t in np.linspace(0,1,14)]; d.line(pts,fill=c,width=int(r.uniform(10,46)),joint='curve')
    if mode=='land':
        for k,c in enumerate(pal[1:]): b=230+k*95; pts=[(0,768)]+[(x,b+60*np.sin(x/150+k*2)+30*np.sin(x/47+k)) for x in range(0,800,16)]+[(768,768)]; d.polygon(pts,fill=c)
        d.ellipse((470,90,600,220),fill='#f6e3bd')
    a=np.asarray(im.filter(ImageFilter.GaussianBlur(1.2))).astype(float); g=noise(1024,300+i,8,.7)[:768,:768]; h=np.random.default_rng(i).normal(0,5,(768,768)); a=a*(.86+.26*g[...,None])+h[...,None]
    Image.fromarray(np.clip(a,0,255).astype('uint8')).save(f'tex/art{i}.png')
paint(0,['#e9e2d4','#1f2f4f','#c9a25a','#b4543a','#e9e2d4'],'field'); paint(1,['#efe8db','#22352c','#c08a3c','#8c9f8c','#1d1f24'],'arcs'); paint(2,['#d9d3c8','#1b2a49','#7d93ac','#e8b26a','#f3efe6','#a43c36'],'strokes')
paint(3,['#c9d6df','#8fa6b8','#5f7f8f','#3d5a5f','#22393c'],'land'); paint(4,['#23272e','#d1a758','#f0e6d2','#6a2f33','#3a4a5c'],'strokes'); paint(5,['#f1e9dc','#d7a59b','#7fa3bd','#cf9a35','#94a488'],'arcs'); paint(6,['#e8cfa6','#cf8a58','#9a5140','#5b3440','#2a2233'],'land'); paint(7,['#f4f1ea','#111318','#8f8c86','#111318','#c9a25a'],'arcs')
# a shelf of books, 1.2 m by 0.34 m per tile
im=Image.new('RGB',(1536,384),'#120d0a'); d=ImageDraw.Draw(im); r=np.random.default_rng(8); x=0; C=['#5e1f22','#1f3350','#d6c8ab','#2f4437','#a87a3a','#3b3836','#7a5a40','#8b8f94','#ece4d2','#20242b']
while x<1536:
    if r.random()<.05: x+=int(r.uniform(20,70)); continue
    w=int(r.uniform(22,58)); h=int(r.uniform(265,352)); c=C[int(r.integers(10))]; d.rectangle((x,384-h,x+w-2,384),fill=c); d.rectangle((x,384-h,x+2,384),fill='#00000055'); g='#d8b56a' if r.random()<.7 else '#eee6d6'
    d.rectangle((x+4,384-h+26,x+w-6,384-h+30),fill=g); d.rectangle((x+4,350,x+w-6,353),fill=g)
    if w>30: d.rectangle((x+w//2-4,384-h+60,x+w//2+3,384-h+150),fill=g)
    x+=w
im.save('tex/books.png')
im=Image.open('../ph/sky/belfast_sunset_puresky.jpg').convert('RGB').crop((3300,1050,5700,2060)).resize((1024,432)); d=ImageDraw.Draw(im)
for k,(c,b) in enumerate([('#3b3552',300),('#26253c',335),('#12142a',370)]): d.polygon([(0,432)]+[(x,b+34*np.sin(x/90+k*2.1)+14*np.sin(x/23+k)) for x in range(0,1030,6)]+[(1024,432)],fill=c)
im.save('tex/film.png')
