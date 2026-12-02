import { Canvas } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { Scene } from './components/Scene';
import { SettingsMenu } from './components/SettingsMenu';
import { initHandTracking } from './services/HandTrackingService';
import { useHandStore, FORMATION_META } from './store';
import { OrientationGuard } from './components/OrientationGuard';
import './index.css';

function StatusIndicator() {
  const isTracking = useHandStore((state) => state.isTracking);
  const gestureMode = useHandStore((state) => state.gestureMode);

  const getModeText = () => {
    if (!isTracking) return '⏳ Đang chờ cử chỉ tay...';
    const meta = FORMATION_META[gestureMode];
    return `${meta.emoji} ${meta.name}`;
  };

  const getModeColor = () => {
    if (!isTracking) return '#ff6666';
    return FORMATION_META[gestureMode].color;
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: '10px',
        left: '10px',
        padding: '8px 16px',
        background: 'rgba(0, 0, 0, 0.5)',
        borderRadius: '20px',
        color: getModeColor(),
        fontSize: '12px',
        zIndex: 100,
        transition: 'color 0.3s',
      }}
    >
      {getModeText()}
    </div>
  );
}

function UI() {
  const gestureMode = useHandStore((state) => state.gestureMode);
  const isTracking = useHandStore((state) => state.isTracking);
  const useMouse = useHandStore((state) => state.useMouse);

  const getColor = () => {
    if (!isTracking) return '#00ff88';
    return FORMATION_META[gestureMode].color;
  };

  const getHint = () => {
    const meta = FORMATION_META[gestureMode];
    if (!isTracking) {
      return useMouse
        ? '🖱️ Di chuyển chuột để điều khiển · Click chuột để chuyển kiếm trận'
        : '👋 Hãy giơ tay trước camera hoặc di chuột để kích hoạt kiếm trận...';
    }
    return `${meta.emoji} ${meta.name} · ${meta.desc}`;
  };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '30px',
        left: '50%',
        transform: 'translateX(-50%)',
        textAlign: 'center',
        zIndex: 100,
        color: '#fff',
        textShadow: '0 0 10px #00ff88',
      }}
    >
      <h1
        style={{
          fontSize: '28px',
          marginBottom: '8px',
          color: getColor(),
          transition: 'color 0.3s',
          letterSpacing: '2px',
        }}
      >
        Chỉ Gian Vạn Kiếm
      </h1>
      <p style={{ fontSize: '14px', opacity: 0.85 }}>{getHint()}</p>
    </div>
  );
}

function LoadingScreen({ step, message }: { step: string; message: string }) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 17, 0.95)',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          textAlign: 'center',
          padding: '40px 60px',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, rgba(0, 255, 136, 0.1), rgba(0, 100, 200, 0.1))',
          border: '1px solid rgba(0, 255, 136, 0.3)',
          boxShadow: '0 0 40px rgba(0, 255, 136, 0.2)',
        }}
      >
        <div
          style={{
            width: '50px',
            height: '50px',
            margin: '0 auto 20px',
            border: '3px solid rgba(0, 255, 136, 0.3)',
            borderTopColor: '#00ff88',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }}
        />
        <h2 style={{ color: '#00ff88', fontSize: '24px', marginBottom: '15px' }}>
          🗡️ Chỉ Gian Vạn Kiếm
        </h2>
        <p style={{ color: '#00ff88', fontSize: '12px', marginBottom: '8px' }}>{step}</p>
        <p style={{ color: '#aaa', fontSize: '14px' }}>{message}</p>
      </div>
    </div>
  );
}

