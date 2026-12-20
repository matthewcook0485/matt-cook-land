import {parkStalls} from './park-road.js'
// Canton, Illinois — metre-scale roadside scenery. Street names and road geometry
// are from street_graph.json. Directional stop entries are matched to the
// corners in Canton Code §9-10-1, omitting uncertain or unmatched entrances.
// N = car coming FROM the north (northwest corner), E = from east, etc.
// https://codelibrary.amlegal.com/codes/cantonil/latest/canton_il/0-0-0-7761
// IDOT District 4 signal inventory SMW-03 through 06, 08, 09, 26:
// https://apps.dot.illinois.gov/eplan/desenv/022726/029-68K06/PLANS/PL-68K06-029.pdf#page=6
// Mast dimensions, offsets, phases, crosswalks and all lots are interpretations.
// This is outdoor scenery, not a traffic-control map.


const {abs,cos,sin,min,max,sqrt,floor,hypot,PI}=Math
const stops={
  45748771:'S', 45748901:'NS', 45749200:'S', 45750405:'W', 45750406:'W', 45750410:'W', 45750415:'W',
  45750426:'W', 45750442:'W', 45750446:'W', 45750459:'W', 45750460:'N', 45750461:'N', 45750475:'S',
  45750476:'NS', 45750478:'EW', 45750479:'EW', 45750481:'N', 45750486:'NW', 45750496:'NS', 45750502:'N',
  45750506:'N', 45750507:'S', 45750511:'NS', 45750513:'NSW', 45750514:'S', 45750515:'ENSW', 45750516:'NS',
  45750517:'S', 45750520:'N', 45750522:'EW', 45750524:'S', 45750525:'EW', 45750528:'S', 45750534:'SW',
  45750535:'W', 45750538:'EW', 45750539:'E', 45750540:'EW', 45750541:'S', 45750543:'ENSW', 45750544:'EW',
  45750547:'EW', 45750550:'N', 45750553:'NS', 45750554:'E', 45750555:'EW', 45750556:'W', 45750557:'EW',
  45750559:'NS', 45750561:'EW', 45750563:'E', 45750569:'E', 45750571:'E', 45750572:'EW', 45750573:'W',
  45750575:'EW', 45750579:'N', 45750580:'NSW', 45750581:'EW', 45750583:'E', 45750585:'EN', 45750586:'ENW',
  45750587:'ESW', 45750588:'N', 45750589:'S', 45750592:'SW', 45750593:'S', 45750594:'N', 45750595:'S',
  45750598:'N', 45750607:'ENSW', 45750613:'S', 45750626:'EW', 45750637:'N', 45750640:'W', 45750641:'E',
  45750668:'ENW', 45750671:'E', 45750679:'N', 45750683:'N', 45750684:'EN', 45750687:'N', 45750690:'EN',
  45750692:'S', 45750694:'S', 45750696:'EW', 45750702:'EW', 45750705:'EW', 45750707:'NS', 45750711:'E',
  45750719:'ENSW', 45750720:'W', 45750723:'NS', 45750724:'ES', 45750729:'N', 45750730:'ES', 45750732:'ENW',
  45750744:'ENW', 45750746:'EW', 45750758:'N', 45750759:'S', 45750760:'NS', 45750761:'NS', 45750762:'W',
  45750763:'N', 45750765:'S', 45750766:'NS', 45750769:'S', 45750770:'NS', 45750772:'W', 45750775:'NS',
  45750778:'W', 45750780:'N', 45750782:'EW', 45750783:'N', 45750788:'S', 45750790:'S', 45750794:'E',
  45750798:'S', 45750806:'N', 45750810:'ENSW', 45750815:'NS', 45750844:'EW', 45750861:'EW', 45750862:'EW',
  45750867:'EW', 45750879:'N', 45750883:'E', 45750887:'NS', 45750897:'N', 45750970:'W', 45751224:'N',
  45751226:'N', 45751227:'S', 45751231:'W', 45751232:'N', 45751233:'S', 45751370:'N', 45751444:'EW',
  45751732:'W', 45758016:'W', 45758017:'S', 45758020:'W', 45758022:'S', 45758023:'S', 45758028:'SW',
  45758029:'S', 45758030:'N', 45758076:'N'
}
const signalNodes={
  45750653:['N Main St','E Locust St',0],
  45750654:['N 1st Ave','E Locust St',7],
  45750682:['N 5th Ave','E Chestnut St',12],
  45750612:['N Main St','E Ash St',4],
  45750545:['N Main St','E Vine St',9],
  45750483:['N Main St','E Sycamore St',13],
  45750420:['N Main St','Lincoln Rd',20]
}
// These are the divided lanes immediately adjoining the central signal.
const split=new Set(['45758385','45758388','45758387','45758612','45758613','45758614'])
const sideOf=(dx,dz)=>abs(dx)>abs(dz)?(dx>0?'W':'E'):(dz>0?'S':'N')
export function stopAt(nodeId,dx,dz){
  return !!stops[nodeId]?.includes(sideOf(dx,dz))
}
export function signalAt(nodeId,dx,dz,time=performance.now()/1000){
  const data=signalNodes[nodeId]||(split.has(String(nodeId))&&signalNodes[45750653])
  if(!data)return null
  const t=(time+data[2]+(abs(dx)>abs(dz)?16:0))%32
  return t<12?'green':t<15?'amber':'red'
}
const seed=id=>((Math.imul(id,1664525)+1013904223)>>>0)
const key=(x,z)=>floor(x/96)*2048+floor(z/96)
export function turnPocket(e){
  const v=(e.xz[0][1]+e.xz.at(-1)[1])/2
  return e.name==='N Main St'&&v>700&&v<4070
}
export function laneOffset(e){
  if(e.halfWidth)return turnPocket(e)?min(3.34,e.halfWidth-1.3):min(2.65,max(1.36,(e.halfWidth-.4)*.5))
  if(turnPocket(e))return 3.34
  return e.class==='secondary'?2.52:e.class==='ramp'?1.86:e.class==='local'?2.22:0
}
const half=e=>e.halfWidth??(e.class==='secondary'?6.3:e.class==='local'?5.2:e.class==='ramp'?3.8:2)
function add(map,k,v){
  let row=map.get(k)
  if(!row){row=[];map.set(k,row)}
  row.push(v)
}
function bins(x,z,u,v,pad,fn){
  for(let i=floor((min(x,u)-pad)/96);i<=floor((max(x,u)+pad)/96);i++)
    for(let j=floor((min(z,v)-pad)/96);j<=floor((max(z,v)+pad)/96);j++)
      fn(i*2048+j)
}
export {signalNodes,split,seed,key,half,add,bins}

