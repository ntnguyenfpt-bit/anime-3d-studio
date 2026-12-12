# Dựng và mở rộng nhân vật Cổ Chân Nhân V5

Đối chiếu với `v5/src`. Giữ nguyên bản chuẩn, thử thay đổi trên bản làm việc. Đọc `stage.js` để biết cách lắp nhân vật, `timing.js` để biết diễn xuất của từng cảnh.

## Lắp mô hình đúng thứ tự

1. Nạp các script như `proof.cjs`. Giải mã `heads.png` vào `window.albedo` trước khi gọi `buildStage(W,H,mode)`. Ảnh này cấp màu cho mặt, tai và ngôi tóc.
2. Trong `player(twin)`, tạo `body`, gắn `head` vào `body`, rồi lần lượt gọi `buildRobe(body,twin)`, `buildHead(head,twin)`, `buildLocks(head,twin)`. Áo phải có trước tóc vì `restSurface()` tìm nhóm áo cùng cấp với đầu để lấy mẫu vai và ngực. `buildHead` đã gọi `pinnae` dựng tai.
3. Dùng đơn vị cục bộ của mô hình. Y hướng lên, mặt nhìn theo +Z, mắt gần y = 0. Khi nhìn thẳng từ +Z, +X nằm bên phải ảnh. Góc quay nhân vật tính bằng radian, `fov` của máy quay tính bằng độ. Thân dùng `(lean,yaw,swing)`, đầu dùng `(nod,turn,roll)`, cả hai theo thứ tự `YXZ`.
4. Giữ tỉ lệ đầu `(.854,.92,.92)`. `stage.js` bù chuyển động quanh điểm `(0,.9,.03)` và hạ tâm đầu `.176`. Cập nhật vị trí và góc trước khi gọi `face(t,S)`, `hair(t,S)`, `robe(t,S)`. Nếu đổi tỉ lệ hoặc độ cao đầu, đồng bộ cả các hằng số này trong `hair.js` rồi kiểm tra cổ áo.

## Giữ đúng diện mạo

| Chi tiết | Phương Nguyên | Phương Chính |
| --- | --- | --- |
| Trạng thái | `Z.a`, `twin=false`, `mate=0` | `Z.b`, `twin=true`, `mate=1` |
| Mắt | Mi hẹp, tròng đen sâu, không chấm sáng | Mở rộng hơn, tròng có chuyển sắc và chấm sáng |
| Tóc | Ba lọn mái `fringe(61…63)`, lọn dài bên trái người xem | Cùng ngôi giữa và tóc đen dài, bỏ ba lọn trên |
| Áo | Đen mực, đai tối | Chàm đen, đai xám sáng hơn |

- `heads.png` rộng 1774 × 887 px, hai nửa rộng 887 px. Trong `face.js`, `uv` lưu `(x,y)` trước khi nắn mặt. Shader lấy tâm ngang `459 + 887 × mate`, nhân x với 352, tính hàng ảnh từ `390 − y × 329` phía trên mắt và `390 − y × 352` phía dưới. Hàm `pal` đảo trục dọc khi đọc texture. Tâm khe mắt ở khoảng ±120 px so với trục giữa, môi gần hàng 613. Tai dùng bảng mốc riêng trong `ears.js`.
- `ring` chứa từng lát đầu theo thứ tự y, nửa bề ngang, z trước, z sau. `softRing` nối các lát. `section` và `ridge(-y)` định đường nghiêng từ trán qua mũi xuống môi, cằm. Chỉnh đường nghiêng trước, sau đó chỉnh `socket`, `cheek`, `wing`, `fullness`, `ySculpt`. Mốc y thô −1.052 ở cằm còn khoảng −0.81 sau nắn, trước biến đổi nhóm đầu. Để má tròn liên tục, làm mượt x và z dọc má, chừa sống mũi và đường môi.
- Mí và tròng mắt được vẽ trong shader trên bề mặt đầu. `blink` chạy từ 0 mở đến 1 khép, `gx` hướng ngang, `gy` dương nhìn xuống. Nhánh `side` của Phương Nguyên xử lý mắt nhìn nghiêng. Kiểm tra hai đầu mí gặp nhau khi chớp và tóc không chắn đồng tử.

