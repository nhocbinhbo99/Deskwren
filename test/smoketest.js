// Kiểm tra nhanh, chạy được trên mọi hệ điều hành (kể cả Windows):
// bật máy chủ với workspace tạm, chờ máy chủ sẵn sàng, mở các trang và API chính.
const { spawn } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const PORT = require('./testport.js')();
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-'));
const cfg = path.join(T, 'config.json');
fs.writeFileSync(cfg, JSON.stringify({ port: PORT, workspace: path.join(T, 'ws') }));
const srv = spawn(process.execPath, ['src/server.js'], {
  cwd: path.join(__dirname, '..'),
  env: { ...process.env, SHUB_CONFIG: cfg, SHUB_NO_TIMER: '1' },
  stdio: 'inherit',
});
const base = `http://127.0.0.1:${PORT}`;
const done = (code) => {
  srv.kill();
  process.exit(code);
};
(async () => {
  let up = false;
  for (let i = 0; i < 60 && !up; i++) {
    await new Promise((r) => setTimeout(r, 500));
    try {
      up = (await fetch(base + '/api/env')).ok;
    } catch {}
  }
  if (!up) {
    console.log('FAIL máy chủ không khởi động');
    return done(1);
  }
  let fail = 0;
  for (const p of ['/', '/chat.html', '/apps.html', '/code.html', '/brand.css', '/studionav.js', '/api/env']) {
    const r = await fetch(base + p);
    const ok = r.status === 200;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${p} ${r.status}`);
    if (!ok) fail++;
  }
  // Trang web khác gọi /api (trình duyệt gửi Sec-Fetch-Site: cross-site) thì bị chặn
  const cross = await new Promise((res, rej) =>
    require('http')
      .get(base + '/api/env', { headers: { 'Sec-Fetch-Site': 'cross-site' } }, (r) => (r.resume(), res(r.statusCode)))
      .on('error', rej),
  );
  console.log(`${cross === 403 ? 'ok  ' : 'FAIL'} /api/env từ trang web khác ${cross}`);
  if (cross !== 403) fail++;
  console.log(fail ? `${fail} lỗi` : 'SMOKE OK');
  done(fail ? 1 : 0);
})().catch((e) => {
  console.log('FAIL', e.message);
  done(1);
});
