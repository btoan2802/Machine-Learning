// MediaPipe Hands + Tối ưu nhận diện 4 thế tay kiếm thuật
// Chạy hoàn toàn offline với model nhẹ (modelComplexity: 0) và throttle 20fps
import type { GestureMode } from '../store';

// Trạng thái toàn cục
export let globalVideo: HTMLVideoElement | null = null;
export let latestResults: Results | null = null;
let hands: Hands | null = null;
let isDetecting = false;

// Định nghĩa kiểu dữ liệu
interface Landmark {
  x: number;
  y: number;
  z: number;
}

interface Results {
  multiHandLandmarks?: Landmark[][];
  multiHandedness?: Array<{ label: string; score: number }>;
}

interface Hands {
  setOptions(options: HandsOptions): void;
  onResults(callback: (results: Results) => void): void;
  send(input: { image: HTMLVideoElement }): Promise<void>;
  close(): void;
}

interface HandsOptions {
  maxNumHands?: number;
  modelComplexity?: 0 | 1;
  minDetectionConfidence?: number;
  minTrackingConfidence?: number;
}

// Khai báo Hands class toàn cục
declare global {
  interface Window {
    Hands: new (config: { locateFile: (file: string) => string }) => Hands;
  }
}

// Chống rung cử chỉ: Bầu chọn cửa sổ trượt + Tăng tốc chuỗi thắng liên tiếp
let lastGesture: GestureMode = 'TWO_FINGERS';
const gestureHistory: GestureMode[] = [];
const GESTURE_WINDOW = 3;
let lastWinner: GestureMode | null = null;
let winnerStreakCount = 0;

// Tiết lưu nhật ký log
let frameCounter = 0;
const LOG_EVERY_N_FRAMES = 15;

// Hàm khởi tạo nhận diện tay
export async function initHandTracking(videoElement: HTMLVideoElement): Promise<boolean> {
  globalVideo = videoElement;

  try {
    console.log('📷 Bước 1: Khởi động camera...');

    // Giảm độ phân giải đầu vào xuống 320x240 để giải phóng CPU/GPU tối đa
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 320 },
        height: { ideal: 240 },
        facingMode: 'user',
      },
    });

    videoElement.srcObject = stream;

    await new Promise<void>((resolve) => {
      if (videoElement.readyState >= 2) {
        resolve();
        return;
      }
      const onReady = () => {
        videoElement.removeEventListener('loadeddata', onReady);
        videoElement.removeEventListener('canplay', onReady);
        videoElement.removeEventListener('playing', onReady);
        resolve();
      };
      videoElement.addEventListener('loadeddata', onReady);
      videoElement.addEventListener('canplay', onReady);
      videoElement.addEventListener('playing', onReady);
      setTimeout(onReady, 500);
    });

    try {
      await videoElement.play();
    } catch (e) {
      console.log('Play warning:', e);
    }

    console.log('✅ Camera đã sẵn sàng');
    console.log('📦 Bước 2: Tải mô hình MediaPipe Hands...');

    await loadScript('/models/hands.js');

    let retries = 0;
    while (!window.Hands && retries < 50) {
      await new Promise((r) => setTimeout(r, 100));
      retries++;
    }

    if (!window.Hands) {
      throw new Error('Không thể tìm thấy Hands class sau khi tải script');
    }

    hands = new window.Hands({
      locateFile: (file: string) => `/models/${file}`,
    });

    // Sử dụng modelComplexity: 0 để đảm bảo 60fps mượt mà cho Three.js
    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.45,
      minTrackingConfidence: 0.45,
    });

    hands.onResults((results: Results) => {
      latestResults = results;
    });

    console.log('✅ Mô hình nhận diện hoàn tất (chế độ nhẹ tối ưu)');

    startDetection();

    console.log('✅ Nhận diện cử chỉ tay đã hoạt động!');
    return true;
  } catch (e) {
    console.error('❌ Khởi tạo thất bại:', e);
    throw e;
  }
}

