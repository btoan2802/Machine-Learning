// Chỉ Gian Vạn Kiếm - Tiến trình chính Electron (tác giả: Btoan)
// Đăng ký giao thức tùy chỉnh app:// trỏ vào dist/ để giải quyết đường dẫn tuyệt đối (/models/...)
const { app, BrowserWindow, session, protocol, net } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const DIST_DIR = path.join(__dirname, '..', 'dist');

// Cho phép video tự động phát (cần thiết cho khung hình camera)
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// Đăng ký giao thức app:// bảo mật trước khi app ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
      bypassCSP: true,
    },
  },
]);

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'Chỉ Gian Vạn Kiếm',
    autoHideMenuBar: true,
    backgroundColor: '#000011',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.loadURL('app://app/index.html');
  return win;
}

app.whenReady().then(() => {
  // Cấp quyền camera và media cho getUserMedia
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    const allowed = ['media', 'display-capture', 'fullscreen', 'pointerLock'];
    callback(allowed.includes(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
    return ['media', 'display-capture'].includes(permission);
  });

  // Giao thức app:// phục vụ file tĩnh từ thư mục dist
  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url);
    let relPath = decodeURIComponent(pathname);
    if (relPath === '/' || relPath === '') relPath = '/index.html';

    const filePath = path.normalize(path.join(DIST_DIR, relPath));
    // Chống truy cập vượt ra ngoài thư mục dist
    if (!filePath.startsWith(DIST_DIR + path.sep) && filePath !== DIST_DIR) {
      return new Response('Forbidden', { status: 403 });
    }
    return net.fetch(pathToFileURL(filePath).toString());
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
