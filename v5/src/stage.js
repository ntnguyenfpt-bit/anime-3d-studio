function buildStage(W,H,mode){
 const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(28,W/H,.046,490);
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false,powerPreference:'high-performance',stencil:false});
 renderer.setSize(W,H);renderer.setClearColor(0x283955);document.body.replaceChildren(renderer.domElement);
 const {sin,cos,PI,max,min,exp}=Math;
 const room=(mode!=='solo')?buildRoom(scene):()=>{}, village=window.buildVillage&&mode!=='solo'?buildVillage(scene):()=>{};
 const showers=mode==='film'?buildShowers(scene):()=>{},threshold=mode==='film'?buildThreshold(scene):()=>{};
 function player(twin){
  const body=new T.Group();scene.add(body);const head=new T.Group();body.add(head);
  head.scale.set(.854,.92,.92);
  const robe=buildRobe(body,twin),face=buildHead(head,twin),hair=buildLocks(head,twin);
  return function(t,opt){
   body.visible=!!opt;if(!opt)return;
   const S=Object.assign({turn:0,yaw:0,nod:0,roll:0,gx:0,gy:0,vowel:0,round:0,blink:0,brow:0,alert:0,soft:0,wind:.24,swing:0,breath:0,sway:0,stride:0,follow:0,lean:0,x:0,y:0,z:0},opt);
   body.position.set(S.x,S.y,S.z);body.rotation.set(S.lean,S.yaw,S.swing,'YXZ');
   head.rotation.set(S.nod,S.turn,S.roll,'YXZ');
   const hinge=new T.Vector3(0,.9,.03);head.position.copy(hinge).applyQuaternion(head.quaternion).sub(hinge).multiplyScalar(.92);head.position.y-=.176;
   face(t,S);hair(t,S);robe(t,S);
  }
 }
 const A=player(false),B=player(true);
 const develop=buildLens(T,renderer,scene,cam,W,H);
 function render(t,Z){
  room(t,Z);village(t,Z);showers(t,Z);threshold(t,Z);
  A(t,Z.a);B(t,Z.b);
  cam.fov=Z.fov;cam.aspect=W/H;cam.updateProjectionMatrix();cam.position.set(...Z.eye);
  cam.lookAt(...Z.target);cam.rotateZ(Z.bank||0);
  develop(t,Z);
 }
 function at(index){
  let t=index/24;
  if(mode==='solo'||mode==='model'){
   let Y=[0,.45,.87,1.38,-.39,-1.35][index%6],v=index>=6;
   render(1.35,{a:v?null:{yaw:Y*.51,turn:Y*.49,wind:.42},b:v?{yaw:Y*.45,turn:Y*.55,vowel:.5,wind:.18}:null,eye:[0,.22,7.8],target:[0,-.31,0],fov:26,door:1})
  }else render(t,mise(t));
  return renderer.domElement
 }
 return {at,renderer,render};
}
// The two poses from the provided reference panels. Camera and expression share the main scene.
function profilePose(index,t) {
 const {sin,exp,PI,cos}=Math,bow=index===0;
 const beat=(offset,w)=>exp(-(((t-offset)/w)**2));
 const breath=sin(1.66*t);
 const wait=(t+.4)%6.45;
 const blink=Math.max(exp(-(((wait-3.78)/.075)**2)),exp(-(((wait-3.85)/.087)**2)));
 if(index===2) {
  const u=.237+sin(t*.72)*.119;
  return {a:{yaw:.077,turn:u-.077,nod:.035+.006*breath,y:0,roll:-.008,blink,gx:-.133,gy:.03,breath,wind:.29+.125*cos(2.36*t)},
    b:null,eye:[0,.037,10.83],target:[0,-.686,0],fov:21,iris:1.08,wind:.29,focus:10.27,door:1};
 }
 const yaw=(bow?1.425:1.397)+.036*sin(.97*t)-.029*cos(.8*t);
 const headTilt=(bow?.62:.239)+.015*sin(1.32*t)+.023*beat(3.86,.48);
 const torso=(bow?1.25:1.27)+.012*sin(1.084*t);
 const a={yaw:torso,turn:yaw-torso,nod:headTilt,y:0,wind:.21+.12*sin(t*1.8)+.06*cos(2.31*t),
   breath,sway:breath*.36,blink:blink+(1-blink)*(bow?.027:.067),roll:.009*sin(t),vowel:bow?0:.124+.027*breath,brow:bow?-.31:-.04,
   gx:-.18-.12*beat(1.28,.25),gy:bow?.22:.59+.15*beat(2.8,.49)};
 const cx=bow?.687:.368,cy=bow?-.879:-.559;
 return {a,b:null,eye:[cx,.03,11.5],target:[cx,cy,0],fov:bow?5.21:8.275,focus:11.315,iris:1.16,wind:a.wind,door:.97};
}
