# Hướng dẫn triển khai & vận hành Cổng Nghiệp vụ Dược - Sở Y tế tỉnh Thái Nguyên

Tài liệu hướng dẫn đầy đủ **trước – trong – sau** khi triển khai cổng `https://quanlyduoc19.github.io`, kết nối liền mạch với **Hệ thống Báo cáo đang chạy** của bạn (không cần làm lại), quản lý toàn bộ cấu hình qua **Secrets**, hỗ trợ **tùy chỉnh giao diện/Tab/Danh mục**, **lưu sơ đồ Drive (.xlsx theo ngày giờ)**, **Gemini trích xuất chuẩn NĐ 30/2020/NĐ-CP** và **đường dẫn ngắn `/baocao/<slug>`**.

---

## 1. Cấu trúc mã nguồn tại `D:\cong-viec\qld19`

| Tệp / Thư mục | Chức năng |
| :--- | :--- |
| `index.html`, `styles.css`, `app.js`, `404.html` | Giao diện 5 khu vực rõ nét, tự vừa màn hình điện thoại (không mất chữ tab), hỗ trợ đường dẫn ngắn `/baocao/<slug>`. |
| `config.json` | Chứa `apiUrl` (Portal Apps Script) và `reportAppUrl` (Hệ thống Báo cáo đang chạy) — **tự nạp từ GitHub Secrets**, khi thay thế file code không phải sửa tay. |
| `data.json` | Dữ liệu toàn cổng (`siteSettings`, `tabs`, `items`, `reportPeriods`, `aiKnowledge`). |
| `gas/Code.gs` & `gas/appsscript.json` | Backend Portal Apps Script mới (cùng tài khoản Google sở hữu `PARENTFOLDERID` để đọc tự động danh sách đợt báo cáo, không đụng vào Web App báo cáo đang chạy). |
| `scripts/generate_short_links.py` | Tự động sinh trang tĩnh HTTP 200 cho đường dẫn ngắn (VD: `baocao/myphamnam2026/index.html`) kèm thẻ OpenGraph để chia sẻ đẹp trên Zalo/Facebook. |
| `scripts/sync_drive_index.py` | Quét `./docs/` sau khi `rclone` đồng bộ Drive và gắn link tài liệu vào `data.json`. |
| `scripts/sync_notebooklm.py` | Dùng `NOTEBOOKLM_AUTH_STORAGE_B64` đồng bộ tri thức từ NotebookLM vào `aiKnowledge`. |
| `.github/workflows/deploy-config-and-links.yml` | Tự bơm `config.json` từ Secrets và cập nhật toàn bộ đường dẫn ngắn mỗi khi đẩy code hoặc sửa `data.json`. |
| `.github/workflows/sync-drive-and-notebooklm.yml` | Đồng bộ Google Drive (`RCLONE_CONF`) & NotebookLM (`NOTEBOOKLM_AUTH_STORAGE_B64`). |

---

## 2. Giai đoạn TRƯỚC KHI ĐƯA LÊN MẠNG

### Bước 2.1. Chạy thử giao diện trên máy cá nhân
Mở PowerShell tại `D:\cong-viec\qld19` và chạy:
```powershell
py -m http.server 8000
```
Mở trình duyệt vào `http://localhost:8000` (hoặc thử ngay đường dẫn ngắn `http://localhost:8000/baocao/myphamnam2026/`).

### Bước 2.2. Cập nhật dự án `QLD19_Backend` trên Google Apps Script (`gas/Code.gs`)
> **Lưu ý:** Giữ nguyên **dự án `QLD19_Backend`** bạn đã tạo trước đó (không tạo thêm dự án mới) và dùng **cùng tài khoản Google đang sở hữu thư mục `PARENTFOLDERID` (`1Td7O8BU-UY6B8JRP-nCRJk8UDImP9Y0E`)** của hệ thống báo cáo đang chạy.

1. Mở dự án **`QLD19_Backend`** tại `https://script.google.com/`.
2. Trong **Project Settings**, tích chọn **"Hiển thị tệp kê khai 'appsscript.json'"** → dán nội dung `gas/appsscript.json`.
3. Mở `Code.gs` → thay bằng toàn bộ nội dung mới trong `gas/Code.gs` → bấm **Lưu (Ctrl+S)**.
4. Vào **Project Settings → Script Properties** và kiểm tra/bổ sung đủ các khóa:
   - `ADMIN_PASSWORD` *(Bắt buộc)*: Mật khẩu đăng nhập quản trị (`?admin=1`).
   - `REPORT_PARENT_FOLDER_ID` *(Bắt buộc để đọc đợt báo cáo)*: `1Td7O8BU-UY6B8JRP-nCRJk8UDImP9Y0E`.
   - `GEMINI_API_KEY` *(Khuyên dùng)*: API Key từ Google AI Studio.
   - `GEMINI_MODEL` *(Khuyên dùng)*: **`gemini-3.5-flash-lite`** (hạn mức 500 RPD, 15 RPM; code có sẵn fallback sang `gemini-3-flash-preview`, `gemini-3.8-flash`, `gemini-3.6-flash`).
   - `GITHUB_TOKEN` *(Khuyên dùng)*: Fine-grained PAT trên GitHub cấp quyền **Contents: Read & write** cho repo `quanlyduoc19.github.io` để tự đồng bộ `data.json` và `config.json`.
   - `GAS_API_URL` & `REPORT_APP_URL` *(Khuyên dùng)*: Dán URL `.../exec` của `QLD19_Backend` và URL Hệ thống Báo cáo đang chạy vào đây để `QLD19_Backend` tự đẩy thẳng `config.json` lên GitHub (kể cả khi chưa upload thư mục `.github`).
   - `ARCHIVE_FOLDER_ID` *(Tùy chọn)*: ID thư mục Drive lưu Sơ đồ Google Sheet & bản sao `.xlsx`.
