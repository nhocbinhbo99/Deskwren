'use strict';
// Địa chỉ máy chủ đám mây (tuỳ chọn). Mặc định không có: Deskwren chạy hoàn toàn trên máy.
// DESKWREN_CLOUD_URL đặt địa chỉ mặc định; DESKWREN_NO_CLOUD=1 tắt mọi lần tự gọi ra máy chủ (kiểm tra mạng).
const DESKWREN_URL = (process.env.DESKWREN_CLOUD_URL || '').trim().replace(/\/+$/, '');
const DESKWREN_DISABLED = /^(1|true|yes)$/i.test(process.env.DESKWREN_NO_CLOUD || '');
// Chuẩn hoá địa chỉ: bỏ khoảng trắng, đường dẫn và "/" cuối, thêm https:// nếu thiếu.
function deskwrenBase(u) {
  let s = String(u || '').trim();
  if (!s) return '';
  if (!/^[a-z]+:\/\//i.test(s)) s = 'https://' + s;
  const m = s.match(/^(https?):\/\/([^/?#\s]+)/i);
  if (!m) return s.replace(/\/+$/, '');
  return `${m[1].toLowerCase()}://${m[2].toLowerCase()}`;
}
module.exports = { deskwrenBase, DESKWREN_URL, DESKWREN_DISABLED };
