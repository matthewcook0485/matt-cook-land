import {parkingLayout,paintParking} from './parking-fit.js'
import {drives} from './local-lanes.js'
import {crownShape} from './canopy-fit.js'
import {paintDistricts} from './markings.js'
import {parkStreetPaint} from './park-road.js'
// Canvas work is shared by the main thread fallback and the terrain worker.
export const S = 160, half = S/2;

export const key = (i,j) => i + 256*j;
export const tile = x => Math.floor((x+half)/S);
// Runway 18/36 endpoints in the game projection from KCTK reference data.
// The lateral taxiway is an interpretation of the 2025 aerial.
export const runway=[[-3329.602,662.718],[-3304.530,1850.717]], apron=[[-3560,1214],[-3317.85,1219]];
  const palette={wood:'#688b49',nature_reserve:'#799949',park:'#81994e',pitch:'#a5bf64',
    swimming_pool:'#68c3d5',track:'#cc845e',playground:'#d1b070',cemetery:'#8ba453',
    apron:'#aba798',parking:'#8d8a81',retail:'#c5bdb0',helipad:'#b5b5ac',aerodrome:'#9dab6b'};
function segmentPath(ctx,p){
  ctx.moveTo(...p[0]);
  for(let i=1;i<p.length;i++)ctx.lineTo(...p[i]);
}
function makePath(p){let path=new Path2D();segmentPath(path,p);return path}
function filledPath(rings){
  const path=new Path2D();
  for(const ring of rings){segmentPath(path,ring);path.closePath()}
  return path;
}

