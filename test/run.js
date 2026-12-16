// Chạy bộ test chính bằng node:test, mỗi tệp một tiến trình, lần lượt từng tệp.
// Trên Windows bỏ các tệp giả lập chương trình bằng script bash hoặc chạy /bin/sh (tính năng chỉ có trên macOS/Linux).
const { spawnSync } = require('child_process');
const path = require('path');

const FILES = [
  'uiauthtest.js',
  'reqguardtest.js',
  'smoketest.js',
  'hinttest.js',
  'mdtest.js',
  'syscmdtest.js',
  'learntest.js',
  'websearchtest.js',
  'streamtest.js',
  'convtest.js',
  'policytest.js',
  'artviewtest.js',
  'memtest.js',
  'grouptest.js',
  'seotest.js',
  'cloudurltest.js',
  'ciplantest.js',
  'pluginuitest.js',
  'directaitest.js',
  'assistanttest.js',
  'projtest.js',
  'plugintest.js',
  'importtest.js',
  'flowtest.js',
  'codetest.js',
  'newtest.js',
  'selftest.js',
  'creatortest.js',
  'buildhubtest.js',
  'remotetest.js',
  'zoomtest.js',
  'vpstest.js',
  'termtest.js',
];
const POSIX_ONLY = new Set([
  'newtest.js', // claude giả là script bash
  'creatortest.js', // claude giả là script bash
  'remotetest.js', // cài RustDesk bằng brew, mở bằng open (macOS)
  'zoomtest.js', // npm giả là script bash
  'termtest.js', // terminal chạy /bin/sh
  'vpstest.js', // ssh, crontab giả là script bash
]);

const files = FILES.filter((f) => process.platform !== 'win32' || !POSIX_ONLY.has(f)).map((f) =>
  path.join(__dirname, f),
);
// Test không được đụng config.json thật của người phát triển ở gốc repo (mỗi test dùng SHUB_CONFIG riêng).
const fs = require('fs');
const CFG = path.join(__dirname, '..', 'config.json');
const read = () => (fs.existsSync(CFG) ? fs.readFileSync(CFG, 'utf8') : null);
const before = read();

const r = spawnSync(process.execPath, ['--test', '--test-concurrency=1', ...files], { stdio: 'inherit' });
if (read() !== before) {
  console.error('\nconfig.json ở gốc repo đã bị test thay đổi hoặc xoá.');
  process.exit(1);
}
process.exit(r.status === null ? 1 : r.status);
