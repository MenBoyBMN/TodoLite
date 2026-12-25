# 📓 TodoLite — Sổ Tay Quản Lý Việc Cần Làm & Ghi Chú Siêu Nhẹ Cho Windows

<div align="center">

[![TodoLite 3.0 Poster](Showcase/poster.png)](https://github.com/MenBoyBMN/TodoLite)

[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/MenBoyBMN/TodoLite)
[![Version](https://img.shields.io/badge/Version-v4.0.0-4F8BFF?style=for-the-badge&logo=tag&logoColor=white)](https://github.com/MenBoyBMN/TodoLite/releases)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2.0-FFC131?style=for-the-badge&logo=tauri&logoColor=black)](https://tauri.app/)
[![Rust](https://img.shields.io/badge/Rust-Backend-dea584?style=for-the-badge&logo=rust&logoColor=white)](https://www.rust-lang.org/)
[![SQLite](https://img.shields.io/badge/SQLite-Offline%20Local-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![RAM Usage](https://img.shields.io/badge/RAM-~25MB-10b981?style=for-the-badge&logo=speedtest&logoColor=white)](https://github.com/MenBoyBMN/TodoLite)
[![Size](<https://img.shields.io/badge/Size-~5MB%20(Portable)-3b82f6?style=for-the-badge&logo=files&logoColor=white>)](https://github.com/MenBoyBMN/TodoLite/releases)
[![License](https://img.shields.io/badge/License-MIT-gray?style=for-the-badge)](LICENSE)

<br/>

**TodoLite** là ứng dụng sổ tay việc cần làm (Todo List) và ghi chú nhanh (TakeNote) nhỏ gọn như cuốn sổ bỏ túi trên màn hình máy tính của bạn. Được xây dựng với **Tauri v2 + Rust + SQLite**, TodoLite khắc phục hoàn toàn nhược điểm ngốn hàng trăm MB RAM của các app Electron truyền thống, mang lại trải nghiệm mượt mà tức thì, giao diện phong cách sổ tay ấm áp cùng khả năng **Ghim trên cùng (Always on Top)** cực kỳ tiện lợi khi làm việc đa nhiệm.

[Tải Bản Mới Nhất (v4.0.0)](https://github.com/MenBoyBMN/TodoLite/releases) • [Hình Ảnh Giao Diện](#-hinh-anh-giao-dien-du-an) • [Tính Năng](#-tinh-nang-noi-bat-trong-phien-ban-40) • [Phím Tắt](#️-bang-phim-tat--thao-tac-nhanh) • [Báo Lỗi / Góp Ý](https://github.com/MenBoyBMN/TodoLite/issues)

</div>

---

## 💡 Tại Sao Nên Dùng TodoLite?

- 🪶 **Siêu nhẹ & Tiết kiệm tài nguyên:** File chạy độc lập chỉ ~5MB, tiêu tốn chỉ khoảng **20MB - 30MB RAM** khi hoạt động.
- 🚀 **Portable 100% & Tự cập nhật:** Không cần cài đặt rườm rà, tải về nhấp đúp là chạy ngay; tự động dò bản phát hành mới từ GitHub Releases và xác thực **SHA-256** trước khi cập nhật.
- 📌 **Luôn nổi trên màn hình:** Ghim sổ tay trên mọi cửa sổ làm việc (Word, Excel, Code, Game, Trình duyệt...) để không bao giờ bỏ sót việc.
- 📝 **Giải pháp 5-trong-1 tiện lợi:** Tích hợp gọn gàng trong giao diện **Aura Desktop** (tùy biến màu nhấn Accent): Checklist công việc, Sổ tay ghi chú Rich Text, Đồng hồ Pomodoro, Máy tính bỏ túi và **Lộ Trình Studio** (Flowchart & Timeline).
- 🔒 **An toàn & Riêng tư:** Dữ liệu người dùng lưu trữ 100% cục bộ bằng SQLite (`%APPDATA%/TodoLite/todolite.db`), không telemetry. Kiểm tra cập nhật chỉ đọc GitHub Releases công khai và có thể tắt trong Cài đặt.

---

## 📸 Hình Ảnh Giao Diện Dự Án

<div align="center">

<table border="0" width="100%">
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="Showcase/01-todo-list.png" alt="To-Do List Đa Tab" width="100%" style="border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);" />
      <br />
      <strong>📋 1. CheckList — Quản Lý Việc Cần Làm (<code>Alt + 1</code>)</strong>
      <p><em>4 tab dự án độc lập, gắn 4 mức ưu tiên (HIGH/MED/LOW), cảnh báo hạn chót Deadline trực quan và kéo thả sắp xếp việc.</em></p>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="Showcase/02-takenote.png" alt="TakeNote Soạn Thảo Ghi Chú" width="100%" style="border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);" />
      <br />
      <strong>📝 2. TakeNote — Sổ Tay Ghi Chú Rich Text (<code>Alt + 2</code>)</strong>
      <p><em>Bộ soạn thảo tiếng Việt mượt mà, tô màu Highlight dạ quang, đếm từ/ký tự real-time và xuất file Markdown (.md) chuẩn.</em></p>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="Showcase/03-pomodoro-focus.png" alt="Đồng Hồ Pomodoro" width="100%" style="border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);" />
      <br />
      <strong>⏱️ 3. Focus Session — Đồng Hồ Pomodoro (<code>Alt + 3</code>)</strong>
      <p><em>Chu kỳ làm việc - nghỉ ngơi thông minh, gắn task mục tiêu từ Checklist và 3 âm thanh nền thư giãn (mưa rơi, sóng biển, đồng hồ).</em></p>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="Showcase/04-pocket-calculator.png" alt="Máy Tính Bỏ Túi" width="100%" style="border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);" />
      <br />
      <strong>🧮 4. Pocket Calculator — Máy Tính Tiện Ích (<code>Alt + 4</code>)</strong>
      <p><em>Màn hình LCD 2 dòng, hỗ trợ phím số Numpad, tính nhanh +10% VAT / giảm giá, 1 chạm dán kết quả vào Todo hoặc Ghi chú.</em></p>
    </td>
  </tr>
</table>

</div>

---

## ✨ Tính Năng Nổi Bật Trong Phiên Bản 4.0

| Tính năng                                                       | Chi tiết                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| :-------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 📋 **CheckList — Quản Lý Công Việc Chuyên Nghiệp**              | Hệ thống tối đa 4 tab công việc độc lập. Checkbox hoạt họa mượt mà, gán mức độ ưu tiên theo màu sắc (🔴 Cao, 🟡 Trung bình, 🔵 Thấp), giới hạn tối đa 200 ký tự có bộ đếm realtime, đặt hạn chót (Due Date) với gợi ý nhanh và cảnh báo trực quan ("Hôm nay", "Quá hạn!"). Kéo thả (⠿) sắp xếp thứ tự trực quan.                                                                                                                               |
| 📝 **TakeNote — Soạn Thảo Ghi Chú Phong Phú**                   | Hệ thống Tab của TakeNote hoạt động hoàn toàn độc lập với Checklist (tối đa 4 tab). Hỗ trợ tiếng Việt mượt mà (Telex/VNI), định dạng chữ (Đậm, Nghiêng, Gạch chân, Gạch ngang, Tiêu đề H1-H3, Cỡ chữ), Bảng màu chữ & Tô Highlight dạ quang pastel, Chèn Emoji biểu cảm, Danh sách chấm/số, Thước kẻ phân cách, và Tự động lưu (Auto-save) sau 0.3s kèm bộ đếm từ/ký tự. Hỗ trợ xuất file Markdown (`.md`) hoặc Text (`.txt`) chuẩn UTF-8 BOM. |
| ⏱️ **Focus Session — Phiên Làm Việc Tập Trung (Pomodoro)**      | Chu kỳ làm việc - nghỉ ngơi thông minh (25p, 45p, 50p tập trung xen kẽ 5p, 10p, 15p nghỉ giải lao). Đồng hồ đếm ngược SVG hiển thị trực quan, chuông báo âm thanh nhẹ nhàng khi chuyển hiệp. Tích hợp chọn task từ Checklist để tập trung và tích hoàn thành ngay trên màn hình. Kèm 3 âm thanh nền thư giãn: Mưa rơi, Sóng biển, Đồng hồ tích tắc.                                                                                            |
| 🧮 **Pocket Calculator — Máy Tính Bỏ Túi & Tiện Ích**           | Màn hình LCD 2 dòng hiển thị cả biểu thức và kết quả có phân cách hàng nghìn rõ ràng. Hỗ trợ gõ trực tiếp từ bàn phím số (Numpad). Tính nhanh % Thuế (+8%, +10% VAT) và Giảm giá (-10%, -20%). 1 chạm sao chép kết quả, tạo ngay task việc cần làm hoặc chèn thẳng kết quả vào trang ghi chú kèm lịch sử tính toán gần nhất.                                                                                                                   |
| 🗺️ **Lộ Trình Studio (Flowchart & Timeline)**                   | Xem nhanh lộ trình trong cửa sổ chính và mở **Lộ Trình Studio** rộng rãi để vẽ sơ đồ khối (đường cong Bezier, kéo chấm nối dây) hoặc Timeline theo ngày. Tự ẩn app nhỏ xuống Tray khi mở Studio và tự hiện lại khi đóng. Hỗ trợ xuất/nạp JSON, Markdown, `.drawio`, PNG và đồng bộ qua thư mục Google Drive for Desktop. |
| 🔄 **Tự Động Cập Nhật (Auto-Update + SHA-256)**                 | Tự dò bản phát hành chính thức từ GitHub Releases sau 5 giây khi mở app & mỗi 6 giờ (dùng `ETag`), hiển thị banner + Release Notes, **bắt buộc xác thực SHA-256** từ `SHA256SUMS.txt` trước khi hoán đổi file `TodoLite.exe` và tự khởi động lại. Có thể tắt trong **Cài đặt → Cập nhật**. |
| 🎨 **Giao Diện Aura Desktop & Tùy Biến Màu Nhấn**               | Bộ icon Duotone SVG thiết kế riêng, font `Be Vietnam Pro` + `IBM Plex Mono`, chọn 6 màu nhấn (Accent) hoặc mã hex tùy chỉnh đồng bộ cả 2 cửa sổ; chế độ **Glass** (tích hợp mờ nền kính) và **Minimal** (phẳng đặc). |
| ⚙️ **Cài Đặt Hệ Thống & Sao Lưu Toàn Diện (Settings & Backup)** | Bật/tắt khởi động cùng Windows, thu nhỏ xuống khay hệ thống khi đóng [X], xác nhận khi xóa tab / xóa task. **Sao lưu nguyên vẹn toàn bộ dữ liệu** (Tasks, Notes, Roadmaps, Settings) ra file JSON và khôi phục đồng bộ trực tiếp vào cơ sở dữ liệu SQLite; khôi phục cài đặt gốc an toàn (Reset Database). |
| 🌐 **Phím Tắt Toàn Cục (Global Hotkey)**                        | Nhấn tổ hợp phím `Ctrl + Alt + T` ở bất kỳ ứng dụng nào trên Windows để ẩn/hiện nhanh TodoLite mà không cần dùng chuột.                                                                                                                                                                                                                                                                                                                        |
| 🔍 **Tìm Kiếm Kép Thông Minh (Dual Search)**                    | Bấm `Ctrl + F` hoặc icon kính lúp: Ở chế độ **Checklist**, tìm kiếm việc cần làm xuyên suốt các tab kèm nhóm chuyên mục rõ ràng; Ở chế độ **TakeNote**, kích hoạt thanh tìm kiếm trong văn bản (Find in Document) có đếm số kết quả và phím tắt chuyển kết quả Tiếp (`Enter`) / Trước (`Shift+Enter`).                                                                                                                                         |
| 🪟 **Chế Độ Giao Diện Kép (Glass & Minimal)**                   | Tùy chọn chuyển đổi 1 chạm giữa **Kính Mờ xuyên thấu (Glassmorphism)** lung linh và **Tối Giản (Minimalist)** thanh lịch.                                                                                                                                                                                                                                                                                                                      |
| 📌 **Always on Top (Ghim Nổi Bật)**                             | Nút ghim với hiệu ứng phát sáng đỏ khi kích hoạt, giữ cửa sổ sổ tay luôn nổi trên mọi ứng dụng khác.                                                                                                                                                                                                                                                                                                                                           |
| 🌓 **Giao Diện Sáng / Tối Linh Hoạt**                           | Họa tiết giấy kẻ ngang ấm áp. Hỗ trợ chuyển đổi nhanh giữa **Chế độ Sáng (Warm Paper)** và **Chế độ Tối (Obsidian Dark)** với màu sắc dịu mắt.                                                                                                                                                                                                                                                                                                 |
| 🔔 **Khay Hệ Thống (System Tray)**                              | Thu gọn xuống khay hệ thống khi đóng/thu nhỏ cửa sổ. Nhấp vào icon khay để ẩn/hiện nhanh. Menu chuột phải hỗ trợ Ghim/Bỏ ghim, Mở cài đặt và Thoát hoàn toàn.                                                                                                                                                                                                                                                                                  |
| 🛡️ **Đơn Phiên Bản (Single Instance)**                          | Ngăn chặn mở trùng lặp nhiều cửa sổ ứng dụng cùng lúc. Tự động focus và đưa cửa sổ hiện tại lên trên nếu bấm chạy lại.                                                                                                                                                                                                                                                                                                                         |

---

## ⚡ Hướng Dẫn Tải & Sử Dụng Ngay (End-User)

### Cách 1: Sử dụng trực tiếp file Portable (.exe)

1. Tải file **`TodoLite.exe`** mới nhất tại mục [Releases](https://github.com/MenBoyBMN/TodoLite/releases) (hoặc lấy trực tiếp ở thư mục gốc của repository).
2. Nhấp đúp vào file `TodoLite.exe` để mở ứng dụng.
3. **Không cần cài đặt gì thêm**, ứng dụng đã tích hợp sẵn mọi thứ!

### Cách 2: Xem và Dùng ngay trên Trình duyệt (Không cần cài môi trường Rust)

Nếu muốn dùng thử giao diện trên trình duyệt:

```powershell
npm run dev
# Mở http://localhost:5173 trên trình duyệt
```

---

## ⌨️ Bảng Phím Tắt & Thao Tác Nhanh

| Phím tắt / Thao tác                      | Chức năng                                                                    | Phạm vi                         |
| :--------------------------------------- | :--------------------------------------------------------------------------- | :------------------------------ |
| **`Ctrl + Alt + T`**                     | Ẩn / Hiện nhanh cửa sổ TodoLite                                              | Toàn cục Windows (Mọi ứng dụng) |
| **`Ctrl + ,`**                           | Mở bảng Cài đặt hệ thống & Sao lưu (Settings)                                | Cửa sổ TodoLite                 |
| **`Alt + 1`**                            | Chuyển sang chế độ **CheckList** (Việc cần làm)                              | Cửa sổ TodoLite                 |
| **`Alt + 2`**                            | Chuyển sang chế độ **TakeNote** (Sổ tay ghi chú)                             | Cửa sổ TodoLite                 |
| **`Alt + 3`**                            | Chuyển sang chế độ **Focus Session** (Phiên tập trung Pomodoro)              | Cửa sổ TodoLite                 |
| **`Alt + 4`**                            | Chuyển sang chế độ **Pocket Calculator** (Máy tính bỏ túi)                   | Cửa sổ TodoLite                 |
| **`Ctrl + F`**                           | Mở thanh tìm kiếm (xuyên tab ở Checklist, hoặc tìm trong văn bản ở TakeNote) | Cửa sổ TodoLite                 |
| **`Ctrl + B` / `Ctrl + I` / `Ctrl + U`** | Định dạng nhanh In đậm / In nghiêng / Gạch chân                              | Chế độ TakeNote                 |
| **`Enter` / `Shift + Enter`**            | Tìm đến kết quả tiếp theo / trước đó                                         | Find bar ở TakeNote             |
| **Nút `Glass` / `Minimal`**              | Chuyển đổi phong cách Kính mờ (Glassmorphism) và Tối giản (Minimalist)       | Thanh tiêu đề                   |
| **Nút Đinh ghim (📌)**                   | Bật/Tắt chế độ luôn hiển thị trên cùng (Always on Top)                       | Thanh tiêu đề                   |
| **Nhấp đúp chuột vào tên Tab**           | Đổi tên danh mục tab theo ý bạn                                              | Thanh tab                       |
| **Nhấp đúp chuột vào nội dung Task**     | Chỉnh sửa trực tiếp nội dung công việc inline                                | Danh sách Checklist             |
| **Kéo thả nút `⠿`**                      | Sắp xếp lại thứ tự công việc                                                 | Danh sách Checklist             |
| **Click icon ở Khay hệ thống**           | Ẩn hoặc Hiện nhanh sổ tay TodoLite                                           | Khay hệ thống (Tray)            |
| **Chuột phải icon Khay hệ thống**        | Menu nhanh: Hiện/Ẩn, Ghim trên cùng, Cài đặt, Thoát                          | Khay hệ thống (Tray)            |

---

## 🛠️ Dành Cho Lập Trình Viên (Build From Source)

Để tự biên dịch ra file **`TodoLite.exe`** mới nhất từ mã nguồn:

### 1. Yêu cầu môi trường

- [Node.js](https://nodejs.org/) (phiên bản 18+ khuyến nghị).
- **C++ Build Tools**: Đã cài Visual Studio với workload _"Desktop development with C++"_.
- **Rust & Cargo**: Bắt buộc để biên dịch ứng dụng Tauri ra file `.exe`.

> 💡 **Cách cài đặt Rust nhanh trên Windows:**
> Mở PowerShell và chạy lệnh tự động:
>
> ```powershell
> winget install --id Rustlang.Rustup -e --accept-package-agreements --accept-source-agreements
> ```
>
> Hoặc tải công cụ cài đặt chính thức tại: [https://rustup.rs/](https://rustup.rs/) (tải file `rustup-init.exe` và nhấn phím **1** rồi **Enter** để cài).

### 2. Các bước cài đặt & Khởi chạy

```powershell
# 1. Cài đặt các thư viện Node cần thiết (chỉ cần chạy lần đầu)
npm install

# 2. Chạy ở chế độ phát triển (Hot-reload Frontend + Rust Backend)
npm run dev
```

### 3. Đóng gói file `.exe` (Production Build)

Khi đã sẵn sàng, chạy lệnh sau để đóng gói:

```powershell
npm run build
```

Sau khi quá trình biên dịch hoàn tất, hệ thống sẽ **tự động copy file `TodoLite.exe` hoàn chỉnh ra ngay thư mục gốc** của dự án:

```
TodoLite/
├── TodoLite.exe           <-- File thực thi sẵn sàng sử dụng ở đây!
├── src/
├── src-tauri/
...
```

---

## 💾 Lưu Trữ Dữ Liệu (Database Storage)

Dữ liệu ghi chú của bạn được lưu hoàn toàn cục bộ trên máy tại đường dẫn:

```
%APPDATA%\TodoLite\todolite.db
```

_(Bạn có thể nhấn `Win + R` và dán `%APPDATA%\TodoLite` để xem file cơ sở dữ liệu SQLite hoặc sao lưu khi chuyển máy)._

---

## 🤝 Đóng Góp (Contributing)

Mọi đóng góp nhằm cải thiện TodoLite đều được hoan nghênh!

1. Fork dự án: [https://github.com/MenBoyBMN/TodoLite](https://github.com/MenBoyBMN/TodoLite)
2. Tạo branch tính năng (`git checkout -b feature/AmazingFeature`)
3. Commit các thay đổi (`git commit -m 'Add some AmazingFeature'`)
4. Push lên branch (`git push origin feature/AmazingFeature`)
5. Mở một Pull Request

---

## 🔐 Ký Số Mã Nguồn (Code Signing)

Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).  
Xem chi tiết chính sách ký số tại [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md).

---

## 📄 Giấy Phép (License)

Dự án được phân phối dưới giấy phép **MIT License**. Xem file `LICENSE` để biết thêm chi tiết.

**CreBy:** [BMN2910](https://github.com/MenBoyBMN)