// A winding lake can fill dozens of grid cells. Clip only the render path,
// preserving the exact collision rings. The 16 m apron exceeds the radius
// of the widest shoreline stroke and keeps the clip edges outside the tile.
function shoreline(rings,X,Z){
 const cuts=[[0,X-16,1],[0,X+S+16,-1],[1,Z-16,1],[1,Z+S+16,-1]]
 const data=[]
 for(let ring of rings){
   for(const [axis,c,sign] of cuts){
     if(!ring.length)break
     const out=[]
     let a=ring.at(-1),was=(a[axis]-c)*sign>=0
     for(const b of ring){
       const now=(b[axis]-c)*sign>=0
       if(now!==was){
         const u=(c-a[axis])/(b[axis]-a[axis])
         out.push([a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])])
       }
       if(now)out.push(b)
       a=b;was=now
     }
     ring=out
   }
   if(ring.length>=3)data.push(ring)
 }
 return data.length?filledPath(data):null
}
export function indexLand(graph,geo){
  const index=new Map();
  function bucket(i,j){
    let k=key(i,j),t=index.get(k);
    if(!t){t={water:[],cover:[],paths:[],rail:[],trees:[],leaves:[],shadows:[],roads:[]};index.set(k,t)}
    return t;
  }
  function put(type,obj,points,pad=4) {
    let x0=1e5,z0=1e5,x1=-1e5,z1=-1e5;
    for(const [x,z] of points){x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z)}
    for(let j=tile(z0-pad);j<=tile(z1+pad);j++)
      for(let i=tile(x0-pad);i<=tile(x1+pad);i++) bucket(i,j)[type].push(type==='water'?{rings:obj.rings}:obj);
  }
  const nodes={};
  // Fit pavement and separated walks where imagery supports them. Crossings,
  // parking stall spacing, center paint and two-way usage are game choices.
  const streets=Object.values(graph.edges);
  for(const e of streets)for(const id of [e.u,e.v])nodes[id]=(nodes[id]||0)+1;
  for(const e of streets){
    const w=e.halfWidth||({secondary:6.3,local:5.2,ramp:3.8})[e.class]||2;
    const urban=e.city_m>0&&(e.class==="local"||e.class==="secondary");
    const p=e.xz;
    put('roads',{p,w,urban,walk:e.walk,tone:e.tone,path:makePath(p),name:e.name,
      first:nodes[e.u]>=3,last:nodes[e.v]>=3,len:e.length_m},p,14);
  }
  for(const {p,w,light} of drives)put('roads',{p,w,urban:false,lane:true,light,path:makePath(p)},p,6)
  for(const rings of geo.water) put('water',{rings},rings[0]);
  for(const [tag,rings] of geo.covers)if(palette[tag])
    put('cover',{path:filledPath(rings),tag,fit:tag==='parking'?parkingLayout(rings):null},rings[0]);
  for(const k of ['paths','rail'])for(const p of geo[k])put(k,makePath(p),p);
  return {bucket,put}
}
export function paintGround(ctx,X,Z,size,t,image,frontage,direct){
    // X,Z is southwest corner. Canvas row zero corresponds to north.
    const density=size/S, close=size>=1024;
    ctx.setTransform(density,0,0,-density,-X*density,(Z+S)*density);
    ctx.fillStyle='#a7af66';ctx.fillRect(X,Z,S,S);
    ctx.save();ctx.scale(1,-1);
    // Crop at source so even the nearest tile has a 2K maximum destination.
    const scale=image.width/10800
    ctx.drawImage(image,(X+4825)*scale,(6075-Z-S)*scale,S*scale,S*scale,X,-Z-S,S,S);ctx.restore();
    // Blend lawn into the coarse color mosaic in residential blocks.
    if(t.roads.some(e=>e.urban)&&!t.cover.some(o=>o.tag==='apron')){
      ctx.fillStyle=image.width>1800?'rgba(113,139,73,.25)':'rgba(100,133,62,.47)';ctx.fillRect(X,Z,S,S)
    }
    const area=(p,c)=>{ctx.fillStyle=c;ctx.fill(p,'evenodd')};
    const line=(p,c,w)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(p)};
    ctx.lineJoin=ctx.lineCap='round';
    const square=Math.abs(X+half)<=S&&Math.abs(Z+half)<=S;
    if(square){
      ctx.fillStyle='#b6aa98';ctx.fillRect(-55,-85,106,167);
      if(close){
        ctx.fillStyle='#b4a995';
        for(let k=-84;k<84;k+=1.6)ctx.fillRect(-55,k,106,.052);
        for(let k=-54;k<52;k+=1.6)ctx.fillRect(k,-85,.052,167);
      }
    }
    for(const o of t.cover){
      area(o.path,palette[o.tag]);
      if(o.tag==='pitch')line(o.path,'#e9e8c6',.17);
      if(o.fit){ctx.save();ctx.clip(o.path);paintParking(ctx,o.fit,size);ctx.restore()}
      else if(o.tag==='parking'&&close){
        ctx.save();ctx.clip(o.path);
        for(let i=Math.floor(X/3)*3;i<X+S;i+=3){
          for(let j=Math.floor(Z/16)*16;j<Z+S;j+=16){
            ctx.fillStyle='#cfcab7';ctx.fillRect(i,j,.13,10);ctx.fillRect(i,j+5,3,.13);
          }
        }
        ctx.restore();
      }
    }
    if(square){
      ctx.fillStyle='#889b53';ctx.fillRect(-12,-36,27.3,76);
    }
    if(X< -3290 && X+S> -3620 && Z<1860 && Z+S>610){
      ctx.save();ctx.lineCap='butt';
      const taxi=makePath(apron),strip=makePath(runway);
      line(taxi,'#808084',12);line(taxi,'#edcc73',.31);
      line(strip,'#616468',23);line(strip,'#eee8d7',22.4);
      line(strip,'#65676a',21.6);
      const [U]=runway
      ctx.translate(...U);ctx.rotate(-.0211)
      ctx.fillStyle='#f0eee1'
      for(let i=64;i<1120;i+=37)ctx.fillRect(-.29,i,.58,18)
      for(const s of [-1,1]){
        ctx.fillStyle='rgba(39,38,40,.18)'
        for(let i=0;i<4;i++)ctx.fillRect(s*(1.9+i*.32),16,.16,1155)
        ctx.fillStyle='#f1eee2'
        for(const d of [140,1015])ctx.fillRect(5.7*s-1.55,d,3.1,31)
      }
      ctx.restore();
    }
    for(const p of t.paths)line(p,'#d7caa9',2);
    for(const lake of t.water){
      if(lake.path===undefined)lake.path=shoreline(lake.rings,X,Z)
      const {path}=lake
      if(!path)continue
      line(path,'#beb274',3.8);area(path,'#397fa0');
      ctx.save();ctx.clip(path,'evenodd');
      line(path,'#398fab',28);line(path,'#50acb5',9);line(path,'#88d3c6',2.5);
      line(path,'#d8f4d9',.44);
      if(size>=256){
        ctx.fillStyle='rgba(204,243,255,.32)';
        let seed=107;
        for(let i=1;i<=(close?1000:190);i++){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          const x=X+(seed&65535)/65536*S,z=Z+(seed>>>16)/65536*S;
          ctx.fillRect(x,z,.25+(i%11)*.22,.09+(i%5)*.03);
          if(i%3===0)ctx.fillRect(x+.5,z+.23,1.14,.14);
        }
      }
      ctx.restore();
    }
    for(const p of t.rail){
      line(p,'#797064',4);ctx.setLineDash([.24,.57]);
      line(p,'#60483c',2.9);ctx.setLineDash([]);
      line(p,'#c3c1b6',1.65);line(p,'#877b70',1.36);
    }
    frontage.paintRoads(ctx,X,Z,S,size,t.roads);
    frontage.paint(ctx,X,Z,S,size);
    paintDistricts(ctx,t.marks||frontage.marks?.(tile(X+.5),tile(Z+.5)),size)
    if(square)parkStreetPaint(ctx,X,Z,S,size)
    if(size>=128){
      const shade=new Path2D();
      for(const {p,dx,dz} of t.shadows){
        segmentPath(shade,p);shade.closePath();
        for(let i=0;i<p.length;i++){
          const a=p[i],b=p[(i+1)%p.length];
          if((b[0]-a[0])*dz-(b[1]-a[1])*dx>=0)continue;
          shade.moveTo(...b);shade.lineTo(...a);shade.lineTo(a[0]+dx,a[1]+dz);
          shade.lineTo(b[0]+dx,b[1]+dz);shade.closePath();
        }
      }
      // Hardware shadows supplement this baked ambient shade near the player.
      direct=close&&direct;
      if(close){
        ctx.save();ctx.strokeStyle='rgba(22,23,29,.115)';ctx.lineJoin='round';
        for(const {p,porch} of t.shadows){
          ctx.strokeStyle=porch?'rgba(13,22,28,.18)':'rgba(22,23,29,.127)'
          const k=makePath(p);k.closePath()
          for(const w of (porch?[1.13,.68,.31]:[2.35,1.12,.64])){ctx.lineWidth=w;ctx.stroke(k)}
        }
        ctx.restore()
      }
      ctx.fillStyle=direct?'rgba(35,44,63,.15)':'rgba(35,44,63,.34)';
      ctx.fill(shade);
      if(t.leaves.length>(close?38:84))treeShade(ctx,t.leaves,X,Z,size,close)
      else if(t.leaves.length){
        const leaves=new Path2D();
        for(const tree of t.leaves)printShade(leaves,tree,X,Z,close,false)
        ctx.fillStyle='rgba(18,32,48,.39)';ctx.fill(leaves);
      }
    }
    ctx.setTransform(1,0,0,1,0,0);
}

