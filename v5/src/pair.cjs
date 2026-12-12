// node pair.cjs [destination.mp4]             1920 x 1080, 24 fps, 16 s, silent
// node pair.cjs pair-sample.mp4 --sample      twenty key frames, 1024 x 576
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process');
const {start}=require('./proof.cjs');
const sample=process.argv.includes('--sample');
const output=path.resolve(process.argv.slice(2).find(a=>a!=='--sample')||(sample?'pair-sample.mp4':'V4-V5.mp4'));
process.chdir(__dirname);
const W=sample?1024:1920,H=W*9/16,FPS=24;
const frames=sample?[0,38,68,95,...[0,26,69,101,102,120,142,143,156,170,199,232,233,253,271,287].map(i=>i+96)]:Array.from({length:384},(_,i)=>i);
const localFF=path.resolve('../ff7/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe');
const ffmpeg=process.env.FFMPEG||(fs.existsSync(localFF)?localFF:'ffmpeg');

// Load just the prior hair. All other assets, including the rain volume,
// come from this project. Each pair uses the same frame of the film clock.
function oldSource(){
  const hair=fs.readFileSync(path.join('v4','hair.js'),'utf8');
  if(hair===fs.readFileSync('hair.js','utf8'))console.warn('The V4 and V5 hair files currently match.');
  const stage=fs.readFileSync('stage.js','utf8')
    .replace('function buildStage(W,H,mode)','function buildStage(W,H,mode,renderer)')
    .replace(/const renderer=new T\.WebGLRenderer\([\s\S]*?document\.body\.replaceChildren\(renderer\.domElement\);/,'');
  if(stage.includes('WebGLRenderer')||!stage.includes('mode,renderer)'))throw Error('Unexpected stage renderer');
  return 'window.priorStage=(()=>{\n'+hair+'\n;\n'+stage+'\nreturn buildStage;})();';
}
function initialize([w,h,fps]){
  const half=w/2,latest=window.ctx;
  const prior=window.priorStage(half,h,'film',latest.renderer);
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d',{alpha:false});
  const {PI,sin,cos,atan2,hypot}=Math;
  const mix=(a,b,x)=>a+(b-a)*x;
  const ease=x=>x*x*(3-2*x);
  const labels=document.createElement('canvas');
  labels.width=w;labels.height=h;
  const ink=labels.getContext('2d');
  ink.scale(w/1920,h/1080);
  for(let k=0;k<2;k++){
    const x=k*960+42;
    ink.fillStyle='rgba(5,10,22,.86)';
    ink.strokeStyle=k?'rgba(251,216,146,.72)':'rgba(171,210,245,.66)';
    ink.lineWidth=1.65;
    ink.beginPath();ink.roundRect(x,41,94,54,8);ink.fill();ink.stroke();
    ink.font='600 29px "Segoe UI",Arial,sans-serif';
    ink.textAlign='center';ink.textBaseline='middle';
    ink.fillStyle=k?'#ffe0a0':'#c9e8ff';
    ink.fillText(k?'V5':'V4',x+47,67);
  }
  ink.fillStyle='rgba(202,221,247,.35)';ink.fillRect(959,0,2,1080);

  function draw(index){
    // 7-149, then 187-331. The break skips the closed screen opening.
    // Start with the same low camera move shown at the end of the V4
    // comparison. Keep the front, shoulder and waist in the two panels.
    const turntable=index<96;
    index-=96;
    const f=turntable?676+index+96:index<143?7+index:187+index-143;
    const t=f/fps, Z=mise(t);
    function frame(hero,azimuth,radius,vertical,aim,span,lead=0){
      const dx=lead*cos(azimuth),dz=-lead*sin(azimuth);
      Z.eye=[hero.x+radius*sin(azimuth)+dx,hero.y+vertical,hero.z+radius*cos(azimuth)+dz];
      Z.target=[hero.x+dx,hero.y+aim,hero.z+dz];
      Z.fov=2*atan2(span*.5,radius)*180/PI;
      Z.focus=hypot(radius,vertical-aim)-.59;
    }
    if(turntable){
      const n=index+96, u=ease(n/95), seed=mise(676/fps).a, q=Z.a;
      const a={...seed,x:q.x,y:q.y,z:q.z,lean:q.lean,breath:q.breath,sway:q.sway,swing:q.swing,wind:q.wind,
        blink:Math.exp(-(((n/24-2.31)/.069)**2)),nod:seed.nod-.119*u+.004*(q.breath-seed.breath),
        roll:seed.roll-.02*sin(n/24*1.8),turn:seed.turn+.135*u,brow:seed.brow-.12*u,
        gx:seed.gx+.1*u,gy:seed.gy+.23*u,vowel:0,round:0};
      Z.a=a;Z.b=null;Z.iris=1.1;
      frame(a,mix(.085,1.13,u),8.85,mix(-.18,-2.84,u),mix(-1.19,-1.35,u),mix(5.34,5.52,u));
      Z.target[0]-=.09*u;
    }else if(f<109){
      // Hold the first blink, then travel into profile as he opens his eyes.
      const u=ease((f-7)/101);
      frame(Z.a,mix(1.13,.302,u),mix(8.16,9.03,u),mix(.45,.04,u),
        mix(-.58,-.355,u),mix(4.59,3.56,u),mix(.15,.263,u));
    }else if(f<150){
      // Preserve the original reverse angle outside the wet window.
      Z.target=[Z.a.x+.13,Z.target[1],Z.a.z-.02];
    }else if(f<277){
      // Preserve the actor's head turn and the shot's movement. Recenter
      // on his eyes as he turns to address his brother across the room.
      const u=(f-187)/89,turn=ease(Math.min(1,(f-187)/32));
      frame(Z.a,.71-.32*u,7.68,.09+.225*u,mix(-.613,-.404,u),
        mix(4.712,3.645,ease(u)),mix(.16,-.065,turn));
    }else{
      // The younger twin speaks in this entire shot. His original gesture,
      // gaze and dialogue timing play without retiming the animation.
      const u=(f-277)/54;
      frame(Z.b,PI-.64+.152*u,8.1,.91-.27*u,mix(-.594,-.436,u),
        mix(4.41,3.98,u),.105);
    }
    prior.render(t,Z);g.drawImage(prior.renderer.domElement,0,0,half,h);
    latest.render(t,Z);g.drawImage(latest.renderer.domElement,half,0,half,h);
    if(latest.renderer.getContext().isContextLost())throw Error('WebGL context lost');
    g.drawImage(labels,0,0);
    return canvas.toDataURL('image/jpeg',.982).split(',')[1];
  }
  window.drawPair=draw;
}
async function main(){
  if(path.extname(output).toLowerCase()!=='.mp4')throw Error('Expected an MP4 file name');
  const {browser,page}=await start('film',W/2,H);
  let encoder,problem;
  try{
    page.on('pageerror',err=>{problem=err});
    page.on('console',m=>{if(m.type()==='error')problem=Error(m.text().slice(0,400))});
    await page.addScriptTag({content:oldSource()});
    await page.evaluate(initialize,[W,H,FPS]);
    encoder=spawn(ffmpeg,[
      '-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','pipe:0',
      '-an','-filter_threads','2','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,setsar=1,format=yuv420p',
      '-c:v','libx264','-threads','4','-crf','15','-preset','veryfast','-g','48','-colorspace','bt709',
      '-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',output
    ],{stdio:['pipe','ignore','inherit'],windowsHide:true});
    encoder.stdin.on('error',err=>{problem=err});
    const finished=new Promise(resolve=>{
      encoder.once('error',err=>{problem=err;resolve(-1)});
      encoder.once('close',resolve);
    });
    const clock=Date.now();
    for(let i=0;i<frames.length;i+=2){
      if(problem)throw problem;
      const images=await page.evaluate(ids=>ids.map(n=>window.drawPair(n)),frames.slice(i,i+2));
      for(const src of images){
        if(problem)throw problem;
        const image=Buffer.from(src,'base64');
        if(image.length<5000)throw Error('Empty comparison frame');
        await new Promise((resolve,reject)=>encoder.stdin.write(image,err=>err?reject(err):resolve()));
      }
      if((i+2)%24===0||i+2===frames.length)
        console.log((i+2)+' / '+frames.length+' in '+((Date.now()-clock)/1000).toFixed(1)+'s');
    }
    encoder.stdin.end();
    const code=await finished;
    if(problem)throw problem;
    if(code!==0)throw Error('FFmpeg exit '+code);
    console.log(output,fs.statSync(output).size,'bytes');
  }finally{
    if(encoder?.exitCode===null){encoder.stdin.destroy();encoder.kill()}
    await browser.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
