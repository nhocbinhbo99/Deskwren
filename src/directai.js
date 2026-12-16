'use strict';
// Deskwren: gọi AI bằng khoá của chính người dùng (Claude, OpenAI, Gemini, OpenRouter hoặc địa chỉ tương thích OpenAI).
// Nhận tin nhắn và lệnh của trợ lý (khối text, image, tool_use, tool_result như Messages API), đổi sang định dạng từng nhà
// cung cấp, gọi API rồi đổi kết quả về khối text/tool_use giống AI Deskwren trả về. Không giữ khoá: nơi gọi truyền cấu hình vào.
const AI = require('../public/aicore.js');

const PROVIDERS = {
  anthropic: {
    label: 'Claude (Anthropic)',
    kind: 'anthropic',
    base: 'https://api.anthropic.com',
    model: 'claude-sonnet-5-5',
  },
  openai: { label: 'OpenAI', kind: 'openai', base: 'https://api.openai.com/v1', model: 'gpt-5' },
  gemini: {
    label: 'Gemini (Google)',
    kind: 'openai',
    base: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.5-flash',
  },
  openrouter: { label: 'OpenRouter', kind: 'openai', base: 'https://openrouter.ai/api/v1', model: 'openrouter/auto' },
  custom: { label: 'Tương thích OpenAI (tự nhập địa chỉ)', kind: 'openai', base: '', model: '' },
};

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
// địa chỉ tự nhập: https://… hoặc http://127.0.0.1 / localhost, bỏ "/" cuối, không có chuỗi truy vấn
const BASE_OK = /^(https:\/\/[\w.-]+(:\d+)?|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)(\/[\w./-]*)?$/;

/** Làm sạch cấu hình: nhà cung cấp hợp lệ, model và địa chỉ gọn, khoá không có khoảng trắng. */
function clean(raw) {
  const r = isObj(raw) ? raw : {};
  const provider = PROVIDERS[r.provider] ? r.provider : 'anthropic';
  const p = PROVIDERS[provider];
  const model =
    String(r.model || '')
      .trim()
      .replace(/[^\w.:/@-]/g, '')
      .slice(0, 100) || p.model;
  let baseUrl = '';
  if (provider === 'custom') {
    baseUrl = String(r.baseUrl || '')
      .trim()
      .replace(/\/+$/, '');
    if (!BASE_OK.test(baseUrl)) baseUrl = '';
  }
  const key = String(r.key || '')
    .replace(/[\s\u0000-\u001f]/g, '')
    .slice(0, 400);
  return { provider, model, baseUrl, key };
}

/** Cấu hình trả về giao diện: không bao giờ có khoá. */
function publicView(cfg) {
  const c = clean(cfg);
  return {
    provider: c.provider,
    provider_label: PROVIDERS[c.provider].label,
    model: c.model,
    baseUrl: c.baseUrl,
    hasKey: !!c.key,
  };
}

const baseOf = (c) => (c.provider === 'custom' ? c.baseUrl : PROVIDERS[c.provider].base);

/** Xoá khoá (và chuỗi giống khoá) khỏi chữ lỗi trước khi đưa ra ngoài. */
function redact(text, key) {
  let t = String(text || '');
  if (key && key.length >= 6) t = t.split(key).join('•••');
  return t.replace(/\b(sk|AIza|key|xai|gsk)[-_A-Za-z0-9]{12,}/g, '•••').slice(0, 400);
}

const nonEmpty = (s) => typeof s === 'string' && s.trim() !== '';

function imageOf(b) {
  const s = b && b.source;
  return s && s.data ? { media: s.media_type || 'image/png', data: s.data } : null;
}

