# Hướng dẫn chi tiết triển khai & vận hành Cổng Quản lý Dược · Mỹ phẩm · Báo cáo

Tài liệu này hướng dẫn đầy đủ **trước – trong – sau** khi đưa hệ thống lên `https://quanlyduoc19.github.io`, kết hợp **GitHub Pages + Google Apps Script + Google Sheets/Drive + Gemini API** cùng với 2 secret bạn đã chuẩn bị sẵn (`RCLONE_CONF`, `NOTEBOOKLM_AUTH_STORAGE_B64`).

---

## 1. Cấu trúc bộ mã nguồn trong thư mục `D:\cong-viec\qld19`

| Tệp / Thư mục | Vai trò |
| :--- | :--- |
| `index.html`, `styles.css`, `app.js` | Giao diện web công khai + cổng nộp báo cáo + tra cứu biên nhận + trợ lý AI + CMS quản trị (`?admin=1`). |
| `data.json` | Dữ liệu tĩnh (`items`, `reportPeriods`, `aiKnowledge`) giúp trang tải tức thì dưới 0,3 giây. |
| `gas/Code.gs` | Mã nguồn Google Apps Script (CSDL Google Sheets, lưu file Drive, cấp mã biên nhận, đối soát, nhắc hạn email, gọi Gemini API, đồng bộ ngược `data.json` lên GitHub). |
| `scripts/sync_drive_index.py` | Quét thư mục `./docs` sau khi `rclone` tải từ Drive, tạo `./docs/manifest.json` và tự gắn link tải về vào `data.json`. |
| `scripts/sync_notebooklm.py` | Dùng `NOTEBOOKLM_AUTH_STORAGE_B64` hỏi tổng hợp tri thức từ NotebookLM để làm giàu `aiKnowledge` trong `data.json`. |
| `.github/workflows/sync-drive-and-notebooklm.yml` | GitHub Actions tự động hóa `rclone` + `NotebookLM` và đẩy thay đổi vào nhánh `main`. |

---

## 2. Giai đoạn TRƯỚC KHI ĐƯA LÊN MẠNG (Chuẩn bị & Kiểm thử cục bộ)

### Bước 2.1. Chạy thử giao diện trên máy cá nhân
Trình duyệt chặn lệnh `fetch('./data.json')` nếu mở trực tiếp bằng đường dẫn `file://`. Trên máy hiện đã cài sẵn Python 3, hãy mở PowerShell tại `D:\cong-viec\qld19` và chạy:

```powershell
py -m http.server 8000
```

Sau đó mở trình duyệt vào địa chỉ `http://localhost:8000` để kiểm tra giao diện, bộ lọc đối tượng, tab Báo cáo và tra cứu mẫu.

### Bước 2.2. Chuẩn bị Google Sheets, Google Drive & Triển khai `gas/Code.gs`
1. Truy cập `https://script.google.com/` → **Dự án mới (New project)** → đặt tên (ví dụ: `QLD19_Backend`).
2. Xóa toàn bộ nội dung mặc định trong `Code.gs`, copy toàn bộ nội dung tệp `gas/Code.gs` dán vào và bấm **Lưu (Ctrl+S)**.
3. Chọn hàm **`setupDatabase`** trên thanh công cụ → bấm **Chạy (Run)** → cấp quyền Google Sheets, Google Drive và Gmail cho tài khoản Google của cơ quan quản lý.
   - Hàm này tự tạo file Google Sheets `CSDL_QuanLyDuoc_MyPham` (gồm 6 sheet: `Posts`, `ReportPeriods`, `Entities`, `Submissions`, `AIKnowledge`, `AuditLogs`) và thư mục Drive `QLD_MyPham_Portal` gồm 2 thư mục con:
     - `01_TaiLieu_CongKhai` (chứa biểu mẫu, văn bản công khai)
     - `02_BaoCao_CoSo_Nop` (lưu riêng tư toàn bộ báo cáo các cơ sở gửi lên)
   - Mở xem **Nhật ký thực thi (Execution log)** để lấy **Spreadsheet ID** vừa tạo, vào Google Drive mở file Sheet đó để nhập danh bạ cơ sở vào sheet **`Entities`**.
