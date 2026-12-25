from kit import *
# ------------------------------------------------------------------ outside
with room('front'):
    slab('stone',-6,-1.9,-.12,6,-.1,0,res=.06); slab('stone',-6.2,-2.3,-.24,6.2,-1.9,-.12,res=.08); slab('stone',-6.4,-2.7,-.36,6.4,-2.3,-.24,res=.08); slab('stone',-1.6,-14,-.42,1.6,-2.7,-.36,res=.1); slab('lawn',-22,-16,-.5,22,0,-.4,res=.35)
    for a,b,c,d in ((-6.5,-3.4,0,7),(3.4,6.5,0,7),(-3.4,-1.3,0,.3),(1.3,3.4,0,.3),(-3.4,-1.3,2.6,7),(1.3,3.4,2.6,7),(-1.3,1.3,2.4,4.3),(-1.3,-.6,0,2.4),(.6,1.3,0,2.4)): slab('brick',a,-.14,c,b,-.1,d,res=.07,r=.001)
    for s in (-1,1):
        rbox('trim',s*.72,-.2,0,.22,.16,2.45,r=.01); rbox('trim',s*.72,-.24,0,.28,.22,.2,r=.01)
        for X in (2.5,4.9): lathe('trim',s*X,-1.35,0,[(.38,0),(.38,.12),(.33,.16),(.3,.22)]+[(.28-.03*t,.25+t*4.8) for t in np.linspace(0,1,40)]+[(.33,5.12),(.38,5.2),(.38,5.3)],36)
        rbox('trim',s*2.35,-.16,-.02,2.4,.1,.28,res=.1); cyl('black',s*1.12,-.24,1.75,.05,.3,12); cyl('glow',s*1.12,-.24,1.78,.036,.24,12); lamp(s*1.12,-.4,1.9,14); tree(s*1.75,-.95,0,2.1,int(3+s),'nero')
        for i in range(8): rbox('hedge',s*2.2,-3.4-i*1.3,-.42,.7,1.28,.75,r=.12,k=3,res=.1)
        for i in range(4): cyl('black',s*1.7,-3.6-i*2.6,-.4,.03,.5,8); cyl('glow',s*1.7,-3.6-i*2.6,.0,.04,.08,10); lamp(s*1.6,-3.6-i*2.6,.1,5)
    rbox('trim',0,-.2,2.45,1.9,.2,.24,r=.01); rbox('trim',0,-.24,2.69,2.1,.3,.07,r=.02); slab('trim',-6,-1.95,5.3,6,-.1,5.6,res=.12); area(0,-1.1,5.25,8,1,60)
    slab('lawn',-70,-70,-.55,70,-16,-.45,res=1.2); slab('stone',-1.6,-30,-.46,1.6,-14,-.42,res=.3)
    for i in range(30): x=-43+i*3; q=[1,1.35,.8,1.2][i%4]; lathe('hedge',x+(i%3),-34-(i%5)*1.6,-.5,[(1e-4,0),(1.1*q,.6),(1.9*q,2.2*q),(1.7*q,4*q),(.8*q,5.4*q),(1e-4,6*q)],14)
# the front door opens on its left hinge (same red door as the 3D house)
with room('door'), at(0,0,0):
    rbox('red',0,-.12,.01,1.15,.055,2.32,r=.004,res=.05)
    for s in (-1,1):
        yy=-.12+s*.031
        for cx in (-.28,.28):
            for a,b in ((.16,.78),(.95,2.18)):
                for q in (-1,1): rbox('red',cx+q*.2,yy,a,.028,.014,b-a,r=.006); rbox('red',cx,yy,(a if q<0 else b)-.014,.42,.014,.028,r=.006)
        rbox('brass',.47,-.12+s*.075,.75,.022,.022,.75,r=.01,k=3)
        for h in (.8,1.44): rbox('brass',.47,-.12+s*.05,h,.018,.05,.018)
    rbox('brass',0,-.12,.01,1.12,.062,.16,r=.002)
with room('garden'):
    slab('stone',-9,19.1,-.12,9,22,-.02,res=.12); slab('stone',-9,22,-.12,-5,31,-.02,res=.2); slab('stone',5,22,-.12,9,31,-.02,res=.2); slab('stone',-5,29,-.12,5,31,-.02,res=.2)
    slab('azul',-5,22,-1.3,5,29,-1.25,res=.2); slab('azul',-5,21.95,-1.3,5,22,-.03,res=.2); slab('azul',-5,29,-1.3,5,29.05,-.03,res=.2); slab('azul',-5.05,22,-1.3,-5,29,-.03,res=.2); slab('azul',5,22,-1.3,5.05,29,-.03,res=.2); slab('water',-5,22,-.14,5,29,-.13,res=8)
    for y in (22.3,28.7): area(0,y,-.75,8,.4,240,(.35,.8,1),(90,0,0 if y>25 else 180))
    slab('lawn',-40,19,-.6,40,60,-.5,res=.8)
    for i in range(27): rbox('hedge',-19.5+i*1.5,33,-.5,1.55,1.1,1.6,r=.3,k=3,res=.2)
    for i in range(16): x=-20+i*2.67; lathe('hedge',x,34.6,-.5,[(1e-4,0),(.5,.3),(.75,1.4),(.6,3.4),(.3,5),(1e-4,5.9)],12)
    for x in (-7,7):
        for y in (23.6,26.6): rbox('white',x,y,.2,.75,1.9,.12,r=.05,k=3); rbox('walnut',x,y,.08,.8,1.95,.12); rbox('white',x,y+.75,.3,.7,.5,.12,r=.05,k=3,puff=.02)
    for x in (-8,-4,4,8): cyl('black',x,20.4,-.05,.14,.5,16); cyl('glow',x,20.4,.45,.1,.12,16); lamp(x,20.4,.7,18)
