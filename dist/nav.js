import {asset} from './assets.js'
// Navigation is in Canton metres, X east and Z north. No road nodes are
// inserted at grade-separated crossings. Reuse a shortest-path tree until
// the destination changes, so turning around doesn't require a new search.
const hypot = Math.hypot;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const span = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);

// Leave the nose of a car and a small shoulder clear of the physical rim.
// Only cul-de-sacs truncated at the deck edge may be shortened.
function terminal(points) {
  const clip=p=>{
    const r=([x,z])=>Math.hypot(x-575,z-675)
    if(r(p[0])<=5242)return
    while(p.length>2&&r(p[1])>=5242)p.shift()
    const [a,b]=p[0],dx=p[1][0]-a,dz=p[1][1]-b
    let l=0,h=1
    for(let j=0;j<26;j++){const k=(l+h)/2;if(r([a+k*dx,b+k*dz])>5242)l=k;else h=k}
    p[0]=[a+h*dx,b+h*dz]
  }
  const p=points.slice();clip(p);p.reverse();clip(p);return p.reverse()
}
export function roadNetwork(graph) {
  const adj = new Map(), edges = [];
  function connect(source, e) {
    if (!adj.has(source)) adj.set(source, []);
    adj.get(source).push(e);
  }
  for (const e of Object.values(graph.edges)) {
    if (!e.playable) continue;
    const at = [0], points = e.rim_cut?terminal(e.xz):e.xz;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i=0; i<points.length; ++i) {
      const [x,z] = points[i];
      minX=Math.min(minX,x); minZ=Math.min(minZ,z);
      maxX=Math.max(maxX,x); maxZ=Math.max(maxZ,z);
      if (i) at.push(at[i-1] + span(points[i-1], points[i]));
    }
    const edge = {...e,xz:points,length_m:at.at(-1), at, len: at.at(-1), minX,maxX,minZ,maxZ};
    edges.push(edge);
    connect(e.u,edge); connect(e.v,edge);
  }

  function snap([x,z]) {
    let nearest = null, limit = Infinity, best = Infinity;
    for (const edge of edges) {
      if (x<edge.minX-limit || x>edge.maxX+limit || z<edge.minZ-limit || z>edge.maxZ+limit) continue;
      for (let i=1; i<edge.xz.length; i++) {
        const [a,b]=edge.xz[i-1], [c,d]=edge.xz[i];
        const dx=c-a, dz=d-b;
        const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz || 1),0,1);
        const u=a+t*dx, v=b+t*dz, sq=(x-u)**2+(z-v)**2;
        if (sq >= best) continue;
        best=sq; limit=Math.sqrt(sq);
        nearest={edge,point:[u,v],along:edge.at[i-1]+t*(edge.at[i]-edge.at[i-1]),gap:limit};
      }
    }
    return nearest;
  }

  function tree(end) {
    const links = new Map(), queue = [];
    function relax(node, cost, via, next) {
      if ((links.get(node)?.cost ?? Infinity) <= cost) return;
      const entry = {node,cost,via,next};
      links.set(node, entry);
      // Small sorted frontier for this sparse 1,186-node street graph.
      let l=0, r=queue.length;
      while (l<r) {
        const m=(l+r)>>1;
        if (queue[m].cost>cost) l=m+1; else r=m;
      }
      queue.splice(l,0,entry);
    }
    relax(end.edge.u,end.along,end.edge,null);
    relax(end.edge.v,end.edge.len-end.along,end.edge,null);
    while (queue.length) {
      const item=queue.pop();
      if (links.get(item.node)!==item) continue;
      for (const e of adj.get(item.node)) {
        const next=e.u===item.node ? e.v : e.u;
        relax(next,item.cost+e.length_m,e,item.node);
      }
    }
    return links;
  }

  function plan(start, dest, from, to, links,roadOnly=false) {
    const result = [start];
    const push = p => { if (span(result.at(-1),p)>0.005) result.push(p); };
    // Direct final few metres in the park or on a lakeside apron.
    if (roadOnly || span(start,dest) > Math.max(24, to.gap+4)) {
      const e=from.edge;
      const costU=from.along+links.get(e.u).cost;
      const costV=e.len-from.along+links.get(e.v).cost;
      // Only include polyline vertices between the actual snapped endpoints.
      function segment(edge, a, b) {
        for (let i=0; i<edge.xz.length; ++i) {
          const j=a<b ? i : edge.xz.length-1-i;
          if (edge.at[j]>=Math.min(a,b) && edge.at[j]<=Math.max(a,b)) push(edge.xz[j]);
        }
      }
      push(from.point);
      if (e===to.edge && Math.abs(from.along-to.along)<=Math.min(costU,costV)) {
        segment(e,from.along,to.along);
      } else {
        let n=costU<costV ? e.u : e.v;
        segment(e,from.along,n===e.u ? 0 : e.len);
        while (n!==null) {
          const {via,next}=links.get(n);
          const forward=via.u===n;
          segment(via,forward?0:via.len,next===null?to.along:(forward?via.len:0));
          n=next;
        }
      }
      push(to.point);
    }
    push(dest);
    return result;
  }
  return {edges,snap,tree,plan};
}