// Quantized brightness on fitted shoulders and driveways. In-game albedo
// is intentionally lower than aerial RGB values to allow for direct sun.
const apronTones=['#56585c','#67696c','#757778','#898986','#95948e',
                  '#a8a69f','#b5b2a8','#c0bbb1','#cbc6b9','#d6d1c6']
export function frontagePaint(graph,paintCells){
  function paint(ctx,X,Z,S,size){
    if(size<256)return
    const seen=new Set()
    ctx.save()
    bins(X,Z,X+S,Z+S,0,k=>{
      for(const a of paintCells.get(k)||[]){
        if(seen.has(a))continue
        seen.add(a)
        const {x,z,dx,dz,D,w,drive,asphalt}=a
        ctx.save();ctx.translate(x,z);ctx.rotate(Math.atan2(dz,dx))
        const len=D-(drive?.05:(a.back??2.12))
        if(len>0){
          if(size>=1024){
            // Soft edge falloff where the lawn meets a walk or tire strip.
            for(const side of [-1,1]){
              const y=side*w*.5,g=ctx.createLinearGradient(0,y,0,y+.24*side)
              g.addColorStop(0,'rgba(39,40,24,.39)');g.addColorStop(1,'rgba(52,58,38,0)')
              ctx.fillStyle=g;ctx.fillRect(0,y,len,.24*side)
            }
          }
          ctx.fillStyle=asphalt?'#494a49':'#988e7e'
          ctx.fillRect(0,-w/2-.06,len,w+.12)
          ctx.fillStyle=apronTones[a.tone]??(asphalt?'#626362':drive?'#bdb7a9':'#cbc5b9')
          ctx.fillRect(0,-w/2,len,w)
          if(size>=1024&&!asphalt){
            ctx.fillStyle='rgba(66,60,52,.34)'
            for(let i=1.8;i<len;i+=drive?2.6:1.6)ctx.fillRect(i,-w/2,.054,w)
            if(drive)ctx.fillRect(0,-.027,len,.054)
          }
          if(drive){
            ctx.fillStyle='rgba(57,50,44,.11)'
            for(const d of [-1,1])ctx.fillRect(0,.84*d-.23,len,.46)
            ctx.fillStyle=apronTones[a.tone]??'#bcb6ab'
            ctx.beginPath();ctx.moveTo(len-1.85,-w/2)
            ctx.lineTo(len,-w/2-.7);ctx.lineTo(len,w/2+.7)
            ctx.lineTo(len-1.85,w/2);ctx.fill()
          }
        }
        ctx.restore()
      }
    })
    ctx.restore()
  }
  return {paint,paintRoads:pavement(graph)}
}

