"""동물 조각 라이브러리 2: 새, 공룡, 거인, 물고기, 벌레, 뱀, 문어, 달팽이, 용, 유령"""
from lib import *
import lib, m2 as _m2, inspect
from lib import grown
def sub(s,tag): s.rn={'Head':'Head'+tag,'Jaw':'Jaw'+tag,'ER':'ER'+tag,'EL':'EL'+tag,'Neck':'Neck'+tag} if tag else {}
L.rn={}
_g=L.grp
def _grp(s,g,pivot=None,parent='Body'): return _g(s,s.rn.get(g,g),pivot,s.rn.get(parent,parent))
L.grp=_grp; L.sub=sub
def puthead(s,P,at,k=None,par='Neck',ht=None,tag=''):
    s.sub(tag); s.grp('Head',tuple(at),par)
    with s.at(at,k or P.hs,rot(P.ht if ht is None else ht,0,0)):
        HEADS[P.head](s,P); s.grp('Head')
        if P.ears: ears(s,P,P.ears,P.ex,P.ey,P.ez,P.ek)
        for hh in (P.horns or '').split('+'): s.grp('Head'); hh and horns(s,P,hh,P.hx,P.hy,P.hz,P.hks)
        s.grp('Head'); P.hat and P.hat(s,P)
    s.sub('')
# ---------------------------------------------------------------- 새
def bird(s,P):
    P=grown(P,hs=.78,H=1.3 if not P.up else 1.15,nw=.85,neck=1.15)
    c,c2,c3=P.c,P.c2,P.c3; H=P.H; W=P.W; fl=P.fly; s.kind='hover' if fl else 'walk'
    if P.up: R=[((0,H+.1,.3),W*.72,W*.66),((0,H+1,.15),W*1.02,W*.95),((0,H+W*.8,0),W,W*.92),((0,H+W*1.35,-.1),W*.74,W*.7)]; top=V(0,H+W*1.3,-.15); back=V(0,H+.5,W*.42)
    else: R=[((0,H+W*.42,W*1.02),W*.5,W*.5),((0,H+W*.42,W*.55),W*.9,W*.82),((0,H+W*.5,-.1),W*1.05,W),((0,H+W*.78,-W*.42),W*.86,W*.86),((0,H+W*1.05,-W*.5),W*.62,W*.6)]; top=V(0,H+W*1.0,-W*.48); back=V(0,H+W*.55,W*.98)
    s.grp('Body'); s.loft(R,c,ch=.25,hint=(0,0,-1),t=.5)
    if P.belly:
        if P.up: s.loft([((0,H+.15,-W*.2),W*.6,W*.3),((0,H+W*.55,-W*.36),W*.78,W*.34),((0,H+W*1.2,-W*.3),W*.56,W*.26)],c2,ch=.28,hint=(0,0,-1))
        else: s.loft([((0,H+W*.2,W*.1),W*.66,W*.4),((0,H+W*.35,-W*.4),W*.78,W*.4),((0,H+W*.85,-W*.62),W*.56,W*.34)],c2,ch=.28,hint=(0,0,-1))
    if P.scale: [s.tuft((k*W*.24,H+W*(1.0-.2*j),-W*(.84 if not P.up else .53)+abs(k)*.2+j*.06),(k*.15,-1,-.05),W*.3,W*.27,(c2,P.pc or c3)[(j+k)%2],n=(k*.3,0,-1),t=.35) for j in range(4) for k in (-1,0,1)]
    # 다리
    lc=P.legc or P.beak; lw=P.lw*.42
    for sx,n in LR:
        x=W*.27; z=W*.12; s.leg('B'+n,(x*sx,H+W*.25,z),(x*1.05*sx,H*.58,z+.25),(x*1.05*sx,.35*lw+.15,z-.1)); s.grp('LB'+n); s.loft([((x*.95*sx,H+W*.34,z),W*.3,W*.42),((x*1.05*sx,H*.62+.05,z+.15),lw*1.5,lw*1.7)],P.thigh or c,ch=.22,hint=(0,0,-1))
        s.grp('SB'+n); s.limb([(x*1.05*sx,H*.72,z+.18),(x*1.05*sx,.2,z-.1)],[(lw,lw),(lw*.9,lw*.9)],lc,stud=False); s.grp('FB'+n)
        if P.web: s.plate([(x*1.05*sx,.18,z+.3),((x*1.05+.75*P.lw)*sx,.18,z-1.35*P.lw),(x*1.05*sx,.18,z-1.6*P.lw),((x*1.05-.75*P.lw)*sx,.18,z-1.35*P.lw)],.3,lc,n=(0,1,0))
        else: [s.limb([(x*1.05*sx,.2*P.lw,z),((x*1.05+k*.62*P.lw)*sx,.17*P.lw,z-(1.35-.2*abs(k))*P.lw)],[(.42*P.lw,.36*P.lw),(.36*P.lw,.3*P.lw)],lc,stud=False) for k in (-1,0,1)]; P.claw and [s.tooth(((x*1.05+k*.62*P.lw)*sx,.28*P.lw,z-(1.3-.2*abs(k))*P.lw),((x*1.05+k*.75*P.lw)*sx,0,z-(1.9-.2*abs(k))*P.lw),.4*P.lw,P.claw,n=(0,1,.2)) for k in (-1,0,1)]
    # 접은 날개
    if not P.wing:
        for sx,n in LR:
            o=V(W*.5*sx,H+W*(1.05 if P.up else .82),-W*.18); s.grp('Fin'+n,tuple(o)); e=V(W*.56*sx,H+W*(.25 if P.up else .42),W*(.18 if P.up else .85)); d=e-o; nn=(sx,.12,-.12)
            if P.flip: s.feather(o,e+V(.5*sx,-.2,0),W*.42,.45,P.w1 or c,nn,stud=True,tip=.3,base=.8); continue
            s.loft([(tuple(o+V(0,0,-.1)),.55,W*.55),(tuple(o+d*.5),.7,W*.62),(tuple(o+d*.82),.45,W*.36)],P.w1 or c,ch=.25,hint=(0,1,0) if not P.up else (0,0,-1))
            for i in range(4): u=.28+.17*i; p=o+d*u+V(.3*sx,(.16-.1*i)*W*.6 if not P.up else 0,0 if not P.up else (.2-.13*i)*W*.6); s.feather(p,p+unit(d)*W*(.62+.05*i),W*.24,.3,(P.w2 or c3) if i%2 else dk(P.w1 or c,.16),nn,stud=False,tip=.4)
    # 꼬리
    t=P.tail; s.grp('T1',tuple(back)); a=back+V(0,0,-.3)
    if t=='fan5': [s.feather(a,a+V(math.sin(q)*W*.55,W*.14,W*.85),W*.3,.3,c3 if i%2 else (P.w1 or c),(0,1,-.2),stud=False) for i,q in enumerate(np.radians([-34,-17,0,17,34]))]
    elif t=='up3': [s.feather(a,a+V(k*W*.2,W*.8,W*.5),W*.34,.32,c3 if k else (P.w1 or c),(0,.4,-1),stud=False) for k in (-1,0,1)]
    elif t=='peacock':
        n=11
        for lay,(r,w_,z) in enumerate(((W*2.3,W*.52,.25),(W*1.6,W*.44,-.05))):
            for i in range(n-lay*2):
                q=math.radians(-96+192*i/(n-1-lay*2)); d=V(math.sin(q),math.cos(q),.18); s.feather(a+V(0,.2,z),a+d*r+V(0,.2,z),w_,.28,c3 if lay==0 else c,(0,0,-1),trim=P.trim,stud=False,tip=.25); p=a+d*r*.84+V(0,.2,z-.26); s.dia(p,w_*.62,w_*.9,.18,P.trim or GOLD,up=d); s.dia(p+V(0,0,-.1),w_*.34,w_*.52,.18,P.glow or '2A55E0',up=d)
    elif t=='stream':
        for x,l,cc in ((-.28,2.4,c3),(.28,2.4,c3),(0,3.1,P.glow or c2)): q=curve([a,a+V(x*W,-.1*W,.7*W),a+V(x*2*W,-.35*W,l*.6*W),a+V(x*2.6*W,-.1*W,l*W)],4); [s.loft([(u,W*.22,.3),(v,W*.2,.3)],cc,ch=0,hint=(0,1,0),stud=False) for u,v in zip(q,q[1:])]; s.dia(q[-1],W*.42,W*.75,.3,P.glow or c2,n=(0,1,0),up=unit(q[-1]-q[-2]))
    # 목 + 머리
    nl=P.neck; nw=P.nw
    heads=[('',0)] if not P.heads3 else [('',0),('2',1),('3',-1)]
    for tag,sx in heads:
        s.sub(tag); N0=top+V(sx*W*.3,-.2,0); s.grp('Neck',tuple(N0))
        if nl>1.6: q=[N0-V(0,.3,0),N0+V(sx*nl*.3,nl*.38,-nl*.24),N0+V(sx*nl*.42,nl*.75,-nl*.08),N0+V(sx*nl*.42,nl,-nl*.16)]; s.loft([(tuple(p),nw*(1.25-.12*i),nw*(1.25-.12*i)) for i,p in enumerate(q)],P.hc or c,ch=.25,hint=(0,0,-1)); N1=q[-1]
        else: N1=N0+V(0,nl,-.1); s.loft([(tuple(N0-V(0,.3,0)),nw*1.15,nw*1.15),(tuple(N1+V(0,.2,0)),nw,nw)],P.hc or c,ch=.25,hint=(0,0,-1))
        s.sub(''); puthead(s,P,N1,tag=tag)
    P.extra and P.extra(s,P,None,0)
    deco(s,P,(W*.5,H+W*(1.1 if P.up else .9),0),W*1.35*P.dk)
