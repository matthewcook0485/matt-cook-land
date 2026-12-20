import {asset} from './assets.js'
import {roofEquipment} from './roof-equipment.js'
import {driveAccess} from './drive-access.js'
import {addedRoof,drawAdded} from './added-structures.js'
import {locustBlocked} from "./locust.js"
import {southBlocked} from "./south-corridor.js"
import {eastBlocked} from './east-corridor.js'
import {northBlocked} from './north-corridor.js'
import {planes} from './roof-planes.js'
import {roofProfiles,wideFits} from './roof-profiles.js'
import {inferExterior,registerInferenceTiles,paintInference} from './inferred.js'
import {lightArchitecture} from './fast-material.js'
import {surveyed,surveyEaves,surveyEdge,surveyAccess,surveyParts,drawSurvey} from './frontages.js'
import {roofTriangles} from './triangles.js'
import {removed} from './reconcile.js'
/* Buildings retain the Microsoft footprint rings. Heights and façades are
   models. Roof colors use local 2025 NAIP samples where usable. See SOURCES.md.
   Atlas coordinates use a top-left origin, UVs below use Babylon's default
   inverted texture. Rings run counterclockwise on the X/east, Z/north map. */
import {districtHeights} from './districts.js';
const B = BABYLON;
const brick = [0xd68056,0xaf573f,0xc26c56,0xd49872,0xad5642,0xc48159,0xb76542,0x9a513c];
const siding = [0xcfdbd5,0x93b7b9,0xc6b296,0xe5cc99,0x96aaa5,0xacb7c3,0xeee6cb,0xe4cdbc];
const slate = [0x585865,0x555056,0x645951,0x525a61,0x5c514b,0x46525a,0x535766,0x644c47];
const canopy = [0x315751,0x28575d,0x973e32,0x314350,0xbd773b,0x304e41,0x823632,0x405659];
const cream = 0xffe5ba, white = 0xffffff, stone = 0xceb393, iron = 0x25363a;
// Landmark number -> [sign atlas ID, street-facing edge, modeled eaves].
const landmark = {1979:[0,1,11],1843:[1,0,10.5],4109:[2,0,13.8],1002:[3,2,4],3227:[4,9,6.9],2948:[5,8,13]};
// These three playable street centerlines pass through massing polygons.
// Cut a covered portal below the upper storeys, with matching collision.
const portal = {
  1420:[618.922,501.951,618.077,473.190,5.4],
  1979:[-97.23,-6.884,-96.1,77.51,5.7],
  6888:[620.657,-1013.706,558.567,-1026.926,5.4]
};
// Seventeen additional near-misses in the source leave too little room for a
// car. Recess only their lower storey along the adjacent local street segment.
// This preserves all roof outlines and avoids changing any street coordinates.
const setback={
  115:[1149.309,-384.128,1167.435,-383.792],
  2355:[-1455.375,271.204,-1439.947,346.823],
  2680:[32.444,-1181.632,32.698,-1205.396],
  2778:[562.194,-823.491,561.769,-807.389],
  2966:[563.375,-759.195,563.373,-726.992],
  3066:[816.337,1277.956,815.239,1245.752],
  3535:[428.041,-1192.28,427.615,-1145.197],
  3815:[32.953,-1258.809,31.343,-1317.552],
  4048:[-2568.717,145.578,-2557.537,144.353],
  4900:[504.491,-559.096,626.209,-548.093],
  5445:[668.972,-1360.829,669.052,-1312.858],
  5815:[434.033,653.737,409.473,653.736],
  5845:[41.334,-340.354,39.217,-468.722],
  5900:[812.644,971.581,812.563,936.934],
  7125:[813.976,1180.902,813.811,1141.369],
  7546:[5463.174,-1130.996,5352.033,-1128.966],
  7695:[5407.659,1247.889,5420.298,1219.582]
};
function undercroft(p,[x,z,u,v,w=3.6]) {
  const d = Math.hypot(u-x,v-z), side = ([a,b])=>((a-x)*(v-z)-(b-z)*(u-x))/d;
  return [1,-1].map(sign=>{
    const ring=[];
    for(let i=0;i<p.length;i++){
      const a=p[i], b=p[(i+1)%p.length], da=side(a)*sign-w, db=side(b)*sign-w;
      if(da>=0)ring.push(a);
      if((da>=0)!==(db>=0))ring.push([a[0]+(b[0]-a[0])*da/(da-db),a[1]+(b[1]-a[1])*da/(da-db)]);
    }
    return ring;
  }).filter(r=>r.length>2);
}
function overlap(p,x,z,r){
  let inside=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[j], [c,d]=p[i], dx=c-a,dz=d-b;
    if((b>z)!==(d>z) && x<a+dx*(z-b)/dz)inside=!inside;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    if((x-a-t*dx)**2+(z-b-t*dz)**2<=r*r)return true;
  }
  return inside;
}
// Ear clipping keeps setback roofs true to their polygon, including L-shapes.
function uv(tile){
  if(tile===3)return [.876,.87,.877,.871]; // white swatch
  let x,y,w,h;
  if(tile===28){x=768;y=0;w=64;h=256}
  else if(tile>=29){x=960;y=(tile-29)*64;w=h=64}
  else if(tile>=12){let n=tile-12;x=(n%2)*512;y=768+(n>>1)*32;w=512;h=32}
  else {x=(tile%4)*256;y=(tile>>2)*256;w=h=256}
  const px=tile>=12?1:3;
  return [(x+px)/1024,1-(y+h-px)/1024,(x+w-px)/1024,1-(y+px)/1024];
}
// Retain the old hand-painted signs on the right quarter of the texture.
// The new material samples and the existing decals still cost one texture draw.
const atlas=Array.from({length:33},(_,i)=>{
  const [x,y,u,v]=uv(i), half=x>=.5 ? .5 : 0;
  return [.75+(x-half)*.5, .5+y*.5-half, .75+(u-half)*.5, .5+v*.5-half];
});
const clay=33,buff=34,clap=35,shingle=36,sash=37,lamp=38,picture=39,steel=40,
      redDoor=41,blueDoor=42,vehicleDoor=43,glassDoor=44,shop=45,cafe=46,wood=47,metal=48,
      roofSample=49;
const substitutes=[0,0,1,2,5,6,4,4,7,7,9,10,8,8,1,11];
for(let i=0;i<16;i++){
  const x=384*(i%4), y=384*(i>>2);
  atlas.push([(x+10)/2048,1-(y+374)/2048,(x+374)/2048,1-(y+10)/2048]);
}
atlas.push([10/2048,1-1910/2048,374/2048,1-1546/2048]);
registerInferenceTiles(atlas);
async function materialAtlas(scene,low){
  const load=src=>new Promise((ok,fail)=>{
    const image=new Image();image.onload=()=>ok(image);image.onerror=fail;image.src=src;
  });
  const [signs,samples]=await Promise.all([load('./houses.png'),load('./houses-detail.jpg').catch(()=>null)]);
  const size=low?1024:2048;
  const texture=new B.DynamicTexture('Canton · storefronts, millwork and shingles',size,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);
  const c=texture.getContext();
  c.scale(size/2048,size/2048);
  c.fillStyle='#ababaa'; c.fillRect(0,0,2048,2048);
  c.drawImage(signs,0,0,512,1024,1536,0,512,1024);
  c.drawImage(signs,512,0,512,1024,1536,1024,512,1024);
  // Crop the generated trim around windows, excluding the sample siding.
  const crop={
    4:[.157,.003,.69,.99],5:[.155,.003,.692,.99],6:[.003,.08,.994,.894],
    8:[.172,.003,.698,.994],9:[.159,.003,.694,.994],10:[.002,.028,.996,.969],
    11:[.12,.003,.765,.994]
  };
  for(let i=0;i<16;i++){
    const x=(i%4)*384,y=(i>>2)*384;
    if(samples){
      const w=samples.width/4,h=samples.height/4;
      const [left,up,sw,sh]=crop[i]||[.011,.011,.978,.978];
      // Maintain physical course size on the longer sections of wall.
      const nx=[4,4,2,3][i]||1,ny=[3,3,2,3][i]||1;
      for(let a=0;a<nx;a++)for(let b=0;b<ny;b++){
        c.drawImage(samples,(i%4+left)*w,((i>>2)+up)*h,sw*w,sh*h,
                    x+a*384/nx,y+b*384/ny,384/nx,384/ny);
      }
    } else {
      const t=substitutes[i];
      c.drawImage(signs,(t%4)*256,(t>>2)*256,256,256,x,y,384,384);
    }
  }
  // A light neutral shingle swatch preserves both light metal and dark asphalt
  // samples with the same texture lookup as every other surface.
  c.save();
  if(samples){
    const w=samples.width/4,h=samples.height/4;
    for(let a=0;a<3;a++)for(let b=0;b<3;b++)
      c.drawImage(samples,w*3.011,h*.011,w*.978,h*.978,a*128,1536+b*128,128,128);
    c.globalCompositeOperation='lighter';c.fillStyle='#64625e';
    c.fillRect(0,1536,384,384);
  }else{c.fillStyle='#bbbbbb';c.fillRect(0,1536,384,384)}
  c.restore();
  paintInference(c);
  texture.update(true);
  texture.anisotropicFilteringLevel=scene.metadata?.fast||scene.metadata?.software?1:low?2:8;
  texture.wrapU=texture.wrapV=B.Texture.CLAMP_ADDRESSMODE;
  return texture;
}
class Buffer {
  constructor(){this.pos=[];this.indices=[];this.colors=[];this.uvs=[]}
  // Four independent vertices preserve hard edges, gradients simulate contact occlusion.
  panel(a,b,c,d,tint,tile=3,base=1,top=1,coords=null){
    const i=this.pos.length/3, [l,bottom,r,t]=atlas[tile];
    const red=(tint>>16)/255, green=((tint>>8)&255)/255, blue=(tint&255)/255;
    this.pos.push(...a,...b,...c);
    this.indices.push(i,i+1,i+2);
    if(coords){
      for(let n=0;n<coords.length;n+=2)this.uvs.push(l+coords[n]*(r-l),bottom+coords[n+1]*(t-bottom));
    }else this.uvs.push(l,bottom,r,bottom,r,t);
    this.colors.push(red*base,green*base,blue*base,1,red*base,green*base,blue*base,1,red*top,green*top,blue*top,1);
    if(d){
      this.pos.push(...d);
      this.indices.push(i,i+2,i+3);
      if(!coords)this.uvs.push(l,t);
      this.colors.push(red*top,green*top,blue*top,1);
    }
  }
  // Roofs reuse the existing tint attribute. Negative blue marks a photo
  // and carries the shading factor. RG holds the second, geographic UV.
  // A separate entry point keeps gable ends, fascia and porches untouched.
  roof(house,a,b,c,d,tint,tile=3,base=1,top=1,coords=null){
    const first=this.colors.length, patch=house.roofPatch;
    this.panel(a,b,c,d,tint,tile,base,top,coords);
    if(!patch)return;
    const scale=tile===roofSample?255/187:tile===2?1.32:1;
    for(let j=first;j<this.colors.length;j+=4){
      const i=j/4*3;
      this.colors[j]=(patch.u+this.pos[i]*patch.density)/2048;
      this.colors[j+1]=1-(patch.v-this.pos[i+2]*patch.density)/2048;
      this.colors[j+2]=-scale*(j<first+8?base:top);
    }
  }
  mesh(scene,material,name,caster){
    if(!this.pos.length)return null;
    const mesh=new B.Mesh(name,scene), data=new B.VertexData();
    data.positions=this.pos;data.indices=this.indices;data.uvs=this.uvs;
    data.colors=this.colors;
    data.normals=[];
    B.VertexData.ComputeNormals(this.pos,this.indices,data.normals);
    data.applyToMesh(mesh);
    mesh.material=material;
    mesh.isPickable=false;
    mesh.receiveShadows=true;
    mesh.metadata={caster};
    mesh.freezeWorldMatrix();
    return mesh;
  }
}

