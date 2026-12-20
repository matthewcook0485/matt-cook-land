export function roofTriangles(p) {
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const vertices=p.slice(), result=[];
  while(vertices.length>2){
    const n=vertices.length;
    let i=0;
    for(;i<n;i++){
      const a=vertices[(i+n-1)%n], b=vertices[i], c=vertices[(i+1)%n];
      if(Math.abs(cross(a,b,c))<1e-8){vertices.splice(i,1);break}
      if(cross(a,b,c)<0)continue;
      if(vertices.some(v=>v!==a&&v!==b&&v!==c&&cross(a,b,v)>=0&&cross(b,c,v)>=0&&cross(c,a,v)>=0))continue;
      result.push([a,b,c]);
      vertices.splice(i,1);
      break;
    }
    if(i===n)break;
  }
  return result;
}