5. Chạy hàm **`setupDatabase`** 1 lần để cập nhật sheet mới (`Settings`, `Structure`) và đồng bộ `config.json` (nếu đã có `GITHUB_TOKEN`).
6. Bấm **Deploy → Manage deployments → biểu tượng cây bút (Edit) → Version: New version → Deploy** (giữ nguyên URL `.../exec` cũ của `QLD19_Backend`).

---

## 3. Cấu hình GitHub Secrets & Đẩy mã nguồn lên GitHub

### Bước 3.1. Khai báo Secrets & Variables trên GitHub
Vào `https://github.com/quanlyduoc19/quanlyduoc19.github.io/settings/secrets/actions`:

**Tab Secrets:**
- `GAS_API_URL`: Dán URL Portal Apps Script vừa triển khai ở Bước 2.2.
- `REPORT_APP_URL`: Dán URL Web App của **hệ thống báo cáo đang chạy** của bạn (link `.../exec` cũ đang dùng để mở `Admin.html`).
- `RCLONE_CONF`: *(Đã có sẵn)* Chấp nhận cả text thuần lẫn base64.
- `NOTEBOOKLM_AUTH_STORAGE_B64`: *(Đã có sẵn)* Chuỗi base64 `storage_state.json`.

**Tab Variables (tùy chọn bổ sung cho `rclone` & `NotebookLM`):**
- `GDRIVE_PUBLIC_PATH`: Đường dẫn thư mục tài liệu công khai trên Drive (VD: `gdrive:QLD_ThaiNguyen_Portal/01_TaiLieu_CongKhai`).
- `NOTEBOOKLM_ID`: ID Notebook trên NotebookLM.
- `AI_SYNC_QUESTIONS`: Danh sách câu hỏi (mỗi dòng 1 câu) để đồng bộ vào `aiKnowledge`.

> Nhờ workflow `deploy-config-and-links.yml`, mỗi khi bạn thay thế/cập nhật bất kỳ file nào (`index.html`, `app.js`, `styles.css`, `data.json`), GitHub Actions sẽ **tự nạp `config.json` từ `GAS_API_URL` & `REPORT_APP_URL`** và **tự sinh lại toàn bộ đường dẫn ngắn** (`/baocao/...`) mà không phải sửa tay code!

### Bước 3.2. Đẩy mã nguồn từ `D:\cong-viec\qld19` lên GitHub
> **Lưu ý quan trọng khi upload qua trình duyệt Web:** Khi kéo-thả thư mục qua trang web GitHub (*Add files via upload*), trình duyệt thường bỏ qua thư mục bắt đầu bằng dấu chấm (`.github/`), làm `config.json` không tự cập nhật từ GitHub Secrets. Bạn có 2 cách khắc phục triệt để:
- **Cách 1 (Nhanh nhất, không cần `.github`):** Mở `https://quanlyduoc19.github.io/?admin=1` → dán URL `QLD19_Backend (.../exec)` trực tiếp vào khung đăng nhập → vào **`Cài đặt giao diện` → bấm `⚡ Đồng bộ config.json lên GitHub`** (hoặc đã khai báo `GITHUB_TOKEN` + `GAS_API_URL` trong `QLD19_Backend` rồi chạy `setupDatabase`).
- **Cách 2 (Chuẩn Git):** Cài Git (`winget install --id Git.Git -e --source winget`) hoặc tạo trực tiếp file `.github/workflows/deploy-config-and-links.yml` bằng nút **Add file → Create new file** trên GitHub để tự động chạy GitHub Actions.

---

## 4. Giai đoạn VẬN HÀNH & SỬ DỤNG HÀNG NGÀY

