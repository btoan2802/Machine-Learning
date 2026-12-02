import { useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useHandStore } from '../store';
import { 
  globalVideo, 
  getLatestResults,
  detectGesture,
  getHandLandmarks
} from '../services/HandTrackingService';
import type { GestureMode } from '../store';

// Bộ đệm chống rung và tăng tốc chuỗi xác nhận cử chỉ
let pendingGesture: GestureMode | null = null;
let pendingStartTime = 0;
let pendingStreakCount = 0;
let currentConfirmedGesture: GestureMode = 'TWO_FINGERS';

export function HandController() {
  const { camera } = useThree();
  const lastDetectedTime = useRef(0);

  useFrame(({ clock }) => {
    if (!globalVideo || globalVideo.readyState < 2) return;
    
    // Đọc store trực tiếp không qua hook selector để tránh re-render React
    const store = useHandStore.getState();

    // Lấy kết quả nhận diện mới nhất
    const results = getLatestResults();
    const landmarks = getHandLandmarks();
    if (!results || !landmarks || landmarks.length === 0) {
      const timeSinceLastDetected = clock.getElapsedTime() - lastDetectedTime.current;
      if (timeSinceLastDetected > 0.5) {
        store.setTracking(false);
      }
      return;
    }

    // Đã nhận diện được bàn tay
    store.setTracking(true);
    lastDetectedTime.current = clock.getElapsedTime();
    
    // Nhận diện cử chỉ
    const detectedGesture = detectGesture();

    // Thuật toán chống rung và tăng tốc chuyển trạng thái
    const now = clock.getElapsedTime();
    if (detectedGesture !== pendingGesture) {
      pendingGesture = detectedGesture;
      pendingStartTime = now;
      pendingStreakCount = 1;
    } else {
      pendingStreakCount++;
      const duration = now - pendingStartTime;
      const requiredDuration =
        pendingStreakCount < 5 ? 0.05 :
        pendingStreakCount < 12 ? 0.02 :
        0;
      if (duration >= requiredDuration && detectedGesture !== currentConfirmedGesture) {
        currentConfirmedGesture = detectedGesture;
        store.setGestureMode(detectedGesture);
      }
    }

    const activeGesture = currentConfirmedGesture;

    // Lấy tọa độ mục tiêu hướng tới
    let targetPoint: { x: number; y: number };
    
    // Chỉ số các điểm mốc: 0: cổ tay, 8: đầu ngón trỏ, 9: gốc ngón giữa, 12: đầu ngón giữa
    const wrist = landmarks[0];
    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    const middleMcp = landmarks[9];
    
    if (activeGesture === 'TWO_FINGERS') {
      // Kiếm chỉ 2 ngón: lấy điểm trung tâm giữa đầu ngón trỏ và ngón giữa
      if (indexTip && middleTip) {
        targetPoint = {
          x: (indexTip.x + middleTip.x) * 0.5,
          y: (indexTip.y + middleTip.y) * 0.5,
        };
      } else if (indexTip) {
        targetPoint = { x: indexTip.x, y: indexTip.y };
      } else {
        targetPoint = { x: 0.5, y: 0.5 };
      }
    } else {
      // OPEN_PALM / FIST / SPIDERMAN: lấy trọng tâm bàn tay
      if (wrist && middleMcp) {
        targetPoint = {
          x: (wrist.x + middleMcp.x) * 0.5,
          y: (wrist.y + middleMcp.y) * 0.5,
        };
      } else {
        targetPoint = { x: 0.5, y: 0.5 };
      }
    }

    // Tọa độ chuẩn hóa (0-1)
    const normalizedX = targetPoint.x;
    const normalizedY = targetPoint.y;
    
    // Chuyển đổi sang không gian 3D thế giới (lật ảnh gương)
    const ndcX = (1 - normalizedX) * 2 - 1;
    const ndcY = -(normalizedY * 2 - 1);

    const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
    const dir = vec.sub(camera.position).normalize();
    const dist = -camera.position.z / dir.z;
    const worldPos = camera.position.clone().add(dir.multiplyScalar(dist));

    store.setTarget(worldPos);

    // Kiếm chỉ uốn lượn: cập nhật dải pathHistory
    if (activeGesture === 'TWO_FINGERS') {
      store.updatePath(worldPos);
    }
  });

  return null;
}