# ---------------------------------------------------------------- 두발 공룡 (티라노 뼈대)
def rex(s,P):
    c,c2,c3=P.c,P.c2,P.c3; d=dk(c,.13); g=P.glow
    s.grp('Body'); s.loft([((0,10.6,-5.0),2.9,3.4),((0,9.9,-3.6),4.0,4.6),((0,8.9,-1),4.9,5.7),((0,8.7,2),4.7,5.2),((0,8.9,4.6),3.7,4)],c,ch=.26,belly=c2,t=.6)
    for i,(y,z,w) in enumerate(((9.0,-5.1,2.1),(8.0,-4.25,2.5),(6.95,-3.1,2.8),(6.15,-1.8,2.9))): s.b((w,1.15,.5),(0,y,z),c2 if i%2 else dk(c2,.08),r=(34,0,0))
    bk=P.back
    if bk=='spikes': [s.spike((0,12-i*.25,-4.2+i*1.9),(0,13.9-i*.2,-3.1+i*1.95),1.35,P.spine or c3,d=1.8) for i in range(5)]
    elif bk=='sail':
        q=[(0,11.6,-4.4),(0,14.6,-3.4),(0,16.8,-1.4),(0,17.4,.8),(0,16.2,2.8),(0,13.4,4.4),(0,10.9,4.8)]; s.plate(q,.4,P.spine or c3,n=(1,0,0),stud=True); [s.spike((0,11.2,z),(0,h+.9,z2),.7,P.w1 or dk(c,.3)) for z,h,z2 in ((-3.6,14.6,-3.4),(-1.6,16.8,-1.4),(.6,17.4,.8),(2.6,16.2,2.8))]
    elif bk=='crystal': [crystal(s,(x,11.4-i*.2,-3.6+i*1.9),(x*.3,1,.4),3.4,1.15,g if i%2==0 else c3) for i,x in enumerate((0,.7,-.7,.4,0))]
    elif bk=='feather': [s.feather((k*.7,12-i*.3,-4.4+i*1.5),(k*1.5,13.1-i*.25,-1.8+i*1.5),1.5,.4,c3 if (i+k)%2 else (P.w1 or c2),(k*.5,1,-.4),stud=False) for i in range(6) for k in (-1,0,1)]
    elif bk=='flame': [flame(s,(0,11.4-i*.25,-3.8+i*2),1*(1.1-.08*i),P.fl) for i in range(5)]
    elif bk=='plates': [s.blade((.5*sx,11,-4+i*1.5),(1*sx,14.4-abs(i-2.5)*.45,-3.6+i*1.5),2,.4,P.spine or c3,n=(1,0,0),mid=.45,stud=True) for i,sx in enumerate((1,-1,1,-1,1,-1))]
    if P.pat:
        for i in range(4):
            for sx in (1,-1): z=-2.4+i*1.7; s.plate([(2.52*sx,10.9,z),(2.56*sx,10.6,z+1),(2.56*sx,8.3+.3*abs(i-1),z+.8)],.16,g if P.pat=='rune' else c3,n=(sx,0,0))
    RB=[((0,10.6,-5.0),2.9,3.4),((0,9.9,-3.6),4.0,4.6),((0,8.9,-1),4.9,5.7),((0,8.7,2),4.7,5.2),((0,8.9,4.6),3.7,4)]; P.skin and skin(s,P,RB,rows=6,cols=7,size=1.7); [crack(s,P,RB,a,w=.3) for a in ((1,-1,1.7,-1.7) if P.crk else ())]
    q=[(0,8.9,4.3),(0,8.9,7.4),(0,8.9,10.6),(0,9.4,13.6),(0,10.3,16)]; Wd=((3.7,4),(2.8,3),(2,2.2),(1.2,1.4),(.35,.4))
    for j in range(4):
        s.grp('T'+str(j+1),q[j],'T'+str(j) if j else 'Body'); a=V(*q[j])-unit(V(*q[j+1])-V(*q[j]))*.4; s.loft([(tuple(a),*Wd[j]),(q[j+1],*Wd[j+1])],c,ch=.26,belly=c2)
        for t in (.2,.7):
            if bk in(None,'feather','sail'): continue
            m=V(*q[j])+(V(*q[j+1])-V(*q[j]))*t; h=(Wd[j][1]+(Wd[j+1][1]-Wd[j][1])*t)/2; s.spike(m+V(0,h-.2,0),m+V(0,h+1.45-.3*j,.9),1.25-.2*j,(g if g and t>.5 else P.spine or c3),d=1.6-.25*j)
    if P.tail=='fan': [s.feather((0,9.4,13.4),(k*1.3,10.4,18.6-abs(k)*.6),1.5,.4,c3 if k%2 else (P.w1 or c2),(0,1,-.2),stud=False) for k in (-2,-1,0,1,2)]
    for sx,n in LR:
        s.leg('B'+n,(2.2*sx,8.8,2),(2.7*sx,5.2,.4),(2.65*sx,1,.9)); s.grp('LB'+n); s.loft([((1.9*sx,10.2,2.2),1.7,3.3),((2.5*sx,8.4,1.9),2.5,4.4),((2.7*sx,6.2,.9),2.3,3.1),((2.7*sx,4.9,.6),1.8,2.2)],c,ch=.2,hint=(0,0,-1),t=.55)
        s.grp('SB'+n); s.limb([(2.7*sx,5.6,.6),(2.65*sx,2.9,2.3),(2.65*sx,2.2,2.2)],[(1.8,2.2),(1.3,1.45),(1.25,1.35)],d); s.limb([(2.65*sx,3,2.4),(2.65*sx,.6,.9)],[(1.3,1.35),(1.4,1.35)],c); s.grp('FB'+n); s.foot((2.7*sx,0,0),2.5,1.1,2.9,c,claw=P.claw or W_,cl=.95*P.ck)
        k=P.arms; E=(2.5*sx,8.9-1.4*k,-4); Hd=(2.45*sx,8.9-1.9*k,-4.2-1.4*k); s.grp('Arm'+n,(2*sx,8.8,-3.8)); s.limb([(2*sx,8.9,-3.8),E,Hd],[(1.1*k**.5,1.4*k**.5),(.9*k**.5,1*k**.5),(.75*k**.5,.8*k**.5)],d); [s.tooth(V(*Hd)+V(u*.3*k**.5,0,-.2),V(*Hd)+V(u*.55*k**.5,-.9*k*P.ck,-1.1*k*P.ck),.44*k**.5,P.claw or W_,n=(0,1,.3)) for u in ((-1,1) if k<1.3 else (-1,0,1))]
        if P.armf: [s.feather((2.5*sx,8.6-.3*i,-3.9-.3*i),((3.6+.2*i)*sx,7.6-.7*i,-1.4-.7*i),1.1,.3,c3 if i%2 else (P.w1 or c2),(sx,.3,0),stud=False) for i in range(4)]
    if P.head=='rex':
        s.grp('Head',(0,12,-4.8)); l=P.sl
        K_=.78; HP=V(0,11.6,-4.3)
        with s.at(HP*(1-K_)+V(0,.25,-.1),K_):
            s.loft([((0,12.9,-4.4),3.4,3.2),((0,13.9,-5.8),4.6,3.7),((0,13.9,-7.6),4.5,3.3),((0,13.6,-9),3.3*P.hk,2.6),((0,13.5,-10.4-l),2.9*P.hk,2.2),((0,13.3,-11.4-l),2.2*P.hk,1.6)],c,ch=.24,t=.55); s.b((2.5*P.hk,.3,4.2+l),(0,12.55,-8.9-l/2),'8E2238',stud=False)
            for sx in (1,-1):
                for i in range(7): z=-7.9-i*(.48+l*.17); x=(1.9-min(i,2)*.22-(i>4)*.12)*sx*(P.hk if i>1 else 1); L_=(1.5,1.1,1.6,1.15,1.5,1,1.3)[i]; s.tooth((x,12.75-(i>3)*.15,z),(x*1.02,12.75-L_,z+.1),.74,BONE,n=(1,0,0))
                s.evil((1.88*sx,14.35,-8.35),1.7,1.25,g or '*FFC31F',sx,R=rot(0,-44*sx,0),rim=P.rim or BK); s.loft([((.95*sx,15.0,-9.3),.9,.5),((1.65*sx,15.45,-8.3),1.1,.7),((2.1*sx,15.5,-7),1,.7),((2.0*sx,15.2,-5.8),.5,.4)],c3,ch=.25,t=.35); s.cb((.75,.5,.9),(.85*sx*P.hk,14.65,-10.4-l),c3,(.2,.2,.2),stud=False)
                if P.crest=='double': s.plate([(.9*sx,15,-10.4),(1.5*sx,17.6,-8.8),(1.5*sx,17.8,-7),(1*sx,15.4,-6)],.35,P.spine or c3,n=(sx,.2,0),stud=True)
                if P.crest=='brow': s.spike((1.5*sx,15.2,-7.6),(2.6*sx,17.6,-7.9),1.3,P.horn or c3)
            if P.crest=='nose': s.spike((0,14.6,-10.4-l*.6),(0,17.2,-10-l*.6),1.3,P.horn or BONE,d=1.6)
            for k in (-.55,0,.55): s.tooth((k,12.6,-11.3-l),(k,11.5,-11.2-l),.55,BONE)
            if bk and bk!='feather': [s.spike((0,15.5-i*.35,-6.6+i*1.1),(0,16.9-i*.4,-5.6+i*1.2),1.2,(g if g and i==1 else P.spine or c3),d=1.5) for i in range(3)]
            s.grp('Jaw',(0,12,-5.6),'Head'); s.loft([((0,11.3,-5.2),3.4,1.6),((0,10.8,-7.2),3.5,1.5),((0,9.9,-9.3-l),2.7*P.hk,1.2),((0,9.6,-10.4-l),2*P.hk,.9)],d,ch=.22,belly=c2); s.b((2.3*P.hk,.35,3.8+l),(0,11.1,-8.1-l/2),'F06078',r=(-19,0,0),stud=False)
            for sx in (1,-1):
                for i in range(6): z=-7.75-i*(.48+l*.17); x=(1.9-min(i,2)*.22-(i>4)*.12)*sx*(P.hk if i>1 else 1); s.tooth((x*.86,11.2-i*.3,z),(x*.88,12.1-i*.3,z-.15),.6,BONE,n=(1,0,0))
    else:
        s.grp('Neck',(0,11,-4.6)); nl=P.neck; N1=V(0,11.4+nl*.8,-5.2-nl*.35); s.loft([((0,10.8,-4.3),P.nw*1.3,P.nw*1.4),(tuple(N1),P.nw,P.nw)],c,ch=.25,hint=(0,0,-1)); puthead(s,P,N1)
    deco(s,P,(2.4,11,-1.5),6.2)
# ---------------------------------------------------------------- 거인 / 사람형 (예티, 골렘, 미노타우로스, 기사...)
def H_golem(s,P):
    c,g=P.c,P.glow or '*FFD24A'; s.cb((3.9,3.2,3.4),(0,1.5,-.5),c,(.7,.6,.5)); s.cb((4.3,1.1,1.6),(0,2.55,-1.7),dk(c,.18),(.4,.3,.3)); s.cb((3.3,1.1,1.2),(0,.25,-1.8),lt(c,.1),(.35,.3,.3)); [s.b((.95,.5,.2),(.95*sx,1.6,-2.28),g,r=(0,0,10*sx),stud=False) for sx in (1,-1)]
    s.grp('Jaw',(0,0,-1),'Head'); s.b((2,.4,.5),(0,-.35,-1.9),dk(c,.3),stud=False)
def H_skull(s,P):
    c,g=P.skc or BONE,P.glow or '*FF4A3A'; s.loft([((0,1.6,.9),2.6,2.4),((0,1.9,0),3.9,3.4),((0,1.8,-1.5),3.7,3.1),((0,1.6,-2.2),3,2.5)],c,ch=.25,stud=True); s.cb((2.5,1.1,1),(0,.35,-1.9),c,(.3,.3,.2)); [s.plate([(.35*sx,1.6,-2.3),(.8*sx,1.05,-2.3),(1.5*sx,1.25,-2.25),(1.6*sx,2.05,-2.2),(.7*sx,2.15,-2.32)],.2,BK) for sx in (1,-1)]; [s.cb((.55,.55,.2),(.95*sx,1.6,-2.42),g,(.15,.15,0),stud=False) for sx in (1,-1)]; s.plate([(-.3,.7,-2.42),(.3,.7,-2.42),(0,1.25,-2.42)],.2,BK); [s.b((.34,.6,.25),(k*.42,-.1,-2.3),'FFFDF2',stud=False) for k in (-2,-1,0,1,2)]
    s.grp('Jaw',(0,0,-.9),'Head'); s.cb((2.3,.8,1.5),(0,-.75,-1.6),dk(c,.08),(.35,.3,.3)); [s.b((.34,.45,.25),(k*.42,-.35,-2.3),'FFFDF2',stud=False) for k in (-2,-1,0,1,2)]
def H_pump(s,P):
    c,g=P.pk or 'F07A1E',P.glow or '*FFE04A'; 
    for i in range(8): a=i*math.pi/4; s.cb((2.3,3.6,1.9),(math.sin(a)*1.35,1.5,-.4+math.cos(a)*1.35),c if i%2 else dk(c,.1),(.6,.7,.4),r=(0,math.degrees(a),0))
    s.limb([(0,3.1,-.4),(.1,4,-.3),(.7,4.7,-.1)],[(.9,.9),(.7,.7),(.5,.5)],'4E8A2E',stud=False); [s.plate([(.35*sx,1.9,-2.75),(1.55*sx,1.95,-2.6),(1.3*sx,2.75,-2.6)],.25,g) for sx in (1,-1)]; s.plate([(-.3,1.3,-2.85),(.3,1.3,-2.85),(0,1.75,-2.85)],.25,g)
    s.plate([(-1.5,1,-2.72),(-.9,.65,-2.8),(-.5,.95,-2.85),(0,.6,-2.85),(.5,.95,-2.85),(.9,.65,-2.8),(1.5,1,-2.72),(.9,.05,-2.75),(0,-.15,-2.8),(-.9,.05,-2.75)],.25,g); s.grp('Jaw',(0,0,-1),'Head'); s.b((.1,.1,.1),(0,.3,-1),c,stud=False)
def H_helm(s,P):
    c,t,g=P.c,P.trim or GOLD,P.glow or '*7CF4FF'; s.loft([((0,-.2,-.5),2.4,2.6),((0,1.1,-.6),3.3,3.5),((0,2.4,-.5),3.2,3.3),((0,3.3,-.3),1.9,2)],c,ch=.26,hint=(0,0,-1)); s.b((2.7,.55,.3),(0,1.55,-2.4),BK,stud=False); [s.b((.85,.3,.2),(.7*sx,1.55,-2.55),g,r=(0,0,10*sx),stud=False) for sx in (1,-1)]; s.plate([(0,3.4,-1.9),(.45,2,-2.6),(.3,-.3,-2.35),(-.3,-.3,-2.35),(-.45,2,-2.6)],.3,t); [s.feather((0,3.2,-.9+.5*i),(0,5-.35*i,1.2+.7*i),1,.5,P.plume or c,(1,0,0),stud=False) for i in range(3)]
    s.grp('Jaw',(0,0,-1),'Head'); s.b((1.6,.3,.3),(0,-.3,-2),t,stud=False)
