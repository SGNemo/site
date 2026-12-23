"""Rechnet aus dem Atlas von End my suffering dieselbe Szene zweimal: ohne Licht (nur Tuschestriche) und voll beleuchtet.
Die Formeln sind die des Spiels (src/game/shaders.ts): c Farbe, l Licht, t Tusche, s Umriss, x/y Richtung der Fläche."""
import json
import numpy as np
from PIL import Image

A = ''  # assets-Ordner des Spiels
J, T, B = {}, {}, {}


def lade_spiel(ordner):
    global A
    A = f'{ordner}/assets/'
    J.update(json.load(open(A + 'atlas.json')))
    T.update({n: lade(n) for n in ('fig', 'umg')})
    B.update(lade('boden_wald'))


sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
N=np.array([.012,.012,.02]); P=np.array([.86,.85,.80]); W=np.array([.75,.80,.95])
def lade(n):
    r={}
    for k in 'cstlxy':
        try:i=Image.open(A+f'{n}_{k}.webp').convert('RGB')
        except: continue
        r[k]=i
    g=r['t'].size
    return {k:np.asarray(i.resize(g,1),dtype=np.float32)/255 for k,i in r.items()}
def sprite(name):
    at='umg' if name in J['umg']['f'] else 'fig'
    x,y,w,h,ax,ay=J[at]['f'][name]; t={k:v[y:y+h,x:x+w] for k,v in T[at].items()}
    s=t['s'][...,0]; a=np.clip(s*2-1,0,1); ol=np.clip(s*2,0,1); rgb=t['c']; l_=t['l'][...,0]/.8; gl=sst(1.1,1.2,l_)*a; sh=np.minimum(l_,1); th=t['t'][...,0]/.8
    nx=t['x'][...,0]*2-1; ny=t['y'][...,0]*2-1
    seite=np.clip(.62+.38*(-ny)+.25*nx,.25,1.1)
    e=lambda v:v[...,None]
    if at=='umg':
        tn=sh*(.52+.45*rgb.mean(-1)); w0=sst(-.12,.12,tn-th)*sst(.03,.12,tn)
        d=N*.6+W*e(w0*.34*a)
        w1=sst(-.12,.12,tn+.4*seite-th); li=rgb*e(1.35*seite*(.40+.70*sh)*(.42+.72*w1)*a)
    else:
        lum=(rgb*[.3,.55,.15]).sum(-1); tn=sh*(.66+.52*lum); w0=sst(-.13,.13,tn-th)*sst(.04,.14,tn)
        rim=np.clip(ol*4-sum(np.roll(ol,q,x) for q,x in((1,0),(-1,0),(1,1),(-1,1))),0,1)
        d=N+P*e(w0*(.30+.44*np.clip(tn,0,1))*.72*a+rim*.45)
        w1=sst(-.13,.13,tn+.42*(.4+.6*sh)-th); li=rgb*e(1.75*(.35+.65*sh)*(.42+.72*w1)*a*(.7+.35*seite))+P*e(rim*.22)
    d=d*e(1-gl)+rgb*e(gl); li=li*e(1-gl)+rgb*e(gl)
    return np.clip(d,0,1),np.clip(li,0,1),ol,(ax,ay)
def boden():
    sh=B['l'][...,0]/.8; th=B['t'][...,0]/.8; c=B['c']
    tn=sh*.36; w=sst(-.10,.10,tn-th)*sst(.02,.10,tn); d=N+W*(w*.2)[...,None]
    w1=sst(-.14,.14,sh*.55+.45-th*.95); li=c*((.3+.95*.8)*(.45+.65*sh)*(.5+.62*w1))[...,None]*1.25
    return d,np.clip(li,0,1)
def bau(dinge,g=(1920,1080),horizont=430):
    d,l=[x.copy() for x in boden()]
    yy=np.arange(g[1])[:,None,None]; f=sst(horizont-60,horizont+190,yy); d=d*f+N*.7*(1-f); l=l*f+np.array([.05,.09,.13])*(1-f)
    for n,x,y,s,flip in sorted(dinge,key=lambda q:q[2]):
        a=sprite(n); h,w=a[2].shape; sz=(max(1,int(w*s)),max(1,int(h*s)))
        tief=np.clip((y-300)/420,.35,1)
        def z(m): 
            im=Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).resize(sz,3); return np.asarray(im.transpose(0) if flip else im,dtype=np.float32)/255
        dd,ll,al=z(a[0]),z(a[1]),z(a[2]); ax=(w-a[3][0] if flip else a[3][0])*s; X=int(x-ax);Y=int(y-a[3][1]*s)
        x0,y0,x1,y1=max(0,X),max(0,Y),min(g[0],X+sz[0]),min(g[1],Y+sz[1])
        if x1<=x0 or y1<=y0: continue
        q=(slice(y0-Y,y1-Y),slice(x0-X,x1-X)); r=(slice(y0,y1),slice(x0,x1)); m=al[q][...,None]
        d[r]=d[r]*(1-m)+dd[q]*m*tief; l[r]=l[r]*(1-m)+ll[q]*m*(.45+.55*tief)
    return d,np.clip(l,0,1)
