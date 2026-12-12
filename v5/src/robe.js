/* Cel-shaded hanfu. Coordinates are in the wearer's frame, +Z forward. */
function buildRobe(parent, twin) {
  const T=THREE, PI=Math.PI, {sqrt,sin,cos,exp,abs,min,max,asin,pow}=Math
  const root=new T.Group()
  root.name=twin?'Chinh | layered indigo hanfu':'Nguyen | ink silk hanfu'
  parent.add(root)
  const sat=x=>max(0,min(1,x))
  const ramp=(x,a,b)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)}
  const bell=(x,w)=>exp(-(x*x)/(w*w))
  const mix=(x,y,s)=>x+(y-x)*s
  // Shape-preserving cubic loft interpolation across irregular section heights.
  function loft(rows){
    let derivatives=rows.map((r,i)=>r.map((v,j)=>{
      let a=rows[Math.max(0,i-1)], b=rows[Math.min(rows.length-1,i+1)]
      let L=(v-a[j])/(r[0]-a[0]||1),R=(b[j]-v)/(b[0]-r[0]||1)
      return i===0?R:i===rows.length-1?L:L*R<=0?0:2*L*R/(L+R)
    }))
    return d=>{
      let i=0
      while(i<rows.length-2&&d>rows[i+1][0])i++
      let a=rows[i],b=rows[i+1],l=b[0]-a[0],u=sat((d-a[0])/l),v=1-u
      let out=[]
      for(let j=1;j<a.length;j++)out.push(a[j]*v*v*(1+2*u)+b[j]*u*u*(1+2*v)+l*u*v*(v*derivatives[i][j]-u*derivatives[i+1][j]))
      return out
    }
  }
  const shared={moon:{value:0},uTime:{value:0},uState:{value:new T.Vector4(0,0,0,0)},uTwin:{value:twin?1:0},uHead:{value:new T.Vector2()},uPose:{value:new T.Vector4()}}
  // A shared cloth coordinate rolls over the upper sleeve. It runs from
  // the fabric behind the shoulder across the seam to the front of the arm.
  const pleats=`
    uniform vec4 uState;
    uniform vec4 uPose;
    vec3 creases(vec3 p) {
      float d=-p.y, ax=abs(p.x);
      float side=smoothstep(-.24,.28,p.x)-.5;
      float s=.74*(d-1.43)+.61*p.z+.119;
      float a=clamp(s,0.,1.);
      float dragTension=.042*side*uState.y+.011*uState.w+.025*side*uPose.x+.026*uPose.w;
      float kink=.017*side+.44*a-.341*a*a+.012*sin(a*8.21);
      float contact=sin(3.142*a)*(.063*side+dragTension);
      return vec3(s,ax-1.018-kink-contact,ax-1.193-.697*a+.426*a*a-.06*side-.69*contact);
    }
    float rollOff(float x,float w){
      return exp(-x*x/(w*w));
    }
  `
  const vs=`${pleats}
    varying vec3 N;
    varying vec3 V;
    varying vec3 P;
    varying vec2 tex;
    uniform float uTime;
    uniform float arm, outline;
    vec3 flow(vec3 p){
      float tm=uTime, b=uState.x, swing=uState.y, yaw=uState.z, wind=uState.w;
      float d=-p.y;
      // Shape one continuous coat. Measurements taper from the shoulder
      // through the belt, with the stand collar seated against the neck.
      // Sloped clavicle continuing into the cap of the sleeve. The same
      // coordinates are used on all pieces, including the collar lining.
      float ax=abs(p.x);
      // Local ridges stand slightly proud of the tunic, with valleys on
      // the inner edge. Keep the neckline, bone line and lapel fixed.
      vec3 pleat=creases(p);
      float height=smoothstep(.008,.238,pleat.x)*(1.-smoothstep(.488,1.02,pleat.x));
      float gather=height*(.034*rollOff(pleat.y,.086)-.023*rollOff(pleat.y+.114,.072)
                       +.016*rollOff(pleat.z,.084)-.012*rollOff(pleat.z+.085,.053));
      p.z+=gather*smoothstep(-.127,.227,p.z);
      p.x+=sign(p.x)*gather*.62*smoothstep(1.067,1.397,ax);
      float reach=max(ax-.265,0.);
      float fall=(.19*reach+.033*reach*reach)*(1.-smoothstep(1.63,3.65,d));
      float broad=smoothstep(.28,.91,ax);
      float shell=1.-smoothstep(3.37,5.29,d);
      float clav=1.-smoothstep(1.64,3.03,d);
      float tail=1.-smoothstep(2.72,4.7,d);
      p.x*=1.+broad*(.019*shell-.026*clav);
      p.z*=1.+.032*smoothstep(1.17,1.84,d)*(1.-smoothstep(3.73,5.6,d));
      p.y-=fall;
      // Narrow the front-to-back sweep at the acromion and the high
      // part of the sleeve. The ease at the hem hangs at full depth.
      float armhole=smoothstep(.37,1.39,ax)*(1.-smoothstep(2.16,3.95,d));
      float rib=smoothstep(1.19,1.74,d)*(1.-smoothstep(2.24,3.75,d));
      float crown=smoothstep(.42,1.43,ax)*(1.-smoothstep(1.66,3.17,d));
      p.z*=1.-.237*armhole-.068*rib;
      p.x*=1.-.041*crown;
      p.z+=.024*broad*clav*ax-.014*tail;
      p.y-=.047*crown;
      float grow=smoothstep(.9,1.54,d), hold=1.-smoothstep(2.1,4.07,d);
      float chest=grow*hold;
      float side=clamp(p.x*.73,-1.,1.);
      float clavicle=smoothstep(.98,1.42,d)*(1.-smoothstep(1.55,2.78,d));
      float follow=uPose.w*.47+yaw*.31;
      float upper=1.-smoothstep(.75,1.68,d);
      // Distribute the head motion through the nape and clavicles. One field
      // deforms the skin, facing, coat and sleeve cap together at each joint.
      float twist=uPose.x*(.51*upper+.104*clavicle)+follow*.059*chest;
      float co=cos(twist),si=sin(twist);
      p.xz=mat2(co,-si,si,co)*p.xz;
      p.x+=upper*(.22*uPose.z+.033*uPose.x)+clavicle*.018*follow;
      p.z+=upper*(.246*uPose.y-.002*b);
      float delay=sin(tm*1.64-.59*abs(side)-.38*d+.33*side);
      float lift=.003*b*chest;
      lift+=clavicle*(.0014*delay+.002*b+.055*side*follow+.04*side*uPose.z-.028*uPose.y);
      // A relaxed counter-swing follows each weight shift, with slower
      // settling at the sleeves. The shoulder remains anchored at the neck.
      float arc=smoothstep(.41,1.49,ax);
      float carry=clavicle*arc;
      lift+=carry*(.049*side*swing-.017*side+.002*side*delay-.023*abs(uPose.x));
      p.z+=carry*(.094*side*swing+.11*uPose.y+.038*side*follow+.003*b);
      p.x-=carry*side*(.027*uPose.y+.002*b);
      p.y+=lift;
      p.x+=side*chest*(.006*b+.003*delay);
      p.x+=chest*(.032*yaw+.022*swing);
      p.z+=chest*(.003*sin(tm*1.67-p.z)+p.x*(.039*swing+.018*yaw));
      // Shallow costal expansion. The weight falls to zero at the throat,
      // the outer arm and the sash, leaving the skull and clavicles steady.
      float lungs=smoothstep(1.22,1.97,d)*(1.-smoothstep(2.42,3.64,d));
      float bib=1.-smoothstep(.38,1.47,ax);
      p.z+=(.017*b+.0025*delay)*smoothstep(.03,.38,p.z)*lungs*bib;
      p.x+=.0045*side*b*lungs*bib;
      float h=max(0.,d-4.12);
      float free=smoothstep(0.,4.9,h);
      p.x+=free*(.18*yaw-.48*wind+.056*sin(tm*1.64-h*1.04)+.085*wind*sin(tm*3.34-h*1.35+p.z));
      p.z+=free*(.49*swing*sin(p.x*2.33)+.04*sin(tm*2.8-h*1.3-p.x)+.13*wind*sin(tm*2.9-h*.8));
      if(abs(arm)>.5){
        float k=clamp((d-1.71)/4.31,0.,1.);
        float f=smoothstep(0.,1.,k);
        float delayed=sin(tm*2.52-3.85*k+1.2*arm);
        float curl=sin(tm*3.33-6.5*k+arm+3.*p.z);
        p.x+=f*(arm*(.039*delayed+.029*curl+.008*b)-.103*wind+.069*yaw);
        float after=smoothstep(.0,.74,k)*(1.-.29*f);
        p.x+=after*(.072*uPose.w+.046*swing+arm*(.031*wind*delayed+.014*curl));
        p.z+=after*(.074*arm*follow+.043*wind*curl);
        p.z+=arm*(.48*k+.16*f)*swing +f*(.058*delayed+.058*wind*curl+.043*b);
        p.y+=f*(.092*swing*swing+.021*curl)+chest*.026*arm*yaw*smoothstep(1.85,3.16,d);
      }
      return p;
    }
    void main(){
      vec3 localN=normalize(normal);
      vec3 a=normalize(cross(localN,abs(localN.y)<.94?vec3(0.,1.,0.):vec3(1.,0.,0.)));
      vec3 b=cross(localN,a);
      vec3 s=flow(position);
      vec3 sa=flow(position+a*.012)-s, sb=flow(position+b*.012)-s;
      vec3 en=normalize(cross(sa,sb));
      N=normalMatrix*en;
      vec4 w=modelViewMatrix*vec4(s+en*outline,1.);
      P=position;
      V=-w.xyz;
      tex=uv;
      gl_Position=projectionMatrix*w;
    }`
  const fs=`${pleats}
    varying vec3 N,V,P;
    varying vec2 tex;
    uniform vec3 deep,base,high,rim;
    uniform float mode, arm, uTwin, moon;
    uniform vec2 uHead;
    float edge(float x,float c,float w){return smoothstep(c-w,c+w,x);}
    // Ink laid on the cloth in garment space. Each stroke sweeps from the
    // seam towards the armhole, tapering away to a fine point at either end.
    float brush(float t,float x,float width,float bend) {
      float arch=clamp(4.*t*(1.-t),0.,1.);
      float w=width*arch*(1.28-.56*clamp(t,0.,1.));
      float dx=abs(x-bend*arch);
      float aa=clamp(fwidth(dx)*.63,.001,.012);
      return (1.-smoothstep(w-aa,w+aa,dx))*smoothstep(.0,.045,arch);
    }
    // A broad wash and a sharp tapered crest can share a single curved
    // centre line. The wash decays before the ends of the line.
    float silk(float t,float x,float width,float bend,float softness){
      float u=clamp(t,0.,1.);
      float arch=4.*u*(1.-u);
      float curve=x-bend*arch*(1.28-.61*u);
      float w=width*pow(max(arch,.00001),.82)*(1.31-.62*u);
      float feather=max(.0014,width*softness*(.31+.69*arch));
      feather=max(feather,clamp(fwidth(curve)*.76,.001,.015));
      return (1.-smoothstep(w-feather,w+feather,abs(curve)))*smoothstep(.0,.26,arch);
    }
    void main(){
      vec3 n=normalize(N), vi=normalize(V);
      float d=-P.y,x=P.x,ax=abs(x),z=P.z;
      float key=dot(n,normalize(vec3(.77,.49,-.22)));
      float contour=abs(dot(n,vi));
      float right=edge(x,.0,.095);
      vec3 a=deep,b=base,c=high,e=rim;
      float neckLimit=.264-.415*(d-1.25)+.039*exp(-pow(abs(d-1.49)*4.4,2.));
      bool skin=mode==1. || (mode==2. && z>-.08 && ax<neckLimit && d<2.1);
      vec3 shade=b;
      if(skin){
        // The jaw casts one continuous plane across the cylinder and upper
        // chest. Use the same pigment on both sides of that mesh boundary.
        float jaw=d-1.351+.782*length(vec2(x-.018-uHead.x,.109))+.086*x-uHead.y;
        float hatchAngle=280.*x-126.*d+2.1*sin(d*15.);
        float hatches=.5+.5*sin(hatchAngle);
        float whisker=(1.-edge(abs(jaw-.012),.039,.019))*edge(hatches,.73,.22)*(1.-smoothstep(1.7,4.6,fwidth(hatchAngle)));
        float line=brush((ax-.012)*5.0,d-1.50+.32*ax,.008,-.013);
        float accent=brush((ax-.022)*5.9,d-1.514+.32*ax,.013,-.006);
        float tendon=silk((d-.987)*2.17,ax-.255+.348*(d-.987),.016,.012,1.26);
        vec3 shadow=vec3(.036,.033,.053);
        vec3 lit=vec3(.117,.116,.167);
        shade=mix(shadow,lit,.48*edge(jaw,0.,.037)+.52*edge(jaw,.039,.139));
        shade*=.937+.114*right-.078*whisker-.235*line+.105*accent-.174*tendon;
        shade*=1.-.16*edge(ax+.081*(d-1.28),.248,.082);
        shade*=1.-.34*(1.-edge(z,.047,.062));
        shade=mix(shade,vec3(.337,.359,.496),.61*right*(1.-edge(contour,.13,.025)));
      } else {
        float lower=1.-smoothstep(4.2,8.2,d)*.29;
        if(mode==2.||mode==3.){
          // A cool line of moonlight picks up the silk where the cloth
          // turns over the shoulder, then fades towards the elbow.
          float net=smoothstep(-.49,.29,z);
          float u=ax+.018*sin(4.91*d+.54*x)+.021*(right-.5);
          float h=d-1.234-.173*u-1.73*pow(max(0.,u-1.11),2.)-.157*z;
          float keySide=.46+.45*right+.09*edge(key,.49,.39);
          float peak=smoothstep(.57,1.166,u);
          float exposed=peak*(.32+.68*keySide);
          float plane=smoothstep(.11,.94,n.y+.142*n.x);
          float wash=(1.-smoothstep(-.034,.281,h))*exposed;
          // Break the old continuous bright epaulette into a pair of
          // tapered, offset glints down the front fold. Never wrap the back.
          float litFace=smoothstep(.028,.272,z);
          float line=silk((u-.704)/.689,h+.033,.031,.033,.61)*litFace;
          float run=silk((u-.912)/.46,h-.004,.009,.025,.51)*litFace;
          float flank=smoothstep(.97,1.63,u);
          float depth=1.-smoothstep(-.146,.46,z);
          float r=d-1.455-.131*flank;
          float chest=smoothstep(.3,.775,z)*(1.-flank);
          shade=mix(a,b,.72+.22*chest-.19*depth+.09*right);
          float plume=clamp((.116+.272*plane)*wash+.061*plane*exposed+.096*line+.053*run,0.,.62);
          shade=mix(shade,c,plume);
          // The pull of the collar gathers the front into long, unequal
          // folds. The angle and width change as each stroke approaches a seam.
          float dry=silk((r-.016)/1.395,u-.844+.218*r,.071,.114,.19);
          float deepFold=silk((r-.131)/1.608,u-1.072+.155*r,.107,.072,.29);
          float sleeveFold=silk((r-.12)/1.48,u-1.253-.087*r,.092,.062,.19);
          float edgeShade=silk((r-.29)/1.442,u-1.495-.168*r,.122,.07,.22);
          float armhole=silk((r-.334)/1.92,u-1.238+.057*r,.048,.067,.45);
          float shadow=max(max(dry,deepFold),max(.784*sleeveFold,max(edgeShade,armhole)));
          float under=smoothstep(.26,.82,r)*(1.-smoothstep(1.34,1.9,r))*exp(-pow(abs(u-1.124)*4.067,2.));
          shade=mix(shade,a,shadow*(.55+.28*net));
          shade*=1.-.32*under;
          float hill=silk((r-.034)/1.186,u-.752+.193*r,.049,.078,.33);
          float second=silk((r-.036)/1.455,u-.944+.181*r,.063,.076,.263);
          float shoulder=silk((r-.057)/1.19,u-1.194+.096*r,.061,.041,.329);
          float fall=silk((r-.138)/1.424,u-1.416-.142*r,.048,.074,.33);
          float gloss=max(max(hill,second),max(shoulder,fall));
          float hairPool=exp(-pow((abs(u-.71)+.04*r)*3.9,2.))*net;
          shade=mix(shade,c,gloss*(.16+.36*keySide)*(.245+.755*net)*smoothstep(.05,.393,r));
          shade*=1.-.26*hairPool;
          float deepLine=silk((r-.072)/1.174,u-.97+.196*r,.008,.079,.26);
          float slash=silk((r-.161)/1.46,u-1.153+.12*r,.007,.071,.25);
          float notch=silk((r-.228)/1.207,u-1.291-.149*r,.0055,.066,.25);
          float dart=silk((r-.042)/.568,u-1.428-.157*r,.009,.079,.24);
          shade*=1.-.53*max(deepLine,max(slash,notch))*net;
          shade=mix(shade,e,.084*dart*net*keySide);
          // Creases roll from the inside of the elbow into the waist wrap.
          float lowerFront=net*smoothstep(.08,.54,z);
          float v=d-2.29;
          float crossFold=silk((u-.066)/1.17,v-1.41+.84*u,.076,.104,.27);
          float foldLine=silk((u-.213)/.82,v-1.25+.751*u,.023,.101,.29);
          float foldLip=silk((u-.091)/1.08,v-1.33+.764*u,.034,.104,.48);
          float slant=silk((u-.196)/.96,v-1.511+.437*u,.047,.091,.26);
          float middle=silk((v+.25)/1.491,u-.535+.281*v,.046,.137,.34);
          shade=mix(shade,a,lowerFront*max(max(crossFold,.88*foldLine),slant)*.83);
          shade=mix(shade,c,lowerFront*(.21*foldLip+.13*middle));
          float armLight=silk((d-3.47)/2.56,ax-1.366-.06*(d-3.65),.079,-.08,.49);
          float inner=silk((u-1.071)/.734,d-4.17+.52*u,.085,.065,.24);
          float outer=silk((u-1.078)/.773,d-4.126+.512*u,.031,.045,.38);
          shade=mix(shade,c,(armLight*.27+outer*.219)*keySide);
          shade=mix(shade,a,inner*.85);
          float skim=(1.-smoothstep(.061,.269,contour))*smoothstep(.22,.95,key);
          shade=mix(shade,e,.087*skim*wash+.021*run*plane);
          float tuck=silk((u-.821)/.52,d-1.42-.438*(u-.821)-.32*z,.032,-.041,.63);
          float ridge=silk((u-.946)/.532,d-1.45-.548*(u-.946)-.42*z,.025,-.041,.61);
          float shadeFall=1.-smoothstep(1.678,2.18,d);
          shade=mix(shade,a,.47*tuck*litFace);
          shade=mix(shade,c,.218*ridge*litFace);
          shade*=1.-.29*shadeFall*(1.-smoothstep(.6,1.133,u));
          vec3 fold=creases(P);
          float s=fold.x;
          float softRidge=silk((s+.036)/.681,fold.y,.078,.019,.23);
          float flute=silk((s-.037)/.881,fold.y+.092,.069,.027,.16);
          float peal=silk((s-.219)/.627,fold.z,.045,-.029,.38);
          float channel=silk((s-.204)/.639,fold.z+.097,.076,.013,.29);
          float glint=silk((s-.059)/.437,fold.y+.016,.013,.012,.4);
          float innerPinch=silk((s-.11)/.42,ax-.922+.278*s,.033,.056,.21);
          float shadowCrease=silk((s-.141)/.69,ax-.85+.273*s,.029,.068,.27);
          float relief=max(max(softRidge,.57*peal),.53*innerPinch);
          float trough=max(max(flute,.87*channel),shadowCrease);
          float weight=1.-smoothstep(.54,.953,s);
          shade=mix(shade,a,trough*.836*weight);
          shade=mix(shade,c,relief*(.312+.182*keySide)*weight);
          shade=mix(shade,e,glint*.025*weight);
          float lip=silk((s-.075)/.631,fold.y+.065,.008,.018,.41);
          shade=mix(shade,a,lip*.82);
          // Soft contact under the hanging hair. A small return crease
          // breaks the light near the collar before it spills down the arm.
          float drape=1.-smoothstep(.762,1.165,ax+.142*s);
          float rootShade=drape*(1.-smoothstep(.025,.391,s));
          float slashTop=silk((ax-.656)/.481,s-.175+.263*(ax-.656),.042,.017,.59);
          float ridgeTop=silk((ax-.7)/.207,s-.181+.274*(ax-.751),.024,.027,.51);
          shade=mix(shade,a,.63*rootShade);
          shade=mix(shade,a,.59*slashTop);
          shade=mix(shade,c,.117*ridgeTop);
          
          shade*=lower*(.935+.065*smoothstep(-.48,.74,key));
        }else if(mode==4. || mode==10.){
          float u=mode==4.?tex.x:1.-tex.x;
          float v=tex.y;
          float bias=brush(v*1.45,u-.404-.28*v,.166,.086);
          float scratch=brush(v*2.08,u-.416-.23*v,.032,.026);
          float spot=brush((v-.29)*1.69,u-.653-.012*v,.067,-.041);
          shade=mix(a,b,edge(u,.209,.075)*(1.-edge(u,.842,.058)));
          shade=mix(shade,c,.42*max(bias,spot));
          shade=mix(shade,e,.051*scratch);
          float aa=clamp(fwidth(u)*.648,.003,.058);
          float cord=1.-edge(abs(u-.459),.014,aa);
          shade=mix(shade,vec3(.052,.069,.115),.83*cord);
          shade*=1.-.37*edge(u,.915,aa);
          shade=mix(shade,c,.46*silk((d-1.22)/1.77,u-.684-.051*v,.059,.126,.51));
          shade=mix(shade,e,.046*silk((d-1.235)/1.47,u-.874+.021*v,.015,.057,.61));
          shade*=.71+.29*smoothstep(1.16,1.66,d);
        }else if(mode==8. || mode==9.){
          float u=mode==8.?tex.x:1.-tex.x;
          float stroke=clamp(fwidth(u)*.623,.01,.121);
          float ink=1.-smoothstep(.095-stroke,.095+stroke,u);
          float ridge=brush((d-1.17)/.838,u-.328-.303*(d-1.17),.128,-.027);
          float thread=brush((d-1.236)*1.76,u-.278+.08*(d-1.23),.055,.019);
          shade=mix(b,c,.21+.36*ridge+.115*right+.16*thread);
          shade*=1.-.32*edge(u,.799,max(stroke,.027));
          shade=mix(shade,vec3(.003,.004,.009),ink);
          shade*=.63+.37*smoothstep(1.24,1.77,d);
          shade*=1.-.3*silk((d-1.347)/1.961,u-.515+.165*tex.y,.064,.174,.47);
          shade=mix(shade,e,.116*silk((d-1.31)/1.31,u-.169,.024,.097,.51));
        }else if(mode==5.)shade=mix(a,b,.21);
        else if(mode==6.)shade=mix(a,b,.39*edge(tex.x,.67,.02));
        else if(mode==7.){
          float y=tex.y;
          shade=mix(a,b,smoothstep(.22,.42,y)*.77+.11);
          shade*=.78+.24*smoothstep(-.52,.48,x);
          float hem=1.-smoothstep(.022,.065,abs(y-.375));
          float trace=1.-smoothstep(.01,.04,abs(y-.817-.064*sin(x*5.)));
          shade=mix(shade,c,.27*hem+.11*trace);
          shade=mix(shade,a,.48*silk(.47+x*.43,y-.761+.151*x,.059,.162,.63));
        }
        else shade=mix(b,c,.32*edge(key,.73,.014));
        float outline=(1.-edge(contour,.087,.064))*edge(key,.32,.21);
        shade=mix(shade,e,.094*outline);
        float weave=sin(d*174.+x*42.)*sin(x*153.-d*29.);
        shade*=1.+.025*weave;
      }
      if(moon>0.) {
        float skylight=dot(n,normalize(vec3(-.88,.63,.35)));
        float k=smoothstep(.13,.57,skylight);
        if(mode==8.||mode==9.)shade*=1.+moon*(1.96+2.*k);
        else if(skin)shade+=moon*vec3(.113,.178,.227)*k*smoothstep(1.05,1.32,d);
        else shade*=1.+moon*(.09+.84*k);
        shade+=vec3(.003,.009,.018)*moon*k;
      }
      gl_FragColor=vec4(shade,1.);
      #include <colorspace_fragment>
    }`
  const fabric=twin?['090c19','1c2135','354058','799bc8']:['060710','161928','35415c','819fc7']
  const binding=twin?['080b18','121828','303754','7798b8']:['050711','101423','29334e','7593c4']
  const bare=['282336','524f66','928daa','c6daef']
  const lining=twin?['252739','4d546a','727e96','aaccec']:['252939','515c73','818fa9','b7d3f4']
  const belt=twin?['15172a','3d435b','646e8a','94acd1']:['101322','272e42','404b67','748caa']
  const black=['070813','0c0d16','080c17','11121e']
  const edge=['131933','303f5c','566985','9dbcef']
  const materials=new Map()
  function mat(cols,arm,mode,outline=0){
    let key=[...cols,arm,mode,outline].join('|')
    if(materials.has(key))return materials.get(key)
    let m=new T.ShaderMaterial({
      uniforms:{...shared,arm:{value:arm},mode:{value:mode},outline:{value:outline},
        ...Object.fromEntries(['deep','base','high','rim'].map((id,i)=>[id,{value:new T.Color('#'+cols[i])}]))},
      side:outline?T.BackSide:T.DoubleSide,
      vertexShader:vs,
      fragmentShader:outline?'void main(){gl_FragColor=vec4(.018,.021,.044,1.);}':fs
    })
    materials.set(key,m);return m
  }
  function panel(name,nx,ny,fn,cols,arm=0,mode=0,outline=0,loop=false){
    const points=[],uv=[],idx=[]
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      points.push(...fn(i/nx,j/ny))
      uv.push(i/nx,j/ny)
      if(i<nx&&j<ny){
        const o=j*(nx+1)+i,u=o+1,v=o+nx+1,w=v+1
        idx.push(o,v,u,v,w,u)
      }
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geom.setIndex(idx)
    geom.computeVertexNormals()
    if(loop){
      let attr=geom.attributes.normal
      for(let row=0;row<=ny;row++){
        let i=row*(nx+1),j=i+nx
        let e=new T.Vector3().fromBufferAttribute(attr,i).add(new T.Vector3().fromBufferAttribute(attr,j)).normalize()
        attr.setXYZ(i,e.x,e.y,e.z);attr.setXYZ(j,e.x,e.y,e.z)
      }
    }
    const mesh=new T.Mesh(geom,mat(cols,arm,mode))
    mesh.name=name;mesh.frustumCulled=false;root.add(mesh)
    if(outline){
      let ink=new T.Mesh(geom,mat(black,arm,mode,outline))
      ink.name=name+' contour';ink.frustumCulled=false;root.add(ink)
    }
  }
  const neck=loft([[.55,.273,.266,-.057],[.82,.264,.252,-.052],[.986,.267,.249,-.048],
     [1.08,.284,.257,-.045],[1.166,.312,.277,-.036],[1.234,.351,.294,-.026],[1.287,.387,.315,-.024],[1.362,.423,.335,-.038],[1.63,.52,.416,-.05]])
  function neckSurface(a,d,offset=0){
    let [rx,rz,zc]=neck(d)
    let q=bell(abs(a)-.58-.31*(d-1),.14)*.013+offset
    return [(rx+q)*sin(a),-d,zc+(rz+q)*cos(a)]
  }
  panel('Neck',76,32,(u,v)=>neckSurface((2*u-1)*PI,.55+1.06*v),bare,0,1,.004,true)
  const chest=loft([
    [1.161,.285,.257,-.043],[1.205,.341,.287,-.036],[1.258,.461,.319,-.027],[1.344,.747,.375,-.022],
    [1.431,1.067,.424,-.024],[1.533,1.289,.488,-.037],[1.72,1.416,.566,-.034],
    [1.98,1.419,.632,-.012],[2.37,1.321,.674,.004],[2.79,1.232,.664,.009],
    [3.28,1.129,.595,.004],[3.64,1.085,.551,.01],[3.96,.942,.525,0],
    [4.19,.949,.55,.006],[4.54,1.121,.644,-.027],[5.01,1.244,.705,-.036],
    [5.84,1.272,.749,-.032],[7.34,1.42,.852,-.078],[9.76,1.82,1.026,-.15]
  ])
  function body(a,d,off=0){
    let [w,r,z]=chest(d)
    const q=sin(a),v=cos(a),x=q*w
    const f=bell(d-2.825,.97)
    const sleeve=bell(abs(x)-.99-.14*(2.8-d),.27)
    let fold=.015*sin(6*a+2.6*d)+.016*cos(12*a+d)
    fold+=f*(.031*sin(12*a+3.2*d)+.014*cos(23*a-1.4*d))
    fold+=sleeve*.074*bell(d-2.63,1.04)*sin(15*a+1.23*d)
    fold+=.031*bell(d-3.59,.29)*sin(15*d+5*x)
    fold+=.10*ramp(d,4.25,7.81)*(sin(a*9-.56*d)+.45*sin(16*a+.28*d)+.23*sin(24*a-.62*d))
    fold-=.043*ramp(d,4.19,5.03)*bell(a+.69-.07*(d-5),.044)
    fold*=ramp(d,1.335,1.98)
    return [x+q*(fold*.63+off),-d,z+v*(r+fold+off)]
  }
  panel('Continuous outer robe',144,166,(u,v)=>body((2*u-1)*PI,1.161+8.595*(.235*v+.765*v*v)),fabric,0,2,.006,true)
  function chestPt(x,d,off){
    let w=chest(d)[0],a=asin(max(-.988,min(.988,x/w)))
    return body(a,d,off)
  }
  // The far side of the V terminates underneath the near panel. Both follow the chest.
  function crossover(side,u,v,layer){
    let d=mix(1.197,side<0?2.066+.549*u:4.085,v)
    let begin=.244-.417*(d-1.25)+.039*bell(d-1.49,.227)+.118*ramp(d,2.16,4.03)+.019*sin(d*3.57+.21*side)*ramp(d,1.761,3.01)
    let width=.355*ramp(d,1.18,1.579)+.089+.036*sin(2.64*d+1.29)*ramp(d,1.7,2.4)
    let x=side*(begin+width*u)
    let o=.021+(side>0?.065*ramp(d,1.44,2.096):0)+.046*sin(PI*u)+.009*layer+.018*bell(u-.4,.102)-.006*bell(u-.51,.092)
    return chestPt(x,d,o*(side<0?1-.55*ramp(v,.83,1):1))
  }
  for(const side of [-1,1]){
    const steps=side===1?91:49
    panel('Folded silk collar',29,steps,(u,v)=>crossover(side,side>0?u:1-u,v,0),binding,0,side>0?4:10)
    panel('Linen facing',11,steps,(u,v)=>crossover(side,(side>0?u:1-u)*.405,v,1),lining,0,side>0?8:9)
  }
  panel('Standing nape collar',48,8,(u,v)=>{
    let a=(.81+(PI-.81)*2*u),d=1.078+.33*v+.147*bell(abs(a-PI)-2.33,.38)
    let q=.013+.016*sin(v*PI)+.087*v*v
    let p=neckSurface(a,d,q)
    p[0]*=1+.34*v*v
    return p
  },binding,0,0,.006)
  for(let i=0;i<3;i++){
    panel('Wrapped sash '+i,66,6,(u,v)=>{
      const a=(u*2-1)*PI
      let d=3.735+.53*v+.032*sin(a*2+.7)
      if(i===1)d=3.836+.266*v+.109*sin(a+.37)+.05*sin(2*a)
      if(i===2)d=3.923+.19*v-.115*sin(a+.41)+.022*cos(a*2-.6)
      const w=1.091+.012*i+.038*sin(PI*v),z=.637+.028*i+.014*sin(PI*v)
      return [w*sin(a),-d,z*cos(a)]
    },i===1?binding:belt,0,7,.004,true)
  }
  // Tapered draped ridges from the armhole and sash. Each curve is sampled on
  // the body shell so a three-quarter view keeps the line on the volume.
  function dart(name,side,a0,dx,d0,d1,width,bow,mat,kind=0){
    panel(name,3,20,(u,v)=>{
      const taper=pow(max(.00005,sin(v*PI)),.84)
      const a=side*(a0+dx*v+bow*sin(v*PI))+(u-.5)*width*taper
      const d=mix(d0,d1,v)
      return body(a,d,.018+.029*sin(u*PI)*taper)
    },mat,0,kind)
  }
  for(const side of [-1,1]){
    dart('Lower chest drape',side,.695,-.117,2.148,3.12,.043,-.06,binding,6)
    dart('Tension fold',side,.965,-.32,2.19,3.67,.081,.092,binding,6)
    dart('Side ridge',side,.894,-.31,2.27,3.37,.036,.081,fabric)
    dart('Waist gather',side,.72,.04,3.26,3.875,.061,.13,binding,6)
    dart('Long pleat',side,.65,.194,4.19,9.45,.074,-.065,binding,6)
    dart('Long pleat light',side,.69,.192,4.29,9.43,.029,-.057,fabric)
    dart('Skirt shadow',side,.34,-.275,4.14,8.74,.112,-.06,binding,6)
  }
  dart('Chest return crease',1,.633,-.531,2.796,3.789,.074,.121,binding,6)
  dart('Chest return rim',1,.707,-.461,2.916,3.777,.028,.031,fabric,0)
  dart('Diagonal stroke',1,.591,-.596,3.137,3.703,.047,.106,binding,6)
  // The armhole, elbow and cuff are one swept surface. The centre line naturally
  // curves behind the torso at the elbow. The back of the sleeve trails below it.
  const armform=loft([
    [1.4,.916,.009,.008,-.017],[1.452,.989,.113,.118,-.031],[1.517,1.099,.175,.213,-.038],
    [1.574,1.156,.21,.272,-.046],[1.667,1.194,.273,.359,-.059],[1.816,1.225,.334,.43,-.061],
    [2.05,1.256,.372,.474,-.076],[2.426,1.294,.394,.509,-.09],[2.87,1.333,.405,.528,-.143],
    [3.37,1.406,.422,.543,-.212],[3.62,1.426,.42,.513,-.153],
    [4.18,1.45,.447,.609,-.058],[4.58,1.466,.448,.655,-.015],
    [5.09,1.48,.457,.738,.036],[5.57,1.49,.452,.802,.037],[6.05,1.459,.462,.828,.022]
  ])
  function armPt(side,a,d,offset=0) {
    let [cx,rx,rz,cz]=armform(d)
    const v=cos(a),x=sin(a),ang=side*a
    let top=bell(d-2.12,.87)
    let elbow=bell(d-3.565,.41)
    let lower=ramp(d,3.6,5.45)
    let p=ang-.09*sin(1.92*d+.46*side)
    let fold=(.045*sin(5*p+d*1.48)+.017*cos(10*p+d*1.6))*top
    fold+=.018*sin(6*ang-1.4*d)
    fold-=.054*top*bell(ang+.62-.55*(d-1.52),.196)
    fold+=elbow*(.032*cos(13*d+1.84*p)+.015*cos(23*d+3.53*p))
    fold+=lower*(.044*sin(7*p+.6*d)+.026*cos(4*p-.5*d))
    fold*=ramp(d,1.56,2.32)
    const hem=lower*(.287*v+.052*sin(3*a)-.124*x*side+.037*cos(2*a))
    return [side*cx+(rx+fold+offset)*x,-d+hem,cz+(rz+fold+offset)*v]
  }
  for(const side of [-1,1]){
    panel('Continuous sleeve',76,85,(u,v)=>armPt(side,(2*u-1)*PI,1.4+4.65*(v*.25+v*v*.75)),fabric,side,3,.004,true)
    panel('Sleeve lining',54,4,(u,v)=>{
      let p=armPt(side,(2*u-1)*PI,5.82+.21*v,-.032)
      p[0]=mix(p[0],side*1.475,1-v)
      p[2]=mix(p[2],.03,1-v)
      return p
    },black,side,5,0,true)
    for(const [name,color,d,h,layer] of [['Cuff',binding,5.865,.184,.008],['Piping',edge,5.931,.012,.018],['Inner seam',black,6.013,.039,.022]]){
      panel(name,54,3,(u,v)=>armPt(side,(2*u-1)*PI,d+h*v,layer+.011*sin(v*PI)),color,side,0,0,true)
    }
    function fold(name,ax,dax,from,to,width,bow,colors,kind){
      panel(name,3,16,(u,v)=>{
        const end=pow(max(.0001,sin(v*PI)),.79)
        const a=(ax+dax*v+bow*sin(v*PI))*side+(u-.5)*width*end
        return armPt(side,a,mix(from,to,v),.014+.013*sin(u*PI)*end)
      },colors,side,kind)
    }
    fold('Elbow tuck',-.81,1.81,3.095,3.643,.132,.42,binding,6)
    fold('Drape at elbow',-.59,.93,3.40,3.95,.148,.47,black,5)
    fold('Elbow rim',-.61,1.035,3.412,3.93,.048,.531,fabric,3)
    fold('Long sleeve fold',-.17,.81,3.50,5.841,.248,.096,binding,6)
    fold('Long sleeve light',-.08,.832,3.55,5.689,.068,.16,fabric,3)
    fold('Falling seam',1.82,.46,2.31,5.853,.085,-.09,binding,6)
  }
  return function update(t,state={}){
    shared.moon.value=state.moon||0
    shared.uTime.value=t
    shared.uState.value.set(state.breath||0,state.stride||0,state.sway||0,state.wind||0)
    shared.uHead.value.set(.245*sin(state.turn||0),.292*sin(state.nod||0))
    shared.uPose.value.set(sin(state.turn||0),sin(state.nod||0),sin(state.roll||0),state.follow||0)
  }
}