def H_ape(s,P):
    c,c2,c3=P.c,P.c2,P.c3; s.loft([((0,1.4,.9),2.7,2.9),((0,1.8,-.2),3.9,3.8),((0,1.6,-1.7),3.7,3.3)],c,ch=.22); s.loft([((0,3.1,.9),1.7,1.4),((0,3.7,-.2),1.6,1.4),((0,3.3,-1.3),1.3,.9)],c,ch=.25); s.cb((3.1,1.5,.5),(0,2.0,-1.95),c2,(.5,.3,.1)); s.loft([((0,.75,-1.5),3,2),((0,.65,-2.75),2.6,1.75)],c2,ch=.26); s.loft([((-1.9,2.6,-1.7),.9,.7),((-.9,2.9,-2),1,.85),((0,2.7,-2),.9,.7),((.9,2.9,-2),1,.85),((1.9,2.6,-1.7),.9,.7)],dk(c,.15),ch=.25,t=.35); [s.b((.32,.3,.12),(.3*sx,1.2,-2.85),BK,stud=False) for sx in (1,-1)]
    for sx in (1,-1):
        if P.eye=='cute': s.bigeye((.85*sx,2.05,-2.28),.95,.95,iris=P.iris,sx=sx)
        else: s.b((1.05,.75,.14),(.85*sx,2.1,-2.2),BK,stud=False); s.b((.62,.5,.16),(.82*sx,2.05,-2.25),P.glow or '*FFC247',stud=False); s.b((.24,.34,.2),(.76*sx,2.03,-2.28),BK,stud=False)
        s.tuft((1.6*sx,1,-1),(.5*sx,-1,0),1.5,1.3,c)
    s.grp('Jaw',(0,.4,-1.3),'Head'); s.b((2.2,.5,.3),(0,.05,-2.5),BK,stud=False); s.loft([((0,-.2,-1.4),2.6,.7),((0,-.25,-2.75),2.3,.65)],c2,ch=.25); P.fang and [s.spike((.75*sx,-.05,-2.8),(.78*sx,.95,-2.9),.45,BONE) for sx in (1,-1)]
HEADS.update(golem=H_golem,skull=H_skull,pump=H_pump,helm=H_helm,ape=H_ape)
def weapon(s,P,o):
    """오른손 무기. o = 손 위치"""
    w=P.weap; o=V(*o); t,g=P.trim or GOLD,P.glow or '*FFD24A'; m=P.metal or 'DCE2F0'; d=unit(V(0,1,-.28)); at=lambda u:o+d*u
    if w in('axe','scythe','hammer','spear','staff','trident'):
        s.limb([tuple(at(-4.2)),tuple(at(5.6))],[(.55,.55),(.5,.5)],P.woodc or '5A3A26',stud=False); e=at(5)
        if w=='axe': 
            for k in (1,-1): s.plate([e+V(0,1.1,0),e+V(0,.8,-1.2*k),e+V(0,2.2,-2.7*k),e+V(0,-.1,-3.2*k),e+V(0,-2.1,-2.5*k),e+V(0,-.7,-1.1*k),e+V(0,-1,0)],.5,m,n=(1,0,0)); s.plate([e+V(.0,1.9,-2.5*k),e+V(0,-.1,-3.5*k),e+V(0,-1.9,-2.4*k),e+V(0,-.1,-2.8*k)],.3,g,n=(1,0,0))
        elif w=='scythe': s.plate([e+V(0,.5,.5),e+V(0,1.3,-1.4),e+V(0,1,-3.6),e+V(0,-.9,-6),e+V(0,-.2,-3.4),e+V(0,-.1,-1.2),e+V(0,-.7,.3)],.35,m,n=(1,0,0)); s.plate([e+V(0,-.1,-1.4),e+V(0,-.1,-3.4),e+V(0,-1.1,-6.2),e+V(0,-.5,-3.3)],.45,g,n=(1,0,0))
        elif w=='hammer': F=frame(d); s.cb((2.3,2.3,4),e,m,(.5,.5,.5),R=F); s.b((2.45,.5,4.1),e,t,R=F,stud=False); [s.cb((1.2,1.2,.3),e+F@V(0,0,2.05*k),g,(.3,.3,0),R=F,stud=False) for k in (1,-1)]
        elif w=='spear': s.blade(e-d*.4,e+d*4.4,1.7,.45,m,n=(1,0,0),mid=.35,stud=False); s.blade(e,e+d*3.2,.7,.6,g,n=(1,0,0),mid=.35,stud=False)
        elif w=='trident': [s.spike(e+V(0,0,k*1.1)*1,e+d*3.3+V(0,0,k*1.3),.7,t) for k in (-1,0,1)]; s.b((.7,.6,3),e,t,stud=False)
        elif w=='staff': crystal(s,e,d,3.2,1.1,g,n=3); ring(s,e+d*1,1.5,t,n=12,w=.35,t=.35,R=rot(0,90,0))
    elif w in('sword','katana'):
        L_=8.5 if w=='sword' else 7.5; s.limb([tuple(at(-1.3)),tuple(at(.9))],[(.5,.5),(.5,.5)],'3A2A3E',stud=False); s.b((.7,.5,2.5 if w=='sword' else 1.1),at(1),t,R=frame(d),stud=False); F=frame(d,(0,0,-1)); z=F[:,2]
        s.plate([at(1.1)+z*.75,at(1.1)-z*.75,at(L_-1)-z*.7,at(L_)+(0 if w=='sword' else z*.5),at(L_-1)+z*.7],.35,m,n=(1,0,0)); s.plate([at(1.3)+z*.22,at(1.3)-z*.22,at(L_-1.6)-z*.2,at(L_-1.1),at(L_-1.6)+z*.2],.5,g,n=(1,0,0))
def brute(s,P):
    P=grown(P,hs=.76); lk=P.lk if not P.robe else 1; Y=lambda q:(q[0],.9+(q[1]-.9)*((5.2*lk-.9)/4.3) if q[1]>.9 else q[1],q[2])
    c,c2,c3=P.c,P.c2,P.c3; B=P.bulk; g=P.glow; A=P.ak; s.kind='hover' if P.fly else 'walk'; rock=P.rock; ch=.16 if rock else .24
    lc=P.pants or c
    if P.robe:
        s.grp('Body'); 
        for i in range(10): a=i*math.pi/5; X,Z=math.sin(a),-math.cos(a); cc=c if i%2 else dk(c,.16); s.limb([(X*1.4*B,6.2,Z*1.1*B),(X*2*B,3.6,Z*1.7*B),(X*(2.3+.2*(i%3))*B,1.2+(i%3)*.5,Z*2*B+.6)],[(1.25*B,.5),(1.5*B,.5),(1.3*B,.45)],cc,hint=(X,0,Z)); s.blade((X*(2.3+.2*(i%3))*B,1.3+(i%3)*.5,Z*2*B+.6),(X*2.7*B,-.9+(i%3)*.5,Z*2.3*B+1),1.3*B,.4,cc,n=(X,0,Z))
    else:
        for sx,n in LR:
            x=1.35*B; s.leg('B'+n,Y((x*sx,5.2,.1)),Y((x*1.25*sx,3,-.25)),(x*1.22*sx,.9,.25)); s.grp('LB'+n); s.loft([(Y((x*sx,5.5,.1)),2.1*B,2.4*B),(Y((x*1.1*sx,4.3,-.1)),2.15*B,2.3*B),(Y((x*1.24*sx,2.9,-.1)),1.6*B,1.7*B)],lc,ch=ch,hint=(0,0,-1)); s.grp('SB'+n); s.loft([(Y((x*1.24*sx,3.2,-.1)),1.6*B,1.7*B),(Y((x*1.24*sx,2.2,.15)),1.75*B,1.85*B),((x*1.22*sx,.7,.25),1.45*B,1.5*B)],P.shin or c,ch=ch,hint=(0,0,-1))
            if P.greave: s.plate([Y((x*1.24*sx-.8*B,3.1,-1.15*B)),Y((x*1.24*sx,4,-1.3*B)),Y((x*1.24*sx+.8*B,3.1,-1.15*B)),(x*1.24*sx,.9,-.95*B)],.4,P.trim or GOLD)
            s.grp('FB'+n)
            if P.feet=='hoof': s.cb((1.8*B,1,2*B),(x*1.22*sx,.5,0),P.hoof,(.25,.3,.25),bot=False,stud=False)
            else: s.foot((x*1.25*sx,0,-.3),1.9*B,.9,2.6*B,P.sock or c,claw=P.claw,cl=.75*P.ck)
    with s.at((0,5.2*(lk-1),0)): brute_up(s,P,c,c2,c3,B,g,A,rock,ch)
