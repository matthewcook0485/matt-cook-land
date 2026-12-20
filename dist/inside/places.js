// Exterior approach points in the town's local metre grid. Facing inward.
// These are walkable landing positions outside the modeled thresholds.
export const buildings=[
 {id:'majestic',name:'Majestic Theatre',address:'62 N Main St',space:'Cinema 2',color:'#c34446',x:-38.8,z:34.69,angle:-1.573,r:4.9,load:()=>import('./majestic.js')},
 {id:'depot',name:'Historic Depot',address:'50 N Fourth Ave',space:'Ticket hall and council chamber',color:'#237870',x:486.1,z:6.725,angle:Math.PI/2,r:5,load:()=>import('./depot.js')},
 {id:'parlin',name:'Historic Parlin Library',address:'210 E Chestnut St',space:'Period reading rooms',color:'#885b42',x:271.48,z:60.15,angle:Math.PI,r:6.3,load:()=>import('./parlin.js')},
 {id:'cup',name:'Cup of Canton',address:'52 E Elm St',space:'Tea shop',color:'#926993',x:62.43,z:-78.17,angle:3.133,r:4.5,load:()=>import('./cup.js')},
 {id:'wesley',name:'Wesley United Methodist',address:'120 N Avenue A',space:'Sanctuary',color:'#48617b',x:-176.59,z:89.15,angle:0,r:5.2,load:()=>import('./wesley.js')},
 {id:'harvester',name:'Canton Harvester Inn',address:'150 N Main St',space:'Hotel atrium',color:'#977134',x:-55.22,z:172.25,angle:Math.PI,r:6.4,load:()=>import('./harvester.js')}
]
export const doors=[...buildings,{...buildings[4],x:-167.95,z:97.99,spawn:[10.46,3.4,-1.08],angle:-Math.PI/2,r:5.2},{...buildings[1],x:502.5,z:12.12,spawn:[-5.395,9.7,Math.PI],angle:-Math.PI/2,r:4.4},{...buildings[1],x:502.5,z:1.97,spawn:[4.755,9.7,Math.PI],angle:-Math.PI/2,r:4.4}]
export function doorAt(x,z){
 let best,score=Infinity
 for(const door of doors){
   const dx=x-door.x,dz=z-door.z,d=Math.hypot(dx,dz)
   if(d>door.r||d>=score||dx*Math.sin(door.angle)+dz*Math.cos(door.angle)>1.7)continue
   if(Math.abs(dx*Math.cos(door.angle)-dz*Math.sin(door.angle))>3.65)continue
   best=door;score=d
 }
 return best
}
