// Test markdown dùng chung (public/mdcore.js): định dạng cơ bản, khối mã, và chặn chèn HTML.
const M = require('../public/mdcore.js');
let pass = 0,
  fail = 0;
const ok = (c, m) => {
  c ? pass++ : (fail++, console.log('FAIL', m));
  if (c) console.log('ok  ', m);
};
const r = (s, o) => M.render(s, o);

ok(r('xin **chào** *bạn* `x`') === '<p>xin <b>chào</b> <i>bạn</i> <code>x</code></p>', 'đậm, nghiêng, mã trong dòng');
ok(r('dòng 1\ndòng 2') === '<p>dòng 1<br>dòng 2</p>', 'xuống dòng trong đoạn');
ok(r('- a\n- b\n\n1. c\n2) d') === '<ul><li>a</li><li>b</li></ul><ol><li>c</li><li>d</li></ol>', 'danh sách');
ok(r('## Tiêu đề\nchữ') === '<h4>Tiêu đề</h4><p>chữ</p>', 'tiêu đề');
ok(
  r('[Deskwren](https://example.com/a?b=1)') ===
    '<p><a href="https://example.com/a?b=1" target="_blank" rel="noopener">Deskwren</a></p>',
  'link https',
);
ok(
  r('```js\nconst a = 1 < 2;\n```') === '<pre><code>const a = 1 &lt; 2;\n</code></pre>',
  'khối mã: thoát HTML, bỏ tên ngôn ngữ',
);
ok(r('```\nđang viết') === '<pre><code>đang viết</code></pre>', 'khối mã chưa đóng vẫn hiện');

// Chèn HTML / script
const bad = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '**<svg onload=alert(1)>**',
  '- <iframe src="javascript:alert(1)">',
  '[x](javascript:alert(1))',
  '[x](https://a.b/"onmouseover="alert(1))',
  '`<b>`',
];
for (const s of bad) {
  const h = r(s);
  ok(
    !/<(script|img|svg|iframe)\b/i.test(h) && !/href="javascript:/i.test(h) && !/"\s*onmouseover=/.test(h),
    `chặn chèn: ${s}`,
  );
}
ok(r('[x](javascript:alert(1))') === '<p>[x](javascript:alert(1))</p>', 'link không phải http(s) giữ nguyên là chữ');

// Khối mã tự vẽ (chat.js dùng cho nút Xem trước)
const seen = [];
const code = (lang, c, closed) => (
  seen.push([lang, closed]),
  lang === 'html' ? `<div class="pv">${M.esc(c)}</div>` : null
);
ok(
  r('```html\n<p>hi</p>\n```\n```py\nx\n```', { code }).startsWith('<div class="pv">&lt;p&gt;hi&lt;/p&gt;\n</div>'),
  'khối mã tự vẽ',
);
ok(r('```html\nđang', { code }) && seen.at(-1)[1] === false && seen[0][1] === true, 'báo khối mã đã đóng hay chưa');
ok(/<pre><code>x\n<\/code><\/pre>/.test(r('```py\nx\n```', { code })), 'trả null thì dùng khối mặc định');
ok(M.esc(`<a href="x" title='y'>&`) === '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;', 'esc đủ 5 ký tự');

console.log(`\n${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
