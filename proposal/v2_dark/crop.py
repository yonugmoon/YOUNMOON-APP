from PIL import Image, ImageFilter, ImageEnhance
import json
S='/tmp/claude-0/-home-user-YOUNMOON-APP/6e384bc8-2acc-5a3a-b377-d32416756df6/images/'
C={
 'cover':(16,(440,0,830,462)),
 'cctv':(16,(560,478,835,760)),
 'rack':(16,(1300,478,1672,745)),
 'eng_tab':(17,(380,0,835,325)),
 'meter':(17,(1250,45,1530,322)),
 'report':(17,(1240,478,1672,790)),
 'eng_up':(18,(500,535,800,755)),
 'laptop':(18,(1170,510,1460,770)),
 'hospital':(19,(420,45,700,300)),
 'sunset':(22,(1000,548,1672,765)),
 'glass':(22,(380,0,640,462)),
 'card_cctv':(22,(680,205,900,325)),'card_lap':(22,(880,205,1120,325)),'card_bld':(22,(1130,205,1370,325)),'card_leaf':(22,(1370,205,1620,325)),
 'ov_bld':(20,(640,210,1060,800)),
 'ov1':(20,(470,225,650,375)),'ov2':(20,(320,410,560,565)),'ov3':(20,(400,605,640,765)),'ov4':(20,(1020,215,1290,375)),'ov5':(20,(1125,400,1290,565)),'ov6':(20,(1035,605,1355,770)),
 'eng_rack':(21,(980,0,1450,390)),'equip':(21,(1375,665,1645,895)),'servers':(21,(300,668,505,830)),'thermo_s':(21,(845,668,1045,895)),
 'j1':(23,(0,320,570,650)),'j2':(23,(560,320,1140,650)),'j3':(23,(1130,320,1672,650)),'tabapp':(23,(1335,745,1672,941)),
 'plan':(24,(95,330,890,730)),'mdf':(24,(1130,322,1300,485)),
 'thermo_eng':(25,(0,312,740,730)),'th_ok':(25,(742,190,1144,495)),'th_ng':(25,(1158,190,1532,495)),
 'meeting':(26,(0,370,640,830)),
 'ground':(27,(910,390,1278,606)),
 'twin':(28,(345,330,1135,812)),
 'st1':(19,(865,640,1035,735)),'st2':(19,(1030,640,1195,735)),'st3':(19,(1190,640,1355,735)),'st4':(19,(1350,640,1500,735)),'st5':(19,(1495,640,1652,735)),
}
info={}
for k,(n,b) in C.items():
    im=Image.open(f'{S}{n}.webp').convert('RGB').crop(b)
    w,h=im.size
    if w<900:
        f=2 if w>=300 else 3
        im=im.resize((w*f,h*f),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2,60,2))
    im.save(f'img/{k}.jpg',quality=92); info[k]=im.size
json.dump(info,open('img/sizes.json','w'))
# contact sheet
ks=list(C); cols=6; tw,th=280,180
sh=Image.new('RGB',(cols*tw,((len(ks)+cols-1)//cols)*(th+20)),'white')
from PIL import ImageDraw
d=ImageDraw.Draw(sh)
for i,k in enumerate(ks):
    im=Image.open(f'img/{k}.jpg'); im.thumbnail((tw-6,th-6))
    x,y=(i%cols)*tw,(i//cols)*(th+20); sh.paste(im,(x+3,y+3)); d.text((x+4,y+th),k,fill='black')
sh.save('crops.png')
