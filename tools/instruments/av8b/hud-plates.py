#!/usr/bin/env python3
"""Cut what the HUD of the AV-8B looks out on in flight from the DCS pictures of Chuck's guide: tools/photos/av8b/hud-*.jpg.

    python3 -I tools/instruments/av8b/hud-plates.py <the guide's pdf> [--look <folder>]       a minute; then tools/build-instruments.py --only av8b/hud

The photo hud-1 stands on a runway. In flight hud.js lays one of these behind the frame, its horizon where the HUD has its own. Every plate is made
of pictures: their HUD words, frame, glass, sight and panel are taken off, and what those hid is filled from the same picture: from beside it at the same
height (`heal`), or, on a runway, a deck or a wall, from further along it, which is a scale about the point where its lines meet, or a shift that grows with the
distance from there. What a plate has too little of comes from a neighbour. The words are green strokes; the glass gets back its contrast, and its light from beside it.

A plate is measured in pixels of hud-1, of which 32 are a degree, from the horizon straight ahead: `sheet` writes it at `per` of that size, with what it has of a
cut-out's transparency in grey under it ("matte"), and puts where everything is into the sprites of hud.json.
"""
import json, pathlib, re, sys
import numpy as np, cv2

HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; KEPT = {}


def load(name):
    """p<page>-<number of the picture in the pdf>"""
    if name not in PICS:
        p = pymupdf.Pixmap(GUIDE, int(name.split('-')[1])); p = pymupdf.Pixmap(pymupdf.csRGB, p) if p.colorspace.n != 3 else p
        PICS[name] = np.frombuffer(p.samples, np.uint8).reshape(p.h, p.w, p.n)[..., 2::-1].astype(np.float32)
    return PICS[name].copy()


PICS = {}


def poly(shape,*P,soft=0):
    m=np.zeros(shape[:2],np.uint8)
    for p in P: cv2.fillPoly(m,[np.round(np.array(p,float)*16).astype(np.int32)],255,cv2.LINE_AA,4)
    m=m.astype(np.float32)/255
    return cv2.GaussianBlur(m,(0,0),soft) if soft else m


def heal(im,hole,ban=None,b=24,reach=(260,14),step=None,seed=1,colour=6,least=.3,keep=8,low=None,high=0,seam=5,spread=1.2):
    """Fill `hole` with blocks of the picture itself from about the same height, best match first."""
    r=np.random.default_rng(seed); im=im.astype(np.float32); H,W=hole.shape; todo=hole>.02; bad=todo|(ban>.02 if ban is not None else False); step=step or b//2
    known=~todo; edge=(ban>.02) if ban is not None else np.zeros_like(todo)
    known&=~edge
    # where a whole block may be taken from
    k=np.ones((b,b),np.float32); src_ok=cv2.filter2D((~bad).astype(np.float32),-1,k,anchor=(0,0),borderType=cv2.BORDER_CONSTANT)>=b*b-.5
    while todo.any():
        frac=cv2.boxFilter(known.astype(np.float32),-1,(b,b),normalize=True,borderType=cv2.BORDER_CONSTANT)
        ys,xs=np.nonzero(todo&(cv2.erode(todo.astype(np.uint8),np.ones((3,3),np.uint8))==0))
        if not len(ys): break
        f=frac[ys,xs]; o=np.argsort(-f); taken=np.zeros((H,W),bool); n=0; top=f[o[0]]
        for i in o:
            if n and (f[i]<least and f[i]<top*.8): break
            y,x=ys[i],xs[i]
            if taken[y,x] or not todo[y,x]: continue
            y0=int(np.clip(y-b//2,0,H-b)); x0=int(np.clip(x-b//2,0,W-b)); T=im[y0:y0+b,x0:x0+b]; K=known[y0:y0+b,x0:x0+b]
            if K.sum()<6: continue
            rx,ry=reach; yc=max(min(y0,low) if low else y0,high)
            for grow in (1,2,4,8):
                Y0,Y1=max(0,yc-ry*grow),min(H-b,yc+ry*grow); X0,X1=max(0,x0-rx*grow),min(W-b,x0+rx*grow); ok=src_ok[Y0:Y1+1,X0:X1+1]
                if ok.sum()>50: break
            if not ok.any(): todo[y,x]=False; continue
            win=im[Y0:Y1+b,X0:X1+b]; M=np.repeat(K[...,None],3,2).astype(np.float32)
            d=cv2.matchTemplate(win,T,cv2.TM_SQDIFF,mask=M); d=np.where(ok,d,np.inf); d[~np.isfinite(d)]=1e18
            dy=np.abs(np.arange(Y0,Y1+1)-yc)[:,None]; d=d+K.sum()*3*(1.5*dy)
            c=np.argpartition(d.ravel(),min(keep,d.size-1))[:keep]; c=c[d.ravel()[c]<=d.ravel()[c].min()*spread+1]; p=int(r.choice(c)); py,px=divmod(p,d.shape[1]); A=win[py:py+b,px:px+b]
            if colour: A=A+np.clip((T[K]-A[K]).mean(0),-colour,colour)
            t=todo[y0:y0+b,x0:x0+b]; far=cv2.distanceTransform(K.astype(np.uint8),cv2.DIST_L2,3); w=np.where(t,1.,np.where(K,np.clip(1-far/seam,0,1)*.75,0))[...,None]
            im[y0:y0+b,x0:x0+b]=T*(1-w)+A*w; known[y0:y0+b,x0:x0+b]|=t; todo[y0:y0+b,x0:x0+b]=False; taken[max(0,y0-1):y0+b,max(0,x0-1):x0+b]=True; n+=1
        if not n: break
    return im


def strokes(im,area,dg=9,grow=2):
    m=np.stack([cv2.medianBlur(np.clip(im[...,c],0,255).astype(np.uint8),21) for c in range(3)],-1).astype(np.float32); d=im-m
    s=((d[...,1]-d[...,2]>dg)&(d[...,1]>dg*.6)).astype(np.uint8)
    s=cv2.dilate(s,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*grow+1,)*2)); return s.astype(np.float32)*(area>.5)