// Positions in metres along each detected front wall. Driveway painting uses
// this same function, so a route across the apron ends at the garage threshold.
export function getAccess(p,front,id,seed=(id*16807+1123)%8191){
  if(surveyed(id)){
    const j=surveyEdge(id,front),a=p[j],b=p[(j+1)%p.length]
    return surveyAccess(id,Math.hypot(b[0]-a[0],b[1]-a[1]),p)
  }
  const none={entry:null,driveway:null,garage:false,width:0};
  if(addedRoof(id)||!p[front]||landmark[id]||portal[id]||setback[id]||districtHeights[id]||removed.has(id))return none;
  const a=p[front],b=p[(front+1)%p.length],L=Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(L<1.65)return none;
  let area=0;
  for(let j=0;j<p.length;j++){
    const [x,z]=p[j],[u,v]=p[(j+1)%p.length];area+=(x*v-z*u)*.5;
  }
  if(area>400)return none;
  if(area<65&&L>=3.65){
    const width=Math.min(L-.75,L>=6.6&&area>37&&seed%3!==0?5.02:3.12);
    return {entry:null,driveway:L/2,garage:true,width};
  }
  const fitted=driveAccess(id,L,seed); if(fitted)return fitted;
  let left=0,right=L,driveway=null,width=0;
  if(L>13.7&&area>122&&seed%5<3){
    width=L>16&&seed%3?5.08:3.27;
    const cut=width+1.05;
    if(seed&1){left=cut;driveway=cut/2}
    else{right-=cut;driveway=L-cut/2}
  }
  const shift=right-left>=7.7?[.31,.5,.5,.66,.5,.38,.69][seed%7]:.5;
  return {entry:left+(right-left)*shift,driveway,garage:false,width};
}
// Footprints whose modeled front landing or treads would enter a playable
// street. Tested against the TIGER graph in metres, allowing 20 cm beyond
// the half-widths of the painted roads. Give these a flush threshold.
const shallowSetback=new Set([
  8,23,26,30,116,121,188,234,279,359,401,403,458,470,508,521,536,557,
  585,592,594,597,610,629,641,691,696,700,746,763,849,866,910,911,975,1004,
  1041,1054,1067,1087,1101,1143,1238,1242,1259,1261,1346,1361,1383,1397,1410,1428,1437,1451,
  1508,1525,1545,1561,1580,1600,1641,1665,1674,1709,1749,1763,1769,1831,1832,1847,1883,1905,
  1944,1960,1964,1989,1996,1999,2016,2035,2041,2052,2058,2115,2125,2141,2160,2227,2231,2235,
  2242,2256,2275,2291,2341,2353,2365,2388,2403,2449,2467,2468,2511,2532,2626,2642,2671,2674,
  2811,2840,2861,2891,2894,2914,2932,2968,2974,2977,2994,3019,3052,3096,3107,3121,3126,3165,
  3265,3274,3275,3289,3327,3342,3513,3587,3601,3613,3627,3707,3709,3710,3773,3785,3840,3868,
  3874,3883,3887,3907,3917,3951,3990,3994,4059,4067,4092,4103,4115,4186,4201,4208,4217,4244,
  4259,4262,4277,4297,4298,4316,4352,4367,4386,4431,4439,4446,4469,4476,4501,4503,4514,4607,
  4618,4710,4730,4749,4787,4875,4926,4962,4975,5031,5039,5050,5055,5061,5084,5192,5200,5223,
  5271,5272,5335,5337,5369,5387,5396,5430,5441,5444,5488,5517,5542,5556,5643,5699,5723,5727,
  5788,5791,5792,5812,5842,5879,5916,5946,5968,5985,6029,6071,6131,6153,6165,6173,6179,6269,
  6276,6277,6278,6304,6312,6317,6358,6370,6387,6389,6421,6448,6494,6505,6519,6548,6561,6585,
  6597,6607,6638,6658,6660,6661,6708,6709,6770,6771,6835,6840,6847,6865,6886,6932,7089,7111,
  7121,7124,7126,7147,7155,7158,7167,7177,7192,7464,7572,7704
]);
const residentialColor=[0xf6f2e9,0xefebe2,0xa8c2c6,0xf0e6ce,0xabb8aa,0xddd2be,
  0x99a7b7,0xf9f9f4,0xd5c5b1,0xffedc0,0x829699,0xe4e7e3,0xd1d4c3,0xc9c7bd];
