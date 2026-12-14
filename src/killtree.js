// Dừng một tiến trình con cùng mọi tiến trình nó sinh ra.
// macOS/Linux: tiến trình chạy với detached (nhóm riêng) nên gửi tín hiệu cho cả nhóm (-pid).
// Windows: không có nhóm tiến trình, dùng taskkill /T để dừng cả cây.
const { spawnSync } = require('child_process');

module.exports = function killTree(p, signal = 'SIGKILL') {
  if (!p || !p.pid) return;
  if (process.platform === 'win32') {
    try {
      spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
    } catch {}
    return;
  }
  try {
    process.kill(-p.pid, signal);
  } catch {
    try {
      p.kill(signal);
    } catch {}
  }
};
