// Local x grows along the screen-left door. The visible side of its moulding
// is z=-.2675, the back of its stile z=.2065 relative to the rail centre.
function buildThreshold(scene){
  const T=THREE, {sin,cos,PI,max,min}=Math
  const hand=new T.Group()
  hand.name='Chinh | hand at the sliding screen'
  scene.add(hand)
  const ramp=(v,a,b)=>{let x=max(0,min(1,(v-a)/(b-a)));return x*x*(3-2*x)}
  const mix=(a,b,t)=>a+(b-a)*t
  const shaders={}
  function paint(kind){
    if(shaders[kind])return shaders[kind]
    return shaders[kind]=new T.ShaderMaterial({
      uniforms:{kind:{value:kind}},side:T.DoubleSide,
      vertexShader:`
       varying vec2 st;varying vec3 N,V,P;
       void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        st=uv;N=normalMatrix*normal;V=-mv.xyz;P=position;
        gl_Position=projectionMatrix*mv;
       }`,
      fragmentShader:`
       varying vec2 st;varying vec3 N,V,P;
       uniform float kind;
       float line(float x,float halfWidth){float aa=clamp(fwidth(x)*.53,.002,.055);return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(x));}
       void main(){
        vec3 n=normalize(N),view=normalize(V);
        float light=dot(n,normalize(vec3(.713,.663,.39)));
        float edge=abs(dot(n,view));
        float a=st.x*6.2831853,t=st.y;
        vec3 ink=vec3(.041,.039,.086),c;
        if(kind>1.5){
          float fold=sin(5.*a-3.*t+.2*cos(6.*a))+.33*sin(a*9.+t);
          c=mix(vec3(.052,.055,.106),vec3(.119,.136,.208),smoothstep(.01,.09,fold));
          c+=vec3(.046,.05,.084)*smoothstep(.89,.98,fold);
          c*=.58+.42*smoothstep(.115,.13,t);
          c+=vec3(.112,.125,.182)*line(t-.116,.011);
        }else{
          float bounce=smoothstep(-.23,-.128,P.x)*(1.-smoothstep(-.038,.04,P.x));
          float lit=smoothstep(-.051,.052,light+.14*bounce);
          c=mix(vec3(.209,.206,.322),vec3(.38,.376,.506),lit);
          c+=vec3(.085,.086,.106)*smoothstep(.53,.622,light);
          c*=.963-.265*smoothstep(-.067,.19,P.x)-.19*smoothstep(.03,.42,P.z);
          if(kind>.5){
            float crease=line(t-.452-.018*cos(a),.008)+.75*line(t-.684-.017*sin(a),.008);
            c*=1.-.364*crease*smoothstep(.45,.87,-sin(a));
            float nail=length(vec2((t-.814)*8.29,(st.x-.753)*10.64));
            float nailPlate=1.-smoothstep(.78,1.,nail);
            c+=nailPlate*vec3(.064,.055,.079);
            c*=1.-.235*line(nail-.918,.074)*smoothstep(.012,.04,.87-t);
          }
          c+=vec3(.092,.11,.153)*smoothstep(.248,.7,light)*(1.-smoothstep(.08,.27,edge));
        }
        c=mix(ink,c,smoothstep(.074,.351,edge));
        gl_FragColor=vec4(c,1.);
       }`
    })
  }
  // A spline through the joints supplies a moving frame for each section.
  // Radius pairs preserve the flatter shape of the palm and fingernails.
  function sweep(name,kind,N=18,K=34){
    const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array((N+1)*(K+1)*3),3)
    const ids=[],uv=[]
    for(let j=0;j<=K;j++)for(let i=0;i<=N;i++){
      uv.push(i/N,j/K)
      if(i<N&&j<K){let a=j*(N+1)+i,b=a+N+1;ids.push(a,a+1,b,b,a+1,b+1)}
    }
    p.setUsage(T.DynamicDrawUsage);g.setAttribute('position',p);g.setIndex(ids)
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const mesh=new T.Mesh(g,paint(kind));mesh.frustumCulled=false;mesh.name=name;hand.add(mesh)
    return rows=>{
      const row=v=>{
        let x=max(0,min(1,v))*(rows.length-1),i=min(rows.length-2,Math.floor(x)),u=x-i
        return rows[i].map((b,k)=>{
          const a=rows[max(i-1,0)][k],c=rows[i+1][k],d=rows[min(rows.length-1,i+2)][k]
          return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*b-3*c+d-a)))
        })
      }
      for(let j=0;j<=K;j++){
        const v=j/K,[x,y,z,h,w]=row(v),a=row(v-.002),b=row(v+.002)
        const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
        const side=new T.Vector3(-axis.z,0,axis.x).normalize()
        const up=new T.Vector3().crossVectors(side,axis)
        for(let i=0;i<=N;i++){
          const angle=i/N*2*PI,pleats=kind===2?1+.067*sin(5*angle-3*v)*v:1
          const l=cos(angle)*h*pleats,r=sin(angle)*w*pleats
          p.setXYZ(j*(N+1)+i,x+l*up.x+r*side.x,y+l*up.y,z+l*up.z+r*side.z)
        }
      }
      p.needsUpdate=true;g.computeVertexNormals()
      const normals=g.attributes.normal
      for(let j=0;j<=K;j++){
        const a=j*(N+1),b=a+N
        const t=new T.Vector3().fromBufferAttribute(normals,a).add(new T.Vector3().fromBufferAttribute(normals,b)).normalize()
        normals.setXYZ(a,t.x,t.y,t.z);normals.setXYZ(b,t.x,t.y,t.z)
      }
    }
  }
  const digits=['Index','Middle','Ring','Little'].map(n=>sweep(n,1))
  const thumb=sweep('Thumb on reverse side',0),palm=sweep('Wrist and metacarpals',0,28)
  const cuff=sweep('Right sleeve and facing',2,40,44)
  hand.visible=false
  return function threshold(t,Z){
    const f=t*24
    hand.visible=f>=149.5&&f<187&&!!Z.b
    if(!hand.visible)return
    const edge=2*Z.door,body=Z.b
    const approach=1-ramp(f,150,157),release=ramp(f,175,180.3),back=ramp(f,178.5,185)
    const returnArm=ramp(f,181,186.65)
    const x=edge-.11*release+.785*returnArm
    const y=-3.066+.055*approach+.032*sin(.29*f)-.132*release-.754*returnArm
    const z=14+.825*approach+.952*back+.371*returnArm
    hand.position.set(x,y,z)
    // Knuckles overlap the palm at the web. The middle finger settles first,
    // the little finger lets go first, then the wrist withdraws into the cuff.
    for(let i=0;i<4;i++){
      const bend=ramp(f,154+.32*i,160+.32*i)*(1-ramp(f,173.8-.35*i,179.9-.23*i))
      const H=[.234,.071,-.082,-.222][i],R=[.082,.086,.078,.069][i],L=[.351,.415,.37,.278][i]
      const angle=1.536*bend+.06
      const r=.174
      const root=-.141+.017*i
      const row=(theta,s,h,rad)=>{
        let px=-.115+r*(1-cos(theta))+s*sin(theta),pz=root-r*sin(theta)-s*cos(theta)
        return [px,H-(.04+.038*bend)*h+.022*sin(h*PI)+.007*(1-i)*h,pz-.048*bend,rad*R,rad*R*.947]
      }
      digits[i]([
        [-.096,H*.88,.036,.084,.094],[-.117,H,-.071,.089,.09],
        row(angle*.39,0,.07,1.01),row(angle*.84,0,.24,1.04),
        row(angle,L*.18,.41,.95),row(angle+.047,L*.525,.63,.944),
        row(angle+.093,L*.824,.815,.874),row(angle+.114,L,.969,.56),
        row(angle+.114,L+.028,1,.008)
      ])
    }
    palm([[.179,-.074,.827,.117,.129],[.113,-.046,.579,.185,.134],
      [.005,-.024,.364,.208,.128],[-.105,-.002,.22,.266,.111],
      [-.124,.008,.061,.305,.112],[-.111,.009,-.083,.292,.091],
      [-.112,.011,-.159,.218,.061],[-.113,.009,-.189,.003,.003]])
    thumb([[-.086,.062,.209,.101,.064],[-.057,.137,.308,.104,.088],
      [.042,.17,.371,.102,.092],[.181,.143,.331,.091,.081],
      [.277,.085,.299,.071,.075],[.315,.056,.289,.008,.007]])
    const dx=body.x-1.49*cos(body.yaw)-x,dz=body.z+1.49*sin(body.yaw)-z
    const dy=body.y-3.38-y
    const ease=ramp(f,169,180),drop=.085*ease
    cuff([[-.051,-.012,.374,.168,.147],[-.055,-.102-drop,.401,.352+drop,.251],
      [-.033,-.16-drop,.489,.433+drop,.289],[.052,-.191-drop,.653,.455+drop,.322],
      [mix(.101,dx,.44),mix(-.222-drop,dy,.41),mix(.684,dz,.43),.491,.339],
      [dx,dy,dz,.373,.298],[dx+.025,dy-.014,dz+.099,.006,.009]])
  }
}
