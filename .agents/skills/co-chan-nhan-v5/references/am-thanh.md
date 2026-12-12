# Âm thanh, khẩu hình và phụ đề V5

Các đường dẫn dưới đây tính từ `v5/src`. Cảnh **Đêm mưa** dài 986 khung hình ở 24 hình/giây, đánh số từ 0 đến 985, tương đương 41,083 giây.

## Phát lại cảnh gốc

- `audio.m4a` là bản hòa âm sẵn gồm thoại tiếng Trung, nhạc và hiệu ứng. Tệp dùng AAC-LC, 44.100 Hz, stereo, khoảng 198 kb/s. `studio.cjs` nhúng tệp dưới dạng `data:audio/mp4;base64,…`. Khi phát, khung hình bằng `floor(audio.currentTime * 24)`. Khi tua, thời điểm âm thanh bằng `khung / 24`.
- `node studio.cjs` tạo HTML ngoại tuyến. Mở bằng Chrome hoặc Edge có WebGL 2 và hỗ trợ AAC. Nút CC đọc `speech.cues` trong `voice.js`. Mỗi mục `{a,b,text}` có mốc đầu và cuối tính bằng **khung hình**, có thể là số thập phân. Hiện từng dòng trong mảng `text` khi `a <= khung < b`.
- Hai tệp SRT UTF-8 có 15 câu cùng thời gian. `loi.srt` chứa tiếng Việt, `thoai-zh.srt` chép thoại Trung để đối chiếu. `render.cjs` dùng FFmpeg và libass để gắn phụ đề Việt vào hình, chép nguyên luồng AAC và đặt mã ngôn ngữ `zho`. Sửa riêng SRT sẽ không đổi chữ trong HTML.

## Gán đúng người nói

`voice.js` khai báo `const speech`. Ba mảng `env` (độ mở miệng), `round` (độ tròn môi) và `kin` (nhịp gật đầu khi Phương Chính nói) có 986 mẫu mỗi mảng. `timing.js` lọc tín hiệu, điều chỉnh biểu cảm và truyền `vowel`, `round` cho `face.js`. Khẩu hình chỉ ước lượng chuyển động môi.

| Vai | Câu SRT nói thành tiếng | Khoảng khung cho phép khớp môi, bỏ mốc cuối |
| --- | --- | --- |
| Phương Nguyên, `speakingA` | 4, 7, 14 | [230,277), [413,440), [874,904) |
| Phương Chính, `speakingB` | 3, 5–6, 15 | [158,230), [277,413), [904,949) |

Giữ lời dẫn và độc thoại ngoài các khoảng khớp môi. Mốc phụ đề có thể lệch nhẹ so với cử động miệng. Ví dụ, câu 3 bắt đầu ở 6,867 giây, ứng với khung 164,808.

## Cách sửa bản sao của trình xem gốc

1. Thu hoặc tổng hợp thoại riêng từng vai. Theo `HUONG-DAN.md`, bản gốc dùng Piper với Chaowen và Xiao Ya. Thư mục gốc `v5/src` chỉ có bản trộn, thiếu mô hình giọng, lệnh tạo giọng, các luồng âm thanh tách riêng và công cụ sinh `voice.js`. Tài liệu gốc lưu ý giới hạn phi thương mại của dữ liệu BZNSYP dùng cho Xiao Ya. Kiểm tra điều kiện sử dụng trước khi phát hành.
2. Dùng tiếng nói riêng để ước lượng khẩu hình trước khi trộn nhạc. Cập nhật cả ba mảng theo số khung mới, khoảng nói của từng vai, hai SRT và `speech.cues`. Đổi giây thành khung bằng cách nhân 24. Nếu hai vai nói chồng nhau, cần tách tín hiệu từng vai trong `timing.js`.
3. Trên bản sao của cảnh, thay `audio.m4a` và chỉnh `last=985`, giới hạn thanh tua, nhãn `00:41` và các mốc nhảy trong `studio.cjs`. Với cảnh dài từ một phút, cập nhật cả hàm `timer` để tính phút. Với đoạn ngắn, xem lại ngưỡng 150.000 ký tự base64. Chỉnh giới hạn 986 khung và mốc mờ dần 40,72 giây trong `render.cjs`. Dựng lại HTML lẫn MP4 rồi kiểm tra đầu, cuối câu và lúc chuyển vai.

## Cảnh mới tạo bằng ccn.cjs

- Phim dài `scene.json → frames / 24` giây. Mỗi lần tạo HTML, bảng thử hoặc MP4, công cụ mới đọc `loi.srt` và `audio.m4a` ngay trong cảnh. Đặt phụ đề theo mốc giây trong SRT. Cuối câu phải nằm trong thời lượng cảnh. Đối với trình xem mới, phụ đề và bản phim dùng chung tệp này.
- Nếu có `a.wav` hoặc `b.wav`, `tools/speech.cjs` dùng FFmpeg đọc tiếng từng người theo 500 mẫu/khung ở 12 kHz. Khoảng yên lặng sau giọng được đệm 0. Tệp của mỗi vai cần bắt đầu từ giây 0 kể cả lúc chưa nói. Chỉ đặt lời nói ra tiếng trong tệp khẩu hình. Bản trộn nghe được là `audio.m4a`.
- `tools/runtime.js` gán độ mở và độ tròn môi vào `vowel` và `round` cho vai có WAV, thay các giá trị này trong `mise`. Khi vắng WAV, có thể điều khiển tay trong `timing.js`. Nhịp `lips.a.kin` hoặc `lips.b.kin` có thể dùng để thêm động tác nhỏ. Cách ước lượng dựa trên biên độ và phổ âm, độ chính xác cần kiểm tra lại ở âm môi và lời nói nhanh.
