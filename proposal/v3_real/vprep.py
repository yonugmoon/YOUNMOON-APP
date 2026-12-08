import sys; sys.path.insert(0,'.')
from ad_prep import make
import json
jobs={
 'hv_cover':('cover.jpg',1080,1190,'b','1B1E23',0.45,0.5,0.4),
 'hv_rack':('rack.jpg',1080,845,'b','1B2B45',0.5,0.5,0.5),
 'hv_cctv':('cctv.jpg',1080,730,'b','1B2B45',0.5,0.5,0.45),
 'hv_r_rack':('r_rack.jpg',1080,750,'b','F4F6F9',0.62,0.5,0.3),
 'hv_r_roof':('r_roof.jpg',1080,690,'b','F4F6F9',0.62,0.5,0.35),
 'hv_hospital':('hospital.jpg',1080,615,'b','1B2B45',0.62,0.5,0.4),
 'hv_sunset':('sunset.jpg',1080,805,'b','1B2B45',0.62,0.5,0.5),
}
sz={}
for k,(src,W,H,side,col,f,fx,fy) in jobs.items():
    make(src,W,H,side,col,f,fx,fy).save('vimg/'+k+'.jpg',quality=92); sz[k]=[W,H]
json.dump(sz,open('vimg/sizes.json','w')); print('ok')
