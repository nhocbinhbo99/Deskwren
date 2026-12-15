'use strict';
const test = require('node:test');
const assert = require('node:assert');
const P = require('../public/pluginui.js');

const gw = { url: 'http://127.0.0.1:4777/mcp' };

test('gwHttp: Cursor/Windsurf dùng mcpServers + url', () => {
  const c = P.gwHttp(gw, 'cursor', 'tok123');
  assert.deepStrictEqual(c, {
    mcpServers: { deskwren: { url: gw.url, headers: { Authorization: 'Bearer tok123' } } },
  });
});

test('gwHttp: VS Code dùng servers + type http', () => {
  const c = P.gwHttp(gw, 'vscode', 'tok123');
  assert.deepStrictEqual(c, {
    servers: { deskwren: { type: 'http', url: gw.url, headers: { Authorization: 'Bearer tok123' } } },
  });
});

test('gwHttp: token rỗng thì che, không lộ mã khoá', () => {
  for (const kind of ['cursor', 'vscode']) {
    const txt = JSON.stringify(P.gwHttp(gw, kind, ''));
    assert.match(txt, /Bearer ••••••/);
    assert.doesNotMatch(txt, /tok123/);
  }
});

test('PluginUI xuất create và gwHttp', () => {
  assert.strictEqual(typeof P.create, 'function');
  assert.strictEqual(typeof P.gwHttp, 'function');
});
