// Bài thử chuyển hướng nhìn ở cửa sổ. Thay các nhịp và máy quay theo nội dung thật.
// t tính bằng giây. Z.a và Z.b là hai vị trí trong scene.json. null sẽ ẩn vai.
// Nên xác định lại mốc diễn xuất bằng khung hình khi đã chốt lời thoại.
function mise(t) {
  const f=t*24, {sin,cos,PI}=Math;
  const at=(lo,hi)=>{const x=Math.max(0,Math.min(1,(f-lo)/(hi-lo)));return x*x*(3-2*x)};
  const beat=(center,width)=>Math.exp(-(((f-center)/width)**2));
  const blink=k=>at(k,k+2)-at(k+2.5,k+6);
  const cut=Math.round(SHOT.frames*.60);
  const look=Math.max(1,Math.round(cut*.22));
  const eyes=at(look,look+4), head=at(look+3,look+23), body=at(look+9,look+33);
  const wind=.34+.086*sin(t*1.76)+.069*sin(3.85*t);
  const a={
    x:-.83,y:0,z:-2.04,yaw:1.09-.65*body,turn:.43-1.29*head+.64*body,
    gx:.08-.82*eyes+.64*head,gy:.07+.16*beat(look+11,7),
    blink:blink(look+7),nod:.076+.065*beat(look+10,6)-.04*head,
    brow:.04+.107*beat(look+2,6),corner:-.04,skew:0,tight:.13+.31*head,press:.2*body,
    breath:sin(t*1.61-.77),sway:.34*beat(look+19,11),
    wind,follow:.59*beat(look+14,9)-.29*beat(look+28,9)
  };
  const reply=at(cut+7,cut+22);
  const b={
    x:-.13,y:-.19,z:11.6,yaw:PI+.12,turn:-.15+.06*reply,
    gx:.12-.19*at(cut+3,cut+7),gy:.07+.35*at(cut+5,cut+12),blink:blink(cut+9),
    brow:.2+.31*beat(cut+8,10),nod:.035+.145*reply,roll:-.023,
    soft:.2,corner:-.15-.23*reply,skew:0,tight:-.12+.36*reply,press:.14*reply,
    wind:wind*.4,breath:sin(t*2.1+.82),follow:.23*beat(cut+16,7)
  };
  const state={a,b,door:1,wind,shower:false};
  const q=at(0,cut), back=at(cut,SHOT.frames);
  const [actor,ang,dist,slide,height]=f<cut
    ?[a,.86-.42*q,8,.72-.47*head,4.82-.61*q]
    :[b,PI-.48+.12*back,8.12,-.49+.21*back,4.33-.33*back];
  const x=actor.x+cos(ang)*slide,z=actor.z-sin(ang)*slide;
  return {...state,eye:[x+sin(ang)*dist,actor.y+.14,z+cos(ang)*dist],
    target:[x,actor.y-.56,z],fov:2*Math.atan2(height*.5,dist)*180/PI,focus:dist-.73,iris:1.08};
}
