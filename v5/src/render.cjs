// node render.cjs [destination.mp4] [render width] [frame count]
// Requirements: FFmpeg (libass, x264), Chrome and playwright-core.
const fs=require("node:fs"),path=require("node:path"),{once}=require("node:events");
const {spawn}=require("node:child_process"),{start}=require("./proof.cjs");
process.chdir(__dirname);
const output=path.resolve(process.argv[2]||"Dem-Mua.mp4");
const W=Number(process.argv[3]||2560),H=W*9/16,N=Math.min(986,Number(process.argv[4]||986));
if(W%16||W<640||N<1)throw Error("Check dimensions and length.");
const ff=process.env.FFMPEG||"ffmpeg";
const vf=[
 "scale=1920:1080:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709",
 "setsar=1","format=yuv420p",
 "subtitles=loi.srt:force_style='FontName=Arial,FontSize=15.5,PrimaryColour=&H00FFFFFF,OutlineColour=&H00140705,Bold=1,Outline=1.1,Shadow=0.35,MarginV=13'",
 "fade=t=in:d=0.22","fade=t=out:st=40.72:d=0.35"
].join(",");
async function main(){
 if(!fs.existsSync('audio.m4a')||!fs.existsSync('loi.srt'))throw Error("Missing audio or subtitles.");
 const {page,browser}=await start('film',W,H);
 let p,ended=false;
 try{
  let failed='';
  page.on("pageerror",e=>{failed=String(e)});
  page.on('console',m=>{if(m.type()==='error')failed=m.text().slice(0,512)});
  const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','24','-c:v','mjpeg','-i','pipe:0',
    '-i','audio.m4a','-map','0:v:0','-map','1:a:0','-filter_threads','3','-vf',vf,
    '-c:v','libx264','-threads','4','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-g','48',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','copy',
    '-metadata:s:a:0','language=zho','-metadata','title=Cổ Chân Nhân | Đêm mưa','-movflags','+faststart','-t',String(N/24),output];
  p=spawn(ff,args,{stdio:['pipe','ignore','inherit'],windowsHide:true});
  const result=new Promise(resolve=>{p.once("error",e=>{failed=String(e);resolve(-2)});p.once("close",code=>{ended=true;resolve(code)})});
  p.stdin.on("error",e=>{failed=String(e)});
  const then=Date.now();
  for(let i=0;i<N;i+=3){
   if(failed||ended)throw Error(failed||'encoder closed early');
   const batch=await page.evaluate(([first,limit])=>{
    let frames=[];
    for(let j=first;j<Math.min(first+3,limit);j++){
     const canvas=ctx.at(j);
     if(ctx.renderer.getContext().isContextLost())throw Error("WebGL context lost");
     frames.push(canvas.toDataURL('image/jpeg',.969).split(',')[1]);
    }
    return frames;
   },[i,N]);
   for(const data of batch){
    const packet=Buffer.from(data,'base64');
    if(packet.length<5000)throw Error("Empty frame at "+i);
    if(!p.stdin.write(packet)){
     await new Promise((resolve,reject)=>{const done=()=>{p.stdin.off('drain',ok);p.stdin.off('close',bad)};
     function ok(){done();resolve()}function bad(){done();reject(Error('Video pipe closed'))}
     p.stdin.once('drain',ok);p.stdin.once('close',bad)});
    }
   }
   if(i%48===0||i+3>=N)console.log(Math.min(N,i+3)+' / '+N+' in '+((Date.now()-then)*.001).toFixed(1)+'s');
  }
  p.stdin.end();const code=await result;if(code!==0||failed)throw Error(failed||'FFmpeg returned '+code);
  console.log(output,fs.statSync(output).size);
 }finally{if(p&&!ended)p.stdin.destroy();await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});