def brute_up(s,P,c,c2,c3,B,g,A,rock,ch):
    hu=P.hunch; hz=lambda yy:-hu*max(0,yy-5)*.42
    TR=[((0,4.9,.1),3.3*B,2.6*B),((0,6.2,hz(6.2)),3.5*B,2.8*B),((0,8.4,hz(8.4)-.25),5.4*B,3.9*B),((0,9.8,hz(9.8)),5.2*B,3.6*B),((0,10.5,hz(10.3)+.3*hu),3*B,2.5*B)]; s.grp('Body'); s.loft(TR,c,ch=.2 if rock else .25,hint=(0,0,-1),t=.55); M0=(s.M,s.k); s.M=(M0[0][0],M0[0][1]+M0[0][0]@V(0,0,hz(8.6))*s.k)
    if P.skin: s.M=M0[0]; skin(s,P,TR,arc=180 if rock else 125,rows=5,cols=9 if rock else 7,size=1.5*B,hint=(0,0,-1) if rock else (0,0,1),flip=True); s.M=(M0[0][0],M0[0][1]+M0[0][0]@V(0,0,hz(8.6))*s.k)
    if P.crk: s.M=M0[0]; [crack(s,P,TR,a,hint=(0,0,-1),w=.26,out=.5 if rock else .2) for a in (.55,-.55,1.3,-1.3)]; s.M=(M0[0][0],M0[0][1]+M0[0][0]@V(0,0,hz(8.6))*s.k)
    if P.chestk=='pec':
        for sx in (1,-1): s.loft([((1.2*B*sx,9.5,-1.75*B),2*B,.8),((1.25*B*sx,8.5,-1.95*B),2.3*B,1),((1.1*B*sx,7.6,-1.65*B),1.8*B,.7)],c2,ch=.25,hint=(0,0,-1)); [s.cb((1.15*B,.85,.5),(.64*B*sx,7-.92*i,-1.45*B+i*.08),lt(c2,.1),(.2,.2,0)) for i in range(2)]
    elif P.chestk=='core': s.cb((2.2,2.2,.6),(0,8.5,-2.1*B),dk(c,.3),(.6,.6,0)); s.dia((0,8.5,-2.45*B),1.4,1.7,.3,g or '*FFD24A'); [s.b((.28,1.9,.2),(k*1.5*B,7.1,-1.72*B),g or '*FFD24A',r=(0,0,24*k),stud=False) for k in (1,-1)]
    elif P.chestk=='plate':
        t=P.trim or GOLD
        for sx in (1,-1): s.plate([(0,6.6,-1.6*B),(1.6*B*sx,7.4,-1.65*B),(2.3*B*sx,9.3,-1.75*B),(1.3*B*sx,10.2,-1.5*B),(0,9.7,-2*B)],.5,t,n=(.1*sx,0,-1)); s.plate([(.2*sx,7.3,-1.95*B),(1.35*B*sx,7.9,-1.95*B),(1.85*B*sx,9.2,-2*B),(1.1*B*sx,9.8,-1.8*B),(.2*sx,9.3,-2.25*B)],.4,c2,n=(.1*sx,0,-1),stud=True)
        s.star((0,8.6,-2.55*B),1.5,2.3,.35,g or t); s.cb((3.6*B,.8,2.9*B),(0,5.3,.05),t,(.3,.25,.3),stud=False)
    elif P.chestk=='rib': [s.b((1.5*B,.4,.4),(.95*B*sx,9.2-i*.85,-1.75*B),BONE,r=(0,0,-14*sx),stud=False) for i in range(4) for sx in (1,-1)]; s.b((.5,3.6,.4),(0,8,-1.8*B),BONE,stud=False)
    elif P.chestk=='fur': [s.tuft((k*1*B,9.5-.9*j,-1.85*B+abs(k)*.3),(k*.3,-1,-.1),1.7,1.3*B,c2 if (j+k)%2 else dk(c2,.08),n=(k*.35,0,-1),t=.4) for j in range(4) for k in (-1,0,1)]
    if P.skirt:
        for i in range(8): a=i*math.pi/4; X,Z=math.sin(a),-math.cos(a); s.feather((X*1.5*B,5.3,Z*1.25*B),(X*2.3*B,2.4,Z*2*B),1.7*B,.4,P.skirt if i%2 else c2,(X,0,Z),trim=P.trim,tip=.3,base=.9,stud=False)
    for sx,n in LR:
        X=2.75*B; E=V(3.9*B*sx,7.0,-.1); Hd=V(4.25*B*sx,3.9,-1.3) if not (P.weap and sx>0) else V(4.1*B,5.4,-3.2); Hd=Hd+V(.35*sx,-1.1,-.4)*hu if not (P.weap and sx>0) else Hd; s.grp('Arm'+n,(X*sx,9.5,0)); AR=[((2.3*B*sx,9.7,0),1.9*A,2.3*A),((3.3*B*sx,9.2,0),2.5*A,2.6*A),(tuple(E),1.8*A,1.9*A)]; s.loft(AR,P.armc or c,ch=ch,hint=(0,0,-1),t=.5); P.skin and skin(s,P,AR,arc=180 if rock else 110,rows=3,cols=6,size=1.25*A,hint=(sx,.3,0),t0=.25); P.crk and crack(s,P,AR,0,hint=(.5*sx,0,-1),w=.24,out=.45 if rock else .2)
        if P.furry: [s.tuft((3.5*B*sx,10-i*.8,.1),(.8*sx,-.8,.1),1.7,1.5,c if i%2 else lt(c,.14),n=(.5*sx,.3,-1),t=.5) for i in range(3)]
        if P.paul: [s.loft([((2.5*B*sx+i*.2*sx,10.6-i*.75,0),2*A,1),((3.9*B*sx+i*.2*sx,10-i*.85,0),2.7*A,1),((4.7*B*sx+i*.1*sx,9-i*.8,0),1.5*A,.5)],P.paul if i%2==0 else (P.trim or GOLD),ch=.25,hint=(0,1,0),stud=i%2==0) for i in range(2)]; s.spike((3.3*B*sx,10.7,0),(4.6*B*sx,12.7,.3),1.2,P.trim or GOLD)
        s.grp('Fore'+n,tuple(E),'Arm'+n); d=Hd-E; FR=[(tuple(E-d*.08),1.75*A,1.8*A),(tuple(E+d*.4),2.3*A*P.fk,2.3*A*P.fk),(tuple(E+d*.9),1.65*A*P.fk,1.7*A*P.fk)]; s.loft(FR,P.forec or c,ch=ch,hint=(0,0,-1),t=.5); P.skin and skin(s,P,FR,arc=180 if rock else 110,rows=3,cols=6,size=1.3*A*P.fk,hint=(sx,0,.3)); P.crk and crack(s,P,FR,0,hint=(.5*sx,0,-1),w=.26,out=.5 if rock else .2)
        if P.furry: [s.tuft(E+d*(.1+.22*i)+V(.9*A*sx,0,0),(.45*sx,-1,.3),1.7,1.4,c if i%2 else lt(c,.14),n=(sx,0,.2)) for i in range(3)]
        if P.cuff: s.cb((2.35*A*P.fk,1,2.35*A*P.fk),E+d*.62,P.cuff,(.35,.2,.35),R=frame(-d),stud=False)
        if P.spikearm: [s.spike(E+d*(.15+.25*i)+V(.9*A*sx,0,.3),E+d*(.0+.25*i)+V(2.5*A*sx,.9,.9),.9,g or P.horn or BONE) for i in range(3)]
        hc=P.handc or P.forec or c; hk=A*P.fk; s.cb((1.7*hk,1.6*hk,1.7*hk),Hd,hc,(.35,.35,.3))
        for k in range(3 if P.claw else 4):
            u=(k-(1 if P.claw else 1.5))*(.56 if P.claw else .42)*hk; p=Hd+V(u,-.55*hk,-.55*hk); s.b((.46*hk,.95*hk,.7*hk),p,lt(hc,.1),stud=False); P.claw and s.spike(p+V(0,-.35*hk,-.1),p+V(u*.2,-1.4*hk*P.ck,-.7*hk*P.ck),.5*hk,P.claw)
        P.weap and sx>0 and weapon(s,P,Hd+V(0,0,-.1))
    s.grp('Body'); bk=P.back
    if bk=='crystal': [crystal(s,(x*B,y_,z_*B),(x*.5,1,.35),l,w_,g or c3) for x,y_,z_,l,w_ in ((0,10,1.1,3.6,1.3),(1.5,10.1,.9,3,1.1),(-1.5,10.1,.9,3,1.1),(2.9,9.9,.4,2.6,1),(-2.9,9.9,.4,2.6,1))]
    elif bk=='spikes': [s.spike((0,10.4-i*1.5,1.1*B+i*.1),(0,11.6-i*1.5,3.1*B),1.3,P.spine or BONE) for i in range(4)]
    elif bk=='fur': [s.tuft((k*1.5*B,10.2-j*1.2,1.5*B),(k*.25,-1,.5),2.3,1.9*B,c if (j+k)%2 else lt(c,.12),n=(k*.3,.3,1),t=.5) for j in range(4) for k in (-1,0,1)]
    elif bk=='flame': [flame(s,(x*B,10,1*B),l,P.fl) for x,l in ((0,1.3),(1.5,.95),(-1.5,.95))]
    elif bk=='cape':
        s.grp('Cape',(0,10.2,1.6*B)); cc=P.capec or c3
        for k in range(-2,3): s.loft([((k*.85*B,10.2,1.6*B),1.1*B,.4),((k*1.15*B,6,2.5*B),1.35*B,.4),((k*1.4*B,1.9+.3*abs(k),3.3*B),1.6*B,.4)],cc if k%2==0 else dk(cc,.18),ch=0,hint=(0,0,-1)); s.blade((k*1.4*B,2+.3*abs(k),3.3*B),(k*1.5*B,.3+.5*abs(k),3.6*B),1.6*B,.4,cc if k%2==0 else dk(cc,.18))
    if P.pat=='rune' and g: s.grp('Body'); [s.b((.25,1.6,.2),(k*1.9*B,8.9-abs(k)*.2,-1.9*B),g,r=(0,0,-20*k),stud=False) for k in (1,-1)]
    if P.tail: tail(s,P,P.tail,(0,5.6,1.2*B),P.tk,body=1.7*B)
    s.M=M0[0]
    if P.neck>1: N1=V(0,10.3+P.neck*.5,-.3-P.neck*.3)
    else: N1=V(0,10.2-1.3*hu,-.4*B+hz(10)-1.1*B*hu)
    s.grp('Neck',(0,10-hu,-.1+hz(9.5))); s.loft([((0,9.9-hu*.9,hz(9.5)),P.nw*1.2,P.nw*1.2),(tuple(N1+V(0,.5,0)),P.nw,P.nw)],P.neckc or c,ch=.25,hint=(0,0,-1))
    if P.heads3: [puthead(s,P,N1+V(sx*2.3*B,-.2 if sx else 0,.2),tag=t) for t,sx in (('',0),('2',1),('3',-1))]
    else: puthead(s,P,N1)
    if P.mane: s.grp('Body'); [s.tuft((math.sin(a)*1.9*B,10.3,-math.cos(a)*1.6*B),(math.sin(a)*.7,-.8,-math.cos(a)*.7),2,1.5,P.mane if i%2 else dk(P.mane,.12),n=(math.sin(a),.4,-math.cos(a))) for i,a in enumerate(np.arange(0,6.2,.7))]
    P.extra and P.extra(s,P,None,0)
    deco(s,P,(1.5*B,9.4,1.2*B),5*B)
