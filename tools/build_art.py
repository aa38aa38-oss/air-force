"""把 art_src/ 的 Gemini 原圖去背、切割、壓縮成遊戲用的 art/*.webp"""
import os, colorsys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');S=os.path.join(R,'art_src');O=os.path.join(R,'art')
def load(n): return Image.open(os.path.join(S,f'ag_{n}.png')).convert('RGB')
def key(im):
    a=np.asarray(im).astype(float);r,g,b=a[...,0],a[...,1],a[...,2];m=np.maximum(r,b)
    al=1-np.clip((g-m-25)/130,0,1);al[al<.12]=0
    g2=np.minimum(g,m)
    out=np.dstack([r,g2,b,al*255]).clip(0,255).astype('uint8')
    # 只留主要區塊,去掉小雜點
    lab,n=nd.label(al>.3)
    if n:
        sz=nd.sum(al>.3,lab,range(1,n+1));keep=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>60])
        out[~nd.binary_dilation(keep,iterations=4),3]=0
    return Image.fromarray(out,'RGBA')
def trim(im): return im.crop(im.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox())
def save(im,n,w=None,q=86):
    if w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(os.path.join(O,n+'.webp'),quality=q,method=6);print(n,im.size,os.path.getsize(os.path.join(O,n+'.webp'))//1024,'KB')
def cells(n,k,names,w):
    im=key(load(n));c=im.width/k
    for i,nm in enumerate(names):
        x,y=i%k,i//k;p=trim(im.crop((round(x*c),round(y*c),round((x+1)*c),round((y+1)*c))))
        if nm=='carrier':  # 主角是橘色,中 BOSS 改成青藍色避免混淆
            h,s,v=Image.merge('RGB',p.split()[:3]).convert('HSV').split();q=Image.merge('HSV',(h.point(lambda z:(z+115)%256),s,v)).convert('RGB');q.putalpha(p.getchannel('A'));p=q
        save(p,nm,w.get(nm,w[0]))
save(trim(key(load('player'))),'player',260)
cells('ships',2,['ship2','ship3','ship4'],{0:260})
cells('enemies',3,['bird','hawk','drone','tank','turret','balloon','mine','gunship','manta'],{0:190,'turret':110,'tank':130,'mine':150})
cells('mids',2,['carrier','sub','spider','bomber'],{0:400,'sub':200})
for i in range(1,6): save(trim(key(load(f'boss{i}'))),f'boss{i}',620 if i!=2 else 540)
for i in range(1,6):
    a=np.asarray(load(f'bg{i}').crop((3,3,753,1341))).astype(float);B=150;t=np.linspace(0,1,B)[:,None,None];t=t*t*(3-2*t)
    o=a[:-B].copy();o[:B]=a[:B]*t+a[-B:]*(1-t);save(Image.fromarray(o.astype('uint8')),f'bg{i}',720,80)
save(load('title'),'title',720,84)
for f,n in [('pilot','pilot'),('pilot2','pilot2'),('pilot3','pilot3'),('pilot4','pilot4')]:
    if not os.path.exists(os.path.join(S,f'ag_{f}.png')): continue
    p=load(f);h=p.width//2
    for i,nm in enumerate(['smug','shout','hurt','alarm']):
        x,y=i%2*h,i//2*h;save(p.crop((x+40,y+30,x+h-40,y+h-50)),f'{n}_{nm}',180)
