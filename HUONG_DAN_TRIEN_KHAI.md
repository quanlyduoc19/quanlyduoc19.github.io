# HƯỚNG DẪN CHẠY & VẬN HÀNH ĐƠN GIẢN (KHÔNG CẦN GITHUB_TOKEN)

Hệ thống đã được tối giản tối đa:
- **Chạy ngay tại thư mục máy tính (`d:\cong-viec\qld19`)** làm web nội bộ & mạng LAN bằng file [CHAY_WEB_NOI_BO.bat](CHAY_WEB_NOI_BO.bat).
- **Chỉ cần đúng 1 file cấu hình duy nhất:** [config.json](config.json).
- **Dữ liệu đọc/ghi trực tiếp 100% với `QLD19_Backend`** trên Google Sheets & Google Drive — **bỏ hoàn toàn `GITHUB_TOKEN` và GitHub Actions**.

---

## Bước 1. Cập nhật code cho `QLD19_Backend` (chỉ 1 file duy nhất)

1. Mở dự án Google Apps Script **`QLD19_Backend`** hiện có của bạn.
2. Mở toàn bộ file [gas/Code.gs](gas/Code.gs), copy toàn bộ nội dung dán đè vào file `Code.gs` trong `QLD19_Backend`, rồi nhấn **Ctrl + S**.
3. Kiểm tra **Project Settings -> Script Properties** trong `QLD19_Backend` (đã bỏ `GITHUB_TOKEN`, chỉ cần các khóa sau):
   - `ADMIN_PASSWORD`: mật khẩu đăng nhập Admin của bạn.
   - `GEMINI_API_KEY`: 1 hoặc nhiều key cách nhau bằng dấu phẩy `,` (hệ thống tự xoay vòng khi quá tải).
   - `GEMINI_MODEL`: `gemini-3.5-flash-lite` (tự dự phòng sang `gemini-3-flash-preview`, `gemini-3.8-flash`, `gemini-3.6-flash`).
   - `REPORT_PARENT_FOLDER_ID`: `1Td7O8BU-UY6B8JRP-nCRJk8UDImP9Y0E` (đọc chỉ-đọc các đợt báo cáo đang chạy, không đụng tới script báo cáo cũ).
   - `ARCHIVE_FOLDER_ID`: *(tùy chọn)* ID thư mục Drive muốn lưu Sơ đồ Sheet & `.xlsx`; nếu bỏ trống hệ thống tự tạo thư mục `02_SoDo_LuuTru_XLSX` cùng tài khoản.
4. Chọn hàm **`setupDatabase`** trên thanh công cụ -> bấm **Run** (chạy 1 lần để tự bổ sung cột mới cho `Posts` & `ReportPeriods`, không làm mất dữ liệu cũ).
5. Bấm **Deploy -> Manage deployments -> Edit (biểu tượng bút chì) -> Version: `New version` -> Execute as: `Me` -> Who has access: `Anyone` -> Deploy**.
6. Copy link Web App `https://script.google.com/macros/s/.../exec`.

---

## Bước 2. Điền 1 file cấu hình duy nhất (`config.json`)

Mở file [config.json](config.json) trong `d:\cong-viec\qld19` (bằng Notepad hoặc trong trang Admin -> *Cài đặt giao diện* -> *⬇ Tải config.json*) và điền đúng 2 đường dẫn:

```json
{
  "apiUrl": "https://script.google.com/macros/s/LINK_QLD19_BACKEND/exec",
  "reportAppUrl": "https://script.google.com/macros/s/LINK_HE_THONG_BAO_CAO_DANG_CHAY/exec"
}
```

---

## Bước 3. Nháy đúp `CHAY_WEB_NOI_BO.bat` để dùng ngay

1. Nháy đúp file [CHAY_WEB_NOI_BO.bat](CHAY_WEB_NOI_BO.bat) trong `d:\cong-viec\qld19`.
2. Trình duyệt sẽ tự mở `http://localhost:8000` (hoặc cổng trống kế tiếp `8001...`), đồng thời cửa sổ đen in sẵn:
   - Địa chỉ mở trên máy bạn: `http://localhost:8000`
   - Địa chỉ Admin: `http://localhost:8000/?admin=1`
   - Địa chỉ cho đồng nghiệp cùng mạng LAN / Wi-Fi cơ quan: `http://<IP-máy-bạn>:8000`
3. **Quan trọng:** Không đóng cửa sổ đen trong lúc sử dụng web nội bộ. Nhấn `Ctrl + C` hoặc đóng cửa sổ đó khi muốn tắt server.

---

## Bước 4. Kiểm tra các tính năng sau khi mở web

- [ ] Trang tự động tải danh mục, bài đăng, đợt báo cáo trực tiếp từ **`QLD19_Backend`**.
- [ ] Vào `/?admin=1` (hoặc bấm `Quản trị` ở chân trang) -> đăng nhập bằng `ADMIN_PASSWORD`.
- [ ] Thử **`+ Đăng bài`** -> dán Link / Văn bản gốc / PDF -> bấm **`Phân tích & điền tự động`** (trích xuất theo NĐ 30/2020/NĐ-CP) -> bấm **Đăng bài** -> tải lại trang (F5) thấy bài viết giữ nguyên trong Google Sheets.
- [ ] Thử **`Quản lý đợt BC`** -> bấm **`Quét tự động từ Drive`** -> lưu đợt báo cáo -> mở thử link ngắn `/baocao/<slug>` trên web nội bộ.
- [ ] Thử **`Xuất Sơ đồ Drive (.xlsx)`** để kiểm tra file Google Sheet `SoDo_HeThong_QLD_ThaiNguyen` và file `.xlsx` theo ngày giờ trên Drive.

---

## Mở rộng lên Internet / GitHub Pages (Tùy chọn khi cần)

Khi chạy nội bộ ổn định và muốn chia sẻ ra ngoài Internet qua `quanlyduoc19.github.io`:
- Chỉ cần tải các file web (`index.html`, `404.html`, `styles.css`, `app.js`, **`config.json`**, `data.json`, và các thư mục nếu cần) lên repository GitHub Pages **một lần duy nhất**.
- Từ đó về sau, mỗi khi bạn đăng bài, thêm/bớt Tab hoặc sửa tiêu đề trong trang Admin, toàn bộ thay đổi lưu thẳng trên `QLD19_Backend` — người dùng truy cập ngoài Internet tự đọc dữ liệu mới mà **không cần sửa file, không cần `GITHUB_TOKEN`, không cần chạy lại Action**.
