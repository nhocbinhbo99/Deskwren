// Markdown gọn và an toàn cho câu trả lời của AI, dùng chung cho Trò chuyện (chat.js) và Deskwren Code (code.js).
// Chạy được cả trình duyệt (window.MdCore) và Node (require) để test.
// An toàn: mọi chữ được thoát HTML trước, sau đó mới thêm vài thẻ cố định; link chỉ nhận http(s).
(function (root, factory) {
  const m = factory();
  if (typeof module === 'object' && module.exports) module.exports = m;
  else root.MdCore = m;
})(typeof self !== 'undefined' ? self : this, function () {
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

  /** Định dạng trong dòng: `mã`, **đậm**, *nghiêng*, [chữ](https://…). */
  const inline = (t) =>
    esc(t)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  function textBlock(b) {
    let out = '',
      list = null,
      para = [];
    const close = () => {
      if (list) {
        out += `</${list}>`;
        list = null;
      }
    };
    const flush = () => {
      if (para.length) {
        out += `<p>${para.map(inline).join('<br>')}</p>`;
        para = [];
      }
    };
    const item = (kind, t) => {
      flush();
      if (list !== kind) {
        close();
        out += `<${kind}>`;
        list = kind;
      }
      out += `<li>${inline(t)}</li>`;
    };
    for (const l of b.split('\n')) {
      let m;
      if ((m = /^\s*[-*•]\s+(.*)$/.exec(l))) item('ul', m[1]);
      else if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(l))) item('ol', m[1]);
      else if ((m = /^#{1,4}\s+(.*)$/.exec(l))) {
        flush();
        close();
        out += `<h4>${inline(m[1])}</h4>`;
      } else if (!l.trim()) {
        flush();
        close();
      } else {
        close();
        para.push(l);
      }
    }
    flush();
    close();
    return out;
  }

  /**
   * Dựng markdown thành HTML.
   * @param {string} src
   * @param {{ code?: (lang: string, code: string, closed: boolean) => string|null }} [opt]
   *   code: tự vẽ khối ``` (ví dụ nút xem trước); trả null thì dùng <pre><code> mặc định.
   *   closed = false khi khối mã chưa đóng (AI đang viết dở).
   */
  function render(src, opt = {}) {
    const blocks = String(src || '').split(/```/);
    return blocks
      .map((b, i) => {
        if (!(i % 2)) return textBlock(b);
        const nl = b.indexOf('\n');
        const lang = nl >= 0 ? b.slice(0, nl).trim() : '';
        const code = nl >= 0 ? b.slice(nl + 1) : b;
        const custom = opt.code ? opt.code(lang, code, i < blocks.length - 1) : null;
        return custom != null ? custom : `<pre><code>${esc(code)}</code></pre>`;
      })
      .join('');
  }

  return { esc, inline, render };
});
