function buildHead(parent,twin) {
 const T=THREE;
 const map=new T.Texture(window.albedo);map.needsUpdate=true;map.anisotropy=4;
 const ring=[
 // Equally smooth transitions from the point of the chin up to the brow.
 [-1.052,.01,.513,.501],[-1.049,.045,.529,.473],[-1.039,.086,.539,.416],
 [-1.003,.145,.535,.329],[-.935,.217,.535,.153],[-.846,.311,.549,-.069],
 [-.775,.385,.572,-.205],[-.733,.424,.589,-.292],[-.703,.454,.596,-.333],
 [-.679,.474,.604,-.37],[-.65,.498,.616,-.407],[-.625,.515,.622,-.442],
 [-.594,.531,.626,-.473],[-.545,.556,.63,-.514],[-.487,.583,.635,-.564],
 [-.441,.602,.645,-.612],[-.406,.617,.651,-.65],[-.387,.624,.654,-.663],
 [-.37,.63,.655,-.682],[-.338,.638,.658,-.716],[-.253,.656,.664,-.781],
 [-.171,.67,.671,-.826],[-.108,.679,.675,-.852],[-.034,.687,.681,-.887],
 [.049,.694,.69,-.905],[.138,.702,.706,-.916],[.223,.714,.72,-.924],
 [.332,.722,.706,-.918],[.492,.711,.653,-.893],[.72,.681,.61,-.824],[.925,.574,.527,-.706],
 [1.086,.391,.398,-.489],[1.193,.2,.15,-.27],[1.23,.01,-.055,-.079]];
 function herm(z,i,k,t){
  let a=z[i][k],b=z[i+1][k],c=z[Math.max(i-1,0)][k],d=z[Math.min(i+2,z.length-1)][k];
  return a+t*.5*((b-c)+t*((2*c-5*a+4*b-d)+t*(3*a-3*b+d-c)));
 }
 // The drawn profile has a hollow at the root, a straight taper, and distinct lip planes.
 // Distances along the central meridian are measured in the local coordinate system of the skull.
 const section=[
   [-.9,.563],[-.72,.609],[-.52,.635],[-.385,.667],[-.246,.692],[-.181,.698],
   [-.124,.691],[-.048,.658],[.012,.643],[.059,.644],[.109,.655],
   [.167,.674],[.241,.705],[.322,.751],[.361,.778],[.377,.783],[.393,.771],
   [.42,.739],[.451,.702],[.474,.686],[.489,.679],[.518,.674],
   [.56,.669],[.6,.671],[.616,.67],[.635,.657],[.65,.652],
   [.677,.65],[.691,.647],[.719,.64],[.743,.625],[.772,.612],
   [.798,.605],[.84,.599],[.955,.582],[1.01,.566],[1.038,.551],[1.052,.513]];
 function ridge(v){
   let i=0;while(i<section.length-2&&section[i+1][0]<v) i++;
   const [l,a]=section[i],[r,b]=section[i+1],j=section[Math.max(0,i-1)],k=section[Math.min(section.length-1,i+2)];
   const x=Math.max(0,Math.min(1,(v-l)/(r-l))),den=r-l;
   const da=(b-j[1])/(r-j[0])*den,db=(k[1]-a)/(k[0]-l)*den;
   return a+x*(da+x*(3*(b-a)-2*da-db+x*(2*(a-b)+da+db)));
 }
 // Sample the cross sections with a smooth longitudinal cubic. The lip
 // seam is a separate function, so smoothing the jaw does not blur it.
 function softRing(i,k,t){
   let a=ring[Math.max(i-1,0)][k],b=ring[i][k],c=ring[i+1][k],d=ring[Math.min(i+2,ring.length-1)][k];
   if(i===0 || i>ring.length-4) return herm(ring,i,k,t);
   let w=1-t;
   const spl=(a*w*w*w+b*(4+t*t*(-6+3*t))+c*(4+w*w*(-6+3*w))+d*t*t*t)/6;
   let blend=Math.min(1,(i+t-1)/2,(ring.length-3-i-t)/2);
   return (1-blend)*herm(ring,i,k,t)+blend*spl
 }
 const verts=[],indices=[],uv=[],weights=[],n=288,h=(ring.length-1)*7;
 for(let j=0;j<=h;j++){
  let q=Math.min(ring.length-2,Math.floor(j/7)),a=j/7-q;
  let [y,rx,f,b]=[0,1,2,3].map(i=>softRing(q,i,a));
  const meridian=ridge(-y);
  for(let u=0;u<=n;u++){
   let t=(u/n-.5)*Math.PI*2, cs=Math.cos(t),sn=Math.sin(t);
   let plane=(f+b)*.5;
   let x=sn*rx,press=.245+.14/(1+Math.exp(-14*(y+.6)));
   let z=plane+cs*(f-plane)*(1+(cs>0?press*(1-cs)*cs:0));
   let ex=(x,y)=>Math.exp(-x*x-y*y), pinch=0;
   if(cs>=0){
    let ax=Math.abs(x);
    const d=-y;
    const fade=(a,b)=>{const p=Math.max(0,Math.min(1,(d-a)/(b-a)));return p*p*(3-2*p)};
    const nasal=fade(-.14,.12)*(1-fade(.47,.519));
    const lip=fade(.484,.545)*(1-fade(.726,.804));
    const w=.254-.116*nasal-.079*lip;
    // Blend the nasal flanks into the cheeks without forming a second ridge.
    const midline=(meridian-f)*ex(x/w,0)*fade(-.9,-.61);
    const wing=.010*ex((ax-.077)/.052,(d-.435)/.038);
    const brow=.004*ex((ax-.313)/.237,(y-.142)/.117);
    const orbit=-.017*ex((ax-.31)/.196,(y-.014)/.149);
    const eye=.013*ex((ax-.322)/.142,(y+.011)/.099);
    // Keep a continuous transition into the cheek, even when the far
    // temple becomes the silhouette in a three-quarter view.
    const cheek=.007*ex((ax-.317)/.262,(y+.21)/.273);
    const bow=.008*ex((ax-.039)/.029,(d-.606)/.03);
    const rebate=-.014*ex((ax-.139)/.062,(d-.642)/.047);
    z+=midline+wing+brow+orbit+eye+cheek+bow+rebate;
    // Set the eye just behind the brow, with a long falloff before the
    // lateral cheek. Keep the sagittal plane of the nose independent.
    const socket=.021*ex((ax-.302)/.234,(y-.039)/.149)
                   +.004*ex((ax-.235)/.29,(y-.105)/.118);
    z-=socket*fade(-.215,-.097)*(1-fade(.127,.328))*Math.min(1,cs*2.1);
    // Let the lip plane and chin recede together, with just a little
    // extra recession at the tip of the chin. Keep the lip seam intact.
    const setback=.014*fade(.468,.597)+.006*fade(.745,.987);
    z-=setback*fade(.34,.53)*Math.min(1,cs*1.65);
    x*=1+(twin?.011:0)*Math.exp(-Math.pow((y+.42)/.66,2))
   }
   // Shorten the midface and mandible below the eye line; keep orbital aperture intact.
   const below=v=>.5*(v+Math.sqrt(v*v+.00094));
   const ySculpt=y+.161*below(-y-.049)+.100*below(-y-.392)+.042*below(-y-.72)-.063*below(y-.18);
   const fullness=1+.006*ex(0,(y+.264)/.43)-.019*ex(0,(y+.652)/.21)+.036*ex(0,(y+.888)/.158);
   verts.push(x*fullness,ySculpt,z);uv.push(x,y);
   let mixJaw=Math.max(0,Math.min(1,(-y-.605)/.097));
   weights.push(mixJaw*mixJaw*(3-2*mixJaw));
   if(j<h&&u<n){let i=j*(n+1)+u;indices.push(i,i+1,i+n+1,i+1,i+n+2,i+n+1)}
  }
 }
 // Fair the long curves of the cheek towards the mandibular angle.
 // Average only x and z on a fixed meridian, with true vertical distance
 // as kernel radius. Protect the lip profile and the entire nasal bridge.
 const base=verts.slice();
 const Y=j=>base[3*j*(n+1)+1];
 for(let j=1;j<h;j++){
   const y=Y(j);
   if(y<-.795||y>.188)continue;
   const clamp=v=>Math.max(0,Math.min(1,v));
   const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
   const mix=smooth((.188-y)/.153)*smooth((y+.795)/.153);
   const kernel=[];
   let weight=0;
   for(let k=1;k<h;k++){
     const dy=Y(k)-y;
     if(Math.abs(dy)>.175)continue;
     const w=Math.exp(-Math.pow(dy/.083,2))*(Y(k+1)-Y(k-1));
     weight+=w;kernel.push([3*(k-j)*(n+1),w]);
   }
   for(let i=0;i<=n;i++){
     const f=3*((n+1)*j+i),ax=Math.abs(base[f]);
     const strength=.88*mix*smooth((ax-.129)/.213)*smooth((base[f+2]+.135)/.28);
     if(strength<=0)continue;
     let X=0,Z=0;
     for(let m=0;m<kernel.length;m++){
       const [off,w]=kernel[m];
       X+=w*base[f+off];Z+=w*base[f+off+2];
     }
     verts[f]+=strength*(X/weight-base[f]);
     verts[f+2]+=strength*(Z/weight-base[f+2]);
   }
 }
 let geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('w',new T.Float32BufferAttribute(weights,1));geo.setIndex(indices);geo.computeVertexNormals();
 const U={moon:{value:0},act:{value:new T.Vector4()},p:{value:map},jaw:{value:0},lid:{value:0},mate:{value:twin?1:0},brow:{value:0},gaze:{value:new T.Vector2()},rounded:{value:0},soft:{value:0}};
 const vert=`varying vec3 nn, v;varying vec2 q;uniform float jaw,brow,rounded;uniform vec4 act;attribute float w;
 varying float viewYaw;void main(){viewYaw=normalize(modelViewMatrix[0].xyz).z*.92;q=uv;vec3 pos=position;float d=-uv.y,ax=abs(uv.x);
 float p=smoothstep(.883,.995,abs(viewYaw)/.92);
 // Keep the edge of the philtrum in front of the opening as the jaw descends.
 float center=exp(-pow(ax/.107,2.));
 float bottom=exp(-pow(abs(d-.696)/.041,2.));
 float top=exp(-pow(abs(d-.612)/.026,2.));
 pos.z+=center*jaw*(.014*top+.017*bottom)+.008*center*bottom;
 pos.y+=center*jaw*.019*top;
 pos.y-=w*jaw*.052;
 pos.z-=w*jaw*(.016+.005*center);
 pos.z-=p*.003*exp(-pow(abs(d-.775)*14.,2.))*center;
 pos.y-=p*.006*smoothstep(.82,1.044,d)*smoothstep(.29,.55,pos.z);
 float corner=act.x, skew=act.y, tight=act.z, press=act.w;
 float flank=sign(uv.x);
 float front=smoothstep(.05,.39,pos.z);
 float expression=clamp(corner+.18*skew*flank,-1.,1.);
 // Continuous deformations on the mesh for the lip corners, masseter,
 // cheek pad and upper orbital ridge. The color follows the same vertices.
 float mouth=exp(-pow(abs(ax-.164)/.108,2.)-pow(abs(d-.628)/.096,2.))*front;
 float lowerOrb=exp(-pow(abs(ax-.339)/.202,2.)-pow(abs(d-.128)/.113,2.))*front;
 float browBone=exp(-pow(abs(ax-.278)/.204,2.)-pow(abs(d+.153)/.105,2.))*front;
 float cheekPad=exp(-pow(abs(ax-.438)/.167,2.)-pow(abs(d-.353)/.218,2.))*front;
 pos.x+=flank*((.008*expression-.019*rounded)*mouth+.006*cheekPad*tight);
 pos.y+=mouth*(.016*expression-.005*jaw)+.008*tight*lowerOrb+.014*browBone*(brow+skew*flank)+.011*cheekPad*corner;
 pos.z+=mouth*(.011*rounded-.008*corner)+.006*tight*lowerOrb+.008*cheekPad*(tight+corner);
 pos.z+=front*exp(-pow(abs(d-.651)/.072,2.)-pow(ax/.142,2.))*(.019*rounded-.012*press);
 pos.x*=1.-.009*jaw*w;
 vec4 mv=modelViewMatrix*vec4(pos,1.);nn=normalMatrix*normal;v=-mv.xyz;gl_Position=projectionMatrix*mv;}`;
 const frag=`varying vec3 nn,v;varying vec2 q;uniform sampler2D p;uniform vec4 act;
 varying float viewYaw;uniform float moon,jaw,lid,mate,brow,rounded,soft;uniform vec2 gaze;
 vec3 pal(vec2 st){return texture2D(p,vec2((st.x+459.+887.*mate)/1774.,1.-st.y/887.)).rgb;}
 float zone(float d,float r,float a){return 1.-smoothstep(r-a,r+a,d);}
 void main(){
 vec3 N=normalize(nn),V=normalize(v);float e=abs(dot(N,V));float key=dot(N,normalize(vec3(.83,.21,.45)));
 float cy=q.y;float xx=q.x;
 float oblique=smoothstep(.881,.983,abs(viewYaw)/.92);float x=xx*352.;float y=390.-cy*(cy>0.?329.:352.);
 // Preserve lip length and a distinct profile of the near eye in perspective.
 float mLip=zone(abs(y-613.),35.,21.);
 x*=1.-.208*oblique*mLip;
 y+=oblique*mLip*pow(min(abs(x)/65.,1.),1.7)*5.;
 float orbit=zone(abs(y-362.),72.,25.);
 x=mix(x,sign(x)*(abs(x)*.947-7.),oblique*orbit*smoothstep(.08,.2,abs(xx)));
 // temple boundary. Preserve drawn cheeks and fade before the hairline.
 float span=181.-max(0.,y-510.)*.21-max(y-575.,0.)*.721;
 span=clamp(span,21.,185.);
 x=clamp(x,-span,span);
 float a=abs(x);float M=mate;
 float eyes=zone(abs(y-390.),40.,9.)*zone(abs(a-120.),72.,6.)*zone(abs(xx),.514+.073*oblique,.038);
 vec2 offset=vec2(0.);
 float sideBrow=act.y*sign(xx);
 float archTension=act.z+.146*sideBrow;
 float innerBrow=(brow+sideBrow)*(1.19-.79*smoothstep(52.,168.,a));
 offset.y+=zone(abs(y-331.),15.,22.)*zone(abs(a-116.),74.,18.)*innerBrow*11.;
 vec3 color=pal(vec2(x,y)+offset);color=mix(color,pal(vec2(sign(x)*117.,y)),oblique*zone(abs(y-518.),48.,40.)*smoothstep(.296,.431,abs(xx)));
 // Fade the painted hair shadow out before its hard corner. The new
 // shading below comes from the shape of the cheek and the hair curtain.
 float jawFeather=smoothstep(.338,.438,abs(xx)+.014*cy)*smoothstep(418.,452.,y);
 color=mix(color,pal(vec2(sign(xx)*min(108.,span),y)),jawFeather);
 color=mix(color,vec3(.715,.677,.745),smoothstep(.481+oblique*.018,.559+oblique*.031,abs(xx)));
 // Edge shading where skin recedes at the cheek.
 // Feather skin underneath the brow and around the far jaw. A soft
 // graded wash replaces the baked triangular shadow near the eye.
 float wedge=zone(abs(y-364.),20.,19.)*zone(abs(a-39.),25.,23.);
 float stopBrow=340.-innerBrow*9.;
 wedge*=smoothstep(stopBrow+2.,stopBrow+14.,y);
 vec3 underBrow=pal(vec2(78.,457.))-vec3(.088,.092,.079)*zone(abs(y-stopBrow-13.),12.,22.);
 color=mix(color,underBrow,.81*wedge);
 float upper=smoothstep(.3,.56,cy);
 float shadow=smoothstep(.48,.67,abs(xx));
 vec3 skin=vec3(.713,.684,.774);
 color=mix(color,skin,.61*shadow*(1.-eyes));
 // Carefully fit an eye aperture to each orbital surface.
 if(eyes>.001){
   float dx=(a-120.)/66.;
   float local=clamp(dx,-1.,1.);
   float arch=sqrt(max(.0,1.-local*local));
   float bottom=392.-8.*local+(11.+11.*M-(4.2+M*2.5)*archTension)*arch;
   float top=388.-9.*local-(12.3+8.7*M-(4.1+M)*archTension+1.4*innerBrow)*arch+oblique*(1.7*arch+5.*local);
   float close=clamp(lid+sign(x)*.12*lid*(1.-lid),0.,1.);
   float btm=bottom+oblique*(.55+1.7*local)-close*(3.+6.*M)*arch;
   float tp=mix(top,btm,close);
   float aperture=zone(abs(dx),1.,.018)*smoothstep(tp-1.,tp+.35,y)*(1.-smoothstep(btm-.6,btm+1.,y));
   float dxEye=x-(sign(x)*(108.8+M*3.2-1.*oblique)+gaze.x*24.5);
   float dyEye=y-(383.+M*5.+gaze.y*13.);
   float rr=length(vec2(dxEye*(1.+oblique*.492),dyEye*(1.18-.18*M)));
   float iris=zone(rr,29.4+.6*M,1.);
   vec3 white=mix(vec3(.345,.361,.479),vec3(.747,.762,.842),smoothstep(-1.,14.,y-tp));
   vec3 ink=vec3(.021,.025,.037)+M*vec3(.146,.172,.213)*smoothstep(-.2,24.,dyEye)*smoothstep(10.,16.,rr);
   ink*=1.-.48*smoothstep(25.,29.,rr);
   ink+=M*.88*zone(length(vec2(dxEye+3.,dyEye+7.)),4.42,.85);
   vec3 ball=mix(white,ink,iris);
   float stroke=zone(abs(y-tp+2.*arch),1.+3.8*arch,.82)*zone(abs(dx),1.041,.031);
   float bottomLine=zone(abs(y-btm),1.1,.7)*zone(abs(dx),.98,.052);
   float sh=(1.-smoothstep(top-12.,top-7.,y))*.05+.089*smoothstep(top-22.,top,y);
   vec3 base=pal(vec2(clamp(x,-167.,167.),432.+min(16.,abs(y-402.)*.17)))-vec3(sh,sh,sh*.78);
   vec3 inside=mix(base,ball,aperture);
   inside=mix(inside,vec3(.032,.026,.061),max(stroke,bottomLine*.83));
   float fill=eyes*zone(abs(dx),1.,.032)*smoothstep(min(top-15.,359.-9.*M),min(top-6.,368.-10.*M),y)*(1.-smoothstep(max(bottom+2.,406.+9.*M),max(bottom+8.,412.+10.*M),y));
   float eyelid=zone(abs(y-top+10.+1.8*arch),.59,.85)*zone(abs(dx),.986,.072)*(.74-.5*close);
   float waterLine=zone(abs(y-btm-4.8),.82,.98)*zone(abs(dx-.38),.42,.21)*(.64-.47*close);
   inside=mix(inside,vec3(.208,.161,.233),max(eyelid,waterLine*.43));
   inside-=.031*zone(abs(y-btm-4.9),2.6,3.6)*arch;
   color=mix(color,inside,fill);
 }
 // The short end of the eyelid recedes against the bridge in profile.
 // Both ends of the aperture meet at the same point when he blinks.
 float side=smoothstep(.756,.872,abs(viewYaw)/.92)*(1.-M);
 float ax=abs(xx);
 if(side>.001 && ax<.65 && y>269. && y<472.){
   float turn=oblique;
   float u=(mix(.528,.56,turn)-ax)/mix(.377,.4,turn);
   float s=clamp(u,0.,1.);
   float blink=clamp(lid,0.,1.);
   float c=sin(3.14159265*s);
   float fdx=1.-s*2.;
   float curve=sqrt(max(.0,1.-fdx*fdx));
   float a1=mix(388.-9.*fdx-12.3*curve,368.5+28.*s-2.6*c+3.1*s*s*s*s,turn);
   float fan=smoothstep(.0,.73,s)*(1.-smoothstep(.72,1.,s));
   float width=mix(4.+fdx+23.3*curve,21.*c+9.8*fan,turn);
   a1+=archTension*3.5*c;
   float a2=a1+width-8.9*archTension*c;
   float lower=a2-blink*(6.*c+1.*fan);
   float lash=mix(a1,lower,blink);
   float arch=smoothstep(.017,.41,s)*(1.-smoothstep(.63,1.07,s));
   float inEye=smoothstep(-.014,.012,u)*(1.-smoothstep(.99,1.016,u));
   float openness=smoothstep(lash-.7,lash+.75,y)*(1.-smoothstep(lower-.8,lower+.85,y))*inEye;
   float g=clamp(mix(.54,.504,turn)-sign(x)*gaze.x*(.148+.089*turn),.24,.806);
   float z=abs(u-g-.045*(y-387.)/32.);
   float ir=length(vec2(z*mix(119.,143.,turn),(y-385.-gaze.y*12.)*mix(.91,.68,turn)));
   vec3 porcelain=mix(vec3(.372,.365,.447),vec3(.855,.853,.91),smoothstep(1.,13.,y-lash));
   vec3 irisInk=mix(porcelain,vec3(.019,.023,.041),zone(ir,26.,.91));
   float creaseA=zone(abs(y-a1+10.+3.*c),.81,.91)*inEye*(1.-blink*.66);
   float creaseB=zone(abs(y-a1+6.+6.*c),.44,.87)*inEye*arch*(1.-blink*.66);
   float water=zone(abs(y-lower),.78,.83)*inEye*(1.-smoothstep(.865,.965,u));
   float lidInk=zone(abs(y-lash+1.3*arch),.84+2.46*arch,.89)*inEye;
   float b=(.559-ax)/.462;
   float hairline=mix(325.+13.*b+3.*b*b,321.+b*(13.+17.*b),turn)-(brow+sideBrow)*11.;
   float bw=smoothstep(-.16,.58,b)*clamp((1.-b)/.324,0.,1.);
   float browInk=zone(abs(y-hairline),.32+5.96*bw,.912)*smoothstep(-.15,.15,b)*(1.-smoothstep(.981,1.019,b));
   float browEdge=zone(abs(y-hairline+2.75+4.7*bw),.43,.86)*smoothstep(.278,.631,b)*(1.-smoothstep(.827,1.06,b));
   float socket=zone(abs(y-a1+7.),13.,17.)*zone(abs(u-.67),.29,.39);
   float valley=zone(abs(y-371.),22.,24.)*zone(abs(u-.9),.087,.13);
   float s1=zone(abs(y-lower-2.9),3.,8.)*inEye;
   vec3 base=vec3(.769,.73,.803)-(.085*socket+.11*valley+.063*s1)*vec3(1.,1.,.91);
   base=mix(base,vec3(.16,.145,.191)+.058*sin(u*319.+.47*y),max(browInk,.68*browEdge));
   base=mix(base,vec3(.229,.204,.244),max(.88*creaseA,.53*creaseB));
   base=mix(base,irisInk,openness);
   base=mix(base,vec3(.066,.059,.092),water*.84);
   base=mix(base,vec3(.018,.016,.036),lidInk);
   float local=zone(abs(y-373.),65.,19.)*zone(abs(ax-.324),.267,.051);
   color=mix(color,base,side*local);
 }
 // Inking follows the moving lip seam, including rounded corners and
 // a small reflected edge on the lower lip even while he is listening.
 if(abs(y-617.)<63. && a<112.){
   float speak=clamp(jaw,0.,1.);
   float corner=act.x;
   float shut=act.w;
   float r=59.6-13.7*rounded-3.1*jaw+3.4*corner+.66*mate-3.1*shut;
   float u=x/r;
   float f=min(1.,abs(u));
   float arch=pow(max(0.,1.-u*u),.81-.33*rounded-.06*jaw);
   float cupid=exp(-pow(abs(f-.28)*5.3,2.));
   float taper=smoothstep(.52,.96,f);
   float asym=act.y*u*.84;
   float line=614.6+(.66*cos(7.2*f)-.74*cupid)*(1.-.86*speak)+1.41*f*f-6.4*corner*f*f-.91*soft*f*f-asym-1.34*shut;
   float gap=pow(max(.0,speak),.79);
   float y0=line-(9.1*gap+1.7*rounded)*arch;
   float y1=line+(21.9*gap+2.7*rounded)*arch;
   float edge=zone(f==1.?abs(u):f,1.,.025);
   vec3 flesh=mix(pal(vec2(-89.,587.)),pal(vec2(89.,587.)),smoothstep(-64.,64.,x));
   float vis=zone(abs(y-617.),43.,13.)*zone(a,77.,14.);
   vec3 lips=flesh;
   float lower=zone(abs(y-y1-4.6),2.7,4.8)*arch;
   float upper=zone(abs(y-y0+2.6),1.7+2.35*cupid,4.9)*arch;
   float under=zone(abs(y-y1-25.-f*7.),2.62,3.71)*zone(f,.247,.145);
   lips-=vec3(.064,.122,.109)*upper*(1.-shut*.38);
   lips+=vec3(.026,-.017,-.022)*lower;
   lips-=vec3(.143,.138,.111)*under;
   lips+=vec3(.092,.077,.083)*zone(abs(y-y1-7.7),.92,1.69)*zone(abs(u-.14),.18,.14)*(1.-shut);
   float open=smoothstep(y0-1.,y0+.51,y)*(1.-smoothstep(y1-.48,y1+.67,y));
   float tooth=zone(y-y0,2.81+1.3*arch,1.01)*smoothstep(.185,.538,gap)*(1.-.5*taper);
   vec3 cavity=mix(vec3(.078,.035,.068),vec3(.456,.213,.272),smoothstep(.12,.92,(y-y0)/max(3.,y1-y0))*arch);
   cavity=mix(cavity,vec3(.692,.671,.729),tooth);
   lips=mix(lips,cavity,open*edge);
   float w=.94+.21*cos(f*8.)+.29*cupid+.31*shut+.51*taper;
   float mark=zone(abs(y-y0),w,.85);
   float outline=zone(abs(y-y1),.88,.77);
   lips=mix(lips,vec3(.092,.049,.073),edge*max(mark,outline*(.98-.36*speak)));
   lips-=vec3(.093,.081,.082)*zone(abs(y-line),1.09,2.31)*zone(abs(abs(u)-.96),.052,.091);
   color=mix(color,lips,vis);
 }
 // Let a touch of the light catch the lower lip beyond the ink.
 if(oblique>.001 && abs(y-614.)<63. && ax<.38){
   float yy=390.-cy*352.;
   float l=(ax-.09)/(.245-.037*rounded);
   float f=clamp(l,0.,1.);
   float mouth=sin(f*3.14159265);
   float baseLine=614.+(4.5-7.8*act.x)*f-1.13*sin(3.14*f)+.68*cos(f*9.2);
   float up=baseLine-8.*jaw*mouth;
   float low=baseLine+(24.*jaw+1.)*mouth;
   float guard=smoothstep(.016,.125,l)*(1.-smoothstep(.929,1.018,l));
   float inner=smoothstep(up-.76,up+.76,yy)*(1.-smoothstep(low-.72,low+.72,yy));
   float ink=zone(min(abs(up-yy),abs(low-yy)),.72+.55*mouth,.82);
   float paint=zone(abs(yy-up+1.9),1.8,4.)*mouth;
   float shelf=zone(abs(yy-low-4.),1.37,1.52)*mouth;
   float shade=zone(abs(yy-636.+3.*f),1.7,4.9)*(1.-smoothstep(.014,.544,l));
   vec3 skinTone=vec3(.77,.732,.79)-vec3(.062,.112,.093)*paint-.139*shade;
   skinTone+=vec3(.089,.085,.096)*shelf;
   vec3 interior=mix(vec3(.15,.084,.113),vec3(.68,.661,.678),zone(yy-up,3.5,.79)*smoothstep(.04,.16,jaw));
   skinTone=mix(skinTone,interior,inner*guard);
   skinTone=mix(skinTone,vec3(.097,.066,.109),ink*guard);
   float cover=zone(abs(yy-614.),27.,14.)*zone(ax,.317,.045);
   color=mix(color,skinTone,cover*oblique);
 }
 // A painted shadow mask in facial coordinates. Stable when the camera crosses the nose.
 
 
 float db=abs(xx);
 // In a three-quarter view, keep the near nostril and draw a sloping bridge.
 float phi=abs(viewYaw);
 float threeQ=smoothstep(.15,.79,phi);
 float nearX=xx*sign(viewYaw);
 float ry=-cy;

 // Keep the bridge as a curved dry-brush stroke. The cast shadow has a
 // broad penumbra and a much smaller dark accent just under the nostril.
 if(db<.247 && ry>.076 && ry<.587){
   float band=zone(db,.141,.06)*zone(abs(ry-.329),.181,.058);
   vec3 cleanSkin=mix(pal(vec2(-77.,y)),pal(vec2(77.,y)),smoothstep(-.123,.123,xx));
   color=mix(color,cleanSkin,band);
   float near=xx*(smoothstep(.128,.41,viewYaw)*2.-1.);
   float d=clamp((ry-.1)/.317,0.,1.);
   float noseArc=(.021+.024*sin(2.6*d)*d-.004*d)*mix(1.,.64,threeQ);
   float arc=near-noseArc;
   float ledge=sin(d*3.14159265);
   float sideMark=zone(abs(arc),.0022,.0039)*ledge*ledge;
   float soften=1.-smoothstep(.044,.194,viewYaw)*(1.-smoothstep(.35,.484,viewYaw));
   float bridge=zone(abs(arc+.007),.011,.031)*ledge;
   float low=zone(abs(ry-.449+.17*db),.008,.018)*(1.-smoothstep(.024,.081,db));
   float pulse=smoothstep(.379,.424,ry)*(1.-smoothstep(.438,.485,ry));
   float lift=exp(-pow(abs(ry-.376)*21.,2.)-pow(abs(xx-.017)*39.,2.));
   color-=vec3(.041,.043,.042)*bridge*(1.-oblique)*soften;
   color=mix(color,vec3(.235,.192,.244),sideMark*(.32+.28*threeQ)*(1.-oblique)*soften);
   color-=vec3(.081,.089,.102)*low;
   color*=1.-pulse*zone(db,.069,.034)*(.052+.11*oblique);
   color+=vec3(.064,.066,.071)*lift*(1.-.63*oblique);
   for(int j=0;j<2;j++){
     float s=j==0?-1.:1.;
     float f=(xx*s-.029)/.053;
     float h=.449-.017*f+.052*(f-.646)*(f-.646)+.004*threeQ;
     float mark=zone(abs(ry-h),.0027+.0024*max(.0,sin(f*3.14)),.0036)*zone(abs(f-.5),.44,.146);
     color=mix(color,vec3(.134,.088,.128),mark*(1.-smoothstep(.11,.55,s*viewYaw))*(.84-.53*oblique));
   }
 }
 float lidValley=zone(abs(db-.309),.209,.096)*zone(abs(cy-.075),.055,.045);
 float hollow=zone(abs(db-.317),.193,.097)*zone(abs(cy+.094),.028,.065);
 color*=1.-lidValley*.078-hollow*.039;
 float sublip=zone(abs(cy+.73),.014,.046)*zone(db,.063,.026);
 color*=1.-.068*sublip;
 
 float bone=smoothstep(.16,.66,-cy);
 float drift=.037*sin(cy*3.8+.52);
 float line=xx+(.468-.055*bone)+drift+.078*viewYaw;
 float underJaw=1.-smoothstep(-1.053,-.77,cy);
 // The ink below the painted chin belongs to the reference outline.
 // In a low-angle shot the modeled underside supplies its own contour.
 color=mix(color,vec3(.773,.735,.793),smoothstep(.936,.984,ry));
 
 float cheek=1.-smoothstep(-.045,.063,line);
 float noseLight=zone(abs(x),67.,29.)*zone(abs(y-500.),79.,25.);
 float temple=smoothstep(.435,.525,db-.047*cy+.016*cos(cy*3.1))*(1.-bone*.44);
 float penumbra=1.-smoothstep(-.029,.015,line+.07+.019*cos(cy*4.15));
 float forehead=smoothstep(.483,.629,cy-.063*sqrt(db));
 float tz=abs(xx-.025*viewYaw);
 float grad=smoothstep(.21,.576,tz);
 float sculpt=.37*grad+.24*smoothstep(.43,.73,1.-e)*smoothstep(.18,.38,db);
 float tint=clamp(.27*cheek+.17*penumbra+.41*temple+.36*forehead+sculpt,0.,1.)*(1.-.7*noseLight);
 color*=mix(vec3(.974,.945,.983),vec3(.713,.702,.815),tint);
 color*=1.-.023*upper;
 float halftone=oblique*smoothstep(.259,.393,db)*smoothstep(.091,.232,ry)*(1.-smoothstep(.62,.815,ry));
 color=mix(color,vec3(.765,.706,.796)-vec3(.113,.098,.108)*smoothstep(.297,.63,db),halftone*.93);
 float reflected=smoothstep(.346,.583,db)*(1.-smoothstep(.29,.52,-cy))*smoothstep(.83,.98,key);
 color+=vec3(.016,.027,.037)*reflected;
 float blush=exp(-pow(abs(abs(xx)-.368)*4.53,2.)-pow(abs(cy+.248)*7.85,2.));
 color+=vec3(.046,-.005,-.008)*blush*(1.-.29*temple);
 // Subtle cheek ink and a penumbra with a thin broken reflected rim.
 float edge=(1.-smoothstep(.06,.46,e))*smoothstep(.045,.385,db);
 float mass=smoothstep(-.07,.53,key);
 float hatch=.45+.55*sin(595.*(xx*.83+cy*.52)+4.*sin(xx*19.));
 color*=1.-edge*(.133-.026*hatch)*(1.-mass*.49);
 color*=1.-.061*underJaw;
 float rim=(1.-smoothstep(.12,.26,e))*mass*smoothstep(.07,.29,db);
 color=mix(color,vec3(.807,.829,.939),.55*rim);
 color=mix(color,vec3(.102,.069,.138),.79*(1.-smoothstep(.025,.085,e))*smoothstep(.163,.281,db));
 // Cool reflected light and a single contour of moonlight over the cheek.
 float value=dot(color,vec3(.26,.58,.16));
 float luminance=smoothstep(.123,.62,value);
 // Local gradients across the hairline, under the lower lash, the ears and mouth.
 float browCast=smoothstep(.27,.559,cy+db*.083);
 float veil=smoothstep(.43,.63,db+cy*.074)*(1.-smoothstep(.71,.89,ry));
 float upLight=zone(abs(ry-.367),.216,.139)*zone(abs(xx+.158),.052,.247);
 color*=1.-.076*browCast-.044*veil;
 color+=vec3(.019,.017,.015)*upLight*luminance;
 color+=vec3(.016,-.015,-.011)*zone(abs(ry-.634),.036,.024)*zone(db,.123,.097);
 vec3 fill=vec3(.638,.645,.649)+(.044-.071*mate)*vec3(1.)-.072*smoothstep(.28,.76,abs(viewYaw));
 color=mix(color,vec3(value*.988,value*.994,value*1.095),.445);
 color*=mix(vec3(.88,.88,.93),fill,luminance);
 float gleam=smoothstep(.12,.7,abs(viewYaw))*smoothstep(.09,.34,ry)*(1.-smoothstep(.97,1.07,ry));
 float cut=smoothstep(.07,.55,N.x)*(1.-smoothstep(.085,.326,e));
 float bounce=pow(max(0.,dot(N,normalize(vec3(.96,-.29,.21)))),6.)*smoothstep(-.04,.26,ry);
 float lowLip=zone(abs(ry-.722),.017,.018)*zone(db,.058,.022);
 float edgeLip=zone(abs(ry-.667),.0056,.008)*zone(db,.039,.017);
 color*=(1.-.15*lowLip*(1.-oblique));
 color+=.048*edgeLip*(1.-oblique)*max(0.,1.-jaw*6.);
 float clean=zone(abs(ry-.41),.056,.074)*zone(db,.073,.029);
 float lightEdge=smoothstep(.65,.87,N.x)*smoothstep(.13,.3,ry)*(1.-smoothstep(.971,1.023,ry));
 color+=.031*lightEdge*vec3(.59,.83,1.);
 color+=vec3(.033,.052,.072)*bounce;
 color=mix(color,vec3(.737,.832,.979),gleam*cut*(.94-.51*clean));
 if(moon>0.) {
   float lamp=.26*viewYaw-.172-.092*ry;
   float bridgeLight=.034*zone(abs(ry-.39),.09,.065);
   float strip=1.-smoothstep(-.023,.015,xx-lamp-bridgeLight+.023*sin(11.*ry));
   float nearCheek=zone(abs(xx-.281),.062,.024)*zone(abs(ry-.193+.425*(xx-.281)),.024,.01);
   float backlight=smoothstep(.51,.84,-N.x)*.144;
   color*=mix(vec3(1.),vec3(.918,1.046,1.147),moon);
   color+=moon*luminance*vec3(.243,.293,.314)*(strip+.56*nearCheek+backlight);
 }
 gl_FragColor=vec4(color,1.);
 }`;
 let mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms:U,vertexShader:vert,fragmentShader:frag}));
 parent.add(mesh);
 let border=new T.Mesh(geo,new T.ShaderMaterial({side:T.BackSide,uniforms:U,vertexShader:vert.replace('pos=position','pos=position+.0057*normal'),fragmentShader:'varying vec2 q; void main(){if(abs(q.x)<.186 && abs(q.y+.32)<.25)discard;gl_FragColor=vec4(.076,.054,.098,1.);}'}));parent.add(border);
 pinnae(parent,twin);
 return (t,S)=>{U.moon.value=S.moon||0;U.jaw.value=S.vowel;U.lid.value=S.blink;U.gaze.value.set(S.gx,S.gy);U.brow.value=S.brow;U.rounded.value=S.round;U.soft.value=S.soft;
   const live=S.corner===undefined;
   U.act.value.set(live?.125*Math.sin(t*1.42-.37):S.corner,live?.024*Math.sin(t*1.89+.29):S.skew,live?.156*Math.sin(t*1.524+.17):S.tight,live?.1+.09*Math.sin(t*1.83):S.press);
 }
}

