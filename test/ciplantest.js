'use strict';
const test = require('node:test');
const assert = require('node:assert');
const P = require('../src/ciplan.js');

test('linesToSteps: bỏ dòng trống và chú thích, cắt tên ở 80 ký tự', () => {
  const st = P.linesToSteps('npm ci\n\n  # bỏ qua\n  npm test  \n' + 'x'.repeat(100));
  assert.deepStrictEqual(
    st.map((s) => s.run),
    ['npm ci', 'npm test', 'x'.repeat(100)],
  );
  assert.strictEqual(st[2].name.length, 80);
  assert.deepStrictEqual(P.linesToSteps(''), []);
});

test('fileSteps: nhận chuỗi, object, bỏ giá trị lạ; tự đặt tên', () => {
  const st = P.fileSteps([
    'npm ci\nnpm test',
    { run: 'make' },
    { name: 'Dựng', run: 'make build' },
    { uses: 'a/b@v1' },
    5,
    null,
  ]);
  assert.strictEqual(st.length, 4);
  assert.strictEqual(st[0].name, 'npm ci');
  assert.strictEqual(st[1].name, 'make');
  assert.strictEqual(st[2].name, 'Dựng');
  assert.strictEqual(st[3].name, 'a/b@v1');
  assert.deepStrictEqual(P.fileSteps(undefined), []);
});

test('normOn: chuỗi, mảng, object, giá trị lạ', () => {
  assert.deepStrictEqual(P.normOn('push'), { push: null });
  assert.deepStrictEqual(P.normOn(['push', 'pull_request']), { push: null, pull_request: null });
  const o = { push: { branches: ['main'] } };
  assert.strictEqual(P.normOn(o), o);
  assert.deepStrictEqual(P.normOn(null), {});
  assert.deepStrictEqual(P.normOn(5), {});
});

test('triggered: push, PR, nhánh và đường dẫn', async () => {
  const none = async () => [];
  const push = { kind: 'push', ref: 'main' };
  const pr = { kind: 'pr', base: 'main' };
  assert.strictEqual((await P.triggered('push', push, none)).ok, true);
  assert.strictEqual((await P.triggered('push', pr, none)).ok, false);
  assert.strictEqual((await P.triggered('pull_request', pr, none)).ok, true);
  assert.strictEqual((await P.triggered('pull_request', push, none)).ok, false);
  assert.strictEqual((await P.triggered({ push: { branches: ['main'] } }, push, none)).ok, true);
  assert.strictEqual((await P.triggered({ push: { branches: ['dev'] } }, push, none)).ok, false);
  assert.strictEqual((await P.triggered({ push: { 'branches-ignore': ['main'] } }, push, none)).ok, false);
  assert.strictEqual(
    (await P.triggered({ push: { branches: ['rel/**'] } }, { kind: 'push', ref: 'rel/1.2' }, none)).ok,
    true,
  );
  assert.strictEqual((await P.triggered({ push: { tags: ['v*'] } }, push, none)).ok, false, 'chỉ chạy khi đẩy tag');
  const docs = async () => ['docs/a.md', 'docs/b.md'];
  assert.strictEqual((await P.triggered({ push: { paths: ['src/**'] } }, push, docs)).ok, false);
  assert.strictEqual((await P.triggered({ push: { paths: ['docs/**'] } }, push, docs)).ok, true);
  assert.strictEqual((await P.triggered({ push: { 'paths-ignore': ['docs/**'] } }, push, docs)).ok, false);
});

test('matrixCombos: tích các khoá, exclude, include, giới hạn 12', () => {
  assert.deepStrictEqual(P.matrixCombos(undefined), [null]);
  assert.deepStrictEqual(P.matrixCombos({ matrix: 'x' }), [null]);
  assert.deepStrictEqual(P.matrixCombos({ matrix: {} }), [null]);
  const m = P.matrixCombos({ matrix: { os: ['a', 'b'], node: [20, 22] } });
  assert.strictEqual(m.length, 4);
  const ex = P.matrixCombos({ matrix: { os: ['a', 'b'], node: [20, 22], exclude: [{ os: 'b', node: 20 }] } });
  assert.strictEqual(ex.length, 3);
  assert.ok(!ex.some((c) => c.os === 'b' && c.node === 20));
  const inc = P.matrixCombos({ matrix: { os: ['a'], include: [{ os: 'a', extra: 1 }, { os: 'z' }] } });
  assert.deepStrictEqual(inc, [{ os: 'a', extra: 1 }, { os: 'z' }]);
  const big = P.matrixCombos({ matrix: { a: [1, 2, 3, 4], b: [1, 2, 3, 4] } });
  assert.strictEqual(big.length, 12);
});

test('parseKV: KEY=value và KEY<<EOF nhiều dòng', () => {
  const o = P.parseKV('A=1\nB=x=y\nMULTI<<EOF\ndòng 1\ndòng 2\nEOF\nC=3\nbỏ-qua\n');
  assert.deepStrictEqual(o, { A: '1', B: 'x=y', MULTI: 'dòng 1\ndòng 2', C: '3' });
  assert.deepStrictEqual(P.parseKV(''), {});
  assert.deepStrictEqual(P.parseKV(undefined), {});
});

test('cond: if rỗng, boolean, biểu thức và hàm trạng thái', () => {
  const ctx = { env: { X: '1' } };
  assert.strictEqual(P.cond(undefined, ctx, true), true);
  assert.strictEqual(P.cond('', ctx, false), false);
  assert.strictEqual(P.cond(true, ctx, true), true);
  assert.strictEqual(P.cond(false, ctx, true), false);
  assert.strictEqual(P.cond(true, ctx, false), false, 'bước trước đã lỗi thì không chạy');
  assert.strictEqual(P.cond('${{ true }}', ctx, true), true);
  const failed = { ...ctx, job: { status: 'failure' } };
  assert.strictEqual(P.cond('always()', failed, false), true, 'always() chạy cả khi bước trước lỗi');
  assert.strictEqual(P.cond('failure()', failed, false), true);
  assert.strictEqual(P.cond('success()', failed, false), false);
  assert.strictEqual(P.cond("env.X == '1'", ctx, true), true);
  assert.strictEqual(P.cond("env.X == '2'", ctx, true), false);
});

test('fetchError: dịch lỗi git sang tiếng Việt', () => {
  assert.match(P.fetchError("fatal: Unable to create '/x/index.lock': File exists."), /khoá git/);
  assert.match(P.fetchError('fatal: Could not resolve host: github.com'), /lỗi mạng/);
  assert.match(P.fetchError('remote: Repository not found.'), /token/);
  assert.match(P.fetchError('fatal: write error: No space left on device'), /ổ đĩa đầy/);
  assert.match(P.fetchError('fatal: lạ lắm'), /git fetch lỗi\): fatal: lạ lắm/);
  assert.match(P.fetchError(''), /git fetch lỗi\)\.$/);
});