export async function makeNav(graph,places) {
  const network=roadNetwork(graph);
  const data=await asset(new URL('./navdata.json', import.meta.url));
  let destination=null, goal, tree, position=[0,0], current=network.snap(position);
  let route=[], distance=0, map;
  function update(x,z) {
    position=[x,z]; current=network.snap(position);
    route=destination ? network.plan(position,[destination.x,destination.z],current,goal,tree) : [];
    distance=0;
    for (let i=1;i<route.length;i++) distance+=span(route[i-1],route[i]);
  }
  function target(place) {
    destination=place || null;
    if (destination) {
      goal=network.snap([place.x,place.z]); tree=network.tree(goal);
    }
    update(...position);
  }
  function draw(canvas,x,z,yaw,full=false) {
    map ??= createMap(network.edges,data,graph,places);
    return map(canvas,x,z,yaw,full,destination,route);
  }
  return {network,data,preview:(p)=>{const g=network.snap([p.x,p.z]);return network.plan(position,[p.x,p.z],current,g,network.tree(g))},
    // A lane offset is a lateral distance, never a turn or part of a turn's distance.
    streetPath:()=>destination?network.plan(current.point,goal.point,current,goal,tree,true):[],
    toStreet:()=>destination?network.plan(position,goal.point,current,goal,tree,true):[],
    target,update,draw,road:()=>current.edge.name || 'Local road',
    distance:()=>distance,route:()=>route};
}