# ---------------------------------------------------------------- 물고기 (둥둥 헤엄)
def fish(s,P):
    P=grown(P,L=1.22)
    s.kind='swim'; c,c2,c3,g=P.c,P.c2,P.c3,P.glow; Ln,W,B=P.L,P.W,P.B; y=P.H+B/2; ty=P.typ; f=-Ln*.5
    pr=dict(shark=((0,.3,.34,.04),(.1,.62,.62,.02),(.3,1,1,0),(.55,.86,.86,.03),(.78,.46,.5,.08),(.9,.24,.3,.1)),
     whale=((0,.5,.62,.0),(.08,.86,.9,0),(.35,1,1,0),(.6,.84,.8,.03),(.82,.42,.4,.1),(.92,.24,.22,.12)),
     sperm=((0,.82,.84,.06),(.04,.9,.94,.05),(.4,1,1,0),(.65,.74,.72,.02),(.84,.36,.34,.08),(.93,.2,.2,.1)),
     gold=((0,.34,.34,0),(.12,.72,.66,0),(.38,1,1,0),(.66,.72,.78,.0),(.86,.26,.36,.02),(.92,.2,.3,.02)),
     eel=((0,.5,.5,0),(.08,.86,.8,0),(.25,1,1,0),(.5,.84,.86,0),(.75,.56,.6,0),(.95,.24,.3,0)),
     sword=((0,.36,.4,0),(.1,.66,.7,0),(.32,1,1,.02),(.6,.74,.8,.02),(.84,.34,.36,.05),(.93,.2,.22,.05)),
     puff=((0,.6,.6,0),(.14,.92,.92,0),(.42,1,1,0),(.7,.84,.84,0),(.9,.34,.36,0),(.95,.24,.3,0)))[ty]
    R=[((0,y+d*B,f+t*Ln),w*W,h*B) for t,w,h,d in pr]; k=3 if ty!='eel' else 2
    s.grp('Body'); s.wide=True; s.loft(R[:k+1],P.c,ch=.26,belly=c2)
    s.grp('T1',R[k][0]); s.loft([((0,R[k][0][1],R[k][0][2]-.25),R[k][1],R[k][2]),R[k+1]],c,ch=.26,belly=c2); s.grp('T2',R[k+1][0],'T1'); s.loft([((0,R[k+1][0][1],R[k+1][0][2]-.2),R[k+1][1],R[k+1][2])]+R[k+2:],c,ch=.26,belly=c2); s.wide=False
    s.grp('Body'); P.skin and skin(s,P,R[1:5],arc=100,rows=5,cols=7,size=B*.34,lift=.25); s.grp('Body')
    e=V(*R[-1][0]); q=.5*B*P.fk
    def finp(pts,t,col,n,edge=None): s.plate(pts,t,col,n=n,stud=True); edge and [s.blade(pts[0],p,.5*B*.3,t*1.6,edge,n=n,mid=.5,stud=False) for p in pts[1:-1]]
    if ty in('whale','sperm'): [finp([e+V(0,0,-.5),e+V(1.1*q*sx,.1,.5*q),e+V(2.5*q*sx,.3,2.1*q),e+V(1.1*q*sx,.1,1.7*q),e+V(0,0,1.1*q)],.45,c,(0,1,0)) for sx in (1,-1)]
    elif ty=='gold': [finp([e+V(.1*sx,0,-.5),e+V(.5*sx,1.3*q*u,1*q),e+V(.8*sx,2*q*u,2.8*q),e+V(.6*sx,.7*q*u,2.5*q),e+V(.2*sx,0,1.3*q)],.3,c3 if u>0 else c,(1,0,.2*sx)) for sx in (1,-1) for u in (1,-1)]
    elif ty=='eel': finp([e+V(0,0,-Ln*.2),e+V(0,1.1*q,-.2*Ln),e+V(0,1*q,1*q),e+V(0,0,2.4*q),e+V(0,-1*q,1*q),e+V(0,-.9*q,-.2*Ln)],.3,g or c3,(1,0,0))
    else: finp([e+V(0,0,-.6),e+V(0,1.5*q,.8*q),e+V(0,3*q,2.3*q),e+V(0,1.1*q,1.6*q),e+V(0,0,1.1*q),e+V(0,-1*q,1.5*q),e+V(0,-2.1*q,1.9*q),e+V(0,-1*q,.6*q)],.45,c if not P.tailc else P.tailc,(1,0,0))
    s.grp('Body'); df=P.dors; Z=f+Ln*.34
    if df=='shark': finp([(0,y+B*.42,Z-.1*Ln),(0,y+B*1.12*P.fk,Z+.08*Ln),(0,y+B*1.08*P.fk,Z+.13*Ln),(0,y+B*.42,Z+.15*Ln)],.5,c3 if P.finc else c,(1,0,0))
    elif df=='long': finp([(0,y+B*.42,f+Ln*.16),(0,y+B*.95*P.fk,f+Ln*.24),(0,y+B*1.05*P.fk,f+Ln*.4),(0,y+B*.85*P.fk,f+Ln*.55),(0,y+B*.4,f+Ln*.58)],.3,c3,(1,0,0),g)
    elif df=='spikes': [s.spike((0,y+B*.42,f+Ln*(.16+.09*i)),(0,y+B*(.95-.07*i),f+Ln*(.22+.09*i)),B*.2,g if i%2==0 and g else P.spine or c3,d=B*.3) for i in range(5)]
    elif df=='sail': s.plate([(0,y+B*.42,f+Ln*.14),(0,y+B*1.5,f+Ln*.2),(0,y+B*1.6,f+Ln*.4),(0,y+B*1.1,f+Ln*.56),(0,y+B*.4,f+Ln*.6)],.3,c3,n=(1,0,0),stud=True); [s.spike((0,y+B*.4,f+Ln*z),(0,y+B*h,f+Ln*(z+.03)),B*.1,g or dk(c,.25)) for z,h in ((.16,1.6),(.25,1.75),(.35,1.72),(.45,1.45))]
    for sx,n in LR: o=V(W*.42*sx,y-B*.2,f+Ln*.3); s.grp('Fin'+n,tuple(o)); finp([o+V(-.2*sx,.15,-.1*Ln*.6),o+V(.7*W*sx*P.fk,-.2*B,.06*Ln),o+V(.95*W*sx*P.fk,-.32*B,.18*Ln),o+V(.4*W*sx*P.fk,-.15*B,.13*Ln),o+V(-.2*sx,0,.08*Ln)],.4,c3 if P.finc else c,(0,1,0),g if P.finglow else None)
    # 얼굴
    s.grp('Body'); by=R[1][0][1]; bw=R[1][1]; bh=R[1][2]; zf=f+Ln*(.1 if ty!='sperm' else .04)
    ez=f+Ln*(.2 if ty!='puff' else .1); w,h=(R[2][1]+bw)/2,(R[2][2]+bh)/2
    for sx in (1,-1):
        ex=w/2+.06
        if P.eye=='cute': s.bigeye((ex*sx,by+h*.16,ez),B*.28,B*.32,R=rot(0,-90*sx,0),iris=P.iris,sx=sx,white=P.white)
        else: s.evil((ex*sx,by+h*.18,ez),B*.36,B*.24,g or '*FFD24A',sx,R=rot(0,-86*sx,0),rim=P.rim or BK,tilt=14)
        P.gill and [s.b((.14,h*.34,.16),(ex*1.02*sx,by-h*.06,ez+Ln*(.07+.025*i)),dk(c,.35),r=(12,0,0),stud=False) for i in range(3)]
    if P.jaw: # 크게 벌린 입
        J=P.jaw; mz=f+Ln*.02; yy=by-bh*.3; s.b((bw*.84,.3,Ln*.17),(0,yy-.05,mz+Ln*.06),'8E1F34',stud=False)
        for sx in (1,-1): [s.tooth((bw*(.42-.03*i)*sx,yy+.1,f+Ln*(.17-.035*i)),(bw*(.42-.03*i)*sx,yy-B*.17*J,f+Ln*(.17-.035*i)),B*.11,P.tc or W_,n=(1,0,0)) for i in range(5)]
        [s.tooth((bw*k,yy+.15,f+.15),(bw*k,yy-B*.19*J,f+.1),B*.11,P.tc or W_) for k in (-.18,0,.18)]
        s.grp('Jaw',(0,yy-.2,f+Ln*.24)); s.loft([((0,yy-B*.1*J,f+Ln*.25),bw*.9,B*.26),((0,yy-B*.3*J,f+Ln*.12),bw*.86,B*.2),((0,yy-B*.42*J,f+Ln*.02),bw*.5,B*.13)],c2,ch=.24); s.b((bw*.6,.25,Ln*.15),(0,yy-B*.17*J,f+Ln*.12),'F0607A',r=(-22*J,0,0),stud=False)
        for sx in (1,-1): [s.tooth((bw*(.38-.05*i)*sx,yy-B*(.12+.075*i)*J,f+Ln*(.17-.035*i)),(bw*(.38-.05*i)*sx,yy+B*(.03-.06*i)*J,f+Ln*(.165-.035*i)),B*.1,P.tc or W_,n=(1,0,0)) for i in range(4)]
    elif ty=='puff' or ty=='gold': s.cb((bw*.5,B*.16,.5),(0,by-bh*.14,f-.1),'F08A94',(.12,.08,.1),stud=False)
    elif ty in('whale','sperm'): s.grp('Jaw',(0,by-bh*.4,f+Ln*.3)); s.loft([((0,by-bh*.42,f+Ln*.3),bw*.7,B*.2),((0,by-bh*.52,f+Ln*.1),bw*.66,B*.18),((0,by-bh*.48,f+Ln*.02),bw*.4,B*.12)],c2,ch=.24)
    s.grp('Body')
    if ty=='sword': s.spike((0,by+.1,f+.5),(0,by+.4,f-Ln*.42),B*.24,P.horn or dk(c,.2),d=B*.24)
    if P.hammer: s.cb((W*2.3,B*.26,Ln*.12),(0,by+.1,f+Ln*.02),c,(.3,.2,.3)); [s.bigeye((W*1.16*sx,by+.1,f+Ln*.02),B*.22,B*.22,R=rot(0,-90*sx,0),iris=P.iris,sx=sx) for sx in (1,-1)]
    if P.lure: s.grp('Neck',(0,y+B*.45,f+Ln*.2)); q_=curve([(0,y+B*.4,f+Ln*.2),(0,y+B*1.1,f+Ln*.08),(0,y+B*1.15,f-Ln*.1),(0,y+B*.75,f-Ln*.18)],6); [s.b((.3,np.linalg.norm(b-a)*1.2,.3),(a+b)/2,c3,R=frame(b-a),stud=False) for a,b in zip(q_,q_[1:])]; s.cb((B*.24,)*3,q_[-1],g,(.2,.2,.2),stud=False)
    if P.whisk: [s.limb([(bw*.3*sx,by-bh*.2,f+.2),(bw*.9*sx,by-bh*.5,f-.9),(bw*1.3*sx,by-bh*.9,f-.4)],[(.25,.25),(.2,.2),(.14,.14)],P.whisk,stud=False) for sx in (1,-1)]
    if P.quill:
        rng=random.Random(P.seed)
        for i in range(-2,3):
            for j in range(8): a=j*math.pi/4+(i%2)*.39; zz=i*.17; r=math.cos(zz*2.4); d=unit(V(math.sin(a)*r,math.cos(a)*r,zz*1.8)); 
            # (아래에서 배치)
        for i in range(4):
            for j in range(8):
                a=j*math.pi/4+(i%2)*.39; t=.2+.17*i; ww=np.interp(t,[r_[0] for r_ in pr],[r_[1] for r_ in pr]); p=V(math.sin(a)*W*ww*.46,y+math.cos(a)*B*ww*.46,f+t*Ln); d=unit(V(math.sin(a),math.cos(a),(t-.42)*1.6)); s.spike(p,p+d*B*.34*P.quill,B*.15,g if g and (i+j)%2 else c3)
    if P.pat=='stripe': [s.face((W*.5*ww*sx*1.02,y+B*.3*ww,f+Ln*t),(W*.5*ww*sx*1.02,y+B*.3*ww,f+Ln*(t+.05)),(W*.5*ww*sx*1.02,y-B*.18*ww,f+Ln*(t+.04)),(W*.5*ww*sx*1.02,y-B*.18*ww,f+Ln*(t+.015)),P.pc or g or c3,(0,y,f+Ln*t),.2,False) for sx in (1,-1) for t,ww in ((.3,1),(.4,.97),(.5,.9))]
    if P.pat=='spot': [s.cb((.25,B*.14,B*.14),(W*.5*sx*ww,y+B*u,f+Ln*t),P.pc or g or c3,(0,.04,.04),stud=False) for sx in (1,-1) for t,u,ww in ((.28,.2,1.01),(.36,.02,1.02),(.42,.22,.99),(.5,.05,.93),(.33,-.14,1.01))]
    if P.pat=='patch': [s.plate([V(W*.505*sx,y+B*(u+a*.13),f+Ln*(t+b*.05)) for a,b in ((1,-.6),(.9,.7),(0,1.1),(-.9,.5),(-.8,-.6),(.1,-1.1))],.2,P.pc or W_,n=(sx,0,0)) for sx in (1,-1) for t,u in ((.3,.12),(.45,-.04))]
    if P.armorh: s.loft([((0,by+.1,f+Ln*.02),bw*.9,bh*.95),((0,y+.1,f+Ln*.14),W*.98,B*.98),((0,y+.1,f+Ln*.34),W*1.1,B*1.1)],P.armorh,ch=.26); s.loft([((0,y+.1,f+Ln*.33),W*1.06,B*1.06),((0,y+.1,f+Ln*.46),W*1.06,B*1.06)],dk(P.armorh,.14),ch=.26)
    P.extra and P.extra(s,P,None,0)
    if P.hat:
        with s.at((0,y+B*.5-3*B*.2,f+Ln*.24),B*.24): P.hat(s,P)
def ray(s,P):
    s.kind='swim'; c,c2,c3,g=P.c,P.c2,P.c3,P.glow; y=P.H; s.grp('Body'); s.wide=True; s.loft([((0,y,-3.4),2.6,.9),((0,y+.1,-2),4,1.8),((0,y+.1,1),3.6,1.7),((0,y,3.4),1.2,.8)],c,ch=.28,belly=c2); s.wide=False
    for sx,n in LR:
        s.grp('W'+n,(1.6*sx,y,-.4)); A=[(1.5,-2.6),(4.6,-1.9),(8.6,1),(4.4,1.5),(1.5,2.5)]; s.plate([(a*sx,y+.25+a*.03,z) for a,z in A],.5,c,n=(0,1,0),stud=True); s.plate([(a*.94*sx,y-.2+a*.03,z*.9) for a,z in A],.35,c2,n=(0,1,0),stud=True)
        [s.dia((x*sx,y+.6+x*.03,z),.5,1,.16,P.pc or g or c2,n=(0,1,0),up=(0,0,1)) for x,z in ((2.6,-.9),(3.8,-.1),(5.4,.2),(3,.8))]
        s.grp('Body'); s.limb([(1.1*sx,y+.1,-3),(1.5*sx,y-.2,-4.6)],[(.6,.8),(.4,.5)],c,stud=False); s.bigeye((1.75*sx,y+.55,-2.3),.8,.85,R=rot(0,-62*sx,0),iris=P.iris,sx=sx) if P.eye=='cute' else s.evil((1.75*sx,y+.55,-2.3),1.1,.8,g,sx,R=rot(0,-62*sx,0))
    for i in range(4): s.spike((0,y+.9,-1.6+i*1.1),(0,y+2-.15*i,-1+i*1.1),.7,g or c3)
    s.grp('T1',(0,y,3)); s.limb([(0,y,2.8),(0,y+.2,6)],[(.8,.7),(.5,.45)],c); s.grp('T2',(0,y+.2,6),'T1'); s.limb([(0,y+.2,5.8),(0,y+.8,9.6)],[(.48,.45),(.22,.22)],c,stud=False); s.spike((0,y+.6,8.4),(0,y+2,9.6),.5,g or BONE)
