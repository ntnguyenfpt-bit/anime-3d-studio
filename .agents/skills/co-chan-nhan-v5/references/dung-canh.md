# Dựng cảnh theo V5 · Đêm mưa

Mã gốc ở `v5/src`. Khi làm cảnh mới, giữ nguyên bản này, làm việc trên bản sao. Điểm nên giữ là cách tách diễn xuất, góc máy và vật liệu. Tọa độ, các mốc cắt và biểu cảm hiện tại dành riêng cho cuộc đối thoại bên cửa sổ.

## Luồng dựng một khung hình

- Nạp các script Three.js theo thứ tự của `proof.cjs`. Giải mã `heads.png` vào `window.albedo` trước khi gọi `buildStage(W,H,'film')`. Khởi tạo sân khấu một lần. `stage.at(index)` trả canvas, tính `t=index/24` rồi gọi `render(t,mise(t))`. Để thử riêng một góc, lấy `Z=mise(t)`, sửa `Z` rồi gọi `stage.render(t,Z)`. Đọc hình từ `stage.renderer.domElement`.
- `timing.js → mise(t)` nhận giây, dùng `f=t*24` cho chuyển động liên tục và `i=Math.round(f)` khi đọc giọng. Trạng thái `Z` gồm `a` (Phương Nguyên), `b` (Phương Chính), `door, wind, moon, shower` và máy quay `eye, target, fov, iris, bank, focus`. Đặt diễn viên thành `null` để ẩn. Tính tư thế theo thời gian tuyệt đối để khi tua, dựng lẻ hoặc dựng liên tiếp đều thu được cùng động tác.
- `stage.js` cập nhật phòng, làng, mưa, bàn tay, hai diễn viên rồi máy quay và `buildLens`. Các hàm dựng trả hàm cập nhật `(t,Z)` hoặc `(t,S)` với `S` là trạng thái riêng của diễn viên. Hãy tạo lưới và vật liệu lúc khởi tạo, cập nhật biến shader và tư thế mỗi khung.

## Rig và diễn xuất

- Trục Y hướng lên, mặt mặc định hướng +Z, gốc diễn viên gần đầu. Góc xoay dùng radian, riêng `fov` là độ theo chiều dọc. Trong `player(twin)`, `body` nhận vị trí `x,y,z` và xoay `lean,yaw,swing`. Nhóm `head` con xoay `nod,turn,roll`. Cả hai dùng thứ tự `YXZ`. Muốn nhìn theo một hướng ngang cố định khi vai chuyển, dùng `turn=angle-yaw`. Tỉ lệ đầu `(.854,.92,.92)`, điểm xoay bù `(0,.9,.03)` và độ hạ `.176` đi cùng cổ áo. Chỉnh đồng bộ nếu đổi dáng.
- Dựng `buildRobe(body,twin)` trước `buildHead(head,twin)` và `buildLocks(head,twin)`. `buildHead` gọi `pinnae` trong `ears.js`. Mặt, tai và đường tóc cùng lấy mẫu trên hai chân dung chính diện 887 × 887 ghép ngang trong `heads.png`, A bên trái, B bên phải. Đổi ảnh phải căn lại mắt, cằm, tai và các mốc UV theo pixel.
- `hair.js → restSurface()` lấy mẫu mặt trước áo một lần thành lưới 192 × 220. Hàm tìm nhóm áo theo thứ tự con của `body`, lọc lưới theo tên và lặp lại một phần biến dạng của `robe.js`. Khi đổi vai, cổ, đai hoặc cấu trúc nhóm, kiểm tra lại phép lấy mẫu. `path`, `mantle` và `lockTube` tạo khối tóc cong liên tục. Chân tóc bám đầu, lọn trước trượt trên áo, đuôi trễ theo `follow`. Đây là tiếp xúc xấp xỉ ở tư thế nghỉ, vẫn có thể xuyên áo khi cúi sâu.
- Trong `mise`, dùng `ramp` cho chuyển tư thế, `pulse` cho động tác có khoảng giữ, `gauss` cho điểm nhấn ngắn, `curve` cho chuỗi khóa. Cho mắt `gx,gy` đi trước đầu, vai theo sau, tóc và vải lắng cuối. Hai người thở lệch pha, giữ biên độ nhô đầu nhỏ. Khi bước, phối hợp `stride, sway, swing` và độ nhún theo Y. Dùng `blink, tight, brow` để chuyển cảm xúc. Giữ `skew` nhỏ để hai đầu mày tránh nhấp nhô luân phiên.
- Nếu đặt `corner`, truyền đủ cả `skew, tight, press` vì `face.js` chuyển cả nhóm sang điều khiển thủ công. `voice.js` chứa `speech.env, speech.round, speech.kin`. Lọc độ mở miệng qua ba khung, giới hạn bằng `speakingA/B`, thêm hơi thở khi cần. Khẩu hình chỉ ước lượng từ âm thanh, chưa khớp từng phụ âm. Đổi lời phải thay dữ liệu giọng, khoảng người nói và các khóa diễn xuất theo câu.

## Chọn góc và cắt

