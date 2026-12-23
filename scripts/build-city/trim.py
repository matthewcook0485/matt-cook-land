from pathlib import Path
import numpy as np, subprocess as sp, shutil
from scipy.ndimage import gaussian_filter
from PIL import Image
folder=Path('assets/trim')
folder.mkdir(parents=True,exist_ok=True)
encoder=Path('node_modules/basis_universal/bin/basisu')
encoder.chmod(0o755)
rng=np.random.default_rng(1556)
y,x=np.indices((1024,1024))
band=y//128
v=y%128
def image(a):return Image.fromarray(np.clip(a,0,255).astype('uint8'))
for name in ['downtown_brick','residential','roads_urban','commercial_ind']:
    noise=rng.normal(size=x.shape)
    dirt=gaussian_filter(noise,12,mode='wrap')*36
    rgb=np.full((*x.shape,3),175.,float)
    h=noise*.12
    rough=192+dirt*14
    metal=np.zeros_like(h)
    def paint(mask,color,depth=0,r=190,m=0):
        rgb[mask]=color
        h[mask]+=depth
        rough[mask]=r
        metal[mask]=m
    if name=='downtown_brick':
        for i,c in enumerate([(162,79,54),(199,155,113),(117,66,48)]):
            paint(band==i,c,1)
        u=x+32*(y//16%2)
        rgb+=rng.normal(0,10,(64,17,1))[y//16,u//64]
        paint((band<3)&((v%16<2)|(u%64<2)),[167,155,140],-2)
        paint(band==3,[211,198,168],2)
        paint((band==3)&(v%32<6),[151,133,109],-1)
        paint(band==4,[40,57,59],-3,55,60)
        paint((band==4)&((x%128<8)|(v<8)|(v>119)),[70,47,33],4)
        paint((band==5)&(x%64<32),[152,38,26],1)
        paint(band==6,[65,75,74],0,120,135)
        paint((band==6)&(v%12<2),[36,40,40],-1)
    elif name=='residential':
        paint(band<3,[224,224,216])
        h+=np.where(band<3,v%32/8,0)
        paint((band<3)&(v%32<3),[140,140,135],-2)
        paint((band==3)|(band==4),[70,66,65])
        paint(((band==3)|(band==4))&((v%32<3)|((x+32*(y//32%2))%64<2)),[33,32,30],-2)
        paint((band==5)&(x%32<6),[244,244,230],3)
        paint((band==6)&((v%32<4)|(x%128<4)),[115,115,105],-2)
    elif name=='roads_urban':
        paint(band<4,[77,77,76],0,178)
        paint((band==4)&((x%128<3)|(v<3)),[100,98,90],-2)
        paint(band>=5,[75,74,73])
        paint((band==5)&(abs(v-64)<26)&(abs(v-64)>9),[243,186,43],.5)
        paint((band==6)&(x%128<56),[225,222,207],.4)
        d=np.hypot(x%256-65,v-64)
        paint((band==7)&(d<49),[49,47,45],-1,125,152)
        paint((band==7)&(d<42)&((x+y)%11<3),[94,93,90],1,128,160)
        paint((band==7)&(x%256>145)&(x%12<7)&(abs(v-64)<42),[19,18,16],-3)
        rgb+=noise[:,:,None]*10
    else:
        paint((band<3)&((v%32<2)|((x+32*(y//32%2))%64<2)),[130,127,118],-2)
        paint((band>=3)&(band<=5),[160,168,170],0,115,155)
        h+=np.where((band>=3)&(band<=5),np.cos(x*np.pi/8)*3,0)
        paint((band==6)&(v%8<4),[55,62,64],-2,140,110)
        paint((band==7)&(((x+y)%32<3)|((x-y)%32<3)),[87,88,89],2,110,160)
    rgb+=(noise*5+dirt*11)[:,:,None]
    smooth=gaussian_filter(h,.85,mode='wrap')
    normal=np.stack([(np.roll(smooth,1,k)-np.roll(smooth,-1,k))*.36 for k in [1,0]]+[np.ones_like(h)],axis=-1)
    normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    for suffix,a in [('',rgb),('_normal',127.5*(normal+1)),('_orm',np.stack([241+h*9,rough+noise*6,metal],axis=-1))]:
        stem=folder/('trim_'+name+suffix)
        png=stem.with_suffix('.png')
        image(a).save(png)
        out=stem.with_suffix('.ktx2')
        args=['-uastc','-uastc_level','1','-linear'] if suffix else ['-q','190']
        sp.run([encoder,'-ktx2','-mipmap','-no_multithreading',*args,'-file',png,'-output_file',out],stdout=sp.DEVNULL,check=True)
        print(out,out.stat().st_size,flush=True)
shutil.copytree(folder,'public/city/trim',ignore=shutil.ignore_patterns('*.png'),dirs_exist_ok=True)