# ---------------------------------------------------------------- 벌레 / 게 / 거미 (다리 6~8개)
def bug(s,P):
    c,c2,c3,g=P.c,P.c2,P.c3,P.glow; k=1; H=P.H; W,Ln=P.W,P.L; ty=P.typ; s.kind='hover' if P.fly else 'walk'; B=P.B; y=H+B*.5
    lg=P.legc or c3; n=P.nleg//2; ids={2:('F','B'),3:('F','M','B'),4:('F','M','N','B')}[n]; lw=P.lw; 
    for i,f in enumerate(ids):
        u=(i/(n-1)-.5); z=u*Ln*.62+P.lz; spread=P.spr
        for sx,nm in LR:
            h=(W*.36*sx,y-.1,z); kx=(W*.5+spread*.55)*sx; kz=z+u*spread*.9; K_=(kx,y+P.kup,kz); A=((W*.5+spread)*sx,.25,z+u*spread*1.7); s.leg(f+nm,h,K_,A); s.grp('L'+f+nm); s.limb([h,K_],[(lw*1.1,lw*1.2),(lw,lw)],lg,hint=(0,0,-1)); s.grp('S'+f+nm); s.cb((lw*1.15,)*3,K_,lt(lg,.1),(lw*.25,)*3,stud=False); d=V(*A)-V(*K_); s.limb([K_,tuple(V(*K_)+d*.62)],[(lw*.92,lw*.92),(lw*.66,lw*.66)],lg,hint=(0,0,-1)); s.grp('F'+f+nm); s.spike(tuple(V(*K_)+d*.58),(A[0],0,A[2]),lw*.72,P.claw or dk(lg,.25),d=lw*.72)
    s.grp('Body')
    if ty in('beetle','lady'):
        s.loft([((0,y-.1,-Ln*.34),W*.8,B*.7),((0,y,0),W,B*.8),((0,y-.1,Ln*.42),W*.6,B*.55)],dk(c3,.1),ch=.26); z0=-Ln*.2
        for sx in (1,-1): s.loft([((W*.25*sx,y+B*.16,z0),W*.46,B*.85),((W*.27*sx,y+B*.22,z0+Ln*.25),W*.52,B),((W*.24*sx,y+B*.12,z0+Ln*.55),W*.44,B*.8),((W*.12*sx,y,z0+Ln*.74),W*.2,B*.4)],c,ch=.24)
        s.loft([((0,y+.05,-Ln*.46),W*.62,B*.62),((0,y+.1,-Ln*.18),W*.96,B*.9)],P.thx or c2,ch=.25)
        if P.pat=='spot': [s.cb((W*.17,.22,W*.17),(x*W,y+B*hh,z),P.pc or BK,(W*.05,0,W*.05),r=(0,0,-x*70),stud=False) for x,hh,z in ((.24,.72,-.05*Ln),(-.24,.72,-.05*Ln),(.38,.55,.14*Ln),(-.38,.55,.14*Ln),(.2,.7,.26*Ln),(-.2,.7,.26*Ln))]
        if P.pat=='rune': [s.b((.2,.2,Ln*.5),(x*W,y+B*.73,.08*Ln),g,stud=False) for x in (.16,-.16)]
        N=V(0,y+.05,-Ln*.46)
    elif ty=='bee': 
        s.loft([((0,y+.1,-Ln*.42),W*.5,B*.5),((0,y+.15,-Ln*.25),W*.92,B*.9),((0,y+.15,-Ln*.02),W*.9,B*.9)],c,ch=.26); s.grp('T1',(0,y+.1,0)); R=[((0,y+.1,-.1*Ln+.1),W*.7,B*.7),((0,y+.05,Ln*.12),W*1.02,B*1.02),((0,y-.05,Ln*.3),W*.98,B*.98),((0,y-.2,Ln*.45),W*.64,B*.64),((0,y-.3,Ln*.55),W*.2,B*.2)]; [s.loft([a,b],(c2,c)[i%2],ch=.26) for i,(a,b) in enumerate(zip(R,R[1:]))]; s.spike((0,y-.3,Ln*.53),(0,y-.35,Ln*.72),.5,BK); N=V(0,y+.15,-Ln*.42)
    elif ty in('spider','scorp','ant'):
        s.loft([((0,y,-Ln*.36),W*.7,B*.66),((0,y+.05,-Ln*.1),W,B*.86),((0,y,Ln*.16),W*.72,B*.7)],c,ch=.26)
        if ty=='spider': s.grp('T1',(0,y+.1,Ln*.14)); s.loft([((0,y+.1,Ln*.1),W*.5,B*.5),((0,y+B*.32,Ln*.32),W*1.25,B*1.25),((0,y+B*.3,Ln*.6),W*1.15,B*1.15),((0,y+.1,Ln*.84),W*.4,B*.4)],P.ab or c,ch=.26); [s.dia((0,y+B*(.97-.06*i),Ln*(.38+.13*i)),W*.34,B*.5,.24,g or c2,n=(0,1,.1),up=(0,0,1)) for i in range(3)]; P.back=='spikes' and [s.spike((x*W,y+B*.8,Ln*z),(x*1.6*W,y+B*1.45,Ln*(z+.08)),B*.26,g or c3) for x,z in ((.3,.34),(-.3,.34),(.3,.58),(-.3,.58))]
        elif ty=='ant': s.grp('T1',(0,y+.1,Ln*.14)); s.loft([((0,y+.1,Ln*.1),W*.4,B*.4),((0,y+.2,Ln*.3),W*1.1,B*1.1),((0,y,Ln*.52),W*.9,B*.9),((0,y-.2,Ln*.7),W*.25,B*.25)],c,ch=.26)
        else:
            s.loft([((0,y,Ln*.1),W*.8,B*.72),((0,y,Ln*.4),W*.5,B*.5)],c,ch=.26); q=[V(0,y+.1,Ln*.36),V(0,y+B*.5,Ln*.66),V(0,y+B*1.6,Ln*.78),V(0,y+B*2.6,Ln*.62),V(0,y+B*3,Ln*.32)]; w=(W*.44,W*.42,W*.38,W*.34,W*.3)
            for j in range(4): s.grp('T'+str(j+1),tuple(q[j]),'T'+str(j) if j else 'Body'); s.loft([(tuple(q[j]-unit(q[j+1]-q[j])*.2),w[j],w[j]),(tuple((q[j]+q[j+1])/2),w[j]*1.12,w[j]*1.12),(tuple(q[j+1]),w[j+1]*.9,w[j+1]*.9)],c if j%2==0 else lt(c,.1),ch=.25,hint=(0,0,-1))
            s.grp('T4'); s.cb((W*.42,)*3,q[4],c3,(.25,.25,.25)); s.spike(tuple(q[4]),tuple(q[4]+V(0,-B*.9,-Ln*.22)),W*.26,g or P.claw or BONE)
        N=V(0,y+.05,-Ln*.36)
    elif ty=='mantis':
        s.grp('T1',(0,y,.2)); s.loft([((0,y,-.2),W*.6,B*.6),((0,y+.1,Ln*.25),W,B*.9),((0,y-.1,Ln*.62),W*.5,B*.5)],c2,ch=.26); s.feather((0,y+B*.55,-.1),(0,y+B*.35,Ln*.75),W*.9,.3,c,(0,1,-.1),stud=True); s.grp('Body'); s.loft([((0,y,.3),W*.5,B*.5),((0,y+B*1.1,-Ln*.2),W*.5,B*.5),((0,y+B*1.9,-Ln*.28),W*.4,W*.4)],c,ch=.25,hint=(0,0,-1)); N=V(0,y+B*1.9,-Ln*.3)
        for sx,nm in LR: o=V(W*.25*sx,y+B*1.5,-Ln*.28); e=o+V(W*.55*sx,B*.5,-Ln*.2); q=e+V(.1*sx,-B*1.1,-Ln*.16); s.grp('Arm'+nm,tuple(o)); s.limb([tuple(o),tuple(e)],[(.6,.6),(.75,.75)],c); s.grp('Fore'+nm,tuple(e),'Arm'+nm); s.plate([e+V(0,.35,.2),e+V(0,.3,-.5),q+V(0,-.2,-.5),q+V(0,-1.7,.9),q+V(0,-.1,.3)],.45,g or c3,n=(1,0,0)); [s.tooth(e+(q-e)*u+V(0,0,.1),e+(q-e)*u+V(0,-.2,.9),.35,BONE,n=(1,0,0)) for u in (.25,.5,.75)]
    elif ty=='crab':
        s.loft([((0,y,-Ln*.42),W*.66,B*.6),((0,y+.1,-Ln*.2),W,B),((0,y+.1,Ln*.2),W*.94,B*.95),((0,y,Ln*.42),W*.55,B*.5)],c,ch=.27,belly=c2); [s.spike((x*W,y+B*.5,z*Ln),(x*1.3*W,y+B*.9,z*1.3*Ln),B*.24,g or c3) for x,z in ((.32,-.1),(-.32,-.1),(.3,.2),(-.3,.2),(0,.05))] if P.back=='spikes' else [s.cb((W*.2,.3,W*.18),(x*W,y+B*.58,z*Ln),c3,(.15,0,.15),stud=False) for x,z in ((0,-.12),(.25,.05),(-.25,.05),(0,.2))]
        if P.back=='crystal': [crystal(s,(x*W,y+B*.45,z*Ln),(x,1,z),B*l,B*.28,g or c3) for x,z,l in ((0,.1,1.2),(.26,-.05,.85),(-.26,-.05,.85))]
        N=V(0,y+B*.3,-Ln*.42)
        for sx in (1,-1): s.limb([(W*.17*sx,y+B*.35,-Ln*.36),(W*.2*sx,y+B*1.0,-Ln*.46)],[(.4,.4),(.36,.36)],c,stud=False); s.cb((.95,.95,.95),(W*.2*sx,y+B*1.12,-Ln*.46),W_ if P.eye=='cute' else BK,(.25,.25,.25),stud=False); s.b((.5,.6,.2),(W*.2*sx,y+B*1.12,-Ln*.46-.5),BK if P.eye=='cute' else (g or '*FF5A3A'),stud=False)
        s.b((W*.26,.2,.2),(0,y-.05,-Ln*.46),dk(c,.4),stud=False)
    elif ty=='fly':  # 나비/나방
        s.loft([((0,y+.1,-Ln*.3),W*.5,W*.5),((0,y,0),W*.7,W*.7),((0,y-.3,Ln*.3),W*.5,W*.5),((0,y-.5,Ln*.55),W*.18,W*.18)],c3,ch=.26); N=V(0,y+.1,-Ln*.3)
        for sx,nm in LR:
            s.grp('W'+nm,(W*.25*sx,y+.3,-.2)); w=P.ws
            up=[(0,.2),(1.2,2.8),(3.9,5.2),(5.6,4.9),(5.2,2.3),(2.9,.2)]; lo=[(.1,0),(2.9,.1),(4.5,-1.4),(3.8,-3.4),(1.9,-3.6),(.5,-1.5)]
            for pts,cc,z in ((up,c,0),(lo,P.w2 or c,.25)):
                C=np.mean(pts,0); f=lambda q,kk,zz:V((C[0]+(q[0]-C[0])*kk)*w*sx,y+.3+(C[1]+(q[1]-C[1])*kk)*w,z+zz); s.plate([f(q,1,0) for q in pts],.3,c3,n=(0,0,-1)); s.plate([f(q,.82,0) for q in pts],.45,cc,n=(0,0,-1),stud=True); s.plate([f(q,.42,0) for q in pts],.6,g or c2,n=(0,0,-1))
    # 머리
    if ty!='crab':
        hk=P.hs; s.grp('Head',tuple(N))
        with s.at(N,hk):
            s.cb((2.6,2.2,2),(0,.1,-.8),P.hc or (c3 if ty in('lady','beetle') else c),(.6,.55,.4)); 
            for sx in (1,-1):
                if P.eye=='cute': s.bigeye((.78*sx,.35,-1.82),1.05,1.2,R=rot(0,-14*sx,0),iris=P.iris,sx=sx,white=True)
                elif ty=='spider': s.cb((.62,.7,.25),(.5*sx,.35,-1.82),g or '*FF4A3A',(.15,.15,0),stud=False); s.cb((.42,.45,.25),(1.0*sx,.7,-1.68),g or '*FF4A3A',(.1,.1,0),stud=False); s.cb((.3,.3,.25),(.38*sx,.92,-1.72),g or '*FF4A3A',(.08,.08,0),stud=False)
                else: s.evil((.75*sx,.4,-1.82),1.3,.9,g or '*FFD24A',sx,R=rot(0,-14*sx,0))
                if ty in('spider','ant','beetle','mantis','scorp') and P.fangs: s.spike((.5*sx,-.55,-1.5),(.25*sx,-1.35,-2.3),.5,P.claw or BONE)
                if P.ant: s.limb([(.5*sx,1,-1),(.9*sx,2.4,-1.6),(1.5*sx,3,-2.4)],[(.26,.26),(.22,.22),(.18,.18)],c3,stud=False); s.cb((.5,.5,.5),(1.5*sx,3.05,-2.5),g or c3,(.14,.14,.14),stud=False)
                if P.mand: q=[(.7*sx,.2,-1.4),(2*sx,.9,-3),(1.9*sx,1.4,-5),(.7*sx,1.6,-6.2)]; s.limb(q[:3],[(.8,.7),(.7,.6),(.5,.5)],P.horn or c3); s.spike(q[2],q[3],.5,P.horn or c3); s.spike((1.9*sx,1.2,-3.9),(.9*sx,1.3,-4.4),.5,P.horn or c3)
            if P.bhorn: q=[(0,.9,-1.2),(0,2.4,-3.2),(0,4.6,-4.6)]; s.limb(q,[(1,1),(.8,.8),(.6,.6)],P.horn or c3); [s.spike(q[2],(1.3*k_,6,-5.4),.6,P.horn or c3) for k_ in (1,-1)]; s.spike((0,.9,.2),(0,2.8,-2.2),.7,P.horn or c3)
    if P.pinch:
        pk=P.pinch
        for sx,nm in LR:
            o=V(W*.36*sx,y,-Ln*.34); e=o+V(1.5*pk*sx,.5,-.7*pk); h=e+V(-.1*sx,.3,-1.5*pk); s.grp('Arm'+nm,tuple(o)); s.limb([tuple(o),tuple(e)],[(.75*pk,.75*pk),(.85*pk,.85*pk)],lg); s.grp('Fore'+nm,tuple(e),'Arm'+nm); cc=P.pinc or c; s.loft([(tuple(e),.9*pk,.9*pk),(tuple(h),1.75*pk,1.5*pk),(tuple(h+V(0,0,-1*pk)),1.5*pk,1.3*pk)],cc,ch=.25)
            for a_,b_ in ((.5,-.2),(-.45,.25)): t_=h+V(a_*pk*sx,.0,-1*pk); m_=t_+V(a_*1.1*pk*sx,.05,-1*pk); s.limb([tuple(t_),tuple(m_)],[(.7*pk,.95*pk),(.55*pk,.75*pk)],cc); s.spike(tuple(m_),tuple(m_+V(-a_*1.5*pk*sx,0,-1.2*pk)),.6*pk,g or P.claw or lt(cc,.3))
    if P.bw: # 투명 대신 밝은 벌레 날개
        for sx,nm in LR: s.grp('W'+nm,(W*.25*sx,y+B*.5,-Ln*.12)); o=V(W*.25*sx,y+B*.5,-Ln*.12); [s.feather(o,o+V(a*sx,b_,z)*P.ws,1.5*P.ws,.18,P.bw,(0,1,-.6),trim=P.bwt,stud=False,tip=.35) for a,b_,z in ((3.6,2.2,1.2),(2.9,1,2.6))]
    P.extra and P.extra(s,P,None,0)