const shingleColor=[0xc9c4bf,0xc5d0d8,0xf6f1e9,0xd7d5ce,0xe1be9b,0xb4b4b7,0xcab49c,0xe9dcd0];
const shutterColor=[0x354746,0x5b3131,0x353f4e,0x424141,0x304840,0x665345,0x4f3130];
const millwork=[0xeeeae0,0xebe4d6,0xf5f2ea,0xdedcce,0xe6e8e1,0xf1f1f1];
function roofColor(tones,id,shingled){
  if(!tones||!(tones[id*4]||tones[id*4+1]||tones[id*4+2]))return 0;
  // NAIP values include atmospheric fill, the sun's reflection and shadows.
  // Preserve the measured relative brightness and cast, then grade them for
  // the game lights. The second shingle texture has median RGB ≈ 187.
  const channel=v=>Math.round(Math.min(255,(10+185*(v/255)**2)*(shingled?255/187:1)));
  return channel(tones[id*4])*65536+channel(tones[id*4+1])*256+channel(tones[id*4+2]);
}
function residential(buffer,house,ground,lod,low,roofOnly=false){
  const {p,top,base,front,seed,access,split}=house;
  const {garage,entry,driveway,width}=access||{};
  const {min,max,abs,hypot}=Math;
  const g=house.guess;
  const wall=g?.wall??(garage&&seed%7===0?wood:seed%6===0?clay:seed%11===0?buff:clap);
  const tone=g?.tone??(wall===clap?residentialColor[seed%residentialColor.length]:0xfaf6ef);
  const roof=house.roofColor||shingleColor[seed%8],roofTile=house.roofColor?roofSample:shingle;
  const trim=g?.trim??millwork[(seed>>3)%6],accent=g?.accent??shutterColor[(seed>>2)%7];
  const detail=lod===2,doorstep=garage?base+.06:base+.29+(seed%4)*.082;
  const floors=!garage&&top-base>=5.54?2:1;
  const panel=(...args)=>buffer.panel(...args);
  const dist=(a,b)=>hypot(b[0]-a[0],b[1]-a[1]);
  const xyz=([x,z],y=top)=>[x,y,z];
  const mix=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
  if(lod===0||detail){
    // On irregular footprints intersect a pair of pitched roof planes with
    // each ear of the original polygon. Nothing bridges a recessed wing.
    let long=0,k=0;
    for(let j=0;j<p.length;j++){
      const n=dist(p[j],p[(j+1)%p.length]);
      if(n>long){long=n;k=j}
    }
    // Only use the cross-slope classification if the pixel samples are
    // numerous enough and exhibit a consistent brightness step.
    if(house.axis&&(p.length===4||house.fit>=3)){
      k=house.axis-1;long=dist(p[k],p[(k+1)%p.length])
    }
    if(!long)return;
    const a=p[k],b=p[(k+1)%p.length],dx=(b[0]-a[0])/long,dz=(b[1]-a[1])/long;
    const along=([x,z])=>(x-a[0])*dx+(z-a[1])*dz;
    const across=([x,z])=>(z-a[1])*dx-(x-a[0])*dz;
    const depth=p.map(across),lo=min(...depth),hi=max(...depth),fraction=house.ridge,center=lo+(hi-lo)*fraction;
    const us=p.map(along),umin=min(...us),umax=max(...us);
    const pitch=garage?.32:g?.pitch??(.38+(seed%5)*.056);
    const rise=house.rise||min(garage?1.64:3.65,pitch*(hi-lo)*.5);
    const steep=rise/max(.01,front===k?center-lo:hi-center);
    const h=v=>top+max(0,rise*(1-abs(v-center)/max(.01,v<center?center-lo:hi-center)));
    const coord=(u,v,y)=>[a[0]+dx*u-dz*v,y,a[1]+dz*u+dx*v];
    const hip=p.length===4&&(house.fit>=3?house.fit===4:house.roofPatch?.hip||(!garage&&!house.axis&&seed%4===1));
    const cap=hip?min((umax-umin)*.41,(hi-lo)*.45):0;
    const ends=[];
    // Gables and hips follow the contour of each four-sided roof.
    if(house.fit===2){
      if(!lod)for(const [U,V,W] of roofTriangles(p))buffer.roof(house,xyz(U),xyz(V),xyz(W),null,roof,roofTile);
    }else if(p.length===4){
      const [A,B,C,D]=[0,1,2,3].map(j=>xyz(p[(k+j)%4]));
      const L=mix(A,D,fraction),R=mix(B,C,fraction);
      L[1]=R[1]=top+rise;
      // A hip can appear on either end independently. A second ridge, where
      // supported, has a fitted position, width and height relative to the
      // main span. The two slopes meet at T without overlapping roof polygons.
      const profile=roofProfiles[house.id],wing=profile?.length===3&&house.fit===3;
      const capL=hip&&profile?profile[0]/100:cap/(umax-umin);
      const capR=hip&&profile?profile[1]/100:cap/(umax-umin);
      const l=mix(L,R,capL),r=mix(R,L,capR);
      const gableCol=g?.upperTint??tone,gableTile=g?.gable??wall;
      if(wing){
        const u=profile[0]/100,w=profile[1]/100,v=profile[2]/100;
        const U=mix(A,B,u-w),V=mix(A,B,u+w),W=mix(A,B,u);
        const T=mix(W,mix(L,R,u),v);
        W[1]=T[1];
        if(!lod){
          buffer.roof(house,A,U,T,l,roof,roofTile,.76,1,[0,0,u-w,0,u,v,0,1]);
          buffer.roof(house,V,B,r,T,roof,roofTile,.76,1,[u+w,0,1,0,1,1,u,v]);
          buffer.roof(house,l,T,r,null,roof,roofTile,1,1,[0,1,u,v,1,1]);
          buffer.roof(house,U,W,T,null,roof,roofTile,.86,1,[0,0,0,1,1,1]);
          buffer.roof(house,W,V,T,null,roof,roofTile,.86,1,[0,1,0,0,1,1]);
          panel(U,V,W,null,gableCol,gableTile,.87,.92,[0,0,1,0,.5,1]);
        }
        ends.push([U,V,W]);
      }else if(!lod)buffer.roof(house,A,B,r,l,roof,roofTile,.76,1,[0,0,1,0,1-capR,1,capL,1]);
      if(!lod)buffer.roof(house,C,D,l,r,roof,roofTile,.76,1,[0,0,1,0,1-capL,1,capR,1]);
      for(const [a,b,c,inset] of [[D,A,l,capL],[B,C,r,capR]]){
        if(!inset)ends.push([a,b,c]);
        if(lod)continue;
        if(inset)buffer.roof(house,a,b,c,null,roof,roofTile,.87,.92,[0,0,1,0,.5,1]);
        else panel(a,b,c,null,gableCol,gableTile,.87,.92,[0,0,1,0,.5,1]);
      }
      const lofts=!wing&&!g?.workspace&&!hip&&!garage&&!split&&rise>2.1&&long>7.2&&
        .76*steep+1.56<rise&&front%2===k%2&&(g?(!g.ranch&&g.seed%8<3):seed%7<4);
      if(detail&&lofts){
        // Small roof dormers on the long street-facing pitch. The two eave
        // lines and the ridge line intersect the main roof at different depths.
        const u=p[front],v=p[(front+1)%4],span=dist(u,v);
        const a=(v[0]-u[0])/span,b=(v[1]-u[1])/span;
        const at=(x,y,d)=>[u[0]+a*x-b*d,y,u[1]+b*x+a*d];
        const inset=.76,y=top+inset*steep-.14,high=y+1.29,ridge=high+.409;
        const back=(high-top)/steep,peak=(ridge-top)/steep;
        const count=span>12?3:span>8?2:1;
        for(let j=1;j<=count;j++){
          const mid=span*j/(count+1),w=.807;
          const bl=at(mid-w,y,inset),br=at(mid+w,y,inset),
            tl=at(mid-w,high,inset),tr=at(mid+w,high,inset),tp=at(mid,ridge,inset);
          const L=at(mid-w,high,back),R=at(mid+w,high,back),T=at(mid,ridge,peak);
          panel(bl,br,tr,tl,tone,wall);
          panel(tl,tr,tp,null,trim,g?.gable??clap);
          panel(bl,tl,L,null,tone,wall);
          panel(br,R,tr,null,tone,wall);
          panel(tl,tp,T,L,roof,roofTile);
          panel(tp,tr,R,T,roof,roofTile);
          panel(at(mid-.432,y+.23,inset-.042),at(mid+.432,y+.23,inset-.042),
              at(mid+.432,high-.061,inset-.042),at(mid-.432,high-.061,inset-.042),white,sash);
          const drop=pt=>[pt[0]+b*.035,pt[1]-.099,pt[2]-a*.035];
          panel(drop(tl),drop(tp),tp,tl,trim);panel(drop(tp),drop(tr),tr,tp,trim);
        }
      }
      if(detail&&!wing&&!g?.workspace&&rise>1.2&&!garage&&!lofts&&seed%3!==2){
        // A capped chimney is placed on the roof surface, inset from hip ends.
        const u=long*(.26+.38*((seed>>2)%5)/4),v=center+min(1.15,(hi-lo)*.19);
        const y=top+rise+.64+seed%3*.16;
        for(const [r,f,t,color,tile] of [[.33,top,y,0xf8e3d5,clay],[.405,y,y+.12,0xa19987,3],[.225,y+.12,y+.31,0xa97560,3]]){
          const ring=[[u-r,v-r],[u+r,v-r],[u+r,v+r],[u-r,v+r]];
          const q=ring.map(([u,v])=>coord(u,v,t));
          for(let j=0;j<4;j++){
            const z=(j+1)%4;
            panel(coord(...ring[j],f),coord(...ring[z],f),q[z],q[j],color,tile,.7,.94);
          }
          panel(...q,color);
        }
      }
    }else if(!lod){
      const onRoof=u=>xyz(u,h(across(u)));
      const offset=v=>abs(v-center)<1e-8?0:v-center;
      function clipRoof(edge,side){
        const out=[];
        for(let i=0;i<edge.length;i++){
          const a=edge[i],b=edge[(i+1)%edge.length];
          const da=side*offset(across(a)),db=side*offset(across(b));
          if(da>=0)out.push(a);
          if(da*db<0){
            const t=da/(da-db);
            out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
          }
        }
        return out;
      }
      for(const tri of roofTriangles(p))for(const side of [-1,1]){
        const q=clipRoof(tri,side);
        if(q.length<3)continue;
        const uv=q.flatMap(pt=>[(along(pt)-umin)/(umax-umin),(h(across(pt))-top)/rise]);
        buffer.roof(house,onRoof(q[0]),onRoof(q[1]),onRoof(q[2]),q[3]?onRoof(q[3]):null,roof,roofTile,1,1,uv);
      }
      // Close above the eaves wherever a return wall cuts the roof slope.
      for(let i=0;i<p.length;i++){
        const a=p[i],b=p[(i+1)%p.length],da=offset(across(a)),db=offset(across(b));
        const pts=[a,b];
        if(da*db<0){
          const t=da/(da-db);pts.splice(1,0,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
        }
        for(let j=1;j<pts.length;j++){
          const A=pts[j-1],B=pts[j],U=onRoof(A),V=onRoof(B);
          if(max(U[1],V[1])-top<.001)continue;
          if(U[1]-top<.00001||V[1]-top<.00001){
            const left=U[1]>V[1],C=left?U:V;
            panel(xyz(A),xyz(B),C,null,tone,wall,.93,.82,[0,0,1,0,left?0:1,(C[1]-top)/rise]);
          }else panel(xyz(A),xyz(B),V,U,tone,wall,.93,.82,[0,0,1,0,1,(V[1]-top)/rise,0,(U[1]-top)/rise]);
        }
      }
    }
    if(detail)for(const [A,B,T] of ends){
      const w=hypot(B[0]-A[0],B[2]-A[2]);
      if(w<.5)continue;
      const fx=(B[2]-A[2])/w,fz=(A[0]-B[0])/w;
      const shift=([x,y,z],n,d=0)=>[x+fx*n,y+d,z+fz*n];
      for(const [a,b] of [[A,T],[T,B]]){
        panel(shift(a,.23,-.17),shift(b,.23,-.17),shift(b,.23,.04),shift(a,.23,.04),trim);
        panel(shift(a,.23,.04),shift(b,.23,.04),b,a,roof);
        panel(a,b,shift(b,.23,-.17),shift(a,.23,-.17),0x898371);
      }
      // Trim under a shifted ridge must stay inside the gable triangle.
      const height=T[1]-top;
      if(garage||height<1.34||w<3.2)continue;
      const mid=((T[0]-A[0])*(B[0]-A[0])+(T[2]-A[2])*(B[2]-A[2]))/w;
      const at=(u,y,n)=>shift(mix(A,B,(mid+u)/w),n,y);
      const dormer=!g?.workspace&&height>2.05&&(g?g.seed%3!==1:seed%3!==1);
      const ww=dormer?.53:.33,hh=dormer?1.21:.49;
      const peakClearance=height*(1-(ww+.09)/max(.01,min(mid,w-mid)));
      const sill=min(max(.27,height*.49-hh*.5),peakClearance-hh-.085);
      if(sill<.21)continue;
      panel(at(-ww,sill,.06),at(ww,sill,.06),at(ww,sill+hh,.06),at(-ww,sill+hh,.06),
            dormer?(g?.glaze??white):g?.accent??0x776c5c,dormer?(g?56:sash):g?57:1);
      if(g&&g.gable!==wall&&w>4){
        for(const y of [.012,.11]){
          const l=mid*(y+.05)/height-mid,r=(w-mid)*(1-(y+.05)/height);
          panel(at(l,y,.048),at(r,y,.048),at(r,y+.048,.048),at(l,y+.048,.048),trim)
        }
      }
      panel(at(-ww-.05,sill-.07,.1),at(ww+.05,sill-.07,.1),at(ww+.05,sill,.1),at(-ww-.05,sill,.1),trim);
    }
  }
  if(roofOnly)return;
  for(let j=0;j<p.length;j++){
    const [x,z]=p[j],[x1,z1]=p[(j+1)%p.length],L=hypot(x1-x,z1-z);
    if(L<.02)continue;
    const dx=(x1-x)/L,dz=(z1-z)/L;
    const pt=(u,y,w=0)=>[x+u*dx+w*dz,y,z+u*dz-w*dx];
    const face=(a,b,y,t,w,c,tile=3,bot=1,up=1)=>panel(pt(a,y,w),pt(b,y,w),pt(b,t,w),pt(a,t,w),c,tile,bot,up);
    const block=(a,b,y,t,w,c,tile=3,back=0,cap=true)=>{
      face(a,b,y,t,w,c,tile,.86,.98);
      panel(pt(a,y,back),pt(a,y,w),pt(a,t,w),pt(a,t,back),c,tile,.75,.94);
      panel(pt(b,y,w),pt(b,y,back),pt(b,t,back),pt(b,t,w),c,tile,.75,.94);
      if(cap)panel(pt(a,t,w),pt(b,t,w),pt(b,t,back),pt(a,t,back),c);
      if(back>.15)face(b,a,y,t,back,c,tile,.6,.78);
    };
    if(!lod){
      face(0,L,house.floor,doorstep,0,g?.lower??(garage?0x817c70:0xb4aa97),g?52:0,.28,.78);
      const strips=max(1,Math.round(L/(wall===clap?7.1:g?.vertical?6.46:5.3)));
      for(let f=0;f<floors;f++){
        const y=doorstep+(top-doorstep)*f/floors,t=doorstep+(top-doorstep)*(f+1)/floors;
        for(let i=0;i<strips;i++){
          const a=L*i/strips,b=L*(i+1)/strips;
          if(split&&!g?.workspace){
            face(a,b,y,y+1.09,0,white,clay,.8,.9);
            face(a,b,y+1.09,t,0,tone,clap,.92,.83);
          }else if(g?.shelf&&!f){
            const skirt=y+(g.ranch?.775:.525)
            face(a,b,y,skirt,0,g.lower,g.seed%3?52:clay,.84,.96)
            face(a,b,skirt,t,0,tone,wall,.91,f===floors-1?.82:1)
          }else face(a,b,y,t,0,f&&g&&g.gable!==wall?g.upperTint:tone,f&&g?g.gable:wall,f?1:.86,f===floors-1?.82:1);
        }
      }
      continue;
    }
    if(L<.65)continue;
    const isFront=j===front,s=seed+j*17;
    const streetSide=isFront&&entry!==null;
    if(detail){
      // A distant side wall only needs a sill and the outer edge of the soffit.
      if(g&&!isFront){
        face(0,L,top-.156,top+.04,.169,trim,3,.74,1)
        panel(pt(0,top-.156,.169),pt(0,top-.156),pt(L,top-.156),pt(L,top-.156,.169),0x77736a)
        if(!low)face(0,.115,doorstep,top-.155,.027,trim)
      }else{
      if(g?.shelf){const y=doorstep+(g.ranch?.775:.525);face(0,L,y-.047,y+.035,.058,g.flank)}
      if(split)block(0,L,doorstep+1.047,doorstep+1.15,.042,trim);
      block(-.02,L+.02,top-.16,top+.04,.23,trim);
      panel(pt(0,top-.16,.23),pt(0,top-.16),pt(L,top-.16),pt(L,top-.16,.23),0x878679);
      face(0,L,top-.38,top-.16,.008,tone,wall,.82,.49);
      if(!low||isFront){
        face(0,.11,doorstep,top-.16,.035,trim,3,.7,.8);
        face(L-.11,L,doorstep,top-.16,.035,trim,3,.7,.8);
        face(.02,L-.02,doorstep-.085,doorstep+.013,.025,trim,3,.48,.79);
        if(isFront&&L>4){
          const u=seed%2?.16:L-.23;
          block(u,u+.082,base-.09,top-.08,.105,trim,3,.024,false);
        }
      }
      }
    }
    if(isFront&&driveway!=null){
      const a=driveway-width*.5,b=driveway+width*.5;
      const X=x+dx*driveway,Z=z+dz*driveway,y=ground(X,Z)+.024,t=min(top-.2,y+2.34);
      if(!detail){
        face(a,b,y,t,.065,g?.flank??(seed%5?0xf7f6f2:0xb5c3c6),g?.garageTile??vehicleDoor,.77,.97);
        if(g&&g.seed%4===1&&width>4.5)face(driveway-.059,driveway+.059,y,t,.083,g.trim);
      }else{
        block(a-.105,b+.105,t,t+.15,.17,trim);
        for(const u of [a-.09,b])block(u,u+.09,y-.08,t,.135,trim,3,.01,false);
        for(const u of [a-.25,b+.25]) {
          block(u-.067,u+.067,t-.69,t-.44,.18,0x272a2e,3,.04);
          face(u-.045,u+.045,t-.647,t-.49,.188,0xe2c991);
        }
      }
    }
    // v11 local cladding. Use the existing apron and door positions.
    if(g?.workspace){
      if(detail){
        if(g.agricultural)face(0,L,top-.374,top-.294,.056,g.belt)
        if(L>5.5){
          const v=isFront?L-.38:g.seed%2?.425:L-.44
          face(v-.082,v+.082,doorstep,top-.136,.116,g.belt)
        }
      }
      if(isFront&&entry!=null&&L>2.3){
        const u=entry,free=driveway==null?L:min(L,abs(driveway-u)-width*.5)
        const r=min(driveway==null&&L>5.5?1.96:.547,free-.24,u-.22,L-u-.22)
        if(r>.36){
          const sill=ground(x+dx*u,z+dz*u)+.016,t=min(top-.39,sill+(r>1?3.16:2.17))
          if(!detail)face(u-r,u+r,sill,t,.072,g.flank,r>1?g.garageTile:54,.73,1)
          else{
            face(u-r-.095,u+r+.095,t,t+.112,.136,g.belt)
            face(u-r-.087,u-r,sill,t,.117,g.trim)
            face(u+r,u+r+.087,sill,t,.117,g.trim)
            if(g.agricultural&&r>1)block(u-r-.13,u+r+.13,t+.127,t+.205,.195,g.belt)
          }
        }
      }
      if(!isFront&&L>4.4){
        const a=g.seed%2===0?L*.32:L*.68,r=min(1.13,L*.17)
        if(!detail)face(a-r,a+r,top-.925,top-.44,.035,g.flank,g.agricultural||g.seed%3===0?61:39,.51,.89)
        else face(a-r-.05,a+r+.05,top-.435,top-.369,.128,g.belt)
      }
      if(isFront&&driveway!=null&&g.shedDoors&&detail){
        const t=min(top-.2,ground(x+dx*driveway,z+dz*driveway)+2.364)
        face(driveway-width*.5-.15,driveway+width*.5+.15,t+.08,t+.15,.192,g.belt)
      }
      continue
    }
    if(garage){
      if(g&&detail&&isFront&&driveway!=null&&L>4){
        const y=min(top-.175,base+2.57)
        if(g.light||g.seed%4===1)face(L*.5-.42,L*.5+.42,y-.103,y+.021,.19,0xede5bd)
        else if(g.seed%3===2)face(L*.5-.193,L*.5+.193,y-.16,y+.052,.19,g.accent,57)
      }
      continue
    }
    if(streetSide&&shallowSetback.has(house.id)){
      if(!detail)face(entry-.665,entry+.665,ground(x+entry*dx,z+entry*dz)+.035,
          doorstep+1.94,.068,g?.doorColor??white,g?.doorTile??(seed&1?redDoor:blueDoor),.9,.84);
      else block(entry-.78,entry+.78,doorstep+1.94,doorstep+2.1,.13,trim);
    }else if(streetSide){
      const u=entry,y=doorstep,end=y+2.16;
      const extent=min(L,split?2.31:L>8&&seed%3!==1&&driveway===null?min(L-.4,8.2):seed%3===1?2.47:3.82);
      const A=max(.09,min(u-extent*.5,L-extent-.11)),B=min(L-.08,A+extent);
      const depth=extent>4.2?1.83:extent>2.8?1.42:1.07;
      const t=min(top-.22,y+2.41), peaked=(g?g.porchType===1&&!g.ranch:seed%3===1)&&extent<5&&top+.57>t+.64;
      const screen=g?.porchType===3&&extent>3.6&&B-A>3.6&&u-A>1.19&&B-u>1.19;
      const woodRail=g?.porchType===2;
      if(!detail){
        face(u-.685,u+.685,y,end,.065,g?.doorColor??0xece9e5,g?.doorTile??(seed&1?redDoor:blueDoor),.93,.83);
        if(g?.sidelight&&!screen&&u>1.025&&u<L-1.025){
          face(u+.704,u+.93,y+.375,end-.086,.079,g.glaze,56)
          face(u-.94,u+.953,end-.035,min(t-.1,end+.06),.12,trim)
        }
        if(screen){
          face(u-.677,u+.677,y,end,depth-.084,g.glaze,glassDoor,.81,.95);
          for(const [a,b] of [[A+.146,u-.677],[u+.677,B-.146]]){
            face(a,b,y,y+.698,depth-.09,g.flank,53)
            face(a,b,y+.698,t-.15,depth-.086,g.glaze,b-a>1.7?58:56)
            face(a,b,y+.665,y+.756,depth-.076,trim)
          }
          for(const [a,b,c] of [[A,0,depth-.09],[B,depth-.09,0]]){
            panel(pt(a,y,b),pt(a,y,c),pt(a,y+.7,c),pt(a,y+.7,b),g.flank,53)
            panel(pt(a,y+.7,b),pt(a,y+.7,c),pt(a,t-.15,c),pt(a,t-.15,b),g.glaze,56)
          }
        }
        face(A,B,t-.16,t,depth,trim);
        panel(pt(A,t,depth),pt(B,t,depth),pt(B,t+(peaked?0:.32)),pt(A,t+(peaked?0:.32)),roof,roofTile);
        if(peaked){
          const c=(A+B)*.5;
          panel(pt(A,t,depth),pt(B,t,depth),pt(c,t+.64,depth),null,trim,clap);
          panel(pt(A,t,depth),pt(c,t+.64,depth),pt(c,t+.64),pt(A,t),roof,roofTile);
          panel(pt(c,t+.64,depth),pt(B,t,depth),pt(B,t),pt(c,t+.64),roof,roofTile);
        }
        const bottom=min(ground(x+dx*A,z+dz*A),ground(x+dx*B,z+dz*B));
        block(A,B,bottom-.25,y,depth-.035,g?.lower??(seed%4?0x9e9688:0xe1d5c9),g?(woodRail?53:52):seed%4?0:clay);
        for(const q of [A+.16,B-.16]){
          const r=g?.porchType===1?.124:woodRail?.061:.078
          block(q-r,q+r,y,t-.14,depth-.09,woodRail?g.entry:trim,3,depth-.25,false);
        }
      }else{
        const cen=(A+B)*.5;
        panel(pt(A,t-.16),pt(B,t-.16),pt(B,t-.16,depth),pt(A,t-.16,depth),0x92877a);
        const drop=peaked?0:.32;
        panel(pt(A,t-.16),pt(A,t-.16,depth),pt(A,t,depth),pt(A,t+drop),trim);
        panel(pt(B,t-.16,depth),pt(B,t-.16),pt(B,t+drop),pt(B,t,depth),trim);
        if(peaked){
          for(const [a,b] of [[A,cen],[cen,B]]){
            const ya=a===cen?t+.64:t,yb=b===cen?t+.64:t;
            panel(pt(a,ya-.09,depth+.036),pt(b,yb-.09,depth+.036),pt(b,yb+.025,depth+.036),pt(a,ya+.025,depth+.036),0xf8f8ef);
          }
        }
        const landing=ground(x+u*dx+(depth+.32)*dz,z+u*dz-(depth+.32)*dx);
        const steps=min(5,max(1,Math.ceil((y-landing)/.19)));
        for(let i=1;i<steps;i++){
          const stair=y-(y-landing)*i/steps;
          block(u-.77,u+.77,landing-.15,stair,depth+i*.252,0xc2baaa,3,depth+(i-1)*.252-.04);
        }
        for(const q of [A+.16,B-.16]){
          if(g&&(woodRail||screen))continue;
          block(q-.163,q+.163,y,y+.61,depth-.013,g?.lower??0xf3e2cc,g&&g.seed%3===1?52:seed%2?clay:buff,depth-.33);
          block(q-.188,q+.188,y+.61,y+.708,depth+.014,trim,3,depth-.36);
          block(q-.14,q+.14,t-.26,t-.159,depth-.028,trim,3,depth-.303);
        }
        if(!screen&&(!low||extent>4))for(const [a,b] of [[A+.23,u-.81],[u+.81,B-.23]]){
          if(b-a<.19)continue;
          if(g&&(woodRail||g.porchType===0)){
            const m=woodRail?g.entry:g.trim
            if(!woodRail)face(a,b,y+.11,y+.87,depth-.128,g.flank,53)
            else for(const dir of [0,1]){
              const l=y+(dir?.18:.83),r=y+(dir?.83:.18)
              panel(pt(a,l,depth-.117),pt(b,r,depth-.117),pt(b,r+.052,depth-.117),pt(a,l+.052,depth-.117),m)
            }
            for(const h of [.124,.865])face(a,b,y+h,y+h+.082,depth-.11,m)
            face(b-.078,b,y,y+.948,depth-.097,m)
            continue
          }
          for(const h of [.14,.89])block(a,b,y+h,y+h+.068,depth-.093,trim,3,depth-.193);
          const n=Math.ceil((b-a)/.165);
          for(let i=1;i<n;i++){
            const u=a+(b-a)*i/n;
            face(u-.024,u+.024,y+.18,y+.89,depth-.107,trim,3,.76,.86);
            if(!low)face(u+.024,u-.024,y+.18,y+.89,depth-.144,trim,3,.61,.72);
          }
          block(b-.055,b+.055,y,y+1,depth-.08,trim,3,depth-.2);
        }
        if(g&&g.porchType===1&&extent>2.2){
          for(const [s,k] of [[A+.24,1],[B-.24,-1]]){
            const a=s+(k>0?0:-.366),b=a+.366,fa=t-(k>0?.64:.22),fb=t-(k>0?.22:.64);
            panel(pt(a,fa,depth-.108),pt(b,fb,depth-.108),pt(b,fb+.086,depth-.108),pt(a,fa+.086,depth-.108),trim)
          }
        }
        const q=u-.84;
        block(q-.079,q+.079,y+1.51,y+1.79,.205,0x2e3235,3,.04);
        face(q-.059,q+.059,y+1.55,y+1.728,.21,0xeed6ab);
      }
    }
    if(L<2.06)continue;
    for(let row=0;row<floors;row++){
      const intervals=[[.32,L-.32]];
      const exclude=(u,w)=>{
        for(let i=intervals.length-1;i>=0;i--){
          const [a,b]=intervals[i];
          if(u+w<=a||u-w>=b)continue;
          intervals.splice(i,1,[a,u-w],[u+w,b]);
        }
      };
      if(!row&&streetSide)exclude(entry,1.07);
      if(!row&&isFront&&driveway!=null)exclude(driveway,width/2+.52);
      const floorH=(top-doorstep)/floors;
      const sill=doorstep+row*floorH+(split?1.79:min(.79,floorH*.24));
      const lintel=min(doorstep+(row+1)*floorH-.43,sill+1.56);
      for(const [a,b] of intervals){
        if(b-a<1.32)continue;
        const n=max(1,Math.round((b-a)/(isFront?(g?.frontStep??3.93):g?5.16:4.76)));
        for(let col=0;col<n;col++){
          const style=s+col*3+row*11,u=a+(col+.5)*(b-a)/n;
          const f=g?((g.seed+29*col+37*row+43*j+(u>entry?17:0))%101)/101:0
          const wide=(b-a)/n>2.52&&(g?(isFront&&!row?f<g.windowPlan+((u<entry)===(g.leftWide===1)?.124:-.066):f<.12):((isFront&&!row&&style%3!==0)||style%5===2));
          const span=min(wide?(g?.ranch?1.267:1.1):g?.span??.545,(b-a)/n*.4);
          const left=u-span,right=u+span;
          const bay=wide&&isFront&&!row&&!split&&(g?g.bay:seed%5===3)&&abs(u-entry)>3.29&&!shallowSetback.has(house.id);
          if(!detail){
            const tile=wide?(g?.paired?58:picture):style%6===1?lamp:g&&(style+g.seed)%3?56:sash;
            face(left,right,sill,lintel,.066,g?.glaze??(style%3===1?0xe2e6ea:white),tile,.97,.83);
            if(split)face(left,right,doorstep+.19,doorstep+.87,.067,0xc7d1d6,picture,.8,.93);
          }else if(bay){
            // Angled projecting window with a hipped copper or shingle cap.
            const al=left+.348,br=right-.348;
            const edge=[[left,.075],[al,.55],[br,.55],[right,.075]];
            const mat=seed%2?0x60615b:0x525256;
            for(let k=1;k<4;k++){
              const [a,f]=edge[k-1],[b,g]=edge[k];
              const quad=(y,h,r,tile)=>panel(pt(a,y,f),pt(b,y,g),pt(b,h,g),pt(a,h,f),r,tile);
              quad(sill-.157,sill,trim,3);quad(sill,lintel,white,k===2?picture:sash);
              quad(lintel,lintel+.12,trim,3);
            }
            panel(pt(al,sill-.157,.55),pt(left,sill-.157,.075),pt(right,sill-.157,.075),pt(br,sill-.157,.55),0x6a665c);
            const cap=lintel+.12;
            panel(pt(al,cap,.55),pt(br,cap,.55),pt(br,cap+.25),pt(al,cap+.25),mat);
            panel(pt(left,cap,.075),pt(al,cap,.55),pt(al,cap+.25),null,mat);
            panel(pt(br,cap,.55),pt(right,cap,.075),pt(br,cap+.25),null,mat);
          }else if(isFront||!low){
            if(g&&!isFront){
              face(left-.065,right+.065,sill-.09,sill,.114,trim)
              if(!g.compact)face(left-.043,right+.043,lintel,lintel+.082,.09,g.flank)
              continue
            }
            if(g?.canopy&&isFront&&!row&&!split&&lintel+.36<top-.16){
              const c=lintel+.116
              panel(pt(left-.111,c,.554),pt(right+.111,c,.554),pt(right+.111,c+.22,.04),pt(left-.111,c+.22,.04),g.fabric,62);
              face(left-.111,right+.111,c-.106,c,.554,g.fabric,62)
              face(left-.111,right+.111,c-.12,c-.106,.56,g.trim)
            }else if(g&&isFront&&wide&&!row&&g.transom&&!split&&lintel+.288<top-.16&&g.seed%5===2){
              panel(pt(left-.096,lintel+.136,.498),pt(right+.096,lintel+.136,.498),pt(right+.096,lintel+.288,.025),pt(left-.096,lintel+.288,.025),g.weather)
              face(left-.096,right+.096,lintel+.052,lintel+.136,.498,g.accent)
            }
            block(left-.058,right+.058,sill-.079,sill,.148,trim);
            face(left-.049,right+.049,lintel,lintel+.077,.091,trim,3,.72,.94);
            if((g?g.shutter:seed%4!==1)&&(b-a)/n>2*span+.8){
              for(const q of [left-.34,right+.012]){
                face(q,q+.329,sill-.037,lintel+.067,.08,accent,g?57:1,.75,.94);
                if(g)continue;
                for(const y of [sill+.068,sill+(lintel-sill)*.49,lintel-.077]){
                  face(q,q+.329,y,y+.058,.089,accent);
                }
              }
            }
          }
        }
      }
    }
  }
}

function geometry(buffer,house,ground,lod,low){
  if(surveyed(house.id))return drawSurvey(buffer,house,ground,lod,low,roofTriangles);
  if(addedRoof(house.id))return drawAdded(buffer,house,lod);
  if(house.access)return residential(buffer,house,ground,lod,low);
  if(lod>0&&house.commercial&&house.fit<3&&!house.gabled)roofEquipment(buffer,house,lod,low);
  if(lod>0&&((districtHeights[house.id]&&house.id!==5413)||house.id===1843))return;

  const {p,id,base,top,land,core,commercial,parts,front,seed,gabled}=house;
  const at=(pt,y)=>[pt[0],y,pt[1]];
  const roofTone=house.roofColor||slate[seed%8], facadeTone=(commercial?brick:siding)[seed%8];
  const depot=id===1002,g=house.guess;
  const panel=(...args)=>buffer.panel(...args);
  const cut=!!(portal[id]||setback[id]), ceiling=base+(portal[id]?5.15:2.8);
  const warehouse=commercial&&!core&&!land&&!districtHeights[id]&&!cut&&
    (g?.kind!=null?g.workspace:house.area>2400||seed%4===2);
  const retail=commercial&&!core&&!land&&!warehouse&&!cut&&top-base>3.7&&(g?.kind!=null?g.kind===5:seed%4!==1);
  if(lod===0) {
    if(house.fit>=3){
      // Use the same fitted planes on qualifying large outlines. Keep the
      // existing commercial walls, doors and fabrication details below.
      residential(buffer,house,ground,0,low,true);
    }else if(gabled){
      // Pitch the two roof planes along the longest wall of a rectangular house.
      const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
      const k=distance(p[0],p[1])<distance(p[1],p[2])?0:1;
      const [a,b,c,d]=[0,1,2,3].map(j=>at(p[(k+j)%4],top));
      const mid=(a,b)=>[(a[0]+b[0])/2,top+Math.min(3,.23*distance(p[k],p[k+1])),(a[2]+b[2])/2];
      const e=mid(a,b), f=mid(c,d);
      if(cut)for(const [i,j,k] of roofTriangles(p)){
        panel(at(k,ceiling),at(j,ceiling),at(i,ceiling),null,0x6c6561);
      }
      panel(a,b,e,null,facadeTone,1);
      panel(c,d,f,null,facadeTone,1);
      buffer.roof(house,b,c,f,e,depot?0x92452e:roofTone,2);
      buffer.roof(house,d,a,e,f,depot?0x92452e:roofTone,2);
    } else {
      for(const [a,b,c] of roofTriangles(p)){
        buffer.roof(house,at(a,top),at(b,top),at(c,top),null,roofTone);
        if(cut)panel(at(c,ceiling),at(b,ceiling),at(a,ceiling),null,0x6c6561);
      }
    }
  }
  function walls(ring,under){
    for(let j=0;j<ring.length;j++){
      const [x,z]=ring[j], [x2,z2]=ring[(j+1)%ring.length];
      const L=Math.hypot(x2-x,z2-z);
      if(L<.01)continue;
      const dx=(x2-x)/L, dz=(z2-z)/L;
      // The square and theater receive custom frontage art from downtown.js.
      if(lod>0&&((id===1979&&dz>.99&&x>-43)||(id===3537&&j===1)||(id===1613&&j===1)||
          (id===3179&&j===2)||(id===6557&&j===0)||(id===2678&&j===3)||(id===5413&&(j===4||j===5))))continue;
      // u runs right along this wall, w forward into the street.
      const pt=(u,y,w=0)=>[x+dx*u+dz*w,y,z+dz*u-dx*w];
      const face=(a,b,y,h,w,c,t=3,oc=1,to=1)=>panel(pt(a,y,w),pt(b,y,w),pt(b,h,w),pt(a,h,w),c,t,oc,to);
      const slab=(a,b,y,h,w,c,t=3,back=0)=>{
        face(a,b,y,h,w,c,t,.88);
        if(low&&w<.48)return;
        panel(pt(a,h,w),pt(b,h,w),pt(b,h,back),pt(a,h,back),c);
        panel(pt(a,y,back),pt(b,y,back),pt(b,y,w),pt(a,y,w),c,3,.6,.6);
        panel(pt(a,y,back),pt(a,y,w),pt(a,h,w),pt(a,h,back),c);
        panel(pt(b,y,w),pt(b,y,back),pt(b,h,back),pt(b,h,w),c);
      };
      const minY=under||!cut?house.floor:ceiling, maxY=under?ceiling:top;
      const shopping=core&&commercial&&L>5;
      const sections=shopping?Math.max(1,Math.round(L/10.4)):Math.ceil(L/15);
      const sectionWidth=L/sections;
      for(let n=0;n<sections;n++){
        const a=n*sectionWidth,b=a+sectionWidth,mid=(a+b)/2, s=seed+j*13+n*7;
        const y=ground(x+dx*mid,z+dz*mid);
        const rgb=id===1843?0xe4bf93:g?.weather??(shopping?brick[s%8]:facadeTone);
        const frontFacing=(id===1979?dx>-.1&&dx<.1&&x> -45&&dz>.9:j===front), leading=frontFacing&&n===Math.floor((sections-1)/2);
        const facade=(!cut||under)&&L>2.8, trim=commercial?(core?0xe3d5be:0xddd9cf):0xfaf2e2;
        if(lod===0){
          const start=(!cut||under)?Math.min(y+.43,maxY-.2):minY;
          if(start>minY)face(a,b,minY,start,0,commercial?0xbbb1a1:rgb,0,.32,.81);
          const surface=!commercial?clap:warehouse?(g?.agricultural?50:metal):depot?clay:
            id===1843||(!land&&((shopping?s:seed)%4===1))?buff:clay;
          const shades=surface===clay?[0xfff6e6,0xf0ded8,0xf6e7e1,0xe5cebf]:
              surface===buff?[0xf6f1ec,0xe3d2be,0xd0d2d3,0xffead0]:[white];
          const paint=g?(surface===metal||surface===50?g.tone:g.flank):surface===clap?rgb:shades[((shopping?s:seed)>>2)%shades.length];
          const steps=Math.ceil((maxY-start)/4.2);
          const cols=Math.max(1,Math.round(sectionWidth/(surface===metal?4.7:5.25)));
          for(let m=0;m<steps;m++){
            for(let i=0;i<cols;i++){
              face(a+sectionWidth*i/cols,a+sectionWidth*(i+1)/cols,
                  start+(maxY-start)*m/steps,start+(maxY-start)*(m+1)/steps,
                  0,paint,surface,m===0?.85:1,m===steps-1?.81:1);
            }
          }
          continue;
        }
        if(sectionWidth<1.3)continue;
        const detail=lod===2;
        const tone=g?.sign??canopy[s%8];
        if(detail&&id===1979&&frontFacing&&leading&&!under){
          // Projecting Art Deco blade. Each side reads from street level.
          const sign=(a,b,y0,y1,tint,tile=3)=>{
            panel(pt(mid-.19,y0,a),pt(mid-.19,y0,b),pt(mid-.19,y1,b),pt(mid-.19,y1,a),tint,tile);
            panel(pt(mid+.19,y0,b),pt(mid+.19,y0,a),pt(mid+.19,y1,a),pt(mid+.19,y1,b),tint,tile);
          };
          sign(.18,1.63,y+3.83,y+10.48,white,28);
          face(mid-.19,mid+.19,y+3.83,y+10.48,1.63,0x972b27);
          for(const k of [-.18,.13])face(mid+k,mid+k+.05,y+3.83,y+10.48,1.64,cream);
          for(let k=0;k<19;k++)face(mid-.045,mid+.045,y+3.97+k*.34,y+4.05+k*.34,1.645,0xffd274);
          for(let k=0;k<3;k++)slab(mid-.35+k*.09,mid+.35-k*.09,y+10.48+k*.18,y+10.66+k*.18,1.7-.1*k,cream);
          for(const k of [-1,1]){
            const u=mid+k*4.1;
            slab(u-.33,u+.33,y+3.64,top+.8,.43,0xeac591);
            slab(u-.2,u+.2,y+4.24,top+.28,.49,0x87362c);
            for(const off of [-.12,.12])face(u+off-.03,u+off+.03,y+4.24,top+.28,.51,cream);
          }
        }
        if(detail&&id===1843&&frontFacing&&leading){
          // Corner civic entrance with warm stone columns, seal and pediment.
          for(const p of [-4.25,-2.1,2.1,4.25]){
            const u=mid+p;
            slab(u-.24,u+.24,y+.04,y+3.18,1.6,cream,3,1.12);
            for(const h of [.04,2.62])slab(u-.34,u+.34,y+h,y+h+.21,1.75,stone,3,1.05);
          }
          panel(pt(mid-5.2,y+3.66,1.69),pt(mid+5.2,y+3.66,1.69),pt(mid,y+5.25,1.69),null,cream);
          panel(pt(mid-4.1,y+3.82,1.73),pt(mid+4.1,y+3.82,1.73),pt(mid,y+5,1.73),null,0xa67a58);
          face(mid-.4,mid+.4,y+3.89,y+4.69,1.76,white,29);
        }
        if(detail&&depot&&L>20){
          slab(a,b,y+2.67,y+2.91,2.12,0x9a472f);
          for(const u of [a+.5,b-.5])slab(u-.11,u+.11,y-.4,y+2.68,1.86,iron,3,1.65);
        }
        if(!under){
          // Eaves and the parapet silhouettes are visible from across the street.
          if(!detail)face(a,b,top-.22,top+.015,.075,trim);
          else if(shopping){
            const cornice=top+(s%4)*.26;
            slab(a,b,top-.14,cornice+.03,.18,rgb,0);
            slab(a-.035,b+.035,cornice+.03,cornice+.22,.33,cream);
            slab(a,b,top-.35,top-.23,.24,stone);
            if(!low)for(let u=a+.33;u<b-.09;u+=.65)face(u,u+.18,top-.22,top-.05,.22,stone);
          } else if(detail)slab(a,b,top-.2,top+.02,.24,trim,3,.08);
        }
        if(facade&&!detail){
          face(a,b,y-1,y+.35,.025,commercial?0x806c5c:0x948f82,3,.28,.94);
        }
        if(under && portal[id] && !shopping)continue;
        if(warehouse&&sectionWidth>4.4){
          const bay=g?.agricultural?leading:frontFacing&&s%3!==1||leading;
          if(g?.workspace&&detail){
            face(a,b,top-.42,top-.265,.109,g.belt);
            if(!bay&&sectionWidth>5.5){
              const h=top-.795
              face(mid-1.22,mid+1.22,h-.753,h,.084,g.flank,61,.53,.96)
            }
          }
          if(bay){
            const span=Math.min(2.21,sectionWidth*.36);
            const t=Math.min(top-.37,y+3.83);
            if(!detail)face(mid-span,mid+span,y+.04,t,.064,g?.flank??0xbeccd1,g?.garageTile??vehicleDoor,.7,.91);
            else{
              slab(mid-span-.15,mid+span+.15,t,t+.137,.255,iron);
              for(const d of [-1,1]){
                const q=mid+d*(span+.08);
                slab(q-.063,q+.063,y-.05,t,.168,0x807f7a);
                if(!g?.agricultural)slab(q-.083,q+.083,y-.12,y+.88,.64,0xe1a529,3,.47);
              }
            }
          }else if(detail&&n%2===0)slab(a+.03,a+.22,y+.17,top-.05,.124,0xaead9f);
          continue;
        }
        if(retail&&frontFacing&&sectionWidth>5.4){
          const t=Math.min(top-.58,y+3.21),fiber=g?.sign??canopy[seed%8];
          if(!detail){
            face(a+.22,mid-.85,y+.34,t-.29,.083,0xe4e4de,seed%2?shop:cafe);
            face(mid-.84,mid+.84,y+.03,t-.29,.083,white,glassDoor);
            face(mid+.85,b-.22,y+.34,t-.29,.083,0xf2ede4,seed%2?cafe:shop);
            face(a,b,t-.31,t+.29,.155,fiber);
            if(g?.glassBand)face(a+.13,b-.13,t+.212,t+.274,.191,g.trim)
          }else{
            slab(a+.026,a+.287,y-.03,t+.27,.207,trim);
            slab(b-.29,b-.026,y-.03,t+.27,.207,trim);
            slab(a+.03,b-.03,t-.42,t-.23,1.55,fiber);
            slab(a+.03,b-.03,t-.45,t-.42,1.59,trim);
            for(const u of [mid-.86,mid+.82])slab(u,u+.046,y-.03,t-.3,.155,iron);
          }
          continue;
        }
        const store=facade&&shopping&&sectionWidth>=4.2;
        if(store){
          const door=mid-.8;
          if(!detail){
            const shopGlass=g?.glaze??[white,0xffeddd,0xd4e5ed,0xfff9d9][s%4];
            face(a+.26,door-.12,y+.27,y+2.86,.09,shopGlass,s%2?shop:cafe);
            face(door,door+1.6,y+.04,y+2.86,.09,white,glassDoor);
            face(door+1.72,b-.26,y+.27,y+2.86,.09,shopGlass,s%2?cafe:shop);
            face(a,b,y+2.86,y+3.74,.15,tone);
          }else{
            // Deep reveals, stone pilasters, edged awnings and open-air marquees.
            const maj=land&&land[0]===0&&leading;
            const civic=land&&land[0]===1&&leading;
            slab(a+.025,a+.28,y-.52,y+3.78,.245,trim);
            slab(b-.28,b-.025,y-.52,y+3.78,.245,trim);
            for(const u of [door-.12,door+1.6])slab(u,u+.12,y-.15,y+2.89,.19,iron);
            slab(a,b,y+3.72,y+3.91,.36,trim);
            slab(a+.23,b-.23,y+.15,y+.27,.185,stone);
            if(maj||civic){
              slab(a+.15,b-.15,y+2.82,y+3.56,1.76,maj?0x892f24:0x345065);
              for(const h of [2.81,3.58])slab(a+.15,b-.15,y+h,y+h+.07,1.83,cream);
              if(maj){
                for(let l=a+.32;l<b-.28;l+=.34){
                  for(const h of [2.92,3.42])face(l,l+.08,y+h,y+h+.08,1.79,0xffe49d);
                }
              }
            } else {
              panel(pt(a+.18,y+2.65,1.13),pt(b-.18,y+2.65,1.13),pt(b-.18,y+2.99,.18),pt(a+.18,y+2.99,.18),tone,11);
              face(a+.18,b-.18,y+2.49,y+2.65,1.13,tone,11);
              face(a+.18,b-.18,y+2.46,y+2.5,1.135,cream);
              if(s%3===0){
                for(let u=a+.25;u<b-.39;u+=.56){
                  panel(pt(u,y+2.67,1.14),pt(u+.22,y+2.67,1.14),pt(u+.22,y+3.01,.18),pt(u,y+3.01,.18),cream);
                  face(u,u+.22,y+2.49,y+2.67,1.145,cream);
                }
              }
            }
            const name=leading&&land?land[0]:(8+s%8);
            const span=Math.min(sectionWidth*.39,name>=2&&name<=5?3.6:2.4);
            const ht=maj||civic?y+3.19:y+3.36;
            face(mid-span,mid+span,ht-.29,ht+.29,maj||civic?1.8:.2,white,12+name);
            if(!low&&!maj&&!civic&&s%2){
              const u=a+.38;
              slab(u-.035,u+.035,y+3.7,y+3.8,1.6,iron);
              panel(pt(u,y+2.8,1.58),pt(u,y+2.8,.8),pt(u,y+3.58,.8),pt(u,y+3.58,1.58),white,29+(s%4));
              panel(pt(u,y+2.8,.8),pt(u,y+2.8,1.58),pt(u,y+3.58,1.58),pt(u,y+3.58,.8),white,29+(s%4));
            }
          }
        }
        // Upper casements, or street-level windows on the residential blocks.
        const first=store?y+4.16:cut&&!under?ceiling+.1:y+.08;
        const count=Math.min(5,Math.floor((maxY-first+.38)/2.84));
        const cols=Math.max(1,Math.round(sectionWidth/(commercial?3.0:3.85)));
        const width=Math.min(1.5,sectionWidth/cols*.57);
        const entry=facade&&!store&&leading;
        for(let row=0;row<count;row++){
          const sill=first+row*(maxY-first)/count+.67;
          const lintel=Math.min(maxY-.46,sill+(commercial?1.78:1.46));
          if(lintel-sill<.55)continue;
          for(let col=0;col<cols;col++){
            const u=a+(col+.5)*sectionWidth/cols;
            const left=u-width*.5,right=left+width;
            if(!row&&entry&&col===Math.floor(cols/2)){
              if(!detail)face(u-.61,u+.61,y+.04,y+2.28,.09,white,commercial?glassDoor:blueDoor);
              else{
                slab(u-1.02,u+1.02,y-.35,y+.09,.95,stone);
                slab(u-1.07,u+1.07,y+2.32,y+2.52,1.05,tone);
                for(const h of [-.91,.81])slab(u+h,u+h+.11,y+.085,y+2.34,.82,trim,3,.7);
                if(land)face(u-2.7,u+2.7,y+2.53,y+3.04,.21,white,12+land[0]);
              }
              continue;
            }
            if(!detail)face(left,right,sill,lintel,.055,white,(s+col+row*2)%13===0?lamp:commercial?steel:sash);
            else{
              if(commercial){
                slab(left-.12,right+.12,sill-.13,sill,.23,trim);
                face(left-.1,right+.1,lintel,lintel+.17,.115,trim);
                if(!low)face(left-.15,right+.15,sill-.31,sill-.13,.025,0x724133,3,1,.6);
              }else{
                for(const w of [left-.29,right+.025])face(w,w+.26,sill-.04,lintel+.05,.084,tone,1);
                face(left-.07,right+.07,sill-.1,sill,.125,trim);
              }
            }
          }
        }
      }
    }
  }
  walls(p,false);
  if(cut)for(const ring of parts)walls(ring,true);
}

const key=(ix,iz)=>ix*2048+iz;
function index(raw,ground,tones=null,patches=null,lite=false){
  const cells=new Map(), sizes=lite?[96,56,35]:[192,112,56];
  // Track the longest half-span at each scale. Even the widest factory is
  // included when only its edge reaches the active circle.
  const levels=sizes.map(size=>({size,groups:new Map(),padX:0,padZ:0,live:new Set()}));
  raw.forEach((row,id)=>{
    if(removed.has(id)||id===4109||id===1002||id===3782||id===3469||id===3540||id===4616||id===860||id===3252||id===1606||id===29)return; // Plaza and Harvester Inn use dedicated geometry.
    const p=[];
    let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity,lo=Infinity,hi=-Infinity;
    for(let k=2;k<row.length;k+=2){
      const x=row[k]/100,z=row[k+1]/100,y=ground(x,z);
      west=Math.min(west,x);east=Math.max(east,x);
      south=Math.min(south,z);north=Math.max(north,z);
      lo=Math.min(lo,y);hi=Math.max(hi,y);
      p.push([x,z]);
    }
    const x=(west+east)/2,z=(south+north)/2;
    const core=Math.abs(x)<160&&Math.abs(z)<180;
    const area=p.reduce((sum,[x,z],i)=>{
      const [u,v]=p[(i+1)%p.length];
      return sum+x*v-z*u;
    },0)/2;
    const land=landmark[id],seed=(id*16807+1123)%8191;
    const commercial=!!land||!!districtHeights[id]||area>400||core;
    const access=(!addedRoof(id)||surveyed(id))&&!commercial&&!portal[id]&&!setback[id]?getAccess(p,row[1],id,seed):null;
    const nominal=Math.max(3.06,row[0]/100);
    const split=!!access&&!access.garage&&nominal<5.54&&area>125&&(x>900||z>1300||x< -1050)&&seed%4===0;
    const h=districtHeights[id]||(land?land[2]:portal[id]?9.8:core?8.5+seed%4:!access?nominal:split?4.52:
      access.garage?2.78+(seed%7)*.079:nominal>=5.54?Math.min(7.3,nominal+.32):
      Math.max(3.28,Math.min(4.13,nominal*.84+(seed%4)*.071)));
    // The 2022 point cloud can resolve a roof even beneath the 2025 canopy.
    // Keep the photographed buildings, retail sets and clearance portals intact.
    const wide=wideFits.has(id)&&!core&&!land&&!districtHeights[id]&&!portal[id]&&!setback[id];
    const j=id*5,fit=(access||wide||addedRoof(id))&&!surveyed(id)&&planes.length===raw.length*5?planes.charCodeAt(j+3):0;
    const eave=fit?planes.charCodeAt(j)*.05:0;
    const ridge=fit>=3?planes.charCodeAt(j+4)*.005:.5;
    const rise=fit===1||fit>=3?Math.max(.48,Math.min(5.65,planes.charCodeAt(j+1)*.025)):0;
    const height=addedRoof(id)?row[0]*.01:wide&&fit?eave:fit?Math.max(access.garage?2.45:3.18,Math.min(access.garage?4.6:8.55,eave)):h;
    const base=hi, top=base+surveyEaves(id,height), floor=lo-1.3;
    const gabled=p.length===4&&(!commercial||id===1002)&&!portal[id];
    const opening=portal[id]||setback[id];
    const parts=surveyed(id)?surveyParts(id,p):opening?undercroft(p,opening):[p];
    // Offsets are signed texels from the original NAIP raster to the
    // contact sheet. Keep the unrounded origin through interpolation.
    const patch=6*id, code=patches?.getUint8(patch+5)||0;
    const source=patches?.getUint8(patch+4),density=source>1?1/1.5:1/.75;
    const roofPatch=source?{source,density,
      u:patches.getInt16(patch,true)+4825*density,
      v:patches.getInt16(patch+2,true)+6075*density,
      hip:code>2
    }:null;
    const house={fit,ridge,rise,roofPatch,id,p,area,base,top,floor,commercial,land,core,gabled,seed,access,parts,split,
      roofColor:roofColor(tones,id,!!access||wide&&fit>=3),axis:fit>=3?planes.charCodeAt(j+2):code?(code-1)%2+1:tones?.[id*4+3]||0,
      front:surveyEdge(id,land?land[1]:row[1]),shallow:shallowSetback.has(id),west,east,north,south};
    house.guess=addedRoof(id)||land||districtHeights[id]?null:undefined;
    for(let i=Math.floor(west/32);i<=Math.floor(east/32);i++)
      for(let j=Math.floor(south/32);j<=Math.floor(north/32);j++){
        const k=key(i,j);
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(house);
      }
    if(id===791||id===2201||id===1642||id===4775)return; // Stadium and Chestnut landmarks keep collision rings but are drawn by districts.js.
    for(let i=0;i<3;i++){
      const level=levels[i],{size,groups}=level, k=key(Math.floor(x/size),Math.floor(z/size));
      level.padX=Math.max(level.padX,east-x);
      level.padZ=Math.max(level.padZ,north-z);
      if(!groups.has(k))groups.set(k,{west,east,north,south,id:k,houses:[],mesh:null,order:groups.size});
      const group=groups.get(k);
      group.houses.push(house);
      group.west=Math.min(west,group.west);group.east=Math.max(east,group.east);
      group.south=Math.min(south,group.south);group.north=Math.max(north,group.north);
    }
  });
  return {cells,levels};
}
async function loadRoofPatches(scene){
  // No mip chain. Each independent crop has a one-texel guard for bilinear
  // filtering. One optional GPU texture for every block in the entire city.
  if(scene.getEngine().getCaps().maxTextureSize<2048)return null;
  try{
    const [bytes,texture]=await Promise.all([
      asset('./roof-patches.bin','arrayBuffer',null,true),
      new Promise(resolve=>{
        const expire=setTimeout(()=>resolve(null),11000)
        const done=value=>{clearTimeout(expire);resolve(value)}
        const t=new B.Texture(scene.metadata?.fast?'lite-roof-patches.webp':'./roof-patches.webp',scene,true,true,B.Texture.BILINEAR_SAMPLINGMODE,
          ()=>done(t),()=>done(null));
      })
    ]);
    if(!bytes||!texture)return null;
    texture.wrapU=texture.wrapV=B.Texture.CLAMP_ADDRESSMODE;
    texture.anisotropicFilteringLevel=1;
    return {bytes,texture};
  }catch{return null}
}
export async function makeBuildings(scene,ground,low,houseRows){
  const [response,materials,samples,roofs]=await Promise.all([houseRows?null:fetch('./houses.json'),materialAtlas(scene,low),
    asset('./roof-tones.bin','arrayBuffer',null,true).catch(()=>null),loadRoofPatches(scene)]);
  if(!houseRows&&!response.ok)throw new Error('Could not load the Canton footprint table.');
  const raw=houseRows||await response.json();
  const {cells,levels}=index(raw,ground,samples?.byteLength===raw.length*4?new Uint8Array(samples):null,
    roofs?.bytes.byteLength===raw.length*6?new DataView(roofs.bytes):null,scene.metadata?.lite);
  const mat=new B.StandardMaterial('Canton · architecture',scene);
  mat.diffuseTexture=materials;
  // Window tiles share the facade atlas. Gloss is restricted to the dark
  // pane areas so the white trim and surrounding siding remain diffuse.
  const store=B.Effect.ShadersStore;
  if(!store.CantonGlassPixelShader){
    store.CantonGlassVertexShader=store.defaultVertexShader;
    store.CantonGlassPixelShader=store.defaultPixelShader.replace('#define CUSTOM_FRAGMENT_BEFORE_FOG',`
    #if defined(DIFFUSE) && defined(NORMAL)
    if(vDiffuseUV.x<.75 && vDiffuseUV.y>.625 && vDiffuseUV.y<.8125){
      float glaze=1.-smoothstep(.25,.49,max(baseColor.b,baseColor.r));
      vec3 rr=reflect(-viewDirectionW,normalW);
      float ang=atan(rr.x,rr.z), edge=1.-abs(dot(normalW,viewDirectionW));
      float trees=.118+.074*sin(ang*11.+.063*vPositionW.x)+.057*sin(ang*19.+vPositionW.z*.27)+.022*sin(ang*66.);
      float green=.49+.26*sin(ang*30.+vPositionW.x*.28)+.17*sin(ang*23.+vPositionW.y*.6);
      vec3 land=mix(vec3(.09,.145,.104),vec3(.27,.315,.248),green);
      vec3 clr=mix(land,vec3(.645,.736,.821),smoothstep(trees-.012,trees+.012,rr.y));
      clr=mix(clr,vec3(.27,.47,.716),smoothstep(.18,.74,rr.y));
      color.rgb=mix(color.rgb,clr,glaze*(.24+.50*edge*edge));
    }
    #endif`);
  }
  if(roofs){
    if(!store.CantonRoofPixelShader){
      store.CantonRoofVertexShader=store.CantonGlassVertexShader;
      store.CantonRoofPixelShader=store.CantonGlassPixelShader
        .replace('#define CUSTOM_FRAGMENT_DEFINITIONS','uniform sampler2D cantonRoofMap;')
        .replace('baseColor.rgb*=vColor.rgb;',
          'if(vColor.b<0.){baseColor.rgb*=texture2D(cantonRoofMap,vColor.rg).rgb*(-vColor.b);}else{baseColor.rgb*=vColor.rgb;}');
    }
    mat.customShaderNameResolve=(_name,_uniforms,_buffers,samplers)=>{
      samplers.push('cantonRoofMap');
      return 'CantonRoof';
    };
    mat.onBindObservable.add(()=>mat.getEffect()?.setTexture('cantonRoofMap',roofs.texture));
  }else mat.customShaderNameResolve=()=>'CantonGlass';
  mat.specularColor=new B.Color3(.035,.033,.032);
  mat.ambientColor=new B.Color3(.22,.21,.2);
  mat.maxSimultaneousLights=2;
  const shellMat=scene.metadata?.fast?lightArchitecture(scene,materials,roofs):mat;
  const ranges=low?[410,144,66]:[630,255,107];
  let lastX=Infinity,lastZ=Infinity;
  function update(x,z){
    if((x-lastX)**2+(z-lastZ)**2<36)return;
    lastX=x;lastZ=z;
    levels.forEach(({groups,size,padX,padZ,live},lod)=>{
      const r=scene.metadata?.fast?[140,58,34][lod]:scene.metadata?.lite?[219,90,43][lod]:ranges[lod];
      const retiring=(r+45)**2;
      function distance2(q){
        const dx=Math.max(0,x-q.east,q.west-x),dz=Math.max(0,z-q.north,q.south-z);
        return dx*dx+dz*dz;
      }
      // Visiting only currently resident and intersecting grid cells avoids a
      // scan of the whole city after each six metres of motion.
      for(const group of live){
        const d=distance2(group);
        if(d>retiring){
          group.cancel?.();group.cancel=null;group.mesh?.dispose();group.mesh=null;live.delete(group);
        }else if(group.mesh)group.mesh.metadata.caster=lod===0&&d<14400;
      }
      const pending=[];
      const i1=Math.floor((x+r+padX)/size),j1=Math.floor((z+r+padZ)/size);
      for(let i=Math.floor((x-r-padX)/size);i<=i1;i++)
       for(let j=Math.floor((z-r-padZ)/size);j<=j1;j++){
         const q=groups.get(key(i,j));
         if(q&&!live.has(q)&&distance2(q)<r*r)pending.push(q);
       }
      // Keep draw order stable between the first load and later visits.
      pending.sort((a,b)=>a.order-b.order);
      for(const q of pending){
        live.add(q);
        const jobs=scene.metadata?.jobs,buffer=new Buffer();
        let at=0;
        function step(){
          if(at<q.houses.length){
            const h=q.houses[at++];
            if(h.guess===undefined)h.guess=inferExterior(h);
            geometry(buffer,h,ground,lod,low);
            return false;
          }
          q.cancel=null;
          q.mesh=buffer.mesh(scene,shellMat,'Canton · '+['blocks','windows','trim'][lod]+' '+q.id,lod===0&&distance2(q)<14400);
        }
        if(jobs)q.cancel=jobs.add((q.east+q.west)*.5,(q.south+q.north)*.5,[0,52,70][lod],step);
        else while(step()===false){}
      }
    });
  }
  function blocked(x,z,r=.35){
    if(locustBlocked(x,z,r)||southBlocked(x,z,r)||eastBlocked(x,z,r)||northBlocked(x,z,r))return true;
    for(let i=Math.floor((x-r)/32);i<=Math.floor((x+r)/32);i++){
      for(let j=Math.floor((z-r)/32);j<=Math.floor((z+r)/32);j++){
        const cell=cells.get(key(i,j));
        if(!cell)continue;
        for(const h of cell){
          if(x+r<h.west||x-r>h.east||z+r<h.south||z-r>h.north)continue;
          for(const p of h.parts)if(overlap(p,x,z,r))return true;
        }
      }
    }
    return false;
  }
  return {update,blocked};
}
