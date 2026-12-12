# Anime 3D Studio · Cổ Chân Nhân

Dự án này lưu **Đêm mưa V5**, bản người dùng đã duyệt, cùng công cụ dựng cảnh khác bằng Three.js và WebGL 2. V5 dài 41,08 giây với 986 khung hình, thoại Trung và phụ đề Việt. Mẫu tập trung vào đối thoại nửa thân trên của hai anh em.

![Thử hướng nhìn và cắt máy trong cảnh mẫu](docs/thu-huong-nhin.jpg)

## Xem và tiếp tục

- Mở [trình xem V5](v5/Co-Chan-Nhan-Dem-Mua-V5.html) bằng Chrome sau khi tải dự án. Tệp chạy ngoại tuyến. Chọn Phương Nguyên hoặc Phương Chính, kéo ngang và đổi giữa Nửa người, Cận mặt, Góc thấp. Phím V chuyển V4 và V5 tại cùng tư thế.
- [Phim V5](v5/Co-Chan-Nhan-Dem-Mua-V5.mp4) · [So sánh tóc](v5/So-sanh-Toc-V4-V5.mp4) · [Mã nguồn đã duyệt](v5/src) · [Tài liệu gốc](v5/src/HUONG-DAN.md).
- Trong Codex, mở thư mục chứa tệp này. [AGENTS.md](AGENTS.md) dẫn đến [skill của dự án](.agents/skills/co-chan-nhan-v5/SKILL.md). Có thể dùng ngay câu lệnh dưới đây.

> $co-chan-nhan-v5 Dựng tiếp cảnh theo đoạn truyện và ảnh mình gửi. Giữ ngoại hình hai anh em đã duyệt. Tạo cảnh riêng, kiểm tra mặt nghiêng, tóc và vai khi quay đầu. Xuất bản xem thử và MP4.

## Chạy trên máy mới

Trên Windows dùng Node.js 20 trở lên, Google Chrome hỗ trợ WebGL 2, FFmpeg có libx264 và libass, cùng phông Arial. Máy dựng ban đầu chạy Node 24, Three.js r160, Playwright Core 1.66.0 và FFmpeg 7.1. `tools/ffmpeg.exe` chỉ có trên máy dựng. Khi tải repo về, đặt FFmpeg trong PATH, chép tệp thực thi vào `tools/` hoặc đặt biến môi trường `FFMPEG` tới đường dẫn tệp.

```powershell
npm ci
node ccn.cjs verify
node ccn.cjs test
```

`verify` đọc lại 34 tệp, kiểm tra SHA-256 và dựng lại trình xem V5 trong bộ nhớ. `test` kiểm tra WebGL trong Chrome ngoại tuyến, đổi vai, tua đến cùng khung, tín hiệu thoại và phụ đề. Phần thử nằm trong `work/`. Bản V5 gốc được giữ tại thẻ Git `v5`. Sau khi tải về, tính chỉ đọc có thể thay đổi theo hệ thống, kiểm tra SHA-256 vẫn hoạt động.

## Dựng cảnh

```powershell
node ccn.cjs scene canh-moi 6.5
node ccn.cjs proof canh-moi
node ccn.cjs view canh-moi
node ccn.cjs render canh-moi draft
node ccn.cjs render canh-moi
```

Lệnh đầu tạo `scenes/canh-moi/` đúng một lần. 6,5 giây ứng với 156 khung hình. Mẫu ban đầu chỉ diễn thử một lần đổi hướng nhìn giữa hai người. Chỉnh các tệp bên dưới theo nội dung mới rồi chạy lại các lệnh còn lại.

| Tệp trong cảnh | Cách dùng |
| --- | --- |
| `notes.md` | Ghi đoạn nguồn, vị trí, điểm nối với cảnh trước và chi tiết chưa xác nhận. |
| `scene.json` | Đặt `title`, `frames`, `cast.a`, `cast.b`. `threshold` mặc định tắt vì tay bám cửa là cử chỉ riêng của V5. |
| `timing.js` | Viết diễn xuất và máy quay trong `mise(t)`. Đọc `SHOT.frames`. Thời gian tính bằng giây, 24 khung/giây, chỉ số từ 0. Đặt vai vắng mặt thành `null` và trỏ máy tới vai còn lại. |
| `room.js`, `village.js`, `showers.js`, `threshold.js`, `lens.js` | Có thể chép từng tệp từ `v5/src` vào cảnh rồi thay đổi. Mỗi tệp có mặt trong cảnh được ưu tiên. Để đổi hẳn bối cảnh, thay hàm dựng tương ứng và giữ hàm cập nhật theo thời gian. |
| `a.wav`, `b.wav` | Tùy chọn. Tiếng từng người đã căn từ giây 0, có khoảng im lặng. Dùng để ước lượng khẩu hình cho đúng vị trí, không ghép vào bản hòa âm tự động. |
| `audio.m4a`, `loi.srt` | Tùy chọn. Bản hòa âm AAC và phụ đề UTF-8. Không có thì phim im lặng hoặc không hiện phụ đề. Đặt thời lượng âm thanh khớp số khung. |

