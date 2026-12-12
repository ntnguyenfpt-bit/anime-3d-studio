// Staging in room coordinates. The brothers share a sightline across the sliding door.
// Poses are sampled continuously, independently of playback rate.
function mise(t){
 const {sin,cos,exp,sqrt,max,min,PI,atan2}=Math,f=t*24,i=Math.round(f);
 const ramp=(lo,hi)=>{const v=max(0,min(1,(f-lo)/(hi-lo)));return v*v*(3-2*v)};
 const pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d),gauss=(a,w)=>exp(-(((f-a)/w)**2));
 const blink=(...times)=>times.reduce((v,x)=>max(v,pulse(x,x+1.85,x+2.5,x+6)),0);
 const wind=.39+.19*sin(t*1.503)+.14*sin(2.47*t+.87)+.15*sin(.59*t)+.24*gauss(210,15);
 const door=(.64*ramp(149,170)+.36*ramp(177,201))*(1-ramp(950,976));
 const breathA=sin(t*1.61-.77)+.16*sin(t*3.22),breathB=sin(t*2.1+.82)+.22*sin(t*4.2);
 const talk=speech.kin[i]||0,aa=speech.env[i]||0,oo=speech.round[i]||0;
 const speakingA=f>=230&&f<277||f>=413&&f<440||f>=874&&f<904;
 const speakingB=f>=158&&f<230||f>=277&&f<413||f>=904&&f<949;
 const move=ramp(191,232),ret=ramp(876,936),shift=ramp(182,216);
 const angle=1.77-.072*ramp(87,113)-1.68*shift+.079*move+.047*gauss(260,10)-.073*gauss(741,53)
    +.009*sin(1.57*t)+.102*gauss(842,33)+1.66*ramp(872,920);
 const torso=1.18-.94*move+.061*sin(t*.62)+.94*ret;
 const a={
   x:-.83+.004*breathA-.135*move+.11*ret,y:-.047*gauss(215,10),z:-2.04+.185*move-.1*ret+.004*sin(t),
   yaw:torso,turn:angle-torso,
   nod:.039+.086*gauss(63,31)-.116*gauss(131,32)+.088*gauss(201,7)-.068*gauss(240,12)
    +.072*gauss(268,7)+.038*gauss(361,25)+.137*gauss(425,5)+.026*ramp(510,588)-.08*gauss(712,35)
    +.102*gauss(764,30)-.136*gauss(854,40)+.091*gauss(891,7)+.002*breathA,
   lean:.002*breathA+.025*gauss(196,17),roll:.021*sin(t*.66)+.048*gauss(240,16)-.038*gauss(713,30),
   swing:.014*cos(.64*t),blink:max(pulse(15,20,85,92),blink(196,273,417,614,764,886)),
   gx:.18-.26*ramp(9,16)+.29*ramp(88,94)-.92*ramp(164,168)+.65*ramp(188,218)
       +.22*gauss(252,19)-.18*gauss(315,12)+.08*ramp(395,400)-.38*pulse(718,723,760,775)+.17*ramp(835,841)+.48*gauss(882,11),
   gy:.22-.47*ramp(87,94)+.36*ramp(169,175)-.11*gauss(246,11)+.19*gauss(441,12)+.37*gauss(750,25)-.32*ramp(828,840),
   brow:.05+.33*gauss(166,13)+.21*gauss(259,11)-.32*gauss(779,33),soft:.07,
   wind:max(.07,wind),follow:.69*gauss(204,9)-.47*gauss(218,11)+.15*gauss(232,13)-.66*gauss(900,13),
   breath:breathA,sway:.056*breathA+.83*gauss(212,13)-.68*gauss(897,12),stride:.29*gauss(218,10),
   vowel:speakingA?aa:0,round:speakingA?oo:0
 };
 const step=ramp(181,225),back=ramp(910,955);
 const walk=pulse(176,186,221,230)+pulse(908,919,947,956);
 const stride=sin((f-179)*.241),bx=.24-.57*step+.46*back+.113*stride*walk+.006*breathB;
 const byaw=PI+.19-.30*step+.21*back-.066*stride*walk;
 const bend=pulse(572,618,856,890);
 const b={
   x:bx,y:-.19-.053*cos((f-180)*.482)*walk-.23*bend-.14*gauss(915,11),
   z:15.56+.24*(1.-ramp(157,185))-3.97*step+4.12*back+.055*stride*walk+.005*sin(t*1.75),
   yaw:byaw,turn:PI+.09+.041*sin(t*1.13)-byaw-.133*gauss(200,16)+.196*gauss(329,27)-.22*gauss(384,12)+.19*bend-.128*gauss(925,14),
   nod:.034+.004*breathB+.133*gauss(149,12)-.109*gauss(178,12)+.045*walk*cos(f*.482)
    -.082*gauss(232,13)+.085*gauss(270,8)-.129*gauss(303,16)+.129*gauss(330,7)-.073*gauss(369,13)+.052*gauss(403,5)
    -.08*gauss(506,17)+.043*gauss(543,22)+.254*bend-.067*gauss(896,12)+.195*gauss(914,8)-.086*gauss(937,9)
    -(speakingB?.079*talk:0),
   lean:.028+.003*breathB+.072*bend+.07*gauss(917,10),swing:.03*stride*walk+.01*sin(.77*t),
   roll:-.033+.086*gauss(167,17)-.038*gauss(222,18)+.121*gauss(293,21)-.043*gauss(336,15)+.051*gauss(362,13)
    +.065*bend+.135*gauss(927,14),
   gx:-.23+.62*pulse(176,180,203,207)-.25*gauss(233,11)+.52*pulse(291,295,323,327)-.19*gauss(377,12)
    +.16*gauss(509,16)-.44*ramp(535,542)+.27*ramp(606,615)+.37*ramp(879,884),
   gy:.08-.34*pulse(159,164,192,201)+.33*gauss(265,16)-.32*gauss(302,14)+.37*gauss(328,10)-.37*gauss(374,17)
     +.24*gauss(458,22)-.21*gauss(507,13)+.58*ramp(554,565)-.81*ramp(871,882)+.35*gauss(913,12),
   blink:max(blink(153,195,267,324,385,456,530,883,914),.45*pulse(574,587,618,655)),
   brow:.13+.66*gauss(170,14)+.36*gauss(289,17)+.46*gauss(370,8)+.66*gauss(499,14)-.77*gauss(557,24)+.68*gauss(893,12),soft:.18+.47*gauss(926,15),
   breath:breathB,sway:.079*breathB+.43*walk*stride,wind:.09+.17*wind+.28*walk,stride:walk*stride,
   follow:-.41*walk*sin(f*.241-.8)+.29*gauss(603,13)-.21*gauss(641,13)-.27*gauss(899,12),
   vowel:speakingB?aa*.93:0,round:speakingB?oo*.95:0
 };
 // Facial beats follow the Mandarin line readings. Eyes lead the head,
 // corners settle after the jaw, then tension drains from the lower lid.
 const curve=(...keys)=>{
   let prev=keys[0];
   for(let j=1;j<keys.length;j++){
     const next=keys[j];
     if(f<=next[0])return prev[1]+(next[1]-prev[1])*ramp(prev[0],next[0]);
     prev=next;
   }
   return prev[1];
 };
 const part=(0.18*(speech.env[i-1]||0)+.60*aa+.22*(speech.env[i+1]||0));
 const soften=(v)=>max(0,min(1,v));
 const sound=soften((part-.056)*1.14);
 a.gx+=curve([0,0],[7,.07],[10,-.12],[20,0],[83,-.28],[91,-.05],[112,-.05],[115,.13],[125,.07],
   [146,.06],[163,0],[178,-.11],[186,-.55],[190,-.5],[198,.32],[204,.32],[216,-.05],[230,.06],
   [245,.06],[248,-.23],[260,-.21],[263,-.045],[277,0],[407,0],[412,-.19],[420,-.18],[436,-.05],[447,-.04],
   [451,.155],[463,.135],[473,.07],[490,0],[699,0],[704,.22],[709,.18],[734,0],[749,-.03],[753,.16],[784,.065],
   [830,-.33],[835,-.25],[840,.045],[860,.085],[875,-.18],[882,.16],[903,0]);
 a.gy+=curve([0,.18],[10,.14],[16,.4],[82,.4],[94,.08],[104,-.09],[141,-.11],[166,0],[190,.21],[209,-.31],[231,-.14],
   [241,-.17],[247,.29],[260,.13],[264,-.04],[300,0],[410,-.15],[421,.27],[439,.18],[454,-.21],[474,-.22],[480,0],
   [678,.33],[693,.39],[704,-.19],[730,-.13],[737,-.24],[754,.17],[783,.17],[835,.28],[842,-.28],[871,-.15],[881,.32],[905,0]);
 a.brow+=curve([0,.04],[13,.28],[29,-.27],[60,-.36],[76,-.3],[91,.49],[101,.1],[117,.38],[147,-.06],[180,0],[188,.44],
   [204,.19],[228,-.17],[236,.13],[248,-.14],[261,.29],[274,.03],[410,-.04],[418,-.28],[435,.17],[459,-.11],[476,.23],[490,0],
   [680,-.22],[705,.17],[721,.3],[738,.16],[753,-.34],[773,-.12],[785,.31],[836,-.21],[859,.39],[883,-.22],[908,.02]);
 a.skew=.44*gauss(105,12)-.49*gauss(189,15)+.69*gauss(259,13)-.37*gauss(440,13)+.33*gauss(473,13)-.38*gauss(747,13)+.43*gauss(852,16);
 a.tight=curve([0,.08],[13,.38],[27,.7],[75,.2],[92,-.49],[102,-.14],[123,.4],[149,.27],[187,-.21],[206,.31],
   [231,.23],[239,-.21],[247,.33],[263,-.28],[273,.08],[409,.11],[417,.52],[438,-.17],[467,.45],[482,.28],
   [682,.33],[705,-.31],[732,.14],[741,-.17],[757,.49],[763,.64],[775,-.31],[789,.08],[842,.16],[864,.56],[885,-.16],[906,.21]);
 a.corner=curve([0,-.2],[17,-.61],[56,-.36],[81,-.21],[102,-.48],[128,.26],[141,.02],[183,-.24],[200,-.39],[226,-.16],
   [241,.06],[250,-.13],[260,.21],[269,.03],[276,-.27],[409,-.19],[420,-.49],[435,-.14],[469,.21],[489,.03],
   [675,.11],[693,.04],[719,.58],[733,.39],[751,-.53],[788,-.32],[834,-.29],[857,.53],[871,.24],[897,-.24]);
 a.press=.55*gauss(64,16)+.38*gauss(206,13)+.88*gauss(420,6)+.66*gauss(463,12)+.8*gauss(753,11);
 a.vowel=(speakingA?sound*(f>413&&f<440?.08:.95):0)+.144*gauss(94,7)+.113*gauss(187,8)+.10*gauss(224,8)+.092*gauss(449,7)+.084*gauss(695,9)+.13*gauss(845,11);
 a.round=speakingA?oo*(f>413&&f<440?.045:.86):0;
 b.round=speakingB?.87*oo:0;
 a.blink=max(a.blink,.75*blink(713),.92*blink(853));
 // Fang Zheng tries to sound reassuring, then looks down when the reply is short.
 b.gx+=curve([0,0],[157,.12],[167,-.19],[180,-.22],[184,.05],[276,.08],[284,.11],[289,-.2],[299,-.18],[304,.12],
   [328,.21],[346,0],[373,-.31],[381,.18],[398,.15],[401,-.11],[419,-.04],[475,-.06],[492,-.17],[496,.15],[506,.13],
   [514,-.22],[534,-.21],[546,-.38],[553,-.17],[574,.12],[586,.11],[600,-.04],[902,-.06],[916,.18],[931,-.13],[955,0]);
 b.gy+=curve([0,0],[161,.18],[165,-.26],[180,-.18],[276,.16],[282,-.29],[297,-.09],[313,.18],[322,.36],[340,0],
   [375,-.29],[392,.11],[401,-.22],[419,-.21],[481,-.26],[492,-.21],[498,.06],[520,.23],[534,.15],[540,.57],
   [548,.51],[558,.75],[579,.48],[600,.16],[910,.24],[922,-.21],[944,.36]);
 b.tight=curve([0,0],[154,.15],[166,-.53],[184,.19],[273,-.16],[282,-.38],[299,.26],[311,-.16],[330,.28],[372,-.23],
   [380,.19],[395,-.23],[405,.09],[479,-.21],[488,-.54],[505,-.12],[526,.43],[542,.07],[565,.66],[586,.74],[892,.29],[914,.16],[926,-.22],[943,.13]);
 b.brow+=.39*gauss(166,4)-.5*gauss(179,9)+.54*gauss(283,9)-.38*gauss(298,6)+.39*gauss(314,8)-.54*gauss(329,6)
     -.34*gauss(382,7)+.51*gauss(397,9)-.38*gauss(485,5)+.29*gauss(515,8)-.23*gauss(537,6)+.41*gauss(573,12);
 b.skew=-.57*gauss(171,14)+.61*gauss(294,11)-.46*gauss(317,13)+.54*gauss(394,13)-.54*gauss(496,13)+.49*gauss(524,12)-.47*gauss(561,12);
 b.corner=curve([0,0],[150,-.16],[167,.44],[175,.07],[185,-.38],[276,-.39],[287,.47],[302,.19],[311,.45],[330,-.12],[370,-.38],
   [382,.06],[400,-.64],[411,-.21],[476,.19],[489,-.16],[513,-.7],[532,-.36],[548,-.75],[565,-.95],[588,-.69],[898,-.21],[918,-.18],[929,.61],[944,.35]);
 b.press=.42*gauss(182,7)+.48*gauss(327,6)+.83*gauss(509,7)+.63*gauss(546,5)+.72*gauss(573,9);
 b.vowel=(speakingB?.976*sound:0)+.133*gauss(156,6)+.141*gauss(332,4)+.221*gauss(489,6.3)+.112*gauss(520,6)+.185*gauss(557,7)+.065*gauss(896,7);
 b.blink=max(b.blink,blink(504),.68*blink(571));
 // Keep the inner brows together. The gaze and the lower lids carry
 // the shift from concern to embarrassment. Avoid a continuous eyebrow seesaw.
 a.skew*=.065;
 b.skew*=.083;
 a.brow=.39*a.brow+.16*gauss(125,17)-.21*gauss(881,17);
 b.brow=.67*b.brow+.3*gauss(172,15)+.36*gauss(360,14)-.26*gauss(540,18);
 a.corner+=.35*gauss(132,12)-.19*gauss(886,9);
 b.corner+=.24*gauss(169,11)+.29*gauss(310,20)-.22*gauss(494,14);
 b.gy+=.36*gauss(170,12)+.32*gauss(321,9);
 b.tight+=.34*gauss(173,11)+.24*gauss(333,9)-.27*gauss(396,8);
 a.tight+=.157*gauss(878,19);
 a.blink*=1.-.94*pulse(872,882,899,904);
 const settle=.226*pulse(76,117,147,188);
 a.yaw+=settle;
 a.turn-=settle;
 const sky=pulse(108,109,149,150),cutaway=pulse(868,869,903,904);
 a.moon=.91*sky+.74*cutaway;
 let Z={a,b,door,wind,moon:a.moon,shower:f>=109&&f<150};

 function shot(eye,target,fov,iris=1,bank=0,focus){
   return {...Z,eye,target,fov,iris,bank,focus};
 }
 // Camera offset is measured on the tangent to the line of sight.
 function close(actor,ang,dist,height,sy,slide,fy,iris=1,bank=0,tracking=.57){
   let x=(actor===a?-.9:-.13)*(1-tracking)+actor.x*tracking;
   let y=(actor===a?0:-.19)*(1-tracking)+actor.y*tracking;
   if(f>=187)slide*=-1;
   let z=actor.z,c=cos(ang),s=sin(ang);
   return shot([x+s*dist+slide*c,y+sy,z+c*dist-slide*s],[x+c*slide,y+fy,z-s*slide],2*atan2(height/2,dist)*180/PI,iris,bank,dist-.73);
 }
 if(f<75){
  let q=f/75;
  a.nod+=.209*ramp(43,82);
  return close(a,.739+.127*q,9.1-.53*q,4.24-.53*q,.71-.35*q,1.213-.22*q,-.47+.19*q,1.12,0,.93)
 }
 if(f<109){
  let q=(f-75)/75;
  a.nod+=.227-.025*q;
  a.gy+=.32;
  a.turn-=.022;
  return close(a,.352-.061*q,9.76,1.84+.38*q,.117-.146*q,.773-.145*q,-.487+.063*q,1.27,0,.966)
 }
 if(f<150){
  // Below the wet sill, looking back through the rain at the open window.
  const q=ramp(109,157);
  a.nod+=.139-.117*ramp(109,129)+.028*ramp(138,150);
  a.turn+=.213+.084*q;
  a.gx-=.24;
  a.gy+=.29;
  a.wind+=.15*gauss(131,13);
  return shot([5.55-.545*q,-3.04+.29*q,-8.6+.498*q],[-.43-.26*q,-1.09+.235*q,-2.04],32.11-.93*q,.95,-.071+.022*q,8.84-.83*q)
 }
 if(f<187){
  let q=(f-150)/38;
  b.nod+=.049*(1.-q);b.roll+=.055*gauss(168,9);
  return shot([1.45-q*.36,-.28,3.14+q*.81],[.17,-1.79+.222*q,14.66],31.08-.68*q,.97,0,11.84-.9*q)
 }
 if(f<277){
  let q=(f-187)/90,lead=ramp(187,224);
  return close(a,.71-.32*q,7.68,3.97-.77*q,.09+.225*q,.61-1.08*lead+.12*q,-.353+.051*q,1.27,0,.84)
 }
 if(f<332){
  let q=(f-277)/55;
  return close(b,PI-.64+.152*q,8.1,3.91-.31*q,.91-.27*q,-.79+.161*q,-.472,1.19)
 }
 if(f<373){
  return shot([.55+.18*ramp(332,373),.31,-3.43],[-1.76,-.87,10.64],22.3,1.19,0,14.38)
 }
 if(f<408){
  let q=(f-373)/35;
  return close(b,PI-.152+.121*q,7.63,2.76-.24*q,.51,-.31,-.318,1.15)
 }
 if(f<479){
  let q=(f-408)/71;
  return close(a,.22-.147*q,7.9,2.94-.63*q,.21,.017,-.365+.061*q,1.1)
 }
 if(f<524){
  let q=(f-479)/45;
  return close(b,PI-.028-.056*q,7.9,2.31-.227*q,.21,-.013,-.306+.028*q,1.21)
 }
 if(f<592){
  let q=(f-524)/68;
  return close(b,PI-.596+.202*q,6.72,2.368+.39*q,.48,-.71+.16*q,-.321-.16*q,1.39,.019,.93)
 }
 if(f<676){
  let q=(f-592)/84;
  return shot([1.06-.59*q,1.33-.29*q,-3.19],[-1.12-.31*q,-1.41-.512*q,11.46],20.9+q*2.67,1.36,0,14.17)
 }
 if(f<734){
  let q=(f-676)/58;
  return close(a,.777-.11*q,8.73,4.27-.57*q,.86-q*.54,-1.02+.097*q,-.61,1.14)
 }
 if(f<789){
  let q=(f-734)/55;
  return close(a,.34-.14*q,7.25,1.22-.185*q,.11,-.22+.19*q,-.141+.012*q,1.4)
 }
 if(f<830){
  let q=(f-789)/41;
  Z.a=null;Z.b=null;
  return shot([-.62+q*.52,.04,-3.52],[1.35+1.17*q,-.7+1.26*q,-26],37,.43,.002,21)
 }
 if(f<869){
  let q=(f-830)/74;
  return close(a,.43+.32*q,7.5,2.39+1.24*q,.32-.27*q,-.55+.21*q+1.11*ramp(876,910),-.267-.3*q,1.23)
 }
 if(f<904){
  // Low three-quarter close-up on the dismissal. Hold the eye line to the cut.
  const q=ramp(869,904);
  a.turn-=.72*ramp(876,903);
  a.gx-=.21*q;
  return close(a,.927+.088*q,7.53,1.745+.20*q,-1.22+.195*q,-.295+.18*q,-.395+.042*q,1.2,.09-.032*q,.96)
 }
 if(f<945){
  let q=(f-904)/41;
  return close(b,PI-.325-.073*q,6.79+q*.61,3.38+.78*q,.21,-.42,-.62,1.16)
 }
 if(f<977){
  let q=(f-945)/32;
  return shot([.53+.39*q,-.31,5.11-q*.39],[.15,-.86,14.67],29,1.02)
 }
 return shot([.92,-.31,4.72],[.15,-.86,14.67],29,1.02)
}

