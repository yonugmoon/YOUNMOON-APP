from PIL import Image
import numpy as np
def hexrgb(h): return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
def make(src,col,fx=0.5,fy=0.5,solid=0.40,end=0.78,W=1920,H=1080):
    im=Image.open('img/'+src).convert('RGB'); iw,ih=im.size
    s=max(W/iw,H/ih); im=im.resize((round(iw*s),round(ih*s)),Image.LANCZOS)
    nw,nh=im.size; x=int((nw-W)*fx); y=int((nh-H)*fy); im=im.crop((x,y,x+W,y+H))
    a=np.asarray(im).astype(float); c=hexrgb(col)
    xs=np.linspace(0,1,W); t=np.clip((end-xs)/(end-solid),0,1)**0.9
    t=t[None,:,None]*np.ones((H,1,1))
    out=a*(1-t)+c*t
    return Image.fromarray(out.astype('uint8'))
jobs={'f01':('cover.jpg','15181D',0.5,0.45),'f02':('glass.jpg','F5F1EB',0.5,0.4),'f03':('cctv.jpg','F3F0EB',0.5,0.4),
'f05':('eng_up.jpg','F4F6F9',0.5,0.4),'f06':('r_rack.jpg','16233A',0.5,0.4),'f09':('meter_pro.jpg','15181D',0.5,0.5),
'f10':('servers.jpg','16233A',0.5,0.5),'f12':('report.jpg','16233A',0.5,0.5),'f14':('card_bld.jpg','F4F6F9',0.5,0.5),
'f15':('r_roof.jpg','F4F6F9',0.5,0.45),'f16':('rack.jpg','16233A',0.5,0.5),'f17':('hospital.jpg','16233A',0.5,0.45),
'f18':('r_panel.jpg','F4F6F9',0.5,0.4),'f19':('card_bld.jpg','15181D',0.5,0.5),'f20':('sunset.jpg','15181D',0.5,0.6)}
for k,(src,col,fx,fy) in jobs.items(): make(src,col,fx,fy).save('fimg/'+k+'.jpg',quality=92)
print('ok')
