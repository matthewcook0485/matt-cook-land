// Each stop is a fully playable street camera. House views are taken from
// the same survey positions as the map and look toward the front elevation.
export function squareStops(angles){
 const stops=[0,1,2,7,8,15,12,13,14,10,5,11,6,9,97].map(i=>angles[i])
 for(const [name,x,z,angle,pitch] of [
   ['120 W Chestnut',-208.98,77.26,3.135,-.095],
   ['128 W Chestnut',-225.71,77.12,3.135,-.13],
   ['166 W Chestnut',-272.38,80.55,3.15,-.05],
   ['60 N Avenue B',-295.24,45.95,-1.68,-.07],
   ['159 W Locust',-274.28,212.88,-.015,-.072],
   ['135 W Locust (est.)',-231.85,211.98,.019,-.09],
   ['127 W Locust',-216.86,211.56,.02,-.09],
   ['121 W Locust',-200.65,211.11,.02,-.09],
   ['111 W Locust',-185.41,210.53,.03,-.09]
 ])stops.push({name,x,z,angle,pitch,exact:true,id:'walk-'+name})
 return stops
}
export function squareWalk(angles,visit,setMode){
 const $=id=>document.getElementById(id)
 const panel=$('recognize'),reveal=$('revealStop'),stops=squareStops(angles)
 let i=0,answer=false
 function label(){
   reveal.textContent=answer?stops[i].name:'Reveal · '+(i+1)+' / '+stops.length
   reveal.setAttribute('aria-pressed',String(answer))
 }
 function step(n){
   const next=(n+stops.length)%stops.length
   setMode(true)
   if(!visit(stops[next])){if(panel.hidden)setMode(false);return}
   i=next;answer=false;label()
   panel.hidden=false
   const url=new URL(location.href);url.hash='square-'+(i+1)
   try{history.replaceState(null,'',url)}catch{}
 }
 function close(){
   if(panel.hidden)return
   panel.hidden=true;setMode(false)
   if(/^#square(-\d+)?$/.test(location.hash))try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 }
 $('startWalk').onclick=()=>{$('prefs').close();step(0)}
 $('stopNext').onclick=()=>step(i+1)
 $('stopPrevious').onclick=()=>step(i-1)
 $('stopExit').onclick=close
 reveal.onclick=()=>{answer=!answer;label()}
 return {
   close,
   openLink(){
     const match=/^#square(?:-(\d+))?$/.exec(location.hash)
     if(match)step(Math.max(0,Math.min(stops.length-1,Number(match[1]||1)-1)))
   },
   key(k){
     if(panel.hidden)return false
     if(k==='[')step(i-1)
     else if(k===']')step(i+1)
     else if(k==='?')reveal.click()
     else if(k==='escape')close()
     else {if(['j','m','t','b','r','f'].includes(k))close();return false}
     return true
   }
 }
}
