'use strict';
const m=require('./tools/project.cjs');
const video=require('./tools/film.cjs');
const [command,id,...rest]=process.argv.slice(2);
async function main(){
 switch(command){
  case 'verify': return m.verify();
  case 'test': return require('./tools/test.cjs')();
  case 'scene':m.verify();m.newScene(id,rest[0]);break;
  case 'character':m.verify();m.character(id,rest[0],rest.slice(1));break;
  case 'view':m.verify();console.log(m.compile(id).html);break;
  case 'proof':m.verify();return video.proof(id,rest);
  case 'render':m.verify();if(rest.length&&rest[0]!=='draft')throw Error('Dùng render <id> [draft]');return video.film(id,rest[0]==='draft');
  default:
   if(command&&command!=='help')throw Error('Lệnh không có. Dùng node ccn.cjs help');
   console.log([
     'Cổ Chân Nhân · 3D V5 · node ccn.cjs <lệnh>',
     '  verify                          So 34 tệp với SHA-256 và dựng lại HTML trong bộ nhớ',
     '  test                            Kiểm tra V5, WebGL, âm thanh và cảnh mẫu',
     '  scene <id> [số-giây]            Tạo cảnh riêng, mặc định 4 giây',
     '  character <id> a|b <ảnh...>     Tạo hồ sơ, mẫu tham chiếu và mã mô hình',
     '  view <id>                       Tạo scenes/<id>/out/view.html ngoại tuyến',
     '  proof <id> [khung...]           Xuất HTML và hai bảng góc nhìn',
     '  render <id> [draft]             MP4 1080p hoặc bản nháp 720p'
   ].join('\n'));
 }
}
main().catch(e=>{console.error(e.stack||e);process.exitCode=1});
