// Centroid classification for comparison, not a parcel or zoning decision.
// The city polygon has separate components and interior rings.
export function within(city,x,z){
 for(const rings of city){
   let inside=false
   for(const p of rings)for(let j=p.length-1,i=0;i<p.length;j=i++){
     const [a,b]=p[j],[u,v]=p[i]
     if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))inside=!inside
   }
   if(inside)return true
 }
 return false
}
export function center(row){
 let x=0,z=0,area=0
 for(let j=row.length-2,i=2;i<row.length;j=i,i+=2){
   const det=row[j]*row[i+1]-row[i]*row[j+1]
   area+=det
   x+=(row[i]+row[j])*det;z+=(row[i+1]+row[j+1])*det
 }
 return area?[x/(300*area),z/(300*area)]:[row[2]/100,row[3]/100]
}
