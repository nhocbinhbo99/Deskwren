// Tệp chỉ chủ máy đọc được (mode 600). Windows không có quyền kiểu POSIX nên chỉ kiểm tệp có tồn tại.
const fs = require('fs');
module.exports = (f) => fs.existsSync(f) && (process.platform === 'win32' || (fs.statSync(f).mode & 0o777) === 0o600);
