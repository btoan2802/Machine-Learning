import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useHandStore } from '../store';

export function MouseController() {
  const { camera, size } = useThree();
  const setTarget = useHandStore((state) => state.setTarget);
  const setTracking = useHandStore((state) => state.setTracking);
  const setGestureMode = useHandStore((state) => state.setGestureMode);
  const isTracking = useHandStore((state) => state.isTracking);
  const useMouse = useHandStore((state) => state.useMouse);
  const setUseMouse = useHandStore((state) => state.setUseMouse);
  const setMousePosition = useHandStore((state) => state.setMousePosition);
  const cycleGestureMode = useHandStore((state) => state.cycleGestureMode);

  // Vị trí chuột
  const mousePos = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    // Lắng nghe di chuyển chuột - Cập nhật vị trí chuột và vị trí mục tiêu
    const handleMouseMove = (e: MouseEvent) => {
      // Chuẩn hóa tọa độ chuột (0-1)
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / window.innerHeight;

      mousePos.current = { x, y };

      // Chuyển đổi sang hệ tọa độ NDC (-1 đến 1)
      const ndcX = x * 2 - 1;
      const ndcY = -(y * 2 - 1);  // Đảo trục Y vì tọa độ màn hình hướng xuống, Three.js hướng lên

      const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
      const dir = vec.sub(camera.position).normalize();
      const dist = -camera.position.z / dir.z;
      const worldPos = camera.position.clone().add(dir.multiplyScalar(dist));

      setMousePosition(worldPos);
      // Khi chưa nhận diện được tay, dùng chuột làm mục tiêu
      if (!useHandStore.getState().isTracking) {
        setTarget(worldPos);
      }
    };

    // Lắng nghe click chuột - Chuyển đổi kiếm trận
    const handleClick = () => {
      cycleGestureMode();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('click', handleClick);
    };
  }, [camera, cycleGestureMode]);

  // Khi nhận diện được tay thì ngừng dùng chuột
  useFrame(() => {
    if (isTracking && useMouse) {
      setUseMouse(false);
    } else if (!isTracking && !useMouse) {
      setUseMouse(true);
    }
  });

  return null;
}
