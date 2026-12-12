const {chromium}=require("playwright-core"),fs=require("node:fs");
async function start(mode,w,h){
 let browser=await chromium.launch({channel:"chrome",headless:true,args:['--enable-gpu','--use-angle=d3d11','--disable-gpu-shader-disk-cache','--disable-background-networking','--disable-renderer-backgrounding','--disable-background-timer-throttling','--enable-unsafe-swiftshader']});
 let page=await browser.newPage({viewport:{width:w,height:h}});
 page.on('pageerror',e=>console.error(e));
 page.on('console',m=>{if(m.type()==='error'||m.type()==='log')console.error(m.text().slice(0,1780))});
 try{
  for(let f of ['three.min','robe','ears','face','hair','room','village','voice','timing','threshold','showers','lens','stage']){
    if(!fs.existsSync(f+'.js')||mode==='solo'&&['village','timing','room'].includes(f)) continue;
    await page.addScriptTag({path:f+'.js'})
  }
  await page.evaluate(async b=>{const m=new Image();m.src="data:image/png;base64,"+b;await m.decode();window.albedo=m},fs.readFileSync("heads.png").toString("base64"));
  await page.evaluate(([W,H,M])=>{window.ctx=buildStage(W,H,M)},[w,h,mode])
  return {browser,page}
 }catch(err){await browser.close();throw err}
}
async function proof(){
 let [mode='solo',name='proof',W='560',...shots]=process.argv.slice(2);let w=+W,h=Math.round(w*9/16);
 let {browser,page}=await start(mode,w,h);
 try{
 let result=await page.evaluate(([w,h,shots])=>{
   let a=document.createElement('canvas'),c=a.getContext('2d'),cols=shots.length>=5?3:shots.length>=2?2:1;
   a.width=w*cols;a.height=h*Math.ceil(shots.length/cols);
   for(let [i,x] of shots.entries()){
    let b=ctx.at(+x);c.drawImage(b,i%cols*w,Math.floor(i/cols)*h);
   }
   console.log(JSON.stringify(ctx.renderer.info.render));
   return a.toDataURL('image/jpeg',.96).split(',')[1]
 },[w,h,shots]);
 fs.writeFileSync(name+'.jpg',Buffer.from(result,"base64"))
 }finally{await browser.close()}
}
module.exports={start};if(require.main===module)proof().catch(e=>{console.error(e);process.exitCode=1});
