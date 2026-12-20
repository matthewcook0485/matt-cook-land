// Jones Park gazebo. World X is east, Z is north. Local Y=0 is the deck.
// All geometry and surfaces generated here. The supporting views and measured
// vs estimated dimensions are described in park-center-notes.md.
const {PI,sin,cos,tan,hypot,min,max,abs,round}=Math
const TURN=PI/4,T=tan(TURN*.5),SQ=Math.SQRT2
const ink=0x252529, iron=0x373536,steel=0x837d71, slate=0x8e928b, zinc=0xb9b7ad
const ivory=0xeee8d7, linen=0xddd0b6, limestone=0xb8aea0, trim=0xf8f4eb
const bronze=0xa17848, gilt=0xc49d63, cedar=0xd25d3e, roof=0xb29c89
const solid=[906,932,934,958],stone=[626,6,1017,392],shingles=[7,6,608,607]
const ashlar=[8,624,607,706],boards=[628,405,1014,719],groove=[632,737,1014,840]
const exhibit=i=>[5+140*i,779,135+140*i,1016]
const frieze=[8,723,606,761],flutes=[851,863,1013,911]
const clamp=(n,l=0,h=1)=>max(l,min(h,n))
const oct=(u,v)=>max(abs(u),abs(v),(abs(u)+abs(v))/SQ)
// A single atlas, generated once without any remote photo or texture requests.
function finishes(B,scene,low){
  if(typeof document==='undefined'&&typeof OffscreenCanvas==='undefined')return null
  const N=low?512:1024
  const tx=new B.DynamicTexture('Jones Park | cedar, shingles, limestone and historic panels',N,scene,true,B.Texture.TRILINEAR_SAMPLINGMODE)
  const c=tx.getContext()
  c.save();c.scale(N/1024,N/1024)
  let state=0x290483eb
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)}
  const gray=(g)=>{const v=clamp(round(g),0,255);return 'rgb('+v+','+v+','+v+')'}
  rect(0,0,1024,1024,'#ffffff')
  rect(0,0,615,614,'#68605c')
  c.save();c.beginPath();c.rect(0,0,615,614);c.clip()
  // Broken stagger between courses, worked edges and an occasional repaired tab.
  for(let i=0;i<34;i++){
    const y=i*18.25
    let x=-78*rand()
    while(x<615){
      const w=24+rand()*53,s=174+rand()*63
      rect(x,y,w-.9,17.1,gray(s))
      rect(x,y+12,w-.9,4,gray(s*(.92+.049*rand())))
      rect(x,y,w-.9,1.72,gray(s*.73))
      rect(x,16.15+y,w-.9,.91,gray(s*1.21))
      rect(x+.85,y+1,1,15,gray(s*1.06))
      if(rand()<.62)rect(x+2,y+3,w*.42,11.5,gray(s*(.84+.21*rand())))
      x+=w
    }
  }
  c.restore()
  rect(620,0,404,398,'#e2e0dc')
  for(let k=0;k<3100;k++){
    const x=622+394*rand(),y=395*rand(),r=rand()**4*3+.35
    rect(x,y,r,r*.64,gray(158+96*rand()))
  }
  rect(621,399,403,327,'#a8958a')
  for(let i=0;i<31;i++){
    const y=399+i*10.51
    rect(621,y,403,9.97,gray(186+58*rand()))
    rect(621,y,403,.94,'#98827a')
    for(let k=0;k<12;k++)rect(623+rand()*309,y+1+rand()*8,12+rand()*71,.7,gray(175+76*rand()))
  }
  rect(623,731,401,115,'#edeae6')
  for(let x=627;x<1024;x+=12.56){
    rect(x,731,1.9,115,'#bcb8b1')
    rect(x+1.9,731,1.27,115,'#ffffff')
  }
  // Cement slabs have coarse embedded gravel and dark edge staining.
  // Finer cuts of this same tile give the steps and concrete plinth a tooth.
  for(let i=0;i<32;i++){
    let x=636+rand()*348,y=12+rand()*351
    for(let k=0;k<9;k++){
      const x1=clamp(x+(rand()-.36)*6,626,1010),y1=clamp(y+rand()*4,8,390)
      c.strokeStyle=k%3?'#bcb6ab':'#d7d5d1';c.lineWidth=.76
      c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();x=x1;y=y1
    }
  }
  const grad=(x,y,w,h,colors)=>{
    const g=c.createLinearGradient(x,y,x+w,y+h)
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
    return g
  }
  rect(0,618,614,94,'#a7a09b')
  for(let j=0;j<3;j++)for(let k=0;k<8;k++){
    const x=1+88*k-(j%2)*44,y=619+j*31.28,w=min(614-x,85.68)
    if(w<0)continue
    rect(x,y,w,30,gray(190+53*rand()))
    rect(x,y,w,1.36,'#f5f2ed')
    rect(x,y+29,w,1.3,'#a7a19b')
  }
  // Brass lettering on an oxidized band, seen from the ramp. This is a
  // newly drawn interpretation of the city photograph of the history frieze.
  rect(0,718,614,49,'#393b32')
  rect(5,721,604,42,grad(0,720,0,43,['#211f17','#504e3d','#4a4837','#29281f']))
  c.font='bold 31px Georgia,serif'
  c.textBaseline='middle';c.textAlign='center'
  const title='HISTORY OF JONES PARK'
  c.fillStyle='#221e18';c.fillText(title,309,746,476)
  c.fillStyle='#ecc484';c.fillText(title,307,744,476)
  for(const x of [28,586]){
    c.fillStyle='#cca76a';c.beginPath();c.moveTo(x-7,743);c.lineTo(x,736)
    c.lineTo(x+7,743);c.lineTo(x,750);c.fill()
  }
  for(let i=0;i<6;i++){
    // Original scratchboard scenes with sepia washes or silver gelatin
    // tones. Vary the widths, heights and patina like the actual panels.
    const x=i*140
    rect(x,773,140,250,i%2?'#35332b':'#302e26')
    const art=(u,v,w,h,subject)=>{
      c.save();c.translate(x+u,v);c.scale(w/120,h/80)
      c.beginPath();c.rect(0,0,120,80);c.clip()
      const base=subject%2?'#c8ac79':'#d8d2bd',shade=subject%2?'#4d3623':'#3e3c34'
      rect(0,0,120,80,grad(18,0,10,80,[base,'#efe5d0',base]))
      rect(0,60,120,20,subject%2?'#9a825e':'#aca795')
      for(let j=0;j<67;j++){
        const u=rand()*120
        if(u>24&&u<96)continue
        const r=6*rand()+2
        c.beginPath();c.arc(u,25+27*rand(),r,0,PI*2)
        c.fillStyle=['#897966','#9f906c','#b4aa91','#50493c'][j%4];c.fill()
      }
      for(const u of [6,15,107,118])rect(u,37,1.6,29,shade)
      if(subject%3===0){
        // Earlier covered platform.
        for(let i=0;i<4;i++)rect(21+i*3,67-i*2.35,79-i*6,2.2,shade)
        for(let i=0;i<6;i++)rect(29+i*12.3,33,2,28,shade)
        for(let i=0;i<28;i++)rect(30+i*2.3,51,1,9.5,shade)
        rect(26,49,68,2,shade)
        c.fillStyle=shade;c.beginPath();c.moveTo(17,35);c.lineTo(31,30)
        c.lineTo(60,16);c.lineTo(88,30);c.lineTo(103,35);c.fill()
        rect(53,12,14,8,shade);rect(55,9,10,3,shade);rect(59,4,2,6,shade)
      }else if(subject%3===1){
        for(let b=0;b<4;b++){
          const H=26+21*rand(),U=7+b*26
          rect(U,62-H,25,H,shade);rect(U-1,60-H,27,2,shade)
          rect(U+2,64-H,21,1.35,base)
          for(let m=0;m<3;m++)rect(U+3+7*m,68-H,4,8,base)
          rect(U+2,49,20,2,base);rect(U+4,53,11,8,base);rect(U+18,53,4,9,base)
        }
      }else{
        // Broad cap and single support of the old mushroom stand.
        rect(18,33,84,3,shade)
        c.fillStyle=shade;c.beginPath();c.moveTo(21,33);c.lineTo(60,24)
        c.lineTo(99,33);c.lineTo(63,43);c.lineTo(63,62);c.lineTo(57,62)
        c.lineTo(57,43);c.fill();rect(26,62,68,2,shade)
        for(let j=0;j<23;j++)rect(28+j*3,56,1,6,shade)
        rect(28,55,66,1.3,shade)
      }
      for(let i=0;i<14;i++)rect(rand()*90,61+rand()*15,rand()*34,.72,base)
      c.restore()
    }
    function plaque(y,w,h){
      const l=x+(140-w)*.5
      rect(l-2,y-2,w+4,h+4,'#191b19')
      rect(l,y,w,h,grad(l,y,w,h,['#b28958','#e9c38c','#be9255','#aa7f4d']))
      const n=max(2,Math.floor((h-6)/3.9))
      for(let j=0;j<n;j++){
        const d=j===0?w*.16:3+rand()*4
        rect(l+d,y+4+j*(h-7)/(n-1),w-2*d,1,'#78552f')
      }
    }
    // No facsimiles or fabricated historic inscriptions.
    if(i===0){
      plaque(781,120,19)
      for(let j=0;j<4;j++)art(9+(j%2)*62,805+Math.floor(j/2)*46,60,43,j)
      plaque(899,116,78);plaque(987,69,24)
    }else if(i%2){
      art(9,784,122,79,i)
      plaque(870,105,31+i*2)
      art(17,912,106,64,i+1)
      plaque(984,68,26)
    }else{
      plaque(784,98,30)
      art(8,823,124,72,i)
      plaque(902,96,35)
      art(20,945,100,64,i+2)
    }
    rect(x+6,777,128,240,grad(x,777,128,91,['#c1eaed28','#79f0ff08','#c0daef15','#7d9cbe03']))
  }
  // Narrow trim and folded ribs on the underside. The channels use
  // a single tile across the width of a metal post.
  for(let i=0;i<12;i++){
    const xx=849+14*i
    rect(xx,860,14,54,grad(xx,860,14,0,['#9a9389','#dbd5cc','#fcfaf2','#ebe4da','#9e9485']))
  }
  c.restore()
  const pixels=c.getImageData(0,0,N,N),data=pixels.data
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    if(i>N*.842&&j>N*.844)continue
    const k=(j*N+i)*4,r=(rand()-.5)*(i<N*.604&&j<N*.603?52:j>N*.7?16:29)
    data[k]+=r;data[k+1]+=r;data[k+2]+=r
  }
  c.putImageData(pixels,0,0);tx.update(true)
  tx.wrapU=tx.wrapV=B.Texture.CLAMP_ADDRESSMODE
  tx.anisotropicFilteringLevel=low?2:8
  return tx
}

