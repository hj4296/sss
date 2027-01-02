from fam2 import *
def bug(s,c,c2,c3,L=4.4,W=3.4,H=2.6,leg=1.5,seg=2,eye='cute',g='*FFC93A',wing=None,wk=1,pat=None,ant='knob',hornt=None,hc=BK,pincer=None,sting=False,legs=6,legc=None,hw=3,hh=2.6,hd=2.3,nose='none',teeth=None,bk=None,shell=None,blade_=None,long=0,armor=None,crest=None,k=1,fuzz=None,mark=None):
    q=lambda *a:tuple(v*k for v in a); legc=legc or c3; yb=leg+H/2
    s.grp('Body'); s.cb(q(W,H,L),q(0,yb,1.4),c,q(W*.24,H*.28,.6)); s.cb(q(W*.72,H*.78,1.8),q(0,yb-.1,-1.4),c3 if pat!='stripe' else c,q(W*.15,H*.2,.2))
    if pat=='stripe': [s.cb(q(W+.14,H+.1,.75),q(0,yb,.2+i*1.5),c3,q(W*.24,H*.28,0)) for i in range(2)]
    elif pat=='spot': s.b(q(.22,.14,L*.9),q(0,yb+H/2+.02,1.5),c3,stud=False); [s.cb(q(1,.16,1),q(sx*W*.2,yb+H/2+.02,.1+i*1.8),c3,(.05,.05,0),stud=False) for sx in (1,-1) for i in (0,1)]; [s.b(q(.14,1,1),q(sx*W/2,yb,1.2),c3,stud=False) for sx in (1,-1)]
    elif pat=='glow': [s.dia(q(0,yb+H/2+.08,-.1+i*1.6),1*k,1.5*k,.2,g,n=(0,1,0),up=(0,0,1)) for i in range(3)]; [s.dia(q(sx*(W/2+.04),yb,.4+i*1.7),.9*k,1.3*k,.16,g,n=(sx,0,0)) for sx in (1,-1) for i in (0,1)]
    elif pat=='seam': s.b(q(.2,.14,L*.92),q(0,yb+H/2+.03,1.5),c3,stud=False)
    if shell: s.fr(q(0,yb+H*.1,1.5),q(W+.3,L+.3),q(W*.6,L*.62),H*.72*k,shell)
    if bk: back(s,bk,(yb+H/2)*k,-.2*k,3.2*k,W*k,c,c2,c3,g,W*k/3.8)
    if long:
        s.grp('Tail',q(0,yb,3.4))
        for i in range(long): s.cb(q(W*(.92-i*.07),H*(.9-i*.06),1.7),q(math.sin(i*.9)*.6,yb-.1,4.3+i*1.6),c if i%2 else c2,q(.5,.5,.2)); [s.b(q(.9,.25,.25),q(math.sin(i*.9)*.6+sx*W*.55,yb-H*.5,4.3+i*1.6),legc,r=(0,0,-30*sx),stud=False) for sx in (1,-1)]
    for i in range(legs//2):
        z=(-1.3+i*(4.2/(legs//2)))*k
        for sx in (1,-1):
            s.grp('LegA' if (i+(sx>0))%2 else 'LegB',q(0,leg,0)); kn=q((W/2+1.5)*sx,leg+1.1,0); s.b((math.hypot(1.7,.9)*k,.42*k,.42*k),((W/2+.75)*sx*k,(leg+.75)*k,z),legc,r=(0,0,30*sx)); a=V((W/2+1.45)*sx*k,(leg+1.2)*k,z); b=V((W/2+2.2)*sx*k,0,z+(i-1)*.3*k); s.fr(b,(.18*k,.18*k),(.45*k,.45*k),np.linalg.norm(a-b),legc,R=frame(a-b),stud=False)
    hy=yb+.35; hz=-2.9; s.grp('Head',q(0,hy-.6,hz+1)); face(s,q(0,hy,hz),hw*k,hh*k,hd*k,c if pat!='spot' else c3,c2,c3,mz=q(1.3,.8,.6),nose=nose,eye=eye,g=g,k=hw/3.6*k,teeth=teeth,my=-.7,eyew=1.05,mark=mark); F=hz-hd/2
    for sx in (1,-1):
        if ant: s.b(q(.22,1.7,.22),q(.75*sx,hy+hh/2+.6,hz-.3),c3,r=(-14,0,-16*sx),stud=False); 
        if ant=='knob': s.b(q(.55,.55,.55),q(1*sx,hy+hh/2+1.5,hz-.55),c2 if c2!=c else c3,stud=False)
        elif ant=='glow': s.b(q(.6,.6,.6),q(1*sx,hy+hh/2+1.5,hz-.55),g)
        if hornt=='stag': s.chain([q(.8*sx,hy-.3,F),q(1.9*sx,hy,F-1.5),q(1.3*sx,hy+.2,F-3)],[.7*k,.55*k],hc,3,tip=.9*k,stud=False); s.spike(q(1.7*sx,hy,F-1.6),q(.8*sx,hy+.1,F-2),.5*k,hc)
        if teeth=='mand': s.chain([q(.6*sx,hy-.8,F),q(1.1*sx,hy-1,F-.7)],[.45*k],hc,1,tip=.9*k,stud=False)
        if pincer:
            s.grp('Arm'+('R' if sx>0 else 'L'),q(W/2*sx,yb,-1.6)); s.b(q(.7,.7,2.2),q((W/2+.9)*sx,yb+.1,-2.6),legc,r=(0,-34*sx,0)); P0=V(*q((W/2+1.6)*sx,yb+.4,-4)); s.cb(q(1.7,1.5,1.8),P0,pincer,q(.35,.35,.2)); s.spike(P0+V(-.45*sx,0,-.7)*k,P0+V(-.3*sx,0,-2.9)*k,.8*k,pincer,d=1*k); s.spike(P0+V(.5*sx,0,-.7)*k,P0+V(.4*sx,0,-2.6)*k,.7*k,dk(pincer,.2),d=.9*k)
        if blade_: s.grp('Arm'+('R' if sx>0 else 'L'),q(W*.4*sx,yb+.3,-2)); s.b(q(.6,2.8,.6),q((W*.4+.6)*sx,yb+1.3,-3),c,r=(-35,0,-10*sx)); s.blade(q((W*.4+.8)*sx,yb+2.9,-3.6),q((W*.4+.9)*sx,yb-1.1,-5.4),1.2*k,.35*k,blade_,n=(sx,0,0),mid=.25,stud=False)
    s.grp('Head')
    if hornt=='rhino': s.chain([q(0,hy+.4,F+.3),q(0,hy+1,F-1.5),q(0,hy+2.6,F-2.6)],[.95*k,.75*k],hc,3,stud=False); [s.spike(q(0,hy+2.5,F-2.6),q(1.3*sx,hy+3.5,F-3),.6*k,hc) for sx in (1,-1)]
    if crest=='crown': crown(s,q(0,hy+hh/2,hz),hw*.6*k,k*.85)
    if sting: s.grp('Tail',q(0,yb,3.4)); Q,_=s.chain([q(0,yb,3.2),q(0,yb+2,5),q(0,yb+4.8,4.6),q(0,yb+6,2.2)],[1.5*k,1.2*k,1*k],c,5,hint=(0,1,0)); s.cb(q(1.3,1.3,1.5),Q[-1],c3,q(.3,.3,.2)); s.spike(Q[-1]+V(0,0,-.5)*k,Q[-1]+V(0,-1.2,-2.2)*k,.8*k,g)
    if wing: wings(s,wing,q(W*.2,yb+H/2-.1,-.3),wk*k,c,c2,c3,g)
def snake(s,c,c2,c3,k=1,hood=None,eye='glow',g='*FFC93A',horn=None,hc=BONE,long=False,mane=None,wing=None,wk=1,pat=True,spk=False,teeth='fang',crest=None,hw=2.9,heads=1,tl=None,bandc=None,tongue=True,legs=False,mz=None):
    q=lambda *a:tuple(v*k for v in a); s.grp('Body'); bc=bandc or c3
    if long:
        s.grp('Tail',q(0,6,4)); Q,r=s.chain([q(0,11,-2),q(3.4,8.6,1),q(2.6,5,4),q(-2.4,3.6,5),q(-4.8,6.2,7),q(-2,9,9.5),q(2.4,9.6,11.5),q(5,7.6,13)],[2.6*k,2.7*k,2.5*k,2.1*k,1.5*k,.8*k],c,16,hint=(0,1,0),col2=dk(c,.06))
        for i in range(15):
            a=(Q[i]+Q[i+1])/2; d=unit(Q[i+1]-Q[i]); u=V(0,1,0)-d*d[1]; u=unit(u) if np.linalg.norm(u)>.2 else V(0,0,1); F=frame(d,(0,1,0))
            s.spike(a+u*r[i]*.4,a+u*r[i]*.5+u*1.3*k+d*.8*k,.9*k,mane or c3,stud=False); s.b((r[i]*.7,np.linalg.norm(Q[i+1]-Q[i])*.9,.4*k),a-u*r[i]*.48,c2,R=F)
        e=Q[-1]; d=unit(Q[-1]-Q[-2]); [s.blade(e-d*.4,e+d*3*k+V(0,j*1.6,0)*k,1.4*k,.4*k,g if j==0 else (mane or c3),n=(0,1,0) if j==0 else (0,0,1),mid=.4,stud=False) for j in (-1,0,1)]
        if legs:
            for p,sx in ((3,1),(8,-1)): a=Q[p]; s.b(q(.9,2,.9),a+V(1.2*sx,-1.4,-.6)*k,c,r=(0,0,24*sx)); [s.spike(a+V((1.5+j*.5)*sx,-2.3,-.9)*k,a+V((1.7+j*.9)*sx,-3.5,-1.6)*k,.5*k,BONE) for j in (-1,0,1)]
        H=V(*q(0,12.6,-3.8)); s.grp('Body'); s.chain([q(0,11,-2),H+V(0,-.6,1)*k],[2.6*k,2.5*k],c,2)
    else:
        Q,r=s.chain([q(3,.9,4),q(4,1,.8),q(1,1.1,-1.6),q(-2.6,1.2,-.4),q(-2.4,1.6,2.8),q(.4,2.4,2.6),q(.6,4.6,1),q(0,7.4,.6)],[1*k,1.7*k,2*k,2.1*k,2.1*k,2*k,1.8*k],c,13,hint=(0,1,0))
        if pat: [s.b((r[i]*1.06,np.linalg.norm(Q[i+1]-Q[i])*.55,r[i]*1.06),(Q[i]+Q[i+1])/2,bc,R=frame(Q[i+1]-Q[i],(0,1,0))) for i in range(1,12,2)]
        s.grp('Tail',q(3,1,4)); s.spike(Q[0]+V(-.2,0,-.3),Q[0]+V(.6,.1,3)*k,1*k,bc)
        if tl=='rattle': [s.b(q(.8-i*.12,.8-i*.12,.45),Q[0]+V(.2+i*.1,.4+i*.5,1+i*.3)*k,BONE,stud=False) for i in range(4)]
        s.grp('Body'); s.b(q(1.3,4,.3),q(0,5.6,-.5),c2,r=(-5,0,0)); H=V(*q(0,8.9,-.9))
        if hood: 
            for sx in (1,-1): s.quad(q(.3*sx,4.6,.5),q(2*sx,5.6,.3),q(3.4*sx,8.6,-.1),q(.3*sx,9.6,.1),.7*k,c); s.quad(q(.3*sx,5.4,.2),q(1.6*sx,6.1,0),q(2.6*sx,8.5,-.4),q(.3*sx,9,-.2),.7*k,hood); s.dia(q(1.6*sx,7.7,-.6),1*k,1.5*k,.3,g)
        if spk: [s.spike((Q[i]+Q[i+1])/2+V(0,r[i]*.4,.2),(Q[i]+Q[i+1])/2+V(0,r[i]*.5,0)+V(0,1.3,1)*k,.9*k,c3) for i in range(5,12)]
    def hd_(H,k2,ry):
        s.M=(rot(0,ry,0),H); w=hw*k*k2; face(s,(0,0,0),w,w*.72,w*.95,c,c2,c3,mz=tuple(v*w for v in (mz or (.72,.42,.62))),mzc=c,nose='croc',eye=eye,g=g,k=w/3.6,horn=horn,hc=hc,teeth=teeth,my=-.25,cb_=(.6,.5,.35),eyew=.95); s.b((w*.62,w*.14,w*.6),(0,-w*.36,-w*.62),c2,stud=False)
        if tongue: s.b((.25*k,.12,w*.55),(0,-w*.26,-w*1.2),'F0304A',stud=False)
        if mane:
            for i in range(7): a=math.radians(-100+i*33); d=V(math.sin(a),math.cos(a),.55); s.blade(V(0,0,w*.35)+d*w*.35,V(0,0,w*.45)+d*w*1.05,w*.42,w*.16,mane if i%2 else g,mid=.35,stud=False)
            [s.chain([(w*.32*sx,-w*.15,-w*.75),(w*.9*sx,-w*.4,-w*1.05),(w*1.35*sx,0,-w*.95)],[.3*k,.25*k],g,3,stud=False) for sx in (1,-1)]
        if crest=='crown': crown(s,(0,w*.34,0),w*.62,k)
        s.M=(np.eye(3),V(0,0,0))
    s.grp('Head',tuple(H+V(0,-.7,.9)*k))
    if heads==1: hd_(H,1,0)
    else:
        for i in range(heads): j=i-(heads-1)/2; P_=H+V(j*3.1,(1.6-abs(j)*1.5),abs(j)*.5-.4)*k; s.chain([q(0,5.4,.8),tuple(V(j*2.6,7.2,.9)*k),tuple(P_+V(0,-.5,.9)*k)],[1.9*k,1.5*k],c,3); hd_(P_,.85,-j*16)
    if wing: wings(s,wing,q(.9,(9 if long else 6),(1 if not long else 0)),wk*k,c,c2,c3,g)
def octo(s,c,c2,c3,k=1,n=8,eye='cute',g='*6AF0FF',tall=1,jelly=False,crest=None,horn=None,hc=BONE,spk=False,pat=None,reach=1,mouth_=None,ship=False,wing=None,wk=1,beard=False,armor=None):
    q=lambda *a:tuple(v*k for v in a); s.grp('Body'); H=4.4*tall; y=3.6
    s.cb(q(4.8,H*.62,4.6),q(0,y+H*.31,.3),c,q(.9,.7,.6)); s.fr(q(0,y+H*.58,.3),q(4.8,4.6),q(3,3.2),H*.45*k,c,off=(0,.5*k)); s.fr(q(0,y-.7,.3),q(3.6,3.4),q(4.8,4.6),.9*k,c2)
    if jelly: s.fr(q(0,y+H*.3,.3),q(6.6,6.4),q(4.4,4.2),1.6*k,c2); [s.dia(q(math.sin(a)*3,y+H*.3+.1,.3-math.cos(a)*2.9),.7*k,1.4*k,.25,g,n=(math.sin(a),0,-math.cos(a))) for a in np.arange(0,6.2,.785)]
    if pat=='spot': [s.cb(q(.9,.9,.16),q(x,yy,-2.02),c3,(.2,.2,0),stud=False) for x,yy in ((-1.5,y+H*.52),(1.7,y+H*.48))]; [s.b(q(.9,.16,.9),q(x,y+H*1.03+.02,z),c3,stud=False) for x,z in ((-.6,.4),(.6,1.4))]
    elif pat=='glow': s.dia(q(0,y+H*.62,-1.95),1*k,1.8*k,.25,g); [s.dia(q(sx*2.43,y+H*.3,z),.8*k,1.5*k,.2,g,n=(sx,0,0)) for sx in (1,-1) for z in (-.9,1)]
    for sx in (1,-1):
        if eye=='cute': s.eye(q(1.25*sx,y+H*.28,-2.05),1.15*k,1.45*k)
        elif eye=='white': s.eye(q(1.25*sx,y+H*.28,-2.05),1.15*k,1.35*k,white=True)
        else: s.glare(q(1.25*sx,y+H*.3,-2.1),1.8*k,1*k,g,sx,lid=dk(c,.35))
    if mouth_=='sharp': s.b(q(2.2,.9,.2),q(0,y+.1,-2.05),BK,stud=False); [s.tooth(q(x*.5,y+.55,-2.15),q(x*.5,y-.05,-2.15),.45*k) for x in (-1.5,-.5,.5,1.5)]
    else: s.b(q(.9,.2,.12),q(0,y+H*.06,-2.05),BK,stud=False)
    if crest=='crown': crown(s,q(0,y+H*1.03,.8),2.4*k,k)
    if horn: horns(s,horn,q(0,y+H*.5,.3),4.8*k,H*.8*k,4.2*k,hc,k*1.1)
    if spk: [s.spike(q(math.sin(a)*1.6,y+H*.95,.8-math.cos(a)*1.2),q(math.sin(a)*2.9,y+H*1.35,.9-math.cos(a)*2),.9*k,g) for a in np.arange(.4,6.4,1.26)]
    for i in range(n):
        a=(i+.5)*2*math.pi/n; d=V(math.sin(a),0,-math.cos(a)); gr=('LegA','LegB')[i%2]; s.grp(gr,q(0,y,.3)); R_=reach*(1+.15*(i%3)); up=(i%2==0 and reach>1.2)
        if jelly: pts=[V(0,y-.3,.3)+d*1.3,V(0,y-1.9,.3)+d*1.7,V(0,y-3.4,.3)+d*1.3]
        elif up: pts=[V(0,y-.2,.3)+d*1.5,V(0,y-2.6,.3)+d*3.4*R_,V(0,y-2,.3)+d*5*R_,V(0,y+1.6,.3)+d*6*R_,V(0,y+4.4,.3)+d*5.2*R_]
        else: pts=[V(0,y-.2,.3)+d*1.5,V(0,y-2.4,.3)+d*2.5*R_,V(0,.5,.3)+d*3.8*R_,V(0,.8,.3)+d*5.2*R_]
        m=7 if up else (4 if not jelly else 4); Q,r=s.chain([tuple(p*k) for p in pts],[1.35*k,1.1*k,.8*k,.5*k] if not jelly else [.6*k,.4*k],c if not jelly else (c2 if i%2 else c),m,hint=tuple(-d),tip=.9*k)
        if not jelly:
            for j in range(m): F=frame(Q[j+1]-Q[j],tuple(-d)); s.b((r[j]*.72,np.linalg.norm(Q[j+1]-Q[j])*.62,.25*k),(Q[j]+Q[j+1])/2+F@V(0,0,(-1 if up else 1)*r[j]*.5),c2,R=F,stud=False)
    if ship:
        s.grp('Orbit',q(0,13,0)); B=V(*q(0,y+H*1.45,.8)); s.fr(B,q(5.5,1.6),q(8,2.8),1.9*k,'8A5A34'); s.b(q(8.1,.4,2.9),B+V(0,1.95*k,0),'6B4426'); s.b(q(.4,6,.4),B+V(0,4.6*k,0),'6B4426',stud=False); s.fr(B+V(0,3*k,-.3*k),q(4.6,.25),q(3.2,.25),3.6*k,'F5EEDC'); s.dia(B+V(0,4.8*k,-.5*k),1.3*k,1.6*k,.2,BK)
    if wing: wings(s,wing,q(1.6,y+H*.5,2.4),wk*k,c,c2,c3,g)
def drake(s,c,c2,c3,k=1,wing='dragon',wk=1,horn='dragon',hc=BONE,g='*FF7A2A',heads=1,bk='spikes',tl='spikelizard',neck=5,pat=None,leg=3.4,claw=BONE,armor=None,crest=None,eye='glow',sn=2.6,mane=None,upright=False,frill=None,tk=1,teeth=True,lid=None,beard=False):
    """드래곤"""
    q=lambda *a:tuple(v*k for v in a); W,H,L=4.8,4.6,7.4; zc=1.6; yb=leg+H/2; T=leg+H
    for sx in (1,-1):
        for z,gn in ((-1.2,'LegA' if sx>0 else 'LegB'),(4.4,'LegB' if sx>0 else 'LegA')):
            s.grp(gn,q(0,leg,zc)); s.fr(q(2.1*sx,leg*.38,z),q(1.4,1.6),q(2,2.7),(leg*.78+.4)*k,c,r=(-5 if z<0 else 8,0,0)); s.b(q(1.25,leg*.6,1.3),q(2.1*sx,leg*.34,z+(.3 if z>0 else 0)),c); s.paw(q(2.1*sx,0,z-.15+(.3 if z>0 else 0)),q(1.9,.95,2.3),c3 if c3!=c else c,claw,3,.85*k,.12)
            if armor: s.fr(q(2.1*sx,leg*.22,z),q(1.6,1.8),q(2,2.3),leg*.34*k,armor,stud=False)
    s.grp('Body'); s.cb(q(W,H,L),q(0,yb,zc),c,q(1.1,1.1,.8)); s.fr(q(0,leg,zc-L/2+.1),q(2.6,.6),q(3.4,.6),H*.8*k,c2); [s.b(q(2.7+i*.2,.28,.3),q(0,leg+.5+i*.95,zc-L/2-.28),dk(c2,.18),stud=False) for i in range(4)]
    if pat=='glow': [s.dia(q((W/2+.05)*sx,yb+(i%2)*.9-.2,zc-1.8+i*1.7),.9*k,1.9*k,.2,g,n=(sx,0,0)) for sx in (1,-1) for i in range(3)]
    elif pat=='star': [s.dia(q((W/2+.05)*sx,yb+a,zc+b),s_*k,s_*1.7*k,.2,g,n=(sx,0,0)) for sx in (1,-1) for a,b,s_ in ((.8,-2,1),(-.6,-.4,.6),(.5,1,.8),(-.3,2.4,.6))]
    if armor: s.cb(q(W+.5,H*.55,2.6),q(0,yb+H*.24,zc-2),armor,q(1.1,1,.3),bot=False,stud=False); s.dia(q(0,yb+.2,zc-L/2-.45),1.7*k,3.2*k,.4,g); [s.spike(q((W/2+.1)*sx,T-.5,zc-2),q((W/2+2)*sx,T+1.6,zc-1.4),1.3*k,armor) for sx in (1,-1)]
    if bk: back(s,bk,T*k,(zc-2.2)*k,(zc+3.2)*k,W*k,c,c2,c3,g,1.1*k)
    if tl: tail(s,tl,q(0,T-1.3,zc+L/2-.2),c,c2,c3,1.25*k*tk,g)
    def hd_(H0,kk,ry):
        h=k*kk; s.M=(rot(0,ry,0),H0); s.cb(q3(h,3.4,2.8,3.3),(0,0,0),c,q3(h,.7,.65,.4)); s.fr(q3(h,0,.1,-1.5),q3(h,2.8,1.9),q3(h,1.8,1.3),(sn+.6)*h,c,r=(-90,0,0),off=(0,.18*h)); s.fr(q3(h,0,-1.55,-.8),q3(h,2.5,.9),q3(h,1.6,.65),(sn+1.1)*h,c2,r=(-75,0,0)); s.b(q3(h,1.7,.25,sn*.95),q3(h,0,-1.35,-1.6-sn*.45),'F0506A' if g!='*A04CFF' else g,r=(14,0,0),stud=False)
        for sx in (1,-1):
            for i in range(4): zz=(-1.9-i*sn*.25)*h; s.tooth((1.15*sx*h-i*.06*sx*h,-.75*h,zz),((1.15-i*.06)*sx*h,(-1.55-(i==3)*.35)*h,zz),.5*h,n=(1,0,0))
            s.glare(q3(h,1.18*sx,.55,-1.72),1.35*h,.72*h,g,sx,lid=lid or c3,R=rot(0,-14*sx,0),tilt=20); s.b(q3(h,.35,.35,.35),q3(h,.5*sx,.85,-(1.9+sn)),c3,stud=False)
            if beard: s.chain([q3(h,.9*sx,-.3,-1.6-sn),q3(h,2.4*sx,-1,-2.2-sn),q3(h,3.6*sx,0,-1.8-sn)],[.3*h,.25*h],g,3,stud=False)
        if horn: horns(s,horn,(0,0,0),3.4*h,2.8*h,3.3*h,hc,h)
        if mane or frill:
            for i in range(9): a=math.radians(-124+i*31); d=V(math.sin(a),math.cos(a),.5); s.blade(V(0,0,1*h)+d*1.1*h,V(0,0,1.3*h)+d*(3.7 if i%2==0 else 2.9)*h,1.4*h,.4*h,(mane or frill) if i%2==0 else g,mid=.35,stud=False)
        if crest=='crown': crown(s,q3(h,0,1.3,.2),2*h,h)
        elif crest=='halo': halo(s,q3(h,0,3.6,.6),2.1*h,g,14,.35*h,.35*h,R=rot(78,0,0))
        elif crest=='uni': horns(s,'uni',(0,0,0),3.4*h,2.8*h,3.3*h,g,h*1.1)
        s.M=(np.eye(3),V(0,0,0))
    top=T+neck-.6; s.grp('Head',q(0,T-.4,zc-3))
    for i in range(heads):
        j=i-(heads-1)/2; mid=abs(j)<.6 and heads%2; kk=(1.1 if heads==1 else (1.05 if mid else .9)); E=V(j*3.7,top+(1.2 if mid and heads>1 else 0),zc-L/2-1.5+abs(j)*.6)
        Q,r=s.chain([q(j*1.2,T-1.2,zc-2.4),q(j*2.4,T+neck*.4,zc-L/2-.6),tuple((E+V(0,-.8,1))*k)],[2.9*k if heads==1 else 2.1*k,2.3*k if heads==1 else 1.8*k,2*k],c,5)
        for m in range(5):
            F=frame(Q[m+1]-Q[m]); a=(Q[m]+Q[m+1])/2; s.b((r[m]*.64,np.linalg.norm(Q[m+1]-Q[m])*.85,.35*k),a+F@V(0,0,-r[m]*.5),c2,R=F)
            if bk or mane: s.spike(a+F@V(0,0,r[m]*.4),a+F@V(0,1*k,r[m]*.5+1.4*k),.85*k,(mane or c3) if m%2==0 or g[0]!='*' else g)
        hd_(E*k,kk,-j*14)
    if wing: wings(s,wing,q(1.7,T-.6,zc-1.2),wk*k*1.05,c,c2,c3,g)
def knight(s,c,c2,c3,k=1,g='*FFE45A',wing=None,wk=1,weapon='spear',helm='crest',halo_=None,arms=2,robe=None,sh=True,cape=None,skull=False,horn=None,hc=BONE,orb=None,shield=None,hair=None,throne=False,body2=None):
    """갑옷 인간형: c 갑옷 밑 / c2 장식(금) / c3 어두운 부분"""
    q=lambda *a:tuple(v*k for v in a); y=8.6 if not robe else 7.2
    if robe:
        s.grp('Body'); s.fr(q(0,1.2,.2),q(5.6,4.4),q(3.2,2.2),6.4*k,robe); [s.blade(q(math.sin(a)*2.4,2,.2-math.cos(a)*1.9),q(math.sin(a)*3.2,-.6,.2-math.cos(a)*2.6),1.7*k,.5*k,robe if i%2 else dk(robe,.18),n=(math.sin(a),0,-math.cos(a))) for i,a in enumerate(np.arange(0,6.2,.785))]; s.blade(q(0,7.2,-1.2),q(0,.8,-2.5),1.6*k,.4*k,c2,mid=.6,stud=False); s.blade(q(0,6.8,-1.45),q(0,2,-2.6),.7*k,.35*k,g,mid=.6,stud=False)
    else:
        for sx in (1,-1):
            s.grp('LegA' if sx>0 else 'LegB',q(0,y,0)); s.fr(q(1.3*sx,y-3.4,0),q(1.5,1.6),q(2.1,2.1),3.6*k,c); s.fr(q(1.45*sx,1.6,.1),q(1.2,1.3),q(1.8,1.9),y*k-4.9*k,c3); s.fr(q(1.45*sx,2.2,-.3),q(1.5,1.6),q(2,2),2.6*k,c2,stud=False); s.dia(q(1.45*sx,4.1,-1.45),.8*k,1.7*k,.3,g); s.fr(q(1.45*sx,0,-.4),q(1.9,2.8),q(1.5,1.7),1.8*k,c2,off=(0,.4),stud=False); s.spike(q(1.45*sx,.7,-1.5),q(1.45*sx,.1,-3),.9*k,c2)
    s.grp('Body'); s.fr(q(0,y+.4,0),q(3.1,2.1),q(5.2,2.9),3.4*k,c); s.cb(q(5.6,2.4,3.1),q(0,y+4.7,0),c,q(.8,.75,.5)); s.fr(q(0,y-.5,0),q(3.9,2.7),q(3.1,2.1),1.1*k,c2,stud=False)
    if not robe:
        for x,l in ((0,4.4),(1.5,3.5),(-1.5,3.5)): s.blade(q(x,y,-1.4),q(x*1.3,y-l,-1.8),1.6*k,.35*k,c if x else c2,mid=.55)
        s.blade(q(0,y-.2,-1.7),q(0,y-3.2,-2),.7*k,.3*k,g,mid=.5,stud=False)
    for sx in (1,-1): s.b(q(2,1.4,.5),q(1.3*sx,y+4.2,-1.7),c2,r=(0,0,-10*sx),stud=False); s.blade(q(1.2*sx,y+3.6,-1.55),q(.5*sx,y+1.1,-1.25),1*k,.4*k,c2,mid=.4,stud=False)
    s.dia(q(0,y+4,-2),1.7*k,3.4*k,.5*k,g); s.dia(q(0,y+4,-1.9),2.4*k,4.4*k,.3*k,c2)
    if cape: s.b(q(5.4,.7,1.2),q(0,y+5.7,1),c2,stud=False); s.fr(q(0,1.2,2.6),q(7,.35),q(4.6,.35),(y+4.4)*k,cape,off=(0,-.9*k)); [s.blade(q(x,1.5,2.6),q(x*1.1,-.2+abs(x)*.25,2.8),1.9*k,.35*k,cape) for x in (-2.4,0,2.4)]
    for sx in (1,-1):
        for j in range(arms//2):
            sd=('R' if sx>0 else 'L')+(str(j+1) if j else ''); oy=-j*2; yy=y+5+oy; s.grp('Arm'+sd,q(3*sx,yy+.4,0)); tl_=(6+j*36)*sx; R=rot(0,0,tl_); S0=V(*q(3.7*sx,yy,j*.6)); D=R@V(0,-1,0)
            if j==0 and sh: s.fr(S0+V(.1*sx,-.9,0)*k,q(2.1,2.4),q(2.6,2.9),1.6*k,c2,stud=False); s.fr(S0+V(.1*sx,.7,0)*k,q(2.6,2.9),q(1,1.4),1*k,c2,stud=False); s.spike(S0+V(.5*sx,.9,0)*k,S0+V(2.1*sx,3.5,.3)*k,1.25*k,c2); s.spike(S0+V(1.1*sx,.2,0)*k,S0+V(3.2*sx,1.5,.3)*k,1.1*k,c2); s.dia(S0+V(.2*sx,0,-1.55)*k,.8*k,1.5*k,.25,g)
            E=S0+D*3.4*k; s.fr(E,q(1.15,1.25),q(1.6,1.7),3*k,c3 if not skull else 'EFE6D0',R=R); Fh=E+D*2.6*k+V(0,0,-.5*k); s.fr(Fh,q(1.5,1.5),q(1.1,1.2),2.8*k,c,R=R); s.fr(Fh+V(0,.3,-.3)*k,q(1.9,1.3),q(1.4,1.1),2.2*k,c2,R=R,stud=False); s.cb(q(1.25,1.25,1.35),Fh+D*.6*k,c3,q(.3,.3,.2)); 
            if j==0: Hn=Fh+D*.6*k
            if j==0 and sx>0: HR=Hn
            if j==0 and sx<0: HL=Hn
    s.grp('ArmR')
    if weapon=='spear':
        d=unit(V(.42,-1,-.45)); a=HR+d*5.4*k; b=HR-d*5.5*k; s.b((.5*k,np.linalg.norm(b-a),.5*k),(a+b)/2,c2,R=frame(b-a),stud=False); s.blade(a-d*.6*k,a+d*4.8*k,2.5*k,.7*k,c2,mid=.25,stud=False); s.blade(a,a+d*4*k,1.25*k,.85*k,g,mid=.3); F=frame(d); [s.b(q(1,.32,.32),a-d*1.4*k+F@V(math.cos(r_)*1.7*k,0,math.sin(r_)*1.7*k),g,R=F@rot(0,-math.degrees(r_)-90,0)) for r_ in np.arange(0,6.2,.524)]
    elif weapon=='sword':
        d=unit(V(.25,1,-.42)); s.b(q(.5,1.8,.5),HR,'3A2A24',R=frame(d),stud=False); s.b(q(2.8,.55,.8),HR+d*1.1*k,c2,R=frame(d),stud=False); s.spike(HR+d*1.1*k+V(1.2*k,0,0),HR+d*2.4*k+V(2*k,0,0),.6*k,c2); s.blade(HR+d*1.1*k,HR+d*11*k,1.9*k,.45*k,lt(c,.35),mid=.84,stud=False); s.blade(HR+d*1.4*k,HR+d*9.6*k,.7*k,.55*k,g,mid=.6)
    elif weapon=='scythe':
        d=unit(V(.1,1,-.2)); a=HR-d*6*k; b=HR+d*8*k; s.b((.5*k,np.linalg.norm(b-a),.5*k),(a+b)/2,c3,R=frame(b-a),stud=False); s.chain([b+V(.4*k,0,0),b+V(-2.4*k,1.6*k,0),b+V(-5.4*k,.8*k,0)],[1.4*k,1.1*k],g,3,tip=3*k,stud=False,sec=(1,.3)); s.spike(b,b+V(1.8*k,1*k,0),1*k,c2); s.dia(b+V(0,0,-.5*k),1*k,1.6*k,.4,g)
    elif weapon=='hammer': 
        d=unit(V(.15,1,-.3)); b=HR+d*6*k; s.b((.6*k,9*k,.6*k),HR+d*2*k,c3,R=frame(d),stud=False); s.cb(q(5,3.2,3.2),b,c,q(.5,.6,.4)); [s.b(q(.7,3.6,3.6),b+V(2*sx*k,0,0),c2,stud=False) for sx in (1,-1)]; s.dia(b+V(0,0,-1.75*k),1.5*k,2.4*k,.3,g)
    elif weapon=='staff':
        d=unit(V(.08,1,-.12)); b=HR+d*6.4*k; s.b((.5*k,12*k,.5*k),HR+d*.4*k,c3,R=frame(d),stud=False); [s.chain([b,b+V(1.9*sx,1.1,0)*k,b+V(1.5*sx,3.3,0)*k],[.6*k,.5*k],c2,3,tip=1*k,stud=False) for sx in (1,-1)]; s.dia(b+V(0,2.3,0)*k,1.9*k,3.2*k,1.2*k,g)
    elif weapon=='bow':
        s.grp('ArmL'); s.chain([HL+V(.3,5.6,.8)*k,HL+V(0,3.2,-1)*k,HL+V(0,0,-1.5)*k,HL+V(0,-3.2,-1)*k,HL+V(.3,-5.6,.8)*k],[.5*k,.8*k,.5*k],c2,8,stud=False); s.b(q(.14,11.2,.14),HL+V(.3,0,.8)*k,g); s.b(q(.25,.25,7),HL+V(.1,0,-1.4)*k,c3,stud=False); s.spike(HL+V(.1,0,-4.8)*k,HL+V(.1,0,-6.6)*k,.9*k,g)
    if shield: s.grp('ArmL'); Z=HL+V(-.4,.6,-1)*k; s.fr(Z+V(0,-1,0)*k,q(3.6,.5),q(4.4,.5),3.6*k,c,stud=False); s.tri(Z+V(-1.8,-1,0)*k,Z+V(1.8,-1,0)*k,Z+V(0,-4.4,0)*k,.5*k,c,stud=False); s.dia(Z+V(0,.2,-.4)*k,2*k,4*k,.3*k,c2); s.dia(Z+V(0,.2,-.55)*k,1.1*k,2.4*k,.3*k,g)
    if orb: s.grp('Orbit',q(-5.6,y+1,-3)); s.cb(q(2.6,2.6,2.6),HL+V(-.6,2.4,-1.2)*k,orb,q(.7,.7,.7),stud=False); halo(s,HL+V(-.6,2.4,-1.2)*k,2.3*k,g,12,.25*k,.25*k,R=rot(70,20,0))
    hy=y+8; s.grp('Head',q(0,y+6.2,0)); s.b(q(1.2,1,1.2),q(0,y+6.4,0),c3); hc_='EFE6D0' if skull else c
    s.cb(q(2.5,2.7,2.4),q(0,hy,-.1),hc_,q(.45,.6,.35))
    if skull: [s.b(q(.75,.8,.2),q(.6*sx,hy+.1,-1.3),BK,stud=False) for sx in (1,-1)]; s.b(q(.3,.4,.2),q(0,hy-.5,-1.3),BK,stud=False); [s.b(q(.3,.5,.2),q(x*.38,hy-1.15,-1.28),'FFFFFF' if x%2==0 else dk(BONE,.3),stud=False) for x in (-2,-1,0,1,2)]
    else: s.fr(q(0,hy-1.3,-1.3),q(1,.35),q(2.1,.35),1.4*k,c2,stud=False); s.b(q(2.65,.55,2.55),q(0,hy+.7,-.1),c2,stud=False)
    for sx in (1,-1): s.glare(q(.6*sx,hy+.05,-1.42),.85*k,.46*k,g,sx,tilt=14)
    if helm=='crest': [s.blade(q(1.25*sx,hy+.2,0),q(2.8*sx,hy+3.2,.8),1.1*k,.5*k,c2,stud=False) for sx in (1,-1)]; [s.blade(q(1.25*sx,hy-.4,.2),q(2.8*sx,hy+.5,1.2),.9*k,.4*k,lt(c,.3)) for sx in (1,-1)]; s.dia(q(0,hy+2.3,-1),1.4*k,3.8*k,.5*k,c2); s.dia(q(0,hy+2.3,-1.25),.75*k,2.3*k,.5*k,g)
    elif helm=='crown': crown(s,q(0,hy+1.25,-.1),2.2*k,k*1.1,GOLD,g)
    elif helm=='plume': s.b(q(2.7,.9,2.6),q(0,hy+1,-.1),c2,stud=False); [s.fr(q(0,hy+1.3-i*.25,-.9+i*.75),q(.8,1),q(.5,.4),(2.2-i*.12)*k,cape or 'C8283A',r=(-24-i*18,0,0)) for i in range(4)]
    elif helm=='hood': s.fr(q(0,hy+.9,.1),q(3.1,3),q(.6,1),2*k,robe or cape or c3,off=(0,.6*k)); [s.b(q(.6,2.8,2.9),q(1.45*sx,hy-.1,.15),robe or cape or c3) for sx in (1,-1)]; s.b(q(3,3,.5),q(0,hy-.1,1.5),robe or cape or c3)
    if hair: s.b(q(2.8,.8,2.8),q(0,hy+1.2,.1),hair); s.fr(q(0,hy-4.6,1.5),q(3.6,.6),q(2.7,.8),6*k,hair)
    if horn: horns(s,horn,q(0,hy,0),2.5*k,2.7*k,2.4*k,hc,.95*k)
    if halo_=='rays': rays(s,q(0,hy+.4,1.9),4*k,c2,g,8,k)
    elif halo_=='ring': s.grp('Halo',q(0,hy+3,0)); halo(s,q(0,hy+2.8,0),2.1*k,g,14,.35*k,.35*k,R=rot(80,0,0))
    elif halo_=='spikes': s.grp('Rays',q(0,hy,2)); [s.blade(q(math.sin(a)*3,hy-1+math.cos(a)*3,2),q(math.sin(a)*(7.4 if i%2==0 else 5.6),hy-1+math.cos(a)*(7.4 if i%2==0 else 5.6),2.3),1.5*k,.4*k,c2 if i%2 else g,mid=.3,stud=False) for i,a in enumerate(np.linspace(-1.9,1.9,11))]; halo(s,q(0,hy-1,2),3.2*k,g,16,.4*k,.3*k)
    if wing: wings(s,wing,q(1.5,y+4.4,1.6),wk*k,c,c if wing in('gold','gold4') else c2,c3,g)
def turtle(s,c,c2,c3,k=1,bk=None,eye='cute',g='*FF8A2A',leg=1.2,horn=None,hc=BONE,claw=None,teeth=None,extra=None,tl=True,hw=3,spk=False,crest=None,pat=None):
    q=lambda *a:tuple(v*k for v in a)
    for sx in (1,-1):
        for z,gn in ((-1.6,'LegA' if sx>0 else 'LegB'),(3.2,'LegB' if sx>0 else 'LegA')): s.grp(gn,q(0,leg,1)); s.fr(q(2.7*sx,.4,z),q(1.5,1.6),q(1.9,2),(leg+.8)*k,c,r=(0,0,-8*sx)); s.paw(q(2.9*sx,0,z-.2),q(1.9,.8,2.2),c,claw,3,.6*k,.1)
    s.grp('Body'); s.b(q(5,1.2,6),q(0,leg+.8,.8),c2); s.cb(q(6.6,.9,7.6),q(0,leg+1.6,.8),dk(c3,.25),q(.5,.3,.5)); s.fr(q(0,leg+2,.8),q(6.2,7.2),q(3.6,4.4),2.4*k,c3)
    for x,z in ((0,-1.1),(0,2.4),(1.5,.7),(-1.5,.7)): s.fr(q(x,leg+4.1,z+.1),q(1.7,1.7),q(1,1),.5*k,lt(c3,.18))
    for a in np.arange(0,6.2,.785): X,Z=math.sin(a),-math.cos(a); s.fr(q(X*3.05,leg+1.9,.8+Z*3.55),q(1.2,1.2),q(.6,.6),.7*k,lt(c3,.18)) if not spk else s.spike(q(X*3,leg+2,.8+Z*3.5),q(X*4.7,leg+3.3,.8+Z*5.3),1.3*k,BONE if spk==1 else g)
    if pat=='glow': [s.blade(q(math.sin(a)*1.6,leg+4.3,.8-math.cos(a)*2),q(math.sin(a)*3.1,leg+2.1,.8-math.cos(a)*3.6),.7*k,.4*k,g,n=(math.sin(a),.8,-math.cos(a)),mid=.5,stud=False) for a in np.arange(.39,6.4,.785)]
    if bk: back(s,bk,(leg+4.4)*k,-1*k,2.8*k,4.6*k,c,c2,c3,g,1.3*k)
    if extra=='island':
        s.fr(q(0,leg+4.3,.8),q(5.4,6),q(4.4,5),.9*k,'63B54E'); s.b(q(.9,2.4,.9),q(.9,leg+6.2,1.6),'7A4E2C'); [s.cb(q(w,1.5,w),q(.9,leg+7.6+i*1.3,1.6),'3F9440' if i%2==0 else '5DB54C',q(.5,.4,.4)) for i,w in enumerate((3.6,2.8,1.7))]; s.cb(q(1.3,1,1.2),q(-1.3,leg+5.5,-.8),'9AA0AC',q(.3,.3,.2))
    elif extra=='castle':
        s.b(q(4.2,1.4,4.6),q(0,leg+4.9,.8),'8A8F9E'); 
        for x,z,h in ((-1.6,-1,3),(1.6,-1,3),(-1.6,2.6,3.4),(1.6,2.6,3.4),(0,.8,5.4)): s.cb(q(1.4,h,1.4),q(x,leg+5.4+h/2,z),'A3A9B8',q(.25,.1,.2)); s.spike(q(x,leg+5.4+h,z),q(x,leg+7.8+h,z),1.9*k,g if g[0]!='*' else 'C8324A',stud=True); s.b(q(.4,.7,.1),q(x,leg+5+h*.8,z-.72),'*FFE27A')
    if tl: s.grp('Tail',q(0,leg+1,4.4)); s.spike(q(0,leg+.9,4.3),q(0,leg+.6,6.8),1.3*k,c,stud=True)
    s.grp('Head',q(0,leg+1,-2.6)); s.b(q(1.7,1.5,1.9),q(0,leg+1.2,-3.1),c); face(s,q(0,leg+2,-4.6),hw*k,hw*.82*k,hw*.85*k,c,c2,c3,mz=q(hw*.6,hw*.34,.6),mzc=lt(c,.15),nose='croc',eye=eye,g=g,k=hw/3.7*k,horn=horn,hc=hc,teeth=teeth,my=-.4)
    if crest=='crown': crown(s,q(0,leg+2+hw*.41,-4.6),1.7*k,.9*k)
def crab(s,c,c2,c3,k=1,eye='stalk',g='*FF4A3A',bk=None,claww=None,big=1,pat=None,spk=False,crest=None):
    q=lambda *a:tuple(v*k for v in a); claww=claww or c; y=1.5
    s.grp('Body'); s.cb(q(6,2.6,4.2),q(0,y+1.3,.4),c,q(1,.8,.7)); s.b(q(4.4,.5,3.2),q(0,y,.3),c2)
    if spk: [s.spike(q(x,y+2.4,z),q(x*1.25,y+3.8,z+.4),.9*k,c3 if spk==1 else g) for x in (-2,-.7,.7,2) for z in (-.4,1.4)]
    if pat=='glow': [s.dia(q(x,y+2.66,.5),.9*k,2*k,.2,g,n=(0,1,0),up=(0,0,1)) for x in (-1.5,0,1.5)]
    if bk: back(s,bk,(y+2.5)*k,-.9*k,1.9*k,5*k,c,c2,c3,g,1.1*k)
    for i in range(3):
        for sx in (1,-1): z=-.4+i*1.1; s.grp('LegA' if (i+(sx>0))%2 else 'LegB',q(0,y,.4)); s.b(q(1.9,.6,.6),q(3.7*sx,y+1.1,z),c3,r=(0,0,24*sx)); s.fr(q(4.9*sx,0,z),q(.2,.2),q(.6,.6),1.9*k,c3,off=(-.35*sx*k,0),stud=False)
    for sx in (1,-1):
        b=big if sx>0 else 1; s.grp('Arm'+('R' if sx>0 else 'L'),q(2.8*sx,y+1,-1)); s.b(q(1,1,2),q(3.5*sx,y+1.1,-1.9),c,r=(0,-36*sx,0)); P0=V(*q(3.9*sx,y+1.9,-3.7)); s.cb(q(2.6*b,2.3*b,2.1*b),P0,claww,q(.5,.5,.3)); s.fr(P0+V(.5*sx*b,.2,-.9*b)*k,q(1.2*b,1.6*b),q(.3*b,.4*b),2.3*b*k,claww,r=(-90,0,0)); s.fr(P0+V(-.75*sx*b,-.1,-.9*b)*k,q(.9*b,1.3*b),q(.25*b,.3*b),1.9*b*k,dk(claww,.15),r=(-90,0,0))
    s.grp('Body')
    for sx in (1,-1):
        if eye=='stalk': s.b(q(.45,1.3,.45),q(1*sx,y+3,-1.3),c); s.cb(q(1.15,1.15,1),q(1*sx,y+3.9,-1.4),c,q(.25,.25,0)); s.eye(q(1*sx,y+3.9,-1.95),.75*k,.85*k,white=True)
        else: s.glare(q(1.1*sx,y+1.7,-1.75),1.4*k,.8*k,g,sx,lid=c3)
    s.b(q(1.3,.22,.15),q(0,y+.9,-1.75),BK,stud=False)
    if crest=='crown': crown(s,q(0,y+2.6,.4),2.4*k,k)
def frog(s,c,c2,c3,k=1,eye='pop',g='*FF8A2A',pat=None,bk=None,crest=None,horn=None,hc=BONE,claw=None,teeth=None,armor=None):
    q=lambda *a:tuple(v*k for v in a)
    for sx in (1,-1):
        s.grp('LegB' if sx>0 else 'LegA',q(0,1.6,1)); s.cb(q(1.7,2.4,3),q(2.5*sx,1.7,1.7),c,q(.4,.5,.4)); s.fr(q(2.7*sx,0,.9),q(2.1,3.2),q(1.3,1.8),.6*k,c2,off=(0,.5*k))
        s.grp('LegA' if sx>0 else 'LegB',q(0,1.6,1)); s.b(q(1,2.4,1),q(1.9*sx,1.4,-1.4),c); s.fr(q(2*sx,0,-1.8),q(1.9,2.1),q(.9,1),.55*k,c2,off=(0,.3*k))
        if claw: [s.spike(q(2*sx+j*.6,.3,-2.6),q(2*sx+j*.8,.05,-3.6),.45*k,claw) for j in (-1,0,1)]
    s.grp('Body'); s.fr(q(0,1,.8),q(3.6,4),q(4.4,4.4),2.6*k,c,r=(-8,0,0)); s.fr(q(0,1,-1.1),q(2.4,.4),q(3.2,.4),2.2*k,c2)
    s.grp('Head',q(0,3.2,.4)); s.cb(q(5,2.6,4),q(0,4.3,-.4),c,q(.8,.7,.6)); s.b(q(4.4,.9,3.6),q(0,3.2,-.55),c2); s.b(q(3.8,.2,.12),q(0,3.75,-2.42),BK,stud=False); [s.b(q(.3,.25,.12),q(.4*sx,4.7,-2.42),c3,stud=False) for sx in (1,-1)]
    for sx in (1,-1):
        if eye=='pop': s.cb(q(1.7,1.7,1.6),q(1.4*sx,5.9,-.9),c,q(.35,.35,.1)); s.b(q(1.25,1.25,.12),q(1.4*sx,5.95,-1.72),W_,stud=False); s.b(q(.8,.95,.16),q(1.35*sx,5.92,-1.75),BK,stud=False); s.b(q(.32,.32,.2),q(1.55*sx,6.15,-1.78),W_,stud=False)
        else: s.cb(q(1.6,1.2,1.6),q(1.4*sx,5.6,-.9),c,q(.35,.3,.1)); s.glare(q(1.4*sx,5.6,-1.78),1.3*k,.75*k,g,sx,lid=c3)
    if teeth: [s.tooth(q(x*.7,3.75,-2.5),q(x*.7,2.95,-2.5),.5*k) for x in (-2,-1,0,1,2)]
    if pat=='spot': [s.cb(q(.9,.15,.9),q(x,5.62,z),c3,(.05,.05,0),stud=False) for x,z in ((0,.4),(-1.5,1),(1.4,.9))]; [s.b(q(.14,.8,.8),q(2.5*sx,4.4,z),c3,stud=False) for sx in (1,-1) for z in (-.8,.6)]
    elif pat=='glow': [s.dia(q(x,5.66,.6),.8*k,1.6*k,.2,g,n=(0,1,0),up=(0,0,1)) for x in (-1.1,0,1.1)]; [s.dia(q(2.55*sx,4.3,-.3),.9*k,1.3*k,.2,g,n=(sx,0,0)) for sx in (1,-1)]
    if bk: s.grp('Body'); back(s,bk,4.6*k,1.4*k,3*k,3.6*k,c,c2,c3,g,.9*k)
    if horn: s.grp('Head'); horns(s,horn,q(0,4.6,.2),4.4*k,2.6*k,3*k,hc,k)
    if crest=='crown': s.grp('Head'); crown(s,q(0,5.55,-.2),1.9*k,k)
def snail(s,c,c2,c3,k=1,g='*C04CFF',shell='spiral',eye='stalk',slime=None):
    q=lambda *a:tuple(v*k for v in a)
    s.grp('Body'); s.fr(q(0,0,.6),q(3.6,8.6),q(2.6,7),1.3*k,c); s.grp('Tail',q(0,.6,4.6)); s.spike(q(0,.6,4.4),q(0,.5,7),2.2*k,c,d=1.2*k,stud=True); s.grp('Head',q(0,1.2,-2.4)); s.cb(q(2.8,3,2.6),q(0,2.2,-3),c,q(.6,.7,.5)); s.b(q(1.1,.2,.12),q(0,1.7,-4.33),BK,stud=False)
    for sx in (1,-1): s.b(q(.45,1.9,.45),q(.9*sx,4.4,-3.2),c,r=(-10,0,-10*sx)); s.cb(q(1.2,1.2,1.1),q(1.05*sx,5.6,-3.45),c,q(.25,.25,0)); (s.eye(q(1.05*sx,5.6,-4.03),.8*k,.9*k,white=True) if eye=='stalk' else s.b(q(.8,.8,.2),q(1.05*sx,5.6,-4),g))
    s.grp('Body')
    if shell=='spiral':
        for w,d in ((5.4,2.6),(3.8,3.2),(2.2,3.7)): s.cb(q(d,w,w),q(0,3.9,1.2),c2 if w!=3.8 else c3,q(.3,w*.27,w*.27 if w>3 else .4))
    elif shell=='crystal': s.fr(q(0,1.2,1.2),q(4.6,5.4),q(3.2,3.8),2*k,c3); back(s,'crystal',3*k,-1*k,3.2*k,4.6*k,c,c2,c3,g,1.5*k)
    elif shell=='castle':
        s.fr(q(0,1.2,1.2),q(5,5.8),q(4.4,5),3*k,c2); s.b(q(4.6,.5,5.2),q(0,4.4,1.2),c3,stud=False); s.cb(q(1.9,1.9,.3),q(0,3,-1.5),BK,q(.5,.5,0),stud=False); s.dia(q(0,3,-1.75),1.3*k,1.5*k,.2,g)
        for x,z,h in ((-1.6,-.6,2.6),(1.6,-.6,2.6),(-1.6,3,3),(1.6,3,3),(0,1.2,5.6)): s.cb(q(1.5,h,1.5),q(x,4.5+h/2,z),c3,q(.3,.1,.25)); s.b(q(1.9,.4,1.9),q(x,4.5+h,z),dk(c3,.25),stud=False); s.spike(q(x,4.7+h,z),q(x,7.4+h,z),1.8*k,g); s.b(q(.4,.7,.1),q(x,4.5+h*.6,z-.78),g)
    elif shell=='volcano': back(s,'volcano',1.5*k,-1*k,3.4*k,6*k,c,c2,c3,g,1.5*k)
    if slime: [s.fr(q(x,1.3-l,z),q(.5,.4),q(.8,.5),l*k,slime,stud=False) for x,z,l in ((-1.2,-4.2,1.2),(.2,-4.35,.9),(1.1,-4.2,1.3))]