# ---------------------------------------------------------------- 뱀
def snake(s,P):
    P=grown(P,hs=.82,neck=1.12,L=1.15)
    s.kind='slither'; c,c2,c3,g=P.c,P.c2,P.c3,P.glow; w=P.W; n=5; k=P.L/5
    q=curve([(0,w*.5,-1.6*w*.5),(1.5*k,w*.5,1.6*k),(-1.5*k,w*.5,3.6*k),(1.1*k,w*.45,5.6*k),(0,w*.35,7.8*k)],15); W=[w*(1.05-.055*i) for i in range(16)]
    for j in range(5):
        a=q[j*3:j*3+4]; s.grp('T'+str(j+1),tuple(a[0]),'T'+str(j) if j else 'Body'); s.loft([(tuple(a[0]-unit(a[1]-a[0])*w*.14),W[j*3],W[j*3])]+[(tuple(p),W[min(15,j*3+i+1)],W[min(15,j*3+i+1)]) for i,p in enumerate(a[1:])],c,ch=.26,belly=c2)
        for i in range(3): p=(a[i]+a[i+1])/2; h=W[j*3+i]/2; s.dia(p+V(0,h+.02,0),h*1.2,h*1.7,.2,(P.pc or c3) if i%2==0 or not g else g,n=(0,1,0),up=unit(a[i+1]-a[i])); P.back=='spikes' and s.spike(p+V(0,h-.1,0),p+V(0,h*2.1,h*.6),h*.8,g or c3)
    s.grp('T5'); e=q[-1]
    if P.tail=='rattle': [s.cb((w*.42-.05*i,)*3,e+V(0,.1+.3*i,.25+w*.26*i),BONE if i%2 else dk(BONE,.2),(.12,.12,.12),stud=False) for i in range(4)]
    else: s.spike(tuple(e-V(0,0,.1)),tuple(e+V(0,0,w*1.1)),W[15]*.95,g or c)
    N=[V(0,w*.5,-.6*w),V(0,w*1.3,-1.5*w),V(0,w*(1.3+P.neck*.5),-1.15*w),V(0,w*(1.3+P.neck),-1.5*w)]; heads=(('',0),('2',1),('3',-1)) if P.heads3 else (('',0),)
    s.grp('Body'); s.loft([(tuple(q[1]),w,w),(tuple(N[0]),w*1.06,w*1.06),(tuple(N[1]-V(0,.15*w,-.2*w)),w*1.05,w*1.05)],c,ch=.26,belly=c2)
    for tag,sx in heads:
        s.sub(tag); O=V(sx*w*1.25,0,.3*w*abs(sx)); M=lambda i:N[i]+O*((0,.35,1,1.5)[i])+V(0,-.25*w*abs(sx)*(i>1),0); s.grp('Neck',tuple(N[1]-V(0,.3*w,0))); s.loft([(tuple(M(1)-V(0,.25*w,0)),w*1.05,w*1.05),(tuple(M(2)),w*.95,w*.95),(tuple(M(3)),w*.85,w*.85)],c,ch=.25,hint=(0,0,-1))
        for i in range(5): t=i/4; p=M(1)+(M(2)-M(1))*min(1,t*2) if t<.5 else M(2)+(M(3)-M(2))*(t-.5)*2; s.b((w*.64,w*.3,.3),p+V(0,0,-w*.5),c2 if i%2 else dk(c2,.1),stud=False)
        if P.hood:
            for u in (1,-1): p=(M(2)+M(3))/2; s.plate([p+V(0,w*.9,.1),p+V(w*1.1*u*P.hood,w*.55,.2),p+V(w*1.5*u*P.hood,-w*.3,.3),p+V(w*.9*u*P.hood,-w*1.2,.2),p+V(0,-w*1.3,.1)],.5,c,n=(0,0,-1),stud=True); s.plate([p+V(w*.35*u,w*.55,-.2),p+V(w*.95*u*P.hood,w*.3,-.1),p+V(w*1.15*u*P.hood,-w*.3,0),p+V(w*.75*u*P.hood,-w*.9,-.1),p+V(w*.35*u,-w*.95,-.2)],.3,g or c2,n=(0,0,-1))
        s.sub(''); puthead(s,P,M(3)+V(0,-.1*w,0),tag=tag)
    P.extra and P.extra(s,P,None,0); deco(s,P,(w*.5,w*1.3,0),w*2.2)
# ---------------------------------------------------------------- 문어 / 해파리 / 크라켄
def octo(s,P):
    s.kind='hover'; c,c2,c3,g=P.c,P.c2,P.c3,P.glow; y=P.H; W=P.W; jel=P.typ=='jelly'; s.grp('Body')
    if jel: s.loft([((0,y,0),W*1.25,W*1.25),((0,y+W*.3,0),W*1.2,W*1.2),((0,y+W*.68,0),W*.86,W*.86),((0,y+W*.88,0),W*.4,W*.4)],c,ch=.28,hint=(0,0,-1)); [s.cb((W*.3,W*.26,.5),(math.sin(a)*W*.6,y-.05,-math.cos(a)*W*.6),c2,(.15,.15,0),r=(0,-math.degrees(a),0),stud=False) for a in np.arange(0,6.2,math.pi/4)]
    elif P.typ=='squid': s.loft([((0,y,0),W*.7,W*.7),((0,y+W*.5,.1),W*.95,W*.9),((0,y+W*1.3,.3),W*.8,W*.76),((0,y+W*2,.5),W*.15,W*.15)],c,ch=.27,hint=(0,0,-1)); [s.plate([(W*.2*u,y+W*1.9,.5),(W*.85*u,y+W*1.45,.5),(W*.9*u,y+W*1.1,.45),(W*.3*u,y+W*1,.35)],.4,c3,n=(0,0,-1),stud=True) for u in (1,-1)]
    else: s.loft([((0,y-.1,0),W*.72,W*.7),((0,y+W*.3,.05),W*.82,W*.8),((0,y+W*.8,.35),W*1.12,W*1.1),((0,y+W*1.2,.55),W*.9,W*.9),((0,y+W*1.38,.6),W*.45,W*.45)],c,ch=.27,hint=(0,0,-1))
    ey=y+W*(.3 if not jel else .32); ez=-W*(.42 if not jel else .62)
    for sx in (1,-1):
        if P.eye=='cute': s.bigeye((W*.24*sx,ey,ez),W*.25,W*.32,iris=P.iris,sx=sx,white=P.white)
        else: s.evil((W*.25*sx,ey,ez-.1),W*.36,W*.26,g or '*FFD24A',sx)
    if P.back=='spikes': [s.spike((math.sin(a)*W*.3,y+W*1.22,.5-math.cos(a)*W*.3),(math.sin(a)*W*.7,y+W*1.85,.6-math.cos(a)*W*.7),W*.2,g or c3) for a in np.arange(0,6.2,1.05)]
    if P.pat=='spot': [s.cb((W*.16,W*.16,.2),(x*W,y+W*h,-W*.5+z),P.pc or c2,(.1,.1,0),stud=False) for x,h,z in ((0,.95,.28),(.28,1.05,.35),(-.26,.8,.24))]
    n=8; T=P.tl
    for i in range(n):
        a=(i+.5)*2*math.pi/n; X,Z=math.sin(a),-math.cos(a); s.grp('Ten'+str(i+1),(X*W*.26,y+.1,Z*W*.26))
        if jel: q=[V(X*W*.4,y,Z*W*.4),V(X*W*.5,y-T*.35,Z*W*.5),V(X*W*.42,y-T*.7,Z*W*.42),V(X*W*.55,y-T,Z*W*.55)]; w=(W*.16,W*.15,W*.12,W*.05)
        else: q=curve([V(X*W*.25,y+.2,Z*W*.25),V(X*(W*.5+T*.3),y-T*.12,Z*(W*.5+T*.3)),V(X*(W*.5+T*.62),y-T*.5,Z*(W*.5+T*.62)),V(X*(W*.5+T*.9),y-T*.42,Z*(W*.5+T*.9)),V(X*(W*.5+T*1),y-T*.1,Z*(W*.5+T))],6); w=np.linspace(W*.3,W*.09,7)
        s.loft([(tuple(p),v,v) for p,v in zip(q,w)],c if not jel or i%2 else c2,ch=.25,hint=(X*.3,1,Z*.3) if not jel else (X,0,Z),belly=c2 if not jel else None,stud=not jel)
        if not jel: s.spike(tuple(q[-1]),tuple(q[-1]+V(X*.3,1,Z*.3)*W*.24),w[-1],g or c)
        if g and not jel: [s.cb((w[j]*.5,)*3,(q[j]+q[j+1])/2+V(0,w[j]*.45,0),g,(.05,.05,.05),stud=False) for j in (1,3)]
    s.grp('Body'); P.hat and [None for _ in [0] if s.at]
    if P.hat:
        with s.at((0,y+W*(.84 if jel else 1.34)-3*W*.22,.3),W*.22): P.hat(s,P)
    P.extra and P.extra(s,P,None,0)
