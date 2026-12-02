import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useHandStore } from '../store';

export function FingerPointer() {
  const meshRef = useRef<THREE.Mesh>(null);
  const targetPosition = useHandStore((state) => state.targetPosition);
  const mousePosition = useHandStore((state) => state.mousePosition);
  const isTracking = useHandStore((state) => state.isTracking);
  const gestureMode = useHandStore((state) => state.gestureMode);

  // Vị trí hiện tại (làm mượt chuyển động)
  const currentPos = useRef(new THREE.Vector3(0, 0, 0));

  useFrame(({ clock }) => {
    if (!meshRef.current) return;

    // Hiển thị điểm chỉ báo
    meshRef.current.visible = true;

    // Sử dụng vị trí chuột hoặc vị trí tay
    const target = isTracking ? targetPosition : mousePosition;
    currentPos.current.lerp(target, 0.3);
    meshRef.current.position.copy(currentPos.current);

    // Hiệu ứng xung nhịp
    const pulse = Math.sin(clock.getElapsedTime() * 5) * 0.2 + 1;
    meshRef.current.scale.setScalar(pulse);
  });

  return (
    <mesh ref={meshRef} visible={false}>
      {/* Điểm sáng trung tâm */}
      <sphereGeometry args={[0.3, 16, 16]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
    </mesh>
  );
}