export function parkCenter(scene,ground,low=false,{x=1.7,z=4.2,rotation=0,paving=.04}={}){
  const B=BABYLON,cs=cos(rotation),sn=sin(rotation)
  const level=ground(x,z)+.614, deck=5.04, eave=5.64, rail=4.879, exit=14
  const stairEnd=6.09,halfStair=1.45,halfRamp=1.32
  const world=(a,b)=>[x+a*cs-b*sn,z+a*sn+b*cs]
  const local=(X,Z)=>[(X-x)*cs+(Z-z)*sn,(Z-z)*cs-(X-x)*sn]
  const grade=(a,b)=>ground(...world(a,b))-level
  const rampEnd=grade(0,exit)+paving+.01,stairBase=grade(0,-stairEnd)+paving
  const ramp=v=>rampEnd*clamp((v-deck)/(exit-deck))
  const topStep=i=>stairBase*(i/4)
  const grid=(a,b)=>oct(a,b)
  function surface(X,Z){
    const [a,b]=local(X,Z)
    if(grid(a,b)<=deck+.004)return level
    if(abs(a)<=halfRamp&&b>=deck&&b<=exit)return level+ramp(b)
    if(abs(a)<=halfStair&&b<=-deck&&b>=-stairEnd){
      const i=clamp(1+Math.floor((-b-deck)*3/(stairEnd-deck)),1,3)
      return level+topStep(i)
    }
    return null
  }
  // Sweep the physical rails, steps, pier and post faces. The entrances
  // remain open for a pedestrian to walk from the clock up to the ramp.
  const segments=[]
  function barrier(a,b,r){segments.push([a[0],a[2],b[0]-a[0],b[2]-a[2],r])}
  function blocked(X,Z,r=.34,vehicle=r>=.86){
    if(abs(X-x)>14.3+r||abs(Z-z)>14.3+r)return false
    const [a,b]=local(X,Z)
    if(vehicle)return grid(a,b)<deck+r||abs(a)<halfRamp+r&&b>=deck-r&&b<exit+r||abs(a)<halfStair+r&&b<=-deck+r&&b> -stairEnd-r
    if(grid(a,b)<.552+r)return true
    for(let i=0;i<segments.length;i++){
      const q=segments[i],u=a-q[0],v=b-q[1],du=q[2],dv=q[3]
      const t=clamp((u*du+v*dv)/(du*du+dv*dv||1))
      if((u-t*du)**2+(v-t*dv)**2<(q[4]+r)**2)return true
    }
    return false
  }
  const atlas=finishes(B,scene,low)
  const batch=()=>({positions:[],indices:[],normals:[],colors:[],uvs:[]})
  const core=batch(),fine=batch(),metal=batch(),shade=batch()
  const fast=!!(low&&scene.metadata?.fast)
  const simpleTrim=fast?batch():null,simpleRail=fast?batch():null
  let target=core
  function face(a,b,c,d,rgb,tile=solid,lo=1,hi=1,uv=null){
    const {positions,indices,colors,uvs}=target,base=positions.length/3
    const L=tile[0],V=tile[3],W=tile[2]-L,H=tile[1]-V
    const R=(rgb>>16)/255,G=(rgb>>8&255)/255,K=(rgb&255)/255
    const points=[a,b,c,d],n=d?4:3
    for(let i=0;i<n;i++){
      const p=points[i],j=i*2,light=Array.isArray(lo)?lo[i]:(i<2?lo:hi)
      const u=uv?uv[j]:(i===1||i===2?1:0),v=uv?uv[j+1]:(i>=2?1:0)
      positions.push(x+cs*p[0]-sn*p[2],level+p[1],z+sn*p[0]+cs*p[2])
      uvs.push((L+W*u)/1024,1-(V+H*v)/1024)
      if(target===shade||target.shadow)colors.push(R,G,K,light)
      else colors.push(R*light,G*light,K*light,1)
    }
    indices.push(base,base+1,base+2)
    if(d)indices.push(base,base+2,base+3)
  }
  // Street views retain the actual arch edges, louvers and display panels.
  // Their sub-pixel joints and ridges remain on the walking-distance mesh.
  function trimFace(...args){
    face(...args)
    if(!fast)return
    const prev=target;target=simpleTrim;face(...args);target=prev
  }
  const frame=a=>{
    const C=cos(a),S=sin(a)
    return (u,h,d)=>[u*C+d*S,h,u*S-d*C]
  }
  const view=frame(0)
  // Coordinates increase rightward, upward and outward on each octagon face.
  function block(p,l,r,h,H,v,V,col,tile=solid,open=false){
    if(r-l<.00001||H-h<.00001||V-v<.00001)return
    const a=p(l,h,V),b=p(r,h,V),c=p(r,H,V),d=p(l,H,V)
    const A=p(l,h,v),B=p(r,h,v),C=p(r,H,v),D=p(l,H,v)
    face(a,b,c,d,col,tile,.86,1)
    face(B,A,D,C,col,tile,.81,.98)
    face(A,a,d,D,col,tile,.75,.96)
    face(b,B,C,c,col,tile,.79,.963)
    if(!open){
      face(d,c,C,D,col,tile,1.04,1)
      face(A,B,b,a,col,tile,.72,.72)
    }
  }
  function beam(a,b,w,h,col){
    const dx=b[0]-a[0],dz=b[2]-a[2],q=hypot(dx,dz)
    if(q<1e-6)return
    const side=(p,u,v)=>[p[0]+u*dz*w*.5/q,p[1]+v*h*.5,p[2]-u*dx*w*.5/q]
    const A=side(a,1,-1),D=side(a,1,1),B=side(b,1,-1),C=side(b,1,1)
    const E=side(a,-1,-1),H=side(a,-1,1),F=side(b,-1,-1),G=side(b,-1,1)
    face(A,B,C,D,col,solid,.87,1)
    face(F,E,H,G,col,solid,.78,.96)
    face(D,C,G,H,col,solid,1.09,1.08)
    face(E,F,B,A,col,solid,.68,.68)
    face(E,A,D,H,col);face(B,F,G,C,col)
  }
  const ring=(p,r,y)=>[p(-T*r,y,r),p(T*r,y,r)]
  function band(p,r,y,R,Y,col,tile=solid,lo=.9,hi=1,uv=null){
    const [a,b]=ring(p,r,y),[d,c]=ring(p,R,Y)
    face(a,b,c,d,col,tile,lo,hi,uv)
  }
  function rod(a,b,r,col,n=low?5:8){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=hypot(dx,dz),D=hypot(dx,dy,dz)
    if(L<.00001)return
    const point=(p,t)=>{
      const u=r*cos(t),v=r*sin(t)
      return [p[0]+dz*u/L-dy*dx*v/(D*L),p[1]+v*L/D,p[2]-dx*u/L-dy*dz*v/(D*L)]
    }
    for(let i=0;i<n;i++){
      const t=2*PI*i/n,s=t+2*PI/n
      // Enamel is rubbed pale along the crown of the round handhold.
      const polish=t=>1+max(0,sin(t))**3*.71
      face(point(a,t),point(b,t),point(b,s),point(a,s),col,solid,polish(t),polish(s))
    }
  }
  const beamTop=3.317,soffit=3.266,roofBase=3.565,lanternBase=6.296
  for(let j=0;j<8;j++){
    const angle=j*TURN,p=frame(angle),column=frame(angle+TURN/2)
    target=core
    // Block base, overhanging cast perimeter, deck with a darker inner field.
    band(p,deck-.071,-1.11,deck-.071,-.125,0xd6c7af,ashlar,.501,1.021)
    band(p,deck-.052,-.171,deck-.052,-.108,0x6f655a,stone,.67,.94)
    band(p,deck-.052,-.118,deck,-.095,0xb8a996,stone,.74,.88)
    band(p,deck,-.095,deck,-.017,0xe2d8c8,stone,.92,1.09)
    band(p,deck,-.017,deck-.017,0,0xede2d1,stone)
    band(p,deck-.017,0,deck-.238,0,0xd6cbb9,stone,1.037,.938)
    band(p,deck-.238,0,deck-.25,0,0x766960)
    for(const [r,R,k,K] of [[deck-.25,3.11,1,.874],[3.11,1.28,.874,.803],[1.28,.73,.803,.65],[.73,.423,.648,.38]]){
      band(p,r,0,R,0,0xb2b4b5,stone,k,K,[.5-r/10,.05,.5+r/10,.05,.5+R/10,.05+.443*(r-R),.5-R/10,.05+.443*(r-R)])
    }
    // Control joints terminate at the octagonal collar of the center pier.
    target=fine
    face(p(T*(deck-.246)-.011,.003,deck-.246),p(T*(deck-.246),.003,deck-.246),p(T*.564,.003,.564),p(T*.564-.011,.003,.564),0x958879)
    // The white shaft narrows into a bronze lip below the fan of history
    // plates. The enlarged flare now meets the ribs of the painted ceiling.
    target=core
    const knee=.62,flare=1.397,bottom=2.296,top=3.535
    band(p,.552,0,.552,.055,0x817b6f)
    band(p,.552,.055,.521,.082,0xbab6ab)
    band(p,.521,.082,.521,2.162,0xe4e1d8,stone,.903,1.16)
    band(p,.521,2.154,.575,2.165,0x6c6355)
    band(p,.575,2.165,.575,2.218,0xddcec0)
    band(p,.575,2.218,knee,2.252,0x7a5b3a)
    band(p,knee,2.252,knee,bottom,0xb5864c)
    band(p,knee,bottom,flare,top,0x302f26)
    band(p,flare,top,flare+.029,top+.02,0x946538)
    band(p,flare+.029,top+.02,flare+.029,3.703,0x3b342e)
    band(p,flare+.029,3.703,flare+.058,3.72,0xbc8745)
    band(p,flare+.058,3.72,flare+.058,3.754,0x5a452d)
    if(j%2===0){
      const l=.566,a=top+.024,b=3.697,d=flare+.031
      face(p(-l,a,d),p(l,a,d),p(l,b,d),p(-l,b,d),0xfffbe8,frieze,1.13,1.07)
    }
    // Orient the photo strips correctly on the inclined faces. Split at
    // each mounting row to keep the original image planes nearly flat.
    const radius=t=>knee+(flare-knee)*t
    const plate=(u,t,d=.012)=>p(u*(T*radius(t)-.021),bottom+(top-bottom)*t,radius(t)+d)
    const index=[0,3,2,5,0,1,4,3][j]
    const count=low?3:6
    for(let i=0;i<count;i++){
      const a=i/count,b=(i+1)/count
      face(plate(-1,a),plate(1,a),plate(1,b),plate(-1,b),0xf9f4e9,exhibit(index),1.163,1.163,[0,a,1,a,1,b,0,b])
    }
    target=fine
    // Continuous rails on all eight edges, stepped relief at the mounts.
    const edge=(x,t,d)=>p(T*radius(t)+x,bottom+t*(top-bottom),radius(t)+d)
    const ribs=[[-.031,.011],[-.018,.03],[0,.042],[.012,.015]]
    for(let i=0;i<3;i++){
      const [x,h]=ribs[i],[u,H]=ribs[i+1]
      trimFace(edge(x,0,h),edge(u,0,H),edge(u,1,H),edge(x,1,h),[0x845c36,0xebba73,0x966739][i])
    }
    for(const t of [0,.981]){
      trimFace(plate(-1,t,.017),plate(1,t,.017),plate(1,t+.019,.017),plate(-1,t+.019,.017),0xb78845,solid,.71,1.15)
    }
    if(!low)for(const a of [-1,1])for(const t of [.031,.956]){
      const u=a*.92,w=.008/(radius(t)*T)
      face(plate(u-w,t,.018),plate(u+w,t,.018),plate(u+w,t+.011,.018),plate(u-w,t+.011,.018),0xc9a065,solid,.61,1.39)
    }
    for(const u of [-.207,.207]){
      face(p(u-.006,.107,.523),p(u+.006,.107,.523),p(u+.006,2.155,.523),p(u-.006,2.155,.523),0xbab2a1)
    }
    if(j%2===0){
      const high=j===4?.594:.387,wide=j===4?.108:.079
      block(p,-wide,wide,.088,high,.519,.531,0x7d8584)
      block(p,-wide+.012,wide-.012,.101,high-.012,.531,.544,0xa9aba4)
      block(p,wide-.04,wide-.016,.164,.19,.544,.557,0x575958)
      if(!low)for(const xx of [-1,1])for(const y of [.126,high-.042])
        face(p(xx*wide*.661-.005,y,.546),p(xx*wide*.661+.005,y,.546),p(xx*wide*.661+.005,y+.01,.546),p(xx*wide*.661-.005,y+.01,.546),0x464541)
    }
    // Deep arched spandrels with inset rolls on the inside and outside.
    target=core
    const mid=rail/cos(PI/8),span=T*rail-.09,M=low?8:15
    const arch=u=>{const v=(u/span)**2;return 3.047-.318*v-.432*v*v*v}
    const outside=rail+.095,inside=rail-.11
    for(let k=0;k<M;k++){
      const u=span*(2*k/M-1),v=span*(2*(k+1)/M-1),y=arch(u),Y=arch(v)
      face(p(u,y,outside),p(v,Y,outside),p(v,beamTop,outside),p(u,beamTop,outside),ivory,solid,.938,.803)
      face(p(v,Y,inside),p(u,y,inside),p(u,beamTop,inside),p(v,beamTop,inside),linen,solid,.921,.78)
      face(p(u,y,inside),p(v,Y,inside),p(v,Y,outside),p(u,y,outside),0xc9b798,solid,.904,.958)
      target=fine
      for(const [a,b,H,h,z] of [[u,v,Y,y,outside+.012],[v,u,y,Y,inside-.012]]){
        trimFace(p(a,h-.008,z),p(b,H-.008,z),p(b,H+.039,z),p(a,h+.039,z),0xfff2d7)
        const side=z>rail?1:-1
        trimFace(p(a,h-.008,z),p(b,H-.008,z),p(b,H-.004,z-side*.025),p(a,h-.004,z-side*.025),0xcac1ae)
        if(!low)face(p(a,h+.039,z),p(b,H+.039,z),p(b,H+.049,z),p(a,h+.049,z),0xb3a793)
      }
      target=core
    }
    // Fluted square support with foot and crown. Corner caps point radially.
    const post=column(0,0,mid)
    barrier(post,post,.157)
    block(column,-.116,.116,.012,beamTop,mid-.117,mid+.117,zinc,flutes)
    block(column,-.171,.171,0,.06,mid-.163,mid+.163,0xcfcbbd)
    block(column,-.135,.135,.06,.123,mid-.134,mid+.134,slate)
    block(column,-.168,.168,2.236,2.295,mid-.164,mid+.164,slate)
    block(column,-.143,.143,2.295,beamTop,mid-.143,mid+.143,0xc7c2b6,flutes)
    target=fine
    for(const u of [-.1,.1]){
      block(column,u-.008,u+.008,.127,2.231,mid+.116,mid+.123,0xb2b6a8,solid,true)
      block(column,u-.007,u+.007,.127,2.231,mid-.123,mid-.116,0xaeb0a4,solid,true)
    }
    block(column,-.144,.144,.115,.139,mid-.141,mid+.141,0x979e98)
    block(column,-.166,.166,2.264,2.277,mid-.169,mid+.169,0xadb4aa)
    block(column,-.14,.14,2.203,2.242,mid-.139,mid+.139,0x73756e)
    // The warm red underside runs to an ochre outer reveal. The underside
    // faces downward so that the open pavilion is readable from inside.
    target=core
    band(p,1.427,3.731,rail-.108,beamTop,cedar,boards,.828,1.082,[.35,1,.65,1,1,0,0,0])
    // The timber ceiling has a thin dark shadow line at each arch.
    band(p,rail-.121,3.285,rail-.121,beamTop+.006,0x7e3928)
    band(p,rail-.169,3.279,rail-.11,3.287,0x9d4d33)
    band(p,rail-.122,beamTop,rail+.168,soffit,0xcdbd9d)
    band(p,rail+.168,soffit,eave-.012,soffit,0xe3dfd0,groove,.808,.996)
    band(p,eave-.012,soffit,eave,soffit+.021,0xc3b7a1)
    band(p,eave,soffit+.021,eave,roofBase-.042,trim,solid,.982,1.015)
    band(p,eave,roofBase-.042,eave+.028,roofBase-.018,0x6c4c39)
    band(p,eave+.028,roofBase-.018,eave+.028,roofBase,0x714d37)
    target=fine
    beam(p(T*1.431,3.71,1.431),p(T*4.746,3.301,4.746),.081,.057,0x773723)
    band(p,eave+.007,soffit+.02,eave+.007,soffit+.044,0xd7cdba)
    band(p,eave+.009,roofBase-.087,eave+.009,roofBase-.059,0xfffdf6)
    block(p,-.286,.286,soffit+.043,roofBase-.051,eave-.015,eave+.012,0xbb8f58)
    block(p,-.251,.251,soffit+.067,roofBase-.069,eave+.012,eave+.017,0x68432a)
    for(let i=-3;i<=3;i++){
      const a=i*.072-.013,b=a+.026,h=soffit+.061,H=roofBase-.066,r=eave+.031
      face(p(a,h,r),p(b,h,r),p(b,H,r),p(a,H,r),gilt)
      if(!low)face(p(a,h,r-.014),p(a,h,r),p(a,H,r),p(a,H,r-.014),bronze)
    }
    if(fast){
      target=simpleTrim
      face(p(-.286,soffit+.043,eave+.014),p(.286,soffit+.043,eave+.014),p(.286,roofBase-.051,eave+.014),p(-.286,roofBase-.051,eave+.014),bronze)
      for(let i=-2;i<=2;i++){
        const l=i*.093-.025,r=l+.05,d=eave+.024
        face(p(l,soffit+.065,d),p(r,soffit+.065,d),p(r,roofBase-.077,d),p(l,roofBase-.077,d),0x64452b)
      }
    }
    // Bell-cast shingle roof with a second steeper pitch below the cupola.
    target=core
    const roofPoints=[[eave+.028,roofBase,0],[4.823,3.843,.158],[2.676,4.846,.59],[1.255,5.563,.863],[.543,lanternBase,1]]
    for(let i=0;i<roofPoints.length-1;i++){
      const [r,y,a]=roofPoints[i],[R,Y,b]=roofPoints[i+1],l=r/(eave+.028)*.5,q=R/(eave+.028)*.5
      band(p,r,y,R,Y,roof,shingles,1.035,.976,[.5-l,a,.5+l,a,.5+q,b,.5-q,b])
      const start=p(T*r,y+.026,r),end=p(T*R,Y+.026,R)
      beam(start,end,.146,.046,0x925738)
      target=fine
      const n=max(1,round(hypot(r-R,Y-y)/.241))
      for(let k=0;k<n;k++){
        const radius=r+(R-r)*(k+.31)/n,h=y+(Y-y)*(k+.31)/n
        // The original relief was made of little closed blocks. Folded
        // cap tabs keep the silhouette and highlights without buried faces.
        const b=radius/cos(PI/8),y0=h+.043,y1=h+.066
        const A=column(-.076,y0,b+.024),C=column(.076,y0,b+.024)
        const D=column(-.076,y1,b-.017),E=column(.076,y1,b-.017)
        face(A,C,E,D,0xca8663,solid,.79,1.07)
        face(column(-.076,h+.024,b+.024),column(.076,h+.024,b+.024),C,A,0x694733)
      }
      target=core
    }
    // Eight narrow louvered vents, weathered copper cap and pin finial.
    band(p,.559,lanternBase,.559,6.383,0xe4dcca)
    band(p,.541,6.372,.541,6.937,ivory,flutes,.93,.793)
    band(p,.541,6.935,.673,6.935,0x978575)
    band(p,.673,6.935,.673,7.012,0x775038)
    band(p,.673,7.012,.062,7.444,0x93b5a6,stone,.976,1.169)
    band(p,.062,7.444,.062,7.526,0x455d59)
    face(p(-T*.062,7.526,.062),p(T*.062,7.526,.062),[0,7.602,0],null,bronze)
    face(p(-.084,6.447,.556),p(.084,6.447,.556),p(.084,6.868,.556),p(-.084,6.868,.556),0x202724)
    for(const s of [-1,1]){
      const u=.094*s
      face(p(u-.011,6.427,.573),p(u+.011,6.427,.573),p(u+.011,6.886,.573),p(u-.011,6.886,.573),trim)
    }
    target=fine
    for(let i=0;i<8;i++){
      const y=6.457+i*.05
      trimFace(p(-.078,y,.582),p(.078,y,.582),p(.078,y+.031,.562),p(-.078,y+.031,.562),0x787c73)
    }
    block(p,-.108,.108,6.415,6.448,.531,.583,trim)
    block(p,-.117,.117,6.86,6.895,.531,.583,linen)
    beam(p(.673*T,7.021,.673),p(.062*T,7.456,.062),.032,.026,0x4c7164)
  }
  // Straight wrought-iron bays with two rails, square pickets and a swollen
  // central collar. The ramp rails have a second, lower handhold on each side.
  function fence(p,u,U,v,y,Y,n,access=false){
    target=metal
    const at=(t,h,d=0)=>p(u+t*(U-u),y+t*(Y-y)+h,v+d)
    const top=access?1.048:1.022
    barrier(at(0,0),at(1,0),access?.087:.044)
    const count=max(2,n),w=low?.0135:.012
    for(let i=0;i<=count;i++){
      const t=i/count,m=u+t*(U-u),H=y+t*(Y-y)
      const heavy=i===0||i===count||i%12===0
      if(heavy){
        block(p,m-.026,m+.026,H-.012,H+top,v-.026,v+.026,iron,solid,true)
        block(p,m-.06,m+.06,H-.022,H+.043,v-.056,v+.056,ink)
        block(p,m-.039,m+.039,H+.063,H+.115,v-.039,v+.039,0x484340,solid,true)
        block(p,m-.034,m+.034,H+top-.109,H+top-.081,v-.037,v+.037,steel)
      }else{
        block(p,m-w,m+w,H+.098,H+.894,v-w,v+w,iron,solid,true)
      }
      const center=H+.482
      if(!low){
        const r=.032
        for(let k=0;k<4;k++){
          const x=frame(k*PI*.5),piece=(l,q)=>{
            const [a,b,c]=x(l,0,q)
            return p(m+a,center+b,v-c)
          }
          const L=piece(-r,r),R=piece(r,r),l=piece(-w,w),q=piece(w,w)
          const dy=(a,d)=>[a[0],a[1]+d,a[2]]
          face(dy(l,-.067),dy(q,-.067),R,L,0x474340)
          face(L,R,dy(q,.063),dy(l,.063),0x54504b,solid,1.16,.84)
        }
      }else if(!heavy){
        const a=p(m,center-.074,v+.016),b=p(m+.033,center,v+.016),c=p(m,center+.074,v+.016),d=p(m-.033,center,v+.016)
        face(a,b,c,d,iron);face(d,c,b,a,iron)
      }
    }
    if(fast){
      // Crossed strips keep the pickets visible along either axis. Posts,
      // iron crossbars and both handholds keep their measured intervals.
      target=simpleRail
      for(let i=0;i<=count;i++){
        const t=i/count,heavy=i===0||i===count||i%12===0
        const m=u+t*(U-u),H=y+t*(Y-y)
        const r=heavy?.031:.017,bottom=H+(heavy?-.012:.091),cap=H+(heavy?top:.894)
        face(p(m-r,bottom,v),p(m+r,bottom,v),p(m+r,cap,v),p(m-r,cap,v),iron)
        face(p(m,bottom,v-r),p(m,bottom,v+r),p(m,cap,v+r),p(m,cap,v-r),iron)
      }
      const bar=(height,radius,d,color)=>{
        const l=height-radius,H=height+radius
        face(at(0,l,d),at(1,l,d),at(1,H,d),at(0,H,d),color)
        face(at(0,height,d+radius),at(1,height,d+radius),at(1,height,d-radius),at(0,height,d-radius),color)
      }
      bar(.108,.019,0,iron);bar(.874,.019,0,iron);bar(top,.032,0,iron)
      if(access)bar(.791,.024,-.093,steel)
      target=metal
    }
    beam(at(0,.108),at(1,.108),.037,.033,iron)
    beam(at(0,.874),at(1,.874),.041,.034,iron)
    rod(at(0,top),at(1,top),.032,iron)
    if(access){
      rod(at(0,.791,-.093),at(1,.791,-.093),.024,steel)
      for(let i=0;i<=count;i+=12)beam(at(i/count,.774),at(i/count,.774,-.09),.032,.034,iron)
    }
  }
  for(let i=0;i<8;i++){
    const p=frame(i*TURN),edge=T*rail-.134
    if(i===0||i===4){
      const h=i===0?halfStair-.099:halfRamp-.091
      fence(p,-edge,-h,rail,0,0,6)
      fence(p,h,edge,rail,0,0,6)
    }else fence(p,-edge,edge,rail,0,0,36)
  }
  // Level landing at the octagon. Expansion joints and nosings are separate
  // from the tread so the narrow edges still catch highlights at walking range.
  target=core
  const north=frame(PI),walkWidth=halfRamp-.094
  for(let i=0;i<6;i++){
    const a=deck+(exit-deck)*i/6,b=deck+(exit-deck)*(i+1)/6,y=ramp(a),Y=ramp(b)
    const l=halfRamp
    face(north(-l,Y,b),north(l,Y,b),north(l,y,a),north(-l,y,a),0xb6b7b9,stone,.935,.914)
    face(north(-l,-1.085,a),north(-l,-1.085,b),north(-l,Y,b),north(-l,y,a),0xc5b8a5,stone,.427,.949)
    face(north(l,-1.085,b),north(l,-1.085,a),north(l,y,a),north(l,Y,b),0xc5b8a5,stone,.427,.949)
    if(i!==5)face(north(-l,Y+.003,b),north(l,Y+.003,b),north(l,Y+.003,b-.011),north(-l,Y+.003,b-.011),0x938475)
    for(const side of [-1,1])beam(north(side*(l-.056),y+.016,a),north(side*(l-.056),Y+.016,b),.111,.073,limestone)
  }
  face(north(-halfRamp,-1.085,exit),north(halfRamp,-1.085,exit),north(halfRamp,rampEnd,exit),north(-halfRamp,rampEnd,exit),limestone)
  for(let i=1;i<=3;i++){
    const Y=topStep(i),q=deck+i*(stairEnd-deck)/3
    block(view,-halfStair,halfStair,-1.084,Y,q-.353,q,0xc3b5a3,stone)
    block(view,-halfStair-.013,halfStair+.013,Y-.035,Y+.003,q-.055,q+.024,0xe0d3c3,stone)
    block(view,-halfStair,halfStair,Y-.061,Y-.033,q-.026,q+.003,0x7e6f60)
  }
  for(const k of [-1,1]){
    const p=frame(k*PI/2)
    if(k===1){
      fence(p,rail,deck,walkWidth,0,0,2,true)
      fence(p,deck,exit,walkWidth,0,rampEnd,84,true)
      fence(p,-stairEnd,-rail,halfStair-.095,stairBase+.034,0,10,true)
    }else{
      fence(p,-deck,-rail,walkWidth,0,0,2,true)
      fence(p,-exit,-deck,walkWidth,rampEnd,0,84,true)
      fence(p,rail,stairEnd,halfStair-.095,0,stairBase+.034,10,true)
    }
    target=metal
    // Rolled returns on the four ends, like the ones seen at the south steps.
    for(const [v,h,side,w] of [[exit,rampEnd,1,walkWidth],[-stairEnd,stairBase+.034,-1,halfStair-.095]]){
      const point=t=>[w*k,h+.897+.151*cos(t),v+side*.151*sin(t)]
      for(let i=0;i<8;i++)rod(point(i*PI/8),point((i+1)*PI/8),.026,iron)
      rod(point(PI),[w*k,h+.746,v-side*.064],.026,iron)
      if(fast){
        target=simpleRail
        const edge=(i,r)=>[w*k,h+.897+r*cos(i*PI/4),v+side*r*sin(i*PI/4)]
        for(let i=0;i<4;i++)face(edge(i,.124),edge(i,.179),edge(i+1,.179),edge(i+1,.124),iron)
        target=metal
      }
    }
  }
  // Soft contact at the foot of each post, the shaft and the slab perimeter.
  // The opaque panels above also cast real shadows when the sun map is active.
  target=shade
  const shadow=0x1a191a
  for(let j=0;j<8;j++){
    const p=frame(j*TURN)
    band(p,1.563,.006,.57,.006,shadow,solid,0,.374)
    const outside=(r,s)=>{
      const [u,_,v]=p(r*T*s,0,r)
      return [u,grade(u,v)+paving+.014,v]
    }
    face(outside(deck+.528,-1),outside(deck+.528,1),outside(deck-.021,1),outside(deck-.021,-1),shadow,solid,0,.425)
    const [u,_,v]=p(T*rail,0,rail)
    const contact=(angle,d)=>[u+d*cos(angle),.005,v+d*sin(angle)]
    for(let k=0;k<12;k++){
      const a=k*PI/6,b=(k+1)*PI/6
      // The far edge of the contact is kept inside the floor.
      const at=(t,r)=>{
        const [x,y,z]=contact(t,r),f=min(1,(deck-.025)/oct(x,z))
        return [x*f,y,z*f]
      }
      face(at(a,.046),at(b,.046),at(b,.519),at(a,.519),shadow,solid,.5,0)
    }
  }
  function material(name,specular,power){
    const m=new B.StandardMaterial(name,scene)
    m.diffuseTexture=atlas
    m.specularColor=new B.Color3(specular,specular,specular)
    m.specularPower=power
    m.maxSimultaneousLights=2
    return m
  }
  const shell=material('Gazebo | hardwood, fired clay and masonry',.056,23)
  const ironwork=material('Gazebo | painted steel and burnished handholds',.329,48)
  const contact=new B.StandardMaterial('Gazebo | occlusion',scene)
  contact.disableLighting=true;contact.emissiveColor=B.Color3.White()
  contact.backFaceCulling=false;contact.disableDepthWrite=true
  contact.transparencyMode=B.Material.MATERIAL_ALPHABLEND
  const meshes=[]
  function finish(name,data,mat,range,caster,translucent=false){
    B.VertexData.ComputeNormals(data.positions,data.indices,data.normals)
    const m=new B.Mesh(name,scene),vd=new B.VertexData()
    Object.assign(vd,data);vd.applyToMesh(m)
    m.isPickable=false;m.material=mat
    m.hasVertexAlpha=translucent
    m.receiveShadows=!translucent
    m.metadata={caster}
    if(range)m.addLODLevel(range,null)
    m.freezeWorldMatrix()
    meshes.push(m)
    return m
  }
  finish('Jones Park | octagonal gazebo',core,shell,low?278:425,true)
  const gallery=finish('Jones Park | gallery, louvers and joinery',fine,shell,low?53:104,false)
  const railings=finish('Jones Park | turned balusters',metal,ironwork,low?71:154,!low)
  let distantIron
  if(fast){
    distantIron=material('Gazebo | distant rail edges',.114,31)
    distantIron.backFaceCulling=false;distantIron.twoSidedLighting=true
    gallery.addLODLevel(16.35,finish('Jones Park | gallery edges',simpleTrim,shell,0,false))
    railings.addLODLevel(15.7,finish('Jones Park | rail silhouettes',simpleRail,distantIron,0,false))
  }
  finish('Jones Park | foundation and post shadows',shade,contact,low?50:93,false,true)
  // Software rendering has no depth shadow map. Drape the octagon projected
  // along the daylight vector over the DEM and the two elevated floors.
  // A continuous edge gradient avoids a hard disc under the gazebo.
  const penumbra=target={...batch(),shadow:true},direction=[.48/.84,.33/.84]
  function softness(a,b,h){
    const d=(roofBase-h),u=a-d*(direction[0]*cs+direction[1]*sn),v=b-d*(direction[1]*cs-direction[0]*sn)
    const distance=oct(u,v)
    const rampShade=b>deck&&b<exit?.216*clamp((abs(a)-.676)*2):0
    const pole=abs(.48*b-.33*a)<.376&&a>0&&a<1.383?.21:0
    return clamp((eave+.284-distance)*1.916)*.419+pole+rampShade
  }
  function paint(poly){
    const mix=poly.map(q=>softness(q[0],q[2],q[1]))
    if(max(...mix)>.001)face(poly[0],poly[1],poly[2],poly[3]||null,0x243046,solid,mix)
  }
  // Coalesce only runs of identically shaded trapezoids. The transition
  // vertices, central pier shadow and penumbra retain full sample density.
  const intensity=q=>softness(q[0],q[2],q[1])
  function shadeRow(n,nearEdge,farEdge,terrain=false){
    let k=0
    while(k<n){
      const a=nearEdge(k),d=farEdge(k),value=intensity(a)
      let i=k+1,b=nearEdge(i),c=farEdge(i)
      if(value===intensity(d)&&value===intensity(b)&&value===intensity(c)){
        const dy=b[1]-a[1],dY=c[1]-d[1]
        while(i<n){
          const q=nearEdge(i+1),r=farEdge(i+1)
          if(value!==intensity(q)||value!==intensity(r))break
          // Keep the DEM triangulation wherever the relief gradient changes.
          if(terrain&&(abs(q[1]-b[1]-dy)>.00001||abs(r[1]-c[1]-dY)>.00001||abs(dy-dY)>.00001))break
          b=q;c=r;i++
        }
      }
      paint([a,b,c,d]);k=i
    }
  }
  for(let j=0;j<8;j++){
    const p=frame(j*TURN),n=low?8:12
    const pos=(k,i)=>p((k*2/n-1)*T*deck*i/n,.008,deck*i/n)
    for(let i=1;i<=n;i++){
      if(fast&&i>1)shadeRow(n,k=>pos(k,i),k=>pos(k,i-1))
      else for(let k=0;k<n;k++){
        const q=[pos(k,i),pos(k+1,i),pos(k+1,i-1)]
        if(i>1)q.push(pos(k,i-1))
        paint(q)
      }
    }
  }
  function gridShadow(l,q,a,b,n,m,getY){
    const at=(u,v)=>{
      const X=l+(q-l)*u/n,Z=a+(b-a)*v/m
      return [X,getY(X,Z),Z]
    }
    if(fast)for(let k=0;k<m;k++)shadeRow(n,i=>at(i,k),i=>at(i,k+1),true)
    else for(let i=0;i<n;i++)for(let k=0;k<m;k++)paint([at(i,k),at(i+1,k),at(i+1,k+1),at(i,k+1)])
  }
  gridShadow(-5,10,-5,9,low?24:36,low?23:35,(a,b)=>grade(a,b)+paving+.011)
  gridShadow(-halfRamp,halfRamp,deck,exit,8,23,(a,b)=>ramp(b)+.008)
  const shadowMesh=finish('Jones Park | fallback roof projection',penumbra,contact,low?95:152,false,true)
  const sun=scene.lights.find(l=>l.getClassName()==='DirectionalLight')
  function update(){
    const active=!(sun?.getShadowGenerator?.()&&scene.shadowsEnabled)
    if(shadowMesh.isEnabled()!==active)shadowMesh.setEnabled(active)
    const opacity=scene.metadata?.mood===2?.58:1
    if(contact.alpha!==opacity)contact.alpha=opacity
  }
  update()

  return {meshes,surface,blocked,update,dispose(){
    meshes.forEach(m=>m.dispose())
    shell.dispose();ironwork.dispose();distantIron?.dispose();contact.dispose();atlas?.dispose()
  }}
}

