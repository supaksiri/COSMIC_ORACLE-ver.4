'use strict';
const OracleAudio=(()=>{
  const Audio=window.AudioContext||window.webkitAudioContext;
  const chords=[[48,55,58,62],[44,51,55,60],[51,58,62,67],[46,53,57,60]];
  const cues={
    pick:[[74,0,.21,.10],[81,.052,.34,.075]],
    enter:[[50,0,.6,.15],[62,.11,.72,.12],[69,.23,.82,.075]],
    weave:[[50,0,.78,.16],[57,.13,.7,.13],[62,.26,.8,.12],[65,.4,.84,.10],[69,.56,.85,.11],[74,.72,.95,.086]],
    flip:[[45,0,.65,.13],[69,.10,.68,.13],[72,.19,.73,.11],[76,.30,.82,.10],[81,.42,.94,.095]],
    transform:[[62,0,.64,.11],[65,.15,.68,.09],[69,.31,.72,.12],[72,.45,.87,.095]],
    reward:[[50,0,1,.14],[62,.12,1,.13],[69,.23,1.10,.15],[74,.39,1.16,.12],[77,.53,1.25,.094],[81,.72,1.3,.08]]
  };
  let context,master,music,fx,compressor,dust,timer=0,index=0,nextAt=0,enabled=false;
  let mode='home',request=0;
  const freq=midi=>440*2**((midi-69)/12);
  function setup(){
    context=new Audio();
    master=context.createGain();
    music=context.createGain();
    fx=context.createGain();
    compressor=context.createDynamicsCompressor();
    master.gain.value=0;music.gain.value=.14;fx.gain.value=.34;
    compressor.threshold.value=-18;compressor.ratio.value=4;
    music.connect(master);fx.connect(master);master.connect(compressor);compressor.connect(context.destination);
    dust=context.createBuffer(1,Math.ceil(context.sampleRate*1.25),context.sampleRate);
    const samples=dust.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=(Math.random()-.5)*2;
  }
  function voice(note,at,duration,volume,output,type='sine',attack=.024){
    const osc=context.createOscillator();
    const envelope=context.createGain();
    osc.type=type;osc.frequency.value=freq(note);
    envelope.gain.setValueAtTime(.0001,at);
    envelope.gain.exponentialRampToValueAtTime(volume,at+attack);
    envelope.gain.exponentialRampToValueAtTime(.0001,at+duration);
    osc.connect(envelope);envelope.connect(output);
    osc.start(at);osc.stop(at+duration+.025);
  }
  function musicBar(at){
    const chord=chords[index++%chords.length];
    chord.forEach((note,i)=>voice(note,at+i*.14,4.25,i===0?.16:.075,music,'sine',1.1));
    [1,3,2,3,0,2].forEach((key,i)=>voice(chord[key]+12,at+.34+i*.56,1.65,.063,music,'triangle',.04));
  }
  function schedule(){
    if(!enabled||!context||context.state!=='running'||document.hidden)return;
    const now=context.currentTime;
    if(nextAt<now)nextAt=now+.055;
    while(nextAt<now+.30){musicBar(nextAt);nextAt+=4.05;}
  }
  function startSchedule(){
    if(timer)return;
    schedule();
    timer=setInterval(schedule,150);
  }
  function stopSchedule(){
    clearInterval(timer);timer=0;
  }
  function level(node,value,time=.24){
    const at=context.currentTime;
    node.gain.cancelScheduledValues(at);
    node.gain.setTargetAtTime(value,at,time);
  }
  function scene(next){
    mode=next;
    if(!context)return;
    level(music,['weave','tarot','transform'].includes(mode)?.22:mode==='read'?.105:.15);
  }
  function sweep(at,duration,from,to) {
    const source=context.createBufferSource();
    const filter=context.createBiquadFilter();
    const envelope=context.createGain();
    source.buffer=dust;
    filter.type='bandpass';filter.Q.value=.77;
    filter.frequency.setValueAtTime(from,at);
    filter.frequency.exponentialRampToValueAtTime(to,at+duration);
    envelope.gain.setValueAtTime(.0001,at);
    envelope.gain.exponentialRampToValueAtTime(.20,at+duration*.35);
    envelope.gain.exponentialRampToValueAtTime(.0001,at+duration);
    source.connect(filter);filter.connect(envelope);envelope.connect(fx);
    source.start(at);source.stop(at+duration);
  }
  function play(name='flip'){
    if(!enabled||context.state!=='running'||document.hidden)return;
    const start=context.currentTime+.012;
    if(name==='flip')sweep(start,.48,550,4400);
    if(name==='reward')sweep(start,.79,3400,420);
    if(name==='weave'||name==='transform')sweep(start,.92,350,2400);
    for(const [note,offset,duration,volume] of cues[name]||cues.pick){
      const time=start+offset;
      voice(note,time,duration,volume,fx,'sine');
      if(duration>.55)voice(note+12,time,.29,volume*.21,fx,'triangle');
    }
  }
  async function setEnabled(value){
    const id=++request;
    enabled=false;
    if(!value){
      stopSchedule();
      if(context)level(master,0,.028);
      return false;
    }
    if(!Audio)return false;
    try{
      if(!context)setup();
      await context.resume();
      if(id!==request)return enabled;
      enabled=context.state==='running';
      if(enabled){
        scene(mode);
        level(master,document.hidden?0:.90,.12);
        if(!document.hidden)startSchedule();
      }
      return enabled;
    }catch{return false;}
  }
  document.addEventListener('visibilitychange',()=>{
    if(!context||!enabled)return;
    level(master,document.hidden?0:.90,.065);
    if(document.hidden)stopSchedule();else startSchedule();
  });
  return {setEnabled,scene,play,get enabled(){return enabled;}};
})();
