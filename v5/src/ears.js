// Pixel landmarks from heads.png. Each row traces the outer helix and tragus
// of each ear independently. The second portrait is shifted by 887 pixels.
function pinnae(head,twin){
 const T=THREE, tex=new T.Texture(window.albedo)
 tex.needsUpdate=true
 tex.anisotropy=4
 const rows=[
 // y, left outer, left inner, right inner, right outer, outer x, root x
 [359,186,187,719,720,.766,.765],
 [362,180,195,718,721,.788,.729],
 [366,177,201,711,726,.801,.699],
 [370,175,205,706,729,.811,.683],
 [380,173,211,698,732,.824,.658],
 [390,172,214,694,733,.832,.647],
 [405,172,219,690,733,.841,.634],
 [420,172,222,685,733,.846,.625],
 [435,174,226,683,732,.843,.616],
 [450,179,229,679,728,.832,.604],
 [465,186,231,677,721,.809,.588],
 [480,196,232,676,712,.776,.571],
 [490,203,233,675,705,.751,.559],
 [505,214,236,673,695,.716,.539],
 [515,221,237,671,688,.692,.533],
 [521,226,237,670,683,.673,.536],
 [525,231,238,669,679,.658,.546],
 [528,236,238,669,674,.638,.568],
 [529,237,238,669,670,.606,.605]]
 const mat=new T.ShaderMaterial({
   uniforms:{p:{value:tex}},
   vertexShader:`
   varying vec3 nn,V;varying vec2 st;varying float front;
   attribute float amount;
   void main(){
     nn=normalMatrix*normal;st=uv;front=amount;
     vec3 pos=position;
     pos.z-=.058;pos.x*=.964;
     vec4 mv=modelViewMatrix*vec4(pos,1.);
     V=-mv.xyz;gl_Position=projectionMatrix*mv;
   }`,
   fragmentShader:`
   varying vec3 nn,V;varying vec2 st;varying float front;
   uniform sampler2D p;
   void main(){
     vec3 n=normalize(nn);
     float e=abs(dot(n,normalize(V)));
     float k=dot(n,normalize(vec3(.83,.21,.45)));
     vec3 c=mix(vec3(.581,.509,.593),texture2D(p,st).rgb,smoothstep(.04,.47,front));
     c*=mix(vec3(.472,.474,.591),vec3(.726,.765,.851),smoothstep(-.12,.08,k))*vec3(.57,.609,.656);
     c=mix(c,vec3(.72,.83,.955),(1.-smoothstep(.07,.37,e))*smoothstep(.27,.91,k)*.81);
     gl_FragColor=vec4(mix(vec3(.034,.031,.061),c,smoothstep(.015,.116,e)),1.);
   }`
 })
 const pt=[],uv=[],idx=[],amount=[]
 const N=48,H=(rows.length-1)*3
 for(let side of [-1,1]){
   const offset=amount.length
   for(let j=0;j<=H;j++){
     const r=Math.min(rows.length-2,Math.floor(j/3)),f=j/3-r
     let [y,lo,li,ri,ro,mx,mn]=rows[r].map((a,k)=>{
       const b=rows[r+1][k],c=rows[Math.max(0,r-1)][k],d=rows[Math.min(r+2,rows.length-1)][k]
       return a+.5*f*((b-c)+f*((2*c-5*a+4*b-d)+f*(3*a-3*b+d-c)))
     })
     const t=(y-359)/170
     const shape=Math.pow(Math.max(.00001,Math.sin(Math.PI*t)),.47)
     const bell=(x,w)=>Math.exp(-x*x/(w*w))
     for(let i=0;i<=N;i++){
       const a=side*i*2*Math.PI/N,u=.5+.5*Math.sin(a),front=Math.cos(a)
       const tx=side<0?li+(lo-li)*u:ri+(ro-ri)*u
       let x=mn+u*(mx-mn)
       let z=.284+.016*t-(u-.5)*.168*shape+.077*shape*front
       if(front>0){
         const hollow=bell(u-.39,.29)*bell(t-.524,.138)
         const helix=bell(u-.88,.113)*bell(t-.36,.32)
         const ridge=bell(u-.64,.116)*bell(t-.481,.202)
         const relief=(.022*helix+.013*ridge-.026*hollow)*front
         x+=relief*.66;z+=relief
       }
       pt.push(side*(x-.016),.058-.452*t,z+.003)
       uv.push((tx+.5+(twin?887:0))/1774,1-((side<0?y:Math.max(363,y))+.5)/887)
       amount.push(front)
       if(j<H&&i<N){
         const l=offset+j*(N+1)+i,h=l+N+1
         idx.push(l,h,l+1,h,h+1,l+1)
       }
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pt,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('amount',new T.Float32BufferAttribute(amount,1))
 g.setIndex(idx);g.computeVertexNormals()
 const normals=g.attributes.normal
 for(let i=0;i<amount.length;i+=N+1){
   const n=new T.Vector3().fromBufferAttribute(normals,i).add(new T.Vector3().fromBufferAttribute(normals,i+N)).normalize()
   normals.setXYZ(i,n.x,n.y,n.z);normals.setXYZ(i+N,n.x,n.y,n.z)
 }
 const mesh=new T.Mesh(g,mat)
 mesh.name='Helices and lobes'
 head.add(mesh)
 return mesh
}
