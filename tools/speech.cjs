'use strict';
const {spawnSync}=require('node:child_process');
const {resolve}=require('node:path');
const {statSync}=require('node:fs');

// One time-aligned dialogue stem. 12 kHz gives exactly 500 samples per 24 fps frame.
function analyze(ffmpeg,audioFile,frames){
  if(!Number.isSafeInteger(frames)||frames<0)throw new RangeError('Expected a non-negative frame count');
  if(!frames)return {env:[],round:[],kin:[]};
  const exe=resolve(ffmpeg),input=resolve(audioFile);
  for(const file of [exe,input])if(!statSync(file).isFile())throw Error('Expected a local file: '+file);
  const result=spawnSync(exe,[
    '-nostdin','-hide_banner','-loglevel','error','-protocol_whitelist','file','-i',input,
    '-map','0:a:0','-t',String(frames/24),'-ac','1','-ar','12000','-f','s16le','pipe:1'
  ],{windowsHide:true,maxBuffer:Math.max(1048576,frames*1000+65536)});
  if(result.error)throw result.error;
  const pcm=result.stdout;
  if(result.status!==0||!pcm?.length)throw Error('FFmpeg: '+(result.stderr?.toString().trim()||'no audio decoded'));

  const level=[],shape=[],clamp=x=>Math.max(0,Math.min(1,x));
  for(let f=0;f<frames;f++){
    const first=f*1000,end=Math.min(first+1000,pcm.length);
    let power=0,bass=0,bright=0,dc=0,lo=0,mid=0;
    for(let k=first;k+1<end;k+=2){
      const sample=pcm.readInt16LE(k)/32768;
      dc+=.035*(sample-dc);
      const x=sample-dc;
      lo+=.25*(x-lo);
      mid+=.63*(x-mid);
      power+=x*x;
      bass+=lo*lo;
      bright+=(x-mid)**2;
    }
    level.push(Math.sqrt(power/500));
    // Rounded vowels tend to concentrate energy at lower frequencies.
    shape.push(power?clamp((bass-1.8*bright)/power*1.85-.69):0);
  }
  const active=level.filter(x=>x>.001).sort((a,b)=>a-b);
  const ref=active[Math.floor(.92*active.length)]||.001;
  const gate=Math.max(.001,ref*.024);
  const open=level.map(x=>clamp((x-gate)/(ref-gate||1))**.68);
  const lip=shape.map((v,i)=>v*open[i]);
  function smooth(values,weights){
    const side=weights.length>>1,sum=weights.reduce((a,b)=>a+b,0);
    return values.map((_,i)=>{
      if(!open[i])return 0; // Do not carry motion into silence or beyond the stem.
      const x=weights.reduce((a,w,j)=>a+w*(values[i+j-side]||0),0);
      return Math.round(1000*clamp(x/sum))/1000;
    });
  }
  return {env:smooth(open,[1,5,1]),round:smooth(lip,[1,3,1]),kin:smooth(open,[1,2,3,2,1])};
}
module.exports={analyze};
