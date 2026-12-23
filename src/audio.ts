export function soundtrack(){
 let ctx:AudioContext|undefined
 let engine:OscillatorNode,rev:OscillatorNode,motor:GainNode,wind:GainNode,tires:GainNode,passing:GainNode,pan:StereoPannerNode
 const open=()=>{
  if(ctx){void ctx.resume();return}
  const a=ctx=new AudioContext()
  const bus=a.createDynamicsCompressor()
  bus.threshold.value=-22;bus.ratio.value=6;bus.connect(a.destination)
  function gain(){
   const g=a.createGain();g.gain.value=0;g.connect(bus);return g
  }
  motor=gain();wind=gain();tires=gain();passing=gain()
  const filter=a.createBiquadFilter();filter.frequency.value=350;filter.connect(motor)
  engine=a.createOscillator();engine.type='sawtooth';engine.connect(filter);engine.start()
  rev=a.createOscillator();rev.type='triangle';rev.connect(filter);rev.start()
  const noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const source=a.createBufferSource();source.buffer=noise;source.loop=true;source.start()
  function band(freq:number,q:number){
   const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;source.connect(f);return f
  }
  band(420,1).connect(wind);band(1740,12).connect(tires)
  pan=a.createStereoPanner();pan.connect(passing);band(120,.75).connect(pan)
 }
 for(const e of ['keydown','pointerdown'])window.addEventListener(e,open,{once:true})
 document.addEventListener('visibilitychange',()=>{if(ctx)void (document.hidden?ctx.suspend():ctx.resume())})
 return (speed:number,throttle:boolean,drift:boolean,traffic?:number[])=>{
  if(!ctx)return
  const time=ctx.currentTime,gear=Math.max(1,Math.ceil(speed/10)),rpm=800+speed/gear*345+(throttle?620:0)
  engine.frequency.setTargetAtTime(rpm/30,time,.09);rev.frequency.setTargetAtTime(rpm/15.1,time,.11)
  motor.gain.setTargetAtTime(throttle?.105:.036,time,.09)
  wind.gain.setTargetAtTime(.022+speed*.003,time,.18)
  tires.gain.setTargetAtTime(drift&&speed>3?.26:0,time,.04)
  passing.gain.setTargetAtTime(.19*Math.max(0,1-(traffic?.[0]??60)/45),time,.2)
  pan.pan.setTargetAtTime(traffic?.[1]??0,time,.08)
 }
}
