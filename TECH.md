# 📐 Kiến Trúc & Tài Liệu Kỹ Thuật — Chỉ Gian Vạn Kiếm

> Tổng hợp kiến trúc hệ thống, thuật toán nhận diện cử chỉ tay, mô phỏng vật lý kiếm trận 3D và tối ưu hiệu năng của dự án **Chỉ Gian Vạn Kiếm** (tác giả: **Btoan**).

---

## 1. Tổng quan hệ thống

**Chỉ Gian Vạn Kiếm** là ứng dụng mô phỏng kiếm trận 3D chạy hoàn toàn ở phía client (không cần backend, mô hình MediaPipe được lưu cục bộ trong `public/models/`).

Luồng xử lý dữ liệu gồm 4 tầng tách biệt:

```text
┌─────────────────────────────────────────────────────────────┐
│ 1. Tầng đầu vào — getUserMedia (320×240) + MediaPipe Hands  │  src/services/HandTrackingService.ts
│    Đầu ra: 21 điểm mốc bàn tay 3D (x, y, z chuẩn hóa)       │
└──────────────────────────────┬──────────────────────────────┘
                               ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. Tầng nhận diện — Đo tỷ lệ duỗi + Chống rung 2 tầng       │  HandTrackingService.ts & HandController.tsx
│    Đầu ra: GestureMode (TWO_FINGERS / OPEN_PALM / FIST /    │
│                         SPIDERMAN)                          │
└──────────────────────────────┬──────────────────────────────┘
                               ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. Tầng trạng thái — Zustand Store                          │  src/store.ts
│    Lưu tọa độ mục tiêu, lịch sử đường bay, cấu hình trận    │
└──────────────────────────────┬──────────────────────────────┘
                               ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. Tầng render 3D — Three.js InstancedMesh + GLSL Shader    │  SwordSwarm.tsx & MagicCircle.tsx
│    Render tối đa 500 thanh kiếm + vòng pháp trận ở 60fps    │
└─────────────────────────────────────────────────────────────┘
```

**Nguyên tắc tối ưu cốt lõi**: Toàn bộ dữ liệu biến đổi theo từng khung hình (`targetPosition`, `gestureMode`, `pathHistory`, `config`) được đọc trực tiếp bằng `useHandStore.getState()` bên trong `useFrame`, tránh hoàn toàn React re-render ở tốc độ 60Hz.

---

## 2. Nhận diện 4 thế tay & Chống rung 2 tầng

### 2.1. Tối ưu chi phí suy luận (Inference)
- Độ phân giải đầu vào webcam hạ xuống `320×240` để giảm tải CPU/GPU.
- MediaPipe Hands cấu hình `maxNumHands: 1` và `modelComplexity: 0` (chế độ nhẹ).
- Tiết lưu vòng lặp nhận diện xuống `~20fps` (`DETECT_INTERVAL = 50ms`), nhường toàn bộ tài nguyên cho vòng lặp render Three.js `60fps`.

### 2.2. Thuật toán phân tích cử chỉ chuẩn hóa theo kích thước tay
Để không bị lệch theo khoảng cách xa/gần hay góc nghiêng bàn tay:
- Lấy `handSize = distance3D(wrist[0], middleMcp[9])` làm chuẩn tỷ lệ.
- Tính độ vươn đầu ngón (TIP) tới khớp gốc (MCP) của 4 ngón chính chia cho `handSize`:
  - Duỗi thẳng: `extRatio ≈ 0.55 – 0.90` và `dist(tip, wrist) > dist(pip, wrist) * 1.05`.
  - Gập vào lòng bàn tay: `extRatio ≈ 0.15 – 0.35`.
- Thứ tự ưu tiên phân loại rõ ràng để tránh nhầm lẫn:
  1. **`SPIDERMAN` (🤟)**: Trỏ & út duỗi, giữa & áp út gập, kèm kiểm tra tương quan `extRatio.index > extRatio.middle * 1.25` và `extRatio.pinky > extRatio.ring * 1.20`.
  2. **`FIST` (✊)**: Cả 4 ngón chính đều gập (`extRatio < 0.40`).
  3. **`TWO_FINGERS` (✌️)**: Trỏ & giữa duỗi, áp út & út gập (hỗ trợ thêm trường hợp chỉ 1 ngón trỏ).
  4. **`OPEN_PALM` (🖐️)**: Bắt buộc cả 4 ngón chính đều duỗi, loại bỏ hoàn toàn lỗi nhận nhầm 2 ngón / 🤟 thành 5 ngón.

