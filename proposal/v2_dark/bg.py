from PIL import Image, ImageDraw, ImageFilter
import numpy as np
D=200; W,H=int(13.333*D),int(7.5*D)
S='/tmp/claude-0/-home-user-YOUNMOON-APP/6e384bc8-2acc-5a3a-b377-d32416756df6/images/'
def hx(h): return tuple(int(h[i:i+2],16) for i in (0,2,4))
def base(c1,c2=None):
    if not c2: return Image.new('RGB',(W,H),hx(c1))
    a=np.linspace(0,1,H)[:,None,None]; g=np.array(hx(c1))*(1-a)+np.array(hx(c2))*a
    return Image.fromarray(np.repeat(g,W,1).astype('uint8'))
def fit(im,w,h):
    r=max(w/im.width,h/im.height); im=im.resize((int(im.width*r)+1,int(im.height*r)+1),Image.LANCZOS)
    l=(im.width-w)//2; t=(im.height-h)//2; return im.crop((l,t,l+w,t+h))
def place(bgim,src,x,y,w,h,fade=None,alpha=1.0,dark=0.0):
    if isinstance(src,str): src=Image.open(src).convert('RGB')
    X,Y,Wp,Hp=[int(v*D) for v in (x,y,w,h)]
    p=fit(src,Wp,Hp)
    if dark: p=Image.blend(p,Image.new('RGB',p.size,(15,18,24)),dark)
    m=np.ones((Hp,Wp))*alpha
    for side,amt in (fade or {}).items():
        n=int(amt*D)
        r=np.linspace(0,1,n)**1.4
        if side=='l': m[:,:n]*=r[None,:]
        if side=='r': m[:,-n:]*=r[::-1][None,:]
        if side=='t': m[:n,:]*=r[:,None]
        if side=='b': m[-n:,:]*=r[::-1][:,None]
    bgim.paste(p,(X,Y),Image.fromarray((m*255).astype('uint8')))
    return bgim
I='img/'
b=base('1B1E23'); place(b,I+'cover.jpg',5.6,0,7.73,7.5,{'l':3.0}); b.save('bg/s01.jpg',quality=90)
b=base('1B1E23'); place(b,I+'rack.jpg',0,0,8.9,7.5,{'r':1.5},dark=0.72); b.save('bg/s02.jpg',quality=90)
b=base('1E2126'); place(b,I+'cctv.jpg',7.0,0,6.33,5.6,{'l':2.2,'b':1.2}); b.save('bg/s03.jpg',quality=90)
b=base('22324E','0F1828'); place(b,I+'ov_bld.jpg',4.62,1.45,4.1,5.6,{'l':0.6,'r':0.6,'t':0.6,'b':0.8}); b.save('bg/s04.jpg',quality=90)
b=base('13213A','0B1424'); place(b,I+'card_bld.jpg',7.5,0,5.83,2.3,{'l':3,'b':1.2},alpha=0.45); b.save('bg/s06.jpg',quality=90)
b=base('EAF0F6'); place(b,I+'eng_up.jpg',6.0,0,7.33,5.3,{'l':2.5,'b':1.0}); b.save('bg/s12.jpg',quality=90)
b=base('1D2C46','111B2D'); place(b,I+'laptop.jpg',5.3,1.25,4.6,3.9,{'l':1.0,'r':1.0,'t':.6,'b':.6}); b.save('bg/s13.jpg',quality=90)
b=base('1C2940','111A2B'); place(b,I+'hospital.jpg',5.8,0,7.53,5.4,{'l':2.6,'b':1.2}); b.save('bg/s14.jpg',quality=90)
sun=Image.open(S+'22.webp').convert('RGB').crop((860,548,1672,941)); sun=sun.resize((sun.width*2,sun.height*2),Image.LANCZOS)
b=base('1C2940','0F1727'); place(b,sun,4.6,3.2,8.73,4.3,{'l':2.4,'t':1.0}); b.save('bg/s18.jpg',quality=90)
b=base('F4F6F9'); place(b,I+'card_bld.jpg',8.6,0,4.73,2.0,{'l':2.6,'b':1.1},alpha=0.55); b.save('bg/light.jpg',quality=90)
b=base('F4F6F9'); b.save('bg/plain.jpg',quality=90)
print('ok')
b=base('F4F6F9'); place(b,I+'eng_rack.jpg',7.0,0,6.33,4.6,{'l':2.6,'b':1.4}); b.save('bg/s05.jpg',quality=90)
b=base('F4F6F9'); place(b,I+'meeting.jpg',0,3.0,6.2,4.5,{'r':1.6,'t':1.4}); b.save('bg/s09.jpg',quality=90)
b=base('EEF3F8'); place(b,I+'glass.jpg',0,0,6.4,7.5,{'r':1.8}); 
a=np.array(b).astype(float); X=np.linspace(0,1,W)[None,:,None]; ov=np.array(hx('15233D'))
m=np.clip(1-(X*13.333-3.2)/2.4,0,1)*0.86; m=np.where(X*13.333<6.4,m,0)
a=a*(1-m)+ov*m; Image.fromarray(a.astype('uint8')).save('bg/s17.jpg',quality=90)
lg=Image.open('/tmp/claude-0/s/589433339373/scratchpad/rev3/x/ppt/media/image18.png').convert('RGBA')
lg.save('img/logo_n.png'); w=np.array(lg); w[...,:3]=255; Image.fromarray(w).save('img/logo_w.png')
print('ok2')