/** Tin nhắn kiểu Messages API → Anthropic: bỏ khối rỗng, khối lạ, tin đầu phải là của người dùng. */
function toAnthropicMessages(messages) {
  const out = [];
  for (const m of AI.trimHistory(messages || [])) {
    const content = [];
    for (const b of Array.isArray(m.content) ? m.content : []) {
      if (b.type === 'text' && nonEmpty(b.text)) content.push({ type: 'text', text: b.text });
      else if (b.type === 'image' && imageOf(b))
        content.push({
          type: 'image',
          source: { type: 'base64', media_type: imageOf(b).media, data: imageOf(b).data },
        });
      else if (b.type === 'tool_use' && m.role === 'assistant')
        content.push({ type: 'tool_use', id: b.id, name: b.name, input: isObj(b.input) ? b.input : {} });
      else if (b.type === 'tool_result' && m.role !== 'assistant') {
        const inner = (Array.isArray(b.content) ? b.content : [])
          .map((c) =>
            c.type === 'text' && nonEmpty(c.text)
              ? { type: 'text', text: c.text }
              : c.type === 'image' && imageOf(c)
                ? { type: 'image', source: { type: 'base64', media_type: imageOf(c).media, data: imageOf(c).data } }
                : null,
          )
          .filter(Boolean);
        content.push({
          type: 'tool_result',
          tool_use_id: b.tool_use_id,
          content: inner.length ? inner : [{ type: 'text', text: '(không có kết quả)' }],
          ...(b.is_error ? { is_error: true } : {}),
        });
      }
    }
    if (content.length) out.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  return out;
}

function buildAnthropic({ model, messages, tools, system, maxTokens }) {
  const ts = (tools || []).map((t) => ({
    name: t.name,
    description: String(t.description || '').slice(0, 1000),
    input_schema: isObj(t.input_schema) ? t.input_schema : { type: 'object', properties: {} },
  }));
  return {
    model,
    max_tokens: maxTokens || 4096,
    system,
    messages: toAnthropicMessages(messages),
    ...(ts.length ? { tools: ts } : {}),
  };
}

function parseAnthropic(d) {
  const content = (Array.isArray(d && d.content) ? d.content : [])
    .map((b) =>
      b.type === 'text' && nonEmpty(b.text)
        ? { type: 'text', text: b.text }
        : b.type === 'tool_use'
          ? { type: 'tool_use', id: b.id, name: b.name, input: isObj(b.input) ? b.input : {} }
          : null,
    )
    .filter(Boolean);
  const u = (d && d.usage) || {};
  return { content, usage: { input: u.input_tokens || 0, output: u.output_tokens || 0 } };
}

const textOf = (arr) =>
  (Array.isArray(arr) ? arr : [])
    .filter((c) => c.type === 'text')
    .map((c) => c.text)
    .join('\n');

/** Tin nhắn kiểu Messages API → OpenAI chat/completions (lệnh gọi, kết quả lệnh, ảnh). */
function toOpenAIMessages(messages, system) {
  const out = [{ role: 'system', content: system }];
  for (const m of AI.trimHistory(messages || [])) {
    const blocks = Array.isArray(m.content) ? m.content : [];
    if (m.role === 'assistant') {
      const text = textOf(blocks);
      const calls = blocks.filter((b) => b.type === 'tool_use');
      if (!text && !calls.length) continue;
      out.push({
        role: 'assistant',
        content: text || null,
        ...(calls.length
          ? {
              tool_calls: calls.map((c) => ({
                id: c.id,
                type: 'function',
                function: { name: c.name, arguments: JSON.stringify(isObj(c.input) ? c.input : {}) },
              })),
            }
          : {}),
      });
      continue;
    }
    // kết quả lệnh phải đứng ngay sau tin của model, nên đưa trước chữ của người dùng
    for (const b of blocks.filter((x) => x.type === 'tool_result')) {
      const inner = Array.isArray(b.content) ? b.content : [];
      const t = textOf(inner).slice(0, 12000);
      const hasImg = inner.some((c) => c.type === 'image');
      out.push({
        role: 'tool',
        tool_call_id: b.tool_use_id,
        content: (b.is_error ? 'LỖI: ' : '') + (t || (hasImg ? '[ảnh]' : '(không có kết quả)')),
      });
    }
    const parts = [];
    for (const b of blocks) {
      if (b.type === 'text' && nonEmpty(b.text)) parts.push({ type: 'text', text: b.text });
      else if (b.type === 'image' && imageOf(b))
        parts.push({
          type: 'image_url',
          image_url: { url: `data:${imageOf(b).media};base64,${imageOf(b).data}` },
        });
    }
    if (parts.length)
      out.push({
        role: 'user',
        content: parts.every((p) => p.type === 'text') ? parts.map((p) => p.text).join('\n') : parts,
      });
  }
  return out;
}

function buildOpenAI({ model, messages, tools, system }) {
  const ts = (tools || []).map((t) => ({
    type: 'function',
    function: {
      name: t.name,
      description: String(t.description || '').slice(0, 1000),
      parameters: isObj(t.input_schema) ? t.input_schema : { type: 'object', properties: {} },
    },
  }));
  return { model, messages: toOpenAIMessages(messages, system), ...(ts.length ? { tools: ts } : {}) };
}

let seq = 0;
function parseOpenAI(d) {
  const msg = (d && d.choices && d.choices[0] && d.choices[0].message) || {};
  const content = [];
  const text = typeof msg.content === 'string' ? msg.content : textOf(msg.content);
  if (nonEmpty(text)) content.push({ type: 'text', text });
  for (const c of Array.isArray(msg.tool_calls) ? msg.tool_calls : []) {
    const fn = c.function || {};
    let input = fn.arguments;
    if (typeof input === 'string') {
      try {
        input = JSON.parse(input || '{}');
      } catch {
        input = {};
      }
    }
    if (fn.name)
      content.push({
        type: 'tool_use',
        id: c.id || `dc_${Date.now().toString(36)}_${(seq++).toString(36)}`,
        name: fn.name,
        input: isObj(input) ? input : {},
      });
  }
  const u = (d && d.usage) || {};
  return { content, usage: { input: u.prompt_tokens || 0, output: u.completion_tokens || 0 } };
}

function errorText(d) {
  const e = Array.isArray(d) ? d[0] && d[0].error : d && d.error;
  if (!e) return '';
  return typeof e === 'string' ? e : String(e.message || e.type || '');
}

/** Một lượt hỏi AI. req: { messages, tools, context, system, maxTokens, signal }. Trả { ok, content, provider, model, usage }
 *  hoặc { ok:false, status, error, fallback }: fallback=true khi mất mạng, hết hạn mức (429) hay máy chủ lỗi (5xx). */
async function ask(cfg, req, doFetch) {
  const c = clean(cfg);
  const p = PROVIDERS[c.provider];
  const label = p.label;
  if (!c.key) return { ok: false, status: 409, error: 'Chưa nhập khoá AI', fallback: true };
  const base = baseOf(c);
  if (!base) return { ok: false, status: 400, error: 'Chưa nhập địa chỉ API hợp lệ (https://…)' };
  if (!c.model) return { ok: false, status: 400, error: 'Chưa nhập tên model' };
  const system = req.context ? `${req.system}\n\nNgữ cảnh lúc này:\n${req.context}` : req.system;
  const input = { model: c.model, messages: req.messages, tools: req.tools, system, maxTokens: req.maxTokens };
  const anth = p.kind === 'anthropic';
  const url = anth ? base + '/v1/messages' : base + '/chat/completions';
  const headers = anth
    ? { 'content-type': 'application/json', 'x-api-key': c.key, 'anthropic-version': '2023-06-01' }
    : { 'content-type': 'application/json', authorization: 'Bearer ' + c.key };
  let r;
  try {
    r = await doFetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(anth ? buildAnthropic(input) : buildOpenAI(input)),
      signal: req.signal,
    });
  } catch {
    if (req.signal && req.signal.aborted) return { ok: false, aborted: true, error: 'Đã dừng' };
    return { ok: false, error: `Không kết nối được ${label} (mất mạng?)`, fallback: true, offline: true };
  }
  let d = null;
  try {
    d = await r.json();
  } catch {
    /* thân không phải JSON */
  }
  if (!r.ok) {
    const bad = r.status === 401 || r.status === 403;
    return {
      ok: false,
      status: r.status,
      error: redact(
        bad
          ? `${label} từ chối khoá (${r.status}). Kiểm tra lại khoá và quyền của khoá.`
          : errorText(d) || 'HTTP ' + r.status,
        c.key,
      ),
      fallback: r.status === 429 || r.status >= 500,
    };
  }
  const out = anth ? parseAnthropic(d) : parseOpenAI(d);
  if (!out.content.length) return { ok: false, status: 502, error: `${label} trả về nội dung rỗng`, fallback: true };
  return { ok: true, content: out.content, provider: c.provider, model: c.model, usage: out.usage };
}

module.exports = {
  PROVIDERS,
  clean,
  publicView,
  redact,
  toAnthropicMessages,
  toOpenAIMessages,
  buildAnthropic,
  buildOpenAI,
  parseAnthropic,
  parseOpenAI,
  ask,
};
