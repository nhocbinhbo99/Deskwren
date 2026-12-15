'use strict';
// Các hàm thuần của Deskwren CI (không đụng đĩa, mạng hay tiến trình) để test riêng được: lên kế hoạch chạy gì,
// hiểu trigger/matrix/if của workflow, đọc GITHUB_ENV/GITHUB_OUTPUT, dịch lỗi git fetch sang tiếng Việt.
const { evaluate, globMatch, truthy } = require('./ciyaml');

const STATUS_FN = /\b(success|failure|always|cancelled)\s*\(/i;

const linesToSteps = (txt) =>
  String(txt)
    .split('\n')
    .map((x) => x.trim())
    .filter((x) => x && !x.startsWith('#'))
    .map((run) => ({ name: run.slice(0, 80), run }));
function fileSteps(arr) {
  return (Array.isArray(arr) ? arr : [])
    .map((x) =>
      typeof x === 'string'
        ? { name: x.split('\n')[0].slice(0, 80), run: x }
        : x && typeof x === 'object'
          ? {
              ...x,
              name:
                x.name ||
                String(x.run || x.uses || '')
                  .split('\n')[0]
                  .slice(0, 80),
            }
          : null,
    )
    .filter(Boolean);
}
function normOn(on) {
  if (typeof on === 'string') return { [on]: null };
  if (Array.isArray(on)) return Object.fromEntries(on.map((x) => [String(x), null]));
  return on && typeof on === 'object' ? on : {};
}

async function triggered(on, r, changed) {
  const o = normOn(on);
  const ev =
    r.kind === 'pr'
      ? 'pull_request' in o
        ? 'pull_request'
        : 'pull_request_target' in o
          ? 'pull_request_target'
          : ''
      : 'push' in o
        ? 'push'
        : '';
  if (!ev) return { ok: false, why: r.kind === 'pr' ? 'không chạy khi có PR' : 'không chạy khi push' };
  const c = o[ev] || {};
  if (ev === 'push' && (c.tags || c['tags-ignore']) && !c.branches && !c['branches-ignore'])
    return { ok: false, why: 'chỉ chạy khi đẩy tag' };
  const br = r.kind === 'pr' ? r.base : r.ref;
  if (c.branches && !globMatch(c.branches, br)) return { ok: false, why: `nhánh ${br} không nằm trong branches` };
  if (c['branches-ignore'] && globMatch(c['branches-ignore'], br))
    return { ok: false, why: `nhánh ${br} bị loại (branches-ignore)` };
  if (c.paths || c['paths-ignore']) {
    const files = await changed();
    if (files && files.length) {
      if (c.paths && !files.some((f) => globMatch(c.paths, f)))
        return { ok: false, why: 'không đụng tới thư mục trong paths' };
      if (c['paths-ignore'] && files.every((f) => globMatch(c['paths-ignore'], f)))
        return { ok: false, why: 'chỉ đổi file trong paths-ignore' };
    }
  }
  return { ok: true };
}

function matrixCombos(strategy) {
  const m = strategy && strategy.matrix;
  if (!m || typeof m !== 'object' || typeof m === 'string') return [null];
  const keys = Object.keys(m).filter((k) => k !== 'include' && k !== 'exclude' && Array.isArray(m[k]));
  let combos = [{}];
  for (const k of keys) {
    const next = [];
    for (const c of combos) for (const v of m[k]) next.push({ ...c, [k]: v });
    combos = next;
  }
  if (!keys.length) combos = [];
  const exc = Array.isArray(m.exclude) ? m.exclude : [];
  combos = combos.filter(
    (c) => !exc.some((e) => e && Object.entries(e).every(([k, v]) => JSON.stringify(c[k]) === JSON.stringify(v))),
  );
  for (const inc of Array.isArray(m.include) ? m.include : []) {
    if (!inc || typeof inc !== 'object') continue;
    const hit = combos.filter(
      (c) =>
        Object.keys(inc).every(
          (k) => !(k in c) || keys.indexOf(k) < 0 || JSON.stringify(c[k]) === JSON.stringify(inc[k]),
        ) && keys.some((k) => k in inc),
    );
    if (hit.length) hit.forEach((c) => Object.assign(c, inc));
    else combos.push({ ...inc });
  }
  return combos.length ? combos.slice(0, 12) : [null];
}

function parseKV(text) {
  // định dạng GITHUB_ENV / GITHUB_OUTPUT: KEY=value hoặc KEY<<EOF ... EOF
  const out = {};
  const L = String(text || '').split('\n');
  for (let i = 0; i < L.length; i++) {
    const m = L[i].match(/^([^=<\s]+)<<(.+)$/);
    if (m) {
      const val = [];
      i++;
      while (i < L.length && L[i] !== m[2]) val.push(L[i++]);
      out[m[1]] = val.join('\n');
      continue;
    }
    const k = L[i].indexOf('=');
    if (k > 0) out[L[i].slice(0, k)] = L[i].slice(k + 1);
  }
  return out;
}

function cond(c, ctx, implicitOk) {
  if (c === undefined || c === null || c === '') return implicitOk;
  if (typeof c === 'boolean') return c && implicitOk;
  let e = String(c).trim();
  const m = e.match(/^\$\{\{([\s\S]*)\}\}$/);
  if (m) e = m[1];
  const v = truthy(evaluate(e, ctx));
  return STATUS_FN.test(e) ? v : v && implicitOk;
}

function fetchError(out) {
  const o = String(out || '');
  if (/\.lock'?: File exists|Another git process/i.test(o))
    return 'Không kéo được mã: khoá git đang bị giữ (có tiến trình git khác trong repo này).';
  if (
    /Could not resolve host|Failed to connect|timed out|Connection (reset|refused)|Network is unreachable|SSL|TLS/i.test(
      o,
    )
  )
    return 'Không kéo được mã: lỗi mạng tới GitHub. Kiểm tra Internet rồi chạy lại.';
  if (
    /Authentication failed|could not read Username|terminal prompts disabled|returned error: 40[134]|Repository not found|not found/i.test(
      o,
    )
  )
    return 'Không kéo được mã: token không đọc được repo này (hết hạn hoặc thiếu quyền Contents: Read).';
  if (/No space left/i.test(o)) return 'Không kéo được mã: ổ đĩa đầy.';
  const line = o
    .split('\n')
    .map((x) => x.trim())
    .find((x) => /^(fatal|error):/i.test(x));
  return 'Không kéo được mã (git fetch lỗi)' + (line ? ': ' + line.slice(0, 200) : '.');
}

module.exports = { linesToSteps, fileSteps, normOn, triggered, matrixCombos, parseKV, cond, fetchError };