function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 17, 0.95)',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          textAlign: 'center',
          padding: '40px 60px',
          borderRadius: '20px',
          background: 'linear-gradient(135deg, rgba(255, 100, 100, 0.1), rgba(200, 50, 50, 0.1))',
          border: '1px solid rgba(255, 100, 100, 0.3)',
        }}
      >
        <h2 style={{ color: '#ff6666', fontSize: '24px', marginBottom: '15px' }}>
          ⚠️ Khởi tạo thất bại
        </h2>
        <p style={{ color: '#aaa', fontSize: '14px', marginBottom: '20px' }}>{message}</p>
        <button
          onClick={onRetry}
          style={{
            padding: '10px 30px',
            fontSize: '14px',
            background: 'rgba(0, 255, 136, 0.2)',
            border: '1px solid #00ff88',
            borderRadius: '20px',
            color: '#00ff88',
            cursor: 'pointer',
          }}
        >
          Thử lại
        </button>
      </div>
    </div>
  );
}

function WebcamView({ onReady }: { onReady: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadingStep, setLoadingStep] = useState('Đang khởi tạo...');
  const [loadingMsg, setLoadingMsg] = useState('Vui lòng chờ giây lát');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const init = async () => {
    if (!videoRef.current) return;
    
    setStatus('loading');
    setLoadingStep('Bước 1/3');
    setLoadingMsg('Đang yêu cầu quyền truy cập camera...');
    
    try {
      const originalLog = console.log;
      console.log = (...args) => {
        originalLog.apply(console, args);
        const msg = args.join(' ');
        if (msg.includes('Step 1') || msg.includes('camera') || msg.includes('Camera')) {
          setLoadingStep('Bước 1/3');
          setLoadingMsg('Đang yêu cầu quyền truy cập camera...');
        } else if (msg.includes('Step 2') || msg.includes('mô hình') || msg.includes('MediaPipe')) {
          setLoadingStep('Bước 2/3');
          setLoadingMsg('Đang tải mô hình nhận diện cử chỉ MediaPipe...');
        } else if (msg.includes('hoàn tất') || msg.includes('hoạt động')) {
          setLoadingStep('Bước 3/3');
          setLoadingMsg('Khởi tạo hoàn tất!');
        }
      };
      
      const success = await initHandTracking(videoRef.current);
      console.log = originalLog;
      
      if (success) {
        setStatus('ready');
        onReady();
      } else {
        setStatus('error');
        setErrorMsg('Không thể khởi tạo nhận diện cử chỉ, vui lòng kiểm tra quyền truy cập camera');
      }
    } catch (e) {
      console.error('Init error:', e);
      setStatus('error');
      setErrorMsg(e instanceof Error ? e.message : 'Khởi tạo thất bại');
    }
  };

  useEffect(() => {
    init();
  }, []);

  return (
    <>
      <video
        ref={videoRef}
        style={{
          position: 'fixed',
          top: '10px',
          right: '10px',
          width: '120px',
          height: '90px',
          borderRadius: '8px',
          border: `2px solid ${
            status === 'error' ? 'rgba(255, 100, 100, 0.8)' : 
            status === 'ready' ? 'rgba(0, 255, 136, 0.5)' : 'rgba(255, 200, 100, 0.5)'
          }`,
          transform: 'scaleX(-1)',
          zIndex: 100,
          objectFit: 'cover',
        }}
        autoPlay
        playsInline
        muted
      />
      {status === 'loading' && (
        <LoadingScreen step={loadingStep} message={loadingMsg} />
      )}
      {status === 'error' && (
        <ErrorScreen message={errorMsg} onRetry={init} />
      )}
    </>
  );
}

function App() {
  const [isReady, setIsReady] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Phím Tab để bật/tắt bảng cấu hình
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        setIsSettingsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  return (
    <OrientationGuard>
      <div style={{ width: '100vw', height: '100vh' }}>
        <WebcamView onReady={() => setIsReady(true)} />

        <Canvas
          camera={{ position: [0, 3, 35], fov: 60 }}
          dpr={[1, 2]}
          gl={{ antialias: false, alpha: true }}
        >
          <Scene />
        </Canvas>

        {isReady && (
          <>
            <StatusIndicator />
            <UI />
            <SettingsMenu
              isOpen={isSettingsOpen}
              onClose={() => setIsSettingsOpen(false)}
            />
          </>
        )}
      </div>
    </OrientationGuard>
  );
}

export default App;
