"""Author deterministic layered relief paintings. No reference pixels or external assets.

Logical art bounds include bleed around the 1280x852 source board. Geometry and
lighting are authored in image space; Godot keeps the player's rules in 3D/core.
"""
from pathlib import Path
import json, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom

OUT=Path('godot/assets/observatory'); OUT.mkdir(parents=True,exist_ok=True)
S=1.5; W,H=2304,1536; OX,OY=128,86
rng=random.Random(67041)
def xy(p):return ((p[0]+OX)*S,(p[1]+OY)*S)
def rgb(c):return np.array(tuple(bytes.fromhex(c.lstrip('#'))),dtype=np.float32)
def wave_noise(seed,scale=1.):
    r=np.random.default_rng(seed);n=np.zeros((H,W),np.float32)
    for step,amp in [(190,.45),(70,.28),(19,.16),(5,.075),(1,.035)]:
        small=r.random((math.ceil(H/step)+1,math.ceil(W/step)+1)).astype(np.float32)
        enlarged=zoom(small,(H/small.shape[0],W/small.shape[1]),order=1)[:H,:W]
        n+=enlarged*amp
    return n*scale
NOISE=wave_noise(3);FINE=wave_noise(91)

class Painting:
    def __init__(self):
        self.color=np.zeros((H,W,3),np.float32);self.height=np.zeros((H,W),np.float32);self.alpha=np.zeros((H,W),np.float32)
        self.ink=Image.new('RGBA',(W,H));self.d=ImageDraw.Draw(self.ink)
    def shape(self,points,color,height=3,bevel=2,weather=.24):
        pts=[xy(p) for p in points];x0=max(0,int(min(p[0] for p in pts))-2);x1=min(W,int(max(p[0] for p in pts))+3)
        y0=max(0,int(min(p[1] for p in pts))-2);y1=min(H,int(max(p[1] for p in pts))+3)
        if x1<=x0 or y1<=y0:return
        mask=Image.new('L',(x1-x0,y1-y0));ImageDraw.Draw(mask).polygon([(x-x0,y-y0) for x,y in pts],fill=255)
        inside=np.asarray(mask)>0;dist=distance_transform_edt(inside)
        profile=np.minimum(dist/max(.5,bevel*S),1.)
        sl=np.s_[y0:y1,x0:x1];n=NOISE[sl];f=FINE[sl]
        self.color[sl][inside]=(rgb(color)[None,:]*(.77+n[inside,None]*.46+f[inside,None]*.07))
        self.height[sl][inside]=(profile[inside]*height*S+(n[inside]-.5)*height*weather*S)
        self.alpha[sl][inside]=1.
    def line(self,points,fill,width=1):self.d.line([xy(p) for p in points],fill=fill,width=max(1,int(width*S)),joint='curve')
    def finish(self,name,haze=0.,light=(-.55,-.9,1.6)):
        h=gaussian_filter(self.height,.6);gy,gx=np.gradient(h)
        l=np.array(light);l/=np.linalg.norm(l)
        denom=np.sqrt(gx*gx+gy*gy+1.);lam=np.clip((-gx*l[0]-gy*l[1]+l[2])/denom,0.,1.)
        c=self.color*(.34+lam[...,None]*.81)
        # Broad material changes, damp stains and mineral veins instead of tiled pixel noise.
        stain=np.clip((NOISE-.51)*3.,0.,.3);c*=1.-stain[...,None]*.36
        grain=np.random.default_rng(50).normal(0,1.5,(H,W,1))
        c=c+grain+(FINE[...,None]-.5)*12
        yy,xx=np.mgrid[0:H,0:W]
        wash=np.exp(-((xx/W-.56)**2/.18+(yy/H-.25)**2/.10))
        c+=wash[...,None]*np.array([2,8,13])
        c=c*(1-haze)+np.array([35,63,78])*haze
        im=Image.fromarray(np.dstack((np.uint8(np.clip(c,0,255)),np.uint8(self.alpha*255))),'RGBA')
        im=Image.alpha_composite(im,self.ink)
        # Baked contact occlusion stays on each layer; no dark rectangular fringe.
        shadow=Image.new('RGBA',(W,H),(2,9,17,0));a=Image.fromarray(np.uint8(self.alpha*140)).filter(ImageFilter.GaussianBlur(5*S))
        shadow.putalpha(a);shift=Image.new('RGBA',(W,H));shift.alpha_composite(shadow,(int(3*S),int(7*S)));shift.alpha_composite(im)
        shift.save(OUT/(name+'.png'),optimize=True);return shift

