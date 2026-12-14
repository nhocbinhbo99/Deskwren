# Đóng góp cho Deskwren

Cảm ơn bạn muốn đóng góp. Deskwren phát hành theo giấy phép [AGPL-3.0](LICENSE).

## Trước khi bắt đầu

- Đóng góp của bạn được phát hành theo AGPL-3.0, cùng giấy phép với dự án.
- Việc lớn (tính năng mới, đổi cấu trúc dữ liệu): mở issue trao đổi trước.
- Không đưa khoá API, mật khẩu, token, file `.env` hay `config.json` thật vào repo, issue hay pull request.

## Chạy và kiểm tra

```bash
npm start      # mở http://127.0.0.1:4777
npm test       # toàn bộ test, không cần mạng (Deskwren, MCP, Ollama, GitHub đều giả lập)
```

Chạy Deskwren không cần `npm install`: chỉ dùng thư viện có sẵn của Node 18+. `playwright` là tuỳ chọn, chỉ cho S Test Hub kiểm tra giao diện.

Khi phát triển, chạy `npm ci` một lần để có ESLint và Prettier, rồi:

```bash
npm run lint          # ESLint
npm run format        # tự định dạng bằng Prettier
npm run format:check  # kiểm tra định dạng (CI chạy bước này)
```

## Thêm lệnh cho trợ lý

Mỗi tính năng mới nên có lệnh trong mảng `TOOLS` của `assistant.js` (tên, mô tả, `inputSchema`, mức quyền `read` / `edit` / `files` / `paid`). Lệnh này tự có mặt trong chat, trong bộ hiểu lệnh khi không có model và trong cổng MCP. Thêm test vào `assistanttest.js`.

## Quy ước

- Commit và pull request viết tiếng Việt hoặc tiếng Anh, mô tả rõ thay đổi và cách kiểm.
- Giữ pull request nhỏ, một mục đích.

## Nguồn gốc

Based on Socin by samuelmastercheef. Giữ nguyên `LICENSE` và dòng ghi nguồn này.