openings()
# ------------------------------------------------------------------ foyer
with room('foyer'):
    shell('foyer',panels=True,fres=.045,open_sides='n'); slab('paint',-4.5,10.9,0,4.5,11,3.5,res=.09)
    for s in (-1,1): slab('nero',s*4.1-.06,.35,.0005,s*4.1+.06,10.6,.003,res=.12)
    slab('nero',-4.1,.29,.0005,4.1,.41,.0032,res=.12); cyl('nero',0,2.6,.0003,1.25,.003,64,res=.1); cyl('calacatta',0,2.6,.0005,1.13,.004,64,res=.08); cyl('brass',0,2.6,.0006,.62,.0045,48,res=.1); cyl('nero',0,2.6,.0007,.59,.005,48,res=.1)
    slab('trim',-4.4,10.9,3.5,4.4,11,4.05,res=.1); slab('ceil',-4.5,9.9,3.5,4.5,11,3.55,res=.12) if 0 else None
    N=22; R=F/N; G=.29; y0=4.65
    for i in range(N):
        y=y0+i*G; slab('trim',-1.5,y,0,1.5,y+G+.005,(i+1)*R-.03,res=.09,r=.002); slab('calacatta',-1.55,y-.03,(i+1)*R-.03,1.55,y+G,(i+1)*R,res=.06,r=.008); slab('drapenavy',-.75,y-.034,(i+1)*R,.75,y+G,(i+1)*R+.012,res=.05,r=.005); slab('drapenavy',-.75,y-.04,i*R+.012,.75,y-.031,(i+1)*R+.012,res=.05,r=.003)
        cyl('brass',-.78,y-.045,i*R+.02,.008,1.56,8,axis='x')
    for s in (-1,1):
        P=[(s*1.5,y0-.05,R+.95),(s*1.5,y0+G*N,F+.95)]
        n=7
        for k in range(n):
            a,b=k/n+.004,(k+1)/n-.004; ya,yb=y0+a*G*N,y0+b*G*N; za,zb=a*F+R*.6,b*F+R*.6; V=[(s*1.5+e,yy,zz) for e in (-.006,.006) for yy,zz in ((ya,za),(yb,zb),(yb,zb+.82),(ya,za+.82))]; put('glass',np.array(V),[(0,1,2,3),(7,6,5,4),(0,4,5,1),(3,2,6,7),(1,5,6,2),(0,3,7,4)]); 
            for t in (a,b): cyl('brass',s*1.5,y0+t*G*N,t*F+R*.4,.012,.95,8)
        tube('brass',[(s*1.5,y0-.05,R*.6+.86),(s*1.5,y0+G*N*.5,F*.5+R*.6+.86),(s*1.5,y0+G*N,F+R*.6+.86),(s*1.5,11.05,F+.98)],.028,12)
        lathe('brass',s*1.5,y0-.12,0,[(1e-4,0),(.09,0),(.09,.04),(.045,.07),(.04,1.08),(.07,1.1),(.075,1.16),(.05,1.22),(1e-4,1.23)],20)
        rbox('glass',s*3,11.02,F+.05,2.9,.012,.88,res=9); rbox('brass',s*3,11.02,F+.95,3,.05,.04,r=.015,k=3); 
        for X in (1.55,2.5,3.45,4.35): cyl('brass',s*X,11.02,F,.013,.95,8)
        # console, mirror, lamps, flowers each side
        with at(s*4.38,7.2,0,90 if s<0 else 270):
            rbox('nero',0,-.22,.82,1.9,.44,.035,res=.05)
            for a in (-1,1): rbox('brass',a*.85,-.22,0,.03,.4,.82); rbox('brass',a*.85,-.22,0,.03,.4,.02)
            rbox('brass',0,-.22,.2,1.7,.36,.015); tablelamp(-.7,-.2,.855,'calacatta' if s<0 else 'navylac',.62,16); lathe('porcelain',.55,-.22,.855,[(1e-4,0),(.07,0),(.12,.12),(.11,.22),(.05,.3),(.06,.33)],24); flowers(.55,-.22,1.16,1.3)
            cyl('brass',0,-.04,1.75,.58,.03,48,axis='y',res=.2); cyl('mirror',0,-.052,1.75,.55,.02,48,axis='y',res=.2); scan('horse_statue_01',.05,-.2,.855,20,1.4); scan('ceramic_vase_03',-.25,-.2,.215,0,1); scan('wicker_basket_02',.4,-.2,.215,0,1.2)
        scan('GreenChair_01',s*3.85,9.3,0,90 if s<0 else -90,1.05); sconce(s*4.4,5.4,2.05,'e' if s<0 else 'w',14); sconce(s*4.4,8.95,2.05,'e' if s<0 else 'w',14); plant(s*3.8,.75,0,1.35,40*s); area(s*4.0,8,F+3.15,.3,5,22)
    ringlight(0,2.7,4.7,[(1.05,0,0),(.8,-.38,.12),(.52,-.72,-.08)],7.2,330); art('art2',0,10.88,2.3,0,0,'s') if 0 else None
    art('art1',-3,10.88,1.85,1.3,1.6,'s'); art('art5',3,10.88,1.85,1.3,1.6,'s')
    for x in (-3,3):
        for y in (2,6,9.6): down(x,y,7.2,34)
        down(x,1.2 if 0 else 4,7.2,34)
# ------------------------------------------------------------------ living
with room('living'):
    shell('living',panels=True,crown=None); coffer('living',4,3,.2)
    x,y=-10.2,4.6; rug('rug',-10.6,5.05,0,5.2,4,'brass')
    firebox(-14.4,4.8,.42,1.7,.5,'e','calacatta',3.5,2.9)
    for s in (-1,1): shelfunit(-14.4,4.8+s*2.75,0,2.3,3.0,'e','walnut',2,4,seed=5+s)
    sofa('boucle',-8.1,5.15,0,3.1,270,pil=(('velvetrust',-1.0,-6),('velvetnavy',1.0,8),('linen',.72,-10)),seats=3)
    sofa('velvetnavy',-10.7,7.65,0,2.7,0,seats=2,pil=(('boucle',-.8,8),('velvetrust',.8,-8)))
    for a in (-11.45,-9.95): scan('modern_arm_chair_01',a,2.95,0,180-8*(1 if a<-10 else -1),1.0)
    cyl('calacatta',-10.75,5.05,.3,.62,.045,52,res=.05); cyl('walnut',-10.75,5.05,0,.42,.3,40); cyl('nero',-10.1,5.6,.24,.36,.035,40,res=.05); cyl('brass',-10.1,5.6,0,.25,.24,32)
    scan('wooden_bowl_01',-10.9,5.2,.345,0,1.1); scan('book_encyclopedia_set_01',-10.55,4.8,.345,25,.55); scan('chess_set',-10.1,5.6,.275,15,.7)
    with at(-6.62,6.9,0): roundtable('brass','brass',0,0,0,.26,.55); tablelamp(0,0,.55,'nero',.62,22)
    floorlamp(-13.2,7.9 if 0 else 1.0,0,24); plant(-5.1,8.35,0,1.45,70); tree(-13.7,8.45 if 0 else .75,0,2.3,8) if 0 else None
    # grand piano by the window
    with at(-6.75,.95 if 0 else 1.0,0,0):
        pass
    for wx in (-11.8,-7.2): curtain(wx,.1,0,2.8,3.12,'n','drape')
    art('art0',-6.6,8.88,1.75,1.9,1.5,'s'); art('art3',-12.7,8.88,1.75,1.6,1.3,'s') if 0 else None
    for s in (-1,1): scan('Ottoman_01',-7.2+s*.55,1.05,0,0,.95,tint='#d8b08a')
    with at(-9.5,4.5,0): ringlight(-.55,.5,2.55,[(.95,0,0),(.6,.22,.1)],3.5,150)
    for x in (-13,-10.6,-8.3,-5.6):
        for y in (1.2,8): down(x,y,3.5,17)