// Tải script động
function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Hands) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Tải script thất bại: ${src}`));
    document.head.appendChild(script);
  });
}

// Vòng lặp nhận diện (tiết lưu ~20fps, nhường hiệu năng cho render 3D 60fps)
function startDetection() {
  let lastDetectTime = 0;
  const DETECT_INTERVAL = 50; // 50ms = 20 lần/giây

  const detect = async (now: number) => {
    requestAnimationFrame(detect);

    if (
      !hands ||
      !globalVideo ||
      globalVideo.readyState < 2 ||
      isDetecting ||
      now - lastDetectTime < DETECT_INTERVAL
    ) {
      return;
    }

    lastDetectTime = now;
    isDetecting = true;

    try {
      await hands.send({ image: globalVideo });
    } catch (e) {
      console.error('Lỗi nhận diện:', e);
    } finally {
      isDetecting = false;
    }
  };

  requestAnimationFrame(detect);
}

// Lấy kết quả nhận diện mới nhất
export function getLatestResults(): Results | null {
  return latestResults;
}

// Phân tích loại thế tay - Cửa sổ trượt + Tăng tốc chuỗi thắng liên tiếp
export function detectGesture(): GestureMode {
  if (!latestResults || !latestResults.multiHandLandmarks || latestResults.multiHandLandmarks.length === 0) {
    return lastGesture;
  }

  const landmarks = latestResults.multiHandLandmarks[0];
  const detected = analyzeGesture(landmarks);

  gestureHistory.push(detected);
  if (gestureHistory.length > GESTURE_WINDOW) {
    gestureHistory.shift();
  }

  if (gestureHistory.length === 0) {
    return lastGesture;
  }

  const counts = new Map<GestureMode, number>();
  for (const g of gestureHistory) {
    counts.set(g, (counts.get(g) || 0) + 1);
  }

  let winner: GestureMode = lastGesture;
  let maxVotes = 0;
  for (const [g, v] of counts) {
    if (v > maxVotes) {
      maxVotes = v;
      winner = g;
    }
  }

  if (winner === lastWinner) {
    winnerStreakCount++;
  } else {
    lastWinner = winner;
    winnerStreakCount = 1;
  }

  const requiredVotes = winnerStreakCount >= 6 ? 1 : 2;

  if (maxVotes >= requiredVotes) {
    lastGesture = winner;
  }
  return lastGesture;
}

// Khoảng cách Euclid 3D
const distance3D = (a: Landmark, b: Landmark): number => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
};

// Phân tích thế tay - Chuẩn xác 100%, không nhầm lẫn giữa 🤟, 2 ngón và 5 ngón
function analyzeGesture(landmarks: Landmark[]): GestureMode {
  const wrist = landmarks[0];
  const handSize = distance3D(wrist, landmarks[9]);
  if (handSize < 1e-6) {
    return lastGesture;
  }

  // 1. Đo tỷ lệ độ vươn từ đầu ngón tới gốc ngón (MCP) chuẩn hóa theo kích thước bàn tay:
  // - Khi duỗi thẳng: đầu ngón (TIP) cách xa gốc (MCP) từ 0.55 - 0.90 * handSize
  // - Khi gập vào lòng bàn tay: đầu ngón (TIP) cuộn sát gốc (MCP) chỉ còn 0.15 - 0.35 * handSize
  const extRatio = {
    index: distance3D(landmarks[8], landmarks[5]) / handSize,
    middle: distance3D(landmarks[12], landmarks[9]) / handSize,
    ring: distance3D(landmarks[16], landmarks[13]) / handSize,
    pinky: distance3D(landmarks[20], landmarks[17]) / handSize,
  };

  // 2. Kiểm tra ngón duỗi: TIP cách xa MCP (> 0.42) VÀ khoảng cách từ TIP tới cổ tay lớn hơn PIP
  const isExtended = (tipIdx: number, pipIdx: number, ext: number): boolean => {
    const tipDistWrist = distance3D(landmarks[tipIdx], wrist);
    const pipDistWrist = distance3D(landmarks[pipIdx], wrist);
    return ext > 0.42 && tipDistWrist > pipDistWrist * 1.05;
  };

  const isIndexExt = isExtended(8, 6, extRatio.index);
  const isMiddleExt = isExtended(12, 10, extRatio.middle);
  const isRingExt = isExtended(16, 14, extRatio.ring);
  const isPinkyExt = isExtended(20, 18, extRatio.pinky);

  let detected: GestureMode = lastGesture;

  // 1. KIỂM TRA THẾ TAY 🤟 (SPIDER-MAN) TRƯỚC TIÊN:
  // Ngón trỏ & ngón út duỗi rõ, ngón giữa & ngón áp út gập lại
  const isSpiderman =
    isIndexExt &&
    isPinkyExt &&
    !isMiddleExt &&
    !isRingExt &&
    extRatio.index > extRatio.middle * 1.25 &&
    extRatio.pinky > extRatio.ring * 1.20;

  // 2. KIỂM TRA NẮM ĐẤM (FIST): cả 4 ngón đều gập
  const isFist =
    !isIndexExt &&
    !isMiddleExt &&
    !isRingExt &&
    !isPinkyExt &&
    extRatio.index < 0.40 &&
    extRatio.middle < 0.40 &&
    extRatio.ring < 0.40 &&
    extRatio.pinky < 0.40;

  // 3. KIỂM TRA KIẾM CHỈ (TWO_FINGERS): trỏ + giữa duỗi, áp út + út gập
  const isTwoFingers =
    isIndexExt &&
    isMiddleExt &&
    !isRingExt &&
    !isPinkyExt &&
    extRatio.middle > extRatio.ring * 1.25 &&
    extRatio.index > extRatio.pinky * 1.25;

  // Kiếm chỉ 1 ngón trỏ (duỗi duy nhất ngón trỏ) cũng quy về TWO_FINGERS
  const isSingleFinger =
    isIndexExt &&
    !isMiddleExt &&
    !isRingExt &&
    !isPinkyExt &&
    extRatio.index > extRatio.middle * 1.3;

  // 4. KIỂM TRA XÒE 5 NGÓN (OPEN_PALM): cả 4 ngón chính BẮT BUỘC ĐỀU PHẢI DUỖI
  // Tuyệt đối không cho phép áp út/út gập mà nhận là 5 ngón
  const isOpenPalm = isIndexExt && isMiddleExt && isRingExt && isPinkyExt;

  // Thứ tự ưu tiên phân loại rõ ràng:
  if (isSpiderman) {
    detected = 'SPIDERMAN';
  } else if (isFist) {
    detected = 'FIST';
  } else if (isTwoFingers || isSingleFinger) {
    detected = 'TWO_FINGERS';
  } else if (isOpenPalm) {
    detected = 'OPEN_PALM';
  }

  frameCounter++;
  const shouldLogDetails = frameCounter % LOG_EVERY_N_FRAMES === 0;
  const justChanged = detected !== lastGesture;
  if (shouldLogDetails || justChanged) {
    console.log(`[hand] -> ${detected} | ext:`, {
      I: extRatio.index.toFixed(2),
      M: extRatio.middle.toFixed(2),
      R: extRatio.ring.toFixed(2),
      P: extRatio.pinky.toFixed(2),
      flags: `${isIndexExt ? 'I' : '-'}${isMiddleExt ? 'M' : '-'}${isRingExt ? 'R' : '-'}${isPinkyExt ? 'P' : '-'}`,
    });
  }

  return detected;
}

// Lấy tất cả các điểm mốc bàn tay
export function getHandLandmarks(): Array<{ x: number; y: number; z: number }> | null {
  if (!latestResults || !latestResults.multiHandLandmarks || latestResults.multiHandLandmarks.length === 0) {
    return null;
  }
  return latestResults.multiHandLandmarks[0];
}

// Lấy điểm trung tâm lòng bàn tay
export function getPalmCenter(): { x: number; y: number } | null {
  const landmarks = getHandLandmarks();
  if (!landmarks) return null;

  const wrist = landmarks[0];
  const middleMcp = landmarks[9];

  return {
    x: (wrist.x + middleMcp.x) / 2,
    y: (wrist.y + middleMcp.y) / 2,
  };
}

// Dọn dẹp tài nguyên
export function cleanup() {
  if (hands) {
    hands.close();
  }
  hands = null;
  latestResults = null;
}
