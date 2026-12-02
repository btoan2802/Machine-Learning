# 🗡️ Chỉ Gian Vạn Kiếm

Ứng dụng mô phỏng **kiếm trận 3D thời gian thực** điều khiển bằng cử chỉ tay (MediaPipe Hands) kết hợp đồ họa WebGL (Three.js + React Three Fiber + Custom GLSL Shader). Chạy hoàn toàn cục bộ trên máy tính, hỗ trợ cả **điều khiển bằng camera cử chỉ tay** và **điều khiển bằng chuột**.

---

## ✨ Tính năng nổi bật

- **Thanh Trúc Phong Vân Kiếm**: Tạo hình kiếm thống nhất với lưỡi kiếm xanh ngọc bích phát sáng (*Emerald / Jade Green*), hộ thủ và chuôi kiếm ánh vàng kim ấm (*Gold / Amber*), kết hợp hiệu ứng Bloom sắc nét.
- **4 thế tay kiếm thuật chuẩn xác**: Nhận diện cử chỉ tay thời gian thực qua MediaPipe Hands (chạy hoàn toàn offline với mô hình lưu sẵn trong `public/models/`), tối ưu nhẹ để đạt 60fps ổn định.
- **Vòng pháp trận ma thuật (Custom GLSL Shader)**: Hiệu ứng pháp trận ánh sáng vàng kim nhiều tầng xoay ngược chiều nhau, tự động xuất hiện mượt mà khi kích hoạt thế tay 🤟.
- **Chuyển động vật lý mượt mà**: Kết hợp Boids/Flow Swarm cho kiếm chỉ tự do và Exponential Lerp độc lập FPS cho các trận hình cố định, giúp đàn kiếm gom trận chỉ trong 1–2 giây.
- **Chế độ chuột dự phòng**: Tự động chuyển sang điều khiển bằng chuột khi không phát hiện bàn tay trước camera.
- **Tùy chỉnh trực tiếp**: Nhấn phím `Tab` để mở bảng cấu hình số lượng phi kiếm, tốc độ bay và lực chuyển hướng.
- **Chạy 1 chạm trên Windows**: Hỗ trợ sẵn `setup.bat` (cài môi trường tự động) và `run.bat` (mở ngay `localhost` trên trình duyệt).

---

## 🖐️ 4 Thế tay & Kiếm trận

| Thế tay | Tên kiếm trận | Mô tả hiệu ứng |
|---|---|---|
| ✌️ **Kiếm chỉ 2 ngón** *(Trỏ + giữa duỗi, áp út + út gập)* | **Thanh Phong Kiếm Chỉ** | Đàn kiếm bay lượn tơi xốp thành dải uốn lượn mềm mại đuổi theo vị trí tay khắp màn hình (Boids / Flow Swarm). |
| 🖐️ **Xòe 5 ngón** *(Mở rộng bàn tay)* | **Vạn Kiếm Quy Hoa** | Đàn kiếm bung tỏa thành đĩa hoa hướng tâm tròn đều đối xứng đối diện camera, tâm rỗng nhẹ, trong xanh ngọc – ngoài ánh vàng kim, xoay chậm. |
| ✊ **Nắm đấm** *(Cả 4 ngón cuộn gập)* | **Hỗn Nguyên Kiếm Cầu** | Thu gọn nhanh thành quả cầu xoắn ốc rỗng tròn đều, các thanh kiếm xếp tiếp tuyến ôm sát bề mặt cầu và quay tròn. |
| 🤟 **Thế tay Spider-Man** *(Cái + trỏ + út duỗi, giữa + áp út gập)* | **Thông Thiên Kiếm Trận** | Toàn bộ đàn kiếm bung rộng 3D khắp màn hình, dựng thẳng đứng 90° bay vút liên tục lên trời, đồng thời kích hoạt **Vòng Pháp Trận** vàng kim trên cao. |

---

## 🚀 Hướng dẫn chạy nhanh (Windows)

### Cách 1: Chạy 1 chạm bằng file `.bat` (Khuyên dùng)

1. **Lần đầu tiên** (cần kết nối mạng Internet):
   - Nhấp đúp vào **`setup.bat`** để tự động kiểm tra/cài đặt Node.js LTS và tải các thư viện cần thiết.
2. **Mỗi lần sử dụng**:
   - Nhấp đúp vào **`run.bat`** → Ứng dụng sẽ tự khởi động server và mở ngay trình duyệt tại `http://localhost:5173`.
   - *(Nếu bạn quên chạy `setup.bat`, `run.bat` cũng sẽ tự động gọi `setup.bat` giúp bạn).*
