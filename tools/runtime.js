// Self-contained offline dailies viewer and frame server. No network or RAF clock in renders.
(async()=>{
 const D=document, get=id=>D.getElementById(id), max=SHOT.frames-1;
 const out=get('count'), bar=get('seek'), play=get('play'), audio=get('sound');
 const status=get('status'), caption=get('sub'), wrap=get('viewer');
 get('name').textContent=SHOT.title;
 bar.max=max;
 const cache=Object.create(null);
 for(const [name,src] of Object.entries(atlases)){
   const im=new Image(); im.src='data:image/png;base64,'+src; await im.decode();
   cache[name]=im;
 }
 window.parts=actors.map((make,k)=>make(cache[sheets[k]]));
 const mode=location.hash.slice(1).split('/');
 const inRender=mode[0]==='render';
 const width=inRender?Number(mode[1]):1280;
 const ctx=buildStage(width,width*9/16,'film'), canvas=ctx.renderer.domElement;
 canvas.style.width='100%';canvas.style.height='auto';wrap.prepend(canvas);D.body.replaceChildren(wrap);
 const stamp=i=>String(Math.floor(i/1440)).padStart(2,'0')+':'+String(Math.floor(i/24)%60).padStart(2,'0')+' · '+String(i%24).padStart(2,'0');
 function checkState(Z,i){
   if(!Z||Z.eye?.length!==3||Z.target?.length!==3||!(Z.fov>0&&Z.fov<180))throw Error('Máy quay f'+i);
   for(const n of [...Z.eye,...Z.target])if(!Number.isFinite(n))throw Error('Tọa độ máy f'+i);
   for(const slot of ['a','b']){
     const p=Z[slot]; if(!p)continue;
     if(p.corner!==undefined)for(const n of ['skew','tight','press'])p[n]??=0;
     const channel=lips[slot]; if(channel){p.vowel=channel.env[i];p.round=channel.round[i];}
     for(const [k,v] of Object.entries(p))if(typeof v==='number'&&!Number.isFinite(v))throw Error(slot+'.'+k+' f'+i);
   }
   return Z;
 }
 let frame=0,active=false,epoch=0,ticket=0;
 function draw(i){
   if(!Number.isInteger(i)||i<0||i>max)throw Error('Khung '+i);
   frame=i;
   ctx.render(i/24,checkState(mise(i/24),i));
   if(ctx.renderer.getContext().isContextLost())throw Error('Mất WebGL');
   if(!inRender){
     bar.value=String(i); out.textContent=stamp(i)+' / '+stamp(max)+'     f'+i;
     caption.textContent=cues.filter(c=>c.start<=i/24&&i/24<c.end).map(c=>c.text).join('\n');
   }
   return canvas;
 }
 function model(slot,angle,low=false){
   const state={yaw:angle*.52,turn:angle*.48,wind:.32,breath:.2,gx:.02,gy:.08};
   const z=low?{eye:[0,-2.78,8.88],target:[0,-1.267,0],fov:31.6,focus:8.38}
     :{eye:[0,.16,7.88],target:[0,-.26,0],fov:25.4,focus:7.22};
   ctx.render(1.31,{a:null,b:null,door:1,wind:.32,...z,[slot]:state});
   return canvas;
 }
 function stop(){cancelAnimationFrame(ticket);active=false;audio.pause();play.textContent='Phát'}
 function tick(now){
   if(!active)return;
   const t=audio.hasAttribute('src')&&!audio.ended?audio.currentTime:(now-epoch)/1000;
   const i=Math.max(0,Math.floor(t*24));
   if(i>max){draw(max);stop();return}
   if(i!==frame)draw(i);
   ticket=requestAnimationFrame(tick);
 }
 play.onclick=async()=>{
   if(active){stop();return}
   if(frame>=max)draw(0);
   if(audio.hasAttribute('src')){
      audio.currentTime=frame/24;
      await audio.play();
   }
   epoch=performance.now()-frame*1000/24;active=true;play.textContent='Dừng';ticket=requestAnimationFrame(tick);
 };
 bar.oninput=()=>{stop();draw(+bar.value)};
 get('prev').onclick=()=>{stop();draw(Math.max(0,frame-1))};
 get('next').onclick=()=>{stop();draw(Math.min(max,frame+1))};
 D.addEventListener('keydown',e=>{
    if(e.target===bar)return;
    if(e.code==='Space'){e.preventDefault();play.click()}
    if(e.key==='ArrowLeft')get('prev').click();
    if(e.key==='ArrowRight')get('next').click();
 });
 draw(0);
 status.hidden=true;window.review={draw,model,ctx};
})().catch(e=>{document.body.textContent=e.message;console.error(e);window.failure=e.message});
