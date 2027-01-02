"""두 가지 공식: box = 낮은 등급(큰 상자, 줄 맞은 스터드, 분명한 색) / hulk = 높은 등급(거대한 어깨, 벌린 다리, 낮은 머리)"""
from lib2 import *
import lib, lib2
# ---------------------------------------------------------------- 낮은 등급
def bx(s,size,pos,col,c=.35,r=(0,0,0),stud=True): s.cb(size,pos,col,(c,c,c),r=r,stud=stud)
def eye_(s,x,y,z,w=.95,h=1.25,ring=True,iris=None,sx=1,lid=None):
    if ring: s.b((w+.34,h+.34,.16),(x*sx,y,z+.04),W_,stud=False)
    s.b((w,h,.2),(x*sx,y,z-.02),'10101C',stud=False); iris and s.b((w*.6,h*.42,.22),(x*sx-.0,y-h*.24,z-.04),iris,stud=False); s.b((w*.42,h*.34,.24),(x*sx+.16*w*sx*-1,y+h*.24,z-.05),W_,stud=False)
    lid and s.b((w+.5,.38,.34),(x*sx,y+h*.5+.1,z-.04),lid,r=(0,0,12*sx),stud=False)
def box(s,P):
    c,c2,c3=P.c,P.c2,P.c3; W,B,Ln,H=P.W,P.B,P.L,P.H; y=H+B/2; z0,z1=-Ln/2,Ln/2; lw=P.lw
    s.grp('Body'); bx(s,(W,B,Ln),(0,y,0),c,.4)
    if P.chest: s.cb((W*.66,B*.72,.5),(0,y-.05,z0-.02),c2,(.5,.5,.12)); 
    if P.belly: bx(s,(W*.7,.6,Ln*.8),(0,H+.02,0),c2,.15,stud=False)
    for a in (P.marks or []): a(s,P,y,z0,z1)
    if P.pat=='stripe':
        for i in range(P.npat):
            z=z0+Ln*(.2+.68*i/(P.npat-1)); pc=P.pc or c3; s.b((W*.64,.22,.5),(0,y+B/2+.03,z),pc,stud=False)
            for sx in (1,-1): L_=B*(.62 if i%2 else .46); s.b((.22,L_,.5),((W/2+.03)*sx,y+B/2-.25-L_/2,z),pc,stud=False)
    if P.pat=='patch':
        for (x,yy,z,a,b) in ((1,.12,-.18,.52,.3),(-1,.05,.1,.5,.34),(1,-.1,.3,.44,.2)): s.cb((.24,B*a,Ln*b),((W/2+.03)*x,y+B*yy,Ln*z),P.pc or c3,(.0,.35,0),stud=True)
        s.cb((W*.6,.24,Ln*.32),(0,y+B/2+.03,Ln*.2),P.pc or c3,(.1,0,.1))
    if P.pat=='spot':
        for i in range(P.npat): z=z0+Ln*(.16+.68*i/(P.npat-1)); [s.b((.2,.55,.55),((W/2+.03)*sx,y+B*(.24 if (i+(sx>0))%2 else -.06),z),P.pc or c3,stud=False) for sx in (1,-1)]; s.b((.55,.2,.55),((.22 if i%2 else -.22)*W,y+B/2+.03,z),P.pc or c3,stud=False)
    sock=P.sock or c; x=W/2-lw*.42
    for sx,n in LR:
        for f,z in (('F',z0+lw*.62),('B',z1-lw*.62)):
            s.leg(f+n,(x*sx,H+.2,z),(x*sx,H*.55,z+(.12 if f=='F' else -.15)),(x*sx,.55,z)); s.grp('L'+f+n); bx(s,(lw*(1 if f=='F' else 1.15),H*.62+B*.38,lw*(1.15 if f=='F' else 1.5)),(x*sx+.14*sx,H*.5+(H*.62+B*.38)/2,z),c,.25)
            s.grp('S'+f+n); bx(s,(lw*.92,H*.62,lw*.95),(x*sx+.1*sx,H*.36,z),P.shin or c,.1); P.cuff and [s.b((lw*.98,.26,lw*1.02),(x*sx+.1*sx,H*(.3+.22*i),z),P.cuff,stud=False) for i in (0,1)]
            s.grp('F'+f+n)
            if P.feet=='hoof': s.fr((x*sx+.1*sx,0,z),(lw*1.2,lw*1.25),(lw*.98,lw*1.02),.85,P.hoof,stud=False)
            else: s.fr((x*sx+.1*sx,0,z-.22),(lw*1.3,lw*1.65),(lw*1.1,lw*1.25),.85,sock,off=(0,.1)); [s.b((lw*.24,.42,.3),(x*sx+.1*sx+k*lw*.37,.24,z-.22-lw*.84),P.claw or dk(sock,.45),stud=False) for k in (-1,0,1)]
    P.tail and tail(s,P,P.tail,(0,y+B*.28,z1-.2),P.tk*.95,body=min(W,B)*.9)
    # 머리
    hw,hh,hd=P.hw; N=V(0,y+B*.5-.3,z0+.9); s.grp('Neck',tuple(N)); nl=P.nl
    if nl>.6: bx(s,(hw*.56,nl+1.2,hw*.58),N+V(0,nl/2,-nl*.14),c,.25,r=(-10,0,0))
    o=N+V(0,nl+hh*.5-.55,-hd*.5-.35-nl*.25); s.grp('Head',tuple(N+V(0,nl,-.2-nl*.2)),'Neck')
    with s.at(o): FACES[P.face_](s,P,hw,hh,hd)
    s.grp('Body'); P.extra and P.extra(s,P,None,0)