### 2.3. Chống rung 2 tầng + Tăng tốc theo chuỗi ổn định
- **Tầng bầu chọn (`HandTrackingService.ts`)**: Cửa sổ trượt 3 khung hình (`GESTURE_WINDOW = 3`). Khi mới đổi thế tay cần 2/3 phiếu; khi ổn định liên tiếp (`winnerStreakCount >= 6`) hạ xuống 1 phiếu để phản hồi gần như tức thì.
- **Tầng xác nhận (`HandController.tsx`)**: Yêu cầu giữ ổn định `50ms` ở những khung đầu, giảm xuống `20ms` rồi `0ms` khi chuỗi liên tiếp dài hơn. Nếu có 1 khung hình nhiễu, chuỗi tự reset để không bao giờ nhấp nháy đổi trận ngoài ý muốn.

---

## 3. Đồ họa 3D & Vật lý kiếm trận

### 3.1. Tạo hình & Bảng màu Thanh Trúc Phong Vân Kiếm (`SwordSwarm.tsx`)
- Gộp 4 khối hình học (lưỡi kiếm, hộ thủ, chuôi kiếm, đốc kiếm) bằng `mergeGeometries` và gắn trực tiếp **Vertex Colors**:
  - Lưỡi kiếm: Xanh ngọc bích phát sáng (`#00f59b`).
  - Hộ thủ, chuôi và đốc kiếm: Ánh vàng kim ấm (`#ffd13d` / `#ebad2e`).
- Toàn bộ tối đa **500 thanh kiếm** render trong **1 Draw Call** nhờ `THREE.InstancedMesh`, kết hợp lớp khí kiếm **Aura** (`AdditiveBlending`) và **Bloom** vừa phải (`intensity={0.8}`, `luminanceThreshold={0.4}`).

### 3.2. Phân tách vật lý theo từng kiếm trận

| Chế độ | Cơ chế di chuyển | Hướng xoay kiếm |
|---|---|---|
| `TWO_FINGERS` (✌️) | **Boids / Flow Swarm** (`steerForce` + `separation` + `pathHistory` + Simplex Noise 3D) | Xoay mượt theo vector vận tốc bay |
| `OPEN_PALM` (🖐️) | **Exponential Lerp** độc lập FPS (`1 - Math.exp(-lerpRate * delta)`), tắt `separation` | Hướng tâm bung tỏa đều, chuyển sắc trong ngọc – ngoài vàng kim |
| `FIST` (✊) | **Exponential Lerp** trên lưới cầu Fibonacci, tắt `separation` | Vector tiếp tuyến xoắn ốc vuông góc pháp tuyến cầu (`dot(t, n) = 0`), giữ viền cầu tròn gọn |
| `SPIDERMAN` (🤟) | Phân bố ngẫu nhiên cố định toàn màn hình (X: `[-28, 28]`, Z: `[-25, 12]`); trục X/Z dùng Exponential Lerp nhanh; trục Y cộng trực tiếp `y += speed * delta` và **teleport tức thì** về đáy khi vượt đỉnh | Khóa góc dựng đứng 90° (`+Y`) với `quaternion.slerp` nhanh |

### 3.3. Vòng pháp trận Custom GLSL (`MagicCircle.tsx`)
- Sử dụng `THREE.ShaderMaterial` với `AdditiveBlending` và `depthWrite: false`, đặt nằm ngang phía trên đỉnh đàn kiếm.
- Vẽ hoàn toàn bằng toán học tọa độ cực `(r, a)` trong Fragment Shader: 5 vòng tròn đồng tâm, vành rune xoay thuận chiều, hoa văn bát giác xoay ngược chiều, vòng bát quái và kiếm tâm tỏa sáng.
- Chỉ hiển thị mượt mà (`fade-in` + `scale-up`) khi ở thế tay `SPIDERMAN`, tự đặt `visible = false` khi ẩn hoàn toàn để tiết kiệm GPU.

---

## 4. Tác giả

**Btoan** — [https://github.com/btoan2802](https://github.com/btoan2802)