export const squareParking=parkStalls
function pavement(graph){
  const edges=new Map(),arms=new Map(),junctions=new Map(),offsets=new WeakMap()
  const marking='#e4e0c9',amber='#dfaf4d'
  for(const e of Object.values(graph.edges)){
    edges.set(e.xz,e)
    if(!e.playable||(e.class!=='local'&&e.class!=='secondary')||!e.name)continue
    for(const id of [e.u,e.v]){
      const [x,z]=graph.nodes[id],p=e.xz,rev=id===e.v
      let k=rev?p.length-2:1
      while(k>=0&&k<p.length&&hypot(p[k][0]-x,p[k][1]-z)<8)k+=rev?-1:1
      if(k<0||k>=p.length)continue
      const [u,v]=p[k],d=hypot(u-x,v-z)
      add(arms,id,{dx:(u-x)/d,dz:(v-z)/d,w:half(e),name:e.name,len:e.length_m})
    }
  }
  for(const [id,links] of arms){
    if(split.has(id)||links.length<2)continue
    const [x,z]=graph.nodes[id],signal=!!signalNodes[id]
    if(!signal&&!stops[id]&&!links.some(a=>links.some(b=>a.name!==b.name&&abs(a.dx*b.dx+a.dz*b.dz)<.64)))continue
    let dirs=links
    if(id==='45750653')dirs=[[1,0],[-1,-.045],[0,1],[0,-1]].map(([a,b])=>({dx:a,dz:b,w:7.92,len:70}))
    bins(x,z,x,z,23,k=>add(junctions,k,{x,z,id,dirs,signal}))
  }
  // Offset lines use averaged vertex tangents, avoiding cracks at curve joins.
  function at(p,d){
    if(!offsets.has(p))offsets.set(p,new Map())
    const dict=offsets.get(p)
    if(dict.has(d))return dict.get(d)
    const path=new Path2D()
    for(let i=0;i<p.length;i++){
      const [a,b]=p[max(0,i-1)],[c,f]=p[min(p.length-1,i+1)],len=hypot(c-a,f-b)||1
      const x=p[i][0]+(b-f)*d/len,z=p[i][1]+(c-a)*d/len
      if(i)path.lineTo(x,z);else path.moveTo(x,z)
    }
    dict.set(d,path)
    return path
  }
  return function paintRoads(c,X,Z,S,size,roads){
    const close=size>=1024,mid=size>=256
    const line=(p,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.stroke(p)}
    const rect=(x,z,w,d,col)=>{c.fillStyle=col;c.fillRect(x,z,w,d)}
    function strip(p,w,d,col){line(at(p,d),col,w)}
    c.save()
    c.lineJoin='round';c.lineCap='round'
    // Project an independent walk on each side, leaving the grass verge
    // between the concrete ribbon and the curb. Intersections overpaint
    // the ends. Unfitted edges keep the original downtown paving.
    for(const {path,w,light,lane} of roads)if(lane){
      line(path,'#807e74',w*2+.19)
      line(path,light?'#bdb8af':'#4f5253',w*2)
    }
    if(roads.some(e=>e.lane))roads=roads.filter(e=>!e.lane)
    for(const {urban,path,w,p,walk} of roads)if(urban){
      const slab=(path,width)=>{
        line(path,'#918d80',width+.15);line(path,'#c9c4b7',width)
        if(close){
          c.lineCap='butt';c.setLineDash([.062,2.08]);line(path,'#8b877e',width-.04)
          c.setLineDash([]);c.lineCap='round'
        }
      }
      if(!walk)slab(path,2*w+4.44)
      else for(const side of [-1,1]){
        const d=walk[side<0?0:1]
        if(d===-1)continue
        slab(at(p,side*(w+(d?d*.1:1.08))),d?1.42:1.94)
      }
      if(!walk||walk.some(d=>d>=0)){
        line(path,'#948d7e',2*w+.64);line(path,'#d7cfbb',2*w+.45)
      }
    }
    for(const {path,w} of roads)line(path,'#66635b',2*w)
    for(const {path,w} of roads)line(path,w>=5?'#b2aea2':'#979389',2*w-.21)
    for(const {path,w} of roads)line(path,w>2?'#55565a':'#89867f',2*w-.69)
    for(const {path,w,tone} of roads){
      const col=tone==null?'#68696b':'rgb('+(104+tone)+','+(105+tone)+','+(107+tone)+')'
      line(path,w>2?col:'#918e86',2*w-(tone==null?1.01:.64))
    }
    if(!mid){c.restore();return}
    c.lineCap='butt'
    const details=[]
    for(const {p,path,w,name,len,urban} of roads){
      if(!name||len<15||!['local','secondary'].includes(edges.get(p)?.class))continue
      const e=edges.get(p),v=(p[0][1]+p.at(-1)[1])/2
      const main=name==='N Main St',major=e.class==='secondary'
      const splitLanes=(split.has(e.u)||split.has(e.v)||e.u==='45750653'||e.v==='45750653')
      const pocket=turnPocket(e)
      const paint=major||/^(S Main St|N Main St|N 1st Ave|N 4th Ave|N 11th Ave|E Chestnut St|E Ash St|E Elm St|W Elm St|E Sycamore St|W Walnut St|Lincoln Rd)$/.test(name)
      const ride=laneOffset(e)
      // Asphalt aging and compressed wheel paths. No high contrast stripes
      // down residential roads where a centerline is unlikely.
      if(!splitLanes){
        for(const s of [-1,1]){
          strip(p,2.68,s*ride,major?'rgba(27,30,36,.085)':'rgba(36,36,33,.049)')
          if(close){
            for(const k of [-.81,.81])strip(p,.42,s*ride+k,'rgba(12,18,26,.044)')
            strip(p,.75,s*ride,'rgba(171,167,153,.063)')
            strip(p,.13,s*(w-.56),'rgba(36,35,33,.26)')
          }
        }
        if(major)for(const s of [-1,1])strip(p,.127,s*(w-.65),'#d5d2c3')
        if(pocket){
          for(const s of [-1,1]){
            strip(p,.149,s*1.65,amber)
            c.setLineDash([3.1,6.3]);strip(p,.132,s*1.407,amber);c.setLineDash([])
          }
        }else if(paint){
          line(path,amber,.393);line(path,'#68686a',.132)
        }
      }
      if(len>18&&close)details.push({e,p,pocket,urban,major,w})
    }
    const marked=new Set()
    bins(X,Z,X+S,Z+S,0,k=>{
      for(const j of junctions.get(k)||[]){
        if(marked.has(j))continue
        marked.add(j)
        const {x,z,id,dirs,signal}=j
        const crossroads=id==='45750653',core=abs(x)<118&&abs(z)<112
        if(crossroads) continue
        const wide=signal?7.42:core?6.45:max(...dirs.map(a=>a.w))+.67
        // The axes stop at the throat. Keep asphalt and curbs visible to
        // either side instead of painting overlapping disks at every node.
        for(const {dx,dz,w,len} of dirs){
          if(len<13&&!crossroads)continue
          c.save();c.translate(x,z);c.rotate(Math.atan2(dz,dx))
          rect(-1.3,-w+.6,wide+2.01,w*2-1.2,'#68696b')
          c.restore()
        }
        for(const {dx,dz,w,len} of dirs){
          if(len<23&&!crossroads)continue
          const stop=stopAt(id,-dx,-dz)
          if(!signal&&!stop&&!core)continue
          c.save();c.translate(x,z);c.rotate(Math.atan2(dz,dx))
          const edge=w-.64
          if(signal||core){
            const school=id==='45750420'||id==='45750483'
            if(school){
              for(let d=-edge+.08;d<edge-.4;d+=.97)rect(wide+.13,d,2.61,.48,marking)
            }else for(const a of [.2,2.58])rect(wide+a,-edge,.185,edge*2,marking)
            if(close){
              for(const s of [-1,1]){
                rect(wide+.24,w*s-.24,2.24,.49,'#bda766')
                for(let m=0;m<15;m++)rect(wide+.25+m*.144,w*s-.176,.077,.348,'#d4b86a')
              }
            }
          }
          if(signal||stop)rect(wide+(signal||core?3.41:1.28),.13,.42,edge-.17,marking)
          c.restore()
        }
      }
    })
    // Arrows alternate in Main Street's central turn area, visible from both
    // approaches. Draw as geometry in road coordinates, independent of fonts.
    function arrow(x,z,a){
      c.save();c.translate(x,z);c.rotate(a);c.strokeStyle=marking;c.lineWidth=.268
      c.beginPath();c.moveTo(-2.28,0);c.lineTo(.51,0);c.quadraticCurveTo(1.41,0,1.41,.83);c.stroke()
      c.fillStyle=marking;c.beginPath();c.moveTo(.53,.48);c.lineTo(2.27,.48);c.lineTo(1.4,1.338);c.closePath();c.fill();c.restore()
    }
    // The Census graph splits into directional branches right around
    // Main and Locust. Treat these as a single intersection with four
    // approach tapers rather than striping overlapping road fragments.
    if(X<100&&X+S>-130&&Z<280&&Z+S>155){
      const mark=(u,v,d,w,col)=>rect(u,v-w/2,d,w,col)
      const dashed=(u,v,d,step=6.5)=>{
        for(let x=u;x<u+d-.5;x+=step)mark(x,v,min(2.77,u+d-x),.137,marking)
      }
      rect(-34.75,201.25,20.5,18.05,'#68696b')
      for(const [x,z,a,L,edge,dual] of [
        [-24.27,210.23,PI/2,63.8,7.67,true],[-24.27,210.23,-PI/2,45.74,6.64,true],
        [-24.27,210.23,PI+.025,93.76,7.94,true],[-24.27,210.23,-.008,122.83,5.61,false]
      ]){
        c.save();c.translate(x,z);c.rotate(a)
        rect(6,-edge,13.8,edge*2,'#68696b')
        if(dual)rect(19.7,-edge+1.05,L-29.1,(edge-1.05)*2,'#68696b')
        for(const off of [.37,2.78])mark(11.43+off,0,.209,2*edge-.27,marking)
        rect(15.19,-1.23,.435,edge+1.04,marking)
        rect(11.74,-edge-.35,2.4,.33,'#b4a577');rect(11.74,edge+.02,2.4,.33,'#b4a577')
        const finish=dual?L-1.84:L-2.48
        for(const side of [-1,1]){
          mark(14.38,side*1.53,finish-14.38,.14,side<0?amber:marking)
          if(side<0)mark(14.38,-1.775,finish-14.38,.122,amber)
          if(edge>7.5){
            mark(15.6,side*4.47,16,.145,marking)
            dashed(33,side*4.47,finish-36)
          }
          if(!dual)mark(14.5,side*5.21,finish-14.5,.115,marking)
          if(close)for(const h of [2.21,3.8])mark(17,h*side,finish-18,.48,'rgba(20,20,20,.056)')
        }
        arrow(23.4,0,PI)
        if(!dual)arrow(finish-9,0,0)
        c.restore()
      }
    }
    for(const {e,p,pocket,w,urban,major} of details){
      let n=seed(e.tlid),station=0,next=15+(n%17),turn=23
      const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
      for(let h=1;h<p.length;h++){
        const [x,z]=p[h-1],[u,v]=p[h],d=hypot(u-x,v-z)
        if(!d)continue
        const a=Math.atan2(v-z,u-x),dx=(u-x)/d,dz=(v-z)/d
        if(pocket)for(;turn<=station+d&&turn<e.length_m-24;turn+=63){
          const t=turn-station
          arrow(x+t*dx,z+t*dz,a)
          arrow(x+(t+9.86)*dx,z+(t+9.86)*dz,a+PI)
        }
        for(;next<=station+d&&next<e.length_m-11;next+=14+rand()*15){
          const t=next-station,U=x+t*dx,V=z+t*dz
          const side=rand()>.5?1:-1,r=rand()
          const spin=rand(),k=rand(),j=rand()
          if(U<X-8||U>X+S+8||V<Z-8||V>Z+S+8)continue
          c.save();c.translate(U,V);c.rotate(a)
          if(urban&&r<.29){
            // Inlet grate recessed into one gutter.
            const f=(w-.52)*side
            rect(-.49,f-.25,.98,.5,'#373734')
            for(let i=0;i<7;i++)rect(-.387+i*.119,f-.216,.049,.413,'#79776e')
          }else if(urban&&r<.42){
            c.translate(0,side*(2+spin));c.rotate(k*2)
            for(const [radius,col] of [[.435,'#48494b'],[.367,'#80817e'],[.315,'#464746']]){
              c.beginPath();c.arc(0,0,radius,0,2*PI);c.fillStyle=col;c.fill()
            }
            for(let a=-.19;a<.2;a+=.125)rect(-.195,a,.39,.037,'#747275')
          }else if(r<.72){
            // Subtle repaired panels, tar joins and road-edge oil staining.
            c.rotate((spin-.5)*.139)
            const o=side*(2.04+j*.76)
            rect(-1.48,o-1,1.85+k*3.1,1.86,'rgba(28,27,28,.135)')
            rect(-1.413,o-.93,1.72+k*3.1,1.7,'rgba(115,111,102,.175)')
          }else{
            c.beginPath();c.moveTo(0,side*(w-.6))
            for(let i=0;i<11;i++)c.lineTo((j-.5)*i*.25+.162*sin(i*37*k),side*(w-.66-i*.46))
            c.strokeStyle='rgba(31,28,29,.44)';c.lineWidth=.082;c.stroke()
          }
          c.restore()
        }
        station+=d
      }
    }
    c.restore()
  }
}