def earbox(s,P,kind,hw,hh,hd,c,ic):
    for sx,n in LR:
        x=(hw/2-.75)*sx; y=hh/2; s.grp('E'+n,(x,y-.1,.2),'Head')
        if kind=='round': bx(s,(1.9,1.8,.85),(x+.45*sx,y+.35,.3),c,.42); s.cb((1.05,1,.2),(x+.45*sx,y+.32,-.18),ic,(.22,.22,0),stud=False)
        elif kind=='tri': s.fr((x,y-.15,.3),(1.7,.95),(.35,.5),2,c,off=(.28*sx,.1)); s.fr((x,y,-.2),(1,.16),(.2,.12),1.4,ic,off=(.22*sx,.1),stud=False)
        elif kind=='drop': bx(s,(.75,3.1,1.9),((hw/2+.28)*sx,y-1.35,.1),P.c3,.25,r=(0,0,7*sx))
        elif kind=='long': bx(s,(1.15,3.6,.7),(x*.8,y+1.5,.5),c,.3,r=(8,0,-7*sx)); s.b((.6,2.7,.2),(x*.8+.03*sx,y+1.5,.1),ic,r=(8,0,-7*sx),stud=False)
        elif kind=='side': bx(s,(1.9,.95,.6),((hw/2+.7)*sx,y-.55,.3),c,.22,r=(0,0,-14*sx)); s.b((1.2,.5,.16),((hw/2+.75)*sx,y-.58,-.04),ic,r=(0,0,-14*sx),stud=False)
        elif kind=='big': bx(s,(2.9,3,.7),((hw/2+.9)*sx,y-.1,.5),c,.6); s.cb((2,2.1,.2),((hw/2+.9)*sx,y-.15,.1),ic,(.4,.4,0),stud=False)
        elif kind=='ele': bx(s,(3.2,4,.6),((hw/2+1.3)*sx,y-1.5,.9),c,.7,r=(0,-22*sx,0)); s.cb((2.3,3,.2),((hw/2+1.25)*sx,y-1.5,.5),ic,(.5,.5,0),r=(0,-22*sx,0),stud=False)
def f_dog(s,P,hw,hh,hd):
    c,c2=P.c,P.c2; s.fr((0,-hh/2,0),(hw,hd),(hw*.86,hd*.74),hh,c,off=(0,hd*.1)); m=P.muz or c2; mw=hw*.62; bx(s,(mw,hh*.46,1.7),(0,-hh*.2,-hd/2-.6),m,.28); bx(s,(mw*.94,.5,1.5),(0,-hh*.47,-hd/2-.5),dk(m,.12),.1,stud=False); s.b((mw*.5,.24,.9),(0,-hh*.42,-hd/2-1),'F06A80',stud=False); bx(s,(1.15,.85,.6),(0,-hh*.02,-hd/2-1.4),P.nose or '141424',.2,stud=False)
    if P.blaze: s.b((.8,hh*.62,.2),(0,hh*.2,-hd*.43),c2,r=(-8,0,0),stud=False)
    for sx in (1,-1): eye_(s,hw*.29,hh*.17,-hd*.44,.9,1.2,ring=P.ring_,sx=sx,iris=P.iris); s.b((.3,.34,.2),(mw*.36*sx,-hh*.38,-hd/2-1.45),W_,stud=False)
    earbox(s,P,P.ears,hw,hh,hd,c,P.inner or 'F2A0A8')
def f_bear(s,P,hw,hh,hd):
    c=P.c; bx(s,(hw,hh,hd),(0,0,0),c,.4); m=P.muz or P.c2; bx(s,(hw*.56,hh*.42,1.3),(0,-hh*.16,-hd/2-.45),m,.25); s.fr((0,-hh*.03,-hd/2-1.12),(.45,.3),(1.15,.35),.62,P.nose or '141424',stud=False); s.b((.16,.62,.16),(0,-hh*.17,-hd/2-1.1),'141424',stud=False)
    for sx in (1,-1): eye_(s,hw*.3,hh*.12,-hd/2-.02,.85,1.2,ring=False,sx=sx,iris=P.iris); s.b((.5,.5,.3),(hw*.15*sx,-hh*.4,-hd/2-.85),W_,stud=False); P.mask and s.cb((1.6,1.9,.16),(hw*.3*sx,hh*.1,-hd/2+.02),P.c3,(.3,.3,0),stud=False)
    earbox(s,P,P.ears,hw,hh,hd,P.earc or c,P.inner or dk(c,.3))
