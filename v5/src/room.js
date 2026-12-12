/* Ink-night interior. All dimensions are in scene units.
   Centre of the casement is x=0. The far screen runs down a twin timber track.
   Surfaces are solid geometry with procedural fibre shading and analytic moonlight. */
function buildRoom(scene) {
    'use strict';
    const T = THREE, root = new T.Group();
    root.name = 'Moonlit timber interior';
    scene.add(root);
    const clock = {value:0}, open={value:0};
    let seed=452154;
    function rnd() {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const sq = a=>a*a;
    // One periodic stochastic field feeds the lacquer, paper and grain shaders.
    // Low and high frequencies are separated so that tiny features fade at a distance.
    const N=512, rgba=new Uint8Array(N*N*4);
    const grids=[];
    for(let j=0;j<10;j++){
        const w=1<<j, a=new Float32Array(w*w);
        for(let i=0;i<a.length;i++)a[i]=rnd();
        grids.push(a);
    }
    function field(u,v,j){
        const s=1<<j, m=s-1;u*=s;v*=s;
        const i=Math.floor(u), k=Math.floor(v), a=grids[j];
        let f=u-i,g=v-k;
        f=f*f*(3-2*f);g=g*g*(3-2*g);
        const x=i&m,y=(i+1)&m,z=(k&m)*s,b=((k+1)&m)*s;
        return (a[x+z]*(1-f)+a[y+z]*f)*(1-g)+(a[x+b]*(1-f)+a[y+b]*f)*g;
    }
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
        const u=x/N,v=y/N, idx=4*(x+y*N);
        const warp=(field(u,v,2)-.5)*.047+(field(u*1.5,v*3,3)-.5)*.009;
        const w=v+warp;
        const a=field(u/8,w*4,6),b=field(u/8,w*2,5),d=field(u/4,w*4,7);
        const ring=.5+.5*Math.sin(w*345+field(u*2,v*2,3)*3.2);
        const chip=Math.pow(Math.max(0,(a*.71+d*.29-.66)*3.15),2.4);
        rgba[idx]=Math.min(255,Math.round(255*(.17*a+.25*b+.19*d+.18*ring+.1*field(u,v,3)+.07*rnd()+.24*chip)));
        rgba[idx+1]=Math.round(255*(.35*field(u,v,3)+.26*field(u,v,4)+.15*field(u,v,5)+.12*field(u,v,7)+.12*rnd()));
        rgba[idx+2]=Math.round(255*rnd());
        rgba[idx+3]=Math.round(255*(.45*field(u,v,6)+.3*field(u,v,7)+.18*field(u,v,8)+.07*rnd()));
    }
    const fiber=new T.DataTexture(rgba,N,N,T.RGBAFormat);
    fiber.wrapS=fiber.wrapT=T.RepeatWrapping;
    fiber.magFilter=T.LinearFilter;fiber.minFilter=T.LinearMipMapLinearFilter;
    fiber.generateMipmaps=true;fiber.needsUpdate=true;
    const common={grain:{value:fiber},uTime:clock,uOpen:open};
    const vtx=`
     attribute vec4 detail;
     attribute vec2 kind;
     varying vec3 wp,wn;
     varying vec4 info;
     varying vec2 ink;
     void main(){
       vec4 pos=modelMatrix*vec4(position,1.);
       wp=pos.xyz;wn=mat3(modelMatrix)*normal;
       info=detail;ink=kind;
       gl_Position=projectionMatrix*viewMatrix*pos;
     }`;
    const frag=`
      varying vec3 wp,wn;
      varying vec4 info;
      varying vec2 ink;
      uniform sampler2D grain;
      uniform float uTime,uOpen;
      float sat(float v){return clamp(v,0.,1.);}
      float h(float x){return 1.-smoothstep(.04,1.,abs(x));}
      void main(){
        vec3 n=normalize(wn);
        vec3 p=wp;
        float mode=ink.x,id=ink.y;
        float t=uTime;
        vec2 uv=info.xy;
        vec2 dist=min(uv,info.zw-uv);
        float edge=min(dist.x,dist.y);
        float edgeAA=max(.003,min(.025,fwidth(edge)));
        float rim=1.-smoothstep(.001,.013+edgeAA,edge);
        float line=1.-smoothstep(.015,.049+edgeAA,edge);
        vec2 gUV=uv*vec2(.102,.339)+vec2(id,id*8.4);
        vec4 g=texture2D(grain,gUV);
        vec4 m=texture2D(grain,uv*.247+vec2(id*.2,id*.76));
        float brush=(g.r-.48)*1.21+(m.b-.5)*.104+(m.g-.5)*.31;
        float fleck=smoothstep(.72,.94,g.r)*(.3+m.a);
        float china=(m.g-.49)*1.57+(m.a-.49)*.54+(m.b-.49)*.21;
        float cool=exp(-max(0.,p.z+4.)*.115);
        float inner=1.-smoothstep(2.8,9.8,abs(p.x));
        float roof=1.-smoothstep(2.4,8.25,p.y);
        float sill=h((p.y+3.9)*.21)*h((abs(p.x)-4.)*.35);
        float x=p.x,y=p.y,z=p.z;
        float moon=h((x+1.8+.16*z)*.141);
        float stripe=x*.814-y-3.51+.135*(z-14.);
        float cut=smoothstep(-.18,.18,stripe)*smoothstep(-6.8,-6.56,-stripe);
        float moonlight=cut*(.225+.775*h((x-1.)*.109))*(.86+sin(t*.62)*.017);
        float bounce=roof*cool*(.32+.68*inner);
        float reflectance=max(0.,dot(n,normalize(vec3(-.42,.68,-.87))));
        float face=.66+.29*max(0.,-n.z)+.31*max(0.,n.y)+.1*abs(n.x);
        vec3 C;
        if(mode<.5 || (mode>7.5&&mode<9.5)){
          // Hewn structural timber, scale and wear differ by plank.
          float light=.93+sin(id*345.79)*.14;
          C=mix(vec3(.079,.069,.094),vec3(.178,.140,.145),sat(brush*1.8+.47));
          C*=light*face*(.63+.34*roof);
          C+=vec3(.016,.026,.057)*bounce;
          C+=vec3(.049,.089,.164)*(sill*.62+inner*.55)*cool*reflectance;
          C+=vec3(.12,.115,.117)*moonlight*face*.73;
                    C+=vec3(.028,.021,.024)*fleck;
          float jamb=abs(abs(x)-4.10);
          float leftlight=max(0.,-sign(x)*n.x);
          float beamstep=smoothstep(.17,.38,4.65-y)*smoothstep(.0,.21,y+4.04);
          float glass=cool*beamstep*h(jamb*.746)*(.53+.53*leftlight);
          float peel=smoothstep(.66,.86,g.r+.23*(m.a-.46));
          C+=glass*vec3(.158,.238,.33)*(.58+.51*brush+.65*peel);
          C+=vec3(.21,.38,.59)*rim*glass*(.64+leftlight*.83);
          C+=vec3(.082,.143,.211)*glass*peel*h(jamb*4.1);
          float bounced=smoothstep(-8.,-2.,z)*(1.-smoothstep(-1.,9.,z))*h((y+.04)*.174);
          C+=vec3(.026,.057,.114)*bounced*(.5+.32*brush);
          C+=vec3(.032,.031,.048)*roof*(.18+reflectance);
          C+=vec3(.148,.106,.063)*moonlight*(.4+.41*brush);
          C*=1.-line*.15;
          C+=rim*vec3(.036,.044,.061)*(.26+reflectance+moonlight);
          if(mode>7.5 && mode<8.5) C*=.59;
          if(mode>8.5) C*=1.18;
        } else if(mode<1.5){
          // Glowing rice paper. The diagonal band of projected light stays put
          // when the doors slide beneath it. Fibres travel with the screen.
          float shade=smoothstep(.0,.42,edge);
          float light=.7+.24*inner+.23*sat(-y*.13);
          C=mix(vec3(.15,.168,.255),vec3(.258,.313,.444),sat(-y*.075+.24-x*.038));
          C*=light*mix(.60,1.,shade);
          C+=vec3(.038,.061,.090)*china;
          C+=vec3(.187,.202,.245)*moonlight*(.9+china*.16);
          C+=vec3(.018,.03,.045)*h((abs(x)-2.*uOpen)*.69);
          C*=.93+.07*roof;
        } else if(mode<2.5){
          // Slender wooden bars over paper.
          C=vec3(.082,.077,.113)*face;
          C+=vec3(.027,.021,.016)*(.56+brush);
          C+=vec3(.019,.025,.048)*moonlight;
          C+=vec3(.035,.037,.061)*reflectance;
          C+=rim*vec3(.012,.018,.023);
        } else if(mode<3.5){
          // Aged bronze on the central lattice and recessed hardware.
          float glint=pow(max(0.,dot(n,normalize(vec3(.21,.88,-.34)))),3.);
          C=(vec3(.235,.18,.151)+vec3(.088,.078,.056)*(brush+fleck))*face;
          C+=vec3(.26,.29,.34)*(glint*.61+rim*.14)*(.6+.36*moonlight);
          C*=.78+.28*roof;
        } else if(mode<4.5){
          // Polished plank floor, blue sheen from both the window and screen.
          float along=exp(-abs((x+.34*z)*.33));
          float slot=h((x+.205*z+1.)*.21);
          float q=texture2D(grain,vec2(x*.061,z*.34)+m.rb*.013).r;
          float glint=smoothstep(.508,.86,q);
          float refl=h((z-10.)*.185)*h(x*.124);
          C=mix(vec3(.048,.046,.072),vec3(.137,.111,.132),sat(.55+brush));
          C+=vec3(.10,.17,.245)*slot*(.44+cool)*(.55+glint);
          C+=vec3(.061,.103,.172)*(1.-uOpen*h(x*.73))*refl*(.35+glint*1.7);
          C+=vec3(.124,.229,.315)*along*glint;
          C*=.69+.31*smoothstep(.02,1.4,min(11.-abs(x),abs(z-14.)));
          C*=1.-line*.29;
                    C+=vec3(.024,.033,.046)*rim;
          // Approximate reflected shape of the far lattice across the waxed boards.
          vec3 rr=reflect(normalize(p-cameraPosition),vec3(0.,1.,0.));
          float tHit=(14.-z)/max(.001,rr.z);
          vec2 hit=p.xy+tHit*rr.xy+(g.ra-.5)*vec2(.44,1.08);
          float localx=abs(hit.x)-2.*uOpen;
          float mask=smoothstep(.32,.69,localx)*(1.-smoothstep(6.14,7.,localx))*
                     smoothstep(-8.67,-7.99,hit.y)*(1.-smoothstep(3.19,3.74,hit.y));
          vec2 grid=abs(fract(vec2(localx*.888,hit.y*.971)+.5)-.5);
          float fret=.26+.74*smoothstep(.016,.173,min(grid.x,grid.y));
          float depth=smoothstep(.02,.59,rr.z);
          C+=vec3(.135,.206,.293)*mask*depth*fret*(.43+glint+.37*m.a);
          C+=vec3(.12,.24,.33)*(.1+glint)*h((x-.1*z)*.153)*max(0.,-rr.z);
        } else if(mode<5.5){
          // Deep room on the other side of the doors.
          C=vec3(.022,.031,.064)+vec3(.025,.046,.078)*h(x*.17)*h((y-1.)*.114);
          C+=vec3(.025,.026,.041)*china;
        } else if(mode<6.5){
          // Rain-wet, worn top edge of the window ledge.
          float wavy=texture2D(grain,vec2(x*.069+.0018*t,z*.5)+g.gb*.018).r;
          float wet=texture2D(grain,vec2(x*.12,z*.72)+vec2(.012*t,.032*sin(t*.97))).a;
          float light=smoothstep(.42,.84,wavy+wet*.11);
          C=vec3(.078,.091,.141)+brush*vec3(.092,.095,.102);
          C+=max(n.y,0.)*(vec3(.071,.123,.221)+light*vec3(.199,.309,.445));
          C+=max(0.,n.y)*vec3(.186,.263,.341)*smoothstep(.68,.85,wet);
                    C+=rim*vec3(.186,.283,.415)*(n.y*.32+.62);
          float chine=h((abs(x)-4.11)*7.1);
          float wetgrain=smoothstep(.4,.83,g.r+g.a*.13);
          C+=vec3(.277,.41,.533)*chine*(.46+wetgrain);
          C+=vec3(.081,.162,.236)*max(0.,n.y)*(.5+wetgrain);
          C+=vec3(.045,.071,.126)*max(0.,n.z);
          C*=.46+.54*inner;
        } else {
          C=vec3(.025,.026,.045);
        }
        C*=.98+.02*cos(id*63.);
        gl_FragColor=vec4(C,1.);
      }`;
    const material=new T.ShaderMaterial({vertexShader:vtx,fragmentShader:frag,uniforms:common,side:T.FrontSide,toneMapped:false});
    // Each assembly is merged into an indexed mesh. The leaves move separately.
    function builder(parent,name) {
        const pos=[],nor=[],info=[],tag=[],indices=[];
        function quad(a,b,c,d,mat,id){
            let u=b.clone().sub(a),v=d.clone().sub(a);
            let nx=u.clone().cross(v).normalize(), w=u.length(),h=v.length();
            let pts=[a,b,c,d];
            if(w<h){pts=[b,c,d,a];let old=w;w=h;h=old}
            let offset=pos.length/3;
            for(let i=0;i<4;i++){
                const p=pts[i];pos.push(p.x,p.y,p.z);nor.push(nx.x,nx.y,nx.z);
                info.push((i===1||i===2)?w:0,i>=2?h:0,w,h);
                tag.push(mat,id);
            }
            indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
        }
        function box(x,y,z,w,h,d,mat=0,angle=0,axis='z'){
            const corners=[];
            const id=rnd();
            const ax=new T.Vector3(axis==='x'?1:0,axis==='y'?1:0,axis==='z'?1:0);
            for(let i=0;i<8;i++){
                const a=new T.Vector3((i&1?.5:-.5)*w,(i&2?.5:-.5)*h,(i&4?.5:-.5)*d);
                if(angle)a.applyAxisAngle(ax,angle);
                a.x+=x;a.y+=y;a.z+=z;corners.push(a);
            }
            for(const f of [[0,2,3,1],[4,5,7,6],[2,6,7,3],[0,1,5,4],[0,4,6,2],[1,3,7,5]]){
                quad(corners[f[0]],corners[f[1]],corners[f[2]],corners[f[3]],mat,id);
            }
        }
        function bar(x,y,z,x1,y1,w=.071,depth=.112,mat=2) {
            box((x+x1)*.5,(y+y1)*.5,z,Math.hypot(x-x1,y-y1)+(mat===2||mat===7?w*.98:.008),w,depth,mat,Math.atan2(y1-y,x1-x));
        }
        function ring(x,y,z,rx,ry,r,mat=3,a0=0,arc=Math.PI*2){
            const steps=Math.ceil(Math.abs(arc)*7);
            for(let i=0;i<steps;i++){
                const u=a0+arc*i/steps,v=a0+arc*(i+1)/steps;
                bar(x+rx*Math.cos(u),y+ry*Math.sin(u),z,x+rx*Math.cos(v),y+ry*Math.sin(v),r,r,mat);
            }
        }
        function finish(){
            const g=new T.BufferGeometry();
            g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
            g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
            g.setAttribute('detail',new T.Float32BufferAttribute(info,4));
            g.setAttribute('kind',new T.Float32BufferAttribute(tag,2));
            g.setIndex(indices);g.computeBoundingSphere();
            const o=new T.Mesh(g,material);o.name=name;parent.add(o);return o;
        }
        return {box,bar,ring,finish};
    }
    const frame=builder(root,'Trestles, lintels, beams and boards');
    const B=frame.box;
    const floor=-12, ceiling=7.12;
    // Tongue-and-groove floor and ceiling. Each board has its own fibre direction.
    B(0,-12.24,8.7,22,.16,27,7);
    for(let i=0;i<24;i++){
        const x=-11+(i+.5)*22/24;
        B(x,-12.086,8.55,22/24-.016,.172,26,4);
        B(x,7.26,5,22/24-.013,.28,18.6,8);
    }
    B(0,7.5,5,22,.16,18.6,7);
    for(let j=0;j<5;j++){
        const z=-3.4+4.21*j;
        B(0,6.81,z,22,.63,.56,0);
        B(0,6.44,z,22,.135,.67,9);
        for(const k of [-1,1]){
            B(k*10.24,6.12,z,1.52,.39,.50);
            B(k*10.5,5.86,z,.96,.19,.37,8);
            B(k*10.05,5.93,z,2.09,.265,.29,0,-k*.61);
        }
    }
    // Deep sidewall stiles with inset, fluted panels and bamboo poles.
    for(const k of [-1,1]){
        B(k*11.15,-2.4,5,.33,19.2,18.2,7);
        for(let j=0;j<24;j++){
            let z=-3.625+.75*j;
            B(k*10.99,-2.4,z,.212,19.1,.731,j%6===0?8:0);
            B(k*10.868,-2.4,z-.357,.081,19.1,.055,9);
        }
        for(let j=0;j<5;j++){
            const z=-3.46+j*4.27;
            B(k*10.73,-2.4,z,.58,19.2,.57);
            B(k*10.365,-2.4,z,.158,19.2,.39,8);
            B(k*10.28,-2.4,z-.156,.06,19.2,.049,9);
            for(const y of [-11.46,-4.36,4.85,5.13]){
                B(k*10.61,y,z,.84,.165,.735,8);
                B(k*10.61,y+.097,z,.89,.061,.77,9);
            }
        }
        for(const y of [-11.7,-7.8,-4.35,4.88,5.39]){
            B(k*10.73,y,5,.42,.319,18,8);
            B(k*10.69,y+.198,5,.48,.086,18,0);
        }
        // A narrow row of bamboo slats either side of the window.
        for(let j=0;j<6;j++){
            let x=k*(5.12+j*.929);
            B(x,-2.35,-4.216,.91,19.15,.41,0);
            B(x-k*.43,-2.35,-3.996,.051,19.15,.146,9);
        }
        B(k*7.66,-2.35,-4.52,6.63,19.22,.28,7);
        for(const y of [-11.73,-7.72,-4.39,4.97,6.04]){
            B(k*7.61,y,-3.925,6.73,.31,.32,0);
            B(k*7.61,y+.169,-3.77,6.73,.092,.131,9);
        }
        for(const a of [7.69,10.52]){
            B(k*a,-2.38,-3.69,.44,19.2,.69,8);
            B(k*a,-2.38,-3.33,.288,19.2,.095,0);
        }
        // Window jamb and facing bead; opening proper remains clear to x=4.10.
        B(k*4.4,-2.435,-3.972,.60,19.14,.83);
        B(k*4.502,-2.43,-3.50,.405,19.14,.157,9);
        B(k*4.201,.33,-3.52,.176,8.46,.136,8);
        B(k*4.121,.33,-3.461,.042,8.46,.043,6);
        B(k*4.730,-2.43,-3.473,.072,19.14,.14,8);
        B(k*4.67,-2.43,-3.402,.068,19.14,.075,9);
        for(const y of [-4.53,4.90]){
            B(k*4.433,y,-3.968,.80,.31,.93);
            B(k*4.426,y+.18,-3.968,.873,.065,.966,9);
        }
        for(let j=0;j<8;j++){
            let x=k*(5.034+j*.251);
            B(x,.26,-3.895,.226,8.84,.253,j%2===0?0:8);
            B(x-.059,.26,-3.754,.051,8.85,.044,9);
            for(let r=0;r<4;r++){
                const y=-3.47+r*2.32+rnd()*.63;
                B(x,y,-3.883,.241,.061,.315,8);
                B(x,y+.053,-3.883,.235,.033,.298,9);
            }
        }
        // Timber around the sliding panels. Allow their outer ends to travel behind the jambs.
        B(k*9.08,-2.4,14.64,4.16,19.3,.265,7);
        for(let i=0;i<5;i++){
            B(k*(7.49+i*.787),-2.42,13.62,.77,19.16,.27,8);
        }
        B(k*7.32,-2.4,13.44,.67,19.19,.502,0);
        B(k*7.527,-2.4,13.146,.329,19.19,.139,9);
        B(k*7.055,-2.4,13.207,.156,19.19,.158,8);
        for(const y of [-11.52,-8.74,3.97,5.82]){
            B(k*7.337,y,13.424,.975,.231,.67,0);
            B(k*7.337,y+.108,13.412,1.05,.053,.742,9);
        }
    }
    B(0,-8.18,-4.312,8.59,7.68,.42,7);
    for(let i=0;i<11;i++)B(-3.8+i*.76,-8.145,-4.043,.746,7.75,.295);
    // Three-step sill, damp on its exposed face.
    B(0,-4.45,-3.89,8.52,.462,.84,8);
    B(0,-4.195,-3.701,8.70,.192,1.12,0);
    B(0,-3.998,-3.691,8.68,.196,1.36,6);
    B(0,-4.117,-3.043,8.74,.078,.154,9);
    B(0,-3.973,-3.091,8.52,.145,.061,6);
    B(0,-4.61,-3.494,8.19,.124,.13,9);
    B(0,-8.78,-3.771,8.46,.27,.278,0);
    B(0,-11.64,-3.72,8.46,.56,.389,0);
    B(0,5.9,-4.087,8.59,2.39,.539,8);
    B(0,4.819,-3.954,8.7,.439,.778);
    B(0,4.692,-3.51,8.29,.18,.156,9);
    B(0,5.072,-3.901,8.85,.127,.995,9);
    // Rails, stops and the transom above the sliding door.
    B(0,5.824,14.26,22,3.352,.27,8);
    B(0,4.29,13.93,22,.57,.91,0);
    B(0,4.038,13.502,14.02,.155,.2,9);
    B(0,4.684,13.93,22,.219,.937,8);
    B(0,6.20,13.834,22,.25,.42,0);
    B(0,-11.872,13.97,14.61,.234,1.119,8);
    B(0,-11.707,13.48,14.52,.075,.156,9);
    for(let i=-13;i<=13;i++){
        B(i*.53,5.482,13.74,.119,1.21,.19,0);
        if(i%2===0)B(i*.53,5.472,13.64,.49,.49,.1,9,Math.PI/4);
    }
    for(const side of [-1,1]){
        B(side*6.35,-8.12,17.83,1.06,7.83,7.41,8);
        B(side*6.35,1.44,17.83,1.06,11.3,7.41,8);
        B(side*4.678,-2.39,19.896,.64,19.21,.743,8);
    }
    B(0,-2.42,21.43,22.16,19.2,.39,5);
    B(0,6.90,17.576,22.16,.31,7.98,8);
    frame.finish();

    // Two 7-unit doors, with paper insets, joined key-fret panels and bronze bosses.
    function makeLeaf(sign){
        const group=new T.Group();
        group.position.set(sign*3.5,0,14);
        group.name=sign===-1?'west sliding screen':'east sliding screen';root.add(group);
        const g=builder(group,'paper screen'),b=g.box;
        const wide=6.135,top=3.54,base=-8.489,hh=top-base;
        b(0,(top+base)*.5,.087,wide+.065,hh+.078,.066,1);
        for(let k of [-1,1]){
            b(k*3.276,-4,.001,.448,16,.411);
            b(k*3.106,-4,-.209,.128,15.99,.112,9);
            b(k*3.455,-4,-.216,.063,15.98,.103,8);
            b(k*3.017,(top+base)*.5,-.056,.126,hh+.086,.265,0);
            b(k*2.936,(top+base)*.5,-.086,.052,hh-.063,.131,8);
        }
        b(0,3.776,0,6.345,.448,.39);
        b(0,3.542,-.126,6.112,.126,.15,9);
        b(0,-8.729,0,6.282,.49,.41);
        b(0,-8.498,-.136,6.06,.126,.192,9);
        // Battens and back projections. A fine shadow groove under each bar reads at oblique angles.
        function rail(x1,y1,x2,y2,w=.091){
            g.bar(x1,y1,-.037,x2,y2,w,.195,2);
            g.bar(x1+.009,y1-.017,.042,x2+.009,y2-.017,w+.035,.021,7);
        }
        function fret(cy) {
            const s=.493;
            const R=(x,y,X,Y,w)=>rail(x*s,cy+y*s,X*s,cy+Y*s,w);
            for(const k of [-1,1]){
                R(k*1.34,-1.55,k*1.34,1.55,.106);
                R(-1.34,k*1.55,1.34,k*1.55,.106);
                R(k*4.81,-6.1,k*4.81,6.1);
                R(k*3.775,-4.81,k*3.775,4.81);
                R(-5.96,k*4.81,5.96,k*4.81);
                R(0,k*1.55,0,k*4.81);
                R(k*1.34,0,k*4.81,0);
                for(const l of [-1,1]){
                    const q=(x,y,X,Y,w)=>R(x*k,y*l,X*k,Y*l,w);
                    q(1.33,.385,2.18,.385);
                    q(2.18,.385,2.18,1.76);
                    q(2.18,1.76,3.775,1.76);
                    q(3.02,1.76,3.02,3.025);
                    q(3.02,3.025,1.34,3.025);
                    q(1.34,3.025,1.34,4.81);
                    q(0,2.20,1.34,2.20);
                    q(1.34,2.20,1.34,3.025);
                    q(3.775,.84,4.81,.84);
                    q(4.81,2.33,5.99,2.33);
                    q(4.81,3.81,5.99,3.81);
                    q(2.18,3.025,2.18,3.81);
                    q(2.18,3.81,4.81,3.81);
                    q(1.34,4.81,1.34,6.07);
                    q(3.775,4.81,3.775,6.07);
                    q(0,5.51,1.34,5.51);
                }
            }
            for(const i of [-1,1])R(0,4.81*i,0,6.07*i,.098);
        }
        const mid=(top+base)*.5;
        fret(mid+hh*.25);fret(mid-hh*.25);
        rail(-2.963,mid,2.963,mid,.098);
        for(let m=0;m<4;m++){
            let a=m*Math.PI/2;
            g.ring(Math.cos(a)*.276,mid+Math.sin(a)*.276,-.164,.296,.296,.071,3,a-Math.PI*.606,Math.PI*1.212);
        }
        g.ring(0,mid,-.159,.23,.23,.044,2);
        b(0,mid,-.179,.116,.116,.087,3,Math.PI*.25);
        // A small vertical recessed pull near the centre seam.
        const hand=-sign*3.259;
        b(hand,-4.48,-.228,.229,1.28,.075,3);
        b(hand,-4.48,-.275,.151,1.056,.028,8);
        b(hand,-4.48,-.284,.076,.934,.031,7);
        for(let r of [-1,1])b(hand,-4.48+.585*r,-.276,.054,.047,.029,8,Math.PI/4);
        // Carved lower panels and tracery.
        b(0,-10.38,.074,6.34,3.36,.24,0);
        for(const y of [-9.02,-9.891,-11.567]){
            b(0,y,-.067,6.335,.177,.269,8);
            b(0,y+.096,-.183,6.153,.054,.097,9);
        }
        for(const q of [-1,1]){
            b(q*2.906,-10.294,-.09,.118,2.7,.178,9);
            b(q*2.765,-10.294,-.079,.061,2.57,.114,8);
            g.bar(q*.21,-9.474,-.089,q*2.26,-9.474,.082,.143,8);
            g.bar(q*2.24,-9.48,-.089,q*2.528,-9.33,.074,.143,8);
            for(const m of [-1,1]){
                let y=-10.706+.497*m;
                g.bar(q*.51,y,-.067,q*2.343,y,.058,.119,8);
                g.bar(q*2.34,y,-.067,q*2.34,y-m*.195,.061,.119,8);
                g.bar(q*2.34,y-m*.195,-.067,q*2.59,y-m*.195,.06,.119,8);
            }
        }
        b(0,-11.813,-.06,6.5,.32,.285,8);
        g.ring(0,-10.69,-.08,.56,.54,.074,8);
        g.ring(0,-10.69,-.112,.432,.432,.026,9);
        b(0,-10.69,-.082,.451,.451,.096,9,Math.PI*.25);
        b(0,-10.69,-.151,.342,.342,.053,8,Math.PI*.25);
        g.finish();
        return group;
    }
    const west=makeLeaf(-1),east=makeLeaf(1);
    // Tiny moving glints on the exposed timber, plus diffuse suspended motes.
    // One point-cloud pass. No texture sprites or screen-space photographs.
    const drops=[],dynamics=[];
    function mote(x,y,z,k,r){
        drops.push(x,y,z);
        dynamics.push(k,rnd(),rnd(),r);
    }
    for(let i=0;i<113;i++){
        mote((rnd()-.5)*8.02,-3.883,-4.23+rnd()*1.143,1,.72+rnd()*1.26);
    }
    for(let side of [-1,1]){
        for(let i=0;i<17;i++){
            mote(side*(4.102+rnd()*.071),rnd(),-3.422-.007*rnd(),2,.38+rnd()*.48);
        }
    }
    for(let i=0;i<151;i++)mote((rnd()-.5)*17,-8.1+11.55*rnd(),-3.3+rnd()*15,0,.57+rnd()*.69);
    const particles=new T.BufferGeometry();
    particles.setAttribute('position',new T.Float32BufferAttribute(drops,3));
    particles.setAttribute('motion',new T.Float32BufferAttribute(dynamics,4));
    const spark=new T.ShaderMaterial({
        uniforms:common,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
        vertexShader:`
         attribute vec4 motion;
         uniform float uTime;
         varying float alpha,mode;
         void main(){
           mode=motion.x;
           float id=motion.y;
           float t=uTime*(.76+.59*motion.z);
           vec3 p=position;
           float sz=motion.w;
           alpha=0.;
           if(mode<.5){
              p+=vec3(sin(t*.39+37.*id)*.29,sin(t*.146+21.*id)*.65,cos(t*.49+64.*id)*.13);
              alpha=.038+.117*pow(max(.0,sin(t*.83+24.*id)),2.);
           }else if(mode<1.5){
              float pulse=fract(t*.99+id*29.);
              p.y+=.058*sin(pulse*3.14159);
              p.x+=.05*pulse;
              alpha=.67*pow(1.-pulse,3.);
              sz*=1.6;
           }else{
              float life=fract(t*(.075+.11*position.y)+id*11.);
              p.y=4.62-8.58*mix(life,life*life,.31);
              alpha=.45*smoothstep(.0,.14,life)*(1.-smoothstep(.95,1.,life));
              sz*=2.0;
           }
           vec4 q=modelViewMatrix*vec4(p,1.);
           gl_Position=projectionMatrix*q;
           float s=clamp(11./max(1.,-q.z),.4,3.);
           gl_PointSize=sz*s*(mode<.5?2.2:5.0);
         }`,
        fragmentShader:`
          varying float alpha,mode;
          void main(){
            vec2 uv=gl_PointCoord*2.-1.;
            if(mode>1.5)uv.x*=5.;
            else if(mode>.5)uv.y*=4.2;
            float a=alpha*max(0.,1.-length(uv));
            gl_FragColor=vec4(.57,.807,1.,a);
          }`
    });
    const points=new T.Points(particles,spark);
    points.name='Moonlit humidity and moving water';points.frustumCulled=false;root.add(points);
    function update(t,state){
        let d=Math.max(0,Math.min(1,Number(state&&state.door)||0));
        west.position.x=-3.5-d*2;
        east.position.x=3.5+d*2;
        clock.value=t;open.value=d;
    }
    update(0,null);
    return update;
}

