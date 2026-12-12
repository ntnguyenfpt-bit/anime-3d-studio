'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path');
const m=require('./project.cjs'), {onStage}=require('./film.cjs');
module.exports=async function test(){
 m.verify();
 const ff=m.ff(), filters=m.exec(ff,['-hide_banner','-filters']),codecs=m.exec(ff,['-hide_banner','-encoders']);
 assert.match(filters,/\bsubtitles\b/); assert.match(codecs,/\blibx264\b/);
 const src=n=>path.join(m.src,n),wav=src('audio.m4a');
 const samples=require('./speech.cjs').analyze(ff,wav,240);
 for(const a of Object.values(samples))assert(a.length===240&&a.every(t=>t>=0&&t<=1));
 assert(Math.max(...samples.env)>.1);
 assert.equal(m.parseSrt(m.read(src('loi.srt')),986).length,15);
 assert.throws(()=>m.parseSrt(m.read(src('loi.srt')),24));
 const work=m.useScratchSpace();
 assert.throws(()=>m.newScene('../v5',4));assert.throws(()=>m.newScene('oops',0));
 const dir=m.newScene('smoke',2.5);
 assert.throws(()=>m.newScene('smoke',4));
 const scene=path.join(dir,'scene.json'),conf=m.json(scene);
 assert.equal(conf.frames,60);
 // Put a known twin in a second copy of his slot to test character isolation.
 m.character('test-nguyen','a',[src('tham-chieu-4.png')]);
 conf.cast.b='test-nguyen';fs.writeFileSync(scene,JSON.stringify(conf));
 assert.throws(()=>m.compile('smoke'),/heads\.png/);
 const model=path.join(work,'characters','test-nguyen'),profile=path.join(model,'character.json');
 fs.writeFileSync(profile,JSON.stringify({...m.json(profile),face:'Phương Nguyên',hair:'V5',robe:'V5'}));
 fs.copyFileSync(src('heads.png'),path.join(model,'heads.png'));
 const pack=m.compile('smoke');
 await onStage(pack,640,async page=>{
    const results=await page.evaluate(()=>{
       const jpg=x=>x.toDataURL('image/jpeg',.9);
       const a=jpg(review.model('a',.52)),b=jpg(review.model('b',.52));
       const f0=jpg(review.draw(0)),f25=jpg(review.draw(25)),last=jpg(review.draw(59));
       return [a===b, f0.length>5000, f0!==f25, f25!==last, f0===jpg(review.draw(0))];
    });
    assert.deepEqual(results,[true,true,true,true,true]);
 });
 console.log('PASS · scratch scene, independent models, deterministic seek, speech and subtitles');
 m.exec(process.execPath,[src('verifyStudio.cjs'),m.file('v5','Co-Chan-Nhan-Dem-Mua-V5.html')],{stdio:'inherit'});
};