def f_cat(s,P,hw,hh,hd):
    c,c2=P.c,P.c2; bx(s,(hw,hh,hd),(0,0,0),c,.4)
    for sx in (1,-1): bx(s,(1.15,1,.7),(.56*sx,-hh*.19,-hd/2-.2),W_ if P.muz is None else P.muz,.25,stud=False); eye_(s,hw*.28,hh*.1,-hd/2-.02,.8,.9,ring=False,sx=sx,iris=P.iris,lid=P.brow); bx(s,(.7,hh*.62,hd*.7),((hw/2+.1)*sx,-hh*.12,.2),c2,.2,stud=True); [s.b((1.5,.1,.1),(hw*.46*sx,-hh*.14-.34*i,-hd/2-.5),W_,r=(0,-14*sx,(7-14*i)*sx),stud=False) for i in (0,1)]; P.fang and s.tooth((.55*sx,-hh*.3,-hd/2-.45),(.55*sx,-hh*.3-P.fang,-hd/2-.45),.5)
    s.fr((0,-hh*.1,-hd/2-.5),(.35,.3),(.9,.4),.5,P.nose or 'F07888',stud=False); s.b((1.8,.5,.6),(0,-hh*.4,-hd/2-.1),c2,stud=False)
    if P.brand: [s.b((w_,.34,.2),(0,hh*(.42-.11*i),-hd/2-.03),P.c3,stud=False) for i,w_ in enumerate((1.5,.9))]; [s.b((.2,.34,1.1),((hw/2+.03)*sx,hh*(.2-.22*i),.3),P.c3,stud=False) for i in (0,1) for sx in (1,-1)]
    earbox(s,P,P.ears,hw,hh,hd,c,P.inner or 'F4A0A8')
def f_bird(s,P,hw,hh,hd):
    c=P.hc or P.c; bx(s,(hw,hh,hd),(0,0,0),c,.3); b=P.beak; bt=P.bt
    if P.face: s.cb((hw*.84,hh*.7,.2),(0,-hh*.06,-hd/2-.03),P.face,(.4,.4,0),stud=False)
    if bt=='bill': bx(s,(hw*.68,.62,2),(0,-hh*.14,-hd/2-.8),b,.16,stud=False); s.b((hw*.6,.3,1.5),(0,-hh*.14-.45,-hd/2-.6),dk(b,.2),stud=False)
    elif bt=='hook': s.fr((0,-hh*.06,-hd/2),(1.3,1.2),(.5,.4),1.5,b,r=(-90,0,0),off=(0,-.2),stud=False); s.tooth((0,-hh*.05,-hd/2-1.25),(0,-hh*.05-1.1,-hd/2-1.35),.7,b)
    else: bx(s,(1.5,1.2,1.1),(0,-hh*.08,-hd/2-.4),b,.2,stud=False)
    for sx in (1,-1): eye_(s,hw*.34,hh*.16,-hd/2-.03,.72,1,ring=P.ring_,sx=sx,iris=P.iris,lid=P.brow)
    if P.crest=='comb': s.b((.7,.75,1.9),(0,hh/2+.3,-.2),'E01824',stud=False); s.b((.7,.5,.7),(0,hh/2+.8,-.1),'E01824',stud=False); s.b((.7,.8,.35),(0,-hh*.34,-hd/2-.25),'E01824',stud=False)
    if P.crest=='tuft': [s.fr((x,hh/2-.1,.1),(.6,.5),(.2,.2),1.1-.25*abs(x),P.c3,r=(0,0,-18*x),stud=False) for x in (-.6,0,.6)]
    if P.crest=='horns': [s.fr(((hw/2-.5)*sx,hh/2-.2,0),(1,.9),(.3,.3),1.5,P.c3,off=(.5*sx,0),stud=False) for sx in (1,-1)]
def f_bull(s,P,hw,hh,hd):
    c=P.c; s.fr((0,-hh/2,0),(hw*.82,hd*.9),(hw,hd*.9),hh,c); m=P.muz or P.c2; bx(s,(hw*.84,hh*.44,1.5),(0,-hh*.26,-hd/2-.45),m,.28,stud=False); [s.b((.5,.5,.2),(hw*.2*sx,-hh*.2,-hd/2-1.2),dk(m,.55),stud=False) for sx in (1,-1)]
    for sx in (1,-1): eye_(s,hw*.3,hh*.2,-hd*.45-.03,.72,1.05,ring=False,sx=sx,iris=P.iris)
    if P.blaze: s.b((1.1,hh*.5,.2),(0,hh*.24,-hd*.45-.03),P.blaze,stud=False)
    if P.horns: [s.fr(((hw/2-.55)*sx,hh/2-.1,.2),(.75,.75),(.3,.3),1.5*P.hks,P.horn or BONE,off=(.4*sx,0),stud=False) for sx in (1,-1)]
    earbox(s,P,P.ears,hw,hh,hd,c,P.inner or 'F4A8B0')
