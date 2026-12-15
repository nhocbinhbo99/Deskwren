// Deskwren: trang "Plugin & kết nối" (kho plugin, máy chủ MCP, cổng MCP, điều khiển ứng dụng máy tính, thư viện lệnh).
// chat.js tạo bằng PluginUI.create({ S, api, esc, loadTools, openLogin }) và gọi renderPlugins() khi mở trang.
// gwHttp là hàm thuần (dùng được cả trong Node để test).
(() => {
  'use strict';
  /** Mẫu cấu hình HTTP cho cổng MCP: Cursor/Windsurf dùng mcpServers + url; VS Code dùng servers + type "http". token '' = che. */
  function gwHttp(gw, kind, token) {
    const headers = { Authorization: 'Bearer ' + (token || '••••••') };
    return kind === 'vscode'
      ? { servers: { deskwren: { type: 'http', url: gw.url, headers } } }
      : { mcpServers: { deskwren: { url: gw.url, headers } } };
  }
  function create({ S, api, esc, loadTools, openLogin }) {
    const $ = (id) => document.getElementById(id);
    // Điều khiển ứng dụng máy tính (agent-desktop): tuỳ chọn, mặc định tắt, mỗi thao tác hỏi người dùng.
    function desktopBox(d) {
      const perm = d.permissions && d.permissions.accessibility ? d.permissions.accessibility.state : '';
      const permTxt =
        { granted: 'đã cấp quyền Trợ năng', denied: 'chưa cấp quyền Trợ năng', not_required: 'không cần cấp quyền' }[
          perm
        ] || (perm ? 'quyền: ' + perm : '');
      return `<h2>Điều khiển ứng dụng máy tính</h2>
    <div class="box form">
      <div class="row"><div style="flex:1"><b>🖥 Cho Deskwren AI đọc và thao tác ứng dụng trên máy</b><div class="mut sm">Finder, Excel, phần mềm kế toán... qua cây trợ năng của hệ điều hành (agent-desktop của Vercel Labs, Apache-2.0, chạy offline, không chụp màn hình). Đọc thì chạy ngay; mỗi lần bấm, gõ, nhấn phím, mở ứng dụng đều hỏi bạn. Không điều khiển Facebook, trình duyệt (dùng tiện ích trình duyệt Deskwren), trình quản lý mật khẩu; không gõ mật khẩu, OTP.</div></div>
        <span class="tag ${d.enabled ? 'ok' : ''}">${d.enabled ? 'Đang bật' : 'Đang tắt'}</span><button class="${d.enabled ? 'ghost' : 'cta'}" id="dkTog" ${d.installed || d.enabled ? '' : 'disabled title="Cài agent-desktop trước"'}>${d.enabled ? 'Tắt' : 'Bật'}</button></div>
      <div class="row sm"><span style="flex:1">${d.installed ? `✓ agent-desktop ${esc(d.version || '')} · <span class="mut">${esc(d.bin)}</span>${permTxt ? ` · <span class="${perm === 'denied' ? 'err' : ''}">${esc(permTxt)}</span>` : ''}` : d.installing ? 'Đang cài agent-desktop…' : 'Chưa cài agent-desktop trên máy này.'}${d.error ? ` · <span class="err">${esc(d.error)}</span>` : ''}</span>
        ${d.installed ? (perm && perm !== 'granted' && perm !== 'not_required' ? '<button class="ghost sm" id="dkPerm">Cấp quyền</button>' : '') : '<button class="cta sm" id="dkInst">Cài agent-desktop</button>'}</div>
      <div class="sm mut" id="dkRes">${d.platform === 'darwin' && d.installed ? 'macOS: cần cấp quyền Trợ năng (Accessibility) cho Deskwren trong Cài đặt hệ thống → Quyền riêng tư & Bảo mật.' : ''}</div>
      ${
        d.log && d.log.length
          ? `<div class="sm mut">Gần đây: ${d.log
              .slice(0, 8)
              .map((l) => `${esc(l.text || l.tool)} ${l.ok ? '✓' : '✗'}`)
              .join(' · ')}</div>`
          : ''
      }
    </div>`;
    }
    function bindDesktop(el) {
      const res = (t, err) => {
        const o = el.querySelector('#dkRes');
        if (o) o.innerHTML = err ? `<span class="err">${esc(t)}</span>` : esc(t);
      };
      const tog = el.querySelector('#dkTog');
      if (tog)
        tog.onclick = async () => {
          try {
            await api('POST', '/api/desktop/toggle', { enabled: tog.textContent.trim() === 'Bật' });
            await loadTools();
            renderPlugins();
          } catch (e) {
            res(e.message, true);
          }
        };
      const inst = el.querySelector('#dkInst');
      if (inst)
        inst.onclick = async () => {
          inst.disabled = true;
          res('Đang cài agent-desktop (npm, khoảng 1 phút)…');
          try {
            await api('POST', '/api/desktop/install', {});
            renderPlugins();
          } catch (e) {
            inst.disabled = false;
            res(e.message, true);
          }
        };
      const perm = el.querySelector('#dkPerm');
      if (perm)
        perm.onclick = async () => {
          const r = await api('POST', '/api/desktop/permissions', {}).catch((e) => ({ error: e.message }));
          res(r.error ? r.error : 'Đã mở Cài đặt hệ thống. Cấp quyền xong mở lại Thư viện để kiểm tra.', !!r.error);
        };
    }
    /** Plugin trên máy (plugins/<id>/deskwren-plugin.json): lệnh cất trong thư viện, AI gọi khi cần; tắt thì AI không thấy. */
    function libHtml(lib) {
      const list = (lib && lib.plugins) || [];
      if (!list.length) return '';
      const cats = lib.cats || {};
      const st = (p) =>
        !p.enabled
          ? '<span class="tag">Đã tắt</span>'
          : p.active
            ? '<span class="tag ok">Đang dùng</span>'
            : '<span class="tag">Cất trong thư viện</span>';
      return `<h2>Plugin trên máy <span class="mut sm">${list.filter((p) => p.enabled).length}/${list.length} đang bật</span></h2>
    <p class="mut sm" style="margin:-4px 0 10px">Lệnh của plugin không gửi sẵn cho AI mỗi lượt (bớt token). Khi cần, AI tìm trong thư viện rồi gọi; rảnh ${list[0].run.idleMinutes} phút thì cất lại. Tắt plugin thì AI không thấy, không gọi được.</p>
    <div class="cards">${list
      .map(
        (
          p,
        ) => `<div class="pcard"><div class="hd"><span class="ic">${esc(p.icon)}</span><b>${esc(p.name)}</b><span class="mut sm">v${esc(p.version)}</span></div><p>${esc(p.description)}</p>
      <div class="ft">${st(p)}<span class="tag">${esc(cats[p.category] || p.category)}</span><span class="tag" title="${esc(p.tools.join(', '))}">${p.available ? p.available + ' lệnh' : 'Chưa sẵn sàng'}</span>${p.source === 'user' ? '<span class="tag">Tự cài</span>' : ''}</div>
      ${p.needs.length ? `<p class="mut sm">Cần: ${esc(p.needs.join(' · '))}</p>` : ''}
      <div class="ft"><button class="${p.enabled ? 'ghost' : 'cta'} sm" data-libtog="${esc(p.id)}" data-on="${p.enabled ? 0 : 1}">${p.enabled ? 'Tắt' : 'Bật'}</button>${p.ui ? `<a class="sm" href="${esc(p.ui)}">Mở màn hình</a>` : ''}</div></div>`,
      )
      .join('')}</div>`;
    }
    async function renderPlugins() {
      const el = $('v-plugins');
      el.innerHTML = '<div class="page"><div class="pagein"><p class="mut">Đang tải…</p></div></div>';
      const [cat, gw, dk, lib] = await Promise.all([
        api('GET', '/api/ai/plugins').catch(() => ({ plugins: [], servers: [], store: [] })),
        api('GET', '/api/ai/gateway').catch((e) => ({ locked: true, error: e.message })),
        api('GET', '/api/desktop/status').catch(() => null),
        api('GET', '/api/plugins').catch(() => ({ plugins: [], cats: {} })),
      ]);
      const servers = cat.servers || [];
      const instOf = (p) => servers.find((s) => s.pluginId === p.id);
      const a = S.account;
      const cats = {
        deskwren: 'Deskwren',
        design: 'Thiết kế & 3D',
        dev: 'Lập trình',
        content: 'Nội dung',
        data: 'Dữ liệu',
        system: 'Hệ thống',
      };
      el.innerHTML = `<div class="page"><div class="pagein">
    <div class="box row"><div style="flex:1"><b>${a.linked ? 'Đã đăng nhập Deskwren' : 'Đang dùng offline'}</b><div class="mut sm">${a.linked ? `${esc((a.me && a.me.name) || '')} ${a.me && a.me.tenant ? '· ' + esc(a.me.tenant) : ''} · ${esc(a.baseUrl)}. Kho plugin lấy từ Deskwren.` : 'Kho plugin dùng bản có sẵn trong Deskwren. Đăng nhập để dùng AI Deskwren, lệnh Deskwren và kho plugin mới nhất.'}</div></div><button class="${a.linked ? 'ghost' : 'cta'}" id="plLogin">${a.linked ? 'Đổi tài khoản' : 'Đăng nhập Deskwren'}</button></div>
    ${libHtml(lib)}
    <h2>Kho plugin ${cat.source === 'deskwren' ? 'Deskwren' : '(offline)'}</h2>
    <div class="cards">${cat.plugins
      .map((p) => {
        const s = instOf(p);
        const builtin = p.kind === 'builtin';
        const blocked = p.needsDeskwren && !a.linked;
        const state = builtin
          ? blocked
            ? '<span class="tag warn">Cần đăng nhập Deskwren</span>'
            : '<span class="tag ok">Có sẵn</span>'
          : s
            ? !s.enabled
              ? '<span class="tag">Đã tắt</span>'
              : s.error
                ? '<span class="tag warn">Chưa kết nối được</span>'
                : `<span class="tag ok">Đã bật${s.tools != null ? ' · ' + s.tools + ' lệnh' : ''}</span>`
            : '';
        return `<div class="pcard"><div class="hd"><span class="ic">${esc(p.icon)}</span><b>${esc(p.name)}</b></div><p>${esc(p.description)}</p>
        <div class="ft">${state}<span class="tag">${esc(cats[p.category] || p.category)}</span>${p.offline ? '<span class="tag">Chạy offline</span>' : '<span class="tag">Cần mạng</span>'}${p.requires ? `<span class="tag">cần ${esc(p.requires.join(', '))}</span>` : ''}</div>
        <div class="ft">${builtin ? (blocked ? '<button class="cta sm" data-login="1">Đăng nhập</button>' : '') : s ? `<button class="ghost sm" data-test="${esc(s.id)}">Thử</button><button class="ghost sm" data-tog="${esc(s.id)}" data-on="${s.enabled ? 0 : 1}">${s.enabled ? 'Tắt' : 'Bật'}</button>` : `<button class="cta sm" data-inst="${esc(p.id)}">Cài</button>`}${p.homepage ? `<a class="sm" href="${esc(p.homepage)}" target="_blank" rel="noopener">Trang chủ</a>` : ''}</div><div class="sm mut" data-res="${esc(s ? s.id : p.id)}"></div></div>`;
      })
      .join('')}</div>
    ${cat.store && cat.store.length ? `<h2>Dịch vụ trong Store Deskwren</h2><div class="cards">${cat.store.map((i) => `<div class="pcard"><b>${esc(i.name)}</b><p>${esc(i.description)}</p><div class="ft"><span class="tag">${Number(i.price_vnd).toLocaleString('vi-VN')}đ${i.recurring ? '/tháng' : ''}</span>${cat.storeUrl ? `<a class="sm" href="${esc(cat.storeUrl)}" target="_blank" rel="noopener">Mua trong Deskwren</a>` : ''}</div></div>`).join('')}</div>` : ''}
    ${dk ? desktopBox(dk) : ''}
    <h2>Máy chủ MCP đã kết nối</h2>
    <div class="box">${servers.map((s) => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><b style="min-width:150px">${esc(s.name)}</b><span class="mut sm" style="flex:1;word-break:break-all">${esc(s.kind === 'mcp-http' ? (s.url === 'auto' ? 'tự dò cổng S Draw' : s.url) : [s.command, ...(s.args || [])].join(' '))}${s.hasToken ? ' · có mã khoá' : ''}${s.error ? ` · <span class="err">${esc(s.error)}</span>` : ''}</span><span class="tag ${s.enabled ? 'ok' : ''}">${s.enabled ? 'Bật' : 'Tắt'}</span><button class="ghost sm" data-test="${esc(s.id)}">Thử</button><button class="ghost sm" data-tog="${esc(s.id)}" data-on="${s.enabled ? 0 : 1}">${s.enabled ? 'Tắt' : 'Bật'}</button>${s.builtin ? '' : `<button class="ghost sm" data-rm="${esc(s.id)}">Gỡ</button>`}</div><div class="sm mut" data-res="${esc(s.id)}"></div>`).join('') || '<p class="mut">Chưa có.</p>'}
      <details style="margin-top:10px"><summary style="cursor:pointer"><b>Thêm máy chủ MCP khác</b></summary><div class="form" style="margin-top:10px">
        <div class="row"><label style="flex:1">Tên<input id="mxName" placeholder="Ví dụ: Notion của tôi"></label><label>Kiểu<select id="mxKind"><option value="mcp-http">HTTP (URL)</option><option value="mcp-stdio">Chạy lệnh trên máy (stdio)</option></select></label></div>
        <label id="mxUrlL">Địa chỉ<input id="mxUrl" placeholder="https://…/mcp hoặc http://127.0.0.1:cổng/mcp"></label>
        <div class="row" id="mxCmdL" hidden><label style="width:140px">Lệnh<input id="mxCmd" placeholder="npx"></label><label style="flex:1">Tham số<input id="mxArgs" placeholder="-y @scope/server"></label></div>
        <label>Mã khoá (tuỳ chọn, gửi dạng Bearer; lưu trên máy này)<input id="mxTok" type="password" autocomplete="off"></label>
        <div class="row"><span class="err" id="mxErr"></span><span class="flex"></span><button class="cta" id="mxAdd">Thêm</button></div></div></details></div>
    ${gw && gw.locked ? `<h2>Cổng MCP của Deskwren</h2><div class="box sm">${esc(gw.error)} Đóng tab này rồi mở lại Studio bằng start.command.</div>` : ''}
    ${
      gw && !gw.locked
        ? `<h2>Cổng MCP của Deskwren: cho Claude, ChatGPT, Cursor gọi vào các ứng dụng Deskwren</h2>
    <div class="box form">
      <div class="row"><b style="flex:1">Cho AI khác kết nối</b><span class="tag ${gw.enabled ? 'ok' : ''}">${gw.enabled ? 'Đang bật' : 'Đang tắt'}</span><button class="${gw.enabled ? 'ghost' : 'cta'}" id="gwTog">${gw.enabled ? 'Tắt' : 'Bật'}</button></div>
      <label>Bộ lệnh đưa cho AI bên ngoài<select id="gwSet"><option value="all" ${gw.toolset === 'all' ? 'selected' : ''}>Đủ: mọi lệnh như trước (tốn token nhất)</option><option value="lean" ${gw.toolset === 'lean' ? 'selected' : ''}>Vừa: lệnh lõi + plugin đang dùng, plugin khác gọi qua thư viện</option><option value="compact" ${gw.toolset === 'compact' ? 'selected' : ''}>Gọn: 4 lệnh gốc (deskwren_find, deskwren_run…), ít token nhất</option></select></label>
      <label>Quyền của AI bên ngoài<select id="gwMode"><option value="read" ${gw.mode === 'read' ? 'selected' : ''}>Chỉ xem</option><option value="edit" ${gw.mode === 'edit' ? 'selected' : ''}>Xem và thao tác (không triển khai, không tạo bài)</option><option value="full" ${gw.mode === 'full' ? 'selected' : ''}>Đầy đủ (cả triển khai VPS, tạo bài nháp Deskwren)</option></select></label>
      <div class="sm"><b>Claude Desktop</b> (stdio, không lộ mã khoá trong file cấu hình): <button class="ghost sm" id="gwClaude">Thêm vào Claude Desktop</button> <span class="mut" id="gwClaudeRes"></span><pre>${esc(JSON.stringify({ mcpServers: { deskwren: gw.stdio } }, null, 2))}</pre></div>
      <div class="sm"><b>Claude Code</b> (stdio, mọi thư mục, không lộ mã khoá): <button class="${gw.claudeCode ? 'cta' : 'ghost'} sm" id="gwCC">Thêm vào Claude Code</button> <span class="mut" id="gwCCRes">${gw.claudeCode ? '' : 'Máy này chưa có lệnh claude: cài Claude Code rồi bấm, hoặc chép lệnh dưới chạy trong Terminal.'}</span><pre>${esc(gw.claudeCodeCmd || '')}</pre></div>
      <div class="sm"><b>Gemini CLI</b> (stdio, ghi ~/.gemini/settings.json, có bản sao lưu): <button class="${gw.gemini && gw.gemini.added ? 'ghost' : 'cta'} sm" id="gwGem">${gw.gemini && gw.gemini.added ? 'Đã nối · nối lại' : 'Thêm vào Gemini CLI'}</button> <span class="mut" id="gwGemRes"></span></div>
      <div class="sm"><b>Codex</b> (CLI, app Codex, tiện ích IDE dùng chung ~/.codex/config.toml): <button class="${gw.codex && gw.codex.added ? 'ghost' : 'cta'} sm" id="gwCodex">${gw.codex && gw.codex.added ? 'Đã nối · nối lại' : 'Thêm vào Codex'}</button> <span class="mut" id="gwCodexRes"></span></div>
      <div class="sm"><b>Cursor, Windsurf, VS Code</b> (HTTP): địa chỉ <code>${esc(gw.url)}</code>, header <code>Authorization: Bearer …</code> <button class="ghost sm" id="gwShow">Hiện mã khoá</button> <button class="ghost sm" id="gwNew">Đổi mã khoá</button>
        <div class="mut">Cursor, Windsurf (~/.cursor/mcp.json, mcp_config.json):</div><pre id="gwCursor">${esc(JSON.stringify(gwHttp(gw, 'cursor', ''), null, 2))}</pre>
        <div class="mut">VS Code (.vscode/mcp.json, hoặc lệnh MCP: Add Server):</div><pre id="gwVsc">${esc(JSON.stringify(gwHttp(gw, 'vscode', ''), null, 2))}</pre>
        <div class="mut">Cổng 4777 bận thì Studio tự nhảy sang cổng khác và mẫu HTTP phải sửa lại; Claude Code/Desktop dùng stdio nên không bị.</div></div>
      <div class="sm mut"><b>ChatGPT</b> chỉ kết nối máy chủ MCP qua https công khai, chưa gọi thẳng được vào máy này; dùng Claude Desktop hoặc Cursor, hoặc mở cổng qua đường hầm (Tailscale Funnel, Cloudflare Tunnel) nếu thật sự cần.</div>
      ${gw.log && gw.log.length ? `<div class="sm mut">Gọi gần đây: ${gw.log.map((l) => `${esc(l.tool)} ${l.ok ? '✓' : '✗'} ${new Date(l.at).toLocaleTimeString('vi-VN')}`).join(' · ')}</div>` : ''}
    </div>`
        : ''
    }
  </div></div>`;
      const q = (s) => el.querySelectorAll(s);
      $('plLogin').onclick = openLogin;
      q('[data-login]').forEach((b) => {
        b.onclick = openLogin;
      });
      q('[data-inst]').forEach((b) => {
        b.onclick = async () => {
          const p = cat.plugins.find((x) => x.id === b.dataset.inst);
          let token = '';
          if (p.tokenLabel) {
            token = prompt(p.tokenLabel + ' (lưu trên máy này, không gửi lên Deskwren)') || '';
            if (!token) return;
          }
          let args = p.args;
          if (p.id === 'filesystem') {
            const d = prompt('Thư mục cho AI đọc/ghi', args[args.length - 1]);
            if (!d) return;
            args = [...args.slice(0, -1), d];
          }
          try {
            await api('POST', '/api/ai/mcp/servers', {
              pluginId: p.id,
              id: p.id,
              name: p.name,
              kind: p.kind,
              url: p.url,
              command: p.command,
              args,
              token,
            });
            await loadTools();
            renderPlugins();
          } catch (e) {
            alert(e.message);
          }
        };
      });
      q('[data-tog]').forEach((b) => {
        b.onclick = async () => {
          await api('POST', '/api/ai/mcp/toggle', { id: b.dataset.tog, enabled: b.dataset.on === '1' });
          await loadTools();
          renderPlugins();
        };
      });
      q('[data-rm]').forEach((b) => {
        b.onclick = async () => {
          if (!confirm('Gỡ máy chủ MCP này?')) return;
          await api('POST', '/api/ai/mcp/remove', { id: b.dataset.rm });
          await loadTools();
          renderPlugins();
        };
      });
      q('[data-test]').forEach((b) => {
        b.onclick = async () => {
          const out = el.querySelector(`[data-res="${b.dataset.test}"]`);
          if (out) out.textContent = 'Đang thử…';
          const r = await api('POST', '/api/ai/mcp/test', { id: b.dataset.test });
          if (out)
            out.innerHTML = r.ok
              ? `✓ ${r.tools.length} lệnh: ${r.tools
                  .slice(0, 12)
                  .map((t) => esc(t.name))
                  .join(', ')}${r.tools.length > 12 ? '…' : ''}`
              : `<span class="err">${esc(r.error)}</span>`;
          await loadTools();
        };
      });
      if (dk) bindDesktop(el);
      q('[data-libtog]').forEach((b) => {
        b.onclick = async () => {
          b.disabled = true;
          try {
            await api('POST', '/api/plugins/toggle', { id: b.dataset.libtog, enabled: b.dataset.on === '1' });
            await loadTools();
          } catch (e) {
            alert(e.message);
          }
          renderPlugins();
        };
      });
      $('mxKind').onchange = () => {
        const st = $('mxKind').value === 'mcp-stdio';
        $('mxUrlL').hidden = st;
        $('mxCmdL').hidden = !st;
      };
      $('mxAdd').onclick = async () => {
        try {
          await api('POST', '/api/ai/mcp/servers', {
            name: $('mxName').value,
            kind: $('mxKind').value,
            url: $('mxUrl').value,
            command: $('mxCmd').value,
            args: $('mxArgs').value,
            token: $('mxTok').value,
          });
          await loadTools();
          renderPlugins();
        } catch (e) {
          $('mxErr').textContent = e.message;
        }
      };
      if (gw && !gw.locked) {
        $('gwTog').onclick = async () => {
          await api('POST', '/api/ai/gateway', { enabled: !gw.enabled });
          renderPlugins();
        };
        $('gwMode').onchange = async (e) => {
          await api('POST', '/api/ai/gateway', { mode: e.target.value });
        };
        $('gwSet').onchange = async (e) => {
          await api('POST', '/api/ai/gateway', { toolset: e.target.value });
        };
        $('gwClaude').onclick = async () => {
          try {
            const r = await api('POST', '/api/ai/gateway/claude-desktop');
            $('gwClaudeRes').textContent = r.error
              ? r.error
              : `Đã ghi ${r.path}. ${r.note}${gw.enabled ? '' : ' Nhớ bật cổng.'}`;
          } catch (e) {
            $('gwClaudeRes').textContent = e.message;
          }
        };
        $('gwShow').onclick = async () => {
          const g = await api('GET', '/api/ai/gateway');
          $('gwCursor').textContent = JSON.stringify(gwHttp(g, 'cursor', g.token), null, 2);
          $('gwVsc').textContent = JSON.stringify(gwHttp(g, 'vscode', g.token), null, 2);
        };
        const gwAdd = (btn, res, url) => {
          $(btn).onclick = async () => {
            const b = $(btn);
            b.disabled = true;
            $(res).textContent = 'Đang thêm…';
            try {
              const r = await api('POST', url);
              $(res).textContent = r.error ? r.error : r.note;
              if (!r.error) b.textContent = 'Đã nối · nối lại';
              if (!gw.enabled) renderPlugins();
            } catch (e) {
              $(res).textContent = e.message;
            }
            b.disabled = false;
          };
        };
        gwAdd('gwGem', 'gwGemRes', '/api/ai/gateway/gemini');
        gwAdd('gwCodex', 'gwCodexRes', '/api/ai/gateway/codex');
        $('gwCC').onclick = async () => {
          const b = $('gwCC');
          b.disabled = true;
          $('gwCCRes').textContent = 'Đang thêm…';
          try {
            const r = await api('POST', '/api/ai/gateway/claude-code');
            $('gwCCRes').textContent = r.error ? r.error : r.note;
            if (!gw.enabled) renderPlugins();
          } catch (e) {
            $('gwCCRes').textContent = e.message;
          }
          b.disabled = false;
        };
        $('gwNew').onclick = async () => {
          if (!confirm('Đổi mã khoá? Client HTTP đang dùng mã cũ phải cập nhật lại.')) return;
          await api('POST', '/api/ai/gateway', { newToken: true });
          renderPlugins();
        };
      }
    }
    return { renderPlugins };
  }
  const PluginUI = { create, gwHttp };
  if (typeof module !== 'undefined' && module.exports) module.exports = PluginUI;
  else window.PluginUI = PluginUI;
})();
