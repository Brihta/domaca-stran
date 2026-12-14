"""Feniks, nivo 5: izvirnik je pokončen in plameni segajo do robov, zato ga kadriraj.py
odreže (krila zgoraj, rep spodaj). Tu ga postavimo na kvadratno ozadje z mehkim prehodom ob robovih.
Uporaba: python3 orodja/feniks5.py "viri/Modri feniks/5.jpeg" assets/junaki/modri-feniks/nivo_5.jpg
"""
import sys, statistics
from PIL import Image
izvor, cilj = sys.argv[1], sys.argv[2]
src=Image.open(izvor).convert('RGB'); W,H=src.size; px=src.load()
def sat(c):
    mx,mn=max(c),min(c); return 0 if mx==0 else (mx-mn)/mx
S=1264; TOP=70; OX=(S-W)//2
cols=[]
for y in range(H):
    pts=[px[x,y] for x in range(0,W,2) if sat(px[x,y])<0.17]
    cols.append(tuple(statistics.median(p[k] for p in pts) for k in range(3)) if len(pts)>20 else None)
first=next(c for c in cols if c); last=first
for y in range(H):
    if cols[y] is None: cols[y]=last
    else: last=cols[y]
R=120; sm=[]
for y in range(H):
    a=cols[max(0,y-R):y+R+1]; sm.append(tuple(int(sum(c[k] for c in a)/len(a)) for k in range(3)))
bg=Image.new('RGB',(S,S))
for y in range(S):
    bg.paste(sm[min(H-1,max(0,y-TOP))],(0,y,S,y+1))
F=90
mask=Image.new('L',(W,H),255); m=mask.load()
for y in range(H):
    for x in range(W):
        d=min(x, W-1-x, y)
        if d<F: m[x,y]=int(255*(d/F)**1.3)
bg.paste(src,(OX,TOP),mask)
bg.resize((520,520),Image.LANCZOS).save(cilj,'JPEG',quality=86,optimize=True)