def f_pig(s,P,hw,hh,hd):
    c=P.c; bx(s,(hw,hh,hd),(0,0,0),c,.4); bx(s,(hw*.5,hh*.36,.9),(0,-hh*.1,-hd/2-.3),P.c2,.22,stud=False); [s.b((.38,.6,.2),(.42*sx,-hh*.1,-hd/2-.78),dk(P.c2,.5),stud=False) for sx in (1,-1)]; [eye_(s,hw*.31,hh*.16,-hd/2-.02,.72,1.05,ring=False,sx=sx,iris=P.iris) for sx in (1,-1)]
    if P.fang: [s.spike((hw*.3*sx,-hh*.36,-hd/2-.2),(hw*.4*sx,-hh*.02,-hd/2-.6),.55,W_) for sx in (1,-1)]
    earbox(s,P,P.ears,hw,hh,hd,c,P.inner or dk(c,.2))
def f_rod(s,P,hw,hh,hd):
    c,c2=P.c,P.c2; bx(s,(hw,hh,hd),(0,0,0),c,.42); [bx(s,(hw*.4,hh*.38,1),(hw*.24*sx,-hh*.22,-hd/2-.1),c2,.25) for sx in (1,-1)]; s.b((.6,.42,.4),(0,-hh*.08,-hd/2-.6),P.nose or 'F07888',stud=False); s.b((.8,.66,.2),(0,-hh*.38,-hd/2-.56),W_,stud=False); s.b((.06,.66,.22),(0,-hh*.38,-hd/2-.57),'9A96A8',stud=False)
    for sx in (1,-1): P.mask and s.cb((hw*.46,1.35,.16),(hw*.27*sx,hh*.14,-hd/2+.0),P.c3,(.2,.3,0),stud=False); eye_(s,hw*.28,hh*.14,-hd/2-.04,.82,1.1,ring=False,sx=sx,iris=P.iris); [s.b((1.3,.1,.1),(hw*.5*sx,-hh*.12-.32*i,-hd/2-.5),W_,r=(0,-14*sx,(6-12*i)*sx),stud=False) for i in (0,1)]
    earbox(s,P,P.ears,hw,hh,hd,c,P.inner or 'F4A0A8')
FACES=dict(dog=f_dog,bear=f_bear,cat=f_cat,bird=f_bird,bull=f_bull,pig=f_pig,rod=f_rod)
def boxbird(s,P):
    c,c2,c3=P.c,P.c2,P.c3; W,B,Ln,H=P.W,P.B,P.L,P.H; y=H+B/2; s.grp('Body'); bx(s,(W,B,Ln),(0,y,0),c,.35)
    if P.chest: s.cb((W*.74,B*.8,.4),(0,y-.05,-Ln/2-.04),c2,(.4,.4,.08))
    lg=P.legc or P.beak
    for sx,n in LR:
        x=W*.24*sx; s.leg('B'+n,(x,H+.3,.2),(x,H*.55,.35),(x,.4,.2)); s.grp('LB'+n); s.b((.72,H*.6+.4,.72),(x,H*.5+(H*.6+.4)/2,.25),lg,stud=False); s.grp('SB'+n); s.b((.62,H*.6,.62),(x,H*.32,.25),lg,stud=False); s.grp('FB'+n); P.web and bx(s,(1.5,.34,1.9),(x,.18,-.35),lg,.1,stud=False) or [s.b((.38,.36,1.2),(x+k*.46,.18,-.3),lg,stud=False) for k in (-1,0,1)]
        s.grp('Fin'+n,((W/2)*sx,y+B*.28,-Ln*.2)); bx(s,(.6,B*.62,Ln*.72),((W/2+.24)*sx,y+.02,.25),P.w1 or c3,.18); bx(s,(.5,B*.34,Ln*.3),((W/2+.24)*sx,y-.1,Ln*.5+.1),P.w2 or dk(P.w1 or c3,.15),.12)
    s.grp('T1',(0,y+B*.2,Ln/2)); [bx(s,(W*.3,.5,1.7),(k*W*.27,y+B*.3+.25*(k==0),Ln/2+.6),P.w1 or c3,.12,r=(24,-14*k,0)) for k in (-1,0,1)]
    hw,hh,hd=P.hw; nl=P.nl; N=V(0,y+B/2-.2,-Ln*.22); s.grp('Neck',tuple(N)); nl>.3 and bx(s,(hw*.5,nl+.8,hw*.5),N+V(0,nl/2,0),P.hc or c,.15); s.grp('Head',tuple(N+V(0,nl,0)),'Neck')
    with s.at(N+V(0,nl+hh/2-.15,-.15)): FACES['bird'](s,P,hw,hh,hd)
