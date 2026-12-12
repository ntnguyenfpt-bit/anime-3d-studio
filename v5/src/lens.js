// Color and depth resolve on the GPU. One circle of confusion for each visible fragment.
function buildLens(T,renderer,scene,camera,W,H){
 const buffer=new T.WebGLRenderTarget(W,H,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,samples:4});
 buffer.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);
 const U={
  screenInk:{value:buffer.texture},dep:{value:buffer.depthTexture},px:{value:new T.Vector2(1/W,1/H)},
  focus:{value:7},iris:{value:1},clock:{value:0},power:{value:0},screenDir:{value:1},sky:{value:0}
 };
 scene.traverse(obj=>{
  if(obj.material?.fragmentShader?.includes('#include <colorspace_fragment>')){
   obj.material.fragmentShader=obj.material.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor=sRGBTransferOETF(gl_FragColor);')
  }
 });
 const post=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 let shader=new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D screenInk,dep;
  uniform vec2 px;uniform float focus,iris,clock,power,screenDir,sky;
  varying vec2 q;
  float depthAt(vec2 at){return .046*490./(490.-texture2D(dep,at).r*489.954);}
  float noise(vec2 p){
   vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
  }
  void main(){
   float z=depthAt(q);vec3 source=texture2D(screenInk,q).rgb;
   vec2 radius=vec2(.5625,1.)*.0066*iris*min(1.,abs(z-focus)/max(1.,z*.64));
   vec2 v=q-.5;
   vec3 color=source;
   float w=1.;
   if(radius.y>.00077) {
    vec2 d=vec2(.94,.342);
    for(int i=0;i<18;i++) {
     vec2 at=q+radius*d*sqrt((float(i)+.45)/18.);
     vec3 tap=texture2D(screenInk,at).rgb;
     float inc=1.-smoothstep(.14,.44,abs(depthAt(at)-z)/z);
     color+=tap*inc;w+=inc;d=mat2(-.73737,.67549,-.67549,-.73737)*d;
    }
    color/=w;
   }
   vec3 beside=texture2D(screenInk,q+vec2(px.x,0.)).rgb+texture2D(screenInk,q-vec2(px.x,0.)).rgb
    +texture2D(screenInk,q+vec2(0.,px.y)).rgb+texture2D(screenInk,q-vec2(0.,px.y)).rgb;
   float edge=dot(.25*beside-source,vec3(.244,.64,.116));
   color-=max(0.,edge)*.63*(1.-smoothstep(.0007,.003,radius.y));
   float dark=1.-smoothstep(.05,.26,dot(color,vec3(.3,.58,.12)));
   vec3 mist=vec3(.05,.14,.27);
   float gl=pow(max(0.,1.-length((v-vec2(.52*screenDir,.39))*vec2(1.15,.86))),2.4);
   float luma=dot(color,vec3(.335,.534,.131));
   color=mix(vec3(luma),color,1.11);
   float shaft=smoothstep(-.41,.38,screenDir*v.x-.32*v.y+.06*sin(clock*.831));
   color*=vec3(.97,.98,1.025)*(.953+.114*shaft);
   color+=vec3(.028,.054,.105)*gl*(.27+.61*power);
   float dist=smoothstep(focus+.5,focus+16.,z);
   color=mix(color,vec3(.109,.157,.278),dist*(.115+.14*iris));
   color-=vec3(.014,.017,.018)*dark;
   color+=vec3(.014,.013,.024);
   if(sky>0.) {
     float ray=q.x+.247*q.y+.006*sin(clock*.93);
     float light=exp(-pow(abs(ray-.415)*3.28,2.));
     float top=smoothstep(-.31,1.155,q.y-.23*q.x);
     color+=sky*vec3(.042,.134,.218)*top*(.234+light*.91);
     color+=sky*vec3(.032,.061,.093)*smoothstep(8.6,16.6,z);
   }
   color*=1.-.49*dot(v,v);
   float paper=(noise(floor(q*vec2(1900.,1068.)))-.5)*.023;
   color+=paper*(.53+.67*luma);
   gl_FragColor=vec4(clamp(color,0.,1.),1.);
  }`});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),shader);quad.frustumCulled=false;post.add(quad);
 return (time,settings)=>{
  U.focus.value=settings.focus??camera.position.distanceTo(new T.Vector3(...settings.target));
  U.sky.value=settings.shower?1:0;U.iris.value=settings.iris??1;U.power.value=settings.wind??.5;U.clock.value=time;U.screenDir.value=settings.eye[2]>12?-1:1;
  renderer.setRenderTarget(buffer);renderer.clear();renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(post,flat);
 }
}
