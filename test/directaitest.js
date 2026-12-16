'use strict';
// Test gọi AI bằng khoá của người dùng (src/directai.js): đổi định dạng và gọi API giả, không cần mạng.
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const D = require('../src/directai.js');

const KEY = 'sk-test-khoa-rat-bi-mat-1234567890';
const TOOLS = [
  {
    name: 'open_app',
    description: 'Mở ứng dụng',
    input_schema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
  },
];
const HIST = [
  { role: 'user', content: [{ type: 'text', text: 'mở VPS' }] },
  {
    role: 'assistant',
    content: [
      { type: 'text', text: 'Đang mở.' },
      { type: 'tool_use', id: 'tu_1', name: 'open_app', input: { id: 'vps' } },
    ],
  },
  {
    role: 'user',
    content: [
      { type: 'tool_result', tool_use_id: 'tu_1', content: [{ type: 'text', text: 'đã mở' }] },
      { type: 'text', text: 'cảm ơn' },
    ],
  },
];

test('clean: nhà cung cấp, model, địa chỉ tự nhập và khoá', () => {
  assert.strictEqual(D.clean({}).provider, 'anthropic');
  assert.strictEqual(D.clean({ provider: 'không-có' }).provider, 'anthropic');
  assert.strictEqual(D.clean({ provider: 'openai' }).model, D.PROVIDERS.openai.model);
  assert.strictEqual(D.clean({ provider: 'openai', model: ' gpt x<>y ' }).model, 'gptxy');
  assert.strictEqual(D.clean({ key: ' sk-a b\nc ' }).key, 'sk-abc');
  const ok = D.clean({ provider: 'custom', baseUrl: 'https://llm.example.com/v1/', model: 'm' });
  assert.strictEqual(ok.baseUrl, 'https://llm.example.com/v1');
  assert.strictEqual(
    D.clean({ provider: 'custom', baseUrl: 'http://127.0.0.1:1234/v1' }).baseUrl,
    'http://127.0.0.1:1234/v1',
  );
  for (const b of ['http://evil.example.com/v1', 'ftp://x', 'https://a.com/x?k=1', 'javascript:alert(1)'])
    assert.strictEqual(D.clean({ provider: 'custom', baseUrl: b }).baseUrl, '', b);
  assert.strictEqual(
    D.clean({ provider: 'openai', baseUrl: 'https://x.com' }).baseUrl,
    '',
    'chỉ custom mới có địa chỉ riêng',
  );
});

test('publicView: không bao giờ có khoá', () => {
  const v = D.publicView({ provider: 'gemini', key: KEY });
  assert.strictEqual(v.hasKey, true);
  assert.ok(!JSON.stringify(v).includes(KEY));
  assert.strictEqual(D.publicView({}).hasKey, false);
});

test('redact: xoá khoá và chuỗi giống khoá khỏi chữ lỗi', () => {
  assert.ok(!D.redact(`Incorrect key ${KEY} sai`, KEY).includes(KEY));
  assert.ok(!D.redact('Incorrect API key provided: sk-proj-abcdefghijkl1234', '').includes('abcdefghijkl'));
});

test('toAnthropicMessages: bỏ khối rỗng, tin đầu là của người dùng', () => {
  const m = D.toAnthropicMessages([
    { role: 'assistant', content: [{ type: 'text', text: 'mở đầu lạc' }] },
    { role: 'user', content: [{ type: 'text', text: '   ' }] },
    ...HIST,
  ]);
  assert.strictEqual(m[0].role, 'user');
  assert.strictEqual(m[0].content[0].text, 'mở VPS');
  assert.strictEqual(m[1].content[1].type, 'tool_use');
  assert.strictEqual(m[2].content[0].type, 'tool_result');
});

test('toOpenAIMessages: kết quả lệnh đứng ngay sau tin của model, trước chữ của người dùng', () => {
  const m = D.toOpenAIMessages(HIST, 'SYS');
  assert.deepStrictEqual(
    m.map((x) => x.role),
    ['system', 'user', 'assistant', 'tool', 'user'],
  );
  assert.strictEqual(m[2].tool_calls[0].id, 'tu_1');
  assert.deepStrictEqual(JSON.parse(m[2].tool_calls[0].function.arguments), { id: 'vps' });
  assert.strictEqual(m[3].tool_call_id, 'tu_1');
  assert.strictEqual(m[3].content, 'đã mở');
  assert.strictEqual(m[4].content, 'cảm ơn');
});

