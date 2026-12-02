## Chỉ Gian Vạn Kiếm v1.0.0

Ứng dụng mô phỏng kiếm trận 3D điều khiển bằng cử chỉ tay (MediaPipe Hands + Three.js), phát triển bởi **Btoan**.

### ✨ Tính năng chính
- **4 thế tay kiếm thuật**: Kiếm chỉ 2 ngón (✌️), Xòe 5 ngón (🖐️), Nắm đấm (✊) và Thế tay Spider-Man (🤟) kích hoạt Vòng Pháp Trận vàng kim.
- **Tạo hình Thanh Trúc Phong Vân Kiếm**: Lưỡi kiếm xanh ngọc bích phát sáng, chuôi và hộ thủ ánh vàng kim ấm kết hợp hiệu ứng Bloom sắc nét.
- **Nhận diện cử chỉ ngoại tuyến**: Chạy hoàn toàn cục bộ với mô hình MediaPipe tích hợp sẵn, đạt 60fps ổn định.
- **Chế độ chuột dự phòng**: Tự động chuyển sang điều khiển bằng chuột khi không phát hiện bàn tay.
- **Tùy chỉnh trực tiếp**: Nhấn phím `Tab` để điều chỉnh số lượng phi kiếm và tốc độ.

### 📦 Các bản phát hành Windows
| Tập tin | Mô tả |
|---|---|
| `Chỉ Gian Vạn Kiếm Setup 1.0.0.exe` | Bản cài đặt đầy đủ, có biểu tượng ngoài màn hình chính |
| `Chi-Gian-Van-Kiem-Portable.exe` | Bản di động (Portable), mở chạy trực tiếp không cần cài đặt |

### 🔧 Công nghệ
React 19 + Three.js + React Three Fiber + Custom GLSL Shader + MediaPipe Hands + Zustand + Vite + Electron

### ⚠️ Yêu cầu
- Webcam (nếu dùng chế độ cử chỉ tay)
- Windows 10/11 64-bit
