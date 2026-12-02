import { Stars } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { SwordSwarm } from './SwordSwarm';
import { HandController } from './HandController';
import { MouseController } from './MouseController';
import { ShieldOrb } from './ShieldOrb';
import { FingerPointer } from './FingerPointer';
import { MagicCircle } from './MagicCircle';

export function Scene() {
  return (
    <>
      {/* Ánh sáng môi trường */}
      <ambientLight intensity={0.6} />

      {/* Điểm sáng kiếm khí ngọc bích */}
      <pointLight position={[10, 15, 15]} intensity={0.8} color="#00f59b" />

      {/* Điểm sáng vàng kim ấm */}
      <pointLight position={[-10, -10, 12]} intensity={0.5} color="#f59e0b" />

      {/* Tinh không vũ trụ */}
      <Stars radius={120} depth={50} count={3500} factor={4} saturation={0.2} fade />

      {/* Đàn kiếm Thanh Trúc Phong Vân Kiếm */}
      <SwordSwarm />

      {/* Vòng pháp trận ma thuật vàng kim (SPIDERMAN 🤟) */}
      <MagicCircle />

      {/* Bộ điều khiển tay */}
      <HandController />

      {/* Bộ điều khiển chuột */}
      <MouseController />

      {/* Quả cầu tâm trận */}
      <ShieldOrb />

      {/* Điểm định vị ngón tay */}
      <FingerPointer />

      {/* Hậu kỳ Bloom nhẹ vừa phải - Sắc nét từng thanh kiếm, kiếm khí rực rỡ thoát tục */}
      <EffectComposer>
        <Bloom
          intensity={0.8}
          luminanceThreshold={0.4}
          luminanceSmoothing={0.75}
        />
      </EffectComposer>
    </>
  );
}
