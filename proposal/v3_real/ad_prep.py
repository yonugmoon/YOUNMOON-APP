from PIL import Image, ImageEnhance
import numpy as np, json
I='img/'; O='ad_img/'
def hexrgb(h): return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
def make(src, W, H, side, color, fade=0.45, fx=0.5, fy=0.5):
    im=Image.open(I+src).convert('RGB'); iw,ih=im.size
    s=max(W/iw,H/ih); nw,nh=round(iw*s),round(ih*s)
    im=im.resize((nw,nh),Image.LANCZOS)
    x=int((nw-W)*fx); y=int((nh-H)*fy); im=im.crop((x,y,x+W,y+H))
    a=np.asarray(im).astype(float); c=hexrgb(color)
    if side=='b': t=np.linspace(0,1,H)[:,None]; t=np.clip((t-(1-fade))/fade,0,1)[...,None]*np.ones((1,W,1))
    elif side=='l': t=np.linspace(1,0,W)[None,:]; t=np.clip((t-(1-fade))/fade,0,1)[...,None]*np.ones((H,1,1))
    elif side=='r': t=np.linspace(0,1,W)[None,:]; t=np.clip((t-(1-fade))/fade,0,1)[...,None]*np.ones((H,1,1))
    t=t**1.3
    out=a*(1-t)+c*t
    return Image.fromarray(out.astype('uint8'))
jobs={
 'a1v':('r_rack.jpg',1080,1300,'b','1B2B45',0.5,0.5,0.35),
 'a1h':('r_rack.jpg',1080,1080,'l','1B2B45',0.45,0.5,0.4),
 'a2v':('r_panel.jpg',1080,800,'b','F7F3EE',0.45,0.5,0.4),
 'a2h':('r_panel.jpg',760,1080,'r','F7F3EE',0.4,0.5,0.4),
 'a4v':('r_roof.jpg',1080,1000,'b','F26B1F',0.5,0.5,0.4),
 'a4h':('r_roof.jpg',1000,1080,'l','F26B1F',0.45,0.5,0.4),
}
sz={}
if __name__=="__main__":
  for k,(src,W,H,side,col,f,fx,fy) in jobs.items():
    im=make(src,W,H,side,col,f,fx,fy); im.save(O+k+'.jpg',quality=93); sz[k]=[W,H]
  json.dump(sz,open(O+'sizes.json','w')); print('ok')
