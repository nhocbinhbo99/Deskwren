// Chốt chặn đầu vào của máy chủ: chỉ nhận yêu cầu từ chính máy này, từ giao diện Deskwren hoặc tiện ích đã ghép cặp.
// - Host phải là 127.0.0.1/localhost (chống DNS rebinding).
// - Yêu cầu khác GET phải có Origin local (hoặc không có Origin: công cụ dòng lệnh, cổng MCP).
// - Trang web khác không gọi được /api/, kể cả GET (Sec-Fetch-Site: cross-site), để route GET nào lỡ có tác dụng phụ
//   cũng không thành lỗ CSRF. Trình duyệt hiện đại đều gửi Sec-Fetch-Site; công cụ dòng lệnh thì không.
const LOCAL_HOST = /^(127\.0\.0\.1|localhost)(:\d+)?$/;
const LOCAL_ORIGIN = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;
const EXT_ORIGIN = /^(chrome|moz)-extension:\/\/[a-z0-9-]{10,64}$/i;

/**
 * @param {{ method?: string, pathname: string, headers: object, extPath?: (p: string) => boolean }} q
 * @returns {boolean} true nếu được phép
 */
function allowed({ method = 'GET', pathname, headers = {}, extPath = () => false }) {
  if (!LOCAL_HOST.test(headers.host || '')) return false;
  const origin = headers.origin;
  const fromExt = !!origin && EXT_ORIGIN.test(origin);
  // Tiện ích Deskwren chỉ được gọi các đường /api/browser/ dành riêng (browser.js kiểm khoá ghép cặp).
  if (origin && /-extension:/.test(origin)) return fromExt && extPath(pathname);
  if (method !== 'GET' && origin && !LOCAL_ORIGIN.test(origin)) return false;
  if (String(pathname).startsWith('/api/') && headers['sec-fetch-site'] === 'cross-site') return false;
  return true;
}

module.exports = { allowed };
