// Construction is deferred until the approach. Collision dictionaries for the
// dedicated shells are created in the same synchronous pass before a jump.
export function localScenery(scene,terrain,low,fast,specs){
 const places=specs.map(([factory,x1,z1,x2,z2,reach])=>({factory,x1,z1,x2,z2,reach,run:null}))
 function gap(p,x,z){
   return Math.max(p.x1-x,x-p.x2,p.z1-z,z-p.z2,0)
 }
 function get(p){
   if(!p.run)p.run=p.factory(scene,terrain,low)
   return p.run
 }
 function prepare(x,z,radius=90){
   for(const p of places)if(!p.run&&gap(p,x,z)<=radius)get(p)
 }
 function update(x,z){
   for(const p of places){
     const d=gap(p,x,z),reach=fast?Math.min(p.reach,194):low?Math.min(p.reach,298):p.reach
     if(!p.run&&d<=reach)get(p)
     if(!p.run)continue
     if(p.was||d<reach+50)p.run(x,z)
     p.was=d<reach+50
   }
 }
 function blocked(x,z,r){
   for(const p of places)if(p.run?.blocked&&gap(p,x,z)<=r+6&&p.run.blocked(x,z,r))return true
   return false
 }
 return {update,prepare,blocked}
}
