/* Build with node studio.cjs, then open studio.html directly in a WebGL 2 browser. */
const fs=require('node:fs'),path=require('node:path');
const file=n=>path.join(__dirname,n);
const src=n=>fs.readFileSync(file(n),'utf8').replace(/^\uFEFF/,'');
const bytes=n=>fs.readFileSync(file(n)).toString('base64');
const ink=String.raw`
*{box-sizing:border-box}
:root{color-scheme:dark;--edge:#293040;--line:#373e4d;--paper:#f1ede4;--gold:#e9c893;--muted:#a0aabe;--fog:#171d29;--serif:Georgia,"Times New Roman",serif}
body{margin:0;background:radial-gradient(ellipse at top,#19202d 0,#0d111b 42%,#070910 90%);color:var(--paper);font:14px/1.4 "Segoe UI",system-ui,sans-serif;min-height:100vh;min-height:100dvh;display:grid;align-items:center;justify-items:center}
button,input{font:inherit;color:inherit;touch-action:manipulation}
button{display:inline-flex;align-items:center;justify-content:center;gap:.6em;background:none;cursor:pointer;min-height:36px;padding:8px 12px;border:none;border-radius:5px;transition:color .14s,background .14s;white-space:nowrap}
button:hover{background:#ffffff12;color:#fff}button:active{background:#ffffff1c}button[disabled]{opacity:.35;cursor:wait}
button:focus-visible,input:focus-visible,#screen:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round;display:block;flex-shrink:0}
[hidden]{display:none!important}
#studio{width:min(1280px,94vw,calc((100dvh - 194px)*16/9));min-width:min(94vw,580px);padding:16px 0 12px}
header,.bar,.commands,.brand,.seg,.tag,.right{display:flex;align-items:center}
header{justify-content:space-between;margin:0 0 14px;gap:15px}
.brand{gap:15px}.brand>svg{height:39px;width:39px;color:var(--gold);stroke-width:1.25}
h1{font:normal 29px/1.08 var(--serif);letter-spacing:.01em;margin:0}
.kicker{display:block;font-size:10px;font-weight:600;color:var(--gold);letter-spacing:.24em;text-transform:uppercase;margin-bottom:4px}
.seg{background:#0d111bdd;border:1px solid var(--edge);border-radius:7px;padding:3px;gap:2px;color:#b2bcd0}
.seg button{font-weight:500;font-size:13px;padding:6px 15px;min-height:33px}
.seg [aria-pressed=true]{background:#282d38;color:var(--gold);box-shadow:inset 0 0 0 1px #e9c89325}
.seg svg{width:16px;height:16px}
#player{width:100%;position:relative;background:#080b11;box-shadow:0 16px 80px #0008;border-radius:7px;overflow:hidden;border:1px solid var(--edge)}
#screen{width:100%;aspect-ratio:16/9;position:relative;container-type:inline-size;background:#0d1018;cursor:pointer;outline-offset:-2px;touch-action:manipulation}
#screen canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block}
#screen.paired{cursor:default}
#framing{position:absolute;z-index:3;top:1.65cqw;right:1.65cqw;padding:2px;display:flex;gap:2px;background:#0c1423e0;border:1px solid #d6dcee3b;border-radius:6px;box-shadow:0 1px 7px #0003;cursor:default}
#framing button{font-size:clamp(11px,1.22cqw,15px);padding:.36em .8em;min-height:25px;color:#cadaec}
#framing button[aria-pressed=true]{background:#2a3141;color:#f2d4a2}
@container(max-width:540px){#framing{flex-direction:column}#framing button{padding:.32em .55em;min-height:23px}}

#appearance{position:absolute;z-index:3;top:1.65cqw;left:1.65cqw;pointer-events:none;cursor:default}
#sample{pointer-events:auto;min-height:30px;gap:6px;padding:6px 10px;line-height:1.15;background:#0c1423cf;border:1px solid #d6dcee3b;color:#eef1fc;font-size:clamp(11px,1.22cqw,15px);box-shadow:0 1px 7px #0003}
#sample svg{width:1.22em;height:1.22em}
#sample:hover,#sample[aria-pressed=true]{color:var(--gold);border-color:#e9c89375;background:#101826f2}
#sampleFigure{width:29cqw;padding:0;margin:.75cqw 0 0;background:#0b1322ee;border-radius:5px;border:1px solid #bccce050;box-shadow:0 4px 18px #0004;overflow:hidden}
#sampleFigure img{width:100%;height:auto;display:block}
#sampleFigure figcaption{text-wrap:balance;padding:.5em .3em;text-align:center;font-size:clamp(10px,1.17cqw,15px);line-height:1.25;color:#e1cbab}
@container(max-width:480px){#sample{padding:4px 7px;min-height:26px}#sampleFigure{width:30cqw}}

#screen.paired canvas{left:50%;width:50%!important;object-fit:cover;object-position:center center}
#panels{position:absolute;inset:0 50% 0 0;background:radial-gradient(ellipse at top,#1a2538,#080c13);box-shadow:1px 0 #657080;z-index:1;pointer-events:none}
#panels img{display:block;width:100%;height:100%;object-fit:contain;user-select:none}
#panels #panel0{object-fit:cover;object-position:90% center}
#panels span{position:absolute;top:2.1cqw;left:2.1cqw;line-height:1.3;padding:.35em .75em;background:#07101ed9;border:1px solid #e9c89338;color:#f3dbb6;border-radius:4px;font-size:clamp(10px,1.25cqw,16px);font-weight:500}
#panels #renderTag{left:calc(100% + 2.1cqw);white-space:nowrap}
#inspect{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--gold);font-variant-numeric:tabular-nums}
#inspect button{min-height:34px;padding:6px 9px;border-radius:5px}
#inspect button svg{width:17px;height:17px}
#inspectPlay{background:#e9c89316}
#inspectPlay:hover{background:#e9c89329}
#inspectTime{min-width:48px;display:inline-block;color:#b4bed2;text-align:right}
#inspectZero[aria-pressed=true]{background:#e9c89317}
#compare button{min-width:43px}
#poses{display:flex;gap:4px;align-items:center;padding:3px;background:#090d16;border-radius:6px;border:1px solid var(--line)}
#poses button{min-height:30px;padding:5px 14px}
#portrait.profiles{justify-content:space-between}
#portrait.profiles>:is(label,#yaw,#degrees,#blink){display:none}
@media(max-width:870px){.seg button{padding-inline:7px}}
@media(max-width:690px){.seg button{letter-spacing:-.02em}#watch svg{display:none}}
@media(max-width:365px){.seg{display:grid;grid-template-columns:1fr 1fr}}
#captions{position:absolute;z-index:2;pointer-events:none;bottom:5.5%;left:3%;right:3%;color:#fff8eb;text-align:center;font-family:"Segoe UI",Arial,sans-serif;font-weight:600;font-size:clamp(13px,2.26cqw,42px);line-height:1.27;letter-spacing:.003em;text-shadow:0 2px 6px #000,0 1px 3px #000,0 0 2px #000,-1px 0 2px #000,1px 0 2px #000;white-space:pre-line}
#loading{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,#162940 0,#0c111d 70%);z-index:5;display:grid;place-content:center;justify-items:center;color:#ced5df;text-align:center;gap:14px;padding:18px}
#loading:before{content:"";width:30px;height:30px;border-radius:50%;border:1.5px solid #ffffff22;border-top:1.5px solid var(--gold);animation:spin 1.1s linear infinite}
#loading.error:before{display:none}@keyframes spin{to{transform:rotate(360deg)}}
#controls{background:linear-gradient(#141924,#101520);padding:7px 17px 10px;position:relative;z-index:4}
input[type=range]{appearance:none;-webkit-appearance:none;display:block;cursor:pointer;flex:1;width:100%;min-width:0;margin:0;height:20px;background:transparent;--pct:0%;--th:3px;--dot:11px}
input[type=range]::-webkit-slider-runnable-track{background:linear-gradient(to right,var(--gold) 0 var(--pct),#3b4352 var(--pct) 100%);height:var(--th);border-radius:2px}
input[type=range]::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:var(--dot);height:var(--dot);background:#fae4ba;border-radius:50%;margin-top:calc((var(--th) - var(--dot))*.5);box-shadow:0 0 0 2px #161b24}
input[type=range]::-moz-range-track{background:#3b4352;height:var(--th)}input[type=range]::-moz-range-progress{background:var(--gold);height:var(--th)}
input[type=range]::-moz-range-thumb{width:var(--dot);height:var(--dot);border:none;border-radius:100%;background:var(--gold)}
.bar{justify-content:space-between;gap:12px;min-height:38px}
.commands{gap:4px}.right{gap:5px}.icon{width:36px;padding:7px}
#play{color:#0c111d;background:var(--gold);border-radius:50%;width:34px;height:34px;min-height:34px;margin:0 4px}
#play:hover{background:#ffdfa5}#play svg{width:16px;height:16px}
#time,#degrees{font-variant-numeric:tabular-nums;letter-spacing:.03em;font-size:13px;color:var(--paper)}
#time{margin-left:10px}#time b{color:#657187;margin:0 .42em;font-weight:400}#time span{color:var(--muted)}
#cc[aria-pressed=true]{color:var(--gold);background:#e9c89310}
#volume{width:64px!important;flex:none!important;--dot:9px;--th:2px;margin-right:8px!important}
#portrait{align-items:center;gap:16px;display:flex;min-height:58px}
#portrait label{font-size:13px;color:var(--muted)}#degrees{min-width:40px;text-align:right}#blink{background:#ffffff0a;color:var(--gold);font-weight:500}
#screen.turn{cursor:ew-resize;touch-action:none}#screen.turn canvas{pointer-events:none}
footer{margin-top:13px;display:flex;justify-content:space-between;align-items:center;color:#8b95aa;font-size:12px;gap:14px;min-height:20px}
#jump{font:inherit;font-size:12px;background:#131a26;color:#dfc696;border:1px solid #384151;border-radius:5px;padding:5px 10px;cursor:pointer;max-width:182px;width:148px}
#jump:hover{border-color:#ad9266}
#hint{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
kbd{font:inherit;font-size:11px;padding:0px 5px;border:1px solid #3d4453;border-radius:4px;color:#bac1ce;white-space:nowrap}
.sep{margin:0 4px;color:#564e47}
#studio:fullscreen{max-width:none;width:100vw;height:100vh;min-width:0;padding:0;display:flex;align-items:center;justify-content:center;background:#04050a}
#studio:fullscreen header,#studio:fullscreen footer{display:none}
#studio:fullscreen #player{width:min(100vw,calc(100vh*16/9));border:0;border-radius:0;overflow:visible}
#studio:fullscreen #controls{background:linear-gradient(transparent,#030710cc);padding:20px 22px 10px;position:absolute;bottom:0;left:0;right:0;transition:opacity .18s}
#studio:fullscreen #captions{bottom:max(12%,86px)}
#studio:fullscreen.quiet #controls{opacity:0;pointer-events:none}
#studio:fullscreen.quiet #screen{cursor:none}
#studio:fullscreen.quiet #captions{bottom:5.5%}
#compare{align-items:center;justify-content:center;display:inline-flex;gap:10px;color:#a4b0c6;white-space:nowrap;font-size:12px}
#compare .choice{display:flex;padding:2px;gap:2px;background:#0a101bd6;border:1px solid #343e4e;border-radius:7px}
.choice button{font-size:12px;padding:4px 11px;min-height:27px;border-radius:4px;letter-spacing:.01em;font-weight:500}
.choice button[aria-pressed=true]{color:#f4d7a4;background:#303342;box-shadow:inset 0 0 0 1px #d7bd8d29}
.choice button:not([aria-pressed=true]):hover{color:white;background:#ffffff12}
#compare>span{display:inline-flex;gap:6px;align-items:center}
#compare svg{width:15px;height:15px}
#controls{container-type:inline-size}
#controls>#compare{position:absolute;bottom:12px;left:50%;transform:translateX(-50%)}
#portrait>#compare{flex:none;margin-left:4px}
@container(max-width:750px){
 #controls>#compare>span{display:none}
 #compare .choice button{padding:5px 8px}
 #portrait{gap:8px}
}
@container(min-width:651px) and (max-width:820px){
 #portrait.profiles #compare>span{display:none}
 #poses button{padding-inline:10px}
}
@container(max-width:750px){#inspectTime{display:none}}
@container(max-width:355px){
 #poses button{padding:5px 7px}
 #inspect button{padding:6px}
 #inspectZero svg{display:none}
}
@container(max-width:650px){
 #controls>#compare{position:static;transform:none;width:100%;margin-top:5px;border-top:1px solid #ffffff14;padding:8px 0 4px}
 #controls>#compare>span{display:inline-flex}
 #portrait{flex-wrap:wrap;padding-block:4px}
 #portrait>#compare{flex:1 0 100%;order:10;margin:0;padding-top:7px;border-top:1px solid #ffffff14}
}
@container(max-width:650px){
 #portrait.profiles{row-gap:5px}
 #portrait.profiles:after{content:'';order:2;flex:1 0 100%;height:1px;background:#ffffff14}
 #portrait.profiles>#fullActor{order:1}
 #portrait.profiles>#inspect{order:3}
 #portrait.profiles>#compare{flex:none;padding:0;border:0}
}
@container(max-width:380px){#poses button{padding-inline:9px}}
@container(max-width:330px){
 #poses button{padding-inline:6px}
 #portrait.profiles>#compare>span{display:none}
}
@media(max-width:750px){
 #studio{width:96vw;min-width:0}
 header{flex-direction:column;align-items:stretch;gap:12px}
 .seg button{flex:1;font-size:12px;padding:6px 4px}
 .brand{gap:10px}.brand>svg{width:34px;height:34px}h1{font-size:23px}
 #controls{padding:5px 8px 7px}
 #volume,.step,#hint{display:none!important}
 #time{margin-left:5px;font-size:12px}
 #portrait{gap:6px}#portrait label,#degrees{font-size:12px}#blink{padding:6px}
 .commands,.right{gap:1px}
 footer{justify-content:center;font-size:11px}
}
@media(max-height:480px) and (orientation:landscape){body{align-items:start}#studio:not(:fullscreen){width:min(84vw,calc((100dvh - 95px)*16/9));min-width:min(84vw,390px);padding:0}#studio:not(:fullscreen) header{margin:2px 0 5px}#studio .brand,footer{display:none}header{justify-content:center}#studio #controls{padding:0 9px}#range{height:14px}.seg button{min-height:27px;padding:4px 12px}}
`;
const icons={
 play:'<path d="M6 3 20 12 6 21Z" fill="currentColor"/>',pause:'<path d="M7 4v16M17 4v16" stroke-width="4"/>',
 prior:'<path d="M5 5v14M19 5 9 12l10 7Z"/>',next:'<path d="M19 5v14M5 5l10 7-10 7Z"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6M22 9l-6 6"/>',sound:'<path d="M2 9h4l5-5v16l-5-5H2zM15 8q4 4 0 8M18 5q7 7 0 14"/>',
 cc:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M10 10a2.7 2.7 0 1 0 0 4M18 10a2.7 2.7 0 1 0 0 4"/>',
 full:'<path d="M4 9V4h5M15 4h5v5M4 15v5h5M20 15v5h-5"/>',exit:'<path d="M9 4v5H4M15 4v5h5M4 15h5v5M20 15h-5v5"/>',
 photo:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9.5" r="1.5"/><path d="M3 18l5-5 4 4 5-6 4 4"/>',
 eye:'<path d="M2 12q10-13 20 0-10 13-20 0Z"/><circle cx="12" cy="12" r="3.3"/>',
 film:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m10 9 5 3-5 3Z"/>',
 emblem:'<g transform="translate(12 12) scale(.89)" stroke-width=".84"><rect x="-11" y="-11" width="22" height="22"/><path d="M-5-11v6h-6M11-5H5v-6M-5 11V5h-6M11 5H5v6M0-11v5M0 6v5M-11 0h5M11 0H6"/><path d="M-6 0q4-2 6-6 2 4 6 6-4 2-6 6-2-4-6-6Z"/><circle r="1.5"/></g>'
};
function svg(n){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[n]+'</svg>'}
const button=(id,name,icon,ex='')=>'<button id="'+id+'" class="icon '+ex+'" type="button" title="'+name+'" aria-label="'+name+'">'+svg(icon)+'</button>';
const markup=`
<main id="studio">
 <header>
  <div class="brand">${svg('emblem')}<div><span class="kicker">Cổ Chân Nhân</span><h1>Đêm mưa</h1></div></div>
  <div class="seg" role="group" aria-label="Chế độ xem">
   <button id="watch" aria-pressed="true">${svg('film')} Xem cảnh</button>
   <button id="fang" aria-pressed="false">Phương Nguyên</button>
   <button id="brother" aria-pressed="false">Phương Chính</button>
   <button id="manhua" aria-pressed="false">Đối chiếu</button>
  </div>
 </header>
 <section id="player" aria-label="Đêm mưa">
  <div id="screen" tabindex="0" aria-label="Phát hoặc tạm dừng">
   <div id="loading" role="status">Đang dựng cảnh…</div>
   <div id="captions"></div>
   <div id="framing" class="choice" role="group" aria-label="Khung hình nhân vật" hidden>
    <button type="button" id="waist" aria-pressed="true">Nửa người</button>
    <button type="button" id="faceView" aria-pressed="false">Cận mặt</button>
    <button type="button" id="lowView" aria-pressed="false">Góc thấp</button>
   </div>
   <div id="appearance" hidden>
    <button type="button" id="sample" aria-pressed="false" aria-controls="sampleFigure" title="Chỉ tham khảo ngoại hình của hai anh em">${svg('photo')}Ảnh mẫu</button>
    <figure id="sampleFigure" hidden>
     <img alt="Phương Chính ở cửa bên trái, Phương Nguyên ở gần bên phải" src="data:image/png;base64,${bytes('tham-chieu-4.png')}">
     <figcaption>Chỉ tham khảo ngoại hình</figcaption>
    </figure>
   </div>
   <div id="panels" hidden>
    <img id="panel0" alt="Phương Nguyên cúi đầu trong manhua, cận mặt" src="data:image/png;base64,${bytes('tham-chieu-1.png')}">
    <img id="panel1" hidden alt="Phương Nguyên nhìn nghiêng trong manhua" src="data:image/png;base64,${bytes('tham-chieu-2.png')}">
    <img id="panel2" hidden alt="Mẫu tóc Phương Nguyên nhìn từ phía trước" src="data:image/png;base64,${bytes('tham-chieu-3.png')}">
    <span id="sourceTag">Manhua</span><span id="renderTag">3D · V5</span>
   </div>
  </div>
  <div id="controls">
   <div id="compare" role="group" aria-label="So sánh V4 và V5" title="Nhấn V để chuyển giữa V4 và V5 tại cùng khung hình">
    <span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4H2v12h5m6 0h5V4h-5M10 1v18"/></svg>So sánh <kbd>V</kbd></span>
    <div class="choice"><button id="before" aria-pressed="false" title="Phiên bản V4">V4</button><button id="after" aria-pressed="true" title="Phiên bản V5">V5</button></div>
   </div>
   <div id="timeline">
    <input type="range" id="range" min="0" max="985" step="1" value="0" aria-label="Chọn khung hình">
    <div class="bar">
     <div class="commands">
      ${button('prior','Khung hình trước','prior','step')}
      ${button('play','Phát','play')}
      ${button('next','Khung hình sau','next','step')}
      <div id="time"><output id="current">00:00</output><b>/</b><span>00:41</span></div>
     </div>
     <div class="right">
      ${button('sound','Tắt tiếng','sound')}
      <input type="range" id="volume" min="0" max="100" value="90" aria-label="Âm lượng">
      ${button('cc','Phụ đề tiếng Việt','cc')}
      ${button('full','Toàn màn hình','full')}
     </div>
    </div>
   </div>
   <div id="portrait" hidden>
    <div id="poses" class="choice" role="group" aria-label="Tư thế của Phương Nguyên" hidden>
     <button id="bow" aria-pressed="true">Cúi đầu</button>
     <button id="profile" aria-pressed="false">Nhìn nghiêng</button>
     <button id="front" aria-pressed="false">Kiểu tóc</button>
    </div>
    <div id="inspect" role="group" aria-label="Chuyển động 3D" hidden>
     ${button('inspectPlay','Tạm dừng chuyển động','pause')}
     <button type="button" id="inspectZero" aria-pressed="false" title="Dừng ở tư thế ban đầu" aria-label="Dừng ở tư thế ban đầu">${svg('prior')}0 s</button>
     <output id="inspectTime" aria-live="off">0,00 s</output>
    </div>
    <label for="yaw">Góc nhìn</label>
    <input type="range" id="yaw" min="-1.51" max="1.51" step="0.005" value="0" aria-label="Góc nhìn">
    <output id="degrees" for="yaw">0°</output>
    <button id="blink">${svg('eye')} Chớp mắt</button>
    ${button('fullActor','Toàn màn hình','full')}
   </div>
  </div>
 </section>
 <footer>
  <div id="hint"></div>
  <select id="jump" aria-label="Đến góc máy">
   <option value="" selected>Đến góc máy</option>
   <option value="11">Góc nghiêng bên cửa sổ</option>
   <option value="96">Cận cảnh sống mũi</option>
   <option value="112">Góc thấp qua màn mưa</option>
   <option value="130">Vai áo qua cửa sổ</option>
   <option value="164">Phương Chính mở cửa</option>
   <option value="187">Phương Nguyên quay đầu</option>
   <option value="204">Tóc khi xoay đầu</option>
   <option value="215">Tóc mai sau khi quay đầu</option>
   <option value="238">Phương Nguyên đáp lời</option>
   <option value="305">Nếp vai áo Phương Chính</option>
   <option value="346">Vai áo nhìn chính diện</option>
   <option value="458">Phương Nguyên chính diện</option>
   <option value="489">Phương Chính ngập ngừng</option>
   <option value="498">Phương Chính chính diện</option>
   <option value="547">Phương Chính cúi mặt</option>
   <option value="665">Thân áo và đai lưng</option>
   <option value="681">Vai áo Phương Nguyên</option>
   <option value="708">Góc nghiêng phía đối diện</option>
   <option value="742">Cận cảnh đôi mắt</option>
   <option value="883">Gò má khi đáp lời</option>
   <option value="900">Lọn tóc ở góc thấp</option>
   <option value="945">Cổ áo và vai chính diện</option>
  </select>
  <div id="format">Tiếng Trung <span class="sep">·</span> Phụ đề Việt</div>
 </footer>
</main>
`;
function boot(icons) {
    'use strict';
    const by=n=>document.getElementById(n);
    const screen=by('screen'),studio=by('studio'),cc=by('cc'),captions=by('captions');
    const seekBar=by('range'),aud=by('audio'),spin=by('yaw'),volume=by('volume');
    const modes=['watch','fang','brother','manhua'];
    const panels=['bow','profile','front'];
    let panel=0,hold=null;
    // A paused model retains the exact time and pose from the last render.
    // Its clock is independent of the film soundtrack and frame position.
    function inspect(frozen){
        if(actor!==3)return;
        hold=frozen;
        inspectorButtons();
        if(hold===null){
            viewStart=performance.now()-displayedPose.t*1000;
            schedule();
        }else if(hold!==displayedPose.t)pose(performance.now());
    }
    function inspectorButtons(){
        btn(by('inspectPlay'),hold===null?'pause':'play',hold===null?'Tạm dừng chuyển động':'Phát chuyển động');
        by('inspectZero').setAttribute('aria-pressed',String(hold===0));
    }
    by('inspectPlay').onclick=()=>inspect(hold===null?displayedPose.t:null);
    by('inspectZero').onclick=()=>inspect(0);
    function setPanel(i){
        panel=(i+panels.length)%panels.length;
        panels.forEach((id,n)=>{
            by(id).setAttribute('aria-pressed',String(panel===n));
            by('panel'+n).hidden=panel!==n;
        });
        const source=panel===2?'Mẫu tóc':'Manhua';
        by('sourceTag').textContent=source;
        by('format').textContent='Phương Nguyên  ·  '+source+' và 3D';
        pose(performance.now());
    }
    panels.forEach((id,n)=>by(id).onclick=()=>setPanel(n));
    const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
    const fps=24,last=985;
    const compare=by('compare');
    let newest,previous,old=false,displayedPose=null;
    // Both stages draw to the same canvas and GPU context. Only the selected
    // scene paints, and the previous models are initialized on first request.
    function version(value){
        if(!stage || value===old)return;
        const savedFrame=frame,live=!actor&&!aud.paused;
        if(live)aud.pause();
        try{
            if(value&&!previous){
                const r=newest.renderer;
                previous=buildEarlierStage(r.domElement.width,r.domElement.height,'film',r);
            }
            stage=value?previous:newest;
            if(actor&&displayedPose)stage.render(displayedPose.t,displayedPose.z);
            else film(savedFrame,true);
            old=value;
            by('before').setAttribute('aria-pressed',String(old));
            by('after').setAttribute('aria-pressed',String(!old));
            screen.dataset.version=old?'4':'5';
            by('renderTag').textContent=old?'3D · V4':'3D · V5';
            hud();
        }catch(error){
            console.error(error);
            stage=old?previous:newest;
            if(actor)pose(performance.now());else film(savedFrame,true);
        }finally{
            if(live&&savedFrame<last){
                aud.currentTime=savedFrame/fps;
                aud.play().catch(()=>sync());
            }
        }
    }
    by('before').onclick=()=>version(true);
    by('after').onclick=()=>version(false);
    screen.dataset.version='5';
    let stage=null,actor=0,frame=0,played=-1,awake=0,viewStart=0,manualBlink=-2000;
    let showText=true,autoResume=false,dragging=null,lastCaption='',lastStamp=-1,anim=0;
    function btn(el,icon,label){
        el.title=label;el.setAttribute('aria-label',label);
        el.firstElementChild.innerHTML=icons[icon];
    }
    function paint(r){
        r.style.setProperty('--pct',(100*(+r.value-r.min)/(r.max-r.min))+'%');
    }
    function timer(f){
        return '00:'+String(Math.floor(f/fps)).padStart(2,'0');
    }
    function subtitles(){
        const q=actor||!showText?null:speech.cues.find(c=>frame>=c.a&&frame<c.b);
        const text=q?q.text.join('\n'):'';
        if(text!==lastCaption)captions.textContent=lastCaption=text;
    }
    function film(f,force=false){
        frame=clamp(Math.floor(f),0,last);
        if(!stage||actor||(!force&&frame===played))return;
        stage.at(frame);
        played=frame;
        seekBar.value=String(frame);paint(seekBar);
        seekBar.setAttribute('aria-valuetext',timer(frame)+' · Khung '+(frame+1));
        by('current').textContent=timer(frame);
        subtitles();
    }
    let closeup=false, lowView=false;
    function frameActor(near,low=false){
        lowView=low;
        by("lowView").setAttribute("aria-pressed",String(low));
        closeup=near;
        by('faceView').setAttribute('aria-pressed',String(near));
        by('waist').setAttribute('aria-pressed',String(!near&&!low));
    }
    by('lowView').onclick=()=>{frameActor(false,true);pose(performance.now())};
    by('faceView').onclick=()=>{frameActor(true);pose(performance.now())};
    by('waist').onclick=()=>{frameActor(false);pose(performance.now())};
    function pose(now) {
        if(!actor||!stage)return;
        const t=actor===3&&hold!==null?hold:Math.max(0,(now-viewStart)/1000), yaw=+spin.value;
        if(actor===3){
            displayedPose={t,z:profilePose(panel,t)};
            by('inspectTime').dataset.time=String(t);
            by('inspectTime').textContent=t.toFixed(2).replace('.',',')+' s';
            stage.render(t,displayedPose.z);
            return;
        }
        const pulse=(dt,size)=>Math.exp(-Math.pow((dt-.097)/size,2));
        const blink=Math.max(pulse((now-manualBlink)/1000,.069),pulse((t+1.33)%4.3,.061));
        const breath=Math.sin(t*1.6);
        const B=actor===2;
        const body={yaw:.56*yaw,turn:.44*yaw,swing:.003*Math.sin(.85*t),nod:.0038*breath,
              x:0,y:0,z:0,gy:.03,gx:-.1*yaw,blink:blink,breath:breath,
              soft:B?.28:.04,brow:B?.04:0,wind:.24+.065*Math.cos(t*.97)};
        const camera=lowView
            ?{eye:[0,-2.78,8.88],target:[0,-1.267,0],fov:31.6,focus:8.38}
            :closeup
            ?{eye:[0,.16,7.88],target:[0,-.26,0],fov:25.4,focus:7.22}
            :{eye:[0,-.93,11.62],target:[0,-1.86,0],fov:31.5,focus:11.06};
        displayedPose={t,z:{a:B?null:body,b:B?body:null,...camera,iris:1,wind:body.wind,door:1}};
        stage.render(t,displayedPose.z);
    }
    function tick(now){
        anim=0;
        if(!stage||document.hidden||(actor===3&&hold!==null))return;
        if(actor){
            if(now-lastStamp>1000/25){pose(now);lastStamp=now}
        }else if(!aud.paused)film(aud.currentTime*fps);
        if(actor||!aud.paused)anim=requestAnimationFrame(tick);
    }
    function schedule(){if(!anim)anim=requestAnimationFrame(tick)}
    function hud(){
        studio.classList.remove('quiet');clearTimeout(awake);
        if(!actor&&!aud.paused&&document.fullscreenElement)
           awake=setTimeout(()=>{if(!aud.paused&&!actor)studio.classList.add('quiet')},2100);
    }
    function sync(){
        const paused=aud.paused;
        btn(by('play'),paused?'play':'pause',paused?(frame>=last?'Phát lại':'Phát'):'Tạm dừng');
        screen.setAttribute('aria-label',actor===3?'Đối chiếu ảnh mẫu với nhân vật 3D':actor?'Kéo ngang để xoay nhân vật':paused?'Phát':'Tạm dừng');
        hud();
        if(!paused)schedule();
    }
    function seek(f,pause=true){
        if(actor||!stage)return;
        if(pause)aud.pause();
        f=clamp(Math.round(f),0,last);
        aud.currentTime=f/fps;
        film(f,true);sync();
    }
    function fail(message){
        const box=by('loading');
        box.classList.add('error');box.hidden=false;box.textContent=message;
    }
    async function toggle(){
        if(!stage||actor)return;
        if(!aud.paused){aud.pause();return}
        if(aud.ended||frame>=last)seek(0);
        try{await aud.play()}catch(e){
            if(e.name!=='AbortError')fail('Trình duyệt không phát được âm thanh. Hãy mở tệp trong Chrome hoặc Edge.');
        }
    }
    function angle(v){
        spin.value=clamp(v,-1.51,1.51);
        paint(spin);
        const deg=Math.round(+spin.value*180/Math.PI);
        by('degrees').textContent=(deg>0?'+':'')+deg+'°';
        pose(performance.now());
    }
    function mode(n){
        if(!stage)return;
        aud.pause();actor=n;dragging=null;
        modes.forEach((key,i)=>by(key).setAttribute('aria-pressed',String(i===actor)));
        by('portrait').hidden=!actor;
        if(actor)by('portrait').insertBefore(compare,by('fullActor'));
        else by('controls').appendChild(compare);
        by('timeline').hidden=!!actor;by('jump').hidden=!!actor;
        const paired=actor===3;
        by('framing').hidden=by('appearance').hidden=actor!==1&&actor!==2;
        if(actor===1||actor===2)frameActor(false);
        by('inspect').hidden=by('poses').hidden=by('panels').hidden=!paired;
        by('portrait').classList.toggle('profiles',paired);
        screen.classList.toggle('paired',paired);
        screen.classList.toggle('turn',!!actor&&!paired);
        by('format').textContent=paired?'Phương Nguyên  ·  Đối chiếu':actor?'Mô hình 3D  ·  '+by(modes[actor]).textContent:'Tiếng Trung  ·  Phụ đề Việt';
        by('hint').innerHTML=paired?'<kbd>←</kbd><kbd>→</kbd> Đổi tư thế':actor?'<kbd>←</kbd><kbd>→</kbd> Xoay nhân vật <span class="sep">·</span> Kéo ngang trên hình':'<kbd>Space</kbd> Phát hoặc dừng <span class="sep">·</span> <kbd>←</kbd><kbd>→</kbd> Từng khung hình';
        subtitles();sync();
        if(actor){
            viewStart=performance.now();manualBlink=-2000;
            if(paired){inspectorButtons();setPanel(panel)}else angle(n===1?.29:-.24);
            schedule();
        }else film(frame,true);
    }
    function accent(){
        const off=aud.muted||!aud.volume;
        btn(by('sound'),off?'mute':'sound',off?'Bật tiếng':'Tắt tiếng');
        volume.value=off?'0':String(Math.round(aud.volume*100));paint(volume);
    }
    function hush(){if(!aud.volume)aud.volume=.85;else aud.muted=!aud.muted;accent()}
    function title(){showText=!showText;cc.setAttribute('aria-pressed',String(showText));subtitles()}
    async function expand(){
        try{
            if(document.fullscreenElement)await document.exitFullscreen();
            else await studio.requestFullscreen();
        }catch(_){ }
    }
    for(const id of ['full','fullActor']){
        by(id).onclick=expand;
        if(!document.fullscreenEnabled)by(id).hidden=true;
    }
    document.addEventListener('fullscreenchange',()=>{
        for(const id of ['full','fullActor'])btn(by(id),document.fullscreenElement?'exit':'full',document.fullscreenElement?'Thoát toàn màn hình':'Toàn màn hình');
        hud();
    });
    studio.addEventListener('pointermove',hud);
    studio.addEventListener('focusin',hud);
    modes.forEach((m,i)=>by(m).onclick=()=>mode(i));
    aud.volume=.9;accent();cc.setAttribute('aria-pressed','true');
    by('jump').onchange=()=>{if(by('jump').value){seek(+by('jump').value);by('jump').value='';by('jump').blur()}};
    by('play').onclick=toggle;screen.onclick=toggle;
    by('sample').onclick=e=>{
        e.stopPropagation();
        const figure=by('sampleFigure');
        figure.hidden=!figure.hidden;
        by('sample').setAttribute('aria-pressed',String(!figure.hidden));
    };
    by('prior').onclick=()=>seek(frame-1);by('next').onclick=()=>seek(frame+1);
    cc.onclick=title;by('sound').onclick=hush;
    volume.oninput=()=>{aud.muted=false;aud.volume=+volume.value/100;accent()};
    spin.oninput=()=>angle(+spin.value);
    by('blink').onclick=()=>{manualBlink=performance.now();schedule()};
    aud.onpause=sync;aud.onplay=sync;aud.onended=()=>{film(last,true);sync()};
    seekBar.onpointerdown=()=>{autoResume=!aud.paused;aud.pause()};
    seekBar.oninput=()=>seek(+seekBar.value);
    seekBar.onchange=()=>{if(autoResume&&aud.paused&&frame<last)toggle();autoResume=false};
    seekBar.onpointercancel=()=>{autoResume=false};
    screen.onpointerdown=e=>{
        if(!actor||actor===3||e.button!==0||e.target.closest('#sample,#framing'))return;
        screen.setPointerCapture(e.pointerId);
        dragging={start:e.clientX,base:+spin.value};
    };
    screen.onpointermove=e=>{if(actor&&dragging)angle(dragging.base+(e.clientX-dragging.start)*2.1/screen.clientWidth)};
    screen.onpointerup=screen.onpointercancel=screen.onlostpointercapture=()=>{dragging=null};
    document.addEventListener('visibilitychange',()=>{
        if(document.hidden)aud.pause();else schedule();
    });
    document.addEventListener('keydown',e=>{
        if(!stage||e.target===by('jump')||e.altKey||e.ctrlKey||e.metaKey)return;
        if(e.code==='Space'){
            if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
            actor===3?setPanel(panel+1):actor?by('blink').click():toggle();
        }else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
            if(e.target===volume)return;
            const dir=e.key==='ArrowRight'?1:-1;
            if(actor===3)setPanel(panel+dir);
            else if(actor)angle(+spin.value+dir*.04);
            else seek(frame+dir*(e.shiftKey?24:1));
        }else if(e.code==='KeyV'){if(!e.repeat)version(!old)}
        else if(e.code==='KeyF')expand();
        else if(e.code==='KeyM'&&!actor)hush();
        else if(e.code==='KeyC'&&!actor)title();
        else if(e.key==='Escape'&&actor)mode(0);
        else return;
        e.preventDefault();
    });
    const buttons=Array.from(document.querySelectorAll('button,input'));
    buttons.forEach(e=>e.disabled=true);
    async function start(){
        const m=new Image();
        m.src=by('texture').textContent.trim();await m.decode();window.albedo=m;
        const w=matchMedia('(max-width:740px)').matches?768:1152;
        newest=stage=buildStage(w,Math.round(w*9/16),'film');
        stage.renderer.domElement.addEventListener('webglcontextlost',()=>fail('Kết nối đồ họa đã ngắt. Tải lại trang để tiếp tục.'));
        mode(0);
        buttons.forEach(e=>e.disabled=false);
        by('loading').hidden=true;
    }
    start().catch(e=>{
        console.error(e);fail('Không dựng được cảnh 3D. Hãy mở tệp bằng Chrome hoặc Edge có bật tăng tốc đồ họa.');
    });
}
const deps=['three.min','robe','ears','face','hair','room','village','voice','timing','threshold','showers','lens','stage'];
const code=deps.map(name=>{
  let js=src(name+'.js');
  if(name==='stage'){
    js=js.replace('document.body.replaceChildren(renderer.domElement)','document.getElementById("screen").appendChild(renderer.domElement)');
    if(js.includes('document.body.replaceChildren'))throw Error('Incompatible stage mounting');
    if(!js.includes('return {at,renderer,render}'))throw Error('Stage needs a manual render function');
  }
  return '<script>\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>';
}).join('\n');
// Only the hair builder differs. The closure shadows buildLocks for V4.
// Both stages use the current room, poses, cameras, lighting and renderer.
const v4=['v4/hair','stage'].map(n=>{
    let block=src(n+'.js');
    if(n==='stage'){
        block=block.replace('function buildStage(W,H,mode)','function buildStage(W,H,mode,renderer)')
          .replace(/const renderer=new T\.WebGLRenderer\([\s\S]*?document\.body\.replaceChildren\(renderer\.domElement\);/,'');
        if(block.includes('WebGLRenderer') || block.includes('replaceChildren'))
            throw Error('Cannot share the renderer with V4');
    }
    return block.replace(/<\/script/gi,'<\\/script');
}).join('\n;\n');
const film=bytes('audio.m4a'), face=bytes('heads.png');
if(film.length<150000||face.length<120000)throw Error('Missing audio or albedo');
const page=`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<!-- ${src("THREE-LICENSE.txt")} -->
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data:; connect-src 'none'; object-src 'none'">
<meta name="theme-color" content="#0d111b">
<title>Đêm mưa · Cổ Chân Nhân · V5 · So sánh V4 và V5</title>
<style>${ink}</style>
</head>
<body>
${markup}
<audio id="audio" preload="auto" src="data:audio/mp4;base64,${film}"></audio>
<script type="application/octet-stream" id="texture">data:image/png;base64,${face}</script>
${code}
<script>const buildEarlierStage=(()=>{
${v4}
return buildStage;
})();</script>
<script>(${boot.toString()})(${JSON.stringify(icons)});</script>
</body>
</html>`;
module.exports={page};
if(require.main===module){
    fs.writeFileSync(file('studio.html'),page,'utf8');
    console.log('studio.html',Buffer.byteLength(page),'bytes');
}