# ------------------------------------------------------------------ dining
with room('dining'):
    shell('dining',panels=True); tray('dining',.8,.2,'ceil','led',90)
    rug('rugblue',-9.7,12.9,0,5.2,3.4,'brass')
    with at(-9.7,12.9,0):
        n=60; a=np.linspace(0,2*np.pi,n,endpoint=False); 
        rbox('verde',0,0,.72,3.4,1.2,.04,r=.018,k=3,res=.04)
        for s in (-1,1): lathe('brass',s*.95,0,0,[(.001,0),(.36,0),(.36,.02),(.2,.05),(.13,.3),(.15,.5),(.3,.71),(.001,.72)],36)
        for i in range(4):
            for s in (-1,1):
                X=-1.2+i*.8; scan('dining_chair_02',X,s*.86,0,0 if s>0 else 180,1.02,tint='#e9dcc4'); lathe('porcelain',X,s*.4,.76,[(1e-4,.004),(.09,.004),(.135,.018),(.137,.021),(.09,.009),(1e-4,.008)],28); lathe('brass',X,s*.4,.759,[(1e-4,0),(.16,0),(.163,.005),(1e-4,.005)],28); lathe('white',X,s*.4,.77,[(1e-4,0),(.05,0),(.035,.05),(.01,.09),(1e-4,.09)],10)
                for k in (-1,1): rbox('brass',X+k*.19,s*.4,.761,.014,.2,.004)
                lathe('glass',X+.17,s*.2,.76,[(1e-4,0),(.034,0),(.034,.004),(.005,.01),(.004,.09),(.03,.12),(.04,.16),(.032,.21),(.03,.21),(.038,.16),(.028,.123),(1e-4,.1)],16)
        for s in (-1,1): scan('GreenChair_01',s*2.15,0,0,90*s,1.03)
        scan('brass_candleholders',0,0,.76,90 if 0 else 0,.55); lathe('nero',-.72,0,.76,[(1e-4,0),(.08,0),(.11,.09),(.07,.2),(.08,.22)],24); flowers(-.72,0,.94,1.1); lathe('nero',.72,0,.76,[(1e-4,0),(.08,0),(.11,.09),(.07,.2),(.08,.22)],24); flowers(.72,0,.94,1.1,n=27)
        for s in (-1,1): scan('Chandelier_03',s*.85,0,1.78,0,1.05); lamp(s*.85,0,2.98,34,.3); lamp(s*.85,0,1.68,42,.25); cyl('brass',s*.85,0,2.85,.012,.5,8)
    cabinets(-9.7,14.62,0,3.4,.9,.5,0,6,'greenlac','brass',top='verde'); art('art4',-9.7,14.88,2.05,2.3,1.45,'s')
    for s in (-1,1): tablelamp(-9.7+s*1.35,14.6,.93,'brass',.6,16); sconce(-9.7+s*2.9,14.88,1.95,'s',11); sconce(-4.62,13.2+s*1.45,1.95,'w',8)
    scan('tea_set_01',-9.9,14.6,.93,0,.9); scan('wine_bottles_01',-9.1,14.62,.93,0,.8)
    curtain(-14.4,12,0,2.8,3.05,'e','drapegreen'); plant(-13.7,14.3,0,1.3,10); plant(-13.7,9.8,0,1.3,120)
    for x in (-13,-6.2): 
        for y in (9.7,14.3): down(x,y,3.3,28)
    area(-9.7,12.6,3.25,4,2,70,SOFT)
    with at(-6.8,9.1,0,180): rbox('greenlac',0,-.2,.0,1.9,.4,.0+.86,res=.12); rbox('verde',0,-.2,.86,1.95,.44,.03,res=.06); cyl('brass',0,-.035,1.75,.5,.03,44,axis='y',res=.2); cyl('mirror',0,-.047,1.75,.47,.02,44,axis='y',res=.2); scan('antique_ceramic_vase_01',-.6,-.2,.89); scan('brass_goblets',.55,-.2,.89,0,.9)
