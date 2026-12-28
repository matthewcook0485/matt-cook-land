"""Spherical layer of afternoon fair-weather cumulus over Illinois."""
from PIL import Image
from scipy.ndimage import map_coordinates
import numpy as np
v,u=np.mgrid[-.5:.5:1024j,0:2:2048j]*np.pi
x,y,z=np.cos(u)*np.cos(v),np.sin(v),np.sin(u)*np.cos(v)
r=np.random.default_rng(424)
def noise(x,z):
 return sum(map_coordinates(r.normal(size=(512,512)),(x*2**i,z*2**i),order=3,mode='grid-wrap')*.52**i for i in range(7))
n=noise(x*2/np.maximum(.035,y),z*2/np.maximum(.035,y))
f=np.clip((n-.38)*.84,0,1)*np.clip(y*4,0,1)
h=np.clip(y,0,1)**.54
sun=np.maximum(0,x*.56+y*.68+z*.473)
img=np.stack([np.clip((1-h)*a+h*b+sun**24*e,0,255)*(1-f)+f*(c+np.clip(n,0,3)*5) for a,b,c,e in [(213,50,224,72),(227,120,231,51),(232,188,234,25)]],-1)
Image.fromarray(img.clip(0,255).astype('uint8')).save('public/art/sky.jpg',quality=92)
