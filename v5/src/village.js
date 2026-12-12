// The valley in spring rain. Everything below is generated in world space.
// Camera looks down -Z. Roof panels, battens, window grids and vegetation
// are baked into a small number of meshes. No external textures are needed.
function buildVillage(scene) {
  const T=THREE, root=new T.Group();
  root.name='Spring rain | mountain village';
  scene.add(root);
  let seed=0xa172c705;
  function rand(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; }
  const range=(a,b)=>a+(b-a)*rand(), {sin,cos,abs,pow,PI,exp,sqrt}=Math;
  const mix=(x,y,a)=>x+(y-x)*a;
  const V=(x,y,z)=>[x,y,z];
  const mid=(a,b,t=.5)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
  const shift=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z];
  const color=(n)=>Array.isArray(n)?n:[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];
  const blend=(a,b,t)=>mid(color(a),color(b),t);
  const scale=(a,s)=>color(a).map(x=>x*s);
  const G=()=>({position:[],pigment:[],bend:[],index:[]});
  const stone=G(), trees=G(), sky=G(), mist=G();
  function vertex(g,p,c,b=0){
    g.position.push(...p);g.pigment.push(...color(c));g.bend.push(b);
  }
  function tri(g,p,q,r,c,b=0){
    const n=g.bend.length;vertex(g,p,c,b);vertex(g,q,c,b);vertex(g,r,c,b);
    g.index.push(n,n+1,n+2);
  }
  function quad(g,p,q,r,s,c,d=c,b=0,h=b){
    const n=g.bend.length;
    vertex(g,p,c,b);vertex(g,q,c,b);vertex(g,r,d,h);vertex(g,s,d,h);
    g.index.push(n,n+1,n+2,n,n+2,n+3);
  }
  function brush(g,p,q,w,c,w1=w,b=0,h=b){
    // A tapered contour in the local image plane.
    const dx=q[0]-p[0],dy=q[1]-p[1],k=.5/Math.max(.0001,Math.hypot(dx,dy));
    const a=dy*k,f=-dx*k;
    quad(g,shift(p,a*w,f*w),shift(p,-a*w,-f*w),shift(q,-a*w1,-f*w1),shift(q,a*w1,f*w1),c,c,b,h);
  }
  // A tileable scalar field sampled at several scales for ink and cloud edges.
  const noiseData=new Uint8Array(256*256);
  for(let i=0;i<noiseData.length;i++)noiseData[i]=rand()*256;
  const noiseMap=new T.DataTexture(noiseData,256,256,T.RedFormat,T.UnsignedByteType);
  noiseMap.wrapS=noiseMap.wrapT=T.RepeatWrapping;
  noiseMap.minFilter=noiseMap.magFilter=T.LinearFilter;noiseMap.needsUpdate=true;
  const uni={uClock:{value:0},uWind:{value:.5},uInk:{value:noiseMap}};
  const head=`
    uniform float uClock, uWind;
    uniform sampler2D uInk;
    varying vec3 P;
    varying vec3 C;
    varying float A;
    float sampleN(vec2 p) {return texture2D(uInk,(p+.5)/256.).r;}
    float ink(vec2 p) {
      return sampleN(p)*.53+sampleN(2.34*p+2.7)*.25+sampleN(5.33*p-3.)*.14+sampleN(p*11.6)*.08;
    }`;
  const start=`
    attribute vec3 pigment;
    attribute float bend;
    void main(){
      C=pigment;A=bend;P=position;`;
  const project=`
      gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
    }`;
  const final=`
      vec3 srgb=max(col,vec3(0.0));
      vec3 lin=mix(srgb*(1./12.92),pow((srgb+.055)*(1./1.055),vec3(2.4)),step(vec3(.04045),srgb));
      gl_FragColor=vec4(lin,opacity);
      #include <colorspace_fragment>
    }`;
  function emit(g,name,body,move='',trans=false,order=0,additive=false){
    const geo=new T.BufferGeometry();
    for(const key of Object.keys(g)) {
      if(key==='index')geo.setIndex(g[key]);
      else geo.setAttribute(key,new T.Float32BufferAttribute(g[key],key==='bend'?1:3));
    }
    const mat=new T.ShaderMaterial({
      uniforms:uni,vertexShader:head+start+move+project,fragmentShader:head+'\nvoid main(){\n'+body+final,
      depthWrite:!trans,depthTest:true,transparent:trans,side:T.DoubleSide,
      blending:additive?T.AdditiveBlending:T.NormalBlending,
      toneMapped:false,fog:false
    });
    mat.forceSinglePass=true;
    const mesh=new T.Mesh(geo,mat);mesh.name=name;mesh.renderOrder=order;mesh.frustumCulled=false;
    root.add(mesh);return mesh;
  }
  // Long axial distances are kept below 70 so a 100-unit far plane suffices.
  quad(sky,[-235,-115,-69],[235,-115,-69],[235,172,-69],[-235,172,-69],0);
  emit(sky,'Cobalt rain front',`
    vec3 d=normalize(P-cameraPosition);
    vec2 uv=vec2(atan(d.x,-d.z),d.y);
    float wash=ink(uv*vec2(4.,13.)+vec2(uClock*.042,12.1));
    float narrow=ink(uv*vec2(11.2,38.0)+vec2(27.2+uClock*.091,13.6)+1.75*wash);
    float storm=smoothstep(.25,.77,.77*wash+.23*narrow);
    float skyHeight=smoothstep(-.06,.46,uv.y);
    float pale=1.0-smoothstep(.0,.52,length((uv-vec2(.17,.162))*vec2(.79,1.2)));
    vec3 col=mix(vec3(.374,.56,.76),vec3(.036,.082,.192),skyHeight);
    col=mix(col,vec3(.049,.123,.255),storm*.61);
    col+=pale*vec3(.086,.145,.163)*(.94-.6*storm);
    col+=.058*(narrow-.49);
    float opacity=1.;
  `);

  function ridge(n){
    const g=G(), depth=[64,52,40][n];
    const base=[.9,-1.1,-3.8][n],amplitude=[11.2,9.2,5.8][n];
    const bright=[0x3e6894,0x2c527b,0x1e3d63][n];
    const shade=[0x254366,0x183152,0x122644][n];
    const count=810;
    const peaks=[];
    for(let x=-181;x<183;x+=range(5,15)){
      peaks.push([x,amplitude*range(.46,1.14),range(2.3,7.3)]);
    }
    // Leave the low saddle behind the illuminated main settlement.
    const point=(j,r)=>{
      const x=(j/count-.5)*346, ph=2.61*n;
      let amax=0;
      for(let a of peaks) {
        const d=(x-a[0])/a[2];
        if(abs(d)<2.9)amax=Math.max(amax,a[1]*exp(-d*d*.68));
      }
      let h=base+amax*(1-.42*exp(-((x-4)*(x-4))*.009))+.75*sin(.65*x+ph)
        +.41*sin(1.35*x+ph)+.21*cos(3.14*x)+.14*sin(16.7*x);
      const z=-depth+sin(x*.29+ph)*.93+1.08*sin(x*.11)+r*5.2;
      return [x+r*(1.5*sin(x*.11)+.1*sin(x*.93)),mix(h,-17.8,r),z];
    };
    let cur;
    for(let j=0;j<=count;j++){
      const q=[point(j,0),point(j,.18),point(j,.57),point(j,1)];
      if(j>0){
        const dx=(q[0][1]-cur[0][1]);
        const c=blend(shade,bright,Math.max(.03,Math.min(1,.48+.45*dx+range(-.047,.048))));
        for(let k=0;k<3;k++){
          quad(g,cur[k],q[k],q[k+1],cur[k+1],blend(c,shade,k*.29),blend(c,shade,(k+1)*.29));
        }
        if(n>0 && rand()<.62){
          const h=range(.15,.59),p=shift(q[0],0,-.09,.061);
          tri(g,shift(p,-.23),shift(p,0,h),shift(p,.17),c);
        }
      }
      cur=q;
    }
    emit(g,'Ink ridge '+n,`
      float brush=ink(P.xy*vec2(1.68,.47)+P.z*.48);
      float veil=ink(P.xy*vec2(.12,.69)+vec2(uClock*.072,0.));
      float valley=1.-smoothstep(-5.,6.,P.y+veil*4.7);
      vec3 col=C+vec3(.045,.059,.077)*(brush-.42);
      col=mix(col,vec3(.296,.513,.711),.18*veil+.19*valley);
      float opacity=1.;
    `);
  }
  for(let n=0;n<3;n++)ridge(n);
  for(const [z,y,h,v] of [[-57,1.9,5.4,.5],[-46,.42,4.4,.57],[-35,-2,4.15,.38],[-23,-3.6,4.1,.31],[-15,-4.9,2.5,.19]]){
    quad(mist,[-131,y-h,z],[131,y-h,z],[131,y+h,z],[-131,y+h,z],[v,0,0],[v,0,0],-1,1);
  }
  emit(mist,'Valley streamers',`
    float a=ink(vec2(P.x*.108+uClock*.071+P.z,P.y*.724-P.z*.185));
    float b=ink(vec2(P.x*.26+uClock*.13+P.y*.31,P.y*1.83));
    float opacity=C.r*pow(1.-abs(A),.83)*smoothstep(.23,.72,a*.8+b*.2);
    vec3 col=vec3(.39,.612,.795);
  `,'',true,-40);

  const embers=G(),water=[];
  function lamp(p,r,c=0xffab59,a=.3){
    const x=r*1.24,y=r;
    quad(embers,shift(p,-x,-y),shift(p,x,-y),shift(p,x,y),shift(p,-x,y),c,c);
    if(!embers.halo)embers.halo=[];
    embers.halo.push(-1,-1,a, 1,-1,a, 1,1,a, -1,1,a);
  }
  function house(x,y,z,s,theta,stories,detail=0,anchor=null){
    const ca=cos(theta),sa=sin(theta);
    // y is the eave line of the lowest roof, not the base.
    const p=(a,b,h)=>[x+s*(a*ca+h*sa),y+s*b,z+s*(h*ca-a*sa)];
    const segment=(a,b,w,c,width=w)=>brush(stone,p(...a),p(...b),s*w,c,s*width);
    const side=(a,b,c,d,f,h=f)=>quad(stone,p(...a),p(...b),p(...c),p(...d),f,h);
    const cube=(a,b,h,w,dy,l,f,v=f)=>{
      side([a,b,h+l],[a+w,b,h+l],[a+w,b+dy,h+l],[a,b+dy,h+l],f,v);
      for(let j of [a,a+w])side([j,b,h],[j,b,h+l],[j,b+dy,h+l],[j,b+dy,h],scale(f,.79),scale(v,.86));
      side([a,b+dy,h],[a+w,b+dy,h],[a+w,b+dy,h+l],[a,b+dy,h+l],scale(v,1.13));
    };
    let wide=range(2.31,3.15);
    if(anchor!==null)x=anchor+s*((wide+.64)*ca-2.06*sa);
    const wall=detail>1?0x0e172a:0x172942;
    for(let floor=0;floor<stories;floor++){
      const foot=floor*2.26,b=wide*(1-.108*floor),e=b+.64,dep=1.37*(1-.085*floor);
      cube(-b,foot-(floor?2.4:5.85),-dep,2*b,floor?2.62:6.19,2*dep,0x081224,wall);
      for(const sign of [-1,1]){
        cube(sign*b-.073,foot-2.31,dep-.07,.146,2.4,.18,0x0d1122,0x141e30);
      }
      const lit=rand()<.82;
      const bays=detail>1?5:4,unit=b*1.85/bays;
      for(let j=0;j<bays;j++){
        const l=(j-bays*.5)*unit;
        const shine=lit&&rand()<.74;
        const glowAmt=range(.72,1.05);
        const bottom=shine?scale(0xf39450,glowAmt):0x162840;
        const top=shine?scale(0xffdb8f,glowAmt):0x243652;
        const n=dep+.037;
        side([l+.07,foot-1.89,n],[l+unit-.07,foot-1.89,n],[l+unit-.07,foot-.85,n],[l+.07,foot-.85,n],bottom,top);
        if(shine)lamp(p(l+unit*.5,foot-1.33,n+.095),s*1.62,0xff9947,.34);
        const bars=detail===2?5:2;
        for(let k=1;k<bars;k++){
          const xc=l+unit*k/bars;
          side([xc-.021,foot-1.89,n+.023],[xc+.021,foot-1.89,n+.023],[xc+.021,foot-.84,n+.023],[xc-.021,foot-.84,n+.023],0x341f2b);
        }
        for(let yy of (detail?[.872,1.12,1.71,1.89]:[1.13])){
          side([l,foot-yy,n+.028],[l+unit,foot-yy,n+.028],[l+unit,foot-yy+.045,n+.028],[l,foot-yy+.045,n+.028],0x2d1c28);
        }
      }
      cube(-b-.05,foot-.74,dep-.03,2*b+.1,.105,.14,0x080f1e,0x1e344d);
      cube(-b-.12,foot-2.09,dep-.06,2*b+.24,.14,.24,0x111321,0x22304a);
      if(detail || floor){
        for(let j=0;j<11;j++){
          const xx=b*(j/5-1);
          segment([xx,foot-2.19,dep+.37],[xx,foot-1.72,dep+.37],.05,0x101322);
        }
        cube(-b-.14,foot-1.79,dep+.26,2*b+.28,.084,.146,0x0d1422,0x385377);
      }
      // Sloping tile beds curve up at all four corners and flare along the ridge.
      const width=u=>e*(.706+.294*u);
      const roof=(u,v,sign,offset=0)=>[v*width(u),foot+1.37*(1-u)**1.63+.41*pow(abs(v),5)*(.61+.83*u)+offset,sign*u*(dep+.69)];
      const facecolor=detail===2?0x10213a:0x203b59;
      const dark=0x081020;
      const n=detail===2?44:detail?24:12,bands=detail===2?9:4;
      for(let sign of [-1,1]){
        for(let j=0;j<n;j++){
          const v=2*j/n-1,w=v+2/n;
          const c0=scale(facecolor,(sign>0?1:.59)*range(.82,1.09));
          for(let r=0;r<bands;r++){
            const u=r/bands,h=(r+1)/bands;
            const f00=roof(u,v,sign),f10=roof(u,w,sign),f11=roof(h,w,sign),f01=roof(h,v,sign);
            side(f00,f10,f11,f01,scale(c0,.63+u*.52),scale(c0,.97+h*.48));
            if(detail>0&&sign>0){
              const a=roof(u,v,sign,.026),d=roof(h,v,sign,.026);
              side(a,shift(a,.044,.021),shift(d,.044,.021),d,0x314c6e,0x496d8c);
              side(shift(a,.044,.021),shift(a,.089,-.018),shift(d,.089,-.018),shift(d,.044,.021),dark);
              if(detail===2&&rand()<.47){
                side(shift(a,.027,.033),shift(a,.049,.033),shift(d,.049,.033),shift(d,.027,.033),0x5883a6,0x334d71);
              }
            }
          }
          const f=roof(1,v,sign),h=roof(1,w,sign);
          side(f,h,shift(h,0,-.19),shift(f,0,-.19),0x131d32,dark);
          side(shift(f,0,-.19),shift(h,0,-.19),[h[0]*.8,foot-.57,sign*dep],[f[0]*.8,foot-.57,sign*dep],dark,0x0c1727);
          if(sign>0){
            segment(shift(f,0,.006,.013),shift(h,0,.006,.013),.034,detail===2?0x73aed3:0x6185ac);
            if(detail>0){
              const cx=mid(f,h),r=.054;
              cube(cx[0]-.034,cx[1]-.38,cx[2]-.28,.068,.24,.17,0x0b1222,0x1d2e44);
              for(let q=0;q<6;q++){
                const a=q*PI/3;
                tri(stone,p(...shift(cx,0,-.035,.026)),p(...shift(cx,r*cos(a),-.035+r*sin(a),.026)),p(...shift(cx,r*cos(a+PI/3),-.035+r*sin(a+PI/3),.026)),q<3?0x213653:0x080e1a);
              }
              if(detail===2 && rand()<.41)water.push(p(...shift(cx,0,-.125,.107)));
            }
          }
        }
        for(let j of [-1,1]){
          for(let k=0;k<bands;k++){
            const a=roof(k/bands,j,sign,.093),b1=roof((k+1)/bands,j,sign,.093);
            side(a,b1,shift(b1,0,-.21),shift(a,0,-.21),0x1a3048,0x081121);
            segment(shift(a,0,.026),shift(b1,0,.026),.044,0x7fb4d7);
          }
          const tip=roof(1,j,sign,.103);
          segment(tip,shift(tip,j*.171,.15,.021*sign),.19,dark,.12);
          segment(shift(tip,j*.171,.15,.021*sign),shift(tip,j*.23,.387,.055*sign),.13,0x111f37,.036);
          segment(shift(tip,0,.061,.011),shift(tip,j*.184,.23,.049*sign),.031,0x94c7e7);
          if(detail===2 && sign>0)water.push(p(...shift(tip,0,-.19,.067)));
        }
      }
      for(let j=0;j<16;j++){
        const x0=roof(0,j/8-1,1,.089),x1=roof(0,(j+1)/8-1,1,.089);
        side(x0,x1,shift(x1,0,-.27),shift(x0,0,-.27),0x25334b,dark);
        segment(shift(x0,0,.025),shift(x1,0,.025),.044,0x7cabc8);
      }
    }
    return s*wide;
  }
  // Distant lights cling in groups to irregular terraces. Lower rooflines
  // overlap the far stilts and reveal sections of the wooded slope between.
  for(let i=-7;i<=7;i++){
    if(i===0||i===2||i===-3)continue;
    house(i*9.3+range(-1.4,1.4),-4.5+2.85*sin(i*1.52),-38+range(-1.1,1.1),
      range(.62,1.04),range(-.32,.28),i%4===0?2:1);
  }
  for(let i=-6;i<=6;i++){
    if(i===0||i===-1||i===1)continue;
    house(i*9.35+range(-1.3,1.3),-6.2+2.5*sin(i*1.23),-28+range(-2.1,1.9),
      range(.8,1.25),range(-.41,.19),i%5===0?2:1);
  }
  house(-7.8,-3.31,-31,.89,-.23,2,1);
  house(3.7,-2.56,-34,.87,-.21,1,1);
  house(9.35,-2.97,-29,.71,.28,1);
  house(-1.8,-4.91,-24,1.12,.08,1,1);
  house(-11.1,-5.69,-20,1.43,.24,1,1);
  house(6.1,-6.65,-19,.97,.3,1,1);
  house(-10.4,-5.8,-11,1.69,.21,1,2);
  house(8.72,-5.16,-14.1,1.47,-.175,1,2,1.08);
  house(10.9,-.94,-10.7,1.36,-.129,1,2,3.65);
  emit(stone,'Pavilions | tiled roofs, pillars and timber lattice',`
    float d=clamp((-P.z-8.)*.027,.0,.87);
    float bank=ink(P.xy*.493+P.z*.47);
    float lit=smoothstep(.48,.8,C.r-.02)*(1.-smoothstep(.58,.78,C.b));
    vec3 col=mix(C,vec3(.205,.366,.552),(.69+.13*bank)*d*(1.-lit*.47));
    col+=vec3(.053,.086,.122)*pow(bank,2.)*smoothstep(.0,.37,C.b);
    float wet=ink(P.xz*vec2(17.5,6.2)+P.y*3.48);
    float glitter=smoothstep(.59,.76,wet)*smoothstep(.15,.52,C.b)*(1.-lit);
    col+=vec3(.22,.33,.47)*glitter*(.84+.16*sin(P.x*25.+uClock*4.));
    col*=1.-lit*(.11+.085*bank);
    col+=lit*vec3(.041,.027,.014)*sin(uClock*2.7+floor(P.x*.7)+floor(P.z));
    float opacity=1.;
  `);
  if(embers.halo){
    const input=embers.halo;
    delete embers.halo;
    const glow=emit(embers,'Lamp pools in the rain',`
       float f=max(.0,1.-length(uvLamp.xy));
       float pulse=sin(.47*floor(P.x*2.)+uClock*2.76+P.z);
       float opacity=f*f*uvLamp.z*(.91+.065*pulse);
       vec3 col=C;
    `,'uvLamp=halo;',true,-25,true);
    glow.geometry.setAttribute('halo',new T.Float32BufferAttribute(input,3));
    glow.material.vertexShader='attribute vec3 halo;varying vec3 uvLamp;\n'+glow.material.vertexShader;
    glow.material.fragmentShader='varying vec3 uvLamp;\n'+glow.material.fragmentShader;
  }

  // Brushy, asymmetric conifers, drawn as multiple intersecting branch fans.
  function pine(x,y,z,h,f){
    const stem=[x,y,z];
    const peak=shift(stem,range(-.08,.08)*h,h,0);
    brush(trees,stem,peak,.048*h,scale(f,.73),.008*h,0,.11);
    for(let k=0;k<9;k++){
      const s=range(.3,1),a=(k*.72+s)*PI;
      const off=.19+k*.089;
      const p=mid(stem,peak,off);
      const r=h*(1-off*.79)*range(.24,.46);
      const tip=shift(p,r*cos(a),-.09*h+(.1*h*s),r*sin(a));
      const top=shift(mid(p,tip,.43),0,.137*h,0);
      tri(trees,p,tip,top,scale(f,.69+s*.27),off*.093);
      tri(trees,shift(p,.016,-h*.11,.007),tip,mid(top,tip,.27),scale(f,.59+s*.41),off*.106);
      if(s>.45)brush(trees,top,tip,h*.018,blend(f,0x76afe4,.18),.001,.06,.12);
    }
  }
  for(const [z,h,c,top] of [[-44,4,0x1e3960,-.4],[-33,4.6,0x132f52,-3],[-27,4.2,0x0a2140,-5.6],[-18,5,0x08192b,-6.4]]){
    const width=-z*1.85;
    for(let x=-width;x<=width;x+=range(.75,1.55)){
      const y=top+1.53*sin(x*.47+z)+.61*sin(x*1.7);
      const peak=y+range(-.43,.81);
      const t=range(.68,1.31)*h;
      const depth=z+range(-1.22,1.21);
      pine(x,peak-t,depth,t,c);
      quad(trees,[x-2,-56,z-2],[x+2,-56,z-2],[x+2,peak-t*.72,z-2],[x-2,peak-t*.72,z-2],0x0a1528,c);
    }
  }

  // Irregular, broad brush clusters close the silhouette of each wooded slope.
  // Small upward-facing facets catch moonlight along the crest.
  const savedSeed=seed;
  function crown(x,y,z,r,tint){
    const base=[x,y-r*.62,z];
    let last;
    for(let k=0;k<=18;k++){
      const a=PI*k/18,rad=r*range(.8,1.14);
      const q=[x+rad*cos(a),y+rad*.69*sin(a),z+range(0,.16)];
      if(last){
        const color0=scale(tint,range(.9,1.09));
        tri(trees,base,last,q,color0,.046);
        tri(trees,last,q,shift(mid(last,q),0,-r*range(.08,.22),.03),blend(color0,0x5e92c2,range(.08,.29)),.054);
      }
      last=q;
    }
  }
  for(let j=0;j<67;j++){
    const x=range(-30,31);
    crown(x,-4.99+1.2*sin(x*.63),range(-36,-32),range(.84,2.72),0x122944);
    crown(x,-7.98+1.02*cos(x*.52),range(-22,-18),range(1.12,2.6),0x0b2037);
    crown(x,-10+1.52*sin(x*.41),range(-15,-13),range(1.18,3.73),0x081429);
  }
  seed=savedSeed;

  function leaf(base,v,w,f,flex){
    const end=shift(base,...v);
    const center=shift(mid(base,end,.40),-.076*v[1],.147*Math.abs(v[0]),-.018);
    const k=w/Math.hypot(v[0],v[1]);
    const left=shift(center,k*v[1],-k*v[0]),right=shift(center,-k*v[1],k*v[0]);
    const n=trees.bend.length;
    vertex(trees,base,f,flex);vertex(trees,left,f,flex+.11);vertex(trees,center,f,flex+.13);
    vertex(trees,end,scale(f,.72),flex+.78);vertex(trees,right,blend(f,0x628cbd,.19),flex+.11);
    trees.index.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4,n,n+2,n+4);
    if(rand()>.42)brush(trees,shift(right,0,0,.008),shift(end,0,0,.008),w*.16,blend(f,0x7ab5e5,.36),.001,flex+.11,flex+.78);
  }
  function bamboo(base,tip,scale0,near=false){
    const ink=near?0x061424:0x0a2234,shine=near?0x264a65:0x25465a;
    const p=m=>shift(mid(base,tip,m),scale0*.43*sin(m*PI),.16*m,m*.012);
    const n=7;
    for(let i=0;i<n;i++){
      const a=p(i/n),b=p((i+1)/n);
      const w=scale0*(.132-.087*i/n);
      const f=i*.095;
      brush(trees,a,b,w,ink,.93*w,f,f+.095);
      brush(trees,shift(a,-w*.36,0,.01),shift(b,-w*.36,0,.01),w*.19,shine,w*.17,f,f+.095);
      brush(trees,shift(a,-w*.6,0,.016),shift(a,w*.6,.01,.016),w*.22,shine,w*.18,f,f);
      if(i<2)continue;
      for(let j of [-1,1]){
        if(rand()<.31)continue;
        const r=scale0*range(.79,1.53);
        const end=shift(a,r*j,r*range(.31,.88),range(-.17,.17));
        const m=shift(mid(a,end,.6),0,.138*r,0);
        brush(trees,a,m,r*.025,ink,r*.014,f,f+.16);
        brush(trees,m,end,r*.014,ink,r*.006,f+.16,f+.43);
        for(let k=0;k<10;k++){
          const pos=k/10,ori=pos<.6?mid(a,m,pos/.6):mid(m,end,(pos-.6)/.4);
          const len=r*range(.3,.75);
          const th=range(-1.37,.82);
          leaf(ori,[j*len*cos(th),len*sin(th)-len*.3,range(-.13,.13)],len*range(.063,.114),rand()<.72?ink:shine,f+pos*.4);
        }
      }
    }
  }
  for(let i=0;i<11;i++){
    const x=range(-13,7);
    bamboo([x,-11,range(-16,-13)],[x+range(-2.3,1.8),range(-5.8,-2.3),-13],range(.62,1.18));
  }
  bamboo([-7.3,-10,-9.7],[-3.67,4.53,-8.7],1.29,true);
  bamboo([-5.56,-8.2,-7.4],[-3.38,-.66,-7.9],.91,true);
  bamboo([6.01,-9.55,-8.26],[4.89,7.33,-7.9],1.41,true);
  // Overhanging twigs enter the top corners, partially foreshortened.
  function branch(a,b,s){
    const c=shift(mid(a,b,.57),0,.24*s,.13);
    brush(trees,a,c,.076*s,0x071423,.047*s,.03,.24);
    brush(trees,c,b,.047*s,0x071423,.008*s,.24,.65);
    for(let j=0;j<8;j++){
      let f=rand(),q=f<.57?mid(a,c,f/.57):mid(c,b,(f-.57)/.43);
      let side=(b[0]-a[0])>0?1:-1;
      let tip=shift(q,side*range(.21,.62)*s,range(-.48,.22)*s,.11);
      brush(trees,q,tip,.021*s,0x091723,.008*s,f*.52,.52*f+.28);
      for(let k=0;k<5;k++){
        let t=range(-1.53,.61),r=range(.35,.85)*s;
        leaf(mid(q,tip,(k+.9)*.19),[side*r*cos(t),r*sin(t)-.37*r,range(-.23,.15)],r*.09,rand()<.73?0x071523:0x10263b,.53*f+.28);
      }
    }
  }
  branch([6.55,4.85,-5.63],[2.86,2.39,-5.97],1.07);
  branch([4.97,4.39,-6.45],[1.15,4.19,-6.52],.76);
  branch([-5.37,3.5,-6.7],[-2.68,2.8,-6.83],.73);
  branch([4.18,3.45,-6.1],[1.67,2.91,-6.3],.68);
  emit(trees,'Swaying bamboo and mountainside pines',`
    float d=clamp((-P.z-7.)*.021,0.,.78);
    float a=ink(P.xy*vec2(.46,.76)+P.z);
    vec3 col=mix(C,vec3(.198,.365,.555),d*(.73+.36*a));
    float opacity=1.;
  `,`
    float gust=sin(1.64*uClock+P.z*.53+P.x*.71);
    float ripple=sin(4.5*uClock+P.x*1.67-P.y*1.63);
    float wind=.27+.73*uWind;
    P.x+=bend*wind*(.12*gust+.042*ripple-.069);
    P.y+=bend*wind*(.036*gust+.028*ripple);
  `);
  function ribbon(g,p,a,b,c){
    const n=g.bend.length;
    const data=[a,b,c];
    for(let k of [-2,2,1,-1])vertex(g,p,data,k);
    g.index.push(n,n+1,n+2,n,n+2,n+3);
  }
  const rain=G();
  for(let i=0;i<13100;i++){
    const depth=4.45+29*pow(rand(),1.55);
    const w=depth*.94+12;
    ribbon(rain,[range(-w,w),range(0,1),-depth],rand(),rand(),rand());
  }
  emit(rain,'Slant rain | near and far curtains',`
    float side=1.-abs(C.x);
    float streak=smoothstep(0.,.55,C.y)*(1.-smoothstep(.83,1.,C.y));
    float opacity=C.z*side*streak;
    vec3 col=mix(vec3(.397,.625,.886),vec3(.834,.938,1.),C.y*.76);
  `,`
    float side=sign(A), head=2.-abs(A);
    float nearAmt=1.-smoothstep(5.,27.,-P.z);
    float h=28.+.57*abs(P.z);
    float speed=27.+22.*C.y;
    float fall=fract(C.x+uClock*(speed/h));
    float dy=h*fall;
    float gust=.052*sin(uClock*1.26+.18*P.z);
    float slope=.14+.106*uWind+gust+.036*C.z;
    float len=.39+.57*C.y+.42*nearAmt;
    float width=(.022+.015*C.z)*(1.-.56*nearAmt);
    P.x+=slope*(.5*h-dy+len*(1.-head))+side*width;
    P.y=(.485+P.y*.034)*h-dy+len*(1.-head);
    float alpha=(.24+.36*nearAmt)*(.45+.55*C.z);
    alpha*=.74+.26*sin(C.z*44.+uClock*3.76);
    C=vec3(side,head,alpha);
  `,true,-14);
  const drops=G(), splashes=G();
  // Gravity-driven runnels under the eaves, with smaller beads trailing.
  for(let p of water){
    const seed=rand(),speed=range(.58,1.24);
    for(let j=0;j<3;j++)ribbon(drops,p,seed-.048*j,speed,1-j*.32);
    for(let j=0;j<4;j++){
      const q=shift(p,range(-.14,.14),.192,range(-.18,.02));
      ribbon(splashes,q,rand(),rand(),rand());
    }
  }
  emit(drops,'Roof-edge beads and streams',`
    float w=abs(C.x);
    float bead=1.-smoothstep(.13,1.,length(vec2(w,(C.y-.78)*4.18)));
    float thin=(1.-w)*(.29+.71*C.y);
    float opacity=max(thin,bead)*C.z;
    vec3 col=vec3(.606,.824,1.);
  `,`
    float side=sign(A), tip=2.-abs(A);
    float f=fract(C.x+uClock*C.y);
    float age=f*.94;
    float d=14.4*age*age;
    float trail=min(d*.85+.026,.045+.79*age)*C.z;
    P.y-=d-(1.-tip)*trail;
    P.x+=side*.022*C.z-d*(.018+.025*uWind);
    P.z+=age*.16;
    C=vec3(side,tip,.89*C.z*smoothstep(0.,.085,f)*(1.-smoothstep(.55,.93,f)));
  `,true,-10);
  emit(splashes,'Roof rain impact spray',`
    float opacity=C.z*max(0.,1.-length(vec2(C.x,(C.y-.5)*2.)));
    vec3 col=vec3(.702,.891,1.);
  `,`
    float side=sign(A), tip=2.-abs(A);
    float f=fract(C.x+uClock*(1.33+C.z));
    float dt=(f-.52)*1.88;
    P.y+=.017*tip+(.056+.162*C.y)*(1.-dt*dt);
    P.x+=side*.015+(.56*C.z-.32)*f;
    P.z+=.16*f;
    C=vec3(side,tip,(1.-f)*.87);
  `,true,-9,true);
  return function update(t,state){
    uni.uClock.value=t;
    uni.uWind.value=state&&Number.isFinite(state.wind)?state.wind:.46;
  };
}
