"""조각 도구 2: 단면을 이어 붙여(loft) 매끈하게 이어지는 몸을 만든다. 전부 Block/Wedge 스터드파트."""
from kit import *
W_='FFFFFF'; BK='14121E'; BONE='F3EAD4'; GOLD='F5AE1B'
class S(K):
    # 평면 사각형(a,b,c,d 순서대로 둘레)을 바깥면으로 하는 판. inw = 안쪽 점
    def face(s,a,b,c,d,col,inw,t=.5,stud=True):
        a,b,c,d=map(lambda p:V(*p),(a,b,c,d))
        if min(np.linalg.norm(a-b),np.linalg.norm(c-d))<.04 and max(np.linalg.norm(a-b),np.linalg.norm(c-d))<.04: return
        L=lambda p,q:np.linalg.norm(p-q)
        n=np.cross(c-a,d-b); 
        if np.linalg.norm(n)<1e-6: return
        n=unit(n); m=(a+b+c+d)/4
        if n@(V(*inw)-m)>0: n=-n
        flat=abs((b-a)@n-(c-a)@n)+abs((d-a)@n)
        if flat>.3*max(1,np.linalg.norm(a-c)/5): 
            s.ptri(a,b,c,col,n,t,stud); s.ptri(a,c,d,col,n,t,stud); return
        # 평행한 변 쌍 찾기
        def par(p,q,r,u_): # p-q 와 u_-r
            x,y=q-p,r-u_
            if L(p,q)<.04 or L(r,u_)<.04: return 1
            return abs(unit(x)@unit(y))
        if par(a,b,c,d)<par(b,c,d,a): a,b,c,d=b,c,d,a
        if par(a,b,c,d)<.995: s.ptri(a,b,c,col,n,t,stud); s.ptri(a,c,d,col,n,t,stud); return
        ax=unit((b-a) if L(a,b)>=L(c,d) else (c-d)); o=a; y=np.cross(n,ax); h=(d-a)@y
        if h<0: y=-y; h=-h
        if h<.04: return
        u=lambda p:(p-o)@ax; a0,a1,d0,d1=u(a),u(b),u(d),u(c); l,r=max(a0,d0),min(a1,d1)
        P=lambda x,v:o+ax*x+y*v
        if max(abs(a0-d0),abs(a1-d1))<s.tol: l,r=(a0+d0)/2,(a1+d1)/2; a0=d0=l; a1=d1=r
        if r-l<.05: s.ptri(a,b,c,col,n,t,stud); s.ptri(a,c,d,col,n,t,stud); return
        R=np.stack([ax,y,np.cross(ax,y)],1); s.add('Block',(r-l,h,t),P((l+r)/2,h/2)-n*t/2,R,col,stud and min(r-l,h)>.72)
        for x0,x1,z in ((a0,d0,l),(a1,d1,r)):
            if abs(x0-x1)<.05: continue
            # 직각삼각형: 직각은 z 쪽
            (foot,tip)=((0,x0),(h,x1)) if abs(x0-z)>abs(x1-z) else ((h,x1),(0,x0))
            s.rt(P(z,foot[0]),P(foot[1],foot[0]),P(z,tip[0]),n,t,col,stud)
    def rt(s,o,p,q,n,t,col,stud):
        """직각삼각형 판: 직각 o, 다리 p, q. 바깥 법선 n"""
        l=np.linalg.norm(p-o); h=np.linalg.norm(q-o)
        if l<.1 or h<.1: return
        stud=stud and min(l,h)>1.0
        z=(o-p)/l; y=(q-o)/h; x=np.cross(y,z); s.add('Wedge',(t,h,l),(p+q)/2-n*t/2,np.stack([x,y,z],1),col,stud)
    def ptri(s,a,b,c,col,n,t,stud=True):
        L=[np.linalg.norm(b-c),np.linalg.norm(c-a),np.linalg.norm(a-b)]; k=int(np.argmax(L))
        if k==0: a,b,c=b,c,a
        elif k==1: a,b,c=c,a,b
        ab=unit(b-a); d=a+ab*((c-a)@ab)
        if np.linalg.norm(c-d)<.05: return
        s.rt(d,a,c,n,t,col,stud); s.rt(d,b,c,n,t,col,stud)
    def loft(s,rings,col,ch=.28,t=.5,cap=(True,True),belly=None,top=None,side=None,hint=(0,1,0),stud=True,R=None,pos=(0,0,0)):
        """rings = [(중심xyz, 폭, 높이[, 깎기비율])...]. 팔각 단면을 이어 붙임. 색은 면마다 다르게 가능"""
        R=R if R is not None else np.eye(3); pos=V(*pos); C=[R@V(*r[0])+pos for r in rings]; n=len(C); pts=[]
        for i in range(n):
            d=unit((C[min(i+1,n-1)]-C[max(i-1,0)])); u=R@V(*hint); u=u-d*(u@d); u=unit(u); x=np.cross(u,-d); w,h=rings[i][1]/2,rings[i][2]/2; k=rings[i][3] if len(rings[i])>3 else ch
            cx,cy=min(w*2*k,w*.98),min(h*2*k,h*.98)
            if k==0: P=[(-w,h),(w,h),(w,-h),(-w,-h)]
            else: P=[(-w+cx,h),(w-cx,h),(w,h-cy),(w,-h+cy),(w-cx,-h),(-w+cx,-h),(-w,-h+cy),(-w,h-cy)]
            pts.append([C[i]+x*a+u*b for a,b in P])
        m=len(pts[0]); cols=[col]*m
        if m==8:
            if top: cols[0]=top
            if belly: cols[4]=belly; cols[3]=cols[5]=belly if belly and s.wide else col
            if side: cols[2]=cols[6]=side
        else:
            if top: cols[0]=top
            if belly: cols[2]=belly
        for i in range(n-1):
            mid=(C[i]+C[i+1])/2
            for j in range(m):
                k=(j+1)%m; s.face(pts[i][j],pts[i][k],pts[i+1][k],pts[i+1][j],cols[j],mid,t,stud)
        for e,i in ((0,0),(1,n-1)):
            if not cap[e]: continue
            p=pts[i]; inw=C[1] if i==0 else C[n-2]; c_=cap[e] if isinstance(cap[e],str) else col
            if m==4: s.face(*p,c_,inw,t,stud)
            else: s.face(p[7],p[2],p[3],p[6],c_,inw,t,stud); s.face(p[0],p[1],p[2],p[7],c_,inw,t,stud); s.face(p[6],p[3],p[4],p[5],c_,inw,t,stud)
        return C
    wide=False
    kind='walk'   # walk(걷기) / hover(떠다니기) / swim
    def leg(s,i,H,K_,A):
        """다리 뼈대: L=허벅지 S=종아리 F=발. i = FL FR BL BR (두발은 BL BR)"""
        s.grp('L'+i,H); s.grp('S'+i,K_,'L'+i); s.grp('F'+i,A,'S'+i)
    tol=.2
    def limb(s,pts,sz,col,stud=True,ch=0,hint=(0,0,-1),cap=(True,True)):
        """다리/팔: pts 를 따라 (폭,깊이) 사각 단면으로 이어짐"""
        s.loft([(p,w[0],w[1]) for p,w in zip(pts,sz)],col,ch=ch,t=.45,hint=hint,stud=stud,cap=cap)
    def plate(s,pts,t,col,n=(0,0,-1),stud=False):
        """평면 다각형 판(중심이 평면 위). 귀 자르기 삼각분할"""
        p=[V(*q) for q in pts]; n=unit(V(*n)); N=np.zeros(3)
        for i in range(len(p)): N=N+np.cross(p[i],p[(i+1)%len(p)])
        if np.linalg.norm(N)<1e-6: return
        N=unit(N); q=list(p); g=0
        while len(q)>3 and g<200:
            g+=1
            for i in range(len(q)):
                a,b,c=q[i-1],q[i],q[(i+1)%len(q)]
                if np.cross(b-a,c-b)@N<=1e-6: continue
                def ins(x): return all(np.cross(v-u,x-u)@N>=-1e-6 for u,v in ((a,b),(b,c),(c,a)))
                if any(ins(x) for x in q if x is not a and x is not b and x is not c): continue
                s.ptri(a+N*t/2,b+N*t/2,c+N*t/2,col,N,t,stud); q.pop(i); break
            else: break
        if len(q)==3: s.ptri(q[0]+N*t/2,q[1]+N*t/2,q[2]+N*t/2,col,N,t,stud)
    def feather(s,a,b,w,t,col,n,trim=None,glow=None,stud=True,tip=.3,base=.55,hook=0,fr=None):
        """깃털: 밑동 좁고 끝이 비스듬한 판 + 테두리 + 빛나는 심"""
        a,b=V(*a),V(*b); d=b-a; L=np.linalg.norm(d); F=frame(d,n); x,y,z=F[:,0],F[:,1],-F[:,2]
        def out(k,e0,e1): # 바깥선
            f=lambda u,v:a+x*u*w*k+y*(v*L)
            return [f(-base/2,e0),f(base/2,e0),f(.5,.35),f(.5,1-tip),f(.12+hook,e1),f(-.5,1-tip*1.5),f(-.5,.4)]
        if trim: s.plate(out(1.0,0,1),t*.7,trim,n); s.plate(out(.66,.04,.9),t*1.35,col,n,stud)
        else: s.plate(out(1,0,1),t,col,n,stud)
        if glow: s.blade(a+d*.32,a+d*.84,w*.32,t*1.75,glow,n,mid=.6,stud=False)
    def star(s,p,w,h,t,col,n=(0,0,-1),up=(0,1,0)):
        """네 꼭짓점 별(반짝이)"""
        p=V(*p); F=frame(up,n); x,y=F[:,0],F[:,1]; q=.17
        P=[p+y*h/2,p+x*w*q+y*h*q*.8,p+x*w/2,p+x*w*q-y*h*q*.8,p-y*h/2,p-x*w*q-y*h*q*.8,p-x*w/2,p-x*w*q+y*h*q*.8]; s.plate(P,t,col,n)
    def tuft(s,a,d,L,w,col,n=(0,0,-1),t=.45,stud=True): a=V(*a); s.blade(a,a+unit(V(*d))*L,w,t,col,n=n,mid=.28,stud=stud)
    def claws(s,p,w,n,L,col,d=None,th=.5):
        p=V(*p)
        for i in range(n): k=i-(n-1)/2; a=p+V(k*w/n*1.05,.02,.12); s.tooth(a,a+V(k*.06,-.28*L-.08,-L),th,col,n=(0,1,.25)); s.tooth(a,a+V(k*.06,-.28*L-.08,-L),th*.9,col,n=(1,0,0))
    def foot(s,p,w,h,d,col,toe=3,claw=None,cl=.8,tcol=None):
        x,y,z=p; s.fr((x,y,z+d*.06),(w,d*.78),(w*.82,d*.58),h,col,off=(0,d*.1))
        for i in range(toe):
            k=i-(toe-1)/2; tx=x+k*w/toe*1.08; s.b((w/toe*.94,h*.62,d*.5),(tx,y+h*.31,z-d*.3),tcol or col,stud=False)
            if claw: s.claws((tx,y+h*.32,z-d*.55),.1,1,cl,claw,th=w/toe*.66)
    def bigeye(s,p,w,h,R=None,iris='2A3E78',white=True,lid=None,sx=1,tilt=0):
        """게임풍 눈: 흰자 + 검은 테 + 눈동자 + 하이라이트 2개"""
        R=(R if R is not None else np.eye(3))@rot(0,0,tilt*sx); f=lambda x,y,z:V(*p)+R@V(x,y,z); B=lambda a,b,c,x,y,z,col:s.b((a,b,c),f(x,y,z),col,R=R,stud=False)
        B(w,h,.14,0,0,0,BK)
        if white: B(w*.8,h*.84,.16,0,-h*.02,-.03,W_); B(w*.56,h*.8,.18,-w*.06*sx,0,-.05,BK)
        if iris: B(w*.4,h*.34,.2,-w*.06*sx,-h*.2,-.06,iris)
        B(w*.3,h*.32,.24,w*.04,h*.2,-.08,W_); B(w*.14,h*.14,.24,-w*.18,-h*.2,-.08,W_)
        if lid: s.b((w*1.18,h*.24,.42),f(0,h*.52,-.04),lid,R=R,stud=False)
    def evil(s,p,w,h,g,sx,R=None,rim=BK,tilt=20,slit=True):
        """무서운 눈: 어두운 테 + 빛나는 눈 + 세로 동공"""
        R=R if R is not None else np.eye(3); c,sn=math.cos(math.radians(tilt)),math.sin(math.radians(tilt)); X=lambda u,v,z:V(*p)+R@V((u*c)*sx,u*sn+v,z)
        s.plate([X(-w*.62,-h*.12,0),X(-w*.1,-h*.62,0),X(w*.5,-h*.3,0),X(w*.78,h*.5,0),X(-w*.2,h*.42,0)],.16,rim,n=R@V(0,0,-1))
        s.plate([X(-w*.46,-h*.05,-.08),X(-w*.05,-h*.42,-.08),X(w*.4,-h*.18,-.08),X(w*.56,h*.28,-.08),X(-w*.12,h*.24,-.08)],.2,g,n=R@V(0,0,-1))
        if slit: s.b((w*.1,h*.5,.22),X(w*.06,-h*.06,-.12),rim,R=R,stud=False)
