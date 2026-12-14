// Test chốt chặn đầu vào của máy chủ (src/reqguard.js): Host, Origin, tiện ích, Sec-Fetch-Site.
const { allowed } = require('../src/reqguard.js');
let pass = 0,
  fail = 0;
const ok = (c, m) => {
  c ? pass++ : (fail++, console.log('FAIL', m));
  if (c) console.log('ok  ', m);
};
const H = (h = {}) => ({ host: '127.0.0.1:4777', ...h });
const ext = (p) => p === '/api/browser/pair';
const EXT = 'chrome-extension://abcdefghijklmnopabcdefghijklmnop';

ok(allowed({ pathname: '/api/apps', headers: H() }), 'GET không Origin (công cụ dòng lệnh) được phép');
ok(!allowed({ pathname: '/api/apps', headers: { host: 'evil.example:4777' } }), 'Host lạ (DNS rebinding) bị chặn');
ok(allowed({ pathname: '/', headers: { host: 'localhost' } }), 'Host localhost không cổng được phép');
ok(
  !allowed({ method: 'POST', pathname: '/api/run', headers: H({ origin: 'https://evil.example' }) }),
  'POST từ trang lạ bị chặn',
);
ok(
  allowed({ method: 'POST', pathname: '/api/run', headers: H({ origin: 'http://127.0.0.1:4777' }) }),
  'POST từ giao diện Deskwren được phép',
);
ok(allowed({ method: 'POST', pathname: '/mcp', headers: H() }), 'POST không Origin (cổng MCP) được phép');

// Sec-Fetch-Site
ok(
  !allowed({ pathname: '/api/apps', headers: H({ 'sec-fetch-site': 'cross-site' }) }),
  'GET /api từ trang web khác (cross-site) bị chặn',
);
ok(
  !allowed({
    pathname: '/api/ai/library',
    headers: H({ 'sec-fetch-site': 'cross-site', origin: 'https://evil.example' }),
  }),
  'GET /api cross-site kèm Origin lạ bị chặn',
);
ok(
  allowed({ pathname: '/api/apps', headers: H({ 'sec-fetch-site': 'same-origin' }) }),
  'GET /api từ chính giao diện (same-origin) được phép',
);
ok(allowed({ pathname: '/api/apps', headers: H({ 'sec-fetch-site': 'none' }) }), 'mở thẳng địa chỉ (none) được phép');
ok(
  allowed({ pathname: '/api/apps', headers: H({ 'sec-fetch-site': 'same-site' }) }),
  'app nhúng ở cổng khác của máy này (same-site) được phép',
);
ok(
  allowed({ pathname: '/chat.html', headers: H({ 'sec-fetch-site': 'cross-site' }) }),
  'trang tĩnh mở từ link ngoài vẫn xem được',
);

// Tiện ích trình duyệt
ok(
  allowed({ method: 'POST', pathname: '/api/browser/pair', headers: H({ origin: EXT }), extPath: ext }),
  'tiện ích gọi đường dành riêng được phép',
);
ok(
  !allowed({ method: 'POST', pathname: '/api/run', headers: H({ origin: EXT }), extPath: ext }),
  'tiện ích gọi đường khác bị chặn',
);
ok(!allowed({ pathname: '/api/apps', headers: H({ origin: EXT }), extPath: ext }), 'tiện ích GET đường khác bị chặn');
ok(
  !allowed({ pathname: '/api/browser/pair', headers: H({ origin: 'chrome-extension://x' }), extPath: ext }),
  'mã tiện ích sai dạng bị chặn',
);

console.log(`\n${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