test('toOpenAIMessages: ảnh thành image_url data URI', () => {
  const m = D.toOpenAIMessages(
    [
      {
        role: 'user',
        content: [
          { type: 'text', text: 'xem' },
          { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAAA' } },
        ],
      },
    ],
    'S',
  );
  assert.strictEqual(m[1].content[1].image_url.url, 'data:image/png;base64,AAAA');
});

test('parseOpenAI: chữ + lệnh, đối số là chuỗi JSON', () => {
  const r = D.parseOpenAI({
    choices: [
      {
        message: {
          content: 'ok',
          tool_calls: [{ id: 'c1', function: { name: 'open_app', arguments: '{"id":"ci"}' } }],
        },
      },
    ],
    usage: { prompt_tokens: 5, completion_tokens: 2 },
  });
  assert.deepStrictEqual(r.content, [
    { type: 'text', text: 'ok' },
    { type: 'tool_use', id: 'c1', name: 'open_app', input: { id: 'ci' } },
  ]);
  assert.deepStrictEqual(r.usage, { input: 5, output: 2 });
});

// ---------- gọi API giả ----------
function fake(handler) {
  return new Promise((resolve) => {
    const seen = [];
    const srv = http.createServer((req, res) => {
      let b = '';
      req.on('data', (c) => (b += c));
      req.on('end', () => {
        const rec = { url: req.url, headers: req.headers, body: b ? JSON.parse(b) : null };
        seen.push(rec);
        const out = handler(rec);
        res.writeHead(out.status || 200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(out.json));
      });
    });
    srv.listen(0, '127.0.0.1', () =>
      resolve({
        seen,
        base: 'http://127.0.0.1:' + srv.address().port,
        close: () => srv.close(),
        // chuyển địa chỉ https thật của nhà cung cấp sang máy chủ giả
        doFetch: (u, o) => fetch(u.replace(/^https:\/\/[^/]+/, 'http://127.0.0.1:' + srv.address().port), o),
      }),
    );
  });
}
const REQ = () => ({ messages: HIST, tools: TOOLS, context: 'đang ở trang Chat', system: 'SYS' });

test('ask (Anthropic): header, thân gửi đi và kết quả', async () => {
  const f = await fake(() => ({
    json: {
      content: [
        { type: 'text', text: 'Mở ngay.' },
        { type: 'tool_use', id: 'tu_9', name: 'open_app', input: { id: 'ci' } },
      ],
      usage: { input_tokens: 10, output_tokens: 4 },
    },
  }));
  try {
    const r = await D.ask({ provider: 'anthropic', key: KEY, model: 'claude-sonnet-5-5' }, REQ(), f.doFetch);
    assert.strictEqual(r.ok, true);
    assert.deepStrictEqual(r.content[1], { type: 'tool_use', id: 'tu_9', name: 'open_app', input: { id: 'ci' } });
    assert.strictEqual(r.provider, 'anthropic');
    const s = f.seen[0];
    assert.strictEqual(s.url, '/v1/messages');
    assert.strictEqual(s.headers['x-api-key'], KEY);
    assert.strictEqual(s.headers['anthropic-version'], '2023-06-01');
    assert.strictEqual(s.body.model, 'claude-sonnet-5-5');
    assert.match(s.body.system, /SYS[\s\S]*đang ở trang Chat/);
    assert.strictEqual(s.body.tools[0].name, 'open_app');
    assert.strictEqual(s.body.tools[0].input_schema.type, 'object');
  } finally {
    f.close();
  }
});

test('ask (OpenAI/Gemini/tự nhập): Bearer, đường dẫn và lệnh', async () => {
  const f = await fake(() => ({
    json: {
      choices: [
        {
          message: {
            content: null,
            tool_calls: [{ id: 'x1', function: { name: 'open_app', arguments: '{"id":"vps"}' } }],
          },
        },
      ],
    },
  }));
  try {
    for (const [cfg, path] of [
      [{ provider: 'openai', key: KEY, model: 'm1' }, '/chat/completions'],
      [{ provider: 'gemini', key: KEY }, '/chat/completions'],
      [{ provider: 'custom', baseUrl: f.base + '/v1', key: KEY, model: 'local' }, '/v1/chat/completions'],
    ]) {
      f.seen.length = 0;
      const r = await D.ask(cfg, REQ(), f.doFetch);
      assert.strictEqual(r.ok, true, JSON.stringify(r));
      assert.strictEqual(r.content[0].type, 'tool_use');
      assert.strictEqual(f.seen[0].url.endsWith(path), true, f.seen[0].url);
      assert.strictEqual(f.seen[0].headers.authorization, 'Bearer ' + KEY);
      assert.strictEqual(f.seen[0].body.tools[0].function.name, 'open_app');
    }
  } finally {
    f.close();
  }
});

test('ask: sai khoá (401) báo lỗi rõ, không chuyển sang model trên máy và không lộ khoá', async () => {
  const f = await fake(() => ({ status: 401, json: { error: { message: `Incorrect API key provided: ${KEY}` } } }));
  try {
    const r = await D.ask({ provider: 'openai', key: KEY }, REQ(), f.doFetch);
    assert.strictEqual(r.ok, false);
    assert.strictEqual(r.status, 401);
    assert.strictEqual(r.fallback, false);
    assert.ok(!r.error.includes(KEY));
  } finally {
    f.close();
  }
});

test('ask: 429 và 5xx cho phép chuyển sang model trên máy; lỗi khác thì không', async () => {
  for (const [status, fb] of [
    [429, true],
    [503, true],
    [400, false],
  ]) {
    const f = await fake(() => ({ status, json: { error: { message: 'x' } } }));
    try {
      const r = await D.ask({ provider: 'anthropic', key: KEY }, REQ(), f.doFetch);
      assert.strictEqual(r.fallback, fb, String(status));
    } finally {
      f.close();
    }
  }
});

test('ask: mất mạng, thiếu khoá, nội dung rỗng', async () => {
  const down = () => Promise.reject(new Error('ECONNREFUSED'));
  const r = await D.ask({ provider: 'anthropic', key: KEY }, REQ(), down);
  assert.deepStrictEqual([r.ok, r.fallback, r.offline], [false, true, true]);
  const nokey = await D.ask({ provider: 'anthropic' }, REQ(), down);
  assert.strictEqual(nokey.status, 409);
  const nobase = await D.ask({ provider: 'custom', key: KEY, model: 'm' }, REQ(), down);
  assert.strictEqual(nobase.status, 400);
  const f = await fake(() => ({ json: { choices: [{ message: { content: '' } }] } }));
  try {
    const e = await D.ask({ provider: 'openai', key: KEY }, REQ(), f.doFetch);
    assert.deepStrictEqual([e.ok, e.status], [false, 502]);
  } finally {
    f.close();
  }
});