# ---------------------------------------------------------------- 높은 등급 네발 괴수
def h_eyes(s,P,x,y,z,w=1.5,h=1.0,yaw=12,tilt=24):
    """타오르는 눈: 검은 테 + 진한 색 + 밝은 심"""
    g=P.glow or '*FFC22E'; g2=P.glow2 or g
    for sx in (1,-1):
        R=rot(0,-yaw*sx,0); t=math.radians(tilt); X=lambda u,v,q:V(x*sx,y,z)+R@V((u*math.cos(t)-v*math.sin(t))*sx,u*math.sin(t)+v*math.cos(t),q); pl=lambda k,q,col,th:s.plate([X(-w*.55*k,-h*.1*k,q),X(-w*.15*k,-h*.5*k,q),X(w*.45*k,-h*.25*k,q),X(w*.72*k,h*.42*k,q),X(-w*.1*k,h*.36*k,q)],th,col,n=R@V(0,0,-1)); pl(1.42,0,P.rim or '0B0910',.2); pl(1,-.1,g2,.24); pl(.55,-.2,g if g2!=g else '*FFF6D8',.28)
def hh_bull(s,P):
    c=P.c; m=P.muz or P.c2; l=lt(c,.12)
    s.loft([((0,.9,1.2),4.2,4),((0,1.0,-.4),5.2,4.6),((0,.6,-2),4.8,4),((0,-.4,-3.4),3.5,2.6)],c,ch=.24,t=.6); s.plate([(-1.6,2.9,-1.2),(1.6,2.9,-1.2),(.9,.9,-3.3),(0,.4,-3.7),(-.9,.9,-3.3)],.5,l,n=(0,.6,-1),stud=True)
    s.cb((3.9,2.1,1.9),(0,-.9,-3.7),m,(.55,.5,.4)); s.cb((3.2,1.2,1.4),(0,-2.1,-3.3),dk(m,.12),(.4,.35,.3)); [s.cb((.85,.8,.3),(.95*sx,-.65,-4.65),dk(m,.7),(.2,.2,0),stud=False) for sx in (1,-1)]
    if P.ring: [s.b(z,p,GOLD,stud=False) for z,p in (((.34,1.3,.34),(.85,-1.65,-5)),((.34,1.3,.34),(-.85,-1.65,-5)),((2.04,.36,.34),(0,-2.35,-5)))]
    h_eyes(s,P,1.65,1.0,-2.75,1.35,.95,yaw=22); [s.tuft((k*.8,3,-.6),(k*.25,1,-.5),1.9-.3*abs(k),1.3,l if k%2 else c,n=(0,.3,-1),t=.6) for k in (-2,-1,0,1,2)]
    for sx,n in LR: s.grp('E'+n,(2.5*sx,1.5,.1),'Head'); s.loft([((2.3*sx,1.5,.1),1,1),((3.5*sx,1.2,0),1.5,.9),((4.6*sx,.6,.1),.4,.4)],m,ch=.25,hint=(0,0,-1))
    s.grp('Head'); h=P.horn or 'E6D8BC'
    for sx in (1,-1):
        q=[(1.9*sx,2.6,-.2),(3.7*sx,3.3,-.3),(5.0*sx,4.7,-.9),(5.0*sx,6.5,-1.7),(4.4*sx,7.5,-2.1)]; w=(1.9,1.8,1.5,1.15,.8); s.loft([(a,b,b) for a,b in zip(q,w)],h,ch=.26,hint=(0,0,-1),t=.5); e=V(*q[-1]); s.loft([(tuple(e-V(-.05*sx,.1,0)),.86,.86),(tuple(e+V(-.35*sx,.9,-.1)),.8,.8)],P.tipc or 'FF7A14',ch=.26,hint=(0,0,-1),stud=False); s.spike(tuple(e+V(-.35*sx,.8,-.1)),tuple(e+V(.1*sx,2.5,-.3)),.85,P.glow or '*FFC22E')
    s.grp('Jaw',(0,-1.5,-2),'Head'); s.cb((2.6,.7,1.6),(0,-2.9,-2.9),dk(m,.2),(.3,.25,.3),stud=False)
