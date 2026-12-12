function buildLocks(head,twin) {
 const T=THREE, V=T.Vector3;
 const u={sky:{value:0},t:{value:0},wind:{value:0},turn:{value:0},follow:{value:0},nod:{value:0},swing:{value:0},mate:{value:twin?1:0}};
 const ref=new T.Texture(window.albedo);ref.needsUpdate=true;ref.anisotropy=4;u.atlas={value:ref};
 // Sample the actual front of the robe once in the actor's coordinates.
 // Each sample is the closest triangle of the chest, facing, belt or sleeve.
 // This is a height field used only for cloth contact, never drawn as a sprite.
 const W=192,H=220;
 function restSurface(){
   const cloud=new Float32Array(W*H);
   const ramp=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
   const shell=head.parent.children.find(obj=>obj!==head && obj.isGroup);
   for(const obj of (shell?.children||[])){
     if(!obj.geometry||/contour|Neck|Sleeve lining|Cuff|Piping|Inner seam/.test(obj.name))continue;
     let pts=obj.geometry.getAttribute('position'),idx=obj.geometry.getIndex();
     const P=new Float32Array(3*pts.count);
     for(let j=0;j<pts.count;j++){
       let x=pts.getX(j),d=-pts.getY(j),z=pts.getZ(j),a=Math.abs(x);
       // Rest dimensions of the same loft and sleeve cap used by robe.js.
       const broad=ramp(.28,.91,a),clav=1-ramp(1.64,3.03,d),q=Math.max(a-.265,0);
       const crown=ramp(.42,1.43,a)*(1-ramp(1.66,3.17,d));
       x*= (1+broad*(.019*(1-ramp(3.37,5.29,d))-.026*clav))*(1-.041*crown);
       z*= (1+.032*ramp(1.17,1.84,d)*(1-ramp(3.73,5.6,d)))*
          (1-.237*ramp(.37,1.39,a)*(1-ramp(2.16,3.95,d))-.068*ramp(1.19,1.74,d)*(1-ramp(2.24,3.75,d)));
       z+=.024*broad*clav*a-.014*(1-ramp(2.72,4.7,d));
       d+=(.19*q+.033*q*q)*(1-ramp(1.63,3.65,d))+.047*crown;
       P[3*j]=(x/3.4+.5)*W-.5;P[3*j+1]=(d-1.1)*H/4.4-.5;P[3*j+2]=z;
     }
     for(let i=0;i<idx.count;i+=3){
       const a=3*idx.getX(i),b=3*idx.getX(i+1),c=3*idx.getX(i+2);
       const x=P[a],y=P[a+1],z=P[a+2],dx=P[b]-x,dy=P[b+1]-y,ex=P[c]-x,ey=P[c+1]-y;
       const inv=1/(dx*ey-ex*dy);
       if(!Number.isFinite(inv)||Math.max(z,P[b+2],P[c+2])<.01)continue;
       const minX=Math.max(0,Math.ceil(x+Math.min(0,dx,ex))),maxX=Math.min(W-1,Math.floor(x+Math.max(0,dx,ex)));
       const minY=Math.max(0,Math.ceil(y+Math.min(0,dy,ey))),maxY=Math.min(H-1,Math.floor(y+Math.max(0,dy,ey)));
       for(let k=minY;k<=maxY;k++)for(let j=minX;j<=maxX;j++){
         const s=((j-x)*ey-(k-y)*ex)*inv, t=((k-y)*dx-(j-x)*dy)*inv;
         if(s>=0&&t>=0&&s+t<=1){
           cloud[k*W+j]=Math.max(cloud[k*W+j],z*(1-s-t)+s*P[b+2]+t*P[c+2]);
         }
       }
     }
   }
   // Bridge narrow grooves so hair does not follow every fold in the weave.
   const z=new Uint8Array(W*H),scratch=new Float32Array(W*H);
   for(let pass=0;pass<9;pass++){
     let stride=pass%2===0?1:W;
     for(let i=0;i<W*H;i++){
       const p=cloud[i],a=cloud[i-stride]??p,b=cloud[i+stride]??p;
       scratch[i]=pass<3?Math.max(p,a-.009,b-.009):.24*(a+b)+.52*p;
     }
     cloud.set(scratch);
   }
   // The dressed locks span tiny folds instead of following the seams.
   // Average over their bending length and retain the highest pressure
   // points of the fabric at the lower chest and the sash.
   const kernel=Array.from({length:63},(_,j)=>Math.exp(-(((j-31)/17)**2)));
   for(let i=0;i<z.length;i++){
     let total=0,norm=0, top=0;
     for(let j=-31;j<=31;j++){
       let a=cloud[i+j*W];if(a===undefined)continue;
       total+=a*kernel[j+31];norm+=kernel[j+31];
       top=Math.max(top,a-.000179*j*j);
     }
     z[i]=Math.min(255,Math.round(255*(.61*total/norm+.39*top)));
   }
   const tex=new T.DataTexture(z,W,H,T.RedFormat,T.UnsignedByteType);
   tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
 }
 u.rest={value:restSurface()};
 u.into={value:new T.Matrix4()};u.outOf={value:new T.Matrix4()};
 u.cloth={value:new T.Vector3()};
 const vtx=`uniform float t,wind,turn,follow,nod,swing;
 uniform sampler2D rest;
 uniform mat4 into,outOf;
 uniform vec3 cloth;
 attribute vec4 lock;
 varying vec3 n,eye,p;
 varying vec4 w;
 varying vec2 st;
 mat2 r(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
  p=position;w=lock;st=uv;
  float id=lock.x,loose=lock.y;
  float k=max(.0,.52-p.y);
  vec3 pos=p;
  // Roots follow the skull. Past the ear the locks settle by gravity,
  // then the mid-lengths respond to the turn before the ends catch up.
  float root=1.-exp(-.299*k*k);
  float lag=1.-exp(-.175*k*k);
  float sail=1.-exp(-.079*k*k);
  float fine=smoothstep(.18,.9,k);
  float delay=t-.191*k;
  float drift=sin(delay*1.74+.21)+.43*sin(2.67*delay+1.149);
  float flutter=.57*sin(2.08*delay+id*1.58)+.24*cos(3.62*delay+.51*id-.37*k);
  float gust=wind*(.147*drift+.085*flutter*loose);
  if(lock.w<5.5 && lock.w!=1. && loose>.01){
    float twist=.935*turn*root;
    // Use the same turn and falloff for adjacent sections of hair.
    // This avoids a hinge in the side locks at the height of the collar.
    vec2 xz=r(twist)*pos.xz;
    float drag=-wind*(.116+.038*loose)*k*lag;
    float bank=follow*(.19+.067*loose)*lag*cos(.53*(k-1.98));
    float flow=lag*(gust+.112*swing)+bank+drag;
    xz.x+=flow+.071*sail*loose*sin(t*2.25-.75*k+id);
    float edgeWave=smoothstep(.59,1.54,loose);
    xz.x-=edgeWave*lag*(.331*wind+.166*drift+.081*flutter);
    xz.x*=1.-.08*smoothstep(.53,2.136,k)*(1.-edgeWave);
    xz.y+=lag*(.025*drift+.048*loose*flutter)+sail*.038*wind*sin(1.67*delay);
    pos.xz=xz;
    pos.yz=r(-nod*root*.927)*pos.yz;
    pos.y+=sail*(.046*drift+.063*abs(flow)+.08*wind)+.022*lag*loose*flutter;
    float tremor=.0093*loose*(.56+wind)*fine;
    pos.x+=tremor*(.72*flutter+.33*sin(2.9*delay-.27*k+id));
  }
  if(lock.w==1.||lock.w>6.5) {
    // Root follows the head, the lower length slides over the robe.
    // Work in actor space so the chest remains fixed during a nod.
    vec3 start=(into*vec4(pos,1.)).xyz;
    float down=max(0.,-p.y);
    float wisp=step(6.5,lock.w);
    float drape=smoothstep(.07,1.99,down);
    float looseEnd=smoothstep(1.92,4.71,down);
    float flow=.021*flutter+.071*drift-.146*wind;
    float sideways=wind*(flow*(.3+.97*looseEnd))+.082*follow;
    float current=sideways+.056*turn*(1.-smoothstep(1.57,4.2,down));
    float sway=loose*(.09*wind*flutter+.038*drift)*(.25+.75*looseEnd);
    float x0=p.x*.854+current+sway+.022*swing;
    float lengthArc=smoothstep(1.64,5.26,down);
    x0+=lengthArc*(-.33*wind+.118*drift+.091*flutter*loose);
    x0+=wisp*.036*flutter*smoothstep(.23,2.51,down);
    float y0=p.y*.92-.176+looseEnd*(.079*wind+.026*drift+.032*abs(follow));
    float sc=sign(p.x);
    float waves=.057*wind*sin(delay*1.97+id*.61)+.042*wind*drift;
    float freeFall=.035+.18*abs(flow)+.113*wind+.041*loose;
    float gustLine=sin((t-.21*down)*2.11+id*.719);
    float skirtBend=sin(min(1.,down/4.015)*3.14159);
    float leanWind=.083*drift+.335*wind+.17*follow;
    float flex=skirtBend*skirtBend*(.33+.45*loose);
    x0-=flex*leanWind;
    x0+=.083*sc*flex*sin(.66*down+1.411);
    float spring=smoothstep(.12,1.835,down)*(1.-smoothstep(1.838,4.81,down));
    float fly=step(8.5,lock.w)*spring;
    float waveMotion=.074*gustLine-.267*wind-.103*drift+.15*follow;
    float x=mix(start.x,x0,drape);
    float tuck=exp(-pow(abs(down-1.264)*1.244,2.))*fine;
    x-=sc*.051*tuck;
    x+=fly*(waveMotion*loose+.041*sc);
    x+=wisp*spring*.022*gustLine;
    float y=mix(start.y,y0,drape);
    float d=-y;
    float sweepY=smoothstep(1.24,1.94,d)*(1.-smoothstep(2.48,3.91,d));
    float shoulder=1.-smoothstep(1.7,2.88,d);
    float moving=x-(.032*cloth.z+.022*cloth.y+.004*cloth.x*sc)*sweepY;
    vec2 lookup=vec2(.5+moving/3.4,(d-1.1)/4.4);
    float z=texture2D(rest,lookup).r;
    z+=sweepY*(.017*cloth.x+.022*x*cloth.z+.038*x*cloth.y);
    z+=shoulder*(-.066*turn*x+.065*nod+.018*sc*follow);
    float crest=.023*pow(max(0.,sin(st.x*3.14159)),.82)*(1.-wisp);
    float clearance=.009+crest+.011*loose+.016*abs(follow)
      +looseEnd*(freeFall*.33+.26*waves)+wisp*(.024+.084*wind+.077*looseEnd);
    // The bend is spread over the neck, with a shallow ease-in to the
    // fabric. Past the belt the tip carries through the swing freely.
    vec3 stem=(into*vec4(p,1.)).xyz;
    float relax=smoothstep(.02,1.785,down);
    float freeZ=mix(stem.z,.91*p.z+.037*abs(turn)+.013*wind,relax);
    float touch=smoothstep(.86,2.346,down);
    float arch=.532-.18*(abs(moving)-.6)+.06*smoothstep(2.34,4.65,d);
    float span=smoothstep(2.26,3.93,d);
    float contactZ=mix(z,arch,span)+clearance+.009*span;
    float floorZ=z+.009+crest*.51;
    float target=mix(freeZ-.034*tuck,contactZ,touch)+fly*(.025+.022*gustLine+.071*wind);
    float diff=target-floorZ;
    target+=.5*(sqrt(diff*diff+.0039)-diff)*smoothstep(1.24,1.72,d);
    pos=(outOf*vec4(x,y,target,1.)).xyz;
  }
  if(lock.w>5.7 && lock.w<6.5){
    float h=st.y;
    float bend=h*h;
    float wave=sin((t-h*.136)*2.25+lock.x*.51)+.28*sin(3.52*t-.91*h+lock.x);
    float sway=.0125*wave+.014*wind*wave+.042*follow-.027*wind;
    pos.x+=sway*bend;
    pos.y+=bend*(.008*wave-.017*nod);
    pos.z+=.007*bend*wave;
    pos.z-=(.085+.029*step(62.5,id))*smoothstep(-.051,.437,p.y);
    pos.z-=.035*exp(-pow(abs(p.y+.068)*4.5,2.));
  }
  // Nest the upper ends of the rear sweep inside the scalp.
  // Tangent continuation keeps the outline round in a three-quarter turn.
  if(lock.w>=1.5 && lock.w<=5.) {
    vec2 radial=(pos.xz+vec2(0.,.101))/vec2(.971,1.046);
    float s=max(.0,p.y-.065)/1.342;
    float roof=sqrt(max(.01,1.-s*s));
    float h=max(0.,.28-p.y);
    float radius=roof-.008+.159*h*h+.093*h;
    float excess=length(radial)-radius;
    radial*=1.-.5*(excess+sqrt(excess*excess+.00084))/max(.1,length(radial));
    pos.xz=radial*vec2(.971,1.046)-vec2(0.,.101);
  }
  pos.y-=.069*max(0.,p.y-.072)+.069*smoothstep(.634,1.424,p.y);
  n=normalize(normalMatrix*normal);
  vec4 mv=modelViewMatrix*vec4(pos,1.);
  eye=-mv.xyz;
  gl_Position=projectionMatrix*mv;
 }`;
 const pix=`varying vec3 n,eye,p;varying vec4 w;varying vec2 st;
 uniform float t,mate,sky;
 uniform sampler2D atlas;
 float stroke(float dx,float halfwidth,float soft){
   float f=max(soft,min(.17,.58*fwidth(dx)));
   return 1.-smoothstep(halfwidth-f,halfwidth+f,abs(dx));
 }
 void main(){
   vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
   float u=st.x,v=st.y,id=w.x;
   float cap=1.-step(.5,w.w);
   float curtain=1.-step(.4,abs(w.w-4.));
   bool fine=(w.w>1.5 && w.w<3.5)||w.w>6.5;
   float strand=1.-cap-curtain;
   float brow=smoothstep(-.37,.36,p.y);
   float facing=abs(dot(N,normalize(eye)));
   float key=dot(N,normalize(vec3(.62,.69,.31)));
   float facingLight=smoothstep(.05,.88,key);
   float blue=.43+.21*sin(1.731*id)+.094*cos(id*.97);
   // Long uninterrupted fields of black. The few accents are bound to the
   // sweep of the hair, rather than a repeating reflection on each strand.
   vec3 ink=vec3(.022,.024,.045);
   vec3 coal=vec3(.039,.043,.069)+mate*vec3(.004,.003,.007);
   vec3 bloom=vec3(.111,.137,.207);
   float grouping=cos(p.x*4.3+.38*p.y+.48*p.z);
   vec3 c=coal+vec3(.013,.017,.026)*(.41+.37*grouping+.52*brow)*(.38+.4*facingLight);
   float planeBand=smoothstep(.29,.87,abs(p.x));
   float broadStroke=.32+.31*cos(6.*p.z-.717*p.y+.77*p.x);
   float lightArc=smoothstep(.15,.94,.41+key*.697);
   c+=bloom*.118*broadStroke*planeBand*lightArc;
   float low=1.-smoothstep(-2.1,-.09,p.y);
   float gather=sin(.83*p.y+id*2.11);
   if(strand>.1 && !fine){
     float trough=stroke(u-.064-.016*gather,.046,.024);
     float line=stroke(u-.129-.026*gather,.009,.009);
     float sweep=clamp(.61+.41*sin(.733*p.y-.52*id),0.,1.);
     float ridge=stroke(u-.672-.062*gather,.154,.112)*sweep;
     c+=bloom*((.027+.096*blue)*facingLight+.145*ridge)*(.95-.21*low);
     float sliver=stroke(u-.355+.082*sin(1.63*p.y+id*.5),.012,.019);
     float tipLight=pow(max(.0,cos(.96*p.y+1.79*id)),2.8);
     c+=vec3(.084,.113,.174)*sliver*tipLight*(.21+.32*lightArc);
     c=mix(c,ink,.44*trough+.29*line);
     float wand=stroke(u-.79+.093*gather,.008,.013);
     float daub=pow(max(.0,sin(.979*p.y+id*2.317)),3.);
     c+=bloom*(.372*wand*daub*blue);
     c=mix(c,coal,.48*(1.-smoothstep(.0,.54,v))*(1.-brow));
   }
   if(curtain>.1){
     float angle=u*34.+.23*sin(6.*u-.65*p.y)+.14*cos(9.*u+.77*p.y);
     float pen=stroke(fract(angle)-.5,.041,.018);
     c+=bloom*.042*(1.+sin(angle*.966))*(.43+.32*key);
     c=mix(c,ink,pen*.45);
   }
   // Preserve the painted centre part and the shape of the hairline,
   // allowing only dark pigment through at the edge of the forehead.
   float x=sign(p.x)*min(323.,abs(p.x)*318.);
   float front=smoothstep(.06,.526,p.z);
   float y=clamp(393.-p.y*333.-16.*(1.-smoothstep(.493,.86,p.y))*smoothstep(.38,.73,p.z)
       +(1.-smoothstep(.08,.69,p.z))*42.,3.,353.);
   vec3 col=texture2D(atlas,vec2((459.+887.*mate+x)/1774.,1.-y/887.)).rgb;
   float inkLimit=1.-smoothstep(.257,.364,max(col.r,col.g));
   float coat=inkLimit*front*smoothstep(.093,.334,p.y);
   float tint=exp(-pow(abs(p.y-.092)*1.23,2.));
   c+=vec3(.013,.019,.032)*planeBand*tint*(1.-front)*smoothstep(.04,.81,key);
   float hairline=smoothstep(.425,.657,p.y);
   coat*=mix(.79,.97,hairline);
   c=mix(c,min(col,vec3(.208,.233,.342))*vec3(.914,.969,1.018),coat);
   // Sparse tapered strokes of cool light along the volume, with a
   // narrow broken rim on the windward edge. No white streaks down the length.
   float graze=1.-smoothstep(.049,.229,facing);
   float rim=graze*smoothstep(.245,.852,key);
   float right=smoothstep(.08,.92,N.x);
   float rain=sky*smoothstep(.284,.893,-N.x);
   float upper=smoothstep(-1.735,.637,p.y);
   float hairRim=(.352+.87*upper)*(.62+.64*right);
   c+=vec3(.166,.248,.375)*rim*hairRim;
   // Rim light breaks at the separation between the back locks, with a
   // single soft-edged streak on their outer turn.
   if(w.w==5.){
     float taper=pow(max(0.,cos(1.04*p.y+.917*id)),2.);
     float contour=stroke(u-.787+.092*cos(2.415*v+id),.011,.021);
     float arcTint=.28+.65*lightArc;
     c+=vec3(.098,.153,.254)*contour*arcTint*taper;
   }
   c+=sky*vec3(.027,.052,.088)*(.2+.5*upper)*smoothstep(-.23,.61,.32-N.x);
   c+=rain*vec3(.079,.159,.228)*graze*(.37+.61*upper);
   if(fine){
      float h=pow(max(0.,cos(v*7.61+id*.745)),2.);
      float sheen=(w.w>2.4 && w.w<3.5 || abs(w.w-8.)<.2||abs(w.w-10.)<.2)?.26+.64*h:.042+.076*h;
      c=mix(ink,vec3(.251,.346,.485),sheen*(.63+.18*facingLight+.19*sky));
   }
   if(w.w>5.7 && w.w<6.5){
      float f=stroke(u-.684-.089*sin(3.1*v),.013,.013);
      float flank=stroke(u-.08,.047,.047);
      c=mix(c,ink,.68*flank);
      c+=f*bloom*.15*(1.-v);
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
 // Uniform cubic B-splines keep curvature continuous where the hair meets the
 // shoulder. The groups use a shared path and open gradually near the ends.
 function path(points,t){
   let n=points.length-1,z=Math.min(n-1e-7,t*n),i=Math.floor(z),f=z-i,h=1-f;
   let w0=h*h*h,w1=4+f*f*(3*f-6),w2=4+h*h*(3*h-6),w3=f*f*f;
   let A=points[i?i-1:0],B=points[i],C=points[i+1],D=points[Math.min(n,i+2)];
   return B.map((_,j)=>(w0*A[j]+w1*B[j]+w2*C[j]+w3*D[j])/6);
 }
 // A single, full mantle behind the neck; a subtle variation in the
 // section widens toward the back. The outer contour carries the gesture.
 function mantle(a,t){
   const z=cos(a),s=sin(a);
   const [rx,ry,rz,travel]=path([
     [.48,.913,.56,-.068],[.83,.637,.91,-.102],[.973,.286,1.035,-.107],
     [1.002,-.169,1.092,-.143],[1.058,-.755,1.116,-.231],
     [1.126,-1.431,1.077,-.526],[1.205,-2.19,.985,-.891],
     [1.283,-3.23,.94,-1.046],[1.397,-4.34,.851,-1.18],
     [1.469,-5.48,.788,-1.19],[1.53,-6.61,.684,-1.39]],t);
   const wave=(.014*sin(19*a+.9*ry)+.017*cos(a*12-.66*ry))*Math.min(1,t*2);
   return [(rx+wave)*s+.048*t*sin(3*a+5*t),ry-(.44+.304*cos(13*a)+.181*sin(27*a))*pow(t,4),
     (rz+wave)*z+travel-.172*s*s*Math.min(1,Math.max(0,-ry)*.83)];
 }
 strip(176,92,(u,v)=>mantle(1.302+(2*PI-2.604)*u,v),.61,.39,76,4);
 function lockTube(q,width,id,loose,side,group,tilt=.36){
   const thin=group===2||group===3||group>=7;
   const rows=thin?104:111,cols=thin?6:14;
   const guide=Array.from({length:rows+1},(_,i)=>{
     const s=i/rows,point=path(q,s);
     const v=new V(...point),a=new V(...path(q,Math.max(0,s-.0008))),b=new V(...path(q,Math.min(1,s+.0008)));
     const axis=b.sub(a).normalize();
     const d=new V(1,0,-side*(tilt+.117*sin(s*3.57+id*.76)));
     d.addScaledVector(axis,-axis.dot(d)).normalize();
     const front=new V().crossVectors(axis,d).normalize();
     if(front.z<0)front.negate();
     return [v,d,front];
   });
   strip(cols,rows,(u,v)=>{
     const [pt,d,normal]=guide[Math.round(v*rows)];
     let arc=pow(sin(PI*(.001+v*.998)),thin?.46:.48);
     let taper=arc*(1.-pow(v,5.5))*(thin?1.:1.18-.18*v);
     // Round the fine locks so that they keep their width when seen edge-on.
     if(thin){
       const radius=width*.434*taper;
       return pt.clone().addScaledVector(d,radius*cos(u*2*PI))
          .addScaledVector(normal,radius*sin(u*2*PI)).toArray();
     }
     const out=pt.clone().addScaledVector(d,width*(u-.5)*taper);
     out.addScaledVector(normal,.124*width*taper*(1.-(2.*u-1.)**2));
     return out.toArray();
   },id,loose,8,group);
 }
 for(let side of [-1,1]){
   const s=side;
   // Broad volumes overlap in the direction of the fall; no short ends
   // stop at the seam behind the ear.
   for(let j=0;j<6;j++){
     const f=j/5,a=1.26+1.495*f;
     let q=Array.from({length:14},(_,i)=>{
       let u=i/13,phi=a+.035*sin(4.7*u+2.436*j);
       if(s<0)phi=2*PI-phi;
       let [x,y,z]=mantle(phi,u);
       let w=Math.sin(2.29*j+.45*s);
       return [x+s*(.021+.042*u+.04*w*u),y-(.27+.28*w)*u*u,z-.041-.039*u];
     });
     lockTube(q,.25+.089*f,100+side*17+j,.41+.045*j,s,5,.22+.68*(1-f));
   }
   // Soft silhouette breaks outside the main mass. Most flyaway hairs
   // stay in the group until just below the ear.
   for(let j=0;j<4;j++){
     const f=j/3,l=1.76*j+2.23*side;
     const q=[[.715,.715,.209],[.945,.387,.094],[1.009,-.126,-.033],
        [1.069+.026*cos(l),-.699,-.209-.17*f],[1.211+.097*cos(l),-1.507,-.499-.294*f],
        [1.382+.211*cos(l),-2.391,-.954-.371*f],[1.547+.308*cos(l),-3.443,-1.041-.421*f],
        [1.728+.41*cos(l),-4.96,-1.168-.263*f],[1.881+.447*cos(l),-6.485,-1.11]].map(([x,y,z])=>[s*x,y,z]);
     lockTube(q,j===0?.083:.009+.003*f,152+13*s+j,.75+.147*j,s,j===0?5:j===2?3:2,.51);
   }
   // An opaque temple sweep attends the ear, continuing behind the neck.
   for(let j=0;j<3;j++){
     const f=j*.5;
     const q=[[.265,.999,.371],[.632,.816,.552],[.803+.087*f,.416,.405-.208*f],
       [.835+.142*f,.067,.337-.247*f],[.847+.154*f,-.375,.249-.251*f],
       [.87+.161*f,-.819,.122-.276*f],[.875+.218*f,-1.387,-.227-.318*f],
       [.95+.233*f,-1.987,-.57-.363*f],[1.061+.236*f,-2.851,-.895-.372*f],
       [1.188+.223*f,-4.494,-1.1-.299*f],[1.255+.224*f,-5.447,-1.318-.253*f]].map(([x,y,z])=>[s*x,y,z]);
     lockTube(q,.283-.061*f,74+4*s+j,.39+.08*f,s,5,1.39);
   }
   // Long face-framing locks. A narrow underside follows the same
   // path as the top lock, so the curve reads as one mass from the side.
   function curtain(f,offset=0){
     const lean=.019*sin(f*4.83+s*.765);
     return [[.192,.85,.565],[.386,.81,.646],[.524+.091*f,.585,.637-.091*f],
       [.608+.112*f,.251,.535-.089*f],[.643+.151*f,-.177,.47-.086*f],
       [.669+.172*f,-.611,.464-.022*f],
       [.64+.203*f,-1.067,.483-.029*f],
       [.602+.243*f,-1.61,.537-.042*f],[.517+.315*f+lean,-2.267,.608-.059*f],
       [.525+.417*f+lean,-2.977,.664-.057*f],[.605+.403*f,-3.716,.632-.065*f],
       [.683+.513*f,-4.523-.11*f,.724-.047*f],[.739+.508*f,-5.203-.367*f,.682],
       [.79+.545*f,-5.772-.57*f,.63]].map(([x,y,z],i)=>[s*(x+offset*Math.min(1,i*.32)),y,z]);
   }
   for(let j=0;j<3;j++){
     const f=j*.507;
     lockTube(curtain(f),[.148,.206,.166][j],32+j+5*s,.28+.117*j,s,1,.44+.13*f);
   }
   for(let j=0;j<4;j++){
     let q=curtain([0,.3,.86,1.12][j],[-.078,-.009,.055,.074][j]);
     for(let i=3;i<q.length;i++){
       let u=(i-3)/10;
       q[i][0]+=s*(.02+.027*j)*sin(4.24*u+s*j)*Math.sqrt(u);
       q[i][2]+=.027+.051*sin(u*3.71+j)*u;
     }
     lockTube(q,.008+.002*j,21+7*s+j,.67+.087*j,s,j===1?8:7,.41);
   }
   // A pair of thin, wind-caught arcs outside the heavy locks.
   // They separate below the cheek, and return near the shoulder.
   for(let j=0;j<3;j++){
     const f=[.042,.48,.994][j];
     const q=curtain(f,.016*j);
     for(let i=0;i<q.length;i++){
       let h=Math.max(0,Math.min(1,(i-3)/8));
       const roll=Math.sin(PI*h);
       q[i][0]+=s*(j===0?-.017:.013)*roll;
       q[i][2]+=.044*roll;
     }
     lockTube(q,[.008,.012,.009][j],181+side*5+j,[.81,1.06,1.33][j],s,9+j,.413);
   }
   // Fine continuous silhouettes against the luminous sky. Both are
   // rooted within the outer mantle above the ear.
   for(let j=0;j<3;j++){
     const f=j/2,phase=1.416*j+side*1.91;
     const q=[[.83,.527,.136],[.878,.174,.096],[.913,-.247,-.025],
        [1.037,-.623,-.165],[1.213+.047*f,-1.1,-.328-.066*f],
        [1.405+.167*f,-1.62,-.603-.14*f],[1.524+.221*f,-2.265,-.815-.274*f],
        [1.519+.357*f,-3.17,-1.028-.27*f],[1.584+.41*f,-4.434,-1.154-.143*f],
        [1.756+.33*f,-5.925,-1.195]].map(([x,y,z],i)=>[
          s*(x+.104*Math.sin(phase+.51*i)*Math.min(1,i/5)),y,z+.31*Math.sin(phase)*Math.min(1,i/5)]);
     lockTube(q,[.018,.009,.008][j],217+s*5+j,.99+.17*j,s,j===1?3:2,.59);
   }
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
   fringe(61,[[-.233,.808,.593,.026],[-.408,.734,.693,.097],[-.514,.571,.683,.102],
     [-.555,.361,.636,.101],[-.566,.126,.581,.086],[-.56,-.088,.557,.067],
     [-.532,-.251,.526,.053],[-.495,-.379,.518,.027],[-.452,-.467,.526,.002]]);
   fringe(62,[[-.246,.78,.626,.021],[-.375,.69,.717,.043],[-.442,.532,.731,.037],
     [-.48,.351,.688,.036],[-.49,.166,.628,.032],[-.47,-.006,.592,.024],
     [-.419,-.158,.599,.015],[-.371,-.241,.633,.002]]);
   fringe(63,[[.256,.814,.603,.023],[.378,.728,.716,.041],[.463,.589,.712,.066],
     [.508,.419,.687,.064],[.523,.206,.629,.053],[.514,.012,.584,.045],
     [.476,-.157,.565,.028],[.4,-.327,.601,.002]]);
 }
 let b=new T.BufferGeometry();
 b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 b.setAttribute('lock',new T.Float32BufferAttribute(locks,4));b.setIndex(ix);b.computeVertexNormals();
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:vtx,fragmentShader:pix});
 const m=new T.Mesh(b,mat);head.add(m);
 return (t,S)=>{
   head.updateMatrix();
   u.into.value.copy(head.matrix);
   u.outOf.value.copy(head.matrix).invert();
   u.cloth.value.set(S.breath||0,S.stride||0,S.sway||0);
   u.sky.value=S.moon||0;u.t.value=t; for(let k of ['wind','turn','follow','nod','swing'])u[k].value=S[k]||0}
}