// All masks use the same world-space footprint at every tile resolution.
// The shadow center is displaced with the crown, not with the root.
function printShade(path,tree,X,Z,close,stamp){
 const {x,z,h,fit}=tree
 const shape=fit?crownShape(fit):null
 const u=x+h*.39+(shape?.dx||0),v=z+h*.27+(shape?.dz||0)
 const rx=shape?.rx??h*.385,rz=shape?.rz??h*.3465
 if(u<X-rx*1.2||u>X+S+rx*1.2||v<Z-rz*1.2||v>Z+S+rz*1.2)return
 for(let i=0;i<(close?9:1);i++){
   const a=i*2.4,k=close?.473+.083*Math.sin(i*h):1
   const b=u+Math.sin(a)*rx*(close?.544:0),c=v+Math.cos(a)*rz*(close?.486:0)
   if(stamp)path.beginPath()
   else path.moveTo(b+rx*k,c)
   path.ellipse(b,c,rx*k,rz*k,0,0,Math.PI*2)
   if(stamp)path.fill()
 }
}

// Fill each crown on a reusable opaque-color mask, then composite once.
// The old compound path intersected thousands of overlapping Bézier arcs
// in dense woodland. Separate opaque stamps preserve the union, including
// the same nine offset ellipses per near tree, without stacking opacity.
const masks=new Map()
function treeShade(ctx,trees,X,Z,size,close){
 const side=Math.min(1024,size)
 let g=masks.get(side)
 if(!g){
   const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(side,side):document.createElement('canvas')
   c.width=c.height=side
   g=c.getContext('2d')
   masks.set(side,g)
 }
 const scale=side/S
 g.setTransform(1,0,0,1,0,0)
 g.clearRect(0,0,side,side)
 g.setTransform(scale,0,0,-scale,-X*scale,(Z+S)*scale)
 g.fillStyle='#122030'
 for(const tree of trees)printShade(g,tree,X,Z,close,true)
 ctx.save()
 ctx.setTransform(1,0,0,1,0,0)
 ctx.globalAlpha=.39
 ctx.drawImage(g.canvas,0,0,size,size)
 ctx.restore()
}
