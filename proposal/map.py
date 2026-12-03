import json, math
from PIL import Image, ImageDraw
W=1400  # px width of canvas
d=json.load(open('/tmp/claude-0/s/589433339373/scratchpad/geo/kr.json'))
lon0,lon1,lat0,lat1=124.55,130.0,33.05,38.65
k=math.cos(math.radians(36))
sx=W/((lon1-lon0)*k); H=int((lat1-lat0)*sx)
def P(lon,lat): return ((lon-lon0)*k*sx,(lat1-lat)*sx)
km_per_px=111.32/sx
REG={'서울특별시':'cap','인천광역시':'cap','경기도':'cap','강원도':'gw','충청북도':'gw',
 '충청남도':'cc','대전광역시':'cc','세종특별자치시':'cc','전라북도':'hn','전라남도':'hn','광주광역시':'hn','제주특별자치도':'hn',
 '경상북도':'yn','대구광역시':'yn','경상남도':'yn','울산광역시':'yn','부산광역시':'yn'}
def render(colors,out,scale=2):
    im=Image.new('RGBA',(W*scale,H*scale),(0,0,0,0)); dr=ImageDraw.Draw(im)
    for f in d['features']:
        c=colors[REG[f['properties']['name']]]
        g=f['geometry']; polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
        for poly in polys:
            pts=[(x*scale,y*scale) for x,y in (P(*p) for p in poly[0])]
            if len(pts)>2: dr.polygon(pts,fill=c,outline=(255,255,255,255))
            for hole in poly[1:]: pass
    # redraw borders thicker
    for f in d['features']:
        g=f['geometry']; polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
        for poly in polys:
            pts=[(x*scale,y*scale) for x,y in (P(*p) for p in poly[0])]
            if len(pts)>2: dr.line(pts+[pts[0]],fill=(255,255,255,255),width=2*scale)
    bb=im.getbbox(); im=im.crop(bb); im.save(out); return bb
def hx(h,a=255): return tuple(int(h[i:i+2],16) for i in (0,2,4))+(a,)
bb=render({'cap':hx('152A60'),'gw':hx('0070C0'),'cc':hx('8592AD'),'hn':hx('8592AD'),'yn':hx('8592AD')},'map_hq.png')
render({'cap':hx('152A60'),'gw':hx('0070C0'),'cc':hx('5FA8DC'),'hn':hx('17A2A8'),'yn':hx('6D2E9E')},'map_deploy.png')
HQ={'gb':(127.030,37.613),'gn':(126.927,37.507),'sb':(126.957,37.394),'gw':(127.948,37.353),'qa':(126.996,37.432),'hq':(127.101,37.487)}
CITY={'daejeon':(127.385,36.351),'cheongju':(127.489,36.642),'gwangju':(126.852,35.160),'jeonju':(127.148,35.824),'daegu':(128.601,35.871),'busan':(129.075,35.180),'jeju':(126.531,33.500),'gangneung':(128.876,37.752),'andong':(128.729,36.568),'ulsan':(129.311,35.539),'changwon':(128.681,35.228)}
cw,ch=(bb[2]-bb[0])/2,(bb[3]-bb[1])/2
def frac(lon,lat):
    x,y=P(lon,lat); return [(x-bb[0]/2)/cw,(y-bb[1]/2)/ch]
def hav(a,b):
    R=6371;la1,la2=math.radians(a[1]),math.radians(b[1]);dl=math.radians(b[0]-a[0])
    h=math.sin((la2-la1)/2)**2+math.cos(la1)*math.cos(la2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(h))
out={'aspect':cw/ch,'km_per_wfrac':km_per_px*cw,'hq':{k:frac(*v) for k,v in HQ.items()},'city':{k:frac(*v) for k,v in CITY.items()},
 'dist':{h:{c:round(hav(HQ[h],CITY[c])) for c in CITY} for h in HQ}}
json.dump(out,open('map.json','w'),ensure_ascii=False,indent=1); print(json.dumps(out['dist'],ensure_ascii=False)); print(out['aspect'],out['km_per_wfrac'])
