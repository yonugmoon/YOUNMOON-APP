from PIL import Image
import numpy as np
W,H=1920,1080; col=np.array([0xF4,0xF6,0xF9],float)
im=Image.open('img/ov2.jpg').convert('RGB'); iw,ih=im.size
im=im.crop((0,0,int(iw*0.9),ih-6))
s=H/im.size[1]; im=im.resize((round(im.size[0]*s),H),Image.LANCZOS)
canvas=Image.new('RGB',(W,H),(0xF4,0xF6,0xF9)); canvas.paste(im,(W-im.size[0],0))
a=np.asarray(canvas).astype(float)
xs=np.linspace(0,1,W); t=np.clip((0.64-xs)/(0.64-0.40),0,1)**0.9
t=t[None,:,None]
Image.fromarray((a*(1-t)+col*t).astype('uint8')).save('fimg/f15.jpg',quality=93)
print(im.size)
