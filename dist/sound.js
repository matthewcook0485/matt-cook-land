// Original procedural sound design. All sources pass through master gain and compressor.
const clamp=x=>Math.max(0,Math.min(1,x))
export function makeAudio(){
 let ctx,master,out,noise,voices,muted=false,step=0,chirp=1.5,left=false,clock=0,level=.76,analyser
 function voice(type,freq,q=1){
   const src=type==='noise'?ctx.createBufferSource():ctx.createOscillator()
   const filter=ctx.createBiquadFilter(),vol=ctx.createGain(),pan=ctx.createStereoPanner?.()||ctx.createGain()
   vol.gain.value=0
   if(type==='noise'){src.buffer=noise;src.loop=true;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q}
   else {src.type=type;src.frequency.value=freq;filter.frequency.value=5200}
   src.connect(filter).connect(vol).connect(pan).connect(master);src.start(0,type==='noise'?Math.random()*2:0)
   return (gain,p=0,f,h=.14)=>{
     const t=ctx.currentTime
     vol.gain.setTargetAtTime(gain,t,h);pan.pan?.setTargetAtTime(Math.max(-1,Math.min(1,p)),t,h)
     if(f)(type==='noise'?filter:src).frequency.setTargetAtTime(f,t,.053)
   }
 }
 function start(){
   try{
     if(!ctx){
       ctx=new (window.AudioContext||window.webkitAudioContext)()
       master=ctx.createGain();master.gain.value=0
       const limiter=ctx.createDynamicsCompressor()
       limiter.threshold.value=-17;limiter.ratio.value=5;limiter.attack.value=.006;limiter.release.value=.23
       analyser=ctx.createAnalyser();analyser.fftSize=512;out=new Float32Array(512)
       master.connect(limiter).connect(analyser).connect(ctx.destination)
       noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);const n=noise.getChannelData(0)
       for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1
       voices=[voice('noise',465,.52),voice('noise',173,.8),voice('sine',59),voice('noise',3870,.49),
           voice('noise',1950,.43),voice('triangle',88),voice('sine',210),voice('noise',620,.48),voice('noise',1410,.67),voice('sine',91),
           voice('noise',605,.57),voice('triangle',89),voice('sine',175)]
       volume(level)
     }
     if(ctx.state!=='running')ctx.resume().catch(()=>{})
   }catch(e){console.warn('Audio unavailable',e)}
 }
 function volume(v){level=v; if(master)master.gain.setTargetAtTime(muted||document.hidden?0:v,ctx.currentTime,.027)}
 document.addEventListener('visibilitychange',()=>{if(ctx){volume(level); if(document.hidden)ctx.suspend().catch(()=>{});else if(!muted)ctx.resume().catch(()=>{})}})
 function hit(type,hz,to,amplitude,duration,delay=0,p=0,attack=.006){
    if(!ctx||muted||ctx.state!=='running')return
    const t=ctx.currentTime+delay,g=ctx.createGain(),pan=ctx.createStereoPanner?.()||ctx.createGain()
    const s=type==='noise'?ctx.createBufferSource():ctx.createOscillator(),filter=ctx.createBiquadFilter()
    let param
    if(type==='noise'){s.buffer=noise;filter.type='bandpass';filter.Q.value=.9;param=filter.frequency}
    else{s.type=type;param=s.frequency;filter.frequency.value=6300}
    param.setValueAtTime(hz,t);param.exponentialRampToValueAtTime(to,t+duration)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amplitude,t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+duration)
    if(pan.pan)pan.pan.value=p
    s.connect(filter).connect(g).connect(pan).connect(master);s.start(t,type==='noise'?Math.random()*2:0);s.stop(t+duration+.025)
 }
 function bell(f=660,p=0,delay=0){
   for(const [o,a,d] of [[1,.082,2.35],[2.01,.035,1.62],[2.71,.018,.67],[4.08,.016,.31]])hit('sine',f*o,f*o*.997,a,d,delay,p)
 }
 function action(id,p=0){
   if(id==='drive'||id==='exit'){
      hit('noise',980,145,.34,.21,.03,p);hit('sine',136,51,.19,.2,.06,p)
      if(id==='drive'){hit('sine',395,396,.043,.28,.17);hit('sine',594,596,.039,.51,.29)}
   }else if(id==='P01'){
      for(const [i,f] of [659.26,523.25,587.33,392,392,587.33,659.26,523.25].entries())bell(f,p,.405*i+(i>3?.41:0))
   }else if(id==='P05'){
      for(let f of [294,370,441])for(let d of [0,1.45])hit('triangle',f*.97,f,.046,1.7,d,p,.17)
   }else if(id==='P12'){
      for(let i=0;i<5;i++)hit('sine',660*Math.pow(1.5,i%3),330,.048,1,i*.24,p)
   }else if(['D01','D05','D06','D07','D08'].includes(id)){
      for(const d of [0,.13,.26,.39,.52,.65,.78]){
        hit('triangle',822,817,.024,.23,d,p);hit('sine',1674,1640,.021,.46,d,p)
      }
   }else if(id==='D02'||id==='D09'||id==='D12'){
      for(const [i,f] of [293.66,392,493.88,587.33,493.88,587.33].entries()){
        hit('triangle',f*.991,f,.061,i===5?.79:.24,.183*i,p)
        hit('sine',f*2.005,f*2,.018,i===5?.78:.22,.183*i,p)
      }
   }else if(id==='P09'||id==='P08'||id==='P19'||id==='D11'||id==='D16'){
      for(let i=0;i<6;i++)bird(p*(i%2?1:-1),i*.48,.044)
   }else {bell(527,p);bell(790,p,.31)}
 }
 function bird(p,d,a){let f=2000+Math.random()*900;hit('sine',f,f*1.46,a,.176,d,p,.045);hit('sine',f*1.35,f*.8,a*.72,.22,d+.13,p,.024)}
 function update(dt,x,z,yaw,drive,speed,surface,water,orbit,vehicle=null){
   if(!voices||muted||ctx.state!=='running')return
   indoors=''
   clock+=dt;const s=Math.abs(speed),near=(X,Z,r)=>clamp(1-Math.hypot(X-x,Z-z)/r)
   const pan=(X,Z)=>((X-x)*Math.cos(yaw)-(Z-z)*Math.sin(yaw))/Math.max(1,Math.hypot(X-x,Z-z))
   const city=near(0,0,1200),lake=near(4350,1880,950),park=Math.max(near(1,-8,100),near(-830,1820,360),near(-835,-610,290)),leaves=near(1.5,-8,57)
   const wave=.5+.5*Math.sin(.32*clock),v=clamp(s/30),air=orbit?.06:1
   voices[0](((water?.16:.052)+.04*wave+.04*park)*air,-.35,(water?710:395)+150*wave)
   voices[1]((.048+.145*city*(1-.5*park))*air,Math.sin(clock*.18),165+70*Math.cos(clock*.52))
   voices[2](orbit?.05:.015+.004*wave,-.1)
   voices[3]((water?.189+.037*wave:leaves*(.027+.024*wave))*air,water?.16:pan(1.5,-8),water?2300+500*wave:3370+300*wave)
   voices[4](lake*(.042+.11*wave)*air,pan(4400,1920),1140+780*wave)
   voices[5](drive?.032+.048*v:0,-.12,55+154*v)
   voices[6](drive?.008+.009*v:0,.19,123+390*v)
   voices[7](drive?v*(surface==='grass'?.33:.206):0,.06,460+550*v)
   voices[8](drive?v*v*.16:0,.25,1220+510*wave)
   voices[9](orbit?.029:.006,.33,91+.52*wave)
   // Nearest moving vehicle: tire hiss, low engine fundamental and a quiet
   // second harmonic. Closest approach sets stereo pan and radial speed.
   if(vehicle&&!orbit){
     const {x:u,z:w,sin:dx,cos:dz,speed:q,type}=vehicle
     const range=Math.max(2,Math.hypot(u-x,w-z))
     const front=((x-u)*dx+(z-w)*dz)/range
     const doppler=343/(343-q*front)
     const rpm=(type>1?49:64)+2.5*q
     const atten=clamp(1-range/65)/(1+.008*range*range)*(drive?.66:1),stereo=pan(u,w)
     voices[10](.29*atten*clamp(q/12),stereo,(408+24*q)*doppler,.085)
     voices[11](.032*atten,stereo,rpm*doppler,.075)
     voices[12](.009*atten,stereo,2.03*rpm*doppler,.075)
   }else for(let i=10;i<=12;i++)voices[i](0)
   if((chirp-=dt)<0){chirp=2.6+Math.random()*6;if(!orbit&&!drive&&!water){let p=Math.random()*1.7-.85;bird(p,0,.006+.023*park+.014*lake);bird(p,.39,.006+.012*park)}}
   if(drive||s<.14||orbit){step=0;return}
   step+=dt*s
   if(step>.78+.137*Math.max(0,s-2)){
     step=0;left=!left;const p=left?-.24:.24, grass=surface==='grass',f=.87+.24*Math.random()
     hit('sine',grass?115:152,54,.085+.011*s,.18,0,p)
     hit('noise',(grass?1750:710)*f,220,grass?.115:.265,.19,0,p)
     hit('noise',(grass?4120:2250)*f,890,grass?.125:.078,.24,.061,p,.013)
   }
 }
 function read(){if(!analyser)return 'Tap to start'
   analyser.getFloatTimeDomainData(out);const rms=Math.sqrt(out.reduce((s,k)=>s+k*k,0)/out.length)
   return muted?'Muted':ctx.state+' '+(rms>0?Math.round(20*Math.log10(rms))+' dBFS':'quiet')}
 // Short early reflections distinguish a reading room from the sanctuary.
 let indoors='',shoes=0,indoorTime=0
 function room(dt,slug,speed,film){
    if(!voices||muted||ctx.state!=='running')return
    if(indoors!==slug){for(const v of voices)v(0,0,undefined,.055);indoors=slug;shoes=0;indoorTime=0}
    indoorTime+=dt
    const depot=slug==='depot',theatre=slug==='majestic',cup=slug==='cup'
    voices[0](cup?.026:.011,-.4,180+7*Math.sin(indoorTime))
    voices[1](theatre?.018:depot?.025:.015,.6,119+5*Math.sin(.4*indoorTime))
    voices[2](cup?.009:theatre?.006:.004,-.1,60)
    voices[7](film?.043*(1+.34*Math.sin(indoorTime*47)):0,0,830,.05)
    voices[9](film?.013:0,0,95.15)
    shoes+=dt*speed
    if(shoes>.717){
      shoes%=.717;left=!left
      const p=left?.22:-.22,hard=depot||cup||slug==='harvester'
      hit('sine',hard?196:139,48,.073,.147,0,p)
      hit('noise',hard?1170:632,236,hard?.149:.086,.144,.007,p)
      hit('noise',hard?2272:1040,566,.051,.166,.054,-p)
      if(!theatre)hit('noise',745,210,.037,.233,.088,-p)
    }
 }
 function organKey(i){
    const f=261.625565*2**(i/12),p=.036*(i-6)
    for(const [o,g] of [[.5,.027],[1,.084],[2.003,.024],[3,.013],[4.01,.009]]){
      hit('sine',f*o,f*o,g,2.9,0,p,.066)
      hit('sine',f*o*.998,f*o*.998,g*.43,3.35,.062,-p,.082)
    }
    hit('noise',f*5,f*3,.009,.149,0,p)
 }
 function indoorAction(id){
   if(id==='enter'){
     hit('noise',1500,670,.121,.108)
     hit('triangle',112,86,.034,.38,.05);hit('noise',320,72,.19,.258,.21)
     hit('sine',132,62,.116,.138,.26)
   }else if(id==='projector'){
     for(let i=0;i<9;i++)hit('noise',1640,640,.085,.051,i*.051)
   }else if(id==='cups'){
     for(const [i,f] of [1130,1822,1224].entries()){hit('sine',f,f*.994,.044,.454,i*.137,.15*i);hit('noise',3448,1722,.065,.096,.132*i)}
     hit('noise',540,834,.126,1.07,.42,-.23,.186)
   }else if(id==='pages'){
     for(let i=0;i<4;i++)hit('noise',1800+Math.random()*800,712,.075,.34,i*.113,i%2?.29:-.26,.065)
   }else if(id==='keys'||id==='clock'){
     for(let i=0;i<5;i++){const t=i*(id==='clock'?.47:.118);hit('noise',2410,625,.118,.057,t);hit('sine',740+i%2*217,540,.016,.09,t)}
   }else if(id==='piano'||id==='organ'){
     const organ=id==='organ'
     for(const [i,f] of [130.813,195.998,261.626,329.628,392,523.25].entries()){
       const t=organ?i*.056:i*.157
       for(const [m,v] of [[1,.031],[2,.012],[3,.006],[4,.004]]){
         hit('sine',f*m,f*m,v,organ?4:2,t,i/7-.38,organ?.274:.012)
         hit('sine',f*m*1.003,f*m*.999,v*.42,organ?4.3:1.7,t+.089,.39-i/7,.045)
       }
     }
   }else if(id==='whistle')action('P05')
   else if(id==='bell'){bell(660,.09);bell(1321,-.08,.026)}
   else bell(784,0)
 }
 return {start,volume,update,action,read,indoorAction,organKey,room,get muted(){return muted},toggle(){start();muted=!muted;volume(level);return muted}}
}
