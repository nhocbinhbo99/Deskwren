// Test Thư viện plugin của Deskwren: nạp deskwren-plugin.json, plugin cất trong thư viện (lazy), deskwren_find / deskwren_run,
// tự cất lại khi rảnh, tắt plugin, plugin người dùng cài, cổng MCP theo bộ lệnh (all / lean / compact). Không cần mạng.
const fs = require('fs');
const os = require('os');
const path = require('path');
const AI = require('../public/aicore.js');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'shubplug-'));
const WS = path.join(T, 'ws');
let pass = 0,
  fail = 0;
const ok = (c, m) => {
  c ? pass++ : (fail++, console.log('FAIL', m));
  if (c) console.log('ok  ', m);
};

(async () => {
  const json = (res, code, obj) => {
    res.code = code;
    res.body = obj;
  };
  const body = async (req) => req.data || {};
  // plugin người dùng tự cài: một plugin mới + một plugin trùng id plugin đi kèm (không được ghi đè)
  const UP = path.join(WS, 'deskwren-studio', 'plugins');
  fs.mkdirSync(path.join(UP, 'demo'), { recursive: true });
  fs.mkdirSync(path.join(UP, 'vps'), { recursive: true });
  fs.mkdirSync(path.join(UP, 'Bad Id'), { recursive: true });
  fs.writeFileSync(
    path.join(UP, 'demo', 'deskwren-plugin.json'),
    JSON.stringify({
      id: 'demo',
      name: 'Demo',
      description: 'Plugin thử in báo cáo dài',
      tools: ['demo_long', 'BAD-NAME'],
      run: { idleMinutes: 5 },
    }),
  );
  fs.writeFileSync(
    path.join(UP, 'vps', 'deskwren-plugin.json'),
    JSON.stringify({ id: 'vps', name: 'VPS giả', tools: ['demo_long'] }),
  );
  fs.writeFileSync(path.join(UP, 'Bad Id', 'deskwren-plugin.json'), JSON.stringify({ id: 'Bad Id', tools: [] }));

  const ai = require('../src/assistant')({
    WS,
    cfg: { port: 1 },
    json,
    body,
    ROOT: path.join(__dirname, '..'),
    fetchImpl: async () => {
      throw new Error('offline');
    },
  });
  ai.register([
    {
      name: 'demo_long',
      title: 'Báo cáo dài',
      access: 'read',
      plugin: 'shub',
      description: 'In một báo cáo rất dài',
      inputSchema: { type: 'object', properties: {} },
      async run() {
        return 'x'.repeat(9000) + 'HẾT';
      },
    },
  ]);
  let t = Date.now();
  const now = () => t;
  const lib = require('../src/plugins')({ WS, ROOT: path.join(__dirname, '..'), json, body, ai, now });
  const call = async (r, data) => {
    const res = {};
    await lib({ method: data ? 'POST' : 'GET', data }, res, new URL('http://x' + r));
    return res.body;
  };
  const names = async () => (await ai.allTools(true)).reduce((m, d) => ((m[d.name] = d), m), {});

  // nạp
  const list = (await call('/api/plugins')).plugins;
  ok(
    list.length === 11 &&
      ['vps', 'ci', 'zoom', 'creator', 'seo', 'gpu', 'remote', 'desktop', 'browser', 'terminal', 'demo'].every((id) =>
        list.some((p) => p.id === id),
      ),
    'nạp 10 plugin đi kèm + 1 plugin người dùng cài',
  );
  ok(
    list.find((p) => p.id === 'vps').name === 'S VPS' && list.find((p) => p.id === 'vps').source === 'builtin',
    'plugin người dùng không ghi đè plugin đi kèm cùng id',
  );
  ok(
    !list.some((p) => p.id === 'Bad Id') && list.find((p) => p.id === 'demo').tools.join() === 'demo_long',
    'bỏ manifest sai id, bỏ tên lệnh sai',
  );
  ok(
    list.find((p) => p.id === 'vps').available === 5 && !list.find((p) => p.id === 'vps').missing.length,
    'đếm lệnh có thật của từng plugin',
  );
  ok(
    AI.unwrapRun('deskwren_run', { name: 'a', arguments: [1] }).input &&
      !Array.isArray(AI.unwrapRun('deskwren_run', { name: 'a', arguments: [1] }).input) &&
      AI.unwrapRun('vps_status', {}) === null,
    'mở gói deskwren_run an toàn',
  );

  // cất trong thư viện
  let d = await names();
  ok(
    d.vps_status.lazy &&
      d.vps_status.lib === 'vps' &&
      !d.hub_status.lazy &&
      d.deskwren_find &&
      d.deskwren_run &&
      d.deskwren_find.root,
    'lệnh plugin cất trong thư viện (lazy), lệnh lõi và lệnh gốc luôn hiện',
  );
  ok(
    /S VPS \(vps\)/.test(d.deskwren_find.description) && /Deskwren CI/.test(d.deskwren_find.description),
    'deskwren_find kể tên các plugin cho model biết mà tìm',
  );
  const shown = Object.values(d).filter((x) => !x.lazy).length;
  const all = Object.keys(d).length;
  ok(shown * 2 <= all, `danh sách gửi model gọn hơn: ${shown}/${all} lệnh`);

  // tìm và gọi
  let r = await ai.callTool('deskwren_find', { q: 'xem log vps' }, { mode: 'edit' });
  ok(
    !r.isError && JSON.parse(r.text)[0].name === 'vps_logs' && JSON.parse(r.text)[0].input,
    'deskwren_find "xem log vps" → vps_logs kèm tham số',
  );
  d = await names();
  ok(
    !d.vps_status.lazy && d.ci_status.lazy,
    'tìm thấy thì plugin đó "đang dùng": lệnh hiện thẳng cho model, plugin khác vẫn cất',
  );
  t += 11 * 60000;
  d = await names();
  ok(d.vps_status.lazy, 'rảnh quá 10 phút: cất lại vào thư viện');
  r = await ai.callTool('deskwren_run', { name: 'demo_long' }, { mode: 'edit' });
  ok(
    r.text.length < 4200 && /còn 5003 ký tự, gọi lại deskwren_run với offset 4000/.test(r.text),
    'deskwren_run cắt kết quả dài 4.000 ký tự, chỉ cách đọc tiếp',
  );
  r = await ai.callTool('deskwren_run', { name: 'demo_long', offset: 8000 }, { mode: 'edit' });
  ok(/HẾT$/.test(r.text) && r.text.length === 1003, 'đọc tiếp bằng offset tới hết');
  ok(!(await names()).demo_long.lazy, 'gọi lệnh qua deskwren_run cũng đánh dấu plugin đang dùng');
  r = await ai.callTool('deskwren_run', { name: 'vps_deploy', arguments: { server: 'x' } }, { mode: 'edit' });
  ok(
    r.isError && /cần người dùng đồng ý/.test(r.text),
    'deskwren_run vẫn theo quyền của lệnh bên trong (lệnh lớn phải hỏi người dùng)',
  );
  r = await ai.callTool('deskwren_run', { name: 'deskwren_run' }, { mode: 'edit' });
  ok(r.isError, 'không cho deskwren_run lồng nhau');

  // tắt plugin
  await call('/api/plugins/toggle', { id: 'zoom', enabled: false });
  d = await names();
  ok(
    !d.zoom_status && (await ai.allTools(true, { includeOff: true })).some((x) => x.name === 'zoom_status'),
    'tắt plugin: lệnh không đưa cho AI (màn quản lý vẫn thấy)',
  );
  r = await ai.callTool('zoom_status', {}, { mode: 'edit' });
  ok(r.isError && /đang tắt ở Thư viện/.test(r.text), 'gọi lệnh của plugin đã tắt bị từ chối');
  r = await ai.callTool('deskwren_find', { q: 'zoom' }, { mode: 'edit' });
  ok(!/zoom_status/.test(r.text), 'deskwren_find không trả lệnh của plugin đã tắt');
  ok(
    JSON.parse(fs.readFileSync(path.join(WS, 'deskwren-studio', 'plugins.json'), 'utf8')).off.includes('zoom'),
    'lưu bật/tắt trên máy',
  );
  await call('/api/plugins/toggle', { id: 'zoom', enabled: true });
  ok((await names()).zoom_status, 'bật lại plugin');

  // cổng MCP theo bộ lệnh
  const rpc = async (method, params) => (await ai.rpc({ jsonrpc: '2.0', id: 1, method, params })).result;
  const mcpFile = path.join(WS, 'deskwren-studio', 'mcp.json');
  const setToolset = (toolset) =>
    fs.writeFileSync(mcpFile, JSON.stringify({ enabled: true, token: 'x'.repeat(30), mode: 'edit', toolset }));
  setToolset('all');
  const nAll = (await rpc('tools/list')).tools.length;
  setToolset('lean');
  const lean = (await rpc('tools/list')).tools.map((x) => x.name);
  setToolset('compact');
  const compact = (await rpc('tools/list')).tools.map((x) => x.name);
  ok(
    nAll > lean.length &&
      lean.includes('deskwren_find') &&
      !lean.includes('ci_status') &&
      ['hub_status', 'deskwren_find', 'deskwren_run'].every((n) => compact.includes(n)) &&
      compact.every((n) => ['hub_status', 'knowledge_search', 'deskwren_find', 'deskwren_run'].includes(n)),
    `cổng MCP: đủ ${nAll}, vừa ${lean.length}, gọn ${compact.length} lệnh`,
  );
  const chars = async (ts) => {
    setToolset(ts);
    return JSON.stringify((await rpc('tools/list')).tools).length;
  };
  const cAll = await chars('all'),
    cCompact = await chars('compact');
  ok(cCompact * 5 < cAll, `bộ gọn bớt token: ${cCompact} so với ${cAll} ký tự mô tả lệnh`);
  r = await rpc('tools/call', { name: 'deskwren_run', arguments: { name: 'demo_long' } });
  ok(!r.isError && r.content[0].text.length < 4200, 'cổng MCP: deskwren_run gọi lệnh plugin, cắt kết quả dài');
  r = await rpc('tools/call', { name: 'deskwren_run', arguments: { name: 'vps_deploy', arguments: { server: 'x' } } });
  ok(
    r.isError && /quyền thấp hơn/.test(r.content[0].text),
    'cổng MCP: deskwren_run vẫn theo quyền của cổng (lệnh lớn cần chế độ Đầy đủ)',
  );

  console.log(`\n${pass} đạt, ${fail} lỗi`);
  fs.rmSync(T, { recursive: true, force: true });
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