4. Vào **Cài đặt dự án (Project Settings)** → mục **Thuộc tính tập lệnh (Script Properties)** → thêm các khóa sau:
   - `ADMIN_PASSWORD` *(Bắt buộc)*: Mật khẩu đăng nhập trang quản trị (đặt mật khẩu mạnh).
   - `GEMINI_API_KEY` *(Khuyên dùng)*: Tạo miễn phí/trả phí tại `https://aistudio.google.com/apikey` để bật Trợ lý AI hỏi đáp & tự động điền form văn bản.
   - `GEMINI_MODEL` *(Tùy chọn)*: Mặc định `gemini-2.5-flash`.
   - `GITHUB_TOKEN` *(Khuyên dùng)*: Tạo Fine-grained Personal Access Token trên GitHub (chỉ cấp quyền **Contents: Read & write** cho đúng repo `quanlyduoc19.github.io`) để mỗi khi Admin đăng/sửa bài, Apps Script tự cập nhật thẳng tệp `data.json` trên GitHub.
5. Bấm **Triển khai (Deploy)** → **Tùy chọn triển khai mới (New deployment)** → chọn loại **Ứng dụng web (Web app)**:
   - **Execute as (Thực thi dưới dạng):** `Me` (tài khoản của bạn — bắt buộc để ghi Drive/Sheets dù người nộp không đăng nhập Google).
   - **Who has access (Ai có quyền truy cập):** `Anyone` (Bất kỳ ai).
6. Copy đường dẫn Web App có đuôi `.../exec`.

> **Lưu ý quan trọng khi cập nhật `Code.gs` về sau:** Mỗi lần sửa `Code.gs`, phải chọn **Deploy → Manage deployments → biểu tượng cây bút (Edit) → Version: New version → Deploy** thì thay đổi mới có hiệu lực trên URL `.../exec`.

### Bước 2.3. Gắn `API_URL` vào `app.js`
Mở tệp `app.js`, dán đường dẫn `.../exec` vừa copy vào dòng `API_URL`:

```javascript
const SITE_CONFIG = {
  DATA_URL: './data.json',
  API_URL: 'https://script.google.com/macros/s/MA_CUA_BAN/exec',
  SHOW_FOOTER_LOGIN: true,
  MAX_UPLOAD_MB: 12
};
```

### Bước 2.4. Bật Trigger nhắc hạn báo cáo tự động (tùy chọn)
Trong Apps Script Editor → biểu tượng đồng hồ **Triggers (Trình kích hoạt)** → **Add Trigger**:
- Function: `dailyDeadlineReminderTrigger`
- Event source: `Time-driven` → `Day timer` → `8am to 9am`.
Hệ thống sẽ tự động kiểm tra trước hạn 3 ngày và 1 ngày, gửi email nhắc các cơ sở trong sheet `Entities` chưa nộp báo cáo.

---

## 3. Đẩy mã nguồn lên GitHub (`quanlyduoc19/quanlyduoc19.github.io`)

Hiện máy Windows chưa cài `git`, bạn có **1 trong 2 cách**:

### Cách A: Cài Git cho Windows (Khuyên dùng để cập nhật nhanh về sau)
Chạy lệnh sau trong PowerShell:
```powershell
winget install --id Git.Git -e --source winget
```
Sau đó khởi tạo & đẩy từ `D:\cong-viec\qld19` (hoặc dùng **GitHub Desktop** cho trực quan).

### Cách B: Tải trực tiếp qua giao diện Web GitHub
1. Truy cập `https://github.com/quanlyduoc19/quanlyduoc19.github.io`.
2. Chọn **Add file → Upload files**.
3. Kéo thả toàn bộ các tệp trong `D:\cong-viec\qld19` (`index.html`, `styles.css`, `app.js`, `data.json`, `HUONG_DAN_TRIEN_KHAI.md`, thư mục `gas/`, `scripts/`, `.github/`) vào trang upload và bấm **Commit changes**.
   - *Lưu ý:* Khi upload qua web, hãy đảm bảo thư mục `.github/workflows/sync-drive-and-notebooklm.yml` giữ đúng đường dẫn thư mục; nếu trình duyệt ẩn thư mục dấu chấm `.github`, bạn có thể tạo file mới trực tiếp trên GitHub với tên `.github/workflows/sync-drive-and-notebooklm.yml` rồi dán nội dung vào.

---

