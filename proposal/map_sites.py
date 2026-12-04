import json, math
from PIL import Image, ImageDraw
from shapely.geometry import shape, MultiPolygon, box as sbox
from shapely.ops import unary_union
exec(open('map2.py').read().split("lon0,lon1")[0])  # builds G
S=json.load(open('sites.json'))
k=math.cos(math.radians(36))
def hx(h,a=255): return tuple(int(h[i:i+2],16) for i in (0,2,4))+(a,)
def tint(h,a=0.5):
    c=hx(h); return tuple(int(c[i]*a+255*(1-a)) for i in range(3))+(255,)
def polys(g): return list(g.geoms) if isinstance(g,MultiPolygon) else [g]
TYPE={'공공기관':'152A60','KT':'E60012','병원':'17A2A8','민간기업':'E07B00','학교':'6D2E9E'}
def render(bounds,W,colors,out,dot,dotcol=None,ring=2,sc=2,rect=None,clip=False):
    lon0,lon1,lat0,lat1=bounds; sx=W/((lon1-lon0)*k); H=int((lat1-lat0)*sx)
    P=lambda lon,lat:(((lon-lon0)*k*sx)*sc,((lat1-lat)*sx)*sc)
    im=Image.new('RGBA',(W*sc,H*sc),(0,0,0,0)); dr=ImageDraw.Draw(im)
    win=sbox(lon0,lat0,lon1,lat1)
    for pass_ in (0,1):
        for r,g in G.items():
            gg=g.intersection(win) if clip else g
            for p in polys(gg):
                if p.is_empty or p.geom_type!='Polygon': continue
                pts=[P(*c) for c in p.exterior.coords]
                if pass_==0: dr.polygon(pts,fill=colors.get(r,hx('E6E9EF')))
                elif p.area>0.0005: dr.line(pts,fill=(255,255,255,255),width=2*sc)
    if rect:
        a=P(rect[0],rect[3]); b=P(rect[1],rect[2]); dr.rectangle([a,b],outline=hx('152A60'),width=3*sc)
    for reg,t,n,lat,lon in S:
        x,y=P(lon,lat); r=dot*sc; c=hx(dotcol or TYPE[t])
        rr=r+ring*sc; dr.ellipse([x-rr,y-rr,x+rr,y+rr],fill=(255,255,255,255))
        dr.ellipse([x-r,y-r,x+r,y+r],fill=c)
    bb=(0,0,W*sc,H*sc) if clip else im.getbbox()
    im.crop(bb).save(out)
    w,h=bb[2]-bb[0],bb[3]-bb[1]
    fr=lambda lon,lat:[(P(lon,lat)[0]-bb[0])/w,(P(lon,lat)[1]-bb[1])/h]
    return w/h,fr
NAVY,BLUE,TEAL,PUR,SKY='152A60','0070C0','17A2A8','6D2E9E','5FA8DC'
NAT=(124.55,130.0,33.05,38.65)
col={'seoul':hx(NAVY),'incheon':hx(NAVY),'ggN':hx(NAVY),'ggS':hx(NAVY),'gangwon':hx(PUR),'chung':hx(SKY),'jeolla':hx(TEAL),'jeju':hx(TEAL),'gyeong':tint(PUR,0.6)}
a1,_=render(NAT,1400,col,'cover_sites.png',9,dotcol='E60012',ring=3)
light={r:hx('E3E8F0') for r in G}; light.update({'seoul':hx('CBD5E5'),'incheon':hx('D6DEEA'),'ggN':hx('D6DEEA'),'ggS':hx('D6DEEA')})
CAP=(126.35,127.35,36.98,37.78)
a2,f2=render(NAT,1400,light,'sites_full.png',8,rect=CAP)
a3,f3=render(CAP,1400,light,'sites_cap.png',11,clip=True)
lab={'충청':(126.9,36.8),'경상':(129.05,36.3),'강원':(128.7,38.0),'전라':(127.0,35.45)}
json.dump({'cover':a1,'full':a2,'cap':a3,'capbox':[f2(CAP[0],CAP[3]),f2(CAP[1],CAP[2])],'lab':{k:f2(*v) for k,v in lab.items()},'caplab':{'서울':f3(127.0,37.62),'인천':f3(126.62,37.50),'경기':f3(127.2,37.70)}},open('sites_meta.json','w'),indent=1)
print(a1,a2,a3)