def hh_drag(s,P):
    """용/공룡: 크게 벌린 긴 턱 + 휘어진 큰 뿔"""
    c,c2,c3,g=P.c,P.c2,P.c3,P.glow; l=lt(c,.14); s.loft([((0,1,1.4),3.6,3.6),((0,1.4,-.2),4.9,4),((0,1.3,-2),4.4,3.2),((0,.9,-4),3.1,2.3),((0,.7,-6),2.4,1.8),((0,.5,-7),1.5,1.2)],c,ch=.25,t=.6); s.b((2.2,.3,4.2),(0,-.35,-4.4),P.mouth or '7A1638',stud=False)
    for i,(y,z,w) in enumerate(((2.9,-1.9,2.6),(2.3,-3.5,2),(1.9,-5,1.5))): s.plate([(-w/2,y+.25,z+.9),(w/2,y+.25,z+.9),(w*.32,y-.05,z-.8),(0,y-.1,z-1.4),(-w*.32,y-.05,z-.8)],.45,l,n=(0,1,-.3),stud=True)
    h_eyes(s,P,1.72,1.7,-2.55,1.5,.95,yaw=40)
    for sx in (1,-1):
        s.loft([((.9*sx,2.5,-3.4),.8,.6),((1.8*sx,2.9,-2.2),1.3,.9),((2.5*sx,3,-.6),1,.8)],l,ch=.22,t=.4); s.cb((.6,.5,.8),(.6*sx,1.6,-6.2),dk(c,.4),(.15,.15,.15),stud=False)
        for i in range(5): z=-2.9-i*.88; x=(1.45-.15*i)*sx; L_=(1.7,1.1,1.6,1,1.5)[i]; s.tooth((x,-.1,z),(x*1.03,-.1-L_,z-.05),.8,P.tc or 'F4EBD2',n=(1,0,0))
        for i,(a,b,d_) in enumerate(((2.2,.6,2.6),(2.1,-.7,2.2),(1.9,1.8,2.7))): s.spike((a*sx,b,-.3),((a+1.7)*sx,b+.4*b,-.3+d_),1.25,(g if i==0 and g else l))
        H=P.horn or BONE; q=[(1.3*sx,2.6,.2),(2.7*sx,4.1,1.6),(4.1*sx,5,1.6),(5.1*sx,5.3,-.4),(5,5,-2.2)]; q[4]=(5.0*sx,5,-2.4)
        if P.hk==2: q=[(1.3*sx,2.6,.2),(2.2*sx,4.4,1.9),(2.7*sx,6.6,2.9),(2.5*sx,8.8,2.5),(1.9*sx,10.4,1.3)]
        w=(1.7,1.55,1.25,.9); s.loft([(a,b,b) for a,b in zip(q[:4],w)],H,ch=.26,hint=(0,0,-1),t=.45); s.spike(q[3],q[4],.9,g or lt(H,.3))
    for k in (-.5,.5): s.tooth((k,0,-6.9),(k,-1.3,-6.9),.6,P.tc or 'F4EBD2')
    s.grp('Jaw',(0,-.4,-.8),'Head'); s.loft([((0,-1.3,-.4),3.8,1.7),((0,-2.1,-2.4),3.1,1.3),((0,-3.2,-4.8),2.2,1),((0,-3.8,-6.2),1.3,.7)],dk(c,.15),ch=.24,belly=c2); s.b((1.9,.3,4),(0,-1.75,-3.5),P.tongue_ or 'E0407A',r=(-24,0,0),stud=False)
    for sx in (1,-1): [s.tooth(((1.3-.15*i)*sx,-1.7-i*.42,-2.5-i*.9),((1.32-.15*i)*sx,-.5-i*.42,-2.7-i*.9),.66,P.tc or 'F4EBD2',n=(1,0,0)) for i in range(4)]
    s.grp('Head')
def hh_cat(s,P):
    """사자/호랑이/늑대/곰: 넓은 얼굴 + 벌린 송곳니"""
    c,c2,c3=P.c,P.c2,P.c3; l=lt(c,.12); s.loft([((0,1,1.3),4,3.8),((0,1.2,-.3),5.2,4.6),((0,1,-1.8),4.9,4),((0,.9,-2.5),3.9,3)],c,ch=.25,t=.6); w=P.mw; s.cb((w,1.6,2.1),(0,.1,-3),P.muz or c2,(.45,.45,.35)); s.fr((0,.55,-4.05),(.8,.4),(1.7,.55),.85,P.nose or '141018',stud=False); s.b((w*.8,.3,1.7),(0,-.75,-2.9),'6E1430',stud=False)
    h_eyes(s,P,1.5,1.6,-2.5,1.45,.95,yaw=14); [s.b((1.7,.55,.6),(1.5*sx,2.35,-2.35),P.brow or dk(c,.3),r=(0,0,24*sx),stud=False) for sx in (1,-1)]
    for sx in (1,-1): s.tooth((w*.34*sx,-.6,-3.85),(w*.36*sx,-.6-1.5*(1+P.fang),-3.9),.85,P.tc or 'FAF3E0'); [s.tooth((w*.34*sx*(1-.3*i),-.6,-3.9),(w*.34*sx*(1-.3*i),-1.25,-3.9),.42,P.tc or 'FAF3E0') for i in (1,2)]; [s.tuft((2.3*sx,1.2-i*1.0,-.9+.2*i),(1*sx,-.35-.2*i,.5),2.3-.2*i,1.6,(c2,l,c)[i],n=(.3*sx,0,-1),t=.6) for i in range(3)]
    s.grp('Jaw',(0,-.7,-1),'Head'); s.loft([((0,-1.4,-.8),3.4,1.1),((0,-1.9,-2.6),w*.86,1),((0,-2,-3.6),w*.55,.7)],P.muz or c2,ch=.24); s.b((w*.5,.3,1.7),(0,-1.35,-2.9),'F0607C',r=(-12,0,0),stud=False); [s.tooth((w*.32*sx,-1.5,-3.3),(w*.32*sx,-.5,-3.45),.55,P.tc or 'FAF3E0') for sx in (1,-1)]
    for sx,n in LR:
        s.grp('E'+n,(1.8*sx,3,.2),'Head')
        if P.ears=='round': s.cb((1.9,1.8,.9),(2.2*sx,3.5,.3),c,(.5,.5,0)); s.cb((1.1,1,.2),(2.2*sx,3.45,-.2),P.inner or dk(c,.45),(.28,.28,0),stud=False)
        else: s.spike((1.7*sx,2.8,.2),(2.5*sx,5.9,.8),2.1,c,d=1.1,stud=True); s.blade((1.72*sx,3.1,-.35),(2.35*sx,5.1,.25),1.15,.16,P.inner or dk(c,.45),stud=False)
    s.grp('Head')
    for hh in (P.horns or '').split('+'): hh and horns(s,P,hh,P.hx,P.hy,P.hz,P.hks)
