from PIL import Image, ImageDraw
import numpy as np, glob, os
D=200
def grid(im, dark):
    im=im.convert('RGBA'); ov=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(ov)
    c=(255,255,255,30) if dark else (27,43,69,26); c2=(255,255,255,62) if dark else (27,43,69,55)
    step=int(0.5*D)
    for i,x in enumerate(range(0,im.width,step)): d.line([(x,0),(x,im.height)],fill=c2 if i%4==0 else c,width=1)
    for i,y in enumerate(range(0,im.height,step)): d.line([(0,y),(im.width,y)],fill=c2 if i%4==0 else c,width=1)
    # small cross marks
    for x in range(0,im.width,step*4):
        for y in range(0,im.height,step*4):
            d.line([(x-10,y),(x+10,y)],fill=(242,107,31,120),width=2); d.line([(x,y-10),(x,y+10)],fill=(242,107,31,120),width=2)
    return Image.alpha_composite(im,ov).convert('RGB')
def arcs(im, dark):
    im=im.convert('RGBA'); ov=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(ov)
    cx,cy=im.width+int(0.6*D), im.height+int(0.8*D)
    for k,r in enumerate(range(int(2.2*D),int(9.5*D),int(0.55*D))):
        col=(242,107,31,200) if k in (3,9) else ((255,255,255,48) if dark else (27,43,69,40))
        d.ellipse([cx-r,cy-r,cx+r,cy+r],outline=col,width=5 if k in (3,9) else 2)
    if dark:
        x0=int(5.2*D); d.line([(x0+int(1.4*D),0),(x0,im.height)],fill=(242,107,31,230),width=6); d.line([(x0+int(1.75*D),0),(x0+int(0.35*D),im.height)],fill=(255,255,255,70),width=2)
    return Image.alpha_composite(im,ov).convert('RGB')
dark={'s01','s02','s03','s04','s06','s13','s14','s17','s18'}
for th,fn in (('B',arcs),('C',grid)):
    os.makedirs('bg_'+th,exist_ok=True)
    for f in glob.glob('bg/*.jpg'):
        n=os.path.basename(f)[:-4]; im=Image.open(f)
        if th=='B' and n in ('light','plain','s05','s09','s12'):
            a=np.array(im).astype(int); m=(np.abs(a-[244,246,249]).max(-1)<6); a[m]=[255,255,255]; im=Image.fromarray(a.astype('uint8'))
        fn(im, n in dark).save(f'bg_{th}/{n}.jpg',quality=90)
print('ok')