Mở `out/view.html` để xem, nhấn phím cách để phát, phím mũi tên để bước từng khung. `proof` tạo thêm bảng `out/cast.jpg` với sáu góc mỗi vai và `out/acting.jpg` với các mốc diễn xuất. Có thể chọn khung, ví dụ `node ccn.cjs proof canh-moi 0 37 38 39 92 155`. Tất cả khung MP4 đều được dựng từ hình học theo thời gian. Mỗi lần chạy sẽ thay các tệp cùng tên trong `out/`.

`render ... draft` xuất `out/draft.mp4` ở 720p. Bản đầy đủ `out/film.mp4` lấy mẫu ở 2560 × 1440 rồi thu về 1920 × 1080. Công cụ giải mã và đếm lại số khung. Kiểm tra nhịp chuyển cảnh, biểu cảm và đồng bộ âm thanh bằng mắt và tai. Đầu ra tạm nằm ngoài Git, cần lưu riêng bản được duyệt trước khi tiếp tục sửa.

## Thêm một nhân vật có ảnh mẫu

```powershell
node ccn.cjs character ten-vai a "C:\TuLieu\chinh-dien.png" "C:\TuLieu\mat-nghieng.png"
```

1. Lệnh tạo `characters/ten-vai/`, sao chép các ảnh tham khảo, hồ sơ và bốn tệp tạo hình. Chọn `a` hoặc `b` làm cơ sở dựng hình. Diện mạo của vai độc lập với vị trí đứng trong cảnh.
2. Điền `face`, `hair`, `robe` và ghi điểm còn thiếu vào `unconfirmed` trong `character.json`. Vẽ `heads.png` theo ảnh được cung cấp, căn mốc UV. Với mã hiện tại, dùng khổ 1774 × 887, nửa trái cho mẫu a hoặc nửa phải cho mẫu b. Chỉnh lưới mặt, tai, tóc và áo theo nhân vật. Lệnh chỉ chuẩn bị bộ khung, chưa tự tạo mẫu 3D từ ảnh.
3. Gán `"cast": {"a":"ten-vai","b":"phuong-chinh"}` trong `scene.json`. Chạy `proof` và đối chiếu nhiều góc với ảnh. Mã sẽ báo thiếu nếu vai mới chưa có chất liệu mặt hoặc mô tả tạo hình. Hai tên có sẵn là `phuong-nguyen` và `phuong-chinh`.
4. Lưu ý giới hạn của hệ thống. Có hai vị trí diễn viên. Cảnh nhiều vai, chuyển động toàn thân, các kiểu tay cầm đồ vật hoặc kiểu áo khác hẳn cần viết thêm phần mô hình và diễn xuất. Tiếp xúc tóc và áo, khẩu hình đều là xấp xỉ.

## Kinh nghiệm được lưu

[Tạo hình nhân vật](.agents/skills/co-chan-nhan-v5/references/nhan-vat.md) · [Diễn xuất, góc máy, mưa và ánh sáng](.agents/skills/co-chan-nhan-v5/references/dung-canh.md) · [Giọng, khẩu hình và phụ đề](.agents/skills/co-chan-nhan-v5/references/am-thanh.md)

Các ảnh mẫu trong V5 do người dùng cung cấp. Giữ tài liệu và đầu ra của dự án ở phạm vi riêng tư. [Hướng dẫn V5](v5/src/HUONG-DAN.md) ghi nguồn giọng và lưu ý về dữ liệu huấn luyện. Kho chứa âm thanh đã trộn, chưa kèm mô hình tổng hợp giọng. [Giấy phép Three.js](v5/src/THREE-LICENSE.txt).