`shot(eye,target,fov,iris,bank,focus)` đặt máy tự do. `close(actor,ang,dist,height,sy,slide,fy,iris,bank,tracking)` dựng cận theo hướng ngang `ang`, khoảng cách `dist` và chiều cao khung muốn thấy `height`. `sy` nâng máy, `fy` nâng điểm nhìn, `slide` tịnh tiến theo tiếp tuyến. `tracking` trộn mốc cố định với vị trí diễn viên. Hàm tự tính FOV và đặt nét ở `dist-.73`. Nó còn tự đảo dấu `slide` từ f187 và dùng mốc riêng cho A/B. Sửa hai giả định này khi đổi trục hội thoại.

| Khung, tính cả hai đầu | Dụng ý trong V5 |
| --- | --- |
| 0–108 | Từ nửa người vào cận mặt A, cắt ở f75 khi chuyển ánh nhìn. |
| 109–149 | Đặt máy thấp ngoài cửa sổ nhìn vào, bật mưa tiền cảnh và vệt trăng. |
| 150–186 | Chuyển sang B kéo cửa. Giữ mép cửa, tay và vai trong cùng không gian. |
| 187–407 | Theo A quay lại, đổi sang B ở f277, đổi chiều sâu ở f332 rồi siết cận ở f373. |
| 408–675 | Giữ phản ứng của A, trở lại B ở f479, chuyển góc ở f524, lùi ra ở f592 khi B cúi. |
| 676–829 | Trở về A, đặc tả mắt từ f734, ẩn cả hai người để nhìn ra làng từ f789. |
| 830–985 | Trở về A, góc thấp từ f869, trả góc cho B ở f904, về cửa ở f945 và giữ máy từ f977. |

Giữ đường nhìn đối ứng qua các lần cắt. Xem cả hai phía của mỗi mốc ở tốc độ phát thật. Kiểm tra mắt, chuyển vai và trượt tóc tại f204, f305, f665, f883 và f900. Dùng `profilePose(index,t)` với 0, 1, 2 để đối chiếu lần lượt tư thế cúi, nghiêng và đường tóc.

## Bối cảnh, ánh sáng và mưa

- `buildRoom` đặt cửa sổ gần Z = −4, cửa trượt Z = 14, A gần Z = −2, B đi từ Z ≈ 15,8 đến 11,6. Với `d=Z.door` trong [0,1], hai cánh nằm tại X = ±(3,5 + 2d). `buildThreshold` chỉ hiện tay khi có B và `149.5 ≤ f < 187`. Ngón tay bám mép `2*d`, cổ tay rút về ống tay áo. Cử chỉ này được dựng riêng cho góc đó. Đổi cửa phải đổi cả quỹ đạo tay.
- `buildVillage` ghép mái, cây và núi thành từng cụm lưới, dùng hạt giống cố định và shader cho sương, gió, mưa. `buildShowers` phải dựng sau làng và được cập nhật kể cả lúc tắt. Khi `Z.shower` bật, nó thay mưa nền bằng vệt xiên có kiểm tra độ sâu, tạm ẩn ba đối tượng theo đúng tên `Slant rain | near and far curtains`, `Roof-edge beads and streams`, `Swaying bamboo and mountainside pines`. Tắt cờ sẽ khôi phục trạng thái cũ. Khi đổi cửa, sửa vùng rơi và ngưỡng Z 4.27–4.74 theo độ lớn của tọa độ âm ngoài tường.
- Ánh sáng được vẽ trong shader. Đặt `a.moon` hoặc `b.moon` để mặt, tóc, áo cùng nhận sáng. Chỉ đổi `Z.moon` sẽ không đủ. `Z.shower` đồng thời bật vệt sáng trên toàn khung trong `lens.js`. `buildLens` duyệt vật liệu khi khởi tạo, xử lý màu, độ sâu, viền và hạt giấy. `focus` là khoảng nét, `iris` tăng độ nhòe ngoài nét. Cặp near/far `.046/490` của camera lặp trong `depthAt`. Hệ số `.5625` giả định khung 16:9 và ánh sáng đảo phía khi `eye[2]>12`.

## Khi thay cảnh hoặc đổi thời lượng

1. Chốt sơ đồ vị trí người, điểm chạm và hướng nhìn trước. Thay các hàm môi trường bằng hàm dựng trả về bộ cập nhật cùng giao diện. Bỏ tay nắm cửa và mưa nếu bối cảnh mới không dùng. Đặt ánh sáng của nhân vật và nền theo cùng hướng.
2. Lập lại khóa diễn xuất theo âm thanh rồi đặt góc máy. V5 chủ yếu dựng nửa thân trên. Cảnh toàn thân, chạy, chiến đấu hoặc thao tác tay khác cần bổ sung rig và kiểm tra tiếp xúc.
3. V5 dài 986 khung, f0–985, tức 41,083 giây ở 24 fps. `render.cjs` chặn tại 986, bắt đầu tối dần ở 40,72 giây trong 0,35 giây. `studio.cjs` giữ `last=985`, giới hạn thanh tua và các mốc nhảy. Nếu đổi độ dài hoặc tốc độ, cập nhật đồng bộ `stage.at`, `mise`, `threshold.js`, lời thoại, âm thanh, phụ đề, trình xem và xuất phim. Kiểm tra lại cả các mẫu số nội suy vì một số chuyển động chủ ý kéo dài qua điểm cắt.