## Diễn xuất, áo và tóc

`mise(t)` nhận giây, `f=t×24`. Dùng `curve` cho ánh nhìn, chân mày và khóe miệng, `gauss` cho nhấn ngắn. Cho mắt chuyển hướng trước đầu, thân theo sau, tóc còn trôi khi vai đã dừng. `voice.js` cấp `speech.env`, `speech.round`, `speech.kin`. Khi đổi lời thoại, căn lại khoảng người nói và dữ liệu theo khung. `vowel` mở hàm, `round` chu môi. Nếu đặt `corner`, truyền đủ `skew`, `tight`, `press` kể cả khi bằng 0. Bỏ `corner` sẽ kích hoạt diễn xuất tự động theo thời gian.

`robe.js` dựng cổ, vạt chéo và tay áo qua `loft`, `crossover`, `armPt`. Nếp vải dùng `creases` kết hợp biến dạng với nét màu. Giữ mảng tối liền và viền xanh mảnh. Tránh đốm bóng nhựa trên vai. Bóng cằm nhận `turn` và `nod` qua `uHead`.

`hair.js` dùng `dome` cho đỉnh đầu, `mantle` cho tóc sau, `lockTube` cho bó tóc và sợi nhỏ. Gốc bám sọ, đuôi trễ theo chiều dài. Điều khiển bằng `wind` và `follow`. Lọn trước đổi sang hệ thân qua `into`, trượt trên bản đồ độ sâu áo 192 × 220, rồi trở về hệ đầu qua `outOf`. Nếu tóc xuyên vai hoặc nổi cách áo, kiểm tra `restSurface`, `clearance` và `floorZ`. Bản đồ chỉ lấy mẫu mặt trước lúc khởi tạo, trong x từ −1.7 đến 1.7 và độ sâu d = −y từ 1.1 đến 5.5. Đổi dáng áo phải cập nhật phép lấy mẫu và dựng lại nhân vật.

## Tiếp xúc và kiểm tra

- `threshold.js` dựng riêng tay phải Phương Chính ở chế độ `film`, khi có `Z.b` và `149.5 ≤ f < 187`. Cửa bên trái ảnh nằm phía +X, mép dịch theo `2 × Z.door`, ray tại z = 14. Bốn ngón khép lệch nhịp, ngón cái khuất sau gỗ. Khi đổi cửa, chỉnh cả đường cổ tay, điểm nối ống tay và lúc buông. Cảnh cầm vật khác, đánh nhau hoặc bước chân toàn thân cần dựng thêm khớp và tiếp xúc riêng.
- So `profilePose(0,t)`, `(1,t)`, `(2,t)` với `tham-chieu-1.png` đến `tham-chieu-3.png`. Ảnh chibi thứ ba chỉ hướng dẫn tóc. Ảnh thứ tư dùng đối chiếu diện mạo. Kiểm tra khung 102 khi tai dễ lộ qua má, 154–186 lúc mở cửa, 187–216 khi quay đầu và 900 ở góc thấp. Xem cả chuyển động giữa các mốc để phát hiện tóc đứt, vạt xuyên nhau hoặc miệng còn mở khi ngừng nói.
- Với nhân vật mới, ghi rõ ảnh nào xác nhận khuôn mặt, kiểu tóc và trang phục. Tách bộ thông số nhân vật và vùng ảnh riêng, đo lại mốc mặt, tai, ngôi tóc, rồi thử chính diện, ba phần tư và nghiêng. Nếu thiếu góc nhìn, ghi rõ phần chưa xác nhận. Không gán cho nhân vật mới đặc điểm riêng của hai anh em. V5 chỉ có hai vai cố định và nhiều chi tiết vẽ theo góc máy.
