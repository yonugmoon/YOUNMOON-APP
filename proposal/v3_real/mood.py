from PIL import Image, ImageOps
import numpy as np, glob, os
def gray(im):
    g=ImageOps.grayscale(im); return Image.merge('RGB',(g,g,g))
def cool(im):
    a=np.array(im).astype(float); a[...,0]*=0.86; a[...,1]*=0.97; a[...,2]=np.minimum(255,a[...,2]*1.08+6)
    return Image.fromarray(a.clip(0,255).astype('uint8'))
for m,fn in (('M2',gray),('M3',cool)):
    for d in ('img','bg'):
        os.makedirs(f'{d}_{m}',exist_ok=True)
        for f in glob.glob(f'{d}/*'):
            n=os.path.basename(f)
            if f.endswith('.jpg'): fn(Image.open(f).convert('RGB')).save(f'{d}_{m}/{n}',quality=90)
            elif f.endswith('.png'): Image.open(f).save(f'{d}_{m}/{n}')
            else: open(f'{d}_{m}/{n}','wb').write(open(f,'rb').read())
print('ok')
