from PIL import Image
import json
M='/tmp/claude-0/s/589433339373/scratchpad/v19/x/ppt/media/'
def flat(f):
    im=Image.open(M+f)
    if im.mode=='RGBA':
        bg=Image.new('RGB',im.size,'white'); bg.paste(im,mask=im.getchannel('A')); return bg
    return im.convert('RGB')
C={
 'r_panel':('image-17-3.jpg',(0,600,1932,2000)),
 'r_rack':('image-17-5.jpg',(0,900,1932,2300)),
 'r_roof':('image-17-1.jpg',(0,800,1932,2200)),
 'r_j1':('image-17-3.jpg',(0,700,1932,1666)),
 'r_j2':('image-17-5.jpg',(0,950,1932,1916)),
 'r_j3':('image-17-1.jpg',(0,820,1932,1786)),
 'r_st2':('image-17-3.jpg',(0,700,1932,1864)),
 'r_st5':('image-17-5.jpg',(0,1000,1932,2164)),
 'r_hand':('image-11-1.png',(1150,380,1920,700)),
 'r_app':('image-14-1.png',None),
 'r_dash':('image-19-5.png',None),
 'r_plan':('image-28-1.png',None),
}
sz=json.load(open('img/sizes.json'))
for k,(f,b) in C.items():
    im=flat(f)
    if b: im=im.crop(b)
    if im.width>1600: im=im.resize((1600,int(im.height*1600/im.width)),Image.LANCZOS)
    im.save(f'img/{k}.jpg',quality=90); sz[k]=im.size
json.dump(sz,open('img/sizes.json','w')); print('ok')