## 4. Cấu hình tích hợp sẵn `RCLONE_CONF` & `NOTEBOOKLM_AUTH_STORAGE_B64`

Bạn đã có sẵn 2 secret trên GitHub. Để workflow `.github/workflows/sync-drive-and-notebooklm.yml` hoạt động trơn tru mà không lỗi:

### Bước 4.1. Kiểm tra Secrets & Thêm Variables trên GitHub
Vào Repo `quanlyduoc19.github.io` → **Settings → Secrets and variables → Actions**:

1. **Tab Secrets (kiểm tra đã có):**
   - `RCLONE_CONF`: Chấp nhận cả 2 định dạng (văn bản thuần `[ten_remote] ...` hoặc chuỗi đã mã hóa base64 — workflow tự nhận diện).
   - `NOTEBOOKLM_AUTH_STORAGE_B64`: Chuỗi base64 của tệp `storage_state.json`.
2. **Tab Variables (tạo mới tùy nhu cầu):**
   - `GDRIVE_PUBLIC_PATH`: Đường dẫn rclone tới thư mục tài liệu công khai trên Drive. Ví dụ nếu trong `RCLONE_CONF` tên remote là `gdrive` thì đặt:
     `gdrive:QLD_MyPham_Portal/01_TaiLieu_CongKhai`
   - `NOTEBOOKLM_ID`: ID của Notebook trên NotebookLM chứa bộ tài liệu Luật Dược, Nghị định, Thông tư, Mỹ phẩm của bạn (chuỗi ID nằm trên URL `https://notebooklm.google.com/notebook/<NOTEBOOKLM_ID>`).
   - `AI_SYNC_QUESTIONS` *(Tùy chọn)*: Danh sách câu hỏi (mỗi dòng 1 câu hoặc JSON) để workflow tự hỏi NotebookLM và ghi kết quả vào mục `aiKnowledge` trong `data.json`.

### Bước 4.2. Chạy thử Workflow
Vào tab **Actions** trên GitHub → chọn **`Sync Google Drive & NotebookLM to Portal`** → bấm **Run workflow**:
- Tích `sync_drive` để kéo toàn bộ PDF/Excel/Word từ `01_TaiLieu_CongKhai` trên Drive về `./docs/`, tự sinh link tải về trong `data.json` mục **Biểu mẫu & Cổng nộp trực tuyến (`bc_03`)** và **Quyết định & Sổ tay (`vb_03`)**.
- Tích `sync_notebooklm` khi muốn cập nhật tri thức hỏi đáp từ NotebookLM vào `data.json`.

> **Khuyến nghị tối ưu giữa NotebookLM và Gemini API:**
> - Cookie đăng nhập trong `NOTEBOOKLM_AUTH_STORAGE_B64` sẽ hết hạn theo chu kỳ bảo mật của Google. Vì vậy hãy dùng NotebookLM cho việc **tổng hợp tri thức định kỳ hoặc thủ công** qua GitHub Actions (`aiKnowledge` lưu tĩnh vào `data.json`).
> - Tính năng **Hỏi đáp AI thời gian thực** cho cơ sở và **Tự động điền form văn bản** cho cán bộ trên web nên chạy qua **`GEMINI_API_KEY` trong `gas/Code.gs`** vì API Key ổn định 24/7, không hết hạn cookie và hỗ trợ JSON Schema chuẩn xác.

---

## 5. Giai đoạn SAU KHI ĐƯA VÀO VẬN HÀNH

### 5.1. Hướng dẫn cho Cán bộ Quản lý nhà nước
1. **Đăng nhập:** Truy cập `https://quanlyduoc19.github.io/?admin=1` (hoặc bấm `Quản trị` ở chân trang / `Ctrl+Shift+L`) → nhập `ADMIN_PASSWORD`.
2. **Đăng văn bản / thông báo thu hồi mới nhanh bằng AI:**
   - Bấm **`+ Đăng bài`** → dán nội dung trích yếu công văn/thông báo vào ô **"Trợ lý Gemini điền tự động"** → bấm **Phân tích & điền form**.
   - Kiểm tra lại số hiệu, mốc hiệu lực, gắn nhóm **Đối tượng áp dụng** (Nhà thuốc, Bán buôn, CSKBCB, Mỹ phẩm).
   - Bấm **📎 Tải file lên Drive** để upload trực tiếp PDF/Word lên Drive công khai và gắn nút tải vào bài, rồi bấm **Đăng bài**.
