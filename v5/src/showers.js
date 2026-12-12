// Close moonlit rain seen from outside the window. The world-space volume only
// runs for the reverse angle; its water never crosses the sill into the room.
function buildShowers(scene) {
  const T = THREE, geometry = new T.BufferGeometry();
  const position = [], uv = [], spray = [], index = [];
  let seed = 0x638bf92;
  function rand() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // Groups of companion drops follow nearly the same path in the same gust.
  for (let n=0; n<3180; n++) {
    const x = -10 + rand()*19, y = rand()*16, z = -9.65+rand()*7.35;
    const speed = 24 + 13*rand(), slant = .394 + rand()*.056;
    const count = 1 + Math.floor(3.1*rand()**1.45);
    for (let j=0; j<count; j++) {
      const i = position.length/3;
      const dx = .044*j, dz = rand()*.043*j, phase = y + j*(rand()-.5)*.81;
      const rad = .03 + rand()**2*.04, power = (.116+.179*rand())*(j ? .75 : 1);
      for (const [side,head] of [[-1,0],[1,0],[1,1],[-1,1]]) {
        position.push(x+dx, phase, z+dz);
        uv.push(side,head);
        spray.push(speed,slant,rad,power);
      }
      index.push(i,i+1,i+2,i,i+2,i+3);
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('spray',new T.Float32BufferAttribute(spray,4));
  geometry.setIndex(index);
  const uniforms = {time:{value:0}, wind:{value:.5}};
  const material = new T.ShaderMaterial({
    uniforms, transparent:true, blending:T.AdditiveBlending, side:T.DoubleSide,
    forceSinglePass:true, depthWrite:false, depthTest:true, toneMapped:false,
    vertexShader:`
      attribute vec4 spray;
      uniform float time,wind;
      varying vec4 ink;
      varying vec2 clipRain;
      void main() {
        float gust = .022*sin(.92*time+.19*position.z) + .03*(wind-.5);
        vec3 down = vec3(-.72*(spray.y+gust),-1.,-.695*(spray.y+gust));
        // Integrate the motion over the frame exposure. The velocity has a
        // component away from the house, so rain sheds off the front of the eave.
        float fall = mod(position.y+time*spray.x,16.)-8.;
        float lengthOfTrail = spray.x*(.029+spray.z*.22);
        vec3 world = vec3(position.x,-2.,position.z) +
                     (fall-(1.-uv.y)*lengthOfTrail)*down;
        vec4 eye = modelViewMatrix*vec4(world,1.);
        vec3 motion = mat3(modelViewMatrix)*down;
        vec2 axis = motion.xy*max(.05,-eye.z) + eye.xy*motion.z;
        vec2 normalToPath = normalize(vec2(-axis.y,axis.x));
        float soft = 1.-smoothstep(1.55,4.6,-eye.z);
        eye.xy += normalToPath*uv.x*spray.z*(1.+.23*soft);
        gl_Position = projectionMatrix*eye;
        float gleam = .87+.13*sin(position.x*14.+position.z*9.+time*3.7);
        // Light drops out under the shaded end of the eave.
        float shade = .27+.94*smoothstep(-5.7,-1.,world.x+world.z);
        ink = vec4(uv, spray.w*gleam*(1.-.54*soft)*shade,soft);
        clipRain = vec2(-world.z,-eye.z);
      }`,
    fragmentShader:`
      varying vec4 ink;
      varying vec2 clipRain;
      void main(){
        float depthFade = smoothstep(4.27,4.74,clipRain.x)*
                          smoothstep(1.,2.15,clipRain.y);
        float line = exp(-ink.x*ink.x*mix(13.,5.,ink.w));
        float halo = exp(-ink.x*ink.x*4.);
        float tip = smoothstep(.0,.31,ink.y)*(1.-smoothstep(.83,1.,ink.y));
        vec3 ice = mix(vec3(.29,.56,.99),vec3(.64,.855,1.),line*.86);
        gl_FragColor = vec4(ice, (.76*line+.24*halo)*depthFade*ink.z*tip);
      }`
  });
  const shower = new T.Mesh(geometry,material);
  shower.name = 'Moonlit spray beyond the sill';
  shower.visible = false;
  shower.frustumCulled = false;
  shower.renderOrder = 25;
  scene.add(shower);
  // The village's ribbon field faces the opposite camera and would fill the
  // lens with edge-on streaks. Substitute this field for the duration of the shot.
  const background = ['Slant rain | near and far curtains','Roof-edge beads and streams','Swaying bamboo and mountainside pines']
    .map(name=>scene.getObjectByName(name)).filter(Boolean);
  const previous = [];
  return function update(t,Z) {
    const active = !!Z?.shower;
    if (active !== shower.visible) {
      background.forEach((mesh,i)=>{
        if (active) previous[i] = mesh.visible;
        mesh.visible = active ? false : previous[i];
      });
    }
    shower.visible = active;
    if (!shower.visible) return;
    uniforms.time.value = t;
    uniforms.wind.value = Z.wind ?? .5;
  };
}