// Cache a wider map around the player to avoid redrawing all roads per tick.
function createMap(edges,data,graph,places) {
  const [cx,cz]=graph.deck_center_xz, radius=graph.radius_m;
  const tau=2*Math.PI, yellow='#ffcc51', ink='#0a1726';
  const city='#193043', sand='#d3e0e8', road='#7995a6', ground='#122535';
  const streets=new Path2D(), highways=new Path2D(), circle=new Path2D();
  function add(path,points) {
    if (!points.length) return;
    path.moveTo(...points[0]);
    for(let k=1;k<points.length;k++) path.lineTo(...points[k]);
  }
  for(const e of edges) add(e.class==='secondary'?highways:streets,e.xz);
  circle.arc(cx,cz,radius,0,tau);
  const areas={};
  for(const key of ['city','park','water']) {
    areas[key]=data[key].map(poly=>{
      const path=new Path2D();
      let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;
      for (const ring of poly) {
        add(path,ring); path.closePath();
        for (const [x,z] of ring) {
          a=Math.min(a,x); b=Math.max(b,x); c=Math.min(c,z); d=Math.max(d,z);
        }
      }
      return {path,a,b,c,d};
    });
  }

  function background(ctx,w,h,x,z,s,full) {
    ctx.save();
    ctx.fillStyle=ink; ctx.fillRect(0,0,w,h);
    ctx.translate(w/2,h/2); ctx.scale(s,-s); ctx.translate(-x,-z);
    ctx.fillStyle=ground; ctx.fill(circle);
    ctx.strokeStyle='#578294'; ctx.lineWidth=1.4/s; ctx.stroke(circle);
    ctx.clip(circle);
    function area(key,color) {
      ctx.fillStyle=color;
      for(const {path,a,b,c,d} of areas[key]) {
        if(a>x+w/(2*s) || b<x-w/(2*s) || c>z+h/(2*s) || d<z-h/(2*s)) continue;
        ctx.fill(path,'evenodd');
      }
    }
    area('city',city); area('park','#255349'); area('water','#147c94');
    const step=full?1000:50;
    ctx.beginPath();
    for(let a=Math.floor((x-w/(2*s))/step)*step;a<=x+w/(2*s);a+=step) {
      ctx.moveTo(a,z-h/(2*s)); ctx.lineTo(a,z+h/(2*s));
    }
    for(let b=Math.floor((z-h/(2*s))/step)*step;b<=z+h/(2*s);b+=step) {
      ctx.moveTo(x-w/(2*s),b); ctx.lineTo(x+w/(2*s),b);
    }
    ctx.strokeStyle='rgba(185,221,240,.08)';ctx.lineWidth=.8/s;ctx.stroke();
    ctx.lineJoin='round';ctx.lineCap='round';
    function drawRoad(p,color,pixels) {
      ctx.strokeStyle=color; ctx.lineWidth=pixels/s; ctx.stroke(p);
    }
    if(!full) {
      drawRoad(streets,ink,5.6); drawRoad(highways,ink,8.5);
    }
    drawRoad(streets,road,full?1.35:3.8);
    drawRoad(highways,sand,full?2.6:6);
    ctx.restore();
  }

  const cached={};
  function base(ctx,w,h,x,z,s,full) {
    // Cache in device pixels, render back to logical coordinates.
    const b=full?0:Math.ceil(w*.52), key=full?'overview':'local';
    const buf=cached[key]??=(document.createElement('canvas'));
    if(buf.width!==2*(w+2*b) || buf.height!==2*(h+2*b) || s!==buf.scale ||
       Math.max(Math.abs(x-buf.x),Math.abs(z-buf.z))*s>b) {
      buf.width=2*(w+2*b); buf.height=2*(h+2*b); buf.x=x; buf.z=z; buf.scale=s;
      const bg=buf.getContext('2d');
      bg.scale(2,2);
      background(bg,buf.width/2,buf.height/2,x,z,s,full);
    }
    ctx.drawImage(buf,Math.round(2*((buf.x-x)*s-b))/2,Math.round(2*((z-buf.z)*s-b))/2,buf.width/2,buf.height/2);
  }

  function dot(ctx,x,y,r,color,border=ink) {
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle=border;ctx.lineWidth=2;ctx.stroke();
  }

  function overview(ctx,w,h,x,y,project,dest) {
    // Spread downtown labels without moving the geographic anchor. Taps use
    // backing pixels, including the actual label rectangle for wider hit zones.
    const labels=[], playerBox=[x-14,y-14,x+14,y+14];
    const occupied=[playerBox,[0,0,46,46],[0,h-35,98,h]];
    for (const p of places) {
      const [u,v]=project(p.x,p.z);
      occupied.push([u-6,v-6,u+6,v+6]);
    }
    const fontsize=(w<460||h<310)?12:13;
    ctx.font='600 '+fontsize+'px system-ui, Arial, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    const compact=w*h < places.length*7500;
    const dense=places.length>10 && w*h<places.length*6100;
    const sorted=places.slice().sort((p,q)=>
      Number(q.id===dest?.id)-Number(p.id===dest?.id) ||
      hypot(q.x-cx,q.z-cz)-hypot(p.x-cx,p.z-cz));
    function overlap(a,b) {
      return Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0])+4)*
             Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1])+5);
    }
    for(const p of sorted) {
      const [u,v]=project(p.x,p.z), active=p.id===dest?.id;
      const text=compact&&!active ? p.name.replace(/ Park$| Theatre$| Airport$| Public Library$|^Canton (?=Youth|Harvester)/g,'') : p.name;
      const half=Math.min(w/2-8,ctx.measureText(text).width/2+9);
      const dy=fontsize/2+6;
      let best=Infinity,l;
      for(let i=0;i<24;i++) {
        for(const sign of [1,-1]) {
          for(const row of [i,-i]) {
            const ax=clamp(u+sign*(half+19),half+5,w-half-5);
            const ay=clamp(v+row*(2*dy+5),dy+5,h-dy-5);
            const box=[ax-half,ay-dy,ax+half,ay+dy];
            let score=hypot(ax-u,ay-v) + (u>w/2 ? sign<0 : sign>0)*16;
            for(const other of occupied) score+=overlap(box,other)*5;
            if(score<best) {
              best=score;
              l={place:p,x:ax,y:ay,box,active,u,v,text};
            }
          }
        }
        if(best<(i+1)*(2*dy+5)) break;
      }
      if (dense) {
        // At phone sizes move long lists into two ordered edge columns.
        const side=sorted.slice().sort((a,b)=>a.x-b.x);
        const split=Math.ceil(side.length/2);
        const left=side.indexOf(p)<split;
        const col=(left ? side.slice(0,split) : side.slice(split)).sort((a,b)=>b.z-a.z);
        const gap=(h-(left?65:10))/col.length;
        const cy=(left?32:5)+gap*(.5+col.indexOf(p));
        const width=Math.min(2*half,w*.41);
        const tx=left?6:w-6-width;
        const hh=Math.min(dy,gap*.46);
        l={...l,x:tx+width/2,y:cy,box:[tx,cy-hh,tx+width,cy+hh]};
      }
      labels.push(l);occupied.push(l.box);
    }
    for(const {x,y,u,v,active} of labels) {
      ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);
      ctx.strokeStyle=active?yellow:'#92bcd0';ctx.lineWidth=1.4;ctx.stroke();
      dot(ctx,u,v,active?6:4,active?yellow:'#eff9ff');
    }
    for(const {text,x,y,box:[l,t,r,b],active} of labels.slice().reverse()) {
      ctx.fillStyle=active?yellow:'rgba(10,23,38,.96)';
      ctx.strokeStyle=active?ink:'#426378';ctx.lineWidth=1;
      ctx.beginPath();
      if(ctx.roundRect) ctx.roundRect(l,t,r-l,b-t,6);
      else ctx.rect(l,t,r-l,b-t);
      ctx.fill();ctx.stroke();
      ctx.fillStyle=active?ink:'#eef7fe';ctx.fillText(text,x,y+.5,r-l-8);
    }
    return labels.map(({place,x,y,box,u,v})=>({
      place,x:2*x,y:2*y,bounds:box.map(n=>n*2),anchor:[u*2,v*2]
    }));
  }

  return (canvas,x,z,yaw,full,dest,route)=>{
    const ctx=canvas.getContext('2d');
    const w=canvas.width/2,h=canvas.height/2;
    if(w<24||h<24)return [];
    const side=Math.min(w,h), scale=full?(side-20)/(2*radius):side/Math.max(256,side*2);
    const midX=full?cx:x, midZ=full?cz:z;
    const project=(px,pz)=>[w/2+(px-midX)*scale,h/2+(midZ-pz)*scale];
    const [px,py]=project(x,z);
    ctx.save();ctx.setTransform(2,0,0,2,0,0);
    base(ctx,w,h,midX,midZ,scale,full);
    if (route.length>1) {
      ctx.beginPath();ctx.moveTo(px,py);
      for(let i=1;i<route.length;i++)ctx.lineTo(...project(...route[i]));
      ctx.lineCap='round';ctx.lineJoin='round';
      ctx.lineWidth=full?5:6;ctx.strokeStyle='rgba(9,20,28,.88)';ctx.stroke();
      ctx.lineWidth=full?3:3.8;ctx.strokeStyle=yellow;ctx.stroke();
    }
    let hits=[],northX=w/2;
    if(full) {
      hits=overview(ctx,w,h,px,py,project,dest);
      const length=Math.max(1,Math.floor(84/(1000*scale)));
      ctx.textAlign='left';ctx.textBaseline='bottom';ctx.font='600 12px system-ui,sans-serif';
      ctx.fillStyle=sand;ctx.fillText(length+' km',14,h-15);
      ctx.fillRect(14,h-13,length*1000*scale,2);
    } else {
      for(const p of places) {
        const [u,v]=project(p.x,p.z);
        if (p.id!==dest?.id) dot(ctx,u,v,4,'#f4f9fd');
      }
      if(dest) {
        const [u,v]=project(dest.x,dest.z);
        const r=side/2-11;
        if(hypot(u-px,v-py)<r) dot(ctx,u,v,6,yellow);
        else {
          // Clip to the first road leaving the visible area. The arrow points
          // along the street to follow, even if the destination is behind us.
          let a=px,b=py;
          for(let i=1;i<route.length;i++) {
            const [c,d]=project(...route[i]);
            if (hypot(c-px,d-py)>r) {
              const dx=c-a,dy=d-b, g=dx*dx+dy*dy;
              const f=(a-px)*dx+(b-py)*dy;
              const t=(Math.sqrt(f*f+g*(r*r-(a-px)**2-(b-py)**2))-f)/g;
              if (Math.abs(a+t*dx-w/2)<15 && b+t*dy<30) northX=w*.68;
              ctx.save();ctx.translate(a+t*dx,b+t*dy);ctx.rotate(Math.atan2(dy,dx));
              ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-4,6);ctx.lineTo(-4,-6);
              ctx.closePath();ctx.lineWidth=1.7;ctx.strokeStyle=ink;ctx.stroke();
              ctx.fillStyle=yellow;ctx.fill();ctx.restore();break;
            }
            a=c;b=d;
          }
        }
      }
    }
    ctx.fillStyle='white';ctx.strokeStyle=ink;
    ctx.font='800 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    const nx=full?21:northX, ny=full?22:(northX===w/2?13:18);
    ctx.lineWidth=3;ctx.strokeText('N',nx,ny);ctx.fillText('N',nx,ny);
    ctx.translate(px,py);ctx.rotate(yaw);
    ctx.beginPath();ctx.arc(0,0,full?15:19,0,tau);ctx.fillStyle='rgba(52,157,255,.24)';ctx.fill();
    ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,8);ctx.lineTo(0,5);ctx.lineTo(-7,8);
    ctx.closePath();ctx.lineWidth=4.5;ctx.strokeStyle=ink;ctx.stroke();
    ctx.fillStyle='#43a2ff';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();
    ctx.restore();
    return hits;
  };
}
