// Small, cancellable CPU jobs. Collision indexes are always ready. A cell
// keeps its own lifetime token so A → B → A cannot install a stale mesh.
export function frameWork(wake){
 const work=new Set()
 let eyeX=0,eyeZ=0,forwardX=0,forwardZ=1
 return {
   get length(){return work.size},
   focus(x,z,bearing){
     eyeX=x;eyeZ=z;forwardX=Math.sin(bearing);forwardZ=Math.cos(bearing)
   },
   add(x,z,bias,step){
     const task={x,z,bias,step}
     work.add(task);wake?.()
     return ()=>work.delete(task)
   },
   run(ms){
     const end=performance.now()+ms
     let done=0
     while(work.size){
       let job,score=Infinity
       for(const q of work){
         const dx=q.x-eyeX,dz=q.z-eyeZ
         const behind=dx*forwardX+dz*forwardZ<0?22:0
         const n=dx*dx+dz*dz+(behind+q.bias)**2
         if(n<score){score=n;job=q}
       }
       // A partially built cell resumes with its original buffer.
       let partial=false
       try{partial=job.step()===false}
       finally{if(!partial){work.delete(job);done++}}
       if(performance.now()>=end)break
     }
     return done
   }
 }
}