# ---------------------------------------------------------------- 달팽이
def snail(s,P):
    s.kind='slither'; c,c2,c3,g=P.c,P.c2,P.c3,P.glow; s.grp('Body'); s.loft([((0,.7,-3),1.6,1.3),((0,.75,-1.5),2.3,1.5),((0,.7,1.5),2.3,1.4)],c,ch=.26); s.grp('T1',(0,.6,1.4)); s.loft([((0,.65,1.2),2.2,1.3),((0,.45,3.2),1.4,.8),((0,.25,4.6),.3,.3)],c,ch=.26)
    s.grp('Body'); q=[(1.9,0,2.5,2.9),(1.35,0,2.3,3.0),(1.0,.5,1.6,2.9)]
    if P.back=='crystal': [crystal(s,(x,1.6,z),(x*.5,1,.25),l,w,g if i%2==0 else c3) for i,(x,z,l,w) in enumerate(((0,.3,5,1.7),(.9,-.3,3.6,1.2),(-.9,.1,3.8,1.2),(.3,1.5,3.4,1.2),(-.3,-1,2.8,1)))]
    else:
        C=V(0,3.5,.5)
        for i,(r,w) in enumerate(((2.35,2.3),(1.6,2.9),(.85,3.4))):
            for j in range(8): a=j*math.pi/4; s.cb((w,r*.95,r*.72),C+V(0,math.cos(a)*r*.62,math.sin(a)*r*.62),(c2,c3)[(i+(j%2 if i==0 else 0))%2] if i<2 else c2,(.3,.2,.1),r=(math.degrees(a),0,0),stud=i==0)
        P.back=='spikes' and [s.spike(C+V(0,math.cos(a)*2,math.sin(a)*2),C+V(0,math.cos(a)*3.7,math.sin(a)*3.7),1,g or BONE) for a in np.radians([-60,-20,20,60,100])]
    s.grp('Neck',(0,1,-2.4)); s.loft([((0,.9,-2.2),1.9,1.5),((0,2,-3.3),1.5,1.4),((0,2.7,-3.6),1.6,1.4)],c,ch=.25,hint=(0,0,-1)); s.grp('Head',(0,2.5,-3.5),'Neck'); s.cb((2,1.5,1.7),(0,3,-3.8),c,(.45,.4,.35))
    for sx in (1,-1): s.limb([(.55*sx,3.5,-3.9),(.85*sx,5,-4.1)],[(.4,.4),(.34,.34)],c,stud=False); s.cb((.95,.95,.95),(.88*sx,5.3,-4.1),W_ if P.eye=='cute' else BK,(.24,.24,.24),stud=False); s.b((.5,.6,.2),(.88*sx,5.3,-4.6),BK if P.eye=='cute' else g,stud=False); s.b((.45,.2,.1),(.62*sx,2.8,-4.68),'F59AA8',stud=False)
    s.b((.7,.14,.1),(0,2.62,-4.68),dk(c,.45),stud=False)
# ---------------------------------------------------------------- 서양 용 (프로스트 드래곤 뼈대에 색과 장식을 바꿔 사용)
_src=inspect.getsource(_m2.__dict__['PETS'][0][2]); _src=_src[_src.index('def _(s):'):]
_src=_src.replace('def _(s):','def _drake(s,P):').replace("c,c2,c3,g='58B2F0','F0FAFF','2A6CB8','*7CF4FF'","c,c2,c3,g=P.c,P.c2,P.c3,P.glow").replace("'D4ECFA'","dk(c2,.1)").replace("'41A8F4'","(P.w2 or c)").replace("rim='10304E'","rim=P.rim or BK").replace('claw=c2','claw=P.claw or BONE')
_ns=dict(_m2.__dict__); exec(_src,_ns)
def drake(s,P):
    _ns['_drake'](s,P); s.M=(I3,V(0,0,0))
    if P.back=='flame': s.grp('Body'); [flame(s,(0,10.8,-1+i*1.8),1.2,P.fl) for i in range(4)]
    deco(s,NS(**{**P.__dict__,'wing':None}),(2.2,10.5,-1),7)
def wyrm(s,P):
    P=grown(P,hs=.84)
    """동양 용: 구불구불 떠다니는 긴 몸 + 갈기 + 수염"""
    s.kind='hover'; c,c2,c3,g=P.c,P.c2,P.c3,P.glow; w=P.W; q=curve([(0,9,-5),(0,5.8,-2),(0,4.6,2),(0,7.2,5.5),(0,9.6,9),(0,8,12.6),(0,5.6,15.6),(0,7,19)],21); W=[w*(1-.028*i) if i<16 else w*(.56-.07*(i-16)) for i in range(22)]; m=P.mane or c3
    def seg(j0,j1,g_,par):
        s.grp(g_,tuple(q[j0]),par) if g_!='Body' else s.grp('Body'); s.loft([(tuple(q[j0]-unit(q[j0+1]-q[j0])*.3),W[j0],W[j0]*1.06)]+[(tuple(q[i]),W[i],W[i]*1.06) for i in range(j0+1,j1+1)],c,ch=.26,belly=c2)
        for i in range(j0,j1): p=(q[i]+q[i+1])/2; d=unit(q[i+1]-q[i]); u=V(0,d[2],-d[1]); u=u if u[1]>0 else -u; s.tuft(p+u*W[i]*.42,u*.9+d*.9,w*.95,w*.5,m if i%2 else (g if P.mg else lt(m,.16) if m[0]!='*' else m),n=(1,0,0),t=.6); s.b((W[i]*.6,np.linalg.norm(q[i+1]-q[i])*.62,.4),p-u*W[i]*.53,c2 if i%2 else dk(c2,.1),R=frame(d,-u),stud=False)
    seg(3,9,'Body',None); seg(9,12,'T1','Body'); seg(12,15,'T2','T1'); seg(15,18,'T3','T2'); seg(18,21,'T4','T3'); e=q[-1]; [s.blade(e-V(0,0,.5),e+V(a,b,z)*w*.5,w*.7,.45,cc,n=(0,1,-.3) if a else (1,0,0),mid=.35,stud=False) for a,b,z,cc in ((0,2.4,3.6,g or m),(1.8,.6,3,m),(-1.8,.6,3,m),(0,-.6,3.8,m))]
    for sx,n in LR:
        for f,i in (('F',4),('B',11)):
            o=q[i]+V(w*.42*sx,-.2*w,0); K_=o+V(w*.75*sx,-w*.7,.3); A=K_+V(.1*sx,-w*.75,-w*.5)
            if f=='B' : s.leg(f+n,tuple(o),tuple(K_),tuple(A)); s.pivots['LB'+n]=(s.pivots['LB'+n][0],'T1')
            else: s.leg(f+n,tuple(o),tuple(K_),tuple(A))
            s.grp('L'+f+n); s.limb([tuple(o),tuple(K_)],[(w*.55,w*.65),(w*.42,w*.45)],c,hint=(0,0,-1)); s.grp('S'+f+n); s.limb([tuple(K_),tuple(A)],[(w*.4,w*.42),(w*.34,w*.36)],c,hint=(0,0,-1)); s.tuft(K_,(.4*sx,.2,1),w*.7,w*.4,m,n=(sx,0,0)); s.grp('F'+f+n); s.cb((w*.5,w*.34,w*.55),A,c,(.15,.1,.15)); [s.tooth(A+V(k*w*.17,0,-w*.2),A+V(k*w*.3,-w*.3,-w*.62),w*.17,P.claw or BONE,n=(0,1,.3)) for k in (-1,0,1)]
    s.grp('Neck',tuple(q[3])); s.loft([(tuple(q[3]+unit(q[3]-q[2])*-.3),W[3],W[3]),(tuple(q[2]),W[2],W[2]),(tuple(q[1]),w*.95,w*.95),(tuple(q[0]),w*.85,w*.85)],c,ch=.26,hint=(0,0,-1)); [s.tuft((q[i]+q[i+1])/2+V(0,.25,.45)*w,(0,.5,1),w*1.15,w*.6,m,n=(1,0,0),t=.6) for i in range(3)]
    N=q[0]+V(0,.3,0); h=NS(**{**P.__dict__,'head':'drg'}); puthead(s,h,N,ht=8)
    k=P.hs; s.grp('Head'); [s.tuft(N+V(math.sin(a)*1.5,1.3+math.cos(a)*1.5,1.0)*k,(math.sin(a),math.cos(a),1.1),2.6*k,1.3*k,m if i%2 else lt(m,.16) if m[0]!='*' else m,n=(0,.4,-1),t=.5) for i,a in enumerate(np.radians([-115,-80,-45,-15,15,45,80,115]))]
    for sx in (1,-1): Q=curve([N+V(.8*sx,.3,-4.6)*k,N+V(2.6*sx,.1,-5.2)*k,N+V(3.8*sx,-1.4,-3.8)*k,N+V(4.4*sx,-1.9,-1.4)*k],6); [s.b((.28*k,np.linalg.norm(b-a)*1.15,.28*k),(a+b)/2,g or GOLD,R=frame(b-a),stud=False) for a,b in zip(Q,Q[1:])]
    if P.pearl: p=q[4]+V(0,-1.9*w,-2.3*w); s.grp('Orb1',tuple(p)); s.cb((w*.9,)*3,p,g,(w*.25,)*3,stud=False); s.cb((w*1.05,w*.5,w*1.05),p,P.trim or GOLD,(w*.3,.1,w*.3),stud=False)
# ---------------------------------------------------------------- 유령 / 슬라임 / 미믹
def ghost(s,P):
    s.kind='hover'; c,c2,c3,g=P.c,P.c2,P.c3,P.glow; s.grp('Body'); s.loft([((0,2.6,.2),3.6,3.2),((0,4.4,0),4.2,3.8),((0,6.2,-.1),3.9,3.6),((0,7.5,0),2.3,2.2)],c,ch=.27,hint=(0,0,-1))
    for i in range(8): a=i*math.pi/4; s.grp('Ten'+str(i+1),(math.sin(a)*1.4,2.9,-math.cos(a)*1.2)); s.blade((math.sin(a)*1.45,3.3,-math.cos(a)*1.25),(math.sin(a)*1.9,.4+.5*(i%2),-math.cos(a)*1.6+.5),1.7,.5,c if i%2 else dk(c,.1),n=(math.sin(a),0,-math.cos(a)),mid=.3,stud=True)
    for sx,n in LR: s.grp('Arm'+n,(1.9*sx,4.9,-.2)); s.limb([(1.8*sx,4.9,-.2),(3*sx,4.4,-1.2),(3.3*sx,5,-2)],[(1.1,1.1),(.95,.95),(.7,.7)],c)
    s.grp('Body'); eyes(s,P,.95,5.6,-2.02,1.05,1.35); s.cb((1.1,.9,.2),(0,4.35,-2.0),BK,(.25,.25,0),stud=False)
    if P.hat:
        with s.at((0,4.3,.1),1): P.hat(s,P)
def slime(s,P):
    c,c2,c3,g=P.c,P.c2,P.c3,P.glow; s.kind='slither'; s.grp('Body'); s.loft([((0,0,0),5,4.8),((0,.9,0),5.2,5),((0,2.6,0),4.5,4.3),((0,4,0),2.9,2.8),((0,4.6,0),1.3,1.3)],c,ch=.28,hint=(0,0,-1)); [s.cb((1.3,.5,1),(math.sin(a)*2.7,.25,-math.cos(a)*2.6),c,(.3,.2,.25)) for a in (.4,1.7,2.6,4.1,5.3)]
    s.cb((1.1,.5,.3),(-1.1,3.5,-1.65),lt(c,.5),(.25,.15,0),stud=False); eyes(s,P,1,2.1,-2.42,1,1.25); s.b((1,.22,.12),(0,1.25,-2.5),BK,stud=False); [s.b((.5,.2,.1),(1.75*sx,1.45,-2.42),'FF9AB4',stud=False) for sx in (1,-1)]
    if P.hat:
        with s.at((0,1.25,.3),1): P.hat(s,P)
# ---------------------------------------------------------------- 기본값과 등록
lib.DEF.update(fly=False,up=False,scale=False,thigh=None,legc=None,web=False,flip=False,heads3=False,dk=1,arms=1,armf=False,bulk=1,lk=1.3,hunch=0,ak=1,fk=1,rock=False,pants=None,robe=False,greave=False,chestk='pec',skirt=None,armc=None,forec=None,handc=None,furry=False,paul=None,spikearm=False,weap=None,metal=None,woodc=None,capec=None,neckc=None,plume=None,skc=None,pk=None,
 typ='shark',dors='shark',finc=False,finglow=False,gill=True,jaw=0,tc=None,hammer=False,lure=False,whisk=None,quill=0,armorh=None,nleg=6,lz=0,spr=2.2,kup=.9,thx=None,ab=None,fangs=True,ant=False,mand=False,bhorn=False,pinch=0,pinc=None,bw=None,bwt=None,ws=1,hood=0,tl=5,mg=False,pearl=False)
D=dict

def pet(name,rar,fam,k=1,**kw):
    if fam is bird: kw={'head':'bird','ears':None,'lw':1,**kw}
    if fam in(brute,rex,snake,octo,bug,wyrm,drake): kw={'ears':None,'tail':None,**kw}
    lib.pet(name,rar,fam,k,**kw)