def rock(p,cx,cy,w,h,color,seed=0):
    r=random.Random(seed);points=[]
    for i in range(12):
        a=i*math.tau/12;rr=r.uniform(.83,1.06);points.append((cx+math.cos(a)*w*.5*rr,cy+math.sin(a)*h*.5*rr))
    p.shape(points,color,15,max(8,min(w,h)*.31),1.8)
    for i in range(2):
        x=cx+r.uniform(-.3,.3)*w;y=cy+r.uniform(-.25,.25)*h
        p.line([(x-w*.12,y-h*.18),(x,y),(x+w*.25,y+h*.10)],(13,28,36,130),.75)

def masonry(p,x,y,w,h,color,seed=0,course=25):
    r=random.Random(seed);row=0;yy=y
    while yy<y+h-.1:
        hh=min(course*r.uniform(.85,1.15),y+h-yy);xx=x
        while xx<x+w-.1:
            ww=min(r.uniform(course*1.3,course*2.9),x+w-xx);chip=r.uniform(1.2,3.4)
            pts=[(xx+chip,yy+.7),(xx+ww-2,yy),(xx+ww-.8,yy+hh-chip),(xx+ww-chip-1,yy+hh-1),(xx+2,yy+hh-.6),(xx+.7,yy+3)]
            p.shape(pts,color,r.uniform(3,4.2),r.uniform(1.3,2.1));xx+=ww
        yy+=hh;row+=1

def ring(p,cx,cy,radius,seed=0,broken=False):
    r=random.Random(seed)
    # The carved radial body carries its nested circles, instead of floating wirework.
    outer=radius-47;inner=radius*.26
    for i in range(24):
        a=i*math.tau/24;b=(i+.985)*math.tau/24
        if broken and (.15<a<.72 or 3.5<a<4.45):continue
        p.shape([(cx+math.cos(a)*outer,cy+math.sin(a)*outer),(cx+math.cos(b)*outer,cy+math.sin(b)*outer),(cx+math.cos(b)*inner,cy+math.sin(b)*inner),(cx+math.cos(a)*inner,cy+math.sin(a)*inner)],'#344b5c' if broken else '#445d70',2.2,1.2)
    for course,(rr,thick) in enumerate([(radius,17),(radius-19,13),(radius-35,9),(radius*.64,13),(radius*.64-15,7)]):
        count=int(rr*math.tau/25)
        for i in range(count):
            a=(i+.5*(course%2))*math.tau/count;b=a+math.tau/count-.009
            if broken and ((.17<a<.68) or (3.6<a<4.4)):continue
            if not broken and course==0 and i in [5,26]:continue
            pts=[]
            for theta in [a,(a+b)*.5,b]:pts.append((cx+math.cos(theta)*rr,cy+math.sin(theta)*rr))
            for theta in [b,(a+b)*.5,a]:pts.append((cx+math.cos(theta)*(rr-thick),cy+math.sin(theta)*(rr-thick)))
            palette=['#637c88','#556d7c','#71858b','#5d727b','#7e8989']
            color=palette[r.randrange(len(palette))] if not broken else ['#3a5565','#415e6b','#4e6974'][i%3]
            p.shape(pts,color,5.5 if course<2 else 4.,2)
    # Fine brass/ceramic bearing rings are recessed into real carved stone courses.
    for rr in [radius*.64-25,radius*.33]:
        count=80
        for i in range(count):
            a=i*math.tau/count;b=(i+.88)*math.tau/count
            if broken and i%9<3:continue
            p.line([(cx+math.cos(a)*rr,cy+math.sin(a)*rr),(cx+math.cos(b)*rr,cy+math.sin(b)*rr)],(115,133,145,170) if broken else (162,156,132,210),1.4)
    hub=radius*.255
    for i in range(24):
        a=i*math.tau/24;b=(i+.83)*math.tau/24
        if broken and i%7<2:continue
        p.shape([(cx+math.cos(a)*hub,cy+math.sin(a)*hub),(cx+math.cos(b)*hub,cy+math.sin(b)*hub),(cx+math.cos(b)*(hub-6),cy+math.sin(b)*(hub-6)),(cx+math.cos(a)*(hub-6),cy+math.sin(a)*(hub-6))],'#8c8979' if not broken else '#49636e',4,1.2)
    for i in range(4):
        a=i*math.pi/2
        if broken and i==0:continue
        def tr(x,y):return(cx+math.cos(a)*x-math.sin(a)*y,cy+math.sin(a)*x+math.cos(a)*y)
        p.shape([tr(hub-4,-8),tr(radius-2,-10),tr(radius+8,-6),tr(radius+8,6),tr(radius-2,10),tr(hub-4,8),tr(hub-12,0)],'#566b76' if broken else '#70818a',8,2)
        p.line([tr(hub+8,-2),tr(radius-9,-2)],(107,126,139,180) if broken else (185,170,129,225),2.)
    # Broken glyphs remain quiet. No identically bright rings across the whole screen.
    for i in range(32):
        a=i*math.tau/32;rr=radius-23
        if broken and i%4!=0:continue
        x=cx+math.cos(a)*rr;y=cy+math.sin(a)*rr
        p.line([(x-2,y-3),(x+2,y-3),(x+1,y+3)],(105,140,160,90) if broken else (138,152,171,140),.7)
    for i in range(12):
        a=i*math.tau/12
        if broken and i%4==0:continue
        points=[]
        for j in range(18):
            t=j/17.;rr=radius*(.36+t*.21);angle=a+math.sin(t*math.pi)*.15
            points.append((cx+math.cos(angle)*rr,cy+math.sin(angle)*rr))
        p.line(points,(31,48,65,190),2.5)
        p.line([(x-1,y-1) for x,y in points],(105,126,143,140),.65)

