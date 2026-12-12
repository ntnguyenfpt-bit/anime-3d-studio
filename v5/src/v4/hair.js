function buildLocks(head,twin) {
 const T=THREE, V=T.Vector3;
 const u={sky:{value:0},t:{value:0},wind:{value:0},turn:{value:0},follow:{value:0},nod:{value:0},swing:{value:0},mate:{value:twin?1:0}};
 const ref=new T.Texture(window.albedo);ref.needsUpdate=true;ref.anisotropy=4;u.atlas={value:ref};
 const vtx=`uniform float t,wind,turn,follow,nod,swing;
 attribute vec4 lock;
 varying vec3 n;
 varying vec3 eye;
 varying vec3 p;
 varying vec4 w;
 varying vec2 st;
 mat2 r(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
  p=position;w=lock;st=uv;
  float k=max(.0,.58-p.y),e=smoothstep(.26,3.19,k),m=smoothstep(.19,2.45,k);
  float a=-turn*.88*e,l=lock.x;
  float dyn=lock.y;
  vec3 pos=p;pos.y-=.069*max(0.,p.y-.072);
  float sway=sin(t*2.64-k*1.97+.26*l)+.37*sin(4.27*t-k*2.43+.44*l);
  float curtain=.078*sin(1.89*t-k*1.14)+.085*cos(2.124*t-k*.64);
  float field=smoothstep(.26,2.44,k);
  float jet=wind*field*(.119*sway*dyn+curtain);
  if(lock.w<.2 && lock.y<.04){e=0.;m=0.;a=0.;field=0.;jet=0.;}
  pos.xz=r(-a)*pos.xz;
  pos.yz=r(-nod*e*.58)*pos.yz;
  float whip=follow*m*(.24+.081*dyn)*sin(1.24*k-1.13);
  float arc=wind*(.134+.054*dyn)*e*k;
  pos.x+=jet+whip+.14*swing*e-arc;
  pos.y+=abs(jet)*.23+e*.05*dyn*sin(t*2.15-p.y*.72)+arc*.12;
  pos.z+=field*(.044*dyn*sin(t*2.81-k*1.25+l)-.023*wind*k);
  float fine=wind*(.021+.014*dyn)*sin(.52*l+2.17*t-2.42*k)*smoothstep(.08,.85,k)*(1.-field);
  pos.x+=fine;pos.z+=fine*.26;
  // One continuous groom in head coordinates. Depth, inertia and wind
  // place every strand; the material never substitutes a profile layer.
  if(lock.w>5.7){
    float travel=st.y;
    float bend=smoothstep(.13,1.,travel);
    float gust=sin(t*2.82+lock.x*.713-travel*2.19)+.31*sin(t*4.053-travel*3.7);
    float shift=bend*((.011+.035*wind)*gust+.043*follow-.022*wind);
    float uncover=1.-smoothstep(.04,.17,abs(p.y-.003));
    pos=p;
    pos.y-=.069*max(0.,p.y-.072);
    pos.x+=shift*(1.-.8*uncover);
    pos.z+=.28*shift+.011*wind*bend*cos(t*2.398-st.y*2.73+lock.x);
    pos.y+=bend*(.008*gust-.012*nod);
    pos.z+=.058*smoothstep(.41,.84,travel);
    pos.z-=.103*smoothstep(.28,.67,p.y);
  }
  if(lock.w>.2 && lock.w<3.7){
    float silk=(1.-smoothstep(-.03,.89,p.y))*(1.-smoothstep(1.75,3.32,-p.y));
    float wave=sin(3.52*p.y+.88*l+.58*t)+.39*sin(4.29*p.y+2.31*l-1.33*t);
    float lightness=lock.w>1.5?1.:.39;
    float flow=silk*lightness*dyn*(.015+.017*wind);
    pos.x+=flow*wave;
    pos.z-=.107*smoothstep(.346,.674,p.y)*smoothstep(.5,.71,p.z);
    pos.z+=flow*(.69*wave+.46*sin(2.49*p.y+.645*l+.86*t));
  }
  // Let the underside of the long hair drape down the back, clear of
  // the new shoulder seam. Front tresses follow the curve of the lapel.
  float contact=smoothstep(.48,1.64,-p.y)*(1.-smoothstep(1.86,4.17,-p.y));
  float rear=1.-smoothstep(.1,.33,p.z);
  float skirt=1.-smoothstep(.45,1.13,abs(p.x)-.28);
  pos.z-=.36*contact*rear*skirt*smoothstep(-.96,-.19,p.z);
  float turnBack=smoothstep(.88,1.56,-p.y)*(1.-smoothstep(2.09,3.15,-p.y));
  pos.z-=.172*turnBack*rear*smoothstep(.677,.951,abs(p.x))*smoothstep(-.85,-.39,p.z);
  pos.z-=(.273+.05*min(1.,wind))*smoothstep(.73,1.15,p.z)*smoothstep(.94,1.61,-p.y)*(1.-smoothstep(2.88,4.47,-p.y));
  n=normalize(normalMatrix*normal);
  vec4 mv=modelViewMatrix*vec4(pos,1.);
  eye=-mv.xyz;
  gl_Position=projectionMatrix*mv;
 }`;
 const pix=`varying vec3 n,eye,p;varying vec4 w;varying vec2 st;uniform float t,mate,sky;uniform sampler2D atlas;
 void main(){
  vec3 norm=normalize(n)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(eye);float fresnel=abs(dot(norm,V));
  float moon=dot(norm,normalize(vec3(.78,.46,.28)));
  // Flat pools of india ink, strokes follow the UV flow of each sculpted lock.
  float id=w.x;
  float side=sign(p.x);
  float fz=st.x*w.z+id*1.138+.148*sin(2.67*p.y+id*.73)+.031*sin(6.71*p.y+id*.43);
  float thread=fract(fz);
  float pen=abs(thread-.5);
  float anti=clamp(fwidth(fz),.012,.49);
  float bristle=1.-smoothstep(.025,.045+anti,pen);
  float var=.54+.18*cos(2.91*id)+.21*sin(id*1.85);
  float wash=smoothstep(.16,.85,moon+.16*sin(p.y*2.7+id));
  float headGlow=smoothstep(-1.26,.32,p.y);
  float edgeKey=smoothstep(.36,.83,moon);
  float part=st.x;
  float tip=1.-smoothstep(.85,1.,st.y);
  vec3 night=vec3(.033,.035,.062)+mate*vec3(.004,.003,.009);
  vec3 c=night+vec3(.038,.047,.083)*wash*(.58+.48*var);
  c+=vec3(.022,.029,.04)*headGlow*wash;
  float edgeDist=min(part,1.-part);
  float sheen=sin(3.12*p.y+id+st.x*2.96)*.5+.5;
  if(w.w>.2){
   float darkEdge=1.-smoothstep(.012,.036+fwidth(part),edgeDist);
   float vein=1.-smoothstep(.005,.018+fwidth(part),abs(part-(.779+.102*cos(p.y*1.73+id)+.048*sin(4.34*p.y-.52*id))));
   vein*=.13+.87*pow(max(0.,cos(1.91*p.y-id*1.16)),1.35);
   float splitStreak=smoothstep(.15,.59,part)*smoothstep(.11,.33,1.-part);
   c+=vec3(.019,.024,.042)*splitStreak*sheen*var;
   c=mix(c,vec3(.016,.011,.036),darkEdge*.78);
   c+=vec3(.052,.067,.099)*vein*sheen*(.15+.72*var);
   c+=vec3(.032,.043,.06)*bristle*tip*var*(.26+.73*wash)*(.21+.79*sheen);
   c*=.92+.12*var;
  }
  float rim=(1.-smoothstep(.04,.328,fresnel))*smoothstep(.16,.88,moon);
  float light=pow(max(.0,dot(norm,normalize(vec3(.74,.54,.69)))),2.);
  float band=p.y-.29-.044*cos(5.*p.x)-.041*cos(4.3*p.z+1.)+.012*sin(2.*t);
  float cut=.021+.018*(.5+sin(13.*fz))+.018*(.5+sin(3.6*fz));
  float spec=(1.-smoothstep(cut,cut+.02,abs(band)))*light;
  c+=vec3(.051,.074,.105)*spec*(.56+.38*bristle);
  c+=vec3(.156,.233,.343)*rim;
  if(w.w>1.4){
     c=mix(vec3(.021,.015,.036),vec3(.248,.301,.43),clamp(.12*sheen+.47*edgeKey*var+.23*rim,0.,1.));
     if(w.w>2.4)c=vec3(.035,.033,.059)+vec3(.137,.17,.26)*(.38+.42*sheen+.19*edgeKey);
  }
  // Keep the actual painted calligraphy of the centre part. Extend brush arcs over the temples.
  float ox=sign(p.x)*min(321.,abs(p.x)*318.);
  float lower=(1.-smoothstep(.493,.86,p.y))*smoothstep(.38,.73,p.z);
  float slant=clamp(393.-p.y*333.-16.*lower+(1.-smoothstep(.08,.69,p.z))*42.,2.,353.);
  vec3 col=texture2D(atlas,vec2((459.+887.*mate+ox)/1774.,1.-slant/887.)).rgb;
  float feather=(1.-smoothstep(.563,.672,p.y))*smoothstep(.54,.75,p.z);
  float brushAlpha=(1.-smoothstep(.31-.204*feather,.49-.275*feather,max(col.r,col.g)))*smoothstep(.03,.46,p.z)*smoothstep(.091,.34,p.y);
  if(w.w<1.15){
    c=mix(c,col*vec3(.963,.987,1.111),brushAlpha*.957);
    c+=rim*vec3(.073,.104,.153);
  }
  if(w.w>5.7){
    float root=1.-smoothstep(.11,.39,st.y);
    float shadow=1.-smoothstep(.027,.084+fwidth(st.x)*.69,edgeDist);
    float curve=st.x-.28-.159*sin(st.y*3.2+.3);
    float wash=1.-smoothstep(.042,.269,abs(curve));
    float silk=1.-smoothstep(.004,.014+fwidth(st.x)*.64,abs(st.x-.305-.192*st.y));
    float flick=1.-smoothstep(.006,.056,abs(st.x-.826+.053*st.y));
    vec3 base=vec3(.031,.034,.059)+vec3(.028,.035,.068)*wash*(.37+.42*sheen);
    c=base+vec3(.053,.063,.101)*silk*(.24+.59*tip)+vec3(.021,.039,.076)*flick;
    float stroke=.009+.011*sin(part*41.)+.022*(1.-part);
    float paint=1.-smoothstep(.017+stroke,.042+stroke,abs(p.y-.326-.036*cos(4.*p.x)-.059*part));
    c+=vec3(.104,.131,.207)*paint*(.23+.35*bristle+.29*sheen);
    c=mix(c,col*vec3(.958,.989,1.096),root*brushAlpha);
    c=mix(c,vec3(.017,.012,.033),shadow*.86);
  }
  c=mix(c,c.ggg, .29);
  c*=vec3(.895,.955,.916);
  c+=vec3(.076,.129,.213)*rim*smoothstep(.21,.81,p.x)*smoothstep(-.79,.12,p.y);
  if(sky>0.) {
   float edgeRay=(1.-smoothstep(.025,.185,fresnel))*smoothstep(.23,.76,-norm.x);
   float lit=clamp(.29-norm.x*.82+norm.y*.36,.0,1.);
   c+=sky*vec3(.176,.357,.516)*(.52*edgeRay+.13*lit*headGlow);
  }
  gl_FragColor=vec4(c,1.);
 }`;
 let pos=[],uv=[],ix=[],locks=[];
 function strip(c,r,fn,id,flow,lines,group){
  let off=pos.length/3;
  for(let j=0;j<=r;j++)for(let i=0;i<=c;i++){
   const x=i/c,y=j/r, a=fn(x,y);
   pos.push(...a);uv.push(x,y);locks.push(id,flow,lines,group);
   if(i<c&&j<r){
    let k=off+j*(c+1)+i;
    ix.push(k,k+c+1,k+1,k+1,k+c+1,k+c+2)
   }
  }
 }
 const {sin,cos,PI,pow,abs,max}=Math;
 function dome(u,h,extra=0){
  let angle=(u-.5)*2*PI,side=abs(angle);
  let edge=(twin?.5:.493)+.087*(1-Math.exp(-side*13))-.29*Math.pow(Math.min(1,side/.975),5)-1.143*Math.pow(Math.min(1,side/1.273),11);
  if(side<.6){
   const a=side*(angle<0?1.04:.928);
   const tuft=(start,end,depth)=>{
    const t=(a-start)/(end-start);
    return t>0&&t<1?depth*pow(sin(PI*pow(t,.752)),2.07):0
   }
   edge-=tuft(.052,.243,.0063)+tuft(.215,.392,.0082)+tuft(.369,.531,.0049);
  }
  let a=h*Math.acos((edge-.065)/1.342);
  let rx=(.971+extra)*sin(a),rz=(1.046+extra)*sin(a);
  let pm=Math.exp(-Math.pow(angle*rx*12,2));
  let sweep=.018*Math.sin(angle*2.42)*Math.sin(a)*Math.exp(-Math.pow((a-1.01)/.65,2));
  return [rx*sin(angle)+sweep,.065+(1.342+extra)*cos(a)-.037*pm*(1-h)*Math.min(1,rx*11),rz*cos(angle)-.101-.101*Math.pow(h,3.5)*Math.max(0,cos(angle))-.119*Math.pow(h,5.3)*Math.exp(-1.54*angle*angle)]
 }
 strip(384,76,dome,0,.0,86,0);
 // Round the underside of the hairline over the forehead and behind the ears.
 strip(384,12,(u,k)=>{
   let [x,y,z]=dome(u,1);
   return [x*(1-.19*k),y+.024*sin(k*PI)+.056*k,z-.182*k];
 },.17,0.,80,0);
 // Back mantle in three dimensional space, with moving longitudinal ridges
 strip(140,64,(u,k)=>{
  let a=1.346+u*(2*PI-2.692),out=1-Math.exp(-4*k);
  let x=(.946+.196*out+.018*sin(108*u+4*k))*sin(a);
  let y=.24-k*(6.14+.37*sin(21*u)+.23*cos(51*u)+.23*sin(u*113));
  let z=1.0*cos(a)-.143-(1.081+.131*cos(a))*Math.min(1,Math.pow(k*2.1,1.63))-.14*k;
  x+=.125*sin(k*7.1+u*5)*k;
  return [x,y,z]
 },.63,.48,108,0);
 // Anisotropic ribbons with six longitudinal sections, each swept on a space curve.
 function strand(points,width,id,flow,side,thin=false){
  const path=new T.CatmullRomCurve3(points.map(q=>new V(...q)),false,'centripetal');
  const r=thin?88:101,c=thin?1:11;
  let frames=Array.from({length:r+1},(_,j)=>{
   let k=j/r,q=path.getPoint(k),tan=path.getTangent(k);
   let dx=new V(1,.048*cos(6.55*k+id),-side*(.335+.142*sin(k*7.82+id*1.93)));
   dx.addScaledVector(tan,-dx.dot(tan)).normalize();
   return [q,dx,tan]
  });
  strip(c,r,(u,k)=>{
   let [q,dx,tan]=frames[Math.round(k*r)];
   let v=width*pow(sin(PI*(.018+k*.98195)),.43)*(1-k*k*.93);
   if(thin)v=width*pow(sin(PI*(.01+k*.9899)),.45)*(.85+.193*sin(k*8+id*2.38));
   let P=q.clone().addScaledVector(dx,v*(u-.5));
   if(!thin)P.z+=(.186+.049*cos(6.37*k+.749*id))*v*sin(PI*u);
   return P.toArray()
  },id,flow,Math.max(2,width*32),thin?(thin===3?3:2):1)
 }
 // Three front locks. The Catmull-Rom controls follow the curvature of the
 // forehead and flare clear of the eye sockets before tapering over the cheek.
 if(!twin){
   function fringe(id,points){
     const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new V(x,y,z)),false,'centripetal');
     const side=Math.sign(points[0][0]);
     strip(14,98,(u,v)=>{
       const p=curve.getPoint(v),t=curve.getTangent(v);
       const k=v*(points.length-1),j=Math.min(points.length-2,Math.floor(k)),f=k-j;
       const a=points[Math.max(0,j-1)][3],b=points[j][3],c=points[j+1][3],d=points[Math.min(j+2,points.length-1)][3];
       const width=b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(3*(b-c)+d-a)));
       const axis=new V(1,0,-side*.514);
       axis.addScaledVector(t,-axis.dot(t)).normalize();
       p.addScaledVector(axis,width*(u-.5));
       p.z+=.11*width*sin(PI*u);
       return p.toArray()
     },id,.75,8,6);
   }
   fringe(61,[[-.211,.823,.608,.043],[-.386,.777,.684,.137],[-.464,.594,.677,.144],
     [-.506,.346,.604,.149],[-.536,.097,.512,.135],[-.542,-.105,.494,.118],
     [-.529,-.274,.493,.085],[-.492,-.389,.48,.041],[-.402,-.474,.499,.002]]);
   fringe(62,[[-.204,.799,.64,.016],[-.338,.748,.72,.055],[-.386,.60,.716,.062],
     [-.418,.398,.668,.054],[-.466,.214,.588,.049],[-.477,.031,.523,.031],
     [-.446,-.107,.549,.024],[-.383,-.204,.577,.002]]);
   fringe(63,[[.257,.804,.631,.02],[.347,.733,.701,.041],[.397,.573,.715,.057],
     [.441,.376,.661,.064],[.466,.201,.595,.053],[.478,.045,.532,.041],
     [.456,-.068,.539,.027],[.412,-.212,.572,.003]]);
 }
 for(let s of [-1,1]){
  // Broad draping sections, rooted just behind the ear and hanging behind the shoulders.
  for(let j=0;j<9;j++){
   const f=j/8,ph=j*2.417+s*.48, drift=sin(ph),L=5.47+.519*drift+1.34*f;
   let a=1.428+1.41*f;
   const point=(r,y,z)=>[s*(r*sin(a)),y,1.073*r*cos(a)+z];
   const q=[
    point(.471,1.106,-.046),point(.718,.79,-.061),point(.885,.397,-.086),point(.945,.15,-.097),
    point(.979+.012*drift,-.24,-.125),point(1.035+.021*drift,-.773,-.196),
    point(1.096+.042*drift,-1.242,-.479),point(1.127+.057*drift,-1.965,-.942),
    point(1.169+.084*drift,-2.665,-1.176),point(1.404+.113*drift,-3.74,-1.193),
    point(1.403+.19*drift,-4.63,-1.275),point(1.529+.26*drift,-L,-1.373)];
   strand(q,.196+.087*f+.027*drift,33+j+17*s,.77+.21*drift,s);
   if(j<5){
    const d=q.map(([x,y,z],h)=>[x+s*(.058+.037*sin(.85*h+ph)),y+.013,z-.01]);
    strand(d,.011,31+j+15*s,.843+.23*drift,s,3)
   }
  }
  // Deliberately spaced sweeping wisps outside the silhouette.
  for(let j=0;j<7;j++){
    let f=j/6,ph=2.3*j+s*2.47,alt=sin(ph),ps=cos(ph);
    const q=[
     [s*.166,1.286,-.057],[s*.533,1.158,-.11-.05*f],
     [s*.802,.819,.005-.21*f],[s*(.964+.021*alt),.337,.084-.409*f],
     [s*(1.042+.027*ps),-.186,.097-.545*f],
     [s*(1.114+.071*alt),-.771,.015-.564*f],
     [s*(1.23+.098*alt),-1.329,-.277-.71*f],
     [s*(1.377+.147*ps),-1.977,-.685-.786*f],
     [s*(1.438+.281*ps),-2.696,-.956-.582*f],
     [s*(1.699+.173*alt),-3.6-.462*ps,-1.07-.57*f],
     [s*(1.98+.246*ps),-4.72-.537*alt,-1.21-.67*f]];
    strand(q,j==2?.036:.006+.005*(alt+1),45+j+4*s,.93+.38*ps,s,j==2?false:1);
  }
  // Fine arcs breaking the silhouette at the temple, with soft flowing ends.
  for(let i=0;i<2;i++){
    const q=[[s*.186,.87,.528],[s*.421,.636,.535],[s*.533,.336,.578],
      [s*(.572+i*.074),.103,.529-i*.048],[s*(.588+.104*i),-.174,.486-i*.038],
      [s*(.554+.154*i),-.473,.45-i*.08],[s*(.498+.262*i),-.707,.426-i*.138],
      [s*(.45+.313*i),-.942,.521-i*.22],[s*(.429+.344*i),-1.21,.804-.347*i],
      [s*(.53+.33*i),-1.485,1.054-.4*i],[s*(.795+.215*i),-1.767,1.295-.348*i]];
    strand(q,i===0?.009:.012,43+11*s+i,.61+.22*i,s,i===0?1:3)
  }
  // The central locks arch outward, curve past the ear, and lie over the front of the robe.
  const main=(f,dx=0,dz=0)=>{
    let a=.01*s,d=Math.sin(f*3.44+2.27*s),l=4.449+.98*f+.19*s;
    return [[s*.046,.655,.744],[s*(.258+.028*f),.812+.031*f,.665-.041*f],
      [s*(.412+.08*f+dx),.711+.042*f,.603-.053*f+dz*.42],
      [s*(.502+.108*f+dx),.49,.598-.071*f+dz],
      [s*(.572+.135*f+dx),.131,.504-.098*f+dz],
      [s*(.592+.141*f+dx+.011*d),-.252,.436-.086*f+dz],
      [s*(.583+.166*f+dx+.011*s),-.622,.383-.114*f+dz],
      [s*(.58+.211*f+dx),-1.034,.511-.114*f+dz],
      [s*(.566+.229*f+dx+.053*d),-1.426,1.016+.054*f+dz],
      [s*(.631+.378*f+dx+.071*d),-1.9,1.231+.14*f+dz],
      [s*(.769+.497*f+dx+.079*d),-2.479,1.291+.083*f+dz],
      [s*(.776+.58*f+dx+.112*d),-3.211,1.337-.04*f+dz],
      [s*(.836+.541*f+dx+.196*d),-3.967,1.287-.14*f+dz],
      [s*(1.131+.38*f+dx+.219*d),-l,1.217-.12*f+dz]];
  };
  for(let j=0;j<4;j++){
    const f=j/3;
    strand(main(f),.147+.031*f,13+j+7*s,.32+.49*f,s);
    strand(main(f,-.033,.024),.007+.004*f,13+j+7*s,.335+.49*f,s,j===2?3:1)
  }
  // Fine strokes that turn with the head; small variation at each free end.
  for(let j=0;j<(twin?6:5);j++){
    let f=j*.21,ax=sin(j*1.81+.74*s);
    let curve=main(.106+f*.72,-.064+.044*ax,.063+.006*j);
    for(let h=0;h<curve.length;h++){
      let w=Math.max(0,(h-4)/9);
      curve[h][0]+=s*(.19+.27*ax)*w*sin(.69*h+ax)+s*.046*w*w;
      curve[h][2]+=.128*w*cos(.54*h+ax)+(.052-.006*j)*Math.exp(-Math.pow((h-3.54)/1.14,2));
    }
    strand(curve,j===0?.012:.0087+.0018*ax,9+j+3*s,.36+.52*f,s,j===4?3:1)
  }
  // A continuous tapered volume closes the gap between the outer roots
  // and the locks in front of the ear. The arc rolls into the shoulder.
  strip(40,88,(u,v)=>{
    const h=sin(PI*v), b=sin(.5*PI*u);
    const y=.764-2.41*v-.193*pow(u,2)*v-.452*pow(v,3)*(.5+.5*sin(10*u+.55));
    const z=.514-.237*v-.079*sin(4.6*v)-.572*b+.073*pow(max(0.,v-.53)*2,2);
    const x=.512+.202*b+.087*sin(PI*u)+.222*(1.-Math.exp(-8.4*v))+.056*v+.012*sin(9*v+4*u)+.024*Math.exp(-Math.pow((y+.04)/.256,2.));
    return [(x-.209*pow(v,4)-.138*pow(1-v,10))*s,y,z-.221*pow(v,3)]
  },18+s,.34,21,1);
  // Hair at the temples follows the upper ear, with a tapered sideburn behind it.
  strip(21,44,(u,v)=>{
    let r=.743+.079*sin(v*2.25)-.195*pow(max(0.,.52-v)*1.93,2);
    let a=.699+.778*u+.219*v;
    let y=.862-v*(.766+.219*pow(1.-u,2)+.219*pow(u,3))+.011*cos(u*4.3);
    return [s*(r*sin(a)+.023),y,.697*cos(a)+.079-.121*u]
  },12+s,0.,21,1);
  for(let j=0;j<4;j++){
    let f=j/3;
    strand([[s*.218,1.049,.311],[s*.413,.886,.492],
     [s*(.584+.093*f),.613,.502-.078*f],[s*(.647+.116*f),.29,.441-.089*f],
     [s*(.66+.077*f),.01,.382-.042*f],[s*(.674+.068*f),-.232,.382-.047*f],
     [s*(.657+.16*f),-.515,.331-.014*f],
     [s*(.617+.228*f),-.873,.375-.044*f],[s*(.662+.239*f),-1.175,.652-.265*f],
     [s*(.718+.288*f),-1.57,.967-.382*f],[s*(.757+.362*f),-2.15,1.167-.527*f],
     [s*(.963+.367*f),-2.895,1.391-.52*f]],.124-.033*f,23+j+s*8,.342+.113*f,s)
  }
  // Tucked strands wrap the base of the ear, joining the nape under the jaw.
  for(let j=0;j<3;j++){
    let f=j/2;
    strand([[s*.768,.161,.169],[s*.804,-.095,.197],[s*.798,-.299,.193],
      [s*(.734+.057*f),-.429,.245],[s*(.674+.126*f),-.615,.351-.067*f],
      [s*(.65+.245*f),-.956,.424-.316*f],[s*(.716+.24*f),-1.229,.804-.84*f*f],
      [s*(.777+.252*f),-1.767,1.032-1.175*f*f],[s*(1.049+.09*f),-2.551,1.118-1.42*f*f]],
       .141+.04*f,33+j+s*7,.387+.19*f,s);
  }
  // A few light-catching guide hairs curl off the main section at the collar.
  for(let j=0;j<3;j++){
   let q=main(.61+.12*j,.044,.029),ph=.43*j+.92*s;
   for(let h=5;h<q.length;h++){
    let k=(h-5)/8;
    q[h][0]+=s*(.07+.131*j)*sin(4.24*k+ph*.42)*Math.sqrt(k)+.1*k;
    q[h][2]+=(.045+.16*k)*sin(4.62*k-ph)+.069*k;
   }
   strand(q,.009+.006*j,15+s*4+j,1.1+.16*j,s,j==0?3:1)
  }
  // Secondary sweep behind the temple. Keep the helix and lobe visible between layers.
  for(let j=0;j<3;j++){
    let f=j/2;
    strand([[s*.243,1.20,.031],[s*.485,1.042,.304],[s*.721,.796,.365],
      [s*.821,.564,.358],[s*.889,.337,.213],
      [s*(.918+.036*f),-.019,.077-.104*f],
      [s*(.864+.059*f),-.396,.127-.117*f],
      [s*(.773+.095*f),-.76,.245-.18*f],[s*(.674+.251*f),-1.135,.146-.254*f],
      [s*(.72+.264*f),-1.714,-.235-.14*f],[s*(.794+.184*f),-2.6,-.46-.224*f]],
       .128+.05*f,41+j+5*s,.47+.19*f,s);
  }
 }
 let b=new T.BufferGeometry();
 b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 b.setAttribute('lock',new T.Float32BufferAttribute(locks,4));b.setIndex(ix);b.computeVertexNormals();
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:vtx,fragmentShader:pix});
 const m=new T.Mesh(b,mat);head.add(m);
 return (t,S)=>{u.sky.value=S.moon||0;u.t.value=t; for(let k of ['wind','turn','follow','nod','swing'])u[k].value=S[k]||0}
}