### 4.1. Tùy chỉnh Tiêu đề, Giao diện & Tab/Danh mục (Admin `?admin=1`)
1. Truy cập `https://quanlyduoc19.github.io/?admin=1` (hoặc bấm **Quản trị** ở chân trang / `Ctrl+Shift+L`).
2. **Đổi tiêu đề, đơn vị, màu sắc, thông báo:** Bấm **`Cài đặt giao diện`** → chỉnh toàn bộ Cơ quan chủ quản (`SỞ Y TẾ TỈNH THÁI NGUYÊN`), Tiêu đề chính (`Nghiệp vụ Dược - Sở Y tế tỉnh Thái Nguyên`), chữ logo, màu chủ đạo, chân trang, dải thông báo đôn đốc → bấm **Lưu cài đặt**.
3. **Thêm/bớt/sắp xếp Tab & Danh mục:** Bấm **`Tab & Danh mục`** → thêm Tab mới, chọn màu & icon, thêm/sửa/ẩn/sắp xếp Danh mục con → bấm **Lưu sơ đồ Tab & Danh mục**. Hệ thống tự cập nhật `data.json` và xuất lưu sơ đồ lên Drive.
4. **Lưu trữ Sơ đồ lên Drive (Google Sheet + bản sao `.xlsx` theo ngày giờ):** Bấm **`Lưu sơ đồ Drive`** bất kỳ lúc nào (hoặc tự động khi sửa cấu trúc) để cập nhật Google Sheet `SoDo_HeThong_QLD_ThaiNguyen` và tạo bản sao `SoDo_HeThong_QLD_yyyy-MM-dd_HHmmss.xlsx` trong thư mục lưu trữ trên Google Drive.

### 4.2. Đăng văn bản mới bằng Gemini theo chuẩn Nghị định 30/2020/NĐ-CP
1. Bấm **`+ Đăng bài (AI NĐ30)`**.
2. Thực hiện **1 trong 3 cách**:
   - Dán **Link** (Google Drive, Google Docs, PDF trực tuyến hoặc link trang web công khai), **hoặc**
   - Dán **Văn bản gốc**, **hoặc**
   - Chọn **tệp PDF/Ảnh** từ máy.
3. Bấm **`Phân tích & điền tự động`**: Gemini tự bóc tách *Loại văn bản, Số ký hiệu, Cơ quan ban hành, Ngày ban hành, Hiệu lực, Trích yếu, Viện dẫn văn bản theo NĐ 30, Đối tượng áp dụng* và **nhận diện luôn Yêu cầu báo cáo (nếu là văn bản đôn đốc)**.
4. Bấm **📎 Tải file lên Drive** (nếu cần đính kèm PDF lên Drive công khai) rồi bấm **Đăng bài**.

### 4.3. Triển khai "Chế độ báo cáo định kỳ + Văn bản đôn đốc" gắn với hệ thống báo cáo đang chạy
1. Khi có đợt báo cáo mới, cán bộ bấm **`Hệ thống BC`** trên thanh Admin (hoặc mở trang Tạo đợt báo cáo hiện tại của bạn) để khởi tạo đợt mới như bình thường.
2. Quay lại Website Admin → bấm **`+ Đợt báo cáo`** → bấm **`🔍 Quét các đợt từ Drive`**:
   - Hệ thống tự liệt kê các đợt mới từ thư mục `1Td7O8BU-UY6B8JRP-nCRJk8UDImP9Y0E` (kèm trạng thái Đang mở/ĐÃ KHÓA, link `reporterUrl`, file văn bản yêu cầu, số đơn vị đã ĐK/hoàn thành).
   - Bấm **`Chọn ghép`** → chọn thêm Công văn đôn đốc / Đối tượng áp dụng / Slug đường dẫn ngắn (VD: `myphamnam2026`) → bấm **Lưu đợt báo cáo**.
3. **Chia sẻ link ngắn gọn cho cơ sở (qua Zalo/Email):**
   - Bấm **`🔗 Link ngắn`** trên thẻ đợt báo cáo để copy link dạng `https://quanlyduoc19.github.io/baocao/myphamnam2026`.
   - Cơ sở bấm vào link sẽ thấy đúng công văn đôn đốc, hướng dẫn 3 bước, nút **`Đăng ký & Nhận biểu mẫu qua Gmail`** (mở thẳng trang đăng ký trên hệ thống báo cáo của bạn) và nút **`Kiểm tra đơn vị đã nộp chưa`**.

---

## 5. Checklist kiểm thử sau khi triển khai

- [ ] Mở `https://quanlyduoc19.github.io` trên máy tính & điện thoại: thấy rõ Tiêu đề **`Nghiệp vụ Dược - Sở Y tế tỉnh Thái Nguyên`**, ranh giới 5 khu vực rõ ràng, chữ các tab hiển thị đầy đủ trên điện thoại không bị cắt chữ.
- [ ] Mở `https://quanlyduoc19.github.io/baocao/myphamnam2026`: mở đúng đợt báo cáo được chia sẻ.
- [ ] Đăng nhập `?admin=1`, bấm **`Quét các đợt từ Drive`**: thấy đúng các đợt báo cáo hiện có trong `1Td7O8BU-UY6B8JRP-nCRJk8UDImP9Y0E`.
- [ ] Bấm **`Lưu sơ đồ Drive`**: kiểm tra trong Drive xuất hiện file Google Sheet `SoDo_HeThong_QLD_ThaiNguyen` và file bản sao `SoDo_HeThong_QLD_YYYY-MM-DD_HHmmss.xlsx`.
- [ ] Thử **`Phân tích & điền tự động`** trong `+ Đăng bài` với 1 link hoặc văn bản công văn để kiểm tra trích xuất NĐ 30.
