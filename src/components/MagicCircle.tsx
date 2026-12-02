import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useHandStore } from '../store';

const magicCircleVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const magicCircleFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorCore;
  uniform vec3 uColorAmber;
  uniform vec3 uColorJade;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float a = atan(p.y, p.x);

    // Vượt ngoài phạm vi vòng tròn
    if (r > 1.0 || r < 0.04) {
      discard;
    }

    // 1. Các vòng tròn đồng tâm sắc nét
    float c1 = smoothstep(0.015, 0.0, abs(r - 0.96)); // Vòng viền ngoài cùng
    float c2 = smoothstep(0.012, 0.0, abs(r - 0.90)); // Vòng viền rune
    float c3 = smoothstep(0.014, 0.0, abs(r - 0.68)); // Vòng ngăn bát giác
    float c4 = smoothstep(0.014, 0.0, abs(r - 0.42)); // Vòng trung cung
    float c5 = smoothstep(0.016, 0.0, abs(r - 0.18)); // Vòng kiếm tâm

    // 2. Vành ngoài: Ký tự Rune ma pháp quay theo chiều kim đồng hồ
    float a1 = a + uTime * 0.4;
    float ring1Mask = smoothstep(0.895, 0.91, r) * (1.0 - smoothstep(0.95, 0.965, r));
    float rune1 = abs(sin(a1 * 36.0)) * abs(cos(a1 * 18.0 + r * 60.0));
    float runeGlow = rune1 * ring1Mask * 1.6;

    // 3. Vành giữa: Hoa văn hình học bát giác ma trận quay ngược chiều kim đồng hồ
    float a2 = a - uTime * 0.45;
    float ring2Mask = smoothstep(0.68, 0.70, r) * (1.0 - smoothstep(0.88, 0.90, r));
    float star8_1 = smoothstep(0.022, 0.0, abs(r - (0.78 + 0.08 * sin(a2 * 8.0))));
    float star8_2 = smoothstep(0.022, 0.0, abs(r - (0.78 + 0.08 * cos(a2 * 8.0))));
    float rays2 = smoothstep(0.025, 0.0, abs(sin(a2 * 16.0))) * ring2Mask * 0.7;

    // 4. Vành trong: Vòng quẻ bát quái / hoa văn quay thuận chiều
    float a3 = a + uTime * 0.6;
    float ring3Mask = smoothstep(0.42, 0.44, r) * (1.0 - smoothstep(0.66, 0.68, r));
    float trigram = abs(sin(a3 * 24.0)) * abs(sin(r * 48.0)) * ring3Mask * 1.4;
    float rays3 = smoothstep(0.02, 0.0, abs(sin(a3 * 12.0))) * ring3Mask * 0.8;

    // 5. Kiếm tâm trung tâm: Vòng xoáy năng lượng
    float a4 = a - uTime * 0.8;
    float coreStar = smoothstep(0.02, 0.0, abs(r - (0.30 + 0.05 * sin(a4 * 6.0))));
    float coreCenter = (1.0 - smoothstep(0.04, 0.38, r)) * 1.1;

    // Tổng hợp tất cả họa tiết
    float pattern = c1 + c2 + c3 + c4 + c5 +
                    runeGlow + star8_1 + star8_2 + rays2 +
                    trigram + rays3 + coreStar + coreCenter;

    // Phối màu: Vàng kim ấm (amber/gold) chủ đạo + Lõi vàng chói + Điểm xuyết ngọc bích
    vec3 col = mix(uColorAmber, uColorCore, clamp(pattern * 0.75, 0.0, 1.0));
    // Điểm xuyết kiếm khí xanh ngọc bích ở tâm và giao thoa hoa văn
    col = mix(col, uColorJade, (1.0 - smoothstep(0.04, 0.45, r)) * 0.4);

    // Nhịp thở kiếm khí
    float pulse = 0.92 + 0.08 * sin(uTime * 3.5);
    float alpha = clamp(pattern * pulse, 0.0, 1.0) * uOpacity;

    gl_FragColor = vec4(col * (1.3 + pattern * 0.4), alpha);
  }
`;

export function MagicCircle() {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const progressRef = useRef(0);
  const currentPos = useRef(new THREE.Vector3(0, 16, 0));

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColorCore: { value: new THREE.Color(0xfffa80) }, // Vàng kim rực sáng
      uColorAmber: { value: new THREE.Color(0xf59e0b) }, // Vàng hổ phách ấm
      uColorJade: { value: new THREE.Color(0x00f59b) },  // Ngọc bích kiếm khí
    }),
    []
  );

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    const gestureMode = useHandStore.getState().gestureMode;
    const isTracking = useHandStore.getState().isTracking;
    const target = isTracking
      ? useHandStore.getState().targetPosition
      : useHandStore.getState().mousePosition;

    // Kích hoạt khi thế tay là SPIDERMAN (🤟)
    const isActive = gestureMode === 'SPIDERMAN';
    const targetProgress = isActive ? 1.0 : 0.0;

    // Fade-in / scale-up mượt mà (lerp)
    const lerpSpeed = isActive ? 0.09 : 0.12;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, targetProgress, lerpSpeed);

    if (!groupRef.current || !materialRef.current) return;

    // Ẩn hoàn toàn khi không kích hoạt để giải phóng GPU
    if (progressRef.current < 0.005) {
      groupRef.current.visible = false;
      return;
    }

    groupRef.current.visible = true;

    // Cập nhật shader uniforms
    materialRef.current.uniforms.uTime.value = time;
    materialRef.current.uniforms.uOpacity.value = progressRef.current;

    // Scale mượt từ 0.3 lên 1.0 và nhịp thở nhẹ
    const breath = 1.0 + Math.sin(time * 2.5) * 0.02;
    const currentScale = THREE.MathUtils.lerp(0.3, 1.0, progressRef.current) * breath;
    groupRef.current.scale.set(currentScale, currentScale, currentScale);

    // Tọa độ nằm ngang phía trên đỉnh đàn kiếm (cao độ target.y + 16)
    const targetCirclePos = new THREE.Vector3(target.x, target.y + 16, target.z);
    currentPos.current.lerp(targetCirclePos, 0.1);
    groupRef.current.position.copy(currentPos.current);
  });

  return (
    <group ref={groupRef} visible={false} position={[0, 16, 0]}>
      {/* Vòng pháp trận chính - Mặt phẳng nằm ngang (quay -90 độ quanh trục X) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[32, 32]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={magicCircleVertexShader}
          fragmentShader={magicCircleFragmentShader}
          uniforms={uniforms}
          transparent={true}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
