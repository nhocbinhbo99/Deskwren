// Deskwren: ô nhập khoá AI của chính người dùng (Claude, OpenAI, Gemini, OpenRouter, địa chỉ tương thích OpenAI) trong bảng Model.
// chat.js tạo bằng DirectUI.create({ api, esc, refresh }); html() trả khối HTML, bind(gốc) gắn nút sau khi vẽ.
// Khoá chỉ đi một chiều từ ô nhập lên máy chủ Deskwren (lưu mode 600), không bao giờ được trả về giao diện.
(() => {
  'use strict';
  function create({ api, esc, refresh }) {
    let providers = [];
    let saved = null; // cấu hình máy chủ đã lưu (không có khoá, chỉ có hasKey)
    let draft = null; // phần người dùng đang chọn trong form
    let msg = '';
    let msgErr = false;
    let loading = false;

    async function load() {
      if (loading) return;
      loading = true;
      try {
        const r = await api('GET', '/api/ai/direct');
        providers = r.providers || [];
        saved = r.config;
        draft = { provider: saved.provider, model: saved.model, baseUrl: saved.baseUrl };
      } catch (e) {
        // không đọc được thì vẫn vẽ form trống (và hiện lỗi), tránh vòng lặp tải lại
        providers = [{ id: 'anthropic', label: 'Claude (Anthropic)', model: '' }];
        saved = { provider: 'anthropic', model: '', baseUrl: '', hasKey: false };
        draft = { provider: 'anthropic', model: '', baseUrl: '' };
        msg = e.message;
        msgErr = true;
      } finally {
        loading = false;
      }
    }
    const provOf = (id) => providers.find((p) => p.id === id) || providers[0] || { model: '' };

    function html() {
      if (!saved) return '<div class="sm mut">Đang đọc…</div>';
      const has = saved.hasKey && draft.provider === saved.provider;
      const custom = draft.provider === 'custom';
      return `<div class="sm mut">Dán khoá của bạn để chat với AI thật mà không cần Ollama hay máy chủ Deskwren. Khoá lưu trên máy này (quyền chỉ chủ máy đọc), chỉ được gửi tới nhà cung cấp bạn chọn.</div>
      <div class="row sm"><select id="dkProv">${providers
        .map(
          (p) => `<option value="${esc(p.id)}" ${p.id === draft.provider ? 'selected' : ''}>${esc(p.label)}</option>`,
        )
        .join('')}</select>
      <input id="dkModel" value="${esc(draft.model)}" placeholder="${esc(provOf(draft.provider).model || 'Tên model')}" style="flex:1;min-width:130px;padding:5px 8px;font-size:12.5px"></div>
      ${custom ? `<div class="row sm"><input id="dkUrl" value="${esc(draft.baseUrl)}" placeholder="https://… hoặc http://127.0.0.1:1234/v1" style="flex:1;padding:5px 8px;font-size:12.5px"></div>` : ''}
      <div class="row sm"><input id="dkKey" type="password" autocomplete="off" placeholder="${has ? 'Đã lưu khoá (để trống nếu giữ nguyên)' : 'Dán khoá API'}" style="flex:1;min-width:130px;padding:5px 8px;font-size:12.5px">
      <button class="cta sm" id="dkSave">Lưu và thử</button>${has ? '<button class="ghost sm" id="dkClear">Xoá khoá</button>' : ''}</div>
      <div class="sm ${msgErr ? 'err' : ''}" id="dkMsg">${esc(msg)}</div>`;
    }

    function bind(root) {
      if (!saved) {
        load().then(refresh);
        return;
      }
      const q = (id) => root.querySelector('#' + id);
      const readForm = () => {
        draft = {
          provider: q('dkProv').value,
          model: q('dkModel').value.trim(),
          baseUrl: q('dkUrl') ? q('dkUrl').value.trim() : draft.baseUrl,
        };
      };
      q('dkProv').onchange = () => {
        readForm();
        draft.model = ''; // đổi nhà cung cấp thì dùng model mặc định của nhà đó
        msg = '';
        refresh();
      };
      q('dkSave').onclick = async () => {
        readForm();
        const key = q('dkKey').value;
        msg = 'Đang thử kết nối…';
        msgErr = false;
        q('dkMsg').textContent = msg;
        try {
          const r = await api('POST', '/api/ai/direct', { ...draft, key, test: true });
          saved = r.config;
          draft = { provider: saved.provider, model: saved.model, baseUrl: saved.baseUrl };
          if (!saved.hasKey) {
            msg = 'Chưa có khoá: dán khoá API vào ô trên.';
            msgErr = true;
          } else if (r.test && r.test.ok) {
            msg = `✓ Kết nối được (${r.test.model}). Chọn chế độ Tự động hoặc AI trực tuyến để dùng.`;
            msgErr = false;
          } else {
            msg = 'Đã lưu khoá nhưng thử không được: ' + ((r.test && r.test.error) || 'không rõ lỗi');
            msgErr = true;
          }
        } catch (e) {
          msg = e.message;
          msgErr = true;
        }
        await refresh();
      };
      const clr = q('dkClear');
      if (clr)
        clr.onclick = async () => {
          try {
            const r = await api('POST', '/api/ai/direct', { clear: true });
            saved = r.config;
            draft = { provider: saved.provider, model: saved.model, baseUrl: saved.baseUrl };
            msg = 'Đã xoá khoá.';
            msgErr = false;
          } catch (e) {
            msg = e.message;
            msgErr = true;
          }
          await refresh();
        };
    }
    return { html, bind };
  }
  window.DirectUI = { create };
})();