3. Khi trình duyệt hỏi quyền truy cập **Camera**, hãy chọn **Cho phép (Allow)**.

### Cách 2: Chạy bằng dòng lệnh (Developer)

Yêu cầu **Node.js `>= 20.19` hoặc `>= 22.12` (LTS)**.

```bash
# Cài đặt thư viện
npm install

# Khởi chạy server phát triển (localhost:5173)
npm run dev

# Kiểm tra kiểu TypeScript và build bản production
npm run build

# Xem trước bản build production
npm run preview
```

---

## 🎮 Hướng dẫn điều khiển

- **Chế độ cử chỉ tay**: Đưa bàn tay vào khung hình camera và thực hiện 1 trong 4 thế tay ở bảng trên. Di chuyển tay để dẫn hướng kiếm trận.
- **Chế độ chuột**: Khi không có tay trước camera, di chuyển chuột để dẫn hướng đàn kiếm và **click chuột trái** để chuyển lần lượt giữa 4 kiếm trận.
- **Cấu hình nâng cao**: Nhấn phím **`Tab`** để mở/đóng menu cấu hình (số lượng kiếm từ 50 đến 500, tốc độ tối đa, tốc độ bứt phá, lực chuyển hướng).

---

## 🛠️ Công nghệ sử dụng

- **React 19** & **TypeScript** — Giao diện và quản lý luồng ứng dụng
- **Three.js** & **React Three Fiber / Drei** — Render 3D với `InstancedMesh` (1 draw call cho toàn bộ đàn kiếm)
- **@react-three/postprocessing** — Hiệu ứng hậu kỳ Bloom
- **Custom GLSL Shader** — Vòng pháp trận ma thuật nhiều tầng
- **MediaPipe Hands** — Nhận diện 21 điểm mốc bàn tay thời gian thực (chạy offline)
- **Zustand** — Quản lý trạng thái đọc trực tiếp trong `useFrame` không gây React re-render
- **Vite 7** — Công cụ build và dev server tốc độ cao
- **Electron** — Hỗ trợ đóng gói ứng dụng desktop cho Windows

---

## 📁 Cấu trúc dự án

```text
├── public/
│   └── models/                    # Mô hình MediaPipe Hands chạy offline
├── src/
│   ├── components/
│   │   ├── Scene.tsx              # Khung cảnh 3D, ánh sáng và hậu kỳ Bloom
│   │   ├── SwordSwarm.tsx         # Hệ thống phi kiếm (InstancedMesh + 4 đội hình)
│   │   ├── MagicCircle.tsx        # Vòng pháp trận vàng kim (Custom GLSL Shader)
│   │   ├── HandController.tsx     # Kết nối dữ liệu tay sang tọa độ 3D
│   │   ├── MouseController.tsx    # Điều khiển bằng chuột khi không có tay
│   │   ├── FingerPointer.tsx      # Điểm định vị tiêu điểm
│   │   ├── ShieldOrb.tsx          # Lõi tâm trận
│   │   ├── SettingsMenu.tsx       # Bảng cấu hình kiếm trận (phím Tab)
│   │   └── OrientationGuard.tsx   # Nhắc xoay ngang màn hình trên di động
│   ├── services/
│   │   └── HandTrackingService.ts # Khởi tạo camera và nhận diện 4 thế tay
│   ├── store.ts                   # Quản lý trạng thái toàn cục (Zustand)
│   └── App.tsx                    # Giao diện chính và màn hình khởi động
├── electron/
│   └── main.cjs                   # Tiến trình chính khi đóng gói Electron
├── setup.bat                      # Cài đặt môi trường tự động (Windows)
├── run.bat                        # Khởi chạy và tự mở localhost (Windows)
└── TECH.md                        # Tài liệu kiến trúc và thuật toán chi tiết
```

---

## 🌐 Yêu cầu trình duyệt

- **Chrome 90+** / **Microsoft Edge 90+** / **Firefox 88+** / **Safari 14+**
- Hỗ trợ **WebGL** và **WebRTC** (truy cập camera qua `localhost` hoặc `HTTPS`).

---

## 📖 Tài liệu kỹ thuật

Chi tiết kiến trúc 4 tầng, thuật toán nhận diện cử chỉ, tối ưu hiệu năng và shader xem tại [TECH.md](./TECH.md).

---

## 👤 Tác giả

**Btoan** — [GitHub @btoan2802](https://github.com/btoan2802)

## 📄 Giấy phép

MIT License © Btoan