def crystal(p,x,y,height,width,lean=0.):
    # Rooted pointed prisms with dark back faces and cool illuminated facets.
    tip=(x+lean,y-height);left=(x-width*.52,y-height*.28);right=(x+width*.5,y-height*.34)
    ridge=(x+width*.05+lean*.45,y-height*.76)
    p.shape([(x-width*.36,y),left,tip,ridge,(x+width*.1,y-1)],'#3e9fa8',3,1)
    p.shape([ridge,tip,right,(x+width*.35,y),(x+width*.1,y-1)],'#77cdd0',2,1)
    p.shape([tip,(tip[0]+width*.22,tip[1]+height*.20),right,ridge],'#b2eeeb',2,.8)
    p.line([left,tip,(tip[0]+width*.22,tip[1]+height*.20)],(197,255,244,210),.8)
    p.line([(x+width*.06,y-5),ridge],(169,242,229,120),.6)

def main():
    yy,xx=np.mgrid[0:H,0:W];u=xx/W;v=yy/H
    glow=np.exp(-((u-.54)**2/.15+(v-.25)**2/.19))
    bg=np.empty((H,W,3),np.float32)
    for c,(a,b) in enumerate([(8,18),(21,42),(36,59)]):bg[:,:,c]=a+(1-v)*b+glow*[5,12,15][c]+(NOISE-.5)*7
    Image.fromarray(np.uint8(np.clip(bg,0,255))).save(OUT/'atmosphere.png')
    far=Painting()
    # Recessed architectural silhouettes, with genuinely connected vaults and piers.
    for x,width in [(-70,182),(170,83),(416,115),(800,103),(1046,120),(1280,150)]:
        masonry(far,x,-100,width,870,'#334f60',int(x+200),38)
        for inset in [14,width-24]:far.shape([(x+inset,-90),(x+inset+7,-90),(x+inset+7,700),(x+inset,700)],'#416074',2,1)
    for x,width in [(72,105),(245,175),(530,270),(905,145),(1162,118)]:
        for course in range(3):
            rr=width*.5+18-course*13;cy=210
            for i in range(16):
                a=math.pi+i*math.pi/16;b=a+math.pi/16-.015
                far.shape([(x+width*.5+math.cos(a)*rr,cy+math.sin(a)*rr),(x+width*.5+math.cos(b)*rr,cy+math.sin(b)*rr),(x+width*.5+math.cos(b)*(rr-12),cy+math.sin(b)*(rr-12)),(x+width*.5+math.cos(a)*(rr-12),cy+math.sin(a)*(rr-12))],'#39576b',3,1.2)
    for y in [294,501,760]:masonry(far,-100,y,1500,28,'#344f5f',y,16)
    far.finish('far-vaults',.50).filter(ImageFilter.GaussianBlur(1.5)).save(OUT/'far-vaults.png')

    middle=Painting()
    # Mechanisms have different scales and decay, with one intact observatory as the focus.
    for cx,cy,r,seed,broken in [(265,306,141,11,True),(647,286,220,9,False),(1057,300,151,41,True)]:
        masonry(middle,cx-25,cy+r-9,50,500,'#3c5665',seed,23)
        ring(middle,cx,cy,r,seed,broken)
    # A supported, broken bridge sits behind the active wheel.
    for start,end,y in [(25,441,447),(861,1290,438)]:
        masonry(middle,start,y,end-start,30,'#476171',start,19)
        for x in range(start+35,end,125):masonry(middle,x,y+30,34,410,'#304b5a',x,29)
    middle.finish('instrument-terraces',.04)

    close=Painting()
    cliffs=[
      [(-128,45),(155,40),(181,101),(222,140),(268,174),(270,194),(213,218),(229,271),(178,330),(128,370),(144,425),(84,450),(110,518),(176,619),(100,705),(-128,710)],
      [(195,713),(248,622),(294,588),(343,574),(365,551),(434,554),(450,595),(491,699),(440,760)],
      [(827,711),(853,600),(881,553),(870,515),(892,493),(945,494),(970,535),(1013,562),(1059,693)],
      [(995,715),(1025,657),(1062,610),(1127,607),(1168,655),(1189,724)],
      [(1400,97),(1265,128),(1211,171),(1169,212),(1190,245),(1233,259),(1243,270),(1169,280),(1197,344),(1278,386),(1255,489),(1400,560)]
    ]
    for j,poly in enumerate(cliffs):
        close.shape(poly,'#3a515d' if j%2 else '#425c66',23,25,3.2)
        # Chiselled contour cracks follow the mass rather than outlining identical pebbles.
        for k in range(15):
            r=random.Random(j*100+k);cx=sum(p[0] for p in poly)/len(poly);cy=sum(p[1] for p in poly)/len(poly)
            x=cx+r.uniform(-40,40);y=cy+r.uniform(-70,70)
            close.line([(x-14,y-28),(x+6,y-7),(x,y+9),(x+26,y+22)],(19,36,46,105),1.2)
    # Broad slopes and overlapping strata anchor minerals; no display-plinth repetition.
    sites=[(86,405,67,20),(394,556,92,25),(918,495,40,12),(1090,609,67,22),(1200,270,72,22),(250,190,44,13)]
    for j,(x,y,h,w) in enumerate(sites):
        leftward=j in [0,1,5]
        extent=170 if j in [0,4] else 105
        for k in range(3):
            rx=x+math.sin(k*2.4+j)*extent*.20;ry=y+17+k*22
            rock(close,rx,ry,55+(k%3)*16,48+(k%2)*18,'#4d6871' if k%3 else '#58727a',j*12+k)
        for i in range([4,6,3,5,4,3][j]):
            xx=x+(i-1.5)*w*.67;hh=h*(.36+((i*7+j*3)%11)/15)
            crystal(close,xx,y+3,hh,w*(.5+((i*3)%5)*.13),(i-2)*4)
            for k in range(2):rock(close,xx+(k-.5)*w*.6,y+6,w*.75,9,'#56757c',j*20+i*3+k)
    # Side buttresses and a dark subterranean distance. No false ledges beneath the real pit.
    for x,y,w,h in [(-102,468,142,370),(1240,360,140,530),(-30,747,230,190),(1050,769,250,210)]:
        masonry(close,x,y,w,h,'#374f5a',x+1000,27)
        for k in range(5):rock(close,x+k*w/5,y+4,60,33,'#536970',k+88)
    # Organic roots/moss soften the roof and edge silhouettes, kept outside the play corridor.
    for anchor in [-12,34,1250,1291]:
        for j in range(6):
            points=[(anchor+math.sin(k*.7+j)*13, -20+k*23) for k in range(6+j)]
            close.line(points,(24,48,48,225),3.4-j*.3)
            for x,y in points[2:]:
                close.shape([(x,y),(x+10,y+4),(x+15,y-1),(x+6,y-3)],'#395d58',1,.6)
    close.finish('rooted-foreground')

    # A neutral high-resolution stone material for the live 3D collision board.
    size=512;n=NOISE[:size,:size];f=FINE[:size,:size]
    base=np.array([158,169,172])[None,None,:]*(.76+n[...,None]*.38)
    stains=np.maximum(0.,gaussian_filter(np.random.default_rng(42).random((size,size)),14)-.503)*7
    base*=1.-stains[...,None]
    Image.fromarray(np.uint8(np.clip(base,0,255))).save(OUT/'limestone-albedo.png')
    height=gaussian_filter(n,1)*2+f*.12;gy,gx=np.gradient(height)
    norm=np.stack((-gx*12,gy*12,np.ones_like(gx)),axis=2);norm/=np.linalg.norm(norm,axis=2,keepdims=True)
    Image.fromarray(np.uint8(np.clip((norm*.5+.5)*255,0,255))).save(OUT/'limestone-normal.png')
    manifest={'authorship':'local deterministic relief painting; no reference pixels','logical_size':[1536,1024],'bleed':[128,86],'scale':S,'sites':[{'x':x,'y':y,'height':h,'width':w} for x,y,h,w in sites], 'layers':['atmosphere','far-vaults','instrument-terraces','rooted-foreground'],'hero_center':[647,286],'hero_radius':220}
    (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    # A plain art plate helps inspect composition before native integration.
    plate=Image.open(OUT/'atmosphere.png').convert('RGBA')
    for name in ['far-vaults','instrument-terraces','rooted-foreground']:plate.alpha_composite(Image.open(OUT/(name+'.png')))
    crop=plate.crop((int(OX*S),int(OY*S),int((OX+1280)*S),int((OY+852)*S)))
    Path('artifacts/godot').mkdir(parents=True,exist_ok=True);crop.save('artifacts/godot/hybrid-art-plate.png')
    print('Authored four layered observatory paintings and live limestone maps.')

if __name__=='__main__':main()
