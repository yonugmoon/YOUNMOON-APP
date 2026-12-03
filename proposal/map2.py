import json, math
from PIL import Image, ImageDraw
from shapely.geometry import shape, Polygon, MultiPolygon
from shapely.ops import unary_union
d=json.load(open('/tmp/claude-0/s/589433339373/scratchpad/geo/muni.json'))
NORTH={'31350','31270','31260','31200','31130','31120','31101','31103','31104','31080','31030','31370'}
def key(c):
    p=c[:2]
    if p=='11': return 'seoul'
    if p=='23': return 'incheon'
    if p=='31': return 'ggN' if c in NORTH else 'ggS'
    if p=='32': return 'gangwon'
    if p in('33','34','25','29'): return 'chung'
    if p in('35','36','24'): return 'jeolla'
    if p=='39': return 'jeju'
    return 'gyeong'
G={}
for f in d['features']:
    G.setdefault(key(f['properties']['code']),[]).append(shape(f['geometry']).buffer(0))
G={k:unary_union(v).buffer(0.002).buffer(-0.002) for k,v in G.items()}
lon0,lon1,lat0,lat1=124.55,130.0,33.05,38.65
k=math.cos(math.radians(36)); W=1400; sx=W/((lon1-lon0)*k); H=int((lat1-lat0)*sx)
def P(lon,lat): return ((lon-lon0)*k*sx,(lat1-lat)*sx)
def hx(h): return tuple(int(h[i:i+2],16) for i in (0,2,4))+(255,)
def tint(h,a=0.5):
    c=hx(h); return tuple(int(c[i]*a+255*(1-a)) for i in range(3))+(255,)
GRAY=hx('E6E9EF')
def polys(g): return list(g.geoms) if isinstance(g,MultiPolygon) else [g]
BB=None
def render(colors,out,sc=2,bw=2):
    global BB
    im=Image.new('RGBA',(W*sc,H*sc),(0,0,0,0)); dr=ImageDraw.Draw(im)
    for r,g in G.items():
        for p in polys(g):
            pts=[(x*sc,y*sc) for x,y in (P(*c) for c in p.exterior.coords)]
            dr.polygon(pts,fill=colors.get(r,GRAY))
    for r,g in G.items():
        for p in polys(g):
            pts=[(x*sc,y*sc) for x,y in (P(*c) for c in p.exterior.coords)]
            if p.area>0.002: dr.line(pts,fill=(255,255,255,255),width=bw*sc)
    bb=im.getbbox(); BB=bb; im.crop(bb).save(out); return bb
NAVY,BLUE,TEAL,PUR,SKY='152A60','0070C0','17A2A8','6D2E9E','5FA8DC'
render({'seoul':hx(NAVY),'ggN':hx(NAVY),'chung':tint(NAVY)},'mini_gb.png')
render({'seoul':hx(BLUE),'ggS':hx(BLUE),'chung':tint(BLUE)},'mini_gn.png')
render({'incheon':hx(TEAL),'ggS':hx(TEAL),'jeolla':tint(TEAL),'jeju':tint(TEAL)},'mini_sb.png')
render({'gangwon':hx(PUR),'gyeong':tint(PUR)},'mini_gw.png')
bb=render({'seoul':hx(NAVY),'incheon':hx(NAVY),'ggN':hx(NAVY),'ggS':hx(NAVY),'gangwon':hx(PUR),'chung':hx(SKY),'jeolla':hx(TEAL),'jeju':hx(TEAL),'gyeong':tint(PUR,0.6)},'map_deploy2.png')
cw,ch=(bb[2]-bb[0])/2,(bb[3]-bb[1])/2
def frac(lon,lat):
    x,y=P(lon,lat); return [(x-bb[0]/2)/cw,(y-bb[1]/2)/ch]
cent={r:frac(*G[r].representative_point().coords[0]) for r in G}
cent['capital']=frac(127.0,37.45); cent['chung']=frac(127.1,36.55); cent['jeolla']=frac(127.0,35.3); cent['gyeong']=frac(128.6,35.9); cent['gangwon']=frac(128.2,37.6)
json.dump({'aspect':cw/ch,'cent':cent},open('map2.json','w'),indent=1); print(cw/ch, cent)
