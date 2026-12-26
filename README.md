# OMG3Q Tools V2

Bộ tính toán viết bằng HTML, CSS và JavaScript thuần. Không cần cài thư viện hoặc chạy bước biên dịch. Có thể mở `index.html` trực tiếp hoặc phục vụ toàn bộ thư mục bằng GitHub Pages.

Để ba trang dùng chung bộ nhớ trình duyệt ổn định, nên chạy trên cùng một địa chỉ web. Khi kiểm tra trên máy có Python, chạy `python -m http.server 8000 --bind 127.0.0.1` trong thư mục dự án rồi mở [trang chủ](http://127.0.0.1:8000/index.html). Một số trình duyệt tách bộ nhớ của từng tệp khi dùng `file://`.

## Sử dụng

- **Skin Tử CMTG** cộng xu từ Phó Bản, Tháp Ma Hồn, Lực Chiến và hạng của cả 15 ngày. Trên điện thoại, chạm tên ngày để mở hoặc thu gọn. Nút **Sao chép hạng** giữ nguyên nhóm từng ngày trừ khi bật **Chép cả nhóm**.
- **Xong** đánh dấu ngày đã hoàn thành. Mức cần đạt mỗi ngày chỉ tính xu từ quà mốc và những ngày đã đánh dấu. Thanh tiến độ vẫn tính cả hạng dự kiến.
- **Tính nạp** hỗ trợ Lễ đơn và Lễ đôi. Điểm tiệm tính trên cả hai lễ, mốc hoàn trả chỉ tính NB Lễ 1. Hai quà mặc định cần tổng cộng 280 vật phẩm lễ. Bỏ chọn các món không muốn đổi ở tab **Quà lễ**.
- **Tổng quà** hiển thị kế hoạch, có thể gồm quà lễ hoặc quà tiệm chưa đủ điều kiện. Quà hoàn trả chưa đạt được liệt kê riêng.
- Nút sáng/tối ở góc trên đổi giao diện. Trong trang tính nạp, mở **… → Sửa bảng dữ liệu** để tùy chỉnh gói nạp, quà và các mốc.

## Sự Kiện Câu Chúc

Mở [Sự Kiện Câu Chúc](https://omg-demo.github.io/omg3q_tinhtoan/cau-le.html) để copy từng lời chúc. STT luôn giữ nguyên khi ẩn các câu đã copy. Chỉ nội dung câu được sao chép. Dấu đã copy được lưu riêng trên mỗi trình duyệt và đặt lại khi danh sách chung thay đổi.

1. Bấm **Nhập câu chúc**, dán đoạn 50 hoặc 100 câu. Mỗi câu có thể nằm trên một dòng hoặc được đánh số liên tiếp dạng `1. … 2. …`. Dùng **Xem thử** để kiểm tra.
2. Để công khai, mở lại **Nhập câu chúc → Cập nhật cho mọi người trên GitHub → Copy nội dung tệp**.
3. Mở [tệp cau-le.txt trên GitHub](https://github.com/OMG-Demo/omg3q_tinhtoan/edit/main/cau-le.txt), thay toàn bộ nội dung và chọn **Commit changes** trên nhánh `main`. Sau khi Pages triển khai, tải lại trang để thấy danh sách mới. Mỗi lần cập nhật thay thế danh sách trước.

Có thể sửa trực tiếp `cau-le.txt` với 50 hoặc 100 câu. Dòng tên lễ cũ bắt đầu bằng `# ` được bỏ qua. Trang không cần khóa truy cập GitHub. Khi mở bằng `file://`, trang đọc danh sách công khai qua mạng. Dùng máy chủ cục bộ nếu muốn xem bản trong thư mục dự án.

## Bản lưu và phương án

- **Lưu** hoặc **Ctrl+S** cập nhật bản chính mà trang chủ hiển thị. Vẫn dùng hai khóa localStorage cũ `omg3q_cmtg_v1` và `omg3q_nap_v1`.
- Khi thông tin thay đổi, bản nháp được lưu riêng và mở lại ở lần truy cập sau. **… → Bỏ nháp** khôi phục bản chính. **Đặt lại mặc định** cần bấm **Lưu** để thay bản chính.
- Trong **… → So sánh phương án**, nhập tên rồi chọn **Thêm**. **Áp dụng** đưa phương án vào trang tính để chỉnh tiếp.
- **Xuất JSON** lưu dữ liệu đang xem của một công cụ. Dùng **Nhập JSON** ở đúng công cụ để phục hồi. **Tải ảnh kết quả** tạo ảnh PNG tóm tắt.
- Dữ liệu chỉ lưu trên trình duyệt và địa chỉ web đang dùng. Xuất JSON trước khi chuyển thiết bị hoặc xóa dữ liệu trình duyệt.

## Tài nguyên

Dữ liệu mặc định nằm trong `js/data.js` và `js/nap-data.js`. Phông Be Vietnam Pro được đóng gói cục bộ theo [SIL Open Font License 1.1](assets/fonts/LICENSE).