# ------------------------------------------------------------------ kitchen, open to the pool through a wall of glass
with room('kitchen'):
    shell('kitchen',feature={'s':'calacatta'},base=None); tray('kitchen',.85,.18,'ceil','led',110)
    cabinets(-3.3,11.42,0,1.9,3.18,.66,180,2,'walnut','brass',split=2.25,sh=False); cabinets(3.3,11.42,0,1.9,3.18,.66,180,2,'walnut','brass',split=2.25,sh=False)
    cabinets(0,11.42,0,4.7,.9,.66,180,6,'navylac','brass',top='calacatta',drawers=3)
    with at(0,11.1,0,180): # range, hood, shelves (faces +y)
        rbox('steel',0,-.36,.1,1.25,.66,.82,r=.008,res=.1); rbox('black',0,-.36,.92,1.25,.64,.02)
        for s in (-1,1): rbox('tv',s*.31,-.695,.2,.54,.015,.42,r=.01); rbox('brass',s*.31,-.73,.68,.5,.018,.018)
        for i in range(7): cyl('brass',-.5+i*.166,-.72,.81,.024,.035,16,axis='y')
        for a in (-.4,0,.4):
            for b in (-.2,-.5): cyl('black',a,b,.94,.09,.018,20)
        lathe('steel',-.4,-.5,.96,[(1e-4,0),(.11,0),(.12,.14),(.115,.14),(.105,.01),(1e-4,.01)],26); lathe('red',.0,-.22,.96,[(1e-4,0),(.12,.01),(.135,.1),(.13,.15),(.06,.19),(.015,.2),(.02,.225),(1e-4,.23)],28)
        V=np.array([(-.75,-.52,1.85),(.75,-.52,1.85),(.75,0,1.85),(-.75,0,1.85),(-.4,-.32,2.75),(.4,-.32,2.75),(.4,0,2.75),(-.4,0,2.75)]); 
        rbox('lacquer',0,-.26,1.75,1.5,.52,.12,r=.008); rbox('lacquer',0,-.2,1.87,1.1,.4,1.5,r=.02,k=2); rbox('brass',0,-.523,1.79,1.5,.01,.035); area(0,-.3,1.74,1.1,.2,16)
        for s in (-1,1):
            for h in (1.5,1.95): rbox('walnut',s*1.5,-.13,h,1.3,.26,.04); rbox('led',s*1.5,-.03,h-.008,1.2,.012,.008); area(s*1.5,-.1,h-.02,1.2,.05,6)
            for i in range(5): lathe('porcelain',s*1.5-.45+i*.2,-.14,1.54,[(1e-4,0),(.05,0),(.075,.07),(.07,.07),(.045,.008),(1e-4,.008)],20) if i%2 else scan(['ceramic_vase_02','brass_vase_02','ceramic_vase_04'][i//2],s*1.5-.45+i*.2,-.14,1.54,0,.75)
            scan('potted_plant_04',s*1.8,-.13,1.99,0,1.1); scan('brass_goblets',s*1.35,-.13,1.99,0,.6)
        scan('wooden_bowl_01',1.5,-.35,.93,0,1.1)
        for i,(a,b) in enumerate(((0,0),(.08,.05),(-.07,.05),(.02,-.07))): scan('food_apple_01',1.5+a,-.35+b,.965+.02*(i==0),i*70)
        rbox('walnut',-1.35,-.1,.93,.34,.03,.46,r=.012,k=2); rbox('oak',-1.55,-.13,.93,.28,.03,.36,r=.012,k=2); scan('wine_bottles_01',-1.8,-.3,.93,0,.6)
    # waterfall island
    rbox('calacatta',0,14.7,.88,3.7,1.3,.06,r=.006,res=.04); 
    for s in (-1,1): rbox('calacatta',s*1.82,14.7,0,.06,1.3,.88,res=.05)
    rbox('walnut',0,14.55,.08,3.58,.92,.8,res=.08); rbox('black',0,14.55,0,3.5,.84,.08,res=.3)
    for i in range(6): rbox('walnut',-1.49+i*.596,14.08,.1,.586,.022,.76,r=.003); rbox('brass',-1.49+i*.596,14.06,.8,.3,.014,.014)
    rbox('steel',-.75,14.55,.925,.7,.42,.018,r=.004); rbox('black',-.75,14.55,.937,.64,.36,.008); tap(-.75,14.82,.94,0,.34); lathe('porcelain',.95,14.65,.94,[(1e-4,0),(.08,0),(.13,.13),(.1,.28),(.06,.33),(.07,.36)],28); flowers(.95,14.65,1.27,1.6,n=34); scan('book_encyclopedia_set_01',.2,14.6,.94,200,.6)
    for i in range(4): scan('bar_chair_round_01',-1.2+i*.8,15.55,0,0,.95)
    globes([(-1.1,14.7),(0,14.7),(1.1,14.7)],1.95,3.5,.14,34)
    for s in (-1,1):
        plant(s*3.95,18.3,0,1.45,60*s); art('art6' if s<0 else 'art3',s*4.38,16.5,1.8,1.7,1.25,'e' if s<0 else 'w')
        for y in (12.4,17.6): down(s*3.8,y,3.3,18)
        with at(s*4.38,16.5,0,90 if s<0 else 270): rbox('walnut',0,-.2,.45,1.9,.4,.3,res=.1); rbox('calacatta',0,-.2,.75,1.94,.43,.025); scan('brass_vase_01' if s<0 else 'ceramic_vase_01',.7,-.2,.775); scan('mantel_clock_01',-.5,-.2,.775)
# ------------------------------------------------------------------ club room: cinema, bar, billiards
with room('club'):
    shell('club',base='navy',crown=None,feature={'e':'walnut'},fres=.06); tray('club',.9,.22,'navy','ledblue',70,(.45,.55,1))
    for i in range(46): rbox('walnut',5.0+i*.2,16.87,0,.09,.06,3.28,res=.2)
    picture('film',D+'/tex/film.png',1.6)
    with at(9.6,16.8,1.75): rbox('tv',0,-.05,-.9,3.9,.08,1.75,r=.01); sheet('film',lambda u,v:((u-.5)*3.78,-.095*np.ones_like(u),(v-.5)*1.6-.02),40,18,True); area(0,-.2,0,3.7,1.6,45,(.75,.7,1),(90,0,0)); rbox('ledblue',0,-.0,-1.0,3.7,.01,.02)
    rbox('walnut',9.6,16.55,.22,4.6,.45,.35,r=.01); rbox('nero',9.6,16.55,.57,4.64,.48,.03); scan('horse_head',8,16.55,.6,-20); scan('ceramic_vase_03',11.2,16.55,.6)
    for s in (-1,1): rbox('black',9.6+s*2.65,16.5,0,.34,.36,1.25,r=.02); [cyl('ink',9.6+s*2.65,16.33,h,.11,.02,24,axis='y') for h in (.35,.7,1.0)]
    rug('ruggrey',9.6,14.35,0,5.4,2.7)
    sofa('leather',9.6,13.55,0,3.6,180,d=1.12,seats=4,low=True,pil=(('velvetnavy',1.3,6),('boucle',-1.3,-6)))
    for s in (-1,1): scan('mid_century_lounge_chair',9.6+s*2.75,14.7,0,180-38*s if 0 else (180+35*s),.92)
    with at(9.6,14.95,0): rbox('nero',0,0,.36,1.5,.7,.04,res=.05); [rbox('brass',s*.6,0,0,.03,.6,.36) for s in (-1,1)]; scan('chess_set',-.3,0,.4,0,.9); scan('brass_goblets',.4,0,.4,20,.8)
    # bar along the east wall
    with at(14.4,11.6,0,270):
        rbox('nero',0,-1.55,1.02,3.6,.55,.05,res=.05); rbox('walnut',0,-1.5,0,3.5,.4,1.02,res=.09); rbox('led',0,-1.72,.99,3.4,.01,.015); area(0,-1.8,.97,3.4,.05,12)
        for i in range(24): rbox('walnut',-1.68+i*.146,-1.715,.08,.06,.03,.9,res=.2)
        cabinets(0,-.3,0,3.6,.92,.55,0,6,'navylac','brass',top='nero')
        for j in range(3):
            h=1.35+j*.5; rbox('brass',0,-.16,h,3.5,.28,.02); rbox('led',0,-.03,h+.03,3.4,.01,.3,res=.4); area(0,-.05,h+.2,3.4,.2,13,WARM,(90,0,0)); r=np.random.default_rng(j)
            for i in range(24):
                bx=-1.62+i*.141; bh=r.uniform(.24,.33); lathe(['nero','bronze','verde','rosewood','glass','brass'][int(r.integers(6))],bx,-.17,h+.02,[(1e-4,0),(.036,0),(.037,bh*.6),(.014,bh*.75),(.013,bh),(1e-4,bh)],12)
        globes([(-1.1,-1.55),(0,-1.55),(1.1,-1.55)],2.2,3.3,.09,14)
        for i in range(4): scan('bar_chair_round_01',-1.2+i*.8,-2.15,0,180,.98)
    with at(9.9,10.7,0,0): # billiards
        rbox('rosewood',0,0,.55,2.7,1.5,.25,r=.02); rbox('greenfelt',0,0,.79,2.42,1.22,.03,res=.04)
        for s in (-1,1): rbox('rosewood',s*1.29,0,.78,.13,1.52,.07,r=.015); rbox('rosewood',0,s*.7,.78,2.7,.13,.07,r=.015); [lathe('rosewood',s*1.15,q*.55,0,[(1e-4,0),(.05,0),(.04,.1),(.08,.35),(.09,.55)],16) for q in (-1,1)]
        k=0
        for i in range(5):
            for j in range(i+1): a=np.linspace(-np.pi/2,np.pi/2,9); lathe(['toy1','navylac','red','cloth1','toy3','greenlac','rosewood','black'][k%8],.55+i*.052,(j-i/2)*.06,.849,[(max(1e-4,.029*math.cos(t)),.029*math.sin(t)) for t in a],14); k+=1
        lathe('porcelain',-.7,.05,.849,[(max(1e-4,.029*math.cos(t)),.029*math.sin(t)) for t in np.linspace(-np.pi/2,np.pi/2,9)],14); tube('oak',[(-.8,-.1,.87),(.35,-.52,.9)],.008,8)
        rbox('brass',0,0,1.85,1.9,.09,.06); rbox('glow',0,0,1.84,1.8,.06,.01); area(0,0,1.82,1.8,.1,75); [cyl('brass',s*.7,0,1.9,.005,1.6,6,res=1) for s in (-1,1)]
    art('art7',10.6,9.12,1.85,2.2,1.3,'n'); art('art4',4.62,10.5,1.8,1.3,1.6,'e'); plant(5.2,16.2,0,1.3); sconce(4.62,11.65,2.,'e',7); sconce(4.62,14.75,2.,'e',7)
    for x in (6.2,9.6,12.2): down(x,9.7,3.28,30)
    for x in (6.2,9.6,13): down(x,12.4,3.5,34); down(x,15.8,3.28,20)
# ------------------------------------------------------------------ library
with room('library'):
    shell('library',crown='rosewood',base='rosewood'); coffer('library',3,3,.18,'rosewood')
    for i,yy in enumerate((1.5,7.5)): shelfunit(14.4,yy,0,2.8,3.15,'w','rosewood',3,5,seed=20+i)
    firebox(14.4,4.5,.12,1.1,.75,'w','nero',3.5,2.1); art('art6',14.0,4.5,2.1,1.5,1.05,'w')
    shelfunit(11.4,8.9,0,5.6,3.15,'s','rosewood',5,5,seed=31)
    rug('rugred',10.7,4.6,0,4.6,3.6,'brass')
    with at(11.0,4.6,0,270): # desk faces the door
        rbox('rosewood',0,0,.72,2.2,1.,.05,r=.012,k=2); rbox('leatherdark',0,0,.765,1.7,.7,.008,res=.05); rbox('rosewood',0,-.38,.2,2.0,.04,.52)
        for s in (-1,1): rbox('rosewood',s*.8,0,0,.46,.86,.72,res=.1); [rbox('brass',s*.8,.44,.2+j*.2,.16,.012,.012) for j in range(3)]
        scan('desk_lamp_arm_01',.72,.1,.77,150,.75); lamp(.55,.0,1.25,12); scan('book_encyclopedia_set_01',-.65,-.15,.77,15,.8); scan('standing_picture_frame_01',.35,-.25,.77,200); rbox('ink',0,.12,.774,.36,.25,.015); rbox('ink',0,.262,.78,.36,.012,.24)
        scan('modern_arm_chair_01',0,1.05,0,0,1.02,tint='#8a5a3c')
    for s in (-1,1): scan('ArmChair_01',8.3+.2*(s>0),4.75+s*1.15 if 0 else (5.9 if s>0 else 1.2),0,-70 if s>0 else 215,1.0) if s>0 else None
    scan('mid_century_lounge_chair',10.0,1.35,0,200,.95); floorlamp(11.2,.95,0,24); roundtable('nero','brass',9.05,1.0,0,.26,.5); area(9.5,4.5,3.25,4,3,110,SOFT); scan('mantel_clock_01',9.05,1.0,.5,180)
    curtain(7.2,.1,0,2.8,3.1,'n','drapegreen'); curtain(11.8,.1,0,2.8,3.1,'n','drapegreen')
    scan('vintage_grandfather_clock_01',4.95 if 0 else 4.92,6.9,0,90,1.1); art('art3',4.62,5.6 if 0 else 5.55,1.85,1.3,1.,'e'); scan('marble_bust_01',5.05,8.35,1.0,60,1.15); rbox('nero',5.05,8.35,0,.36,.36,1.0,r=.01)
    with at(10.9,4.6,0): scan('Chandelier_02',-.8,0,2.35,0,1.15); lamp(-.8,0,2.2,95,.28)
    for x in (6.3,9.5,12.7):
        for y in (1,8): down(x,y,3.5,38)
# ------------------------------------------------------------------ upstairs hall
with room('hall'):
    x0=-14.5; shell('hall',panels=True,open_sides='s')
    with at(-9.5,11,F,180): pass
    for a,b in ((-14.5,-7.6),(-6.1,-4.5),(4.5,5.5),(7,14.5)): slab('paint',a,11,F,b,11.1,7.2,res=.09); slab('trim',a,11.1,F,b,11.122,F+.16,res=.15)
    for a,b in ((-7.6,-6.1),(5.5,7)): slab('paint',a,11,F+2.4,b,11.1,7.2,res=.09)
    for x in (-10.4,10.4): rug('rugblue',x,12.35,F,6.6,1.5,'brass')
    rug('rugblue',0,12.35,F,8.8,1.5,'brass')
    for i,x in enumerate((-12.4,-9.4,9.4,12.4)): art(['art5','art6','art1','art3'][i],x,13.48,F+1.65,1.2,1.5,'s'); art(['art0','art2','art7','art4'][i],x+(.0),11.12,F+1.65,1.2,1.5,'n'); [sconce(x+s*.95,13.48,F+1.85,'s',8) for s in (-1,1)]
    for s in (-1,1): scan('ClassicConsole_01',s*3.4,13.2,F,0,.95); lathe('porcelain',s*3.1,13.25,F+.9,[(1e-4,0),(.07,0),(.11,.1),(.06,.24),(.07,.26)],22); flowers(s*3.1,13.25,F+1.14,1.2); tablelamp(s*3.75,13.25,F+.9,'brass',.55,14); plant(s*13.9,13.0,F,1.2)
    for x in (-13,-10.4,-7,-3.5,3.5,7,10.4,13): down(x,12.3,7.2,24)
    art('art7',-6.85,13.48,F+1.65,1.5,1.5,'s'); art('art0',6.25,13.48,F+1.65,1.5,1.5,'s')
    scan('Chandelier_01',0,12.3,F+2.2,0,1.1); lamp(0,12.3,F+2.0,50,.28)
# ------------------------------------------------------------------ main bedroom
with room('main'):
    shell('main',panels=True); tray('main',.8,.2,'ceil','led',80)
    rug('rug',-10.9,8.6,F,4.6,3.6,'brass')
    for i in range(20): rbox('velvetblue',-13.75+i*.3,10.82,F+.16,.29,.14,2.5,r=.05,k=4) # upholstered wall
    rbox('brass',-10.9,10.8,F+2.66,6.0,.18,.03)
    bed(-10.9,9.6,F,2.1,0,'velvetnavy',hh=1.25,tuft=7)
    for s in (-1,1): nightstand(-10.9+s*1.65,10.45,F,0); globes([(-10.9+s*1.65,10.4)],F+1.3,F+3.0,.09,14); scan('standing_picture_frame_01' if s<0 else 'potted_plant_04',-10.9+s*1.55,10.45,F+.565,-90,.9)
    with at(-10.9,8.05,F): rbox('boucle',0,0,.3,1.7,.5,.2,r=.07,k=4,puff=.01); [cyl('brass',a*.7,b*.16,0,.015,.31,8) for a in (-1,1) for b in (-1,1)]
    curtain(-14.4,6.6,F,2.6,2.95,'e','drapenavy')
    for a in (5.5,7.6): scan('modern_arm_chair_01',-13.3,a,F,90+(14 if a>6 else -14),.95)
    with at(-13.2,6.55,F): roundtable('calacatta','brass',0,0,0,.3,.5); scan('tea_set_01',0,0,.5,20,.5)
    cabinets(-9.3,4.88,F,2.2,.85,.5,180,4,'walnut','brass',top='calacatta',drawers=3); art('art3',-9.3,4.62,F+1.85,1.9,1.3,'n'); tablelamp(-8.5,4.85,F+.88,'nero',.6,16); scan('brass_vase_01',-10.1,4.85,F+.88,0,.8)
    ringlight(-10.9,7.4,F+2.3,[(.75,0,0),(.45,.2,.06)],7.2,120); plant(-5.05,7.6 if 0 else 10.3,F,1.4,30); 
    with at(-4.62,8.1,F,270): cyl('brass',0,-.035,1.5,.55,.03,44,axis='y',res=.2); cyl('mirror',0,-.047,1.5,.52,.02,44,axis='y',res=.2); rbox('walnut',0,-.18,.7,1.3,.34,.06); rbox('brass',0,-.18,.68,1.32,.36,.02); scan('ceramic_vase_01',.45,-.18,.76,0,.9)
    for x in (-13.4,-5.6):
        for y in (5.2,10.2): down(x,y,7.0,14)
# ------------------------------------------------------------------ main bathroom
with room('bath'):
    shell('bath',base=None,crown=None,feature={'s':'calacatta'}); tray('bath',.55,.16,'ceil','led',60)
    with at(-13.3,2.25,F,90): # tub under the window
        pr=[(1e-4,.0),(.36,.0),(.38,.03),(.42,.3),(.46,.56),(.455,.58),(.43,.58),(.41,.5),(.36,.2),(.3,.13),(1e-4,.12)]; p=np.array(pr); a=np.linspace(0,2*np.pi,56,endpoint=False); V=np.stack([np.outer(p[:,0],np.cos(a))*1.95,np.outer(p[:,0],np.sin(a))*.9,np.repeat(p[:,1:2],56,1)],-1).reshape(-1,3); put('porcelain',V,[(i*56+j,i*56+(j+1)%56,(i+1)*56+(j+1)%56,(i+1)*56+j) for i in range(len(p)-1) for j in range(56)])
        cyl('water',0,0,.42,.36,.004,48) if 0 else None; cyl('brass',.0,.62,0,.02,.95,12); tube('brass',[(0,.62,.93),(0,.55,.98),(0,.35,.96),(0,.33,.88)],.014,10)
    with at(-13.3,2.25,F): rbox('walnut',0,-.25,.585,1.0,.18,.025); scan('potted_plant_04',-.3,-.25,.61,0,.8)
    # double vanity on the south wall
    with at(-10.4,.1,F,180):
        rbox('walnut',0,-.27,.38,2.7,.5,.42,res=.08); rbox('calacatta',0,-.28,.8,2.76,.55,.05,res=.05); [rbox('brass',s*.67,-.535,.62,.9,.012,.014) for s in (-1,1)]; rbox('led',0,-.2,.372,2.5,.02,.008); area(0,-.25,.36,2.5,.2,14)
        for s in (-1,1): basin(s*.67,-.28,.85); tap(s*.67,-.08,.85,0,.3); cyl('led',s*.67,-.02,1.62,.44,.012,48,axis='y',res=.3); cyl('brass',s*.67,-.03,1.62,.425,.02,48,axis='y',res=.3); cyl('mirror',s*.67,-.045,1.62,.41,.02,48,axis='y',res=.3); area(s*.67,-.12,1.62,.8,.8,17,SOFT,(90,0,0))
        lathe('porcelain',0,-.25,.85,[(1e-4,0),(.05,0),(.08,.09),(.045,.2),(.05,.21)],20); flowers(0,-.25,1.04,.8,n=18)
    # glass shower in the north-east corner
    with at(-9.2,3.75,F): rbox('nero',0,0,0,1.8,1.3,.03,res=.06); rbox('glass',-.9,0,.03,.01,1.3,2.2,res=9); rbox('glass',-.45,-.65,.03,.9,.01,2.2,res=9); [cyl('brass',-.9,-.65,2.2,.012,q,8,axis=a) for a,q in (('x',1.8),('y',1.3))]; cyl('brass',.3,.1,2.28,.16,.02,32); cyl('brass',.3,.1,2.3,.012,.72,8); cyl('brass',-.9,-.65,.03,.012,2.18,8)
    rug('towel',-11.9,1.75 if 0 else 2.2,F,1.1,1.6)
    with at(-10.75,4.32,F): [cyl('brass',-.35,-.03,h,.009,.7,8,axis='x') for h in (.8,1.2)]; rbox('towel',0,-.035,.55,.55,.05,.67,r=.02,k=2); 
    tree(-13.8,3.85,F,2.0,14); scan('Ottoman_01',-13.85,.75,F,0,.75,tint='#e8dcc8'); globes([(-13.3,1.75),(-13.3,2.75)],F+2.15,F+3.04,.09,14)
    for x in (-13.6,-11.9,-9.4):
        for y in (.9,3.6): down(x,y,7.04,12,SOFT)
# ------------------------------------------------------------------ dressing room
with room('dressing'):
    shell('dressing',crown=None); r=np.random.default_rng(6)
    def pairs(r,c,h):
        for k in range(3):
            m=['ink','leather','leatherdark','lacquer'][int(r.integers(4))]
            for q in (0,1): shoe(m,c-.27+k*.21+q*.088,-.33,h+.025)
    def closet(x,y,face,w,n):
        with at(x,y,F,{'s':0,'e':90,'n':180,'w':270}[face]):
            rbox('walnut',0,-.01,0,w,.02,2.9,res=.12); rbox('walnut',0,-.3,2.88,w,.6,.04); rbox('walnut',0,-.3,0,w,.6,.09); q=w/n
            for i in range(n+1): rbox('walnut',-w/2+q*i,-.3,0,.03,.6,2.9,res=.12)
            for i in range(n):
                c=-w/2+q*(i+.5); rbox('led',c,-.05,2.86,q-.06,.02,.015); area(c,-.35,2.84,q-.1,.1,13)
                if i%3==1:
                    for j in range(6):
                        h=.45+j*.42; rbox('walnut',c,-.28,h,q-.03,.5,.025); rbox('led',c,-.04,h-.01,q-.06,.01,.008)
                        if j%2: [bag(['leather','red','ink','boucle','leatherdark'][int(r.integers(5))],c-.18+k*.36,-.3,h+.025) for k in range(2)]
                        else: pairs(r,c,h)
                else:
                    cyl('brass',c-q/2,-.3,2.45,.012,q,8,axis='x')
                    for k in range(int((q-.1)/.05)):
                        L=r.uniform(.8,1.0) if i%2 else r.uniform(1.15,1.45); garment(['cloth1','cloth2','cloth3','cloth4','cloth5','white'][int(r.integers(6))],c-q/2+.07+k*.05,-.3,2.4,L,.42+r.uniform(-.03,.03),k+i*50)
                    for j in range(2): rbox('walnut',c,-.57,.1+j*.26,q-.035,.02,.25); rbox('brass',c,-.59,.25+j*.26,.2,.012,.012)
    closet(-6.35,.1,'n',3.4,4); closet(-4.6,1.95,'w',2.5,3); 
    with at(-7.3,4.4,F): cyl('brass',0,-.03,.15,.0,.01) if 0 else None; rbox('brass',0,-.04,.1,1.06,.04,2.3,r=.01); rbox('mirror',0,-.062,.13,1.,.01,2.24,res=9)
    with at(-6.6,1.62 if 0 else 1.55,F): pass
    scan('Ottoman_01',-6.95,3.55 if 0 else 3.62,F,0,.8,tint='#c9a58a') if 0 else None
    scan('Chandelier_02',-6.5,2.5,F+2.25,0,.95); lamp(-6.5,2.5,F+2.12,46,.25)
# ------------------------------------------------------------------ guest suite
with room('guest'):
    shell('guest',base='oak',crown=None,feature={'n':'oak'}); [slab('oak',4.6+0,5.2+i*1.02,7.0,14.4,5.36+i*1.02,7.19,res=.15,r=.01) for i in range(6)]
    rug('ruggrey',10.6,8.5,F,4.4,3.4)
    for i in range(56): x=7.35+i*.125; rbox('oak',x,10.87,F+.16,.05,.05,3.0,res=.2)
    bed(10.6,9.6,F,1.9,0,'velvetrust','white','velvetrust',('velvetrust','linen'),hh=1.1,tuft=5,base='oak')
    with at(10.6,9.6,F): # four poster
        for a in (-1,1):
            for b in (-1,1): rbox('black',a*1.02,b*1.09,0,.05,.05,2.35)
            rbox('black',a*1.02,0,2.33,.05,2.2,.05); rbox('black',0,a*1.09,2.33,2.1,.05,.05)
    for s in (-1,1): nightstand(10.6+s*1.55,10.5,F,0,'oak','crema'); tablelamp(10.6+s*1.55,10.5,F+.565,'verde',.55,15)
    curtain(14.4,7.5,F,3.8,2.95,'w','drapeclay')
    scan('Rockingchair_01',13.4,6.3,F,-60,1); scan('ArmChair_01',13.45,8.4,F,-100,.95); rug('rugred',13.1,7.3,F+.001,1.8,2.4) if 0 else None; roundtable('oak','black',13.6,7.35,F,.26,.5); scan('ceramic_vase_04',13.6,7.35,F+.5)
    with at(9,4.6,F,180): scan('vintage_wooden_drawer_01',0,-.45,0,0,.82); scan('ornate_mirror_01',0,-.02,1.2,0,1.5); scan('ceramic_vase_02',.45,-.4,.89); scan('wicker_basket_02',-.4,-.4,.89)
    art('art6',4.62,7.6,F+1.65,1.7,1.3,'e','oak'); plant(5.1,9.0 if 0 else 6.15,F,1.25); globes([(10.6,7.2)],F+2.15,7.2,.22,55)
    for x in (5.6,13.5):
        for y in (5,10.2): down(x,y,7.2,20)
# ------------------------------------------------------------------ children's room
with room('kids'):
    shell('kids',crown='trim'); rug('rug',12,2.5,F,2.6,2.0)
    m=picture('art3',D+'/tex/art3.png'); sheet(m,lambda u,v:(14.385*np.ones_like(u),.15+u*0+(.9)*u,F+.3+v*2.6),12,30,True) if 0 else None
    with at(13.3,.62 if 0 else 1.15,F,180): # house bed along the south-east
        pass
    with at(12.95,.68,F): # house-frame bed, long side to the room
        rbox('trim',0,0,.12,2.2,1.05,.16,r=.02); rbox('white',0,0,.27,2.1,.98,.2,r=.06,k=4); rbox('toy2',-.35,0,.43,1.45,1.02,.07,r=.03,k=3,puff=.012); pillow('white',.78,.1,.45,.5,90,60); pillow('toy1',.55,.2,.46,.36,70,40)
        for a in (-1,1):
            for b in (-1,1): rbox('trim',a*1.08,b*.5,0,.06,.06,1.6)
            tube('trim',[(a*1.08,-.5,1.6),(a*1.08,0,2.15)],.035,4); tube('trim',[(a*1.08,.5,1.6),(a*1.08,0,2.15)],.035,4)
        for b,h in ((-.5,1.58),(.5,1.58),(0,2.13)): rbox('trim',0,b,h,2.2,.05,.05)
        for i in range(12): cyl('glow',-1+i*.18,.5,1.5-.03*math.sin(i*1.3),.012,.03,8); 
        lamp(0,.2,1.7,14)
    with at(9.3,.95 if 0 else .9,F,90): [rbox('trim',0,-.17,.0+j*.38,1.3,.33,.025) for j in range(4)]; [rbox('trim',s*.64,-.17,0,.03,.33,1.17) for s in (-1,1)]; [rbox(['toy1','toy2','toy3','sage'][(j*3+i)%4],-.45+i*.3,-.17,.03+j*.38,.24,.24,.22,r=.02,k=2) for j in range(3) for i in range(4) if (i+j)%3]; scan('carved_wooden_elephant',.2,-.17,1.17,0,2.2); scan('potted_plant_04',-.4,-.17,1.17)
    lathe('linen',10.1,3.7,F,[(.62,0),(.6,.05),(.3,1.05),(.03,1.75),(1e-4,1.8)],8); lamp(10.1,3.0,F+.5,4) # play tent
    with at(14.4,3.75,F,270): rbox('oak',0,-.3,.62,1.0,.55,.03); [rbox('trim',a*.45,-.3+b*.22,0,.04,.04,.62) for a in (-1,1) for b in (-1,1)]; tablelamp(-.35,-.2,.65,'toy1',.4,10); rbox('toy3',0,-.85,.0,.34,.34,.36,r=.05,k=3)
    for i,(c,a,b,z) in enumerate((('toy1',11.4,2.9,0),('toy3',11.55,2.95,0),('toy2',11.47,2.92,.11))): rbox(c,a,b,F+.018+z,.11,.11,.11,r=.012,k=2,rz=i*25)
    art('art5',11.0,.12,F+1.6,.8,.95,'n','oak',.03) ; curtain(14.4,2.25,F,2.1,2.8,'w','sheer',gather=.45); globes([(11.7,2.4)],F+2.35,7.2,.2,48)
    a=np.linspace(-np.pi/2,np.pi/2,10); lathe('boucle',13.5,2.4,F+.02,[(1e-4,0),(.3,.03),(.4,.2),(.33,.38),(.15,.46),(1e-4,.47)],28)
# ------------------------------------------------------------------ shared bathroom
with room('jack'):
    shell('jack',base=None,crown=None,feature={'w':'verde'}); tray('jack',.45,.16,'ceil','led',45)
    with at(7.9,.1,F,180) if 0 else at(8.0,.1,F,180): rbox('oak',0,-.27,.38,1.9,.5,.42,res=.08); rbox('verde',0,-.28,.8,1.95,.55,.05,res=.05); [basin(s*.48,-.28,.85) for s in (-1,1)]; [tap(s*.48,-.08,.85,0,.3) for s in (-1,1)]; rbox('led',0,-.2,.372,1.7,.02,.008); area(0,-.25,.36,1.7,.2,9); 
    with at(8.0,.1,F,180): [cyl('brass',s*.48,-.03,1.62,.36,.02,44,axis='y',res=.3) or cyl('mirror',s*.48,-.045,1.62,.345,.02,44,axis='y',res=.3) for s in (-1,1)]; area(0,-.1,2.15,1.6,.1,22,SOFT,(35,0,0)); rbox('brass',0,-.06,2.15,1.6,.05,.03); rbox('glow',0,-.06,2.14,1.55,.03,.01)
    with at(5.25,1.0,F): rbox('nero',0,0,0,1.3,1.8,.03,res=.08); rbox('glass',.65,-.2,.03,.01,1.4,2.15,res=9); rbox('glass',0,.9,.03,1.3,.01,2.15,res=9); cyl('brass',-.1,-.1,2.28,.15,.02,32); cyl('brass',-.1,-.1,2.3,.012,.74,8); [cyl('brass',.65 if a=='y' else -.65,-.9 if a=='y' else .9,2.18,.012,q,8,axis=a) for a,q in (('x',1.3),('y',1.8))]
    with at(8.55,3.95 if 0 else 3.9,F,0): lathe('porcelain',0,-.1,0,[(1e-4,0),(.13,0),(.15,.15),(.2,.36),(.205,.42),(.19,.43),(1e-4,.43)],32,ar=1.25); rbox('porcelain',0,.28,.0,.4,.2,.85,r=.04,k=3)
    with at(7.4,4.38,F): [cyl('brass',-.3,-.03,h,.009,.6,8,axis='x') for h in (.9,1.3)]; rbox('towel',0,-.035,.72,.46,.05,.6,r=.02,k=2)
    rug('towel',7.6,1.55 if 0 else 1.6,F,1.3,.7); scan('potted_plant_02',6.35 if 0 else 6.3,.55,F,0,.9)
    for x in (5.4,7.2,8.6): 
        for y in (.9,3.5): down(x,y,7.04,26,SOFT)
# ------------------------------------------------------------------ sky lounge
with room('sky'):
    shell('sky',crown=None,base=None); tray('sky',.7,.18,'ceil','led',60)
    rug('rug',0,16.2,F,6.4,3.6)
    for s in (-1,1): 
        curved('boucle',s*1.15,16.2,F,2.15,-62,62,0 if s>0 else 180); tree(s*3.85,14.4,F,2.3,30+s); floorlamp(s*3.75,18.3,F,20)
        pillow('velvetrust',s*2.7,16.9,F+.46,.44,-70 if s>0 else 70,24); pillow('velvetnavy',s*2.75,15.6,F+.46,.44,-105 if s>0 else 105,24)
    ringlight(0,16.2,F+2.35,[(1.15,0,0)],7.2,60) 
build()
