'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const base=path.resolve(__dirname,'..'),file=(...p)=>path.join(base,...p),src=file('v5','src');
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const json=p=>JSON.parse(read(p)),sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const image=p=>fs.readFileSync(p,'base64'),write=(p,data)=>fs.writeFileSync(p,typeof data==='object'?JSON.stringify(data,null,2)+'\n':data,{flag:'wx'});
const roles=['phuong-nguyen','phuong-chinh'],rig=['robe.js','ears.js','face.js','hair.js'];
const valid=s=>{
 if(typeof s!=='string'||!/^[a-z0-9][a-z0-9-]{0,62}$/.test(s)||/^(con|aux|prn|nul|com[0-9]|lpt[0-9])$/i.test(s))throw Error('Tên thư mục chỉ gồm a-z, 0-9 và dấu gạch ngang');
 return s;
};
function exec(cmd,args,opts={}){
 const r=spawnSync(cmd,args,{windowsHide:true,encoding:'utf8',maxBuffer:4*1024*1024,...opts});
 if(r.error)throw r.error;
 if(r.status!==0)throw Error((r.stderr||'').slice(-1400)||cmd+' exit '+r.status);
 return r.stdout;
}
function ff(){
 const f=process.env.FFMPEG||file('tools',process.platform==='win32'?'ffmpeg.exe':'ffmpeg');
 if(fs.existsSync(f))return path.resolve(f);
 try{return exec(process.platform==='win32'?'where.exe':'which',['ffmpeg']).trim().split(/\r?\n/)[0]}
 catch{throw Error('Thiếu FFmpeg. Đặt FFMPEG trỏ đến tệp thực thi hoặc thêm ffmpeg vào PATH.')}
}
function verify(){
 const lock=file('V5.sha256.json');
 if(sha(fs.readFileSync(lock))!=='5404aba89322d69bb922b54ee096c510f4f9466b8c4723cf46641d52d95c54c7')throw Error('V5.sha256.json đã thay đổi');
 const hashes=json(lock);
 for(const [p,h] of Object.entries(hashes))if(sha(fs.readFileSync(file(p)))!==h)throw Error('V5 sai SHA-256: '+p);
 if(sha(require(path.join(src,'studio.cjs')).page)!==hashes['v5/Co-Chan-Nhan-Dem-Mua-V5.html'])throw Error('Trình xem V5 khác bản đã khóa');
 console.log('V5 OK · '+Object.keys(hashes).length+' tệp · HTML dựng lại trùng SHA-256');
}
function create(dir){
 if(fs.existsSync(dir))throw Error('Đã có thư mục '+dir);
 fs.mkdirSync(path.dirname(dir),{recursive:true});fs.mkdirSync(dir);
}
function frameCount(n){
 if(!Number.isSafeInteger(n)||n<1)throw Error('frames phải là số nguyên dương');return n;
}
let workspace=base;
function useScratchSpace(){
  fs.mkdirSync(file('work'),{recursive:true});
  workspace=fs.mkdtempSync(file('work','test-'));
  return workspace;
}
function sceneAt(id){return path.join(workspace,'scenes',valid(id))}
function newScene(id,seconds=4){
 const dir=sceneAt(id),frames=frameCount(Math.round(+seconds*24));
 create(dir);
 write(path.join(dir,'scene.json'),{title:id,frames,cast:{a:roles[0],b:roles[1]},threshold:false});
 fs.copyFileSync(file('tools','shot.js'),path.join(dir,'timing.js'));
 write(path.join(dir,'notes.md'),'# '+id+'\n\nGhi đoạn truyện, hành động, nhịp thoại, điểm tiếp xúc và các góc cần duyệt. Mẫu ban đầu chỉ thử hướng nhìn.\n');
 console.log(dir+' · '+frames+' khung, 24 fps');
 return dir;
}
function character(id,slot,refs){
 const dir=path.join(workspace,'characters',valid(id));
 if(roles.includes(id)||!['a','b'].includes(slot)||!refs.length)throw Error('character <tên-mới> a|b <ảnh mẫu> [ảnh khác...]');
 const names=refs.map((p,i)=>{
    if(!/\.(png|jpe?g|webp)$/i.test(p)||!fs.statSync(p).isFile())throw Error('Ảnh mẫu PNG, JPEG hoặc WebP');
    return 'ref-'+(i+1)+path.extname(p).toLowerCase();
 });
 create(dir);
 refs.forEach((p,i)=>fs.copyFileSync(p,path.join(dir,names[i])));
 for(const n of rig)fs.copyFileSync(path.join(src,n),path.join(dir,n));
 write(path.join(dir,'character.json'),{id,template:slot,references:names,face:'',hair:'',robe:'',unconfirmed:[]});
 console.log(dir+' · Khung dựng. Cần vẽ heads.png, chỉnh mô hình, mô tả diện mạo rồi gán tên trong scene.json.');
}
function castData(id){
 if(roles.includes(id))return {twin:roles.indexOf(id),dir:src,atlas:'v5'};
 const dir=path.join(workspace,'characters',valid(id)),p=json(path.join(dir,'character.json'));
 if(p.id!==id||!['a','b'].includes(p.template)||!p.references?.length)throw Error('Kiểm tra character.json của '+id);
 for(const n of p.references)if(path.basename(n)!==n||!fs.existsSync(path.join(dir,n)))throw Error('Thiếu hình mẫu cho '+id);
 if(!fs.existsSync(path.join(dir,'heads.png')))throw Error(id+' cần heads.png đã vẽ theo mẫu. Xem nhan-vat.md.');
 for(const key of ['face','hair','robe'])if(!p[key]?.trim())throw Error('Thiếu mô tả '+key+' trong '+id);
 return {twin:p.template==='b'?1:0,dir,atlas:id};
}
function parseSrt(s,frames){
 const sec=(h,m,s,ms)=>3600*+h+60*+m+ +s+ +ms/1000;
 return s.trim().split(/\r?\n\s*\r?\n/).filter(Boolean).map(block=>{
    const lines=block.split(/\r?\n/); if(/^\d+$/.test(lines[0]))lines.shift();
    const m=lines.shift().match(/^(\d+):(\d\d):(\d\d)[,.](\d{3})\s*-->\s*(\d+):(\d\d):(\d\d)[,.](\d{3})\s*$/);
    if(!m||!lines.length)throw Error('Lỗi SRT: '+block.slice(0,80));
    const start=sec(...m.slice(1,5)),end=sec(...m.slice(5));
    if(end<=start||start>=frames/24||end>frames/24+.05)throw Error('Kiểm tra thời lượng phụ đề: '+block.slice(0,80));
    return {start,end,text:lines.join('\n')};
 });
}
function compile(id){
 const dir=sceneAt(id),local=n=>path.join(dir,n),exists=n=>fs.existsSync(local(n));
 const spec=json(local('scene.json'));frameCount(spec.frames);
 const shot={title:String(spec.title||id),frames:spec.frames,cast:spec.cast};
 const get=n=>read(exists(n)?local(n):path.join(src,n));
 const group=['a','b'].map(s=>castData(spec.cast[s]));
 const atlases={},sheets=[],actors=[],lips={};
 for(const [i,actor] of group.entries()){
   const {atlas,twin,dir:d}=actor;
   atlases[atlas]??=image(path.join(d,'heads.png'));sheets.push(atlas);
   // Isolate model code and atlas per slot. Bind the identity independently of stage position.
   const code=rig.map(n=>read(path.join(d,n))).join('\n');
   actors.push('(albedo)=>{const window={albedo};\n'+code+'\nreturn (body,head)=>{const twin='+Boolean(twin)+';return {robe:buildRobe(body,twin),face:buildHead(head,twin),hair:buildLocks(head,twin)}}}');
   const slot=i?'b':'a',voice=slot+'.wav';
   if(exists(voice))lips[slot]=require('./speech.cjs').analyze(ff(),local(voice),shot.frames);
 }
 const cues=exists('loi.srt')?parseSrt(read(local('loi.srt')),shot.frames):[];
 const mix=exists('audio.m4a')?local('audio.m4a'):null;
 if(!mix&&Object.keys(lips).length)console.warn('Cảnh chỉ có tệp khẩu hình. Thêm audio.m4a để nghe tiếng.');
 const marker='const robe=buildRobe(body,twin),face=buildHead(head,twin),hair=buildLocks(head,twin);';
 let stage=get('stage.js');
 if(!stage.includes(marker))throw Error('Giữ vị trí lắp nhân vật trong stage.js hoặc cập nhật project.cjs');
 stage=stage.replace(marker,'const {robe,face,hair}=window.parts[twin?1:0](body,head);');
 // The original door hand belongs to its own shot only.
 if(!spec.threshold)stage=stage.replace("threshold=mode==='film'?buildThreshold(scene):()=>{}","threshold=()=>{}");
 const bundle=['room.js','village.js','showers.js','threshold.js','lens.js'].map(get);
 const data={SHOT:shot,atlases,sheets,cues,lips};
 const code=['const {SHOT,atlases,sheets,cues,lips}='+JSON.stringify(data)+';',
 'const actors=['+actors.join(',\n')+'];',...bundle,read(local('timing.js')),stage,read(file('tools','runtime.js'))].join('\n');
 const out=local('out');fs.mkdirSync(out,{recursive:true});
 const html=path.join(out,'view.html'),template=read(file('tools','viewer.html'));
 const audio=mix?'src="data:audio/mp4;base64,'+image(mix)+'"':'';
 const script=v=>v.replace(/<\/script/gi,'<\\/script');
 const payload={LICENSE:read(path.join(src,'THREE-LICENSE.txt')),SOUND:audio,THREE:script(read(path.join(src,'three.min.js'))),CODE:script(code)};
 fs.writeFileSync(html,template.replace(/@@(LICENSE|SOUND|THREE|CODE)@@/g,(_,k)=>payload[k]));
 return {dir,out,html,shot,cues,mix};
}
module.exports={useScratchSpace,base,file,src,json,read,verify,newScene,character,compile,ff,exec,parseSrt};
