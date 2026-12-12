---
name: co-chan-nhan-v5
description: Dựng, nối hoặc kiểm tra cảnh anime 3D Cổ Chân Nhân trong dự án này theo bản Đêm mưa V5. Dùng khi làm nhân vật theo ảnh mẫu, diễn xuất, góc máy, trang phục, tóc, khẩu hình, âm thanh hoặc xuất WebGL và MP4.
---

# Dựng phim theo V5

Chạy lệnh ở gốc dự án, nơi có `ccn.cjs`. Đọc [hướng dẫn chạy](../../../README.md) khi cần cài đặt hoặc phân biệt các lệnh. `node ccn.cjs verify` kiểm tra bản đã khóa. Dựng tiếp trong `scenes/` và `characters/`. Không ghi đè `v5/`, không cập nhật tệp băm để bỏ qua sai lệch.

## Chọn đúng phần việc

- **Nhân vật** — Đọc [tạo hình và tiếp xúc](references/nhan-vat.md). Xem trực tiếp bốn hình trong `v5/src/tham-chieu-*.png` nếu làm hai anh em. Ảnh thứ ba chỉ cung cấp đường ngôi và tỉ lệ tóc. Ảnh thứ tư định diện mạo, góc quay do cảnh quyết định. Phương Nguyên 15 tuổi, mắt đen trầm, không chấm sáng. Phương Chính có ánh mắt mềm và lo lắng. Áo đen thuộc cảnh đêm. Dùng đúng mẫu ứng với thời điểm trong truyện.
- **Vai mới** — Dùng `node ccn.cjs character <id> a|b <ảnh...>` với ảnh đã được cung cấp. Ghi các điểm đã xác nhận và phần thiếu trong hồ sơ. Nếu thiếu hình, nói rõ cần nhân vật và góc nào, làm tiếp phần độc lập. Đo lại hình học, họa tiết, UV, ánh sáng, trang phục và tóc. Mẫu mã của A hoặc B chỉ là điểm xuất phát. Dựng hình mới trong thư mục vai, rồi gán tên vào `scene.json`.
- **Cảnh** — Đọc [diễn xuất và môi trường](references/dung-canh.md). Chọn điểm bắt đầu, kết thúc, trạng thái cuối cảnh trước và âm thanh trước khi lên thời lượng. `node ccn.cjs scene <id> <giây>` tạo bài thử cho hai vai. Viết lại `timing.js` theo tình tiết có nguồn, đặt diễn viên vắng mặt thành `null`. Tính động tác từ thời gian tuyệt đối. Cảnh mới có thể thay mã phòng, ngoại cảnh, ánh sáng, mưa hoặc tương tác tại thư mục cảnh. Dựng toàn thân và hành động mới cần bổ sung rig, kiểm tra trọng tâm và tiếp xúc.
- **Âm thanh** — Đọc [thoại, phụ đề và khẩu hình](references/am-thanh.md). Căn riêng tiếng nói cho từng vai. Giữ lời dẫn ngoài khẩu hình. Thử ở tốc độ thật, không kéo chậm để đủ số phút.

## Duyệt cảnh

1. Dùng `node ccn.cjs proof <id>`. Xem cả `cast.jpg` và `acting.jpg`. Chọn thêm các khung trước và sau chuyển hướng nhìn, cắt máy, thời điểm tay chạm vật, tóc trượt qua vai và miệng khép. So với trình xem gốc tại cùng góc. Cần ánh mắt đọc được ở góc nghiêng, má liền, trán cân, vai mỏng với nếp áo có khối, tóc rủ sát ngực và ngọn tóc thả tự nhiên.
2. Mở `out/view.html` hoặc dựng `node ccn.cjs render <id> draft`. Kiểm tra chuyển động mắt dẫn đầu, thân theo sau, tóc lắng cuối. Tránh nhún toàn thân khi thở, hai mày lệch liên tục, tóc sáng như ướt, cánh tay quay như khớp rời. Xem cả nhịp nền, ánh sáng, âm thanh và cách nối cảnh. Hình mẫu và bảng kiểm chỉ dùng tham khảo.
3. Dùng `node ccn.cjs render <id>` khi xuất phim 1080p. Trình xuất đếm lại khung đã giải mã. Kiểm tra bản MP4 và phụ đề ở đầu, cuối, điểm cắt và chuyển vai. Chạy `node ccn.cjs test` nếu sửa công cụ chung. Nêu rõ phần đã kiểm tra, điểm còn lệch và các lựa chọn chưa có hình mẫu.
