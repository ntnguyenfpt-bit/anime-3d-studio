'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {compile,ff,exec}=require('./project.cjs');

async function onStage(pack,w,fn){
 const {chromium}=require('playwright-core');
 const b=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--use-angle=d3d11','--disable-gpu-shader-disk-cache','--disable-background-networking','--enable-unsafe-swiftshader']});
 try{
   const p=await b.newPage({offline:true,viewport:{width:w,height:w*9/16}});
   let problem;
   p.on('pageerror',e=>problem=e.message);
   p.on('console',m=>{if(m.type()==='error')problem=m.text().slice(0,1024)});
   await p.goto(pathToFileURL(pack.html).href+'#render/'+w);
   await p.waitForFunction(()=>window.review||window.failure,null,{timeout:25000});
   const err=await p.evaluate(()=>window.failure);if(err)throw Error(err);
   function check(){if(problem)throw Error(problem)}
   check(); await fn(p,check); check();
 }finally{await b.close()}
}
async function proof(id,selection){
 const pack=compile(id),n=pack.shot.frames;
 const frames=selection?.length?selection.map(Number):[0,.16,.33,.49,.59,.61,.72,.85,1].map(v=>Math.round(v*(n-1)));
 if(!frames.every(f=>Number.isInteger(f)&&f>=0&&f<n)||frames.length>36)throw Error('Chọn tối đa 36 khung trong 0..'+(n-1));
 await onStage(pack,768,async p=>{
   const sheets=await p.evaluate(frames=>{
     const rows=(list,cols,render)=>{
       const c=document.createElement('canvas'),g=c.getContext('2d');
       const W=512,H=288;
       c.width=W*cols;c.height=H*Math.ceil(list.length/cols);
       g.fillStyle='#070e19';g.fillRect(0,0,c.width,c.height);g.font='15px monospace';
       list.forEach((q,i)=>{
         const x=i%cols*W,y=Math.floor(i/cols)*H;
         const [canvas,tag]=render(q);
         g.drawImage(canvas,x,y,W,H);g.fillStyle='#071120d9';g.fillRect(x+9,y+9,19+tag.length*9,24);
         g.fillStyle='#f4dbac';g.fillText(tag,x+17,y+26);
       });
       return c.toDataURL('image/jpeg',.96).split(',')[1];
     };
     const acting=rows(frames,Math.min(3,frames.length),f=>[review.draw(f),'f'+f]);
     const poses=['a','b'].flatMap(slot=>[[0],[.81],[1.39],[-.82],[-1.36],[-.66,true]].map(([a,low])=>({slot,a,low})));
     const cast=rows(poses,3,({slot,a,low})=>[review.model(slot,a,low),slot.toUpperCase()+' '+(low?'low':Math.round(a*180/Math.PI)+'°')]);
     return {acting,cast};
   },frames);
   for(const [key,value] of Object.entries(sheets))fs.writeFileSync(path.join(pack.out,key+'.jpg'),Buffer.from(value,'base64'));
 });
 console.log(pack.out+' · view.html, acting.jpg, cast.jpg');
}
async function film(id,draft){
 const pack=compile(id),W=draft?1280:2560,N=pack.shot.frames;
 const name=path.join(pack.out,draft?'draft.mp4':'film.mp4'),executable=ff();
 const sub="subtitles=loi.srt:force_style='FontName=Arial,FontSize=15.5,PrimaryColour=&H00FFFFFF,OutlineColour=&H00140705,Bold=1,Outline=1.1,Shadow=0.35,MarginV=13'";
 const filters=['scale='+(draft?'1280:720':'1920:1080')+':flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709','setsar=1','format=yuv420p'];
 if(pack.cues.length)filters.push(sub);
 const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','24','-c:v','mjpeg','-i','pipe:0'];
 if(pack.mix)args.push('-i',pack.mix,'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','192k','-af','apad','-metadata:s:a:0','language=zho');
 else args.push('-map','0:v:0','-an');
 args.push('-filter_threads','3','-vf',filters.join(','),'-c:v','libx264','-threads','4','-preset','veryfast','-crf',draft?'18':'15','-pix_fmt','yuv420p','-g','48','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-metadata','title='+pack.shot.title,'-movflags','+faststart','-t',String(N/24),name);
 await onStage(pack,W,async(p,check)=>{
   const enc=spawn(executable,args,{cwd:pack.dir,windowsHide:true,stdio:['pipe','ignore','inherit']});
   let broken;
   enc.stdin.on('error',e=>broken=e);
   const done=new Promise(resolve=>{
      enc.once('error',e=>{broken=e;resolve(-1)});
      enc.once('close',code=>{if(code)broken=Error('FFmpeg exit '+code);resolve(code)});
   });
   try{
     for(let i=0;i<N;i+=3){
       check();if(broken)throw broken;
       const batch=await p.evaluate(([i,n])=>Array.from({length:n},(_,k)=>review.draw(i+k).toDataURL('image/jpeg',.969).split(',')[1]),[i,Math.min(N-i,3)]);
       for(const s of batch){
          const data=Buffer.from(s,'base64');if(data.length<1000)throw Error('Khung trống '+i);
          if(broken||enc.stdin.destroyed)throw broken||Error('FFmpeg dừng sớm');
          if(!enc.stdin.write(data))await once(enc.stdin,'drain');
       }
       if(i%96===0||i+3>=N)console.log(Math.min(N,i+3)+' / '+N);
     }
     enc.stdin.end();
     if(await done!==0||broken)throw broken||Error('FFmpeg không hoàn tất');
   }finally{if(!enc.stdin.writableEnded)enc.stdin.destroy()}
 });
 const decoded=exec(executable,['-v','error','-nostats','-xerror','-i',name,'-progress','pipe:1','-f','null','-']);
 const count=Number(Array.from(decoded.matchAll(/^frame=(\d+)/gm)).at(-1)?.[1]);
 if(count!==N)throw Error('Số khung giải mã '+count+' / '+N);
 console.log(name+' · '+count+' khung · 24 fps');
}
module.exports={onStage,proof,film};