3. **Mở kỳ báo cáo mới:** Bấm **`+ Kỳ báo cáo`** → nhập tên kỳ, hạn nộp, đối tượng phải nộp và link biểu mẫu chuẩn.
4. **Đối soát & nhắc hạn:** Bấm **`Đối soát báo cáo`** để:
   - Xem danh sách cơ sở đã nộp, mở file đính kèm (chỉ tài khoản Google của cơ quan quản lý mới xem được).
   - Chuyển trạng thái **`Đã duyệt`** hoặc **`Yêu cầu bổ sung`** (hệ thống tự gửi email thông báo lý do cho cơ sở).
   - Xem danh sách cơ sở trong `Entities` chưa nộp và bấm **`Gửi email nhắc hạn chưa nộp`**.

### 5.2. Hướng dẫn cho Cơ sở Dược & Mỹ phẩm
1. **Lọc đúng việc cần làm:** Chọn đúng loại hình của mình ở thanh **Đối tượng** trên cùng (ví dụ: `Nhà thuốc / Quầy thuốc` hoặc `Cơ sở Mỹ phẩm`).
2. **Nộp báo cáo:** Vào tab **Báo cáo** → chọn đúng kỳ báo cáo (có đếm ngược số ngày còn lại) → tải biểu mẫu (nếu có) → bấm **`Nộp báo cáo`** → nhập Mã cơ sở, tên cơ sở, đính kèm file Excel/PDF/Ảnh ký đóng dấu (≤ 12 MB) → bấm **Gửi báo cáo**.
3. **Lưu & tra cứu biên nhận:** Ghi lại mã **`QLD-YYYYMMDD-XXXX`** (hoặc kiểm tra email xác nhận). Khi cần đối chiếu hậu kiểm, bấm **`Tra cứu biên nhận`** dưới chân trang hoặc trong tab Báo cáo.

---

## 6. Checklist kiểm thử & Xử lý sự cố thường gặp

- [ ] Mở `https://quanlyduoc19.github.io` tải được đầy đủ 4 tab, không báo lỗi `DATA_URL`.
- [ ] Gửi yêu cầu `?action=ping` tới URL `API_URL` của Apps Script trả về `{"ok":true,"status":"ready"}`.
- [ ] Đăng nhập `?admin=1` thành công, badge hiển thị đúng các tích hợp đã bật (`Drive/Sheets`, `Auto-Sync GitHub`, `Gemini AI`).
- [ ] Thử nộp 1 báo cáo mẫu từ tab Báo cáo → kiểm tra thư mục `02_BaoCao_CoSo_Nop` trên Drive có file, sheet `Submissions` có dòng mới, và tra cứu lại được bằng Mã biên nhận (nhưng người ngoài không thấy link Drive).

**Lỗi thường gặp & cách xử lý:**
1. **`Chưa cấu hình ADMIN_PASSWORD` / `UNAUTHORIZED`:** Chưa thêm `ADMIN_PASSWORD` trong *Project Settings → Script Properties* của Apps Script, hoặc token phiên 6 giờ đã hết hạn (đăng xuất rồi đăng nhập lại).
2. **Lỗi khi upload file > 12–15 MB:** Giới hạn payload POST của Google Apps Script khoảng ~50 MB nhưng Base64 làm tăng ~33% kích thước. Khuyến nghị nén file PDF hoặc tách phụ lục lớn.
3. **Admin lưu bài xong nhưng web chưa hiện ngay cho người khác:** Kiểm tra lại `GITHUB_TOKEN` trong Script Properties (token hết hạn hoặc thiếu quyền `Contents: Read and write`), hoặc tạm đổi `DATA_URL` trong `app.js` thành `https://script.google.com/macros/s/MA_CUA_BAN/exec?action=data` để đọc trực tiếp từ Google Sheets.
4. **NotebookLM workflow báo lỗi xác thực:** Cookie trong `NOTEBOOKLM_AUTH_STORAGE_B64` đã hết hạn; cần xuất lại `storage_state.json`, mã hóa base64 và cập nhật lại vào GitHub Secret `NOTEBOOKLM_AUTH_STORAGE_B64`.
