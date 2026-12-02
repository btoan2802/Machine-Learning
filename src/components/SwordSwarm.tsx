import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useHandStore, CONFIG } from '../store';
import type { GestureMode } from '../store';

// Simplex Noise 3D mượt mà cho hiệu ứng kiếm khí
const simplex = {
  noise3D: (x: number, y: number, z: number) => {
    return (
      Math.sin(x * 1.1 + y * 0.7) *
      Math.cos(y * 0.9 + z * 1.2) *
      Math.sin(z * 0.8 + x * 1.4)
    );
  },
};

export function SwordSwarm() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const auraRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const rotHelper = useMemo(() => new THREE.Object3D(), []);

  // Quaternion dựng đứng 90 độ hướng lên trời (+Y) cho chế độ SPIDERMAN
  const upwardQuat = useMemo(
    () => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
    []
  );

  const MAX_SWORDS = 500;
  const positions = useRef<THREE.Vector3[]>([]);
  const velocities = useRef<THREE.Vector3[]>([]);
  const quaternions = useRef<THREE.Quaternion[]>([]);
  const prevGestureRef = useRef<GestureMode>('TWO_FINGERS');

  // Khởi tạo tọa độ và góc xoay ban đầu
  if (positions.current.length === 0) {
    for (let i = 0; i < MAX_SWORDS; i++) {
      positions.current.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 15,
          (Math.random() - 0.5) * 10 - 5
        )
      );
      velocities.current.push(new THREE.Vector3());
      quaternions.current.push(new THREE.Quaternion());
    }
  }

  // 1. Tạo hình kiếm & Bảng màu Thanh Trúc Phong Vân Kiếm
  const geometry = useMemo(() => {
    // A. Lưỡi kiếm
    const bladeGeo = new THREE.ConeGeometry(0.12, 2.5, 4);
    bladeGeo.scale(0.35, 1, 1);
    bladeGeo.rotateX(Math.PI / 2);
    bladeGeo.translate(0, 0, 1.0);

    const bladeCount = bladeGeo.attributes.position.count;
    const bladeColors = new Float32Array(bladeCount * 3);
    for (let i = 0; i < bladeCount; i++) {
      bladeColors[i * 3 + 0] = 0.0;
      bladeColors[i * 3 + 1] = 0.96;
      bladeColors[i * 3 + 2] = 0.62;
    }
    bladeGeo.setAttribute('color', new THREE.BufferAttribute(bladeColors, 3));

    // B. Hộ thủ (Guard)
    const guardGeo = new THREE.BoxGeometry(0.52, 0.09, 0.14);
    guardGeo.translate(0, 0, -0.2);

    const guardCount = guardGeo.attributes.position.count;
    const guardColors = new Float32Array(guardCount * 3);
    for (let i = 0; i < guardCount; i++) {
      guardColors[i * 3 + 0] = 1.0;
      guardColors[i * 3 + 1] = 0.82;
      guardColors[i * 3 + 2] = 0.24;
    }
    guardGeo.setAttribute('color', new THREE.BufferAttribute(guardColors, 3));

    // C. Chuôi kiếm (Handle)
    const handleGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.7, 8);
    handleGeo.rotateX(Math.PI / 2);
    handleGeo.translate(0, 0, -0.6);

    const handleCount = handleGeo.attributes.position.count;
    const handleColors = new Float32Array(handleCount * 3);
    for (let i = 0; i < handleCount; i++) {
      handleColors[i * 3 + 0] = 0.92;
      handleColors[i * 3 + 1] = 0.68;
      handleColors[i * 3 + 2] = 0.18;
    }
    handleGeo.setAttribute('color', new THREE.BufferAttribute(handleColors, 3));

    // D. Đốc kiếm (Pommel)
    const pommelGeo = new THREE.SphereGeometry(0.08, 6, 6);
    pommelGeo.translate(0, 0, -0.98);

    const pommelCount = pommelGeo.attributes.position.count;
    const pommelColors = new Float32Array(pommelCount * 3);
    for (let i = 0; i < pommelCount; i++) {
      pommelColors[i * 3 + 0] = 1.0;
      pommelColors[i * 3 + 1] = 0.75;
      pommelColors[i * 3 + 2] = 0.2;
    }
    pommelGeo.setAttribute('color', new THREE.BufferAttribute(pommelColors, 3));

    const merged = mergeGeometries([bladeGeo, guardGeo, handleGeo, pommelGeo]);
    return merged || bladeGeo;
  }, []);

  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.96,
      }),
    []
  );

  // Khí kiếm Aura bao quanh lưỡi kiếm
  const auraGeometry = useMemo(() => {
    const auraGeo = new THREE.ConeGeometry(0.16, 2.65, 4);
    auraGeo.scale(0.48, 1, 1);
    auraGeo.rotateX(Math.PI / 2);
    auraGeo.translate(0, 0, 1.0);
    return auraGeo;
  }, []);

  const auraMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: 0x00f59b,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    []
  );

  // Cache màu để tô điểm trong OPEN_PALM
  const colorInnerJade = useMemo(() => new THREE.Color(0x00f59b), []);
  const colorOuterGold = useMemo(() => new THREE.Color(0xffb733), []);
  const colorWhite = useMemo(() => new THREE.Color(0xffffff), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  // Bảng phân bổ ngẫu nhiên cố định (deterministic theo index) trải rộng toàn màn hình cho thế tay 🤟 (SPIDERMAN)
  const spidermanSeeds = useMemo(() => {
    return Array.from({ length: MAX_SWORDS }, (_, i) => {
      // Hàm băm phân bố ngẫu nhiên đều
      const p1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
      const p2 = Math.sin(i * 63.7264 + 19.342) * 28461.1274;
      const p3 = Math.sin(i * 91.2381 + 47.812) * 31415.9265;
      const r1 = p1 - Math.floor(p1);
      const r2 = p2 - Math.floor(p2);
      const r3 = p3 - Math.floor(p3);

      return {
        // Trục X: Rải đều theo bề rộng màn hình từ -28 đến +28
        xOffset: (r1 * 2 - 1) * 28,
        // Trục Z: Rải rộng từ xa (-25) đến gần camera (+12) tạo hiệu ứng độ sâu 3D rõ rệt
        zOffset: -25 + r2 * 37,
        // Trục Y: Rải đều từ dưới đáy (-18) lên sát pháp trận (+16) ngay từ đầu
        initialY: -18 + r3 * 34,
        // Biến thiên tốc độ nhẹ tạo nhịp bay so le tự nhiên
        speedMult: 0.88 + r1 * 0.25,
      };
    });
  }, []);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;

    // Đọc store trực tiếp trong useFrame, không gây React re-render
    const store = useHandStore.getState();
    const targetPosition = store.targetPosition;
    const isTracking = store.isTracking;
    const gestureMode: GestureMode = store.gestureMode;
    const pathHistory = store.pathHistory;
    const config = store.config;
    const mousePosition = store.mousePosition;

    const time = clock.getElapsedTime();
    const delta = 1 / 60;

    // Không tracking thì theo chuột, có tracking thì theo tay
    const currentTarget = isTracking ? targetPosition : mousePosition;

    const isFreeFlow = gestureMode === 'TWO_FINGERS';
    const isPalm = gestureMode === 'OPEN_PALM';
    const isSpiderman = gestureMode === 'SPIDERMAN';

    // Nhận biết chuyển đổi sang SPIDERMAN lần đầu để phân bổ trải đều độ cao ngay tức khắc
    const justEnteredSpiderman = isSpiderman && prevGestureRef.current !== 'SPIDERMAN';
    prevGestureRef.current = gestureMode;

    if (isTracking && isFreeFlow) {
      store.extendPath();
    } else if (!isTracking) {
      store.updatePath(currentTarget);
    }

    // Tốc độ hút Lerp độc lập FPS (dành cho FIST và OPEN_PALM)
    const speedRatio = Math.max(0.6, config.maxSpeed / 50);
    const lerpRate = 6.0 * speedRatio;
    const expAlpha = 1 - Math.exp(-lerpRate * delta);
    const rotAlpha = 1 - Math.exp(-8.0 * delta);

    // Alpha cho Lerp nhanh X và Z ở chế độ SPIDERMAN
    const alphaXZSpiderman = 1 - Math.exp(-6.5 * delta);
    const rotAlphaSpiderman = 1 - Math.exp(-12.0 * delta);

    // 4 THẾ TAY CHÍNH:
    for (let i = 0; i < config.swordCount; i++) {
      const pos = positions.current[i];
      const vel = velocities.current[i];
      const target = new THREE.Vector3();
      let lookTarget = new THREE.Vector3();
      let scaleX = 1;
      let scaleY = 1;
      let scaleZ = 1;

      if (gestureMode === 'TWO_FINGERS') {
        // 1. TWO_FINGERS (Kiếm chỉ 2 ngón):
        // Boids / flow swarm bay lượn tơi xốp uốn lượn theo tay
        if (i < 6) {
          target.copy(currentTarget);
          target.x += Math.sin(time * 7 + i * 1.0) * 0.45;
          target.y += Math.cos(time * 7 + i * 1.0) * 0.45;
          target.z += Math.sin(time * 5 + i * 0.8) * 0.3;
        } else {
          const pathIdx = (i / config.swordCount) * (pathHistory.length - 15);
          const idxA = Math.min(Math.floor(pathIdx), pathHistory.length - 1);
          const idxB = Math.min(idxA + 1, pathHistory.length - 1);
          const alpha = pathIdx - Math.floor(pathIdx);

          if (pathHistory[idxA] && pathHistory[idxB]) {
            target.lerpVectors(pathHistory[idxA], pathHistory[idxB], alpha);
          } else if (pathHistory[idxA]) {
            target.copy(pathHistory[idxA]);
          } else {
            target.copy(currentTarget);
          }

          const dispersion = 0.4 + (i / config.swordCount) * 2.2;
          const ns = CONFIG.noiseScale;
          const na = CONFIG.noiseStrength * dispersion;

          target.x += simplex.noise3D(pos.x * ns, pos.y * ns, time * 0.6) * na;
          target.y += simplex.noise3D(pos.y * ns, pos.z * ns, time * 0.6 + 50) * na;
          target.z += simplex.noise3D(pos.z * ns, pos.x * ns, time * 0.6 + 100) * na * 0.6;

          target.x += Math.sin(time * 5 + i * 0.15) * 0.35 * dispersion;
          target.y += Math.cos(time * 5 + i * 0.15) * 0.35 * dispersion;
        }

        lookTarget = pos.clone().add(vel.length() > 0.05 ? vel : new THREE.Vector3(0, 0, 1));
      } else if (gestureMode === 'OPEN_PALM') {
        // 2. OPEN_PALM (Xòe 5 ngón):
        // Đĩa hoa hướng tâm đối diện camera, tâm rỗng nhẹ, ngoài vàng trong ngọc, xoay chậm
        const minRadius = CONFIG.discMinRadius;
        const maxRadius = CONFIG.discMaxRadius;
        const goldenAngle = 2.39996322972865332;

        const t = i / (config.swordCount - 1);
        const rRatio = Math.sqrt(t);
        const baseR = minRadius + (maxRadius - minRadius) * rRatio;

        const theta = i * goldenAngle + time * CONFIG.discRotateSpeed;
        const petalWave = Math.sin(theta * 8.0 + time * 1.5) * 0.35;
        const currentR = baseR + petalWave;

        const x = currentR * Math.cos(theta);
        const y = currentR * Math.sin(theta);
        const z = Math.sin(baseR * 0.6 + time * 2.5) * 0.4;

        target.set(currentTarget.x + x, currentTarget.y + y, currentTarget.z + z);

        const outward = new THREE.Vector3(Math.cos(theta), Math.sin(theta), 0.05).normalize();
        lookTarget = pos.clone().add(outward);

        // Màu sắc: Trong xanh ngọc - Ngoài ánh vàng kim
        const colorRatio = THREE.MathUtils.clamp((baseR - minRadius) / (maxRadius - minRadius), 0, 1);
        tempColor.lerpColors(colorInnerJade, colorOuterGold, colorRatio);
        meshRef.current.setColorAt(i, tempColor);
      } else if (gestureMode === 'FIST') {
        // 3. FIST (Nắm đấm):
        // Quả cầu xoắn ốc rỗng cực đều, các thanh kiếm xếp tiếp tuyến ôm sát mặt cầu tròn vo, gọn viền
        const R = CONFIG.sphereRadius;
        const phi = Math.acos(1 - (2 * (i + 0.5)) / config.swordCount);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + time * CONFIG.sphereRotateSpeed;

        const relX = R * Math.sin(phi) * Math.cos(theta);
        const relY = R * Math.cos(phi);
        const relZ = R * Math.sin(phi) * Math.sin(theta);

        target.set(currentTarget.x + relX, currentTarget.y + relY, currentTarget.z + relZ);

        const normal = new THREE.Vector3(relX, relY, relZ).normalize();
        let tangent = new THREE.Vector3(-normal.z, 0, normal.x);
        if (tangent.lengthSq() < 1e-4) {
          tangent = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 0, 1), normal);
        }
        tangent.normalize();

        const tangentLat = new THREE.Vector3().crossVectors(normal, tangent).normalize();
        const finalTangent = tangent.multiplyScalar(0.92).add(tangentLat.multiplyScalar(0.38)).normalize();

        lookTarget = pos.clone().add(finalTangent);
      } else {
        // 4. SPIDERMAN (Thế tay 🤟 - THÔNG THIÊN KIẾM TRẬN):
        // Rải rộng toàn màn hình theo 3D, bay vút lên liên tục, không lerp ngược, khóa dựng đứng 90 độ
        const seed = spidermanSeeds[i % MAX_SWORDS];
        const targetX = currentTarget.x + seed.xOffset;
        const targetZ = currentTarget.z + seed.zOffset;
        const bottomBound = currentTarget.y - 18;
        const topBound = currentTarget.y + 16.5;

        // Khi vừa chuyển sang chế độ 🤟: rải đều vị trí Y ngay lập tức khắp khung hình
        if (justEnteredSpiderman) {
          pos.y = currentTarget.y + seed.initialY;
        }

        // 1. Bung rộng X và Z ra toàn màn hình bằng exponential lerp nhanh
        pos.x = THREE.MathUtils.lerp(pos.x, targetX, alphaXZSpiderman);
        pos.z = THREE.MathUtils.lerp(pos.z, targetZ, alphaXZSpiderman);

        // 2. Chuyển động bay lên theo trục Y: cộng trực tiếp y += speed * delta
        const baseSpeed = 36 * speedRatio;
        const swordSpeed = baseSpeed * seed.speedMult;
        pos.y += swordSpeed * delta;

        // Dịch chuyển tức thời (teleport/snap) khi chạm đỉnh, TUYỆT ĐỐI không lerp
        if (pos.y > topBound) {
          pos.y = bottomBound;
        }

        // Triệt tiêu quán tính cũ
        vel.multiplyScalar(0.85);

        // 3. Khóa góc dựng thẳng đứng 90 độ lên trời (+Y) bằng slerp nhanh
        quaternions.current[i].slerp(upwardQuat, rotAlphaSpiderman);

        // Tăng dáng thanh kiếm chữ thập phát sáng rõ nét
        scaleX = 1.05;
        scaleY = 1.05;
        scaleZ = 1.35;
      }

      // Khôi phục màu sắc gốc nếu không ở OPEN_PALM
      if (!isPalm) {
        meshRef.current.setColorAt(i, colorWhite);
      }

      // CƠ CHẾ DI CHUYỂN CHO CÁC CHẾ ĐỘ:
      if (isFreeFlow) {
        // Chế độ 2 ngón (Kiếm chỉ): Boids Steering + Separation để bay uốn lượn tự do
        const desired = target.clone().sub(pos);
        const dist = desired.length();

        if (dist > 0.01) {
          desired.normalize();
          if (dist < 8) {
            desired.multiplyScalar(config.maxSpeed * (dist / 8));
          } else {
            desired.multiplyScalar(config.maxSpeed);
          }
        }

        const steer = desired.sub(vel);
        steer.clampLength(0, config.steerForce * delta * 2.5);
        vel.add(steer);

        if (i > 0) {
          const prev = positions.current[i - 1];
          const diff = pos.clone().sub(prev);
          const d = diff.length();
          if (d < CONFIG.separationDist && d > 0.01) {
            diff.normalize().multiplyScalar(CONFIG.separationForce * delta);
            vel.add(diff);
          }
        }

        pos.add(vel.clone().multiplyScalar(delta));

        // Xoay theo hướng vận tốc
        rotHelper.position.copy(pos);
        rotHelper.lookAt(lookTarget);
        quaternions.current[i].slerp(rotHelper.quaternion, rotAlpha);
      } else if (!isSpiderman) {
        // FIST và OPEN_PALM: Exponential Lerp vị trí và slerp góc nhìn tiếp tuyến
        pos.lerp(target, expAlpha);
        vel.multiplyScalar(0.85);

        rotHelper.position.copy(pos);
        rotHelper.lookAt(lookTarget);
        quaternions.current[i].slerp(rotHelper.quaternion, rotAlpha);
      }

      // Cập nhật ma trận
      dummy.position.copy(pos);
      dummy.quaternion.copy(quaternions.current[i]);
      dummy.scale.set(scaleX, scaleY, scaleZ);
      dummy.updateMatrix();

      meshRef.current.setMatrixAt(i, dummy.matrix);

      // Cập nhật hào quang Kiếm khí Aura
      if (auraRef.current) {
        const auraActive =
          gestureMode === 'SPIDERMAN'
            ? true
            : Math.sin(time * 18 + i * 0.5) > 0.1;

        if (auraActive) {
          const auraScale = gestureMode === 'SPIDERMAN' ? 1.25 : 1.15;
          dummy.scale.set(scaleX * auraScale, scaleY * auraScale, scaleZ * auraScale);
        } else {
          dummy.scale.set(0, 0, 0);
        }
        dummy.updateMatrix();
        auraRef.current.setMatrixAt(i, dummy.matrix);
      }
    }

    // Ẩn các thanh kiếm vượt quá số lượng cấu hình
    for (let i = config.swordCount; i < MAX_SWORDS; i++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
      if (auraRef.current) {
        auraRef.current.setMatrixAt(i, dummy.matrix);
      }
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
    if (auraRef.current) {
      auraRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Đàn kiếm Thanh Trúc Phong Vân Kiếm */}
      <instancedMesh
        ref={meshRef}
        args={[geometry, material, MAX_SWORDS]}
        frustumCulled={false}
      />
      {/* Lớp khí kiếm Aura phát sáng */}
      <instancedMesh
        ref={auraRef}
        args={[auraGeometry, auraMaterial, MAX_SWORDS]}
        frustumCulled={false}
      />
    </group>
  );
}