def untint(im,G,st,regions,left,right,gain,edge=45,s=10):
    """The glass is darker than the air beside it: each region (y0,y1) of G gets back its contrast, and row by row the level found on either side."""
    out=im.copy(); H,W=G.shape
    for (y0,y1),g in zip(regions,gain):
        A,Bo=[],[]; rows=range(y0,y1); xs=[]
        for y in rows:
            x=np.flatnonzero(G[y]); x=x if len(x) else np.array([W//2,W//2+1]); a,b=x[0]+4,x[-1]-4; r=im[y]*np.array(g,np.float32); ok=st[y]<.5
            def mean(v,lo,hi,use=None):
                lo,hi=max(0,int(lo)),min(W,int(hi)); u=v[lo:hi][ok[lo:hi]] if use else v[lo:hi]; return u.mean(0) if len(u) else v[lo:hi].mean(0)
            A.append([mean(im[y],a-left[0],a-left[1])-mean(r,a,a+edge,1)]); Bo.append([mean(im[y],b+right[0],b+right[1])-mean(r,b-edge,b,1)]); xs.append((a,b))
        A,Bo=[cv2.GaussianBlur(np.array(v,np.float32),(1,int(6*s)|1),sigmaX=.01,sigmaY=s,borderType=cv2.BORDER_REPLICATE) for v in (A,Bo)]
        for i,y in enumerate(rows):
            a,b=xs[i]; t=np.clip((np.arange(W)-a)/max(1,b-a),0,1)[:,None]; v=im[y]*np.array(g,np.float32)+A[i,0]*(1-t)+Bo[i,0]*t; out[y][G[y]]=v[G[y]]
    return out


def thin(im,mask,r=3):
    """strokes a few pixels wide, over what is smooth"""
    return cv2.inpaint(np.clip(im,0,255).astype(np.uint8),(mask>.02).astype(np.uint8),r,cv2.INPAINT_TELEA).astype(np.float32)


def skyfit(im,ok,x0,y0,down,top,deg=(2,2)):
    """the slow gradient of a clear sky, from the pixels where `ok`; above `top` it goes on, ever slower"""
    H,W=ok.shape; yy,xx=np.mgrid[0:H,0:W].astype(np.float64); X=(xx-x0)/800; u=(y0-yy); room=y0-top; u=np.where(u>room,room+260*(1-np.exp(-(u-room)/260)),u)/300
    B=lambda X,u:np.stack([X**i*u**j for i in range(deg[0]+1) for j in range(deg[1]+1) if i+j<=max(deg)],-1)
    k=np.flatnonzero(ok)[::23]; b=B(X.ravel()[k],u.ravel()[k]); c=np.linalg.lstsq(b,im.reshape(-1,3)[k],rcond=None)[0]
    return (B(X,u)@c).astype(np.float32)


def lay(a,b,m): m=m[...,None]; return a*(1-m)+b*m


def level(im,ok,sx,sy):
    """the slow light of a picture from the pixels where `ok`, carried on across the rest"""
    H,W=ok.shape; ok=ok.astype(np.float32); q=max(1,int(sx/6)); p=max(1,int(sy/4)); dn=lambda a:cv2.resize(a,(max(4,W//q),max(4,H//p)),interpolation=cv2.INTER_AREA); num,den=dn(im*ok[...,None]),dn(ok); out=0; W_=0
    for f in (1,3,9,27):
        g=lambda a:cv2.GaussianBlur(a,(0,0),sigmaX=min(sx*f/q,60),sigmaY=min(sy*min(f,4)/p,60)); d=g(den)[...,None]; w=np.clip(d*8,0,1); out=out+g(num)/np.maximum(d,1e-6)*w*(1-W_); W_=W_+w*(1-W_)
    return cv2.resize(out/np.maximum(W_,1e-6),(W,H),interpolation=cv2.INTER_LINEAR)


def flat(im,hole,ban=None,sx=40,sy=5,**k):
    bad=hole>.02
    if ban is not None: bad=bad|(ban>.02)
    L=level(im,~bad,sx,sy); return heal(im-L,hole,ban=ban,colour=k.pop('colour',2),**k)+L


def mend(im,x,y0,y1,reach=110,s=7):
    """two halves that meet at the column x with a step in their light: spread the step over `reach` on both sides"""
    a=im[y0:y1,x-16:x-4].mean(1); b=im[y0:y1,x+4:x+16].mean(1); j=cv2.GaussianBlur((b-a).astype(np.float32),(1,int(s*6)|1),sigmaX=.01,sigmaY=s); e=np.minimum(1,np.minimum(np.arange(y1-y0),np.arange(y1-y0)[::-1])/12)[:,None]; j=j*e
    H,W=im.shape[:2]; X=np.arange(W)-x; w=np.clip(1-np.abs(X+.5)/reach,0,1)**1.5*.5*np.where(X<0,1,-1); im=im.copy(); im[y0:y1]+=j[:,None]*w[None,:,None]; return im


def meet(a,b,e):
    """two pieces of water side by side, without their light: over the `e` columns they share one passes into the other, and its waves stay as strong"""
    t=np.linspace(0,np.pi/2,e)[None,:,None]; return np.hstack([a[:,:-e],a[:,-e:]*np.cos(t)+b[:,:e]*np.sin(t),b[:,e:]]).astype(np.float32)


def spread(D,ok,U,V,x0,wide,y0,ks,mid,seed=5,over=55,jit=14):
    """what lies flat, further and nearer than a picture has it: its pieces, `wide` from x0, as big as they would be there, side by side, some turned over"""
    acc,ww=np.zeros((*U.shape,3),np.float32),np.zeros(U.shape,np.float32); r=np.random.default_rng(seed); P=wide-over; at=lambda a,mu,mv,f:cv2.remap(a,mu.astype(np.float32),mv.astype(np.float32),f,borderValue=0)
    for k in ks:
        band=np.clip(1-np.abs(np.log(np.maximum(V/k,1)/mid))/.42,0,1)
        for j in range(int(U.min()/P/k)-1,int(U.max()/P/k)+2):
            t=U/k-j*P; e=np.clip(np.minimum(t,wide-t)/over,0,1)*band
            if e.max()<=0: continue
            mu=x0+(t if r.random()<.5 else wide-t); mv=y0+V/k+r.uniform(-jit,jit); w=at(ok,mu,mv,cv2.INTER_LINEAR)*e; acc+=at(D,mu,mv,cv2.INTER_CUBIC)*w[...,None]; ww+=w**2
    return acc/np.sqrt(np.maximum(ww,1e-3))[...,None]


def low():
    """the airfield from 320 ft: p459-3028. HUD words, frame, sight and glareshield off, wider and deeper, hills of p103"""
    im=load('p459-3028'); sh=im.shape; H,W=sh[:2]
    inner=[(486,25),(800,25),(937,131),(932,163),(919,164),(900,284),(895,575),(889,623),(398,623),(389,575),(382,284),(361,164),(348,163),(346,131)]
    G=poly(sh,inner)>.5; Gb=cv2.dilate(G.astype(np.uint8),np.ones((5,5)))
    fr=poly(sh,[(480,14),(804,14),(1006,156),(1000,228),(1012,234),(1012,290),(1007,560),(990,700),(295,700),(270,300),(268,236),(284,228),(276,156)])>.5
    st=strokes(im,Gb,7,2); fix=untint(im,G,st,[(25,322),(322,623)],(210,130),(130,210),[(1.25,1.25,1.3),(1.17,1.17,1.17)])
    # the runway first, then the other strokes
    rw=np.zeros((H,W),np.float32); rw[330:402,570:710]=1; road=poly(sh,[(628,334),(674,334),(692,404),(610,404)],soft=1)[...,None]; fix=lay(fix,thin(fix,strokes(im,Gb,5,2)*rw,3),rw); fix=fix*(1-road*.75)+fix.mean(2,keepdims=True)*road*.75; st=np.maximum(st*(1-rw),poly(sh,[(560,396),(712,396),(712,407),(560,407)]))
    big=(fr&~(cv2.erode(G.astype(np.uint8),np.ones((9,9)))>0)).astype(np.float32)
    big=np.maximum(big,poly(sh,[(428,551),(496,551),(496,625),(428,625)],[(385,572),(432,572),(432,597),(385,597)],[(508,522),(544,522),(544,625),(508,625)],[(576,628),(588,614),(625,599),(652,599),(692,615),(698,628)]))
    big=np.maximum(big,poly(sh,[(0,684),(40,664),(120,651),(290,651),(385,614),(900,614),(1000,651),(1130,651),(1200,660),(1317,708),(1317,741),(0,741)]))
    line=poly(sh,[(385,319),(900,319),(900,325),(385,325)])
    fix=heal(fix,np.maximum(st,line)*(big<.02),ban=big,b=14,reach=(70,8),seam=3)
    L,R,T,B=170,260,190,440
    pad=lambda a,v=0: cv2.copyMakeBorder(a,T,B,L,R,cv2.BORDER_CONSTANT,value=v)
    C,h,g=pad(fix),pad(big,1.),pad(G.astype(np.float32)); H,W=h.shape; yy,xx=np.mgrid[0:H,0:W]; x0,y0=L+641,T+292
    sky=skyfit(C,(h<.02)&(g<.5)&(yy<T+205)&(yy>T+4),x0,y0,0,T)
    sky[...,2]=np.minimum(sky[...,2],sky[...,1]-1); sky[...,1]=np.minimum(sky[...,1],sky[...,0]+2)       # what goes on from the picture is not to turn pink
    KEPT['sky']=sky
    ridge=np.array([(-170,284),(0,286),(380,287),(640,284),(690,284),(740,275),(780,268),(800,267),(835,270),(870,268),(895,262),(1000,251),(1060,247),(1100,239),(1180,227),(1250,219),(1317,214)],float)
    # the hills go on to the right: those of p103
    P=load('p103-1069')[0:300,1500:1920]; k=.585; P=cv2.resize(P,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); hy=int(165*k)
    rid2=[(1317+(x-1510)*k,291-(165-y)*k) for x,y in((1545,30),(1590,22),(1630,17),(1655,20),(1680,30),(1720,22),(1780,14),(1830,9),(1870,13),(1920,10))]
    ridge=np.vstack([ridge,rid2]); top=np.interp(np.arange(W)-L,ridge[:,0],ridge[:,1])+T
    X0=L+1317-int(10*k)-24; Q=C.copy(); yt=T+291-hy; yb=T+286; w=min(W-X0,P.shape[1])
    src=P[:yb-yt,:w]; seam=slice(X0,X0+24); d=(cv2.GaussianBlur(C[yt+30:yb,X0:X0+22],(0,0),3).mean(1)-cv2.GaussianBlur(src[30:,:22],(0,0),3).mean(1)); d=np.vstack([np.repeat(d[:1],30,0),d]); d=cv2.GaussianBlur(d,(1,31),0)[:,None]
    t=np.clip(np.arange(w)/22,0,1)[None,:,None]; soft=.8; Q[yt:yb,X0:X0+w]=C[yt:yb,X0:X0+w]*(1-t)+((src-src.mean((0,1)))*soft+src.mean((0,1))+d)*t
    h2=h.copy(); h2[yt:yb,X0:X0+w]=0
    skym=np.clip(top[None]-yy+.5,0,1).astype(np.float32); skym=cv2.GaussianBlur(skym,(0,0),.9)
    Q=lay(Q,sky,skym); h2=np.where(yy<top[None]-1,0,h2)
    h2[T+405:T+485,L+1235:]=1; hole=np.where(yy<T+640,h2,0); ban=(yy>=T+640).astype(float)
    lum=Q.mean(2); dark=((cv2.GaussianBlur(lum,(0,0),25)-lum>14)&(yy>T+392)&(h2<.02)).astype(np.uint8); trees=cv2.dilate(dark,np.ones((13,13))).astype(np.float32)*(h2<.02)
    trees=np.maximum(trees,((xx>L+560)&(xx<L+730)&(yy>T+328)&(yy<T+412)))
    O=flat(Q,hole,ban=ban+(yy<top-2)+trees,b=28,reach=(300,7),step=14,seed=3)
    O=lay(O,sky,skym)
    # in the corners under it, the meadow of p103, as near as this one would be there
    gy=T+636; D=O.copy(); below=np.clip((yy-(gy-46))/40,0,1).astype(np.float32); lv=level(O,(yy<gy-4)&(yy>T+420)&(trees<.5)&(h<.02),200,30); G3=load('p103-1069')
    out=lv.copy(); tile=G3[742:1076,456:708][:, :252]; bad=np.zeros(tile.shape[:2],np.float32); bad[45:115,125:170]=1; bad[:,225:]=1
    def meadow(w,hh,seed):
        A=np.zeros((hh+340,max(w,252),3),np.float32); A[:334,:252]=tile; m=np.ones(A.shape[:2],np.float32); m[:334,:252]=0; ban=np.zeros_like(m); ban[:334,:252]=bad; ban[334:336]=1
        A=heal(A-tile[bad<.5].mean(0),m*(1-(ban>0)),ban=ban,b=48,step=24,reach=(260,300),low=150,seed=seed,colour=0,keep=60,seam=12); A=A[338:338+hh,:w]; return A-level(A,np.ones(A.shape[:2]),60,60)
    for x1,ww,sd in ((W-440,440,3),(0,420,4)):
        y1=gy-46; hf=meadow(ww,H-y1,sd); e=np.clip((np.arange(ww) if x1 else np.arange(ww)[::-1])/40,0,1)[None,:,None]; out[y1:,x1:x1+ww]+=hf*e*.5*np.clip(np.arange(H-y1)/200+.5,0,1)[:,None,None]
    O=lay(D,out,below); O=lay(O,sky,skym)
    # leftovers: scraps of trees, a hangar cut through, two trees without a shadow, two smears
    j=lambda *p:[(33+(x-8)/.8625,316+(y-8)/.8625) for x,y in p]; hole=poly(O.shape,j((118,322),(140,322),(140,366),(118,366)),j((134,388),(156,388),(156,440),(134,440)),j((324,368),(370,368),(370,444),(324,444)),j((348,234),(368,234),(368,252),(348,252)),j((410,296),(478,296),(478,352),(410,352)),j((8,238),(128,238),(128,264),(8,264)))
    dark=((cv2.GaussianBlur(O.mean(2),(0,0),25)-O.mean(2))>12).astype(np.uint8); O=flat(O,hole,ban=np.maximum(cv2.dilate(dark,np.ones((9,9)))*1.,poly(O.shape,j((8,8),(1480,8),(1480,262),(8,262)),j((560,200),(1480,200),(1480,460),(560,460)),j((8,440),(1480,440),(1480,900),(8,900))))*(hole<.02),sx=40,sy=8,b=26,step=13,reach=(300,8),seed=5,keep=8); KEPT['low3']=dict(O=O,top=top)


def plain():
    """the plain from higher up: p458-3022, mirrored, so that its sun is where that of the cockpit is, and level"""
    im=load('p458-3022'); sh=im.shape; H,W=sh[:2]
    inner=[(455,39),(752,39),(887,143),(882,173),(869,174),(853,290),(848,580),(843,626),(363,626),(358,580),(353,290),(336,174),(323,173),(320,143)]
    G=poly(sh,inner)>.5; Gb=cv2.dilate(G.astype(np.uint8),np.ones((5,5))); st=strokes(im,Gb,6,2)
    fix=untint(im,G,st,[(39,331),(331,626)],(190,130),(130,190),[(1.3,1.3,1.35),(1.3,1.3,1.3)])
    fr=poly(sh,[(448,30),(758,30),(953,162),(947,205),(961,233),(959,300),(934,690),(272,690),(247,300),(247,233),(261,205),(255,162)])>.5
    big=(fr&~(cv2.erode(G.astype(np.uint8),np.ones((9,9)))>0)).astype(np.float32)
    big=np.maximum(big,poly(sh,[(394,556),(460,556),(460,630),(394,630)],[(350,575),(400,575),(400,602),(350,602)],[(470,550),(504,550),(504,630),(470,630)]))
    big=np.maximum(big,poly(sh,[(0,684),(60,660),(275,652),(350,618),(850,618),(930,650),(1130,651),(1256,686),(1256,706),(0,706)]))
    line=poly(sh,[(352,328),(853,328),(853,334),(352,334)])
    fix=heal(fix,np.maximum(st,line)*(big<.02),ban=big,b=14,reach=(70,5),seam=3)
    KEPT['plain0']=dict(C=fix,h=big)
    z=KEPT['plain0']; C,h=z['C'],z['h']; H0,W0=h.shape
    LW,RW,UP,DN=680,800,330,600; W=LW+RW; H=UP+DN; a=np.deg2rad(4.2)
    # out (X right, Y down from the pivot) -> in: mirrored, then leaning
    ca,sa=np.cos(a),np.sin(a); 
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=-(xx-LW); Y=yy-UP
    mx=(599+X*ca+Y*sa).astype(np.float32); my=(134-X*sa+Y*ca).astype(np.float32)
    A=cv2.remap(C,mx,my,cv2.INTER_CUBIC,borderValue=0); hh=cv2.remap(h,mx,my,cv2.INTER_LINEAR,borderValue=1.); hh=cv2.dilate(hh,np.ones((7,7)))
    KEPT['plain1']=dict(C=A,h=hh)
    z=KEPT['plain1']; C,h=z['C'],z['h']; H,W=h.shape; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); LW,UP=680,330
    lo=KEPT['sky']
    k=1.35/1.15; sky=cv2.remap(lo,(xx-LW)*k+170+641,(yy-UP)*k+190+291,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    P=np.array([(0,392),(150,380),(230,366),(330,362),(420,345),(480,335),(545,312),(640,304),(760,315),(850,313),(910,299),(1020,294),(1120,300),(1190,292),(1270,296),(1480,290)],float); top=np.interp(np.arange(W),P[:,0],P[:,1])[None]
    air=yy<top-3
    st=np.zeros((H,W),np.float32)
    bad=np.maximum(h,(((cv2.GaussianBlur(C,(0,0),1.2)[...,1]-cv2.GaussianBlur(C,(0,0),12)[...,1])>2.5)&(yy<330)&(yy>265)&(xx>560)&(xx<790)))
    bad=cv2.dilate(bad.astype(np.float32),np.ones((5,5)))
    lv=level(C,(bad<.02)&air&(yy>150),50,8); D=np.where(((bad>.02)&air)[...,None],lv,C)
    w=np.clip((top-6-yy)/90,0,1)[...,None]; w=w*w*(3-2*w); D=D*(1-w)+sky*w
    hole=np.where(air,0,np.maximum(bad*(yy<335),h)); 
    D=flat(D,hole,ban=air*1.,sx=30,sy=6,b=30,step=15,reach=(420,6),low=770,seed=2,keep=6)
    # where the right post stood, the wood goes on from its left side; right of the picture, the fields of its left side in the light of the right one
    s=lambda v:np.clip(v,0,1)*np.clip(v,0,1)*(3-2*np.clip(v,0,1)); see=lambda a,mx:cv2.remap(a,mx.astype(np.float32),yy,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    l,r=933.+(yy-480)*.03,1057.+(yy-480)*.03; N=D-level(D,np.ones((H,W)),40,12); c=see(N,xx-130)+level(D,(xx<l-4)|(xx>r+4),50,8); D=lay(D,c,s((xx-l+16)/20)*s((r+10-xx)/20)*s((yy-435)/30)*s((652-yy)/16))
    N=D-level(D,np.ones((H,W)),50,14); lr=level(D,(xx<1290)&(yy>300),40,10); c=see(N,xx-1200)+lr; D=lay(D,c,s((xx-1284-(yy-430)*.05)/26)*s((yy-405)/40)*s((640-yy)/24))
    twin=poly(D.shape,[(1385,646),(1448,646),(1448,684),(1385,684)]); D=flat(D,twin,ban=1-poly(D.shape,[(1100,640),(1480,640),(1480,700),(1100,700)])+poly(D.shape,[(1255,650),(1312,650),(1312,680),(1255,680)]),sx=30,sy=6,b=24,step=12,reach=(300,8),seed=3)
    KEPT['plain3']=dict(O=D)


def run():
    """what the photo itself looks out on, whole: slabs from a whole number of slabs away in the same row"""
    P=cv2.imread(str(ROOT/'assets/av8b/hud-1.jpg')).astype(np.float32); C=cv2.imread(str(ROOT/'tools/photos/av8b/hud-clean.jpg')).astype(np.float32); V=json.loads(re.search(r'const VIEW = (\[\[\[[\s\S]*?\]\]\]);',(ROOT/'src/aircraft/av8b/instruments/hud.js').read_text())[1]);       # the edges of the frame, as hud.js has them
    H,W=P.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    v=np.zeros((H,W)); 
    for p in V: v+=poly(P.shape,p)
    have=cv2.erode((cv2.GaussianBlur(C.mean(2),(0,0),1)>14).astype(np.uint8),np.ones((5,5)))>0
    have&=~((xx>520)&(xx<655)|(xx>1105)&(xx<1250)); A=np.where(have[...,None],C,P)
    inner=[(746,117),(1023,119),(1122,182),(1123,316),(1118,500),(1112,582),(1108,622),(656,622),(652,583),(648,500),(642,330),(642,181)]
    G=poly(P.shape,inner)>.5; Gb=cv2.dilate(G.astype(np.uint8),np.ones((3,3))); st=strokes(A,Gb,7,2)
    A=untint(A,G,st,[(118,346),(349,622)],(170,90),(100,180),[(1.45,1.45,1.5),(1.25,1.25,1.25)])
    edge=poly(P.shape,[(552,300),(556,226),(606,160),(736,76),(1036,79),(1165,172),(1213,230),(1216,300),(1216,660),(552,660)])
    hole=np.maximum(cv2.dilate((v<.98).astype(np.float32),np.ones((9,9))),np.maximum(edge*(1-cv2.erode(G.astype(np.uint8),np.ones((5,5)))),0))
    hole=np.maximum(hole,np.maximum(st,poly(P.shape,[(640,344),(1126,344),(1126,351),(640,351)])))
    pit=poly(P.shape,[(716,488),(812,488),(812,625),(686,625),(686,555)],[(640,576),(700,576),(700,606),(640,606)]); hole=np.maximum(hole,pit)
    KEPT['run1']=dict(A=A,h=hole)
    z=KEPT['run1']; A,h=z['A'].astype(np.float32),z['h'].astype(np.float32); H,W=h.shape; yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    cy,hy=200,186
    # sky
    UP=330; pad=lambda a,v=0.:cv2.copyMakeBorder(a,UP,0,0,0,cv2.BORDER_CONSTANT,value=v)
    ridge=np.array([(0,134),(60,140),(85,150),(230,152),(300,154),(430,158),(560,170),(640,172),(800,170),(1000,166),(1060,160),(1110,152),(1200,155),(1270,146),(1300,140),(1380,130),(1450,122),(1490,106),(1560,110),(1650,100),(1757,108),(1920,104)],float); top=np.interp(np.arange(W),ridge[:,0],ridge[:,1]); X_=np.arange(W); gap=np.where((X_>600)&(X_<1175),2,np.where(X_>1700,4,14))
    ok=pad(((h<.02)&(yy<top-22)&((xx<600)|(xx>1175))).astype(np.float32))>.5; sky=skyfit(pad(A),ok,877,UP+hy,0,UP)
    low=KEPT['sky']; k=1/1.15; Yy,Xx=np.mgrid[0:H+UP,0:W].astype(np.float32); ls=cv2.remap(low,(Xx-877)*k+170+641,(Yy-UP-hy)*k+190+291,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    # the photo's own light as far as it reaches; over it the sky of the next picture, so that one can pass into the other
    off=(sky-ls)[UP+20:UP+90].mean(0,keepdims=True); off=cv2.GaussianBlur(off,(0,0),120); f=np.clip((Yy-UP+10)/200+1,0,1)[...,None]; f=f*f*(3-2*f); t=np.clip((Yy-UP)/60,0,1)[...,None]
    sky2=(ls+off*(.35+.65*f))*(1-t)+sky*t
    sky2[...,2]=np.minimum(sky2[...,2],sky2[...,1]); sky2[...,1]=np.minimum(sky2[...,1],sky2[...,0]+3)
    # the ground: slabs of the same row, a whole number of slabs away
    xv,p=884.,.64; hole=(h>.02); g=yy>=cy; ban=cv2.dilate(hole.astype(np.uint8),np.ones((5,5)))>0
    paint=poly(A.shape,[(0,340),(290,340),(0,432)],[(1455,345),(1640,345),(1920,410),(1920,490)],[(715,206),(800,206),(790,220),(710,220)],[(975,206),(1050,206),(1050,222),(980,222)],[(0,140),(105,140),(105,196),(0,196)])>.02
    for a,b,l,r in ((342,353,652,1115),(324,332,822,864),(375,382,984,1018)):           # the edge between the two panes, and two dashes of the HUD: a few rows, out of the rows over and under them
        x=np.arange(l,r,dtype=np.float32)
        for y in range(a,b):
            t=(y-a+1)/(b-a+1); row=lambda v: cv2.remap(A,(xv+(x-xv)*(v-hy)/(y-hy))[None].astype(np.float32),np.full((1,r-l),v,np.float32),cv2.INTER_LINEAR)[0]
            grain=A[y+b-a+1,l:r]; grain=np.clip(grain-cv2.GaussianBlur(grain[None],(0,0),sigmaX=4,sigmaY=.01)[0],-7,7); A[y,l:r]=row(a-1)*(1-t)+row(b)*t+grain; hole[y,l:r]=False; ban[y,l:r]=False
    m=A[200:226,2*884-1063:2*884-957][:,::-1]; old=A[200:226,958:1064]; e=np.minimum(1,np.minimum(np.minimum(np.arange(26),np.arange(26)[::-1])[:,None]/6,np.minimum(np.arange(106),np.arange(106)[::-1])[None]/10))[...,None]
    A[200:226,958:1064]=old*(1-e)+(m+np.median(old,1,keepdims=True)-np.median(m,1,keepdims=True))*e; hole[200:226,958:1064]=False; ban[200:226,958:1064]=False       # the right one of the two far marks lay under words: the left one, turned over
    ban|=paint; strip=np.abs(xx-xv)<.13*(yy-hy); L=level(A,~(ban|strip|(yy<cy)),60,8); D=A-L; out=A.copy(); todo=hole&g
    u=np.where(yy==hy,.5,yy-hy).astype(np.float32)
    near=todo&(np.abs(xx-xv)<.2*u)&(yy>500); 
    for d in range(60,420,20):
        ys=yy-d; s=(ys-hy)/u; sx=(xv+(xx-xv)*s).astype(np.float32); okk=near&(ys>400)&(cv2.remap(ban.astype(np.float32),sx,ys,cv2.INTER_LINEAR,borderValue=1.)<.02)
        v=cv2.remap(A,sx,ys,cv2.INTER_CUBIC); out[okk]=v[okk]; near&=~okk; todo&=~okk
    for m in (1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8,-8):
        sg=np.where(xx>xv,m,-m); sx=(xx+p*u*sg).astype(np.float32); okk=todo&(sx>2)&(sx<W-3)&(cv2.remap((ban|strip).astype(np.float32),sx,yy,cv2.INTER_LINEAR,borderValue=1.)<.02)
        v=cv2.remap(D,sx,yy,cv2.INTER_CUBIC)+L; out[okk]=v[okk]; todo&=~okk
    out[todo]=L[todo]
    # trees and grass
    E=lay(out,sky2[UP:],np.clip((top-gap)[None]-yy+.5,0,1).astype(np.float32)*((yy<top-gap)))
    air=yy<(top-gap)[None]
    b2=np.where(yy<cy+3,h,0)*(~air); bn=np.where((yy>=cy+3)|air,1.,0); bn[100:200,0:110]=1
    E=flat(E,b2,ban=bn,sx=50,sy=8,b=26,step=13,reach=(420,5),seed=4)
    # between trees and sky in the holes only
    full=np.vstack([sky2[:UP],E]); KEPT['run2']=dict(O=full,sky=sky2,line=UP+top-gap)


def mid():
    """a runway from 80 ft: p132-1248, made wide: what lies on the runway from nearer to its far end, where all its lines meet; the grass close by from p137"""
    im=load('p132-1248'); sh=im.shape; H,W_=sh[:2]; VX,VY,sc=488.5,488.2,.8; yy,xx=np.mgrid[0:H,0:W_].astype(np.float32); RR,RL=1.703,1.415
    G=poly(sh,[(176,412),(828,412),(824,700),(818,800),(182,800),(178,700)])>.5; st=strokes(im,cv2.dilate(G.astype(np.uint8),np.ones((3,3))),7,3)*(1-poly(sh,[(586,667),(622,667),(624,687),(590,687)]))
    pit=poly(sh,[(228,706),(372,672),(372,805),(228,805)],[(170,738),(330,738),(330,805),(170,805)],[(422,805),(446,778),(480,768),(518,768),(548,782),(576,805)],[(476,752),(600,752),(600,776),(476,776)],[(100,794),(900,794),(900,900),(100,900)])
    things=poly(sh,[(306,598),(322,598),(322,610),(306,610)],[(724,520),(790,520),(790,554),(724,554)],[(628,512),(648,512),(648,528),(628,528)],[(690,512),(716,512),(716,532),(690,532)],[(782,512),(812,512),(812,534),(782,534)],[(270,512),(288,512),(288,540),(270,540)])
    seen=(G&(pit<.02)&(yy>468)).astype(np.float32); u,v=xx-VX,yy-VY
    fix=heal(im,st*seen*(yy<513),ban=1-seen,b=14,reach=(60,2),seam=3); fix=np.where((yy<513)[...,None],fix,thin(im,st*seen,3))
    # ---- the runway: what is there, the other side of it turned over, and what lies further on
    white=cv2.dilate(((im.mean(2)>150)&(v>30)).astype(np.float32),np.ones((7,7)))
    down=lambda a,V1:np.vstack([a[:(n_:=int(V1*sc-Y0))],np.repeat(a[n_-6:n_].mean(0,keepdims=True),len(a)-n_,0)])
    X0,Y0,OW,OH=-895,-44,1955,960; Y,X=np.mgrid[0:OH,0:OW].astype(np.float32); U=(X+X0)/sc; V=(Y+Y0)/sc; Vp=np.maximum(V,1.); at=lambda a,mu,mv,f=cv2.INTER_LINEAR: cv2.remap(a,mu.astype(np.float32),mv.astype(np.float32),f,borderValue=0)
    taxi=poly(sh,[(150,575),(330,598),(440,600),(400,664),(330,712),(150,790)]); road=seen*np.clip(np.where(u>0,RR*v-u,u+RL*v)/4+.8,0,1)*(v>14)*(taxi<.02)
    soft=lambda m,s: cv2.GaussianBlur(cv2.erode(m,np.ones((int(2*s)|1,)*2),borderValue=0),(0,0),s/2)*m
    L=level(fix,(road>.98)&(st<.5)&(white<.5),40,14); D=np.repeat((fix-L).mean(2,keepdims=True),3,2); q=RR/RL; acc,ww=np.zeros((OH,OW,3),np.float32),np.zeros((OH,OW),np.float32); ink=cv2.dilate(st,np.ones((3,3))); r0,r1,r2=soft(road*(1-ink*(v>34)),2),soft(road*(white<.02)*(ink<.02),6),road; r1[:int(VY+34)]=0
    go=[(r0,U,V)]+[(r1,w/k,V/k) for k in(1.,1.3,1.55,1.9,2.3,2.8,3.4,4.2) for w in((U,np.where(U<0,-U*q,-U/q)) if k>1 else (np.where(U<0,-U*q,-U/q),))]+[(r2,U,V)]
    for m,mu,mv in go: w=at(m,VX+mu,VY+mv)*np.clip(1-ww,0,1); w=np.where(w>.004,w,0); acc+=at(D,VX+mu,VY+mv,cv2.INTER_CUBIC)*w[...,None]; ww+=w
    Lo=down(level(at(L,VX+U,VY+V),at(r0,VX+U,VY+V)>.9,60,20),240); Rd=acc/np.maximum(ww,1e-3)[...,None]*np.clip(ww*6,0,1)[...,None]+Lo
    inR=np.clip(np.where(U>0,RR*Vp-U,U+RL*Vp)*sc/3+.8,0,1)*np.clip((V-24)/4,0,1)
    # ---- the grass: this picture's as far as it goes, over it that of p137, which was as high
    gm=seen*(taxi<.02)*(things<.02)*np.clip(np.where(u>0,u-RR*v,-u-RL*v)/8-.6,0,1)*(yy>520); Bg=at(fix,VX+U,VY+V,cv2.INTER_CUBIC); hg=at(gm,VX+U,VY+V)
    n=int((130+8)*sc-Y0); far=slice(int(24*sc-Y0),n); keep=(hg[far]>.98)&(V[far]>38); F=flat(Bg[far],np.where(keep,0,1.),sx=120,sy=5,b=30,step=12,reach=(700,2),seed=2,keep=12,spread=1.4,seam=8,colour=1); Lg=down(level(Bg,hg>.98,200,16),170)
    b=load('p137-1272'); gb=poly(b.shape,[(478,452),(722,470),(716,700),(352,700),(420,560)]); b=thin(b,strokes(b,gb,5,2),3); b=np.repeat((b-level(b,gb>.98,20,8)).mean(2,keepdims=True),3,2); N=spread(b,soft(gb,6),U*.91,V*.91,488,225,432,(.48,.69,1.,1.45,2.1,3.05,4.4),200); near=Lg+N*.9; a=np.clip((V-85)/40,0,1); gr=near; gr[far]=lay(F,near[far],a[far])
    # ---- the wood at its far end, over the sky of the other pictures
    y0,y1,E=446,520,740; words=poly(sh,[(345,478),(462,478),(462,508),(345,508)],[(524,478),(632,478),(632,508),(524,508)],[(262,440),(372,440),(372,480),(262,480)],[(640,440),(780,440),(780,480),(640,480)],[(455,430),(526,430),(526,474),(455,474)],[(475,500),(508,500),(508,520),(475,520)],[(345,508),(450,508),(450,520),(345,520)],[(570,508),(632,508),(632,520),(570,520)])
    T=heal(im[y0:y1],1-((np.abs(xx-502)<322)*(words<.02)).astype(np.float32)[y0:y1],b=30,step=12,reach=(400,1),seed=6,keep=8,spread=1.4,seam=5,colour=3); a,c=T[:,640:822],T[:,184:338]; T=T[:,184:822]
    for right,left in ((a[:,::-1],c[:,::-1]),(c,a),(c[:,::-1],a[:,::-1]),(a,a),(a[:,::-1],c),(c,a[:,::-1])):       # on to both sides, in long pieces
        for p,e in ((right,1),(left,0)): t=np.linspace(0,1,14)[None,:,None]; T=np.hstack([T[:,:-14],T[:,-14:]*(1-t)+p[:,:14]*t,p[:,14:]]) if e else np.hstack([p[:,:-14],p[:,-14:]*(1-t)+T[:,:14]*t,T[:,14:]])
    E=sum(p.shape[1]-14 for p in (c,a,a,a,c,a))-184+60; T=np.pad(T,((0,0),(60,60),(0,0)),'reflect')
    T=cv2.remap(T,(U[:int(26*sc-Y0)]+VX+E),(V[:int(26*sc-Y0)]+VY-y0),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); n=len(T); Yy,Xx=np.mgrid[0:n,0:OW].astype(np.float32); sky=cv2.remap(KEPT['sky'],(Xx+X0)/1.15+811,(Yy+Y0)/1.15+481,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    wood=np.clip((165-T.mean(2))/45,0,1); wood=np.maximum(wood,np.clip((V[:n]-0)/6,0,1)); T=lay(sky,T*1.06,wood); t=np.clip((V[:n]-18)/6,0,1); inR[:n]*=t; gr=gr*[1.5,1.34,1.4]; Rd=Rd*[1.26,1.28,1.28]; gr[:n]=lay(T,gr[:n],t)
    O=lay(gr,Rd,inR); KEPT['mid']=dict(O=O,x=X0,y=Y0)


def high():
    """over dry hills at 6000 ft: p412-2754, for the Sidewinder"""
    im=load('p412-2754'); sh=im.shape; H,W=sh[:2]
    inner=[(857,77),(1068,77),(1162,157),(1159,180),(1149,183),(1134,267),(1133,290),(1126,475),(1120,498),(803,498),(797,475),(789,290),(789,267),(775,183),(767,180),(763,157)]
    G=poly(sh,inner)>.5; Gb=cv2.dilate(G.astype(np.uint8),np.ones((3,3))); st=strokes(im,Gb,5,2)
    fix=untint(im,G,st,[(77,295),(295,498)],(170,92),(92,170),[(1.35,1.35,1.4),(1.25,1.25,1.25)])
    fr=poly(sh,[(858,58),(1071,58),(1210,161),(1205,205),(1212,215),(1212,290),(1184,540),(740,540),(722,290),(713,215),(719,205),(716,161)])
    out=poly(sh,[(512,0),(1540,0),(1650,78),(1735,178),(1805,298),(1862,430),(1898,560),(1912,740),(1780,742),(1780,850),(1838,858),(1834,975),(1820,1080),(1690,1080),(1665,985),(1640,875),(1590,865),(1580,790),(1520,765),(1510,680),(1470,595),(1410,553),(1300,532),(620,532),(470,520),(470,560),(420,630),(400,700),(395,770),(345,790),(340,850),(368,1010),(330,965),(300,1010),(200,1005),(95,1010),(95,858),(145,850),(145,790),(25,730),(38,560),(68,430),(108,310),(190,190),(268,95),(372,18),(405,54)])
    big=np.maximum(1-out,fr*(1-cv2.erode(G.astype(np.uint8),np.ones((7,7)))))
    big=np.maximum(big,poly(sh,[(818,450),(868,450),(868,500),(818,500)],[(790,462),(824,462),(824,482),(790,482)],[(866,462),(896,462),(896,500),(866,500)]))
    line=poly(sh,[(789,292),(1134,292),(1134,298),(789,298)])
    fix=heal(fix,np.maximum(st,line)*(big<.02),ban=big,b=12,reach=(60,4),seam=3)
    KEPT['high0']=dict(C=fix,h=big)
    z=KEPT['high0']; C,h=z['C'],z['h']; H,W=h.shape; yy,_=np.mgrid[0:H,0:W]
    h=np.where(yy>490,cv2.dilate(h,np.ones((23,23))),cv2.dilate(h,np.ones((7,7))))
    n=cv2.resize(np.random.default_rng(3).random((H//14,W//22)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC); far=cv2.distanceTransform((h<.02).astype(np.uint8),cv2.DIST_L2,5); h=np.where((far<8+62*(n-.25))&(yy>225)&(yy<500)&(_>640)&(_<1290),1,h).astype(np.float32)       # a ragged edge, not a straight one, where the frame was
    L,R,T,B=50,50,230,10; pad=lambda a,v=0.:cv2.copyMakeBorder(a,T,B,L,R,cv2.BORDER_CONSTANT,value=v); C,h=pad(C),pad(h,1.); H,W=h.shape; yy,xx=np.mgrid[0:H,0:W]
    sky=yy<T+205
    D=flat(C,np.where(sky,h,0),ban=np.where(sky,0,1.),sx=160,sy=24,b=64,step=32,reach=(700,40),high=T+6,seed=5,seam=18,keep=30,spread=1.6,colour=1); Q=D-level(D,np.ones((H,W)),36,9); LL=level(C,(h<.02)&sky,160,24); w=np.clip((T+30-yy)/70,0,1)[...,None]; D=D*(1-w)+(LL+Q)*w
    D=flat(D,np.where(~sky,h,0),ban=np.where(sky,1.,0),sx=60,sy=8,b=40,step=16,reach=(700,8),low=T+960,seed=9,keep=6,seam=13)
    yb=T+205
    for y in range(yb-5,yb+5): t=(y-yb+5)/10; m=(h[y]>.02)[:,None]; D[y]=np.where(m,D[yb-6]*(1-t)+D[yb+5]*t,D[y])
    KEPT['high']=dict(O=D)


def sea():
    """open sea all round, to turn over: the water of p98 without its ship, the sky of p143"""
    def join(*P,e=80):
        a=P[0]; t=np.linspace(0,1,e)[None,:,None]; t=t*t*(3-2*t)
        for b in P[1:]: a=np.hstack([a[:,:-e],a[:,-e:]*(1-t)+b[:,:e]*t,b[:,e:]])
        return a
    def round_(a,w):
        """so that its right end passes into its left"""
        e=min(140,a.shape[1]-w); t=np.linspace(0,1,e)[None,:,None]; t=t*t*(3-2*t); a=a.copy(); a[:,:e]=a[:,w:w+e]*(1-t)+a[:,:e]*t; return a[:,:w]
    # ---- the water: p98, its ship, wake and smoke taken out, a round of 2200
    a=load('p98-1036'); H,W=a.shape[:2]; M=cv2.getRotationMatrix2D((960,137.6),np.degrees(np.arctan(5/1830)),1); a=cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    ship=poly(a.shape,[(265,595),(480,470),(700,430),(755,350),(785,190),(850,137),(1080,137),(1700,137),(1700,150),(1300,200),(1060,330),(1350,365),(1920,430),(1920,560),(1700,700),(1560,935),(330,935),(400,780),(265,670)])
    Y0=138; N=1130; TW=2200; X0=60
    CW=X0+W-8; C=np.zeros((N,CW,3),np.float32); h=np.ones((N,CW),np.float32); n=H-Y0
    C[:n,X0:]=a[Y0:,3:W-5]; h[:n,X0:]=cv2.dilate(ship,np.ones((7,7)))[Y0:,3:W-5]
    yy,xx=np.mgrid[0:N,0:CW]
    D=flat(C,np.where(yy<n,h,0),ban=(yy>=n)*1.,sx=90,sy=10,b=84,step=30,reach=(900,7),seed=2,keep=10,spread=1.3,seam=30,colour=1)
    D=flat(D,(yy>=n-2)*1.,sx=200,sy=40,b=96,step=40,reach=(1100,60),low=n-160,seed=3,keep=30,spread=1.5,seam=30,colour=1)
    T=round_(join(D[:,X0:],D[:,560:560+TW+200-CW+X0+80]),TW)
    # what lies far off is of one piece, to the right of her, and turned over, and once more half as near again: no block of it repeats
    A=a[Y0:Y0+226,1056:1914]; A=A-level(A,np.ones(A.shape[:2]),14,9); smoke=A-level(A,np.ones(A.shape[:2]),4,24); A=lay(smoke,A,np.repeat(np.clip((np.arange(226,dtype=np.float32)[:,None]-60)/50,0,1),858,1)); A=np.repeat(A.mean(2,keepdims=True),3,2)*.35+A*.65; F=A[:,::-1]; two=cv2.resize(A,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC); two=two+.6*(two-cv2.GaussianBlur(two,(0,0),1.2)); E=110
    def around(*P):
        a=P[0]
        for b in P[1:]: a=meet(a,b,E)
        n=TW+E; a=a[:,:n]; h=n//2; return meet(a[:,h:],a[:,:h],E)
    far,mid_=around(A,F,A),around(two[:,::-1],two[:,60:]); lt=level(T,np.ones(T.shape[:2]),60,12); T0=T-lt
    for x in (14,882,968): w=np.clip((62-np.abs(np.arange(TW)-x))/44,0,1)[None,:,None]*np.pi/2; T0=T0*np.cos(w)+np.roll(T0,-430,1)*np.sin(w)       # three joints in what is near
    down=lambda a,b,e: meet(a.transpose(1,0,2),b.transpose(1,0,2),e).transpose(1,0,2)       # one over the other
    G=down(down(far[:215],mid_[125:355],90),T0[265:],90); T=G[:N]+lt
    # its light is brought to that of p143, in which the ship stands
    u=np.arange(N,dtype=np.float32); mean=cv2.GaussianBlur(T.mean(1,keepdims=True),(1,61),sigmaX=.01,sigmaY=10); 
    want=np.stack([np.interp(u*1.1/1.3,(0,10,30,60,110,200,320,900),v) for v in((156,143,128,112,84,60,56,54),(137,125,116,99,75,54,51,49),(106,94,86,68,50,36,34,33))],-1)[:,None]
    T=(T-mean)*np.interp(u,(0,60,200,400,1100),(1.,.95,.85,.95,1.))[:,None,None]+want; T=np.clip(T,8,235)
    # ---- the sky of p143, on the same round
    b=load('p143-1304'); H,W=b.shape[:2]; M=cv2.getRotationMatrix2D((0,255.5),-np.degrees(np.arctan(14/900)),1); b=cv2.warpAffine(b,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    bad=poly(b.shape,[(88,172),(200,172),(200,232),(88,232)],[(795,78),(945,78),(1000,200),(1000,262),(795,262)],[(895,0),(1230,0),(1230,95),(1010,105),(980,170),(900,170)])
    k=1.18; b=cv2.resize(b,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC); bad=cv2.resize(bad,(b.shape[1],b.shape[0])); hy=int(255.5*k)-3; b,bad=b[:hy],bad[:hy]; UP=840
    w=b.shape[1]; C=np.zeros((UP,w,3),np.float32); h=np.ones((UP,w),np.float32); C[UP-hy:]=b; h[UP-hy:]=bad; h[:UP-hy]=1
    yy,xx=np.mgrid[0:UP,0:w]; z0=UP-hy
    E=flat(C,np.where(yy>=z0,h,0),ban=(yy<z0)*1.,sx=200,sy=16,b=60,step=30,reach=(1500,5),seed=8,keep=10,spread=1.4,seam=12,colour=1)
    L=level(C,h<.02,260,40); Q=flat(E,(yy<z0+14)*1.,sx=300,sy=60,b=90,step=45,reach=(1500,60),high=z0+40,seed=4,keep=40,spread=2,seam=30,colour=1); Q=Q-level(Q,np.ones((UP,w)),60,18)
    t=np.clip((z0+70-yy)/70,0,1)[...,None]; deep=np.clip((z0-yy)/600,0,1)[...,None]
    E=E*(1-t)+(L*(1-.22*deep*np.array([.6,.9,1.3]))+Q*.3)*t; E=round_(join(E,E[:,10:545][:,::-1],E[:,800:1290][:,::-1]),TW)
    A=np.vstack([E,T]).astype(np.float32); y=UP; A[y-1:y+1]=cv2.GaussianBlur(A,(1,5),sigmaX=.01,sigmaY=1)[y-1:y+1]
    KEPT['sea']=dict(O=A,hy=UP)
    # ---- the same from higher up, p151 from 200 ft: smooth, and dark blue
    b=load('p151-1356'); sh=b.shape; g=poly(sh,[(182,418),(792,418),(786,640),(420,640),(320,640),(300,690),(186,690)]); b=thin(b,strokes(b,np.ones(sh[:2]),5,3),3); sides=[b[y-1:y+2,x:x+36].mean((0,1)) for x in(2,970) for y in range(391,705)]; row=(np.array(sides[:314])+np.array(sides[314:]))/2; row=cv2.GaussianBlur(row[:,None].astype(np.float32),(1,41),sigmaX=.01,sigmaY=7,borderType=cv2.BORDER_REPLICATE)[:,0]
    D=b-level(b,g>.98,26,9); hh=int(920/1.1); Y,X=np.mgrid[0:hh,0:TW].astype(np.float32); Q=spread(np.repeat(D.mean(2,keepdims=True),3,2),cv2.GaussianBlur(cv2.erode(g,np.ones((9,9))),(0,0),3),X*1.29,Y*1.29,190,300,386,(.2,.29,.42,.6,.85,1.2,1.7,2.5,3.6,5.2,7.5),150,jit=10)      # 37.6 of its pixels to a degree, and 29.1 of these
    v=Y[:,:1]*1.29; L=np.stack([np.interp(v[:,0],np.arange(314),row[:,c]) for c in range(3)],-1)[:,None]; e=np.clip(1-v/26,0,1)[...,None]**1.5; L=L*(1-e)+A[UP+2:UP+8].mean((0,1))*e; O=L+Q*2*np.clip(v/40,.25,1)[...,None];
    KEPT['seaHi']=dict(O=O)


def ship():
    """the Tarawa from astern, p143-1304, cut out, and seen from 54 ft higher: deck, side, stern and island each move as far as they are away"""
    b=load('p143-1304'); H,W=b.shape[:2]; b=cv2.warpAffine(b,cv2.getRotationMatrix2D((660,246),-.89,1),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); VX,VY=660.,246.; UPF=54*3.44
    P=lambda *p,soft=.7:poly(b.shape,*p,soft=soft)
    wake=poly(b.shape,[(560,470),(790,470),(815,707),(560,707)]); jetsh=poly(b.shape,[(630,520),(690,516),(738,518),(745,545),(715,566),(660,566),(630,545)]); b=flat(b,jetsh,ban=1-wake,sx=20,sy=14,b=22,step=11,reach=(120,40),seed=3)
    sky=level(b,(1-poly(b.shape,[(795,75),(950,75),(990,262),(795,262)]))*(yy<243),40,8)
    dark=np.clip((sky-b).max(2)/38-np.where((xx>911)&(yy<222),1.15,.18),0,1)*poly(b.shape,[(806,84),(942,84),(960,225),(944,235),(844,226),(806,170)])
    circ=lambda x,y,r,ry=None:[(x+r*np.cos(t),y+(ry or r)*np.sin(t)) for t in np.linspace(0,6.283,28)]
    island=np.maximum(P([(815,307),(819,253),(829,251),(829,227),(839,226),(840,250),(846,247),(846,222),(853,219),(867,221),(868,210),(879,204),(891,210),(893,222),(897,205),(898,189),(921,189),(926,206),(926,232),(938,233),(940,250),(944,250),(944,302),(971,304),(971,327),(890,327),(857,320),(838,312)],circ(868.6,142,10.6),circ(861,208.5,6),circ(967,274,12.5,13),[(955,274),(980,274),(980,287),(955,287)],[(902,190),(903.5,111),(908,111),(909.5,190)],[(946,253),(948,222),(953,222),(951,253)],[(944,286),(986,286),(944,302)],[(911,188),(914,160),(919,158),(918,188)]),dark*(yy<250))
    deck=P([(701,292),(724,289),(816,289),(971,300),(971,326),(1152,372.5),(1095,376),(1094,380),(890,381),(872,372),(790,371.5),(742,330)])
    rail=P([(686,300),(690,299),(702,291),(742,329),(791,371),(777,379),(752,349),(722,325)],[(667,328),(746,328),(746,346),(669,343)],circ(717,323,7,8))
    port=P([(701,292),(791,371),(806,372),(812,588),(806,588),(787,549),(765,506),(752,466),(727,408),(718,350),(722,326)])
    stern=P([(790,371),(872,371),(895,380),(1045,378),(1093,374),(1152,371.5),(1152,395),(1166,425),(1169,470),(1168,512),(1161,514),(1161,562),(1152,590),(1112,592),(1000,589),(845,589),(840,587),(806,588),(804,460)]); dome=P(circ(1019,331,11.5,11),[(1007,331),(1031,331),(1031,340),(1007,340)])
    foam=P([(590,360),(700,340),(730,400),(810,588),(1000,588),(1165,592),(1172,440),(1220,440),(1220,640),(960,760),(560,760),(560,470)],soft=20)
    OX,OY,OW,OH=560,70,700,900
    def warp(im,mx,my): return cv2.remap(im,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    Y,X=np.mgrid[OY:OY+OH,OX:OX+OW].astype(np.float32); C=np.zeros((OH,OW,3),np.float32); A=np.zeros((OH,OW),np.float32)
    def put(m,mx,my,gain=1):
        nonlocal C,A
        a=np.clip(warp(m,mx,my),0,1); v=warp(b,mx,my); C=np.where((a+A)[...,None]>1e-4,(C*(A*(1-a))[...,None]+v*a[...,None])/np.maximum(A*(1-a)+a,1e-4)[...,None],C); A=A*(1-a)+a
    body=np.maximum(np.maximum(port,stern),deck); near=cv2.GaussianBlur(cv2.dilate(body,np.ones((13,13))),(0,0),7); lum=cv2.GaussianBlur(b,(0,0),1.5).mean(2)       # of the water only what is white, and what lies close to her
    foam=foam*np.maximum(np.clip((cv2.GaussianBlur(lum,(0,0),3)*.5+lum*.5-52)/62,0,1),near*.9); q=152/98; put(foam,X,VY+(Y-VY)/q)
    r=2.5; h=lambda x:UPF*(np.minimum(x,790)-VX)/(790-VX)
    put(port,X,Y-h(X)); put(np.maximum(rail*(xx<746),0),X,Y-np.where(X<702,h(702)+0*X,h(X)))
    put(deck,X,VY+(Y-VY)/r); put(dome,X,Y-139); put(stern,X,Y-UPF)
    s=88+np.clip((X-816)/52,0,1)*25; put(island,X,Y-s)
    A=A*np.clip((OH-6-(Y-OY))/170,0,1)**.8; KEPT['ship']=dict(C=C,A=A,vx=VX-OX,vy=VY-OY)


def beside():
    """alongside: p143-1302, without the canopy bow; her island by itself, for it stands on the deck. The lattice mast, which the bow hides, is that of p143-1304"""
    im=cv2.copyMakeBorder(load('p143-1302'),0,0,0,230,cv2.BORDER_REPLICATE); H,W=im.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); sh=im.shape; vx,vy=282.5,208.; end=1234
    seen=poly(sh,[(470,230),(690,230),(690,66),(752,144),(781,198),(802,253),(812,312),(814,348),(804,354),(762,406),(762,424),(790,426),(790,470),(700,436),(690,414),(652,392),(640,350),(618,314),(586,290),(530,279),(470,279)],[(786,0),(822,54),(854,104),(877,153),(898,218),(908,265),(916,340),(921,360),(921,570),(980,695),(end,695),(end,0)])>.5
    line=lambda P:np.interp(np.arange(W),[q[0] for q in P],[q[1] for q in P])
    water=[(498,268),(502,290),(523,324),(595,363),(694,416),(720,438),(818,476),(914,532),(980,550),(1072,588),(1220,654),(1466,765)]; far=[(500,258),(520,252),(572,250),(716,262),(1116,312),(1236,327),(1466,356)]
    ship=poly(sh,far+water[::-1],soft=.6)
    foot=[(714,275),(816,291),(908,306),(994,320),(1022,313),(1026,322),(1024,326),(1040,331),(1064,332),(1092,331),(1092,320),(1110,312)]
    top=[(1110,300),(1106,286),(1070,292),(1062,284),(1062,263),(1080,262),(1083,247),(1080,236),(1070,231),(1064,231),(1064,206),(1057,203),(1054,206),(1052,200),(1046,197),(1042,200),(1040,146),(999,149),(996,190),(995,202),(986,202),(986,165),(960,163),(955,166),(944,166),(934,164),(922,170),(916,186),(916,203),(911,203),(912,190),(903,175),(894,182),(894,203),(881,203),(773,204),(773,201),(761,202),(761,222),(747,223),(746,240),(743,238),(733,234),(724,238),(721,246),(721,261),(714,262)]
    solid=poly(sh,foot+top,soft=.5); ring=lambda x,y,r:[(x+r*np.cos(a),y+r*np.sin(a)) for a in np.linspace(0,6.283,24)]
    sky=level(im,seen&(yy<150)&~((xx>975)&(xx<1080)),30,12); thin_=np.clip((np.abs(im-sky).max(2)-16)/30,0,1)*poly(sh,[(978,12),(1040,12),(1040,60),(1072,96),(1080,100),(1078,146),(996,150),(998,112),(978,96)])*(yy<149); thin_=np.maximum(thin_,poly(sh,[(1040,134),(1050,108),(1074,104),(1064,133)],[(1000,147),(1004.6,54),(1013.4,54),(1009.6,147)],[(979,71),(1003,68),(1003,84),(980,85)],soft=.5))
    # the island: its wall behind the bow out of the same wall
    wallin=poly(sh,[(774,207),(962,207),(962,262),(950,262),(950,308),(908,302),(816,287),(774,280)]); hole=(solid>.02)&~(cv2.erode(seen.astype(np.uint8),np.ones((3,3)))>0); I=im.copy(); base=lambda x:275+(x-714)*.163; todo=hole.copy(); ok=(seen&(wallin>.98)).astype(np.float32)
    for s in (70,82,95,-46,-60,108,120,-75,-90):
        k=(base(xx+s)-203)/(base(xx)-203); mx=(xx+s).astype(np.float32); my=(203+(yy-203)*k).astype(np.float32); g=todo&(cv2.remap(ok,mx,my,cv2.INTER_LINEAR)>.98); I[g]=cv2.remap(im,mx,my,cv2.INTER_CUBIC)[g]; todo&=~g
    I=np.where(((yy<213)&hole)[...,None],np.median(im[214:222,912:930].reshape(-1,3),0),I).astype(np.float32); I[todo]=level(I,(solid>.98)&~todo,12,8)[todo]
    z=load('p143-1304'); zk=level(z,(poly(z.shape,[(790,90),(950,90),(950,245),(790,245)])<.02),40,10); za=np.maximum(np.clip((np.abs(z-zk).max(2)-20)/34,0,1)*poly(z.shape,[(808,146),(899,146),(899,158),(884,164),(880,218),(846,218),(852,164),(808,160)],[(860,104),(864,104),(864,130),(860,130)]),poly(z.shape,ring(866.6,139,10.6),soft=.6)); s=1.04
    mx=(866.6+(xx-838.5)/s).astype(np.float32); my=np.where(yy<104,139+(yy-92)/s,139+12/s+(yy-104)/s/1.42).astype(np.float32); m=np.clip(cv2.remap(za,mx,my,cv2.INTER_CUBIC),0,1)*(xx<872)*(yy<208)
    A=np.maximum(np.maximum(solid,poly(sh,ring(1070,247,13.4),soft=.6)*(yy<264)),thin_); A=np.maximum(A,poly(sh,[(1064.4,222),(1064.4,190),(1067.4,190),(1067.4,222)],ring(1066.4,188.6,4.2))); C=lay(cv2.remap(z,mx,my,cv2.INTER_CUBIC),I,np.clip(A*3,0,1)); A=np.maximum(A,m)
    # hull and deck without it: on behind the bow and past the picture, along the lines that meet ahead
    ok=(seen&(ship>.98)&(cv2.dilate(np.maximum(A,poly(sh,[(1020,318),(1096,318),(1096,338),(1020,338)])),np.ones((7,7)))<.02)).astype(np.float32); todo=(ship>0)&(ok<.5); F=im.copy(); L=level(im,ok>.5,30,20); past=xx>end-1; bot0=line([(500,262),(905,345),(1236,424),(1466,480)])[None]
    for k in (.8,.76,.72,.68,.64,.9,.84,.7,.58,1.18,1.3,1.45,1.62,2.,2.4,.95,1.08):
        mx,my=(vx+(xx-vx)*k).astype(np.float32),(vy+(yy-vy)*k).astype(np.float32); g=todo&(cv2.remap(ok,mx,my,cv2.INTER_LINEAR)>.98)&~(past&(mx>984)&(yy>bot0)); F[g]=cv2.remap(im,mx,my,cv2.INTER_CUBIC)[g]; todo&=~g
    F[todo]=L[todo]
    # the water along her side: the same picture's, from further aft
    bot=line(water); D=yy-bot[None]; wat=poly(sh,[(925,552),(980,564),(1236,678),(1236,695),(984,695),(930,585)],[(700,446),(788,486),(788,470),(700,440)]); todo=(D>-2)&(ship<.99)&(xx>505); acc=np.zeros(sh,np.float32); ww=np.zeros((H,W),np.float32); soft=cv2.GaussianBlur(cv2.erode(wat,np.ones((9,9)),borderValue=0),(0,0),5)
    for k in (.55,.6,.66,.73,.8,.87,.93,1.,1.08,1.17,1.27,1.38,1.5,1.63,1.77,1.92,2.1,2.3,2.5): mx,my=(vx+(xx-vx)*k).astype(np.float32),(vy+(yy-vy)*k).astype(np.float32); g=cv2.remap(soft,mx,my,cv2.INTER_LINEAR)**2*todo; acc+=cv2.remap(im,mx,my,cv2.INTER_LINEAR)*g[...,None]; ww+=g
    FW=np.where((ww>.03)[...,None],acc/np.maximum(ww,1e-4)[...,None],L); w=cv2.GaussianBlur(np.clip(ww*3,0,1),(0,0),3)*todo*np.clip((40+(xx-505)*.2-D)/(20+(xx-505)*.12),0,1)*np.clip((xx-540)/90,0,1); foam=np.clip((FW.mean(2)-46)/50,.35,1); w=w*foam*np.clip((692-yy)/70,0,1)
    a=np.maximum(ship,w); F=lay(FW,F,ship)
    # level, and a little larger, with the horizon in row 0 and straight ahead in column 0, where all her lines meet
    sc,pp=1.2,.8; th=np.arctan(.0445)
    for n,C_,A_,(X0,X1,Y0,Y1) in (('beside',F,a,(240,1420,40,580)),('isle',C,A,(505,1015,-215,172))):
        Y,X=np.mgrid[0:int((Y1-Y0)*pp),0:int((X1-X0)*pp)].astype(np.float32); px=(X/pp+X0)/sc+282; py=(Y/pp+Y0)/sc; nx=(700+(px-700)*np.cos(th)+py*np.sin(th)).astype(np.float32); ny=(178.5-(px-700)*np.sin(th)+py*np.cos(th)).astype(np.float32)
        c=cv2.remap(C_,nx,ny,cv2.INTER_CUBIC); KEPT[n]=dict(C=c+.4*(c-cv2.GaussianBlur(c,(0,0),1.1)),A=np.clip(cv2.remap(A_,nx,ny,cv2.INTER_CUBIC),0,1),x=X0,y=Y0,pp=pp)


def wall():
    """the island beside you: p144-1309"""
    im=load('p144-1309'); H,W=im.shape[:2]; EX=160; im=cv2.copyMakeBorder(im,0,EX,0,0,cv2.BORDER_CONSTANT); H+=EX; sh=im.shape; yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    q=lambda *p:[(540+x/2.5,y/2.5) for x,y in p]
    VX=415.; hz=lambda x:242-.0328*(x-10); v=yy-hz(xx); u=xx-VX
    # her island: what is solid, and the thin rails by their color against sky and sea
    solid=poly(sh,q((236,1000),(236,743),(262,740),(262,682),(233,668),(231,603),(256,600),(256,496),(300,490),(352,474),(352,412),(384,410),(384,271),(558,197),(558,142),(488,134),(600,78),(612,40),(585,22),(585,-10),(1800,-10),(1800,2500),(236,2500)),soft=.5)
    skyb=level(im,(poly(sh,q((140,0),(250,0),(160,480),(140,480)))>.5)|(poly(sh,q((140,560),(228,560),(228,730),(140,730)))>.5),14,5)
    thin_=np.clip((skyb-im).max(2)/40-.35,0,1)*poly(sh,q((172,446),(384,404),(384,200),(486,150),(486,24),(600,0),(600,100),(556,205),(384,275),(384,415),(352,475),(256,500),(172,506)))
    base=.95*u; a=np.maximum(solid,thin_)*np.clip(base-v+.5,0,1)*(u>0)
    seen=poly(sh,q((236,-10),(765,-10),(836,72),(898,130),(966,222),(1026,305),(1090,395),(1170,525),(1228,640),(1278,790),(1308,930),(1318,1010),(1255,1130),(1190,1230),(1110,1320),(1090,1370),(866,1370),(850,1300),(820,1240),(745,1200),(722,1110),(697,1040),(645,955),(560,888),(480,845),(400,815),(240,808)))
    word=poly(sh,q((850,900),(1190,985),(1220,1420),(750,1420),(750,1040),(850,1040)),q((450,540),(500,540),(500,650),(450,650)))
    ok=((seen>.98)&(solid>.98)).astype(np.float32); src=ok*(word<.02); F=im.copy(); todo=(a>0)&(ok<.5)
    srcs=cv2.erode(src,np.ones((3,3)))
    for m in (.32,.45,.6,.8,1.,-.3,-.5,-.75,-1.,.2,-.2,1.2,.1):
        mx,my=xx,(yy-m*u).astype(np.float32); g=todo&(cv2.remap(srcs,mx,my,cv2.INTER_LINEAR)>.98); V=cv2.remap(im,mx,my,cv2.INTER_CUBIC); F[g]=V[g]; todo&=~g
    sc,pp=1.6,.8; X0,Y0=196.,-226.; OW,OH=int((632-X0)*sc*pp),int((602-Y0)*sc*pp); Y,X=np.mgrid[0:OH,0:OW].astype(np.float32); U=X/(sc*pp)+X0; V=Y/(sc*pp)+Y0; mx=(VX+U).astype(np.float32); my=(hz(VX+U)+V).astype(np.float32)
    C=cv2.remap(F,mx,my,cv2.INTER_CUBIC); A=np.clip(cv2.remap(a.astype(np.float32),mx,my,cv2.INTER_CUBIC),0,1); C=C+.5*(C-cv2.GaussianBlur(C,(0,0),1.1))
    KEPT['wall']=dict(C=C,A=A,x=X0*sc,y=Y0*sc,pp=pp)


def deck():
    """her deck from 26 ft and from 10: p144-1310, mirrored to look forward, the jet taken off it"""
    im=load('p144-1310')[:,::-1].copy(); H,W=im.shape[:2]; sh=im.shape; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); VX,VY=622.,0.
    q=lambda *p:[(1258-x,y) for x,y in p]
    deck=poly(sh,q((318,116),(420,114),(480,111),(641,111),(645,122),(742,124),(800,198),(848,237),(1065,240),(1219,335),(1218,363),(945,388),(1005,425),(1110,560),(1135,575),(1262,720),(1262,760),(-10,760),(-10,262),(90,222)),soft=.6)
    jet=poly(sh,q((130,280),(140,262),(190,238),(340,176),(396,130),(420,102),(480,104),(500,140),(510,70),(524,70),(524,150),(560,160),(640,196),(800,238),(822,250),(818,305),(760,300),(730,292),(690,250),(690,330),(675,340),(660,330),(668,262),(560,280),(548,330),(484,345),(486,412),(465,420),(450,412),(452,330),(410,320),(395,300),(330,250),(330,325),(312,335),(302,320),(300,240),(280,280),(200,290)))
    jet=cv2.dilate(jet,np.ones((17,17)))
    men=poly(sh,q((-5,190),(100,200),(100,360),(150,360),(320,320),(320,420),(270,470),(165,470),(165,560),(100,580),(-5,707)))
    num=poly(sh,q((845,528),(900,528),(900,572),(845,572)),(q((488,466),(548,466),(548,488),(488,488))),q((540,300),(582,300),(582,320),(540,320)))
    bad=np.maximum(np.maximum(jet,men),np.where(deck<.99,1,0)); ok=(bad<.02).astype(np.float32); sat=cv2.dilate(((im.max(2)-im.min(2)>45)|(im.mean(2)>120)).astype(np.float32),np.ones((5,5))); L=level(im,ok*(sat<.5),40,12);
    F=im.copy(); todo=(np.maximum(jet,num)>.02)&(deck>0); src=ok*(num<.02); acc=np.zeros(sh,np.float32); ww=np.zeros((H,W),np.float32); soft=cv2.GaussianBlur(cv2.erode(src,np.ones((13,13)),borderValue=0),(0,0),4)*cv2.erode(src,np.ones((3,3)),borderValue=0)
    D=im-L
    for k in (1.5,2.1,2.9,3.8,1.25,4.8,5.8):
        mx,my=(VX+(xx-VX)*k).astype(np.float32),(VY+(yy-VY)*k).astype(np.float32); Db=cv2.GaussianBlur(D,(0,0),max(.01,(k-1)*.35)); w=cv2.remap(soft,mx,my,cv2.INTER_LINEAR,borderValue=0)*np.clip(1-ww*3,0,1); acc+=(cv2.remap(Db,mx,my,cv2.INTER_LINEAR)+L)*w[...,None]; ww+=w
    g=todo&(ww>.02); F[g]=(acc/np.maximum(ww,1e-4)[...,None])[g]
    rest=(todo&~g).astype(np.float32); BL=np.maximum(np.maximum(men,1-(deck>.98)),(sat>.5)*1.)
    R=heal(F-L,rest,ban=np.maximum(BL,0)*(rest<.5),b=22,step=11,reach=(260,10),seed=2,keep=10,colour=2)+L; F=R
    F=heal(F-L,cv2.dilate(men,np.ones((9,9)))*(deck>0)*(xx>730+(yy-112)*.751),ban=np.maximum(1-(deck>.98),(sat>.5)*1.)*(men<.02),b=30,step=15,reach=(300,30),low=300,seed=4,keep=14,colour=2)+L
    sc,pp=1.5,.85; X0,Y0=-600.,108.; OW,OH=int(1236*sc*pp),int((700-108)*sc*pp); Y,X=np.mgrid[0:OH,0:OW].astype(np.float32); mx=(VX+X0+X/(sc*pp)).astype(np.float32); my=(VY+Y0+Y/(sc*pp)).astype(np.float32)
    C=cv2.remap(F,mx,my,cv2.INTER_CUBIC); A=np.clip(cv2.remap(deck,mx,my,cv2.INTER_CUBIC),0,1); C=C+.4*(C-cv2.GaussianBlur(C,(0,0),1.1)); KEPT['deckhi']=dict(C=C,A=A,x=X0*sc,y=Y0*sc,pp=pp)
    KEPT['deckhi0']=dict(F=F,a=deck)
    z=KEPT['deckhi0']; F,a=z['F'].astype(np.float32),z['a'].astype(np.float32); H,W=a.shape; VX=622.
    e=10/36; pp=.7; X0,Y0=-905.,24.; OW,OH=int(1960*pp),int(880*pp); Y,X=np.mgrid[0:OH,0:OW].astype(np.float32); U=X/pp+X0; V=Y/pp+Y0
    acc=np.zeros((OH,OW,3),np.float32); al=np.zeros((OH,OW),np.float32); ww=np.zeros((OH,OW),np.float32)
    Fb=cv2.GaussianBlur(F,(1,5),sigmaX=.01,sigmaY=1.); inside=np.zeros((H,W),np.float32); inside[:698,4:W-4]=1; soft=np.clip((cv2.distanceTransform(cv2.copyMakeBorder((inside>0).astype(np.uint8),1,1,1,1,cv2.BORDER_CONSTANT),cv2.DIST_L2,5)[1:-1,1:-1])/70,0,1)
    for k in (1,1.55,2.4,3.4,4.6):
        mx=(VX+U/1.5/k).astype(np.float32); my=(V/(e*1.5)/k).astype(np.float32); w=cv2.remap(soft,mx,my,cv2.INTER_LINEAR,borderValue=0)*np.clip(1-ww,0,1); w=np.maximum(w,0)
        acc+=cv2.remap(Fb if k<1.5 else F,mx,my,cv2.INTER_CUBIC)*w[...,None]; al+=cv2.remap(a,mx,my,cv2.INTER_LINEAR)*w; ww+=w
    C=acc/np.maximum(ww,1e-3)[...,None]; A=np.clip(al/np.maximum(ww,1e-3),0,1)*np.clip(ww*8,0,1)*(1-((U<-815)&(V>120)&(V<250))); C=C+.6*(C-cv2.GaussianBlur(C,(0,0),1.2))
    # the grain of the deck close by, from p144-1308
    g=load('p144-1308')[520:662,1000:1257]; g=np.vstack([g,g[::-1]]); g=np.hstack([g,g[:,::-1]]); g=g-level(g,np.ones(g.shape[:2]),5,4); reps=(OH//g.shape[0]+1,OW//g.shape[1]+1,1); g=np.tile(g,reps)[:OH,:OW].mean(2,keepdims=True); C=C+g*np.clip((V-300)/250,0,1)[...,None]*.8
    KEPT['decklo']=dict(C=C,A=A,x=X0,y=Y0,pp=pp)


def target():
    """him, from behind, p114-1144, his wheels left out, and the hit with its smoke, p391-2646"""
    b=load('p114-1144'); m=poly(b.shape,[(20+x,40+y) for x,y in [(30,368),(75,350),(270,292),(478,205),(530,185),(560,145),(600,135),(606,60),(614,28),(620,60),(622,140),(640,160),(655,180),(700,198),(905,285),(1135,352),(1175,370),(1160,385),(1130,368),(1110,392),(950,350),(938,335),(905,382),(846,396),(706,398),(690,440),(655,445),(625,480),(605,480),(595,452),(530,445),(520,405),(400,398),(300,385),(296,335),(262,340),(120,392),(70,368),(45,385)]])
    f=lambda a:cv2.resize(a[60:530,40:1204],(194,78),interpolation=cv2.INTER_AREA); KEPT['bogey']=dict(C=f(b)*.8,A=f(m))
    b=load('p391-2646')[330:876,370:520]; b=thin(b,strokes(b,np.ones(b.shape[:2]),7,3),3); H,W=b.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    warm=np.clip((cv2.GaussianBlur(b[...,2]-b[...,0],(0,0),1.6)+4)/60,0,1)*poly(b.shape,[(50,84),(104,84),(114,108),(104,140),(88,150),(58,138),(46,112)],soft=4); dark=np.clip((78-cv2.GaussianBlur(b,(0,0),3).mean(2))/60,0,.55)*poly(b.shape,[(52,30),(100,30),(108,95),(50,95)],soft=9)       # the fire, and the soot over it
    a=np.maximum(warm,dark); KEPT['boom']=dict(C=np.clip(b*[1.05,1.3,1.6],0,255)[10:170,20:140],A=a[10:170,20:140])
    t=(xx-xx.min())/W; g=cv2.GaussianBlur(b,(0,0),2.5).mean(2); base=g[:,8:22].mean(1,keepdims=True)*(1-t)+g[:,118:134].mean(1,keepdims=True)*t; a=np.clip((g-base-3)/60,0,1)*poly(b.shape,[(66,150),(88,150),(90,540),(16,540)],soft=9); a=cv2.GaussianBlur(a,(1,41),sigmaX=.01,sigmaY=8)
    a[:154]=0; KEPT['smoke']=dict(C=np.broadcast_to(np.float32([196,200,204]),b.shape).copy(),A=np.clip(a*1.5,0,1))


SPRITES = {}


def sheet(name, *pieces, q=90):
    """name, picture, transparency or None, where its left upper corner is, its size to a pixel of the photo; the same to have it at (default: as it is)"""
    rows, y, wide = [], 8, max(round(p[1].shape[1] * (p[6] / p[5] if len(p) > 6 else 1)) for p in pieces) + 16; at = []
    def row(a):
        nonlocal y
        a = np.clip(a, 0, 255); h, w = a.shape[:2]; e = cv2.copyMakeBorder(a.astype(np.float32), 8, 8, 8, wide - w - 8, cv2.BORDER_REPLICATE); rows.append(e); o = y; y += h + 16; return o
    for p in pieces:
        n, C, A, X, Y, per = p[:6]; to = p[6] if len(p) > 6 else per; k = to / per
        if A is not None: C = lay(level(C, A > .5, 9, 9), C, (A > .02).astype(np.float32))       # nothing to keep where it is clear
        if k != 1: size = (round(C.shape[1] * k), round(C.shape[0] * k)); C = cv2.resize(C, size, interpolation=cv2.INTER_AREA); C = C + .35 * (C - cv2.GaussianBlur(C, (0, 0), 1)); A = None if A is None else cv2.resize(A, size, interpolation=cv2.INTER_AREA)
        h, w = C.shape[:2]; o = row(C); e = {'photo': f'hud-{name}', 'mask': {'rect': [8, o, w, h]}, 'feather': 0}
        if A is not None: e['matte'] = [0, row(np.repeat(A[..., None] * 255, 3, 2)) - o]
        SPRITES[n] = {**e, 'pivot': [round(8 - X * to, 2), round(o - Y * to, 2)]}; at.append((n, to))
    out = ROOT / f'tools/photos/av8b/hud-{name}.jpg'; cv2.imwrite(str(out), np.vstack(rows).round().astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]); print(out.name, out.stat().st_size // 1024, 'KB', *(f'{n}:{k:g}' for n, k in at))


def ramp(h, w, up=0, down=0, off=0):
    """transparent at its upper or lower edge, to pass into the next piece"""
    y = np.arange(h, dtype=np.float32) - off; a = np.ones(h, np.float32)
    if up: a = np.minimum(a, np.clip(y / up, 0, 1))
    if down: a = np.minimum(a, np.clip((h - 1 - np.arange(h)) / down, 0, 1))
    return np.repeat((a * a * (3 - 2 * a))[:, None], w, 1)


def part(a, k, x0, y0, u, v):
    """what lies between u and v of a picture that is k pixels of hud-1 to one of its own, its horizon straight ahead at x0, y0"""
    X, Y = [max(0, round(x0 + u[0] / k)), min(a.shape[1], round(x0 + u[1] / k))], [max(0, round(y0 + v[0] / k)), min(a.shape[0], round(y0 + v[1] / k))]
    return a[Y[0]:Y[1], X[0]:X[1]], (X[0] - x0) * k, (Y[0] - y0) * k, 1 / k


if __name__ == '__main__':
    import pymupdf
    GUIDE = pymupdf.open(sys.argv[1])
    for f in (low, plain, run, mid, high, sea, ship, beside, wall, deck, target): f(); print(f.__name__, end=' ', flush=True)
    print(); wide = (-895, 1060); K = KEPT
    a, x, y, p = part(K['sky'], 1.15, 811, 481, (-960, 1100), (-560, 20)); sky = ('sky', a, None, x, y, p, .05)       # so small that the WebP's blocks melt into each other
    a, x, y, p = part(K['low3']['O'], 1.15, 811, 481, wide, (-190, 985)); sheet('low', ('low', a, ramp(*a.shape[:2], up=34), x, y, p, .75), sky)
    a, x, y, p = part(K['plain3']['O'], 1.35, 680, 330, wide, (-230, 795)); sheet('plain', ('plain', a, ramp(*a.shape[:2], up=50), x, y, p))
    a, x, y, p = part(K['run2']['O'], 1, 877, 516, (-877, 1043), (-190, 894)); hid = np.zeros(a.shape[:2], np.float32); hid[660:, 320:1580] = 1; hid = cv2.GaussianBlur(hid, (0, 0), 14); a = lay(a, cv2.GaussianBlur(a, (0, 0), 9), hid)
    over = np.clip((np.arange(a.shape[0])[:, None] - (K['run2']['line'][None, round(877 + x):][:, :a.shape[1]] - (516 + y) - 48)) / 42, 0, 1).astype(np.float32); sheet('run', ('run', a, over * over * (3 - 2 * over), x, y, p, .72))       # of its sky only what is between the trees
    k = K['mid']; a = k['O'][:900]; sheet('mid', ('mid', a, ramp(*a.shape[:2], up=16, down=70), k['x'], k['y'], 1, .66))
    O = K['high']['O']; a, x, y, p = part(O, 1.55, 1010, 461, (-1420, 1420), (-130, 430)); b, X, Y, P = part(O, 1.55, 1010, 461, (-1420, 1420), (-720, -100)); c, U, V, _ = part(O, 1.55, 1010, 461, (-1420, 1420), (400, 1330))
    sheet('high', ('high', a, ramp(*a.shape[:2], up=18, down=18), x, y, p), ('highSky', b, None, X, Y, P, .26), ('highLow', c, None, U, V, P, .42))
    O, h = K['sea']['O'], K['sea']['hy']; O = np.hstack([O, O[:, :11]]); a, x, y, p = part(O, 1.1, 0, h, (0, 9999), (-150, 345)); b, X, Y, P = part(O, 1.1, 0, h, (0, 9999), (-924, -118)); c, U, V, _ = part(O, 1.1, 0, h, (0, 9999), (310, 1243))
    sheet('sea', ('sea', a, ramp(*a.shape[:2], up=24, down=30), x, y, p, .77), ('seaSky', b, None, X, Y, P, .25), ('seaLow', c, None, U, V, P, .45))
    O = np.hstack([K['seaHi']['O'], K['seaHi']['O'][:, :11]]); a, x, y, p = part(O, 1.1, 0, 0, (0, 9999), (0, 915)); sheet('high-sea', ('seaHi', a, None, x, y, p, .4))
    k = K['ship']; q = lambda n, *to: (n, K[n]['C'], K[n]['A'], K[n]['x'], K[n]['y'], K[n]['pp'], *to)
    sheet('ship', ('ship', k['C'], k['A'], -k['vx'], -k['vy'], 1, .8), q('beside'), q('isle'), q('wall', .72), ('bogey', K['bogey']['C'], K['bogey']['A'], -97, -46, 1), ('boom', K['boom']['C'], K['boom']['A'], -60, -102, 1), ('smoke', K['smoke']['C'], K['smoke']['A'], -78, -112, 1, .5))
    sheet('deck', q('deckhi', .72), q('decklo', .62))
    f = HERE / 'hud.json'; s = f.read_text(); f.write_text(s[:s.index('"sprites"')] + '"sprites": {\n' + ',\n'.join(f'  "{n}": {json.dumps(e)}' for n, e in SPRITES.items()) + '\n }\n}\n')
    if '--look' in sys.argv:
        for n, k in K.items(): cv2.imwrite(f'{sys.argv[sys.argv.index("--look") + 1]}/{n}.jpg', np.clip(k if n == 'sky' else k.get('O', k.get('C', k.get('F', k.get('A')))), 0, 255).astype(np.uint8))
