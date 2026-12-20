// Viewing positions on the walkable floor. Aim defaults to the item center.
// Positions are verified by a flood from the public entrance in test-interiors.
export const stops={
 majestic:[[0,5.31,0,0],[-3.06,5.53,.025],[0,18.97,-.19],[-.08,1.94,.08]],
 depot:[[0,3.1,.035],[-6.85,6.13,.29],[-11.91,6.12,.47],[8.57,3.48,.36],[6.15,8.84,-.42]],
 parlin:[[0,4.76,.26],[1.36,8.28,-.53],[-7.84,2.58,.44],[6.89,2.526,.19],[2.27,2.22,.28]],
 cup:[[-2.58,2.34,.14],[-3.13,7.91,.19],[-1.56,6.57,.2],[1.54,6.94,.31],[3.77,6.94,.22]],
 wesley:[[4.23,2.02,.05],[-.688,9.93,.39],[-9.419,17.81,.28],[9.42,18.63,.33],[0,18.19,-.2]],
 harvester:[[-2.48,2.935,.23],[4.42,9.25,0],[-2.33,10.956,.43],[3.98,19.512,.21],[1.08,17.22,-1.32]]
}
export function viewFor(id,plan,n){
 const q=stops[id]?.[n-1],p=plan.spots[n-1]
 if(!q||!p)return null
 const [x,z,pitch,yaw=Math.atan2(p.x-x,p.z-z)]=q
 return [x,z,yaw,pitch]
}
