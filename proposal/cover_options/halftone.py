import numpy as np
from PIL import Image, ImageDraw
W,H=2666,1500
def curve(x):  # band centre (fraction of H) for x in 0..1
    return 0.56+0.07*np.sin(np.pi*(x*1.25-0.05))*1.0-0.30*np.clip(x-0.35,0,1)**1.6*1.9
def width(x): return 0.13-0.07*x
def render(bg,fg,out,grid=16,rmax=7.2,dense=1.0,fg2=None):
    im=Image.new('RGB',(W,H),bg); dr=ImageDraw.Draw(im)
    xs=np.arange(grid/2,W,grid); ys=np.arange(grid/2,H,grid)
    for x in xs:
        fx=x/W; c=curve(fx); w=width(fx)
        for y in ys:
            fy=y/H
            d=(fy-c)/w
            band=np.exp(-d*d)*(0.35+0.65*np.clip(1-fx*0.6,0,1))
            # softer secondary band below
            d2=(fy-(c+0.16+0.05*fx))/(w*1.6); band2=0.45*np.exp(-d2*d2)*np.clip(1-fx*1.3,0,1)
            # top-left corner field fading
            corner=dense*np.clip(1-np.hypot(fx/0.55,fy/0.75),0,1)**1.3*0.8
            v=max(band,band2,corner)
            r=rmax*v
            if r>0.9:
                col=fg if (fg2 is None) else tuple(int(fg[i]+(fg2[i]-fg[i])*fx) for i in range(3))
                dr.ellipse([x-r,y-r,x+r,y+r],fill=col)
    # sparse dot grid
    for x in np.arange(grid*4,W,grid*8):
        for y in np.arange(grid*4,H,grid*8):
            dr.ellipse([x-2.2,y-2.2,x+2.2,y+2.2],fill=fg if fg2 is None else fg2)
    im.save(out,quality=92)
render((143,143,146),(104,104,108),'ht_gray.jpg')
render((21,42,96),(46,86,160),'ht_navy.jpg',fg2=(95,168,220))
render((245,247,250),(196,206,224),'ht_white.jpg',fg2=(110,170,225))