HH=dict(bull=hh_bull,drag=hh_drag,cat=hh_cat)
def hulk(s,P):
    c,c2,c3,g=P.c,P.c2,P.c3,P.glow; l=lt(c,.1); b=P.bulk; rng=random.Random(P.seed); q=P.qk
    R=[((0,5.0,6.2*q),3.2*b,3.2),((0,5.6,4.4*q),4.6*b,4.6),((0,7,1.4*q),5.6*b,5.6),((0,8.3,-1.6*q),7.4*b,7),((0,7.6,-4*q),5.6*b,5.6)]; s.grp('Body'); s.loft(R,c,ch=.25,t=.65,belly=c2)
    s.loft([((0,4.9,-3.7*q),3.4*b,2.4),((0,5.3,-5*q),4.2*b,3),((0,7,-5.3*q),3.6*b,2.2)],c2,ch=.26,hint=(0,0,-1)) if P.chest else None
    if P.skin: skin(s,P,R,rows=P.srow,cols=P.scol,size=2.5*b*P.ssz/.3,t0=.06,t1=.95,flip=True,lift=.6)
    if P.crk: [crack(s,P,R,a,t0=.12,t1=.95,w=.34,out=.3 if not P.skin else .75,n=6) for a in (1.0,-1.0,1.75,-1.75)]
    for sx,n in LR:
        X=3.6*b; f=[((2.9*b*sx,9.6,-2.2*q),3.2,3.8),((X*1.18*sx,8.2,-2.5*q),4.1,4.9),((X*1.34*sx,5.8,-2.7*q),3.5,3.8),((X*1.4*sx,4.4,-2.5*q),2.6,2.8)]; A=(X*1.46*sx,1.7,-3.1*q); s.leg('F'+n,(X*1.0*sx,8.6,-2.3*q),(X*1.38*sx,4.7,-2.4*q),A); s.grp('LF'+n); s.loft(f,c,ch=.25,hint=(0,0,-1),t=.6)
        if P.skin: skin(s,P,f,rows=4,cols=5,size=1.9,arc=95,hint=(sx,.2,-.3),lift=.6)
        P.crk and crack(s,P,f,0,hint=(.5*sx,0,-1),w=.32,out=.3 if not P.skin else .8)
        P.pauld and [s.loft([((2.6*b*sx,11.1-i*1.0,-2.3*q),3,1.2),((4.5*b*sx,10.4-i*1.1,-2.4*q),4.2,1.3),((5.6*b*sx,8.9-i*1.0,-2.4*q),2.6,.6)],P.pauld if i%2==0 else (P.trim or GOLD),ch=.25,hint=(0,1,0),stud=i%2==0) for i in range(2)]
        s.grp('SF'+n); f2=[((X*1.38*sx,5.1,-2.4*q),2.7,2.9),((X*1.45*sx,3.4,-2.7*q),3.2,3.3),((X*1.46*sx,1.5,-3.0*q),2.6,2.7)]; s.loft(f2,P.shin or c,ch=.25,hint=(0,0,-1),t=.6); P.skin and skin(s,P,f2,rows=2,cols=5,size=1.6,arc=95,hint=(sx,0,-.3),lift=.6); P.crk and crack(s,P,f2,0,hint=(.5*sx,0,-1),w=.3,n=3,out=.3 if not P.skin else .7)
        s.grp('FF'+n)
        if P.feet=='hoof': s.fr((A[0],0,A[2]),(4.3,4.5),(3.1,3.3),2.3,P.hoof)
        else:
            s.fr((A[0],0,A[2]-.3),(3.9,4.2),(2.9,3),1.9,P.sock or c,off=(0,.4))
            for k in (-1,0,1): p=V(A[0]+k*1.25,.75,A[2]-2.1); s.cb((1.15,1.3,1.5),p,lt(P.sock or c,.1),(.25,.3,.25),stud=False); s.spike(p+V(0,.1,-.5),p+V(k*.25,-.75,-2.5*P.ck),1.05,P.claw or 'F0E4C8')
        x=2.5*b; hq=[((x*.9*sx,7.1,4.2*q),2.6,4),((x*1.3*sx,5.4,3.6*q),3,4.1),((x*1.42*sx,3.7,3.1*q),2.3,2.6)]; s.leg('B'+n,(x*sx,6.2,4*q),(x*1.42*sx,3.9,3.1*q),(x*1.45*sx,1.3,4.2*q)); s.grp('LB'+n); s.loft(hq,c,ch=.25,hint=(0,0,-1),t=.6); P.crk and crack(s,P,hq,0,hint=(sx,0,-.3),w=.3,n=3)
        s.grp('SB'+n); s.loft([((x*1.42*sx,4.2,3.2*q),2.2,2.5),((x*1.44*sx,2.6,4.4*q),1.9,2),((x*1.45*sx,1.1,4.2*q),1.9,2)],P.shin or c,ch=.25,hint=(0,0,-1)); s.grp('FB'+n)
        if P.feet=='hoof': s.fr((x*1.45*sx,0,4.1*q),(3,3.2),(2.2,2.3),1.6,P.hoof)
        else:
            s.fr((x*1.45*sx,0,3.9*q),(2.8,3.2),(2.1,2.2),1.4,P.sock or c,off=(0,.3)); [s.spike((x*1.45*sx+k*.9,.6,3.9*q-1.3),(x*1.45*sx+k*1.05,.02,3.9*q-2.9),.8,P.claw or 'F0E4C8') for k in (-1,0,1)]
    # 등 가시
    s.grp('Body'); bk=P.back
    for i in range(6):
        t=.94-.15*i; p,n_,d=surf(R,t,0); k=(1.15,1.3,1.2,1.0,.8,.6)[i]
        if bk=='spikes': s.spike(p-n_*.3,p+n_*2.9*k+V(0,0,1.5*k),1.7*k,P.spine or c3,d=2.2*k); i%2==0 and g and s.blade(p-n_*.1,p+n_*2.3*k+V(0,0,1.2*k),.5,1.75*k,g,n=(1,0,0),mid=.4,stud=False)
        elif bk=='fin': s.plate([p+V(0,-.3,-1.2*k),p+V(0,2.2*k,.2),p+V(0,4.2*k,2.3*k),p+V(0,1.8*k,1.9*k),p+V(0,-.3,1.5*k)],.7,P.spine or g or c3,n=(1,0,0),stud=False)
        elif bk=='crystal': [crystal(s,p+V(x_,-.2,0),(x_*.35,1,.35),3.6*k*(1 if x_==0 else .7),1.35*k,g if (i+(x_!=0))%2==0 else P.spine or c3,n=2) for x_ in ((0,) if i%2 else (0,1.8,-1.8))]
        elif bk=='flame': flame(s,p-n_*.2,1.35*k,P.fl)
        elif bk=='ridge': [s.tuft(p+V(x_,0,0),(x_*.3,1,.8),2.4*k,1.6*k,l if (i+x_)%2 else c,n=(x_*.3,.5,-1),t=.7) for x_ in (-1,0,1)]
    if P.tail: P.glow=g; tail(s,P,P.tail,(0,5.4,6.1*q),1.5*P.tk,body=2.7)
    N=V(0,7.6+P.ny,-4.9*q); s.grp('Neck',(0,7.8,-3.6*q)); s.loft([((0,7.9,-3.3*q),5*b,5),(tuple(N+V(0,.9,-.3)),4.2,4.2)],c,ch=.25,t=.6)
    if P.mane: [s.tuft(N+V(math.sin(a)*2.3,1+math.cos(a)*2.3,1.0-.5*j),(math.sin(a),math.cos(a),.55),3.5-.6*j,2.1,(P.mane,dk(P.mane,.18),g if P.mg else lt(P.mane,.12))[(i+j)%3],n=(0,0,-1),t=.6) for j in range(2) for i,a in enumerate(np.arange(0,6.2,.52)+.26*j)]
    hs=((('',0),('2',1),('3',-1)) if P.heads3 else (('',0),))
    for tag,sx in hs:
        s.sub(tag); s.rn=s.rn and {k:v for k,v in s.rn.items() if k!='Neck'}; O=N+V(3.9*sx,-.2*abs(sx),1.2*abs(sx)); s.grp('Head',tuple(O),'Neck')
        with s.at(O+V(0,0,-1.1),P.hs,rot(P.ht,-18*sx,0)): HH[P.head](s,P); s.grp('Head'); P.hat and P.hat(s,P)
        s.sub('')
    P.extra and P.extra(s,P,None,0); deco(s,P,(3*b,10.4,-.6),8)
lib.DEF.update(hw=(4.2,3.8,3.6),nl=0,face_='dog',marks=None,ring_=False,earc=None,glow2=None,mouth=None,tongue_=None,mw=3.1,qk=1,ny=0)
def pet(name,rar,fam,k=1,**kw):
    if fam is box: kw={'W':4,'B':3.6,'L':5.6,'H':2.3,'lw':1.5,'iris':None,**kw}
    if fam is boxbird: kw={'W':4,'B':3.8,'L':4.4,'H':1.7,'hw':(3.4,3,2.9),'face_':'bird','iris':None,'nl':.3,**kw}
    if fam is hulk: kw={'hs':1,'ears':'point','tail':None,'eye':'evil',**kw}
    lib2.pet(name,rar,fam,k,**kw)
