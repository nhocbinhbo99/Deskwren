<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/deskwren-logo-dark.png">
    <img src="public/brand/deskwren-logo.png" width="360" alt="Deskwren">
  </picture>
</p>

<p align="center">Trợ lý <b>Deskwren AI</b> chạy ngay trên máy bạn: trò chuyện để mở ứng dụng, kiểm thử repo, triển khai VPS, điều khiển máy từ xa, và kết nối nhiều AI qua MCP.</p>

<p align="center">
  <a href="https://github.com/nhocbinhbo99/Deskwren/actions/workflows/ci.yml"><img src="https://github.com/nhocbinhbo99/Deskwren/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue" alt="Giấy phép AGPL-3.0"></a>
  <img src="https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white" alt="Node 18+">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey" alt="macOS, Windows, Linux">
</p>

<p align="center">Based on Socin</p>

---

## Deskwren là gì

Deskwren là trung tâm điều khiển của hệ sinh thái Deskwren, chạy trên máy tính của bạn tại `http://127.0.0.1:4777`. Màn chính là **cuộc trò chuyện với trợ lý Deskwren AI**: bạn gõ "mở VPS", "triển khai bản mới lên máy chủ", "kiểm thử repo này"… và trợ lý gọi đúng công cụ, cho bạn xem từng lệnh nó chạy. Trang **Ứng dụng** liệt kê mọi công cụ để mở bằng tay.

- **Chạy offline được.** Không đăng nhập, không có mạng vẫn dùng được với model AI trên máy (Ollama) hoặc bộ hiểu lệnh có sẵn.
- **Không giữ bí mật trong `.env`.** Khoá AI của doanh nghiệp nằm trong admin Deskwren; khoá trên máy lưu ở thư mục làm việc với quyền chỉ chủ máy đọc (mode 600) và không bao giờ trả về trình duyệt.
- **Không cần cài thư viện.** Chỉ dùng thư viện có sẵn của Node.

## Trò chuyện kiểu Claude
- **Trả lời chạy chữ dần:** chữ hiện ngay khi model viết, cả AI Deskwren lẫn model trên máy, ở Trò chuyện và Deskwren Code. Bấm nút vuông hoặc Esc để dừng: huỷ luôn yêu cầu tới model, giữ phần chữ đã có. AI Deskwren cần máy chủ Deskwren 0.179.0 trở lên (bản cũ tự quay về trả một lần). Test: `node test/streamtest.js`.
- **Sửa, hỏi lại, phiên bản:** sửa câu đã gửi hoặc bấm Hỏi lại; câu trả lời cũ giữ thành phiên bản, chuyển bằng ‹ 1/2 › dưới câu hỏi.
- **Rẽ nhánh:** mở cuộc trò chuyện mới chứa phần hội thoại tới một câu trả lời.
- **Nén hội thoại dài:** thư ký (model trên máy) tóm tắt phần cũ khi vượt ngưỡng token; model chỉ đọc tóm tắt + phần gần đây, màn hình vẫn giữ đủ. Ngữ cảnh → Nén ngay / Bỏ nén. Mã: `public/convcore.js`. Test: `node test/convtest.js`.
- **Duyệt quyền theo từng lệnh:** thẻ hỏi quyền có Cho phép / Cho phép trong cuộc này / Luôn cho phép lệnh này / Từ chối / Chặn lệnh này; bảng Lệnh có ô chọn Hỏi mỗi lần, Luôn cho phép (lưu ở máy), Chặn cho từng lệnh. Chặn được kiểm ở máy chủ (áp cả cổng MCP, Flow, Agent). Lệnh tốn phí luôn hỏi.
- **Xem trực tiếp HTML, SVG, sơ đồ Mermaid, thành phần React:** khối mã trong câu trả lời có nút Xem trước / Lưu thành artifact / Sao chép. Bản xem chạy trong iframe cách ly (`sandbox="allow-scripts"`), không đọc được dữ liệu của Studio. Mermaid và React tải từ CDN (cần mạng).
- **Trí nhớ về bạn:** điều lâu dài về bạn, chung cho mọi cuộc trò chuyện, chia nhóm Về bạn / Sở thích & cách làm / Đang làm / Điều cần nhớ. Thư ký tự rút sau vài câu hỏi, trợ lý ghi khi được nhờ "nhớ giúp", bạn xem / sửa / ghim / quên ở Ngữ cảnh. Không lưu mật khẩu, khoá, OTP, số thẻ.
- **Nhóm agent:** menu Agent → Nhóm agent với 4 chế độ Lần lượt, Song song, Làm – duyệt, Tranh luận; người tổng hợp / duyệt tuỳ chọn. Trong chat: `ask_agent_group`, `create_agent_group`.
- Ý tưởng học từ [LibreChat](https://github.com/danny-avila/LibreChat) (MIT) và LobeChat; mã viết mới, không chép mã của hai dự án.

## Dự án, luồng, định kỳ (ngữ cảnh kiểu Claude)
- **Dự án** có Hướng dẫn, Trí nhớ (AI tự ghi, bạn sửa được), Tệp (PDF, Word, PowerPoint, trang web; cắt đoạn cha-con, nhúng trên máy bằng Ollama, tìm kiếm lai từ khoá + ngữ nghĩa, trích nguồn), Artifacts (tài liệu, trang HTML, mã có phiên bản, xem trước, so khác biệt, khôi phục). Chat, luồng, Deskwren Code và Agent đều nạp ngữ cảnh gọn này (2.400 ký tự cho Qwen 4B).
- **Luồng:** việc lớn chạy song song ở server, trạng thái đang làm / chờ bạn / xong / lỗi, kết quả báo về khung chính, tin nhắn mới tự nhận diện thuộc luồng nào.
- **Định kỳ:** hằng ngày, hằng tuần, mỗi giờ, mỗi N phút, cron cho một yêu cầu, flow hoặc agent; mỗi lần chạy là một luồng.
- **Agent trong chat:** `create_agent` tạo bằng lời (quyền không vượt quyền khung chat), `@tên agent` để gọi, trợ lý tự gọi `ask_agent`; lệnh lớn của agent hiện thẻ Cho phép ngay trong chat.
- **Nhập từ AI khác:** Dự án → 📥 Nhập từ AI khác, đọc file xuất của Claude, ChatGPT, Gemini (Takeout) hoặc dán tay; xem trước, chọn mục, ẩn khoá/mật khẩu, rồi thành dự án Deskwren (hướng dẫn, tệp, trí nhớ, luồng). Mã: `importcore.js`, `import.js`. Test: `node test/importtest.js`.
- **Skill & MCP:** màn thư viện skill và lệnh MCP theo từng sản phẩm Deskwren, bật tắt từng mục; lệnh tắt không đưa cho trợ lý.
- Chi tiết thiết kế: [docs/deskwren-studio/ngu-canh-du-an.md](docs/deskwren-studio/ngu-canh-du-an.md). Mã: `project.js`, `threads.js`, `docextract.js`, `public/projcore.js`, `public/projui.js`. Test: `node test/projtest.js`.

## Deskwren Code (lập trình kiểu Claude Code)

Mở ở thanh trái Deskwren → **Deskwren Code** (`/code.html`). Chọn một thư mục dự án (hoặc clone repo GitHub), rồi giao việc bằng lời: agent đọc mã, tìm, sửa file, chạy lệnh terminal, dùng git, ghi kế hoạch.

- Lệnh của agent: `list_files`, `read_file`, `search`, `edit_file`, `write_file`, `run_command`, `git_status`, `git_diff`, `git_log`, `git_commit`, `todo_write` (`code.js`).
- Ba chế độ: **Kế hoạch** (chỉ đọc, đề xuất), **Hỏi trước** (mặc định: sửa file và chạy lệnh đều hiện diff/lệnh để duyệt), **Tự sửa file** (tự sửa, chạy lệnh vẫn hỏi). Lệnh chỉ đọc (`git status`, `ls`, `cat`...) tự chạy. Server kiểm tra quyền lần nữa, không tin trình duyệt.
- Mỗi lần sửa có diff và nút **Hoàn tác**; bảng bên: Thay đổi (git diff), Kế hoạch, File, Ngữ cảnh.
- An toàn: không ra ngoài thư mục dự án (kể cả qua symlink), không ghi vào `.git`, không đọc `.env`/khoá gửi cho AI, API chỉ nhận JSON từ trang local.
- Ghi nhớ dự án: tự đọc `DESKWREN.md` (hoặc `AGENTS.md`, `CLAUDE.md`); `/init` để agent tạo. Lệnh nhanh: `/explain`, `/review`, `/test`, `/commit`, `/clear`, `/diff`; `@file` chèn file; `!lệnh` chạy lệnh không cần model.
- Model: dùng chung nút Model của Studio (AI Deskwren hoặc Ollama trên máy, lời nhắc riêng cho lập trình). Dữ liệu ở `<workspace>/deskwren-studio/code*.json`, bản lưu hoàn tác ở `code-snaps/`.
- Test: `node test/codetest.js`.

### Điều phối 3 tầng (Điều phối → Thợ → Kiểm định)
- **Tầng 1 Điều phối**: agent Deskwren Code (Claude) lập kế hoạch, chia gói không chồng file, giao bằng `delegate_task`. Ở chế độ Kế hoạch vẫn đọc được mã và CSDL.
- **Tầng 2 Thợ**: jcode/Codex chạy trong **worktree git riêng** (nhánh `deskwren/tho-<id>` ở `<workspace>/deskwren-studio/worktrees/`), thư mục dự án không đổi cho tới khi gộp. `scope` (vd `["src/ui"]`) là phạm vi được sửa: file sửa ngoài phạm vi bị trả lại trước khi commit vào nhánh của thợ. `tasks` (tối đa 4 gói, phạm vi không chồng nhau) cho các thợ chạy **song song**. `node_modules`/`.venv` của dự án được nối sang worktree (không commit).
- **Phạm vi của thư mục**: bảng **Thợ** → *Phạm vi được sửa* (mỗi dòng một thư mục/file). Agent chính sửa ngoài phạm vi bị chặn ở máy chủ; thợ không ghi `scope` thì dùng phạm vi này.
- **Kiểm định trước khi gộp**: `list_workers` (id → diff), chạy test, rồi `apply_worker` (`apply` áp diff vào thư mục dự án, chưa commit; chồng với thay đổi đang có thì không đụng gì và báo; `discard` xoá worktree + nhánh). Gộp luôn hỏi người dùng, kể cả chế độ Tự sửa file. Bảng **Thợ** có nút Xem diff / Gộp / Bỏ.
- **CSDL chỉ đọc**: `db_query` chạy một câu SELECT/WITH/EXPLAIN/SHOW/PRAGMA đọc trên SQLite (`sqlite3 -readonly`, không có thì `node:sqlite` chỉ đọc) hoặc Postgres (`psql`, `BEGIN READ ONLY` + `default_transaction_read_only=on`, mật khẩu qua biến môi trường). Câu ghi, nhiều câu, CTE xoá, `SELECT INTO`, hàm đọc file bị chặn trước khi chạy; tối đa 200 dòng; luôn hỏi người dùng. Gắn CSDL ở bảng **Thợ** → *CSDL chỉ đọc* (lưu `deskwren-studio/code-db.json` mode 600). Nên dùng tài khoản DB chỉ có quyền đọc.
- **Kiểm định PR tự động**: Deskwren CI soát diff mỗi PR và báo dấu kiểm riêng **Deskwren Kiểm định**, xem [docs/deskwren-studio/deskwren-ci.md](docs/deskwren-studio/deskwren-ci.md#kiểm-định-pr-tầng-3).
- Mã: `public/tiercore.js` (phạm vi, SQL chỉ đọc, soát diff, hàm thuần), `worktree.js`, `delegate` trong `roles.js`, `db_query`/`list_workers`/`apply_worker` trong `code.js`, `review` trong `ci.js`. Test: `node test/tiertest.js`, `node test/citest.js`.

### Vai trò model: Claude điều phối, model trên máy làm thư ký, lõi khác làm thợ phụ
- **Điều phối** (mặc định AI Deskwren, tức Claude do admin cài; dự phòng Gemini rồi model trên máy): hiểu yêu cầu, sửa mã nhiều bước, quyết định giao việc.
- **Thư ký** (Ollama trên máy, miễn phí): tóm tắt phần lịch sử cũ trước khi gửi cho Điều phối (đỡ token, màn hình vẫn giữ đủ lịch sử), ghi **nhật ký dự án** (xong / dở / rủi ro) ở `<workspace>/deskwren-studio/journal/` để đọc được cả khi mất mạng.
- **Thợ phụ**: Gemini (khoá Google AI Studio riêng, có gói miễn phí), [jcode](https://github.com/1jehuang/jcode) (MIT), [Codex](https://github.com/openai/codex) (Apache-2.0, cần đăng nhập ChatGPT hoặc khoá API của chính người dùng), model trên máy. Điều phối gọi lệnh `delegate_task` để giao việc trọn gói; luôn hỏi người dùng trước. jcode/Codex tự sửa file trong thư mục dự án (`jcode run --json`, `codex exec -o`), xong báo file đổi theo git; Gemini/model trên máy chỉ trả mã đề xuất.
- **Mất mạng:** kiểm tra mạng 15 giây một lần và ngay khi AI Deskwren rớt; mọi vai chuyển sang model trên máy, jcode tự dùng Ollama, Codex chỉ chạy nếu bật `--oss`. Có mạng lại thì quay về như cũ.
- Cài đặt ở nút **Model** trong Deskwren Code → **Vai trò model** (chọn lõi cho từng vai, khoá Gemini, sổ token 7 ngày). Dữ liệu: `roles.json`, `roles-keys.json` (mode 600), `roles-usage.json`. Mã: `public/rolecore.js` (hàm thuần), `roles.js` (`/api/roles/*`). Test: `node test/rolestest.js`.
- **Dự phòng khi lõi lỗi:** lõi vừa lỗi được cho **tạm nghỉ** để lượt sau dùng ngay lõi kế (mất kết nối/quá tải 1 phút tăng dần tới 15 phút, hết hạn mức 10 phút, khoá sai/chưa đăng nhập 30 phút; lỗi do yêu cầu không tính). Có mạng lại thì lõi đám mây nghỉ vì mất kết nối được thử lại ngay. Khung **Vai trò model** hiện lõi đang nghỉ, 5 lần chuyển gần nhất (`roles-switches.json`, giữ 50) và nút **Thử lại ngay**. Khung chat chuyển sang model trên máy cả khi AI Deskwren hết hạn mức (429) hoặc quá tải (5xx); AI Deskwren đã tự chuyển nhà cung cấp phía máy chủ (social ≥ 0.189.0) thì nhãn lõi hiện model dự phòng. Mã: `failClass`, `noteFail`, `byHealth` trong `public/rolecore.js`, `roles.js`. Test: `node test/rolestest.js`.

### Flow và Agent (Deskwren)
- Menu **Flow**: thiết kế luồng công việc kéo thả, khối tròn nối đường chấm. Bước: Bắt đầu (chạy tay hoặc hằng ngày lúc HH:MM), Hỏi AI, Agent, Lệnh / app (mọi lệnh Deskwren, Deskwren, MCP), Điều kiện (chứa chữ hoặc hỏi AI Có/Không), Chờ duyệt, Kết quả. Bấm ＋ cạnh một bước để thêm và nối bước tiếp. Biến `{{input}}` và `{{Tên bước}}`. Có 3 mẫu và nút "AI thiết kế" từ mô tả.
- Menu **Agent**: tên, vai trò, hướng dẫn, model (Tự động / AI Deskwren / Trên máy), mức quyền, lệnh được phép, dự án làm ngữ cảnh, flow được chạy. "AI tạo agent" từ mô tả nhu cầu. Kéo agent và kết nối (Deskwren, Deskwren, máy chủ MCP) từ cột trái lên flow; thả kết nối lên bước Agent để cho agent dùng.
- An toàn: lệnh thay đổi lớn (`files`, `paid`) trong flow hay agent luôn dừng chờ bấm Cho phép; bước Chờ duyệt dừng chờ Duyệt / Từ chối. Quyền của flow/agent không vượt mức đã đặt.
- Trợ lý chat (và AI khác qua cổng MCP) có thêm lệnh `list_flows`, `run_flow`, `list_agents`, `ask_agent`.
- Dữ liệu ở `<workspace>/deskwren-studio/flows/`, `agents.json`, `runs.json`. Mã: `flow.js`, `public/flowcore.js`, `public/flowui.*`. Test: `node test/flowtest.js`.

### Tìm và học từ bên ngoài (Deskwren)
- **Tìm web tự động:** AI tự gọi `web_search` khi câu hỏi cần thông tin mới (tin tức, giá, tỷ giá, phiên bản, sự kiện gần đây), không cần bật từng lần; ngữ cảnh có dòng ngày giờ để model biết lúc nào kiến thức đã cũ. Nguồn **Tự động** (mặc định): máy chủ Deskwren trước nếu đã đăng nhập và admin bật Deskwren → Cài đặt → 🔎 Tìm web (Brave, Tavily, SearXNG; cần Deskwren 0.174.0), không được thì tìm ngay trên máy (`websearch.js`, mặc định DuckDuckGo bản HTML không cần khoá; hoặc khoá Brave/Tavily riêng, SearXNG tự host). Đổi ở nút **Model → Tìm web** (Tự động / Chỉ qua Deskwren / Chỉ trên máy, nút Thử tìm); cấu hình `websearch.json` mode 600, không dùng `.env`. Model nhỏ trên máy luôn có `web_search` và `web_read` trong 40 lệnh. Lệnh `web_read` tải trang công khai về máy này và đọc thành chữ (link GitHub tự đổi sang bản chữ thô, chặn địa chỉ nội bộ, trang dài đọc tiếp bằng `start`). Câu trả lời ghi nguồn `[1](địa chỉ)`, dưới câu trả lời có dòng chip **🌐 Nguồn**. Dùng được trong chat, chat máy trạm, Agent và Flow (cùng sổ lệnh).
- **Học thêm có duyệt:** nút **📚 Đề xuất lưu** dưới câu trả lời nhờ AI soạn đề xuất tri thức kèm `sources` (trang đã đọc). Lệnh `knowledge_propose` luôn hiện thẻ xin phép; đề xuất vào hàng chờ, admin Deskwren duyệt thì mở PR lên GitHub. AI không tự lưu.
- **Nhập agent/skill từ link:** menu Agent → ô **Nhập từ link** (SKILL.md hoặc thư mục skill trên GitHub, gist, trang mẫu prompt). Deskwren đọc frontmatter (`name`, `description`, `allowed-tools`), chỉ giữ lệnh Deskwren có thật (WebSearch → `web_search`, Read → `files_list`…), báo lệnh bị bỏ, nhờ AI chọn thêm lệnh khi skill không ghi, cảnh báo nội dung lạ (bảo bỏ qua hướng dẫn, đòi khoá, chạy script tải về; khi đó ép quyền Chỉ xem). Ra bản nháp, bấm **Lưu agent** mới lưu; nút **📚 Gửi vào thư viện skill** gửi vào kho tri thức chờ duyệt. Trong chat có lệnh `import_agent_from_link` (chỉ trả bản nháp, đồng ý thì `create_agent`).
- Mã: `learn.js`, `websearch.js`, lệnh trong `assistant.js` và `flow.js`. Test: `node test/learntest.js`, `node test/websearchtest.js`. Ảnh: `docs/deskwren-studio/hoc-ben-ngoai/`.

### Kiểm tra SEO không cần khoá API (Deskwren)
- Ba lệnh chỉ đọc, chạy trên máy, không cần tài khoản Deskwren hay khoá Google: `seo_page_check` (kiểm tra một trang: tiêu đề, mô tả, H1, canonical, noindex, HTTPS, ảnh thiếu alt, liên kết, địa chỉ, Open Graph, JSON-LD), `seo_schema` (dựng JSON-LD LocalBusiness/Organization/Product/Article/FAQPage/BreadcrumbList/WebSite, báo trường thiếu), `seo_sitemap` (robots.txt, sitemap index, .gz, bot AI bị chặn, URL lạc tên miền).
- Mã đo và trả số liệu, model chỉ giải thích, nên model trên máy (Qwen 4B) dùng được. Không có model thì gõ "kiểm tra SEO <link>" hoặc "xem sitemap <tên miền>" vẫn chạy.
- Ngưỡng và danh sách kiểm tra chuyển ý từ [claude-seo](https://github.com/AgriciDaniel/claude-seo) (MIT, ghi chú bản quyền ở đầu `seo.js`), viết lại bằng JavaScript không thư viện ngoài. Không chạy JavaScript của trang; chặn địa chỉ nội bộ.
- Mã: `seo.js`, lệnh trong `assistant.js`. Test: `node test/seotest.js`.

## Trình duyệt (tiện ích Deskwren cho Chrome/Edge)

Mở thanh trái → **Trình duyệt** (`/browser.html`). Tiện ích `extension/deskwren-browser` (Manifest V3) giống Claude in Chrome: giao việc bằng lời, Deskwren AI đọc trang, bấm, gõ, điền form, chuyển trang, lấy dữ liệu (bảng, danh sách) ra CSV hoặc gửi vào Studio thành artifact.

- **Cài:** `chrome://extensions` → Chế độ nhà phát triển → Tải tiện ích đã giải nén → chọn `extension/deskwren-browser`. Ghép với Studio bằng mã 6 ký tự (Trình duyệt → Tạo mã ghép), hoặc đăng nhập Deskwren trực tiếp trong tiện ích.
- **Studio gọi trình duyệt:** trợ lý chat, Agent, Flow và AI khác qua cổng MCP có lệnh `browser_task` (việc nhiều bước, trả chữ + CSV), `browser_read`, `browser_extract`, `browser_open`, `browser_tabs`, `browser_click`, `browser_type`, `browser_fill`, `browser_status`. Tiện ích giữ một yêu cầu chờ việc (long-poll) tới Studio, không mở cổng.
- **An toàn:** xin phép từng trang; gửi form, đăng, mua, thanh toán, xoá, chuyển tiền luôn hỏi trước (kể cả việc Agent/Flow giao); Facebook, Messenger, Instagram, Threads, LinkedIn, Zalo chỉ đọc và soạn sẵn ("Chép + mở nhóm" để tự đăng); không đọc/điền mật khẩu, OTP, số thẻ; chữ trong trang là dữ liệu, không phải lệnh; viền + nút Dừng trên trang. Studio chỉ nhận Origin `chrome-extension://` ở các đường `/api/browser/` dành riêng và bắt buộc khoá `sbx_…` (lưu bản băm, mode 600).
- Mã: `browser.js`, `public/browser.html`, `public/browserui.js`, `extension/deskwren-browser/` (chi tiết trong README của tiện ích). Tự đăng ký tài khoản: hồ sơ tự điền, CAPTCHA để người dùng tự bấm, mail xác minh qua IMAP (`mail.js`). Test: `node test/browsertest.js`, `node test/signuptest.js`, `node extension/deskwren-browser/test/e2e.js` (Chromium thật).

## Terminal (terminal ngay trong Studio)

Thanh trái → **Công cụ → Terminal** (`/terminal.html`): terminal chạy ngay trong Studio, có menu lệnh nhanh.
- Nhiều phiên (thẻ, bấm đúp để đổi tên), mỗi phiên nhớ thư mục; `cd` trong lệnh được giữ cho lệnh sau. ↑↓ xem lệnh cũ, Ctrl+C dừng, Ctrl+L xoá màn hình.
- Lệnh đang chờ nhập (y/n, câu hỏi) thì gõ chữ rồi Enter để gửi vào lệnh. Nút **Dừng** dừng cả nhóm tiến trình.
- **Lệnh nhanh** bên phải sửa được (mỗi dòng `Nhóm | Tên | lệnh`), lưu ở `<workspace>/deskwren-studio/terminal.json`.
- AI: `terminal_run` chạy lệnh ở phiên "Deskwren AI", **luôn hỏi trước từng lệnh** (không có "Luôn cho phép"), không chạy sudo, có giới hạn thời gian; `terminal_read` đọc output gần đây. Hai lệnh này không mở qua cổng MCP. Plugin `plugins/terminal`.
- Mỗi lệnh chạy riêng bằng shell của máy (zsh/bash, đăng nhập), không cần gói native; không hợp với chương trình toàn màn hình (vim, top) hay lệnh hỏi mật khẩu.
- Mã: `terminal.js`, `public/terminal.html`, `public/terminalui.js`. Test: `node test/termtest.js`.

## Điều khiển ứng dụng máy tính (agent-desktop)

Tuỳ chọn, mặc định **tắt**. Bật ở **Plugin & kết nối → Điều khiển ứng dụng máy tính**. Studio gọi [agent-desktop](https://github.com/vercel-labs/agent-desktop) (Vercel Labs, Apache-2.0, miễn phí, chạy offline) để đọc và thao tác ứng dụng trên máy qua cây trợ năng của hệ điều hành (macOS AX, Windows UI Automation, Linux AT-SPI), không chụp màn hình. agent-desktop không có model: model của Studio (Claude điều phối hoặc Ollama) quyết định.

- **Cài:** nút "Cài agent-desktop" chạy `npm install agent-desktop@1` vào `<workspace>/deskwren-studio/agent-desktop` (không cần quyền admin), hoặc tự cài `npm i -g agent-desktop` / `brew install agent-desktop`. macOS: cấp quyền Trợ năng (Accessibility) cho Deskwren (nút "Cấp quyền").
- **Lệnh:** đọc `desktop_status`, `desktop_apps`, `desktop_windows`, `desktop_snapshot` (chạy ngay); thao tác `desktop_click`, `desktop_type`, `desktop_press`, `desktop_scroll`, `desktop_launch` hỏi người dùng **mỗi lần**, không có "Luôn cho phép". Dùng được trong chat, luồng, Agent, Flow, Máy trạm; tắt thì model không thấy lệnh.
- **An toàn:** không điều khiển Facebook/Messenger (cả cửa sổ có tên Facebook), trình duyệt và Zalo (việc web dùng tiện ích trình duyệt Deskwren), trình quản lý mật khẩu, Keychain; không gõ vào ô mật khẩu/OTP/số thẻ; chữ gõ đi qua stdin; ref chỉ nhận từ lần chụp của Studio; không gửi phím tắt nguy hiểm (`--force`). Cổng MCP của Deskwren cho AI bên ngoài không liệt kê và không chạy lệnh `desktop_*`.
- Mã: `desktop.js` (`/api/desktop/*`), khung trong `public/chat.js`. Cấu hình `desktop.json` (mode 600). Test: `node test/desktoptest.js` (`AGENT_DESKTOP_BIN=… node test/desktoptest.js` để thử thêm bản thật).

## Máy trạm (chat với Studio này từ máy khác)

Mở thanh trái → **Máy trạm** (`/station.html`). Máy này thành máy trạm: từ laptop, điện thoại, trình duyệt khác, đăng nhập Deskwren (<máy chủ>/station) rồi chat với Studio ở đây, giống Claude Code Remote.

- **Kết nối ra ngoài, không mở cổng:** Studio giữ một luồng SSE tới Deskwren để nhận việc và POST kết quả lên; mất mạng tự nối lại (lùi dần tới 60 giây, phát hiện treo sau 75 giây).
- **Chạy ở máy trạm:** vòng lặp model ↔ lệnh (AI Deskwren hoặc Ollama ở máy này), lệnh Deskwren/MCP, Flow, Agent, Deskwren Code (chọn thư mục dự án đã thêm trong Deskwren Code). File và kết quả đầy đủ ở lại máy này; Deskwren chỉ nhận chữ trả lời và tóm tắt lệnh.
- **Ghép cặp một lần:** đã đăng nhập Deskwren thì bấm **Bật máy trạm**; chưa thì tạo mã ở Deskwren → Máy trạm và nhập vào đây. Khoá máy trạm (`sts_…`) lưu ở `<workspace>/deskwren-studio/station.json` (mode 600), tách khỏi khoá Creator. **Gỡ ghép cặp** thu hồi khoá trên Deskwren.
- **An toàn:** đặt quyền tối đa cho máy khác (Chỉ xem / Xem và thao tác / Đầy đủ), bật/tắt Deskwren Code cho máy khác. Lệnh `files`/`paid`, sửa file, chạy lệnh, commit luôn gửi thẻ **Cho phép** về máy đang chat (15 phút không trả lời thì từ chối). Trang Máy trạm có nhật ký việc được giao và nút Dừng.
- Mã: `station.js`, `public/station.html`, `public/stationui.js`. Cần máy chủ Deskwren bản 0.168.0 trở lên. Test: `node test/stationtest.js`.
- **Nguồn AI cho cổng API AI của Deskwren** (tắt sẵn): tích **Cho Deskwren dùng model trên máy này làm nguồn AI**, chọn model cho dùng và số yêu cầu cùng lúc (1–4). Dự án khác gọi `/api/integration/ai/v1` của máy chủ Deskwren (chuẩn OpenAI, khoá Deskwren cấp); Deskwren chuyển yêu cầu chat/nhúng xuống qua kết nối máy trạm, máy này gọi Ollama `/v1/chat/completions` hoặc `/v1/embeddings` rồi gửi kết quả lên. Không kèm lệnh, file hay dự án nào của máy. Quá số lượt cùng lúc thì báo bận để Deskwren chuyển dự phòng. Cần máy chủ Deskwren 0.192.0 trở lên.

## Cài đặt và chạy

Cần **Node 18+** và **git**.

```bash
git clone https://github.com/nhocbinhbo99/Deskwren.git
cd Deskwren
cp config.example.json config.json   # tuỳ chọn, xem phần Cấu hình
npm start
```

Mở **http://127.0.0.1:4777**. Trên macOS có thể bấm đúp `start.command`, trên Windows bấm đúp `start-windows.cmd`. Cổng 4777 bận thì Deskwren tự thử cổng kế tiếp.

Cập nhật: `git pull` rồi chạy lại.

Lần đầu mở, chọn một trong hai:

- **Đăng nhập Deskwren:** nhập địa chỉ Deskwren (ví dụ `https://cloud.example.com`) và **khoá Creator** (Deskwren → Nội dung & Đăng bài → Khoá Creator). Có AI Deskwren, lệnh Deskwren (tài khoản mạng xã hội, bài nháp, máy từ xa) và kho plugin mới nhất.
- **Dùng offline:** dùng model trên máy và các công cụ cục bộ.

## Trò chuyện với Deskwren AI

- **Bố cục gọn kiểu Claude:** thanh trái tối giản dùng chung (Trò chuyện, Dự án, Deskwren Code; các công cụ khác gom vào nhóm **Công cụ**, thu gọn được), khung chat ở giữa, ô nhập ở dưới. Trò chuyện trong dự án có **cột dự án bên phải**: luồng kèm trạng thái, các cuộc trò chuyện, tóm tắt kiến thức. Nút **Luồng mới** mở một cuộc trò chuyện riêng chạy song song. Bấm một luồng ở cột phải để chat luồng song song với khung chính; màu: vàng đang chạy, cam chờ bạn, xanh xong, đỏ lỗi. Deskwren Code có thanh kế hoạch trên ô nhập. Mã: `public/studionav.js`, `public/studio.css`.
- **Cuộc trò chuyện:** tìm, ghim, đổi tên, xoá. Gõ `/` để chọn lệnh, nút **Lệnh** xem mọi lệnh theo nhóm. Mỗi lệnh trợ lý chạy hiện thành một khối, bấm vào để xem tham số và kết quả.
- **Xin phép trước việc lớn:** triển khai VPS, sao lưu, tạo bài nháp Deskwren, lệnh MCP có thể phá huỷ đều hiện thẻ để bạn đồng ý. Ô **Quyền**: Chỉ xem / Xem và thao tác / Đầy đủ.
- **Dự án và ngữ cảnh:** mỗi dự án có hướng dẫn, trí nhớ, tệp và artifacts (xem mục bên trên). Cuộc trò chuyện trong dự án luôn gửi kèm ngữ cảnh gọn; nút **Ngữ cảnh** cho xem đúng những gì trợ lý nhận.
- **Mở ứng dụng ngay cạnh chat:** công cụ mở từ chat hiện ở khung bên.
- **Đính kèm ảnh** vào câu hỏi.

### Chọn model

Nút **Model** dưới khung chat có ba chế độ:

| Chế độ | Dùng gì |
|---|---|
| Tự động | AI trực tuyến khi có mạng (khoá của bạn hoặc tài khoản Deskwren), mất mạng, hết hạn mức hay máy chủ lỗi thì dùng model trên máy |
| AI trực tuyến | Chỉ dùng AI trực tuyến: khoá AI của bạn, hoặc nhà cung cấp mà admin doanh nghiệp đã chọn nếu đã đăng nhập Deskwren |
| Chỉ trên máy | Ollama, mặc định **Qwen3.5 4B** (tải khoảng 3,4 GB, dùng khoảng 6 GB RAM) |

**AI bằng khoá của bạn (cách nhanh nhất để chat với AI thật):** mở nút **Model**, mục **AI bằng khoá của bạn**, chọn Claude, OpenAI, Gemini, OpenRouter (hoặc địa chỉ tương thích OpenAI như LM Studio), gõ tên model, dán khoá rồi bấm **Lưu và thử**. Khoá lưu ở `deskwren-studio/direct-ai.json` (quyền chỉ chủ máy đọc), không bao giờ trả về trình duyệt và chỉ gửi tới nhà cung cấp bạn chọn. Lưu hoặc xoá khoá cần mở Deskwren bằng địa chỉ có `?k=` mà `npm start` in ra. Mã: `src/directai.js`, `public/directui.js`; test: `node test/directaitest.js`.

Lần đầu dùng model trên máy: bấm **Cài Ollama** (Homebrew trên macOS, không có thì mở trang tải), rồi **Đồng ý tải** model. Không có model nào thì vẫn có bộ hiểu lệnh ("mở VPS", "bật zoom worker", `/vps_servers`…).

## Plugin và MCP

**Deskwren gọi AI khác.** Trang **Plugin & kết nối** có kho plugin Deskwren (S Draw, Blender, Figma, GitHub, Playwright, Context7, Thư mục, Bộ nhớ, Đọc trang web…; khi offline dùng bản có sẵn) và danh sách máy chủ MCP đã kết nối (bật, tắt, thử, gỡ; thêm máy chủ HTTP hoặc stdio). S Draw được tự dò khi bật "Cho AI kết nối". Mã khoá máy chủ MCP lưu trên máy, không trả về trình duyệt.

**AI khác gọi Deskwren.** Cổng MCP (mặc định tắt) cho Claude Desktop, Cursor, Claude Code, Windsurf, VS Code dùng các công cụ Deskwren:

- HTTP: `http://127.0.0.1:<cổng>/mcp` với `Authorization: Bearer <mã>` (mã tạo trong trang Plugin & kết nối).
- stdio: `node src/mcp-stdio.js`, hoặc bấm **Thêm vào Claude Desktop** (file cấu hình không chứa mã khoá).
- Ba mức quyền: chỉ xem, xem và thao tác, đầy đủ.

## Công cụ đi kèm

| Công cụ | Làm gì |
|---|---|
| **Deskwren CI** | CI riêng thay GitHub Actions: tự chạy test mọi repo khi có commit/PR, báo xanh/đỏ lên GitHub, một token cho mọi repo ([hướng dẫn](docs/deskwren-studio/deskwren-ci.md)) |
| **Test Hub** | Lint, build, test, quét bảo mật và kiểm tra giao diện cho repo GitHub; lịch sử và thống kê |
| **Build Hub** | Mở app Build Hub (dựng bản Mac, Windows, Android, iOS) nếu đã cài trên máy; tự tìm và khởi động |
| **VPS** | Thêm máy chủ qua SSH key, triển khai repo GitHub (PM2, Docker Compose, systemd), tự cập nhật bằng cron, dọn rác, sao lưu và khôi phục, Docker, PM2, systemd, cổng, dung lượng |
| **GitHub** | Liệt kê, tạo, chuyển Public/Private, lưu trữ, xoá repo (bắt gõ lại tên), thống kê |
| **Kho file** | File tải về theo danh mục (sao lưu VPS, báo cáo, bản build…), ghi chú, tìm kiếm |
| **Claude Workflow** | Workflow agent cho Claude Code (`claude -p`), dọn cache, xem plugin, MCP, dự án |
| **Creator** | Concept → ý tưởng → kịch bản → ảnh → video → lịch đăng; đẩy bài nháp sang Deskwren ([chi tiết](docs/creator-deskwren.md)) |
| **Remote** | Điều khiển máy Windows từ máy này qua RustDesk và Tailscale; tạo bộ cài một chạm cho máy Windows |
| **Zoom worker** | Chạy worker Zoom giữ phòng của Deskwren trên máy này (dành cho admin Deskwren) |

### Ghi chú theo công cụ

- **VPS:** máy này phải SSH được vào VPS bằng key. Repo private dùng "Deploy key" (chỉ đọc). Bản cập nhật build lỗi thì tự về bản cũ. Có thể gửi kết quả qua Telegram.
- **Creator:** giọng đọc dùng CIT Voice Studio nếu có (cổng 8001), không có thì dùng `say` của macOS; video ghép bằng ffmpeg. AI viết ý tưởng, kịch bản dùng chung model của Deskwren, mặc định ưu tiên model trên máy (Ollama → AI Deskwren → Claude Code). Trợ lý, agent và Flow gọi Creator qua các lệnh `creator_*`; lên lịch đăng luôn hỏi trước và chỉ tạo bài nháp hoặc gói file để người tự đăng.
- **Remote:** cần đăng nhập Deskwren (khoá của admin hoặc chủ doanh nghiệp). Mật khẩu RustDesk không đi qua Deskwren hay Deskwren.
- **Zoom worker:** lấy khoá worker từ Deskwren theo tài khoản admin, hoặc dán khoá worker. Mỗi bot là một Chrome riêng (khoảng 400–700 MB RAM).

## Cấu hình

`config.json` (sao từ `config.example.json`, không đưa lên git):

| Khoá | Mặc định | Ý nghĩa |
|---|---|---|
| `port` | `4777` | Cổng chạy |
| `workspace` | `~/TestHubWorkspace` | Thư mục làm việc: repo, báo cáo, dữ liệu chat (`deskwren-studio/`), khoá trên máy |
| `githubToken` | trống | Token GitHub cho Test Hub, GitHub; có thể dùng `gh auth login` hoặc biến môi trường `GITHUB_TOKEN` thay vì ghi vào file |
| `owner` | trống | Tài khoản/tổ chức GitHub mặc định |
| `apps` | danh sách có sẵn | Thêm công cụ của bạn: `type` là `internal` (trang trong Deskwren), `web` (nhúng một địa chỉ) hoặc `launch` (chạy lệnh, ví dụ `open -a "Tên App"`) |
| `fileSources` | `~/DeskwrenBuilds/_out` | Thư mục ngoài (chỉ đọc) hiện trong Kho file |

## Bảo mật

- Deskwren chỉ nghe ở `127.0.0.1` và chặn yêu cầu từ trang web khác (kiểm tra Host, Origin và `Sec-Fetch-Site` ở `src/reqguard.js`, test `reqguardtest.js`). Nó có quyền vào máy chủ và khoá của bạn, nên **đừng mở cổng ra Internet**. Cần dùng từ xa thì đi qua đường hầm SSH hoặc Tailscale.
- Cổng MCP mặc định tắt và cần mã Bearer.
- Xem, đổi cổng MCP và thêm, bật tắt, gỡ máy chủ MCP cần **mã giao diện** (`uiauth.js`, test `uiauthtest.js` + `assistanttest.js`) ở `<workspace>/deskwren-studio/ui-key` (mode 600). `start.command` mở trang kèm `?k=<mã>`; server đặt cookie `deskwren_ui` (HttpOnly, SameSite=Strict) rồi bỏ `k` khỏi địa chỉ. Chương trình khác trên máy, kể cả AI đang nối qua cổng MCP, không tự nâng quyền cổng hay đọc mã khoá cổng được. `node src/server.js` in sẵn địa chỉ có mã.
- Lệnh thay đổi lớn luôn hỏi trước.
- **Chú thích lệnh MCP** (`public/aicore.js` `toolHints`, test `hinttest.js`): mỗi lệnh khai đủ `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint` theo hành vi thật (ví dụ `vps_deploy`, `desktop_click` có thể phá huỷ); cổng MCP trả đúng 4 chú thích, model không nhận trường này. Thêm lệnh mới thì khai chú thích và thêm một dòng vào bảng trong `hinttest.js`.
- **Không ghép đầu vào vào lệnh shell** (`syscmd.js`, test `syscmdtest.js`, `selftest.js`): Test Hub gọi `git` với URL và nhánh là tham số riêng (trước đây URL có dấu nháy chạy được lệnh chèn); tìm chương trình trong PATH, `gh auth token`, quét cổng `lsof` gọi thẳng chương trình. Shell chỉ còn ở lệnh cố định của Test Hub (npm/pip/go) và lệnh mở app người dùng tự đặt trong `config.json`.
- Báo lỗ hổng: xem [SECURITY.md](SECURITY.md).

## Phát triển

```bash
npm test   # toàn bộ test, không cần mạng: Deskwren, MCP, Ollama, GitHub, VPS đều giả lập
```

Cấu trúc chính:

| File | Vai trò |
|---|---|
| `server.js` | Máy chủ HTTP, danh sách ứng dụng, Test Hub, Build Hub |
| `assistant.js` | Trợ lý Deskwren AI: sổ lệnh, model (AI Deskwren, Ollama), lưu trò chuyện và dự án, cổng MCP |
| `mcpclient.js` | Gọi máy chủ MCP khác (Streamable HTTP, SSE, stdio) |
| `mcp-stdio.js` | Cầu nối stdio cho Claude Desktop |
| `public/aicore.js` | Lõi trợ lý dùng chung cho trình duyệt và Node |
| `public/convcore.js` | Phiên bản câu hỏi, rẽ nhánh, nén hội thoại (hàm thuần) |
| `public/mdcore.js` | Markdown an toàn cho câu trả lời của AI, dùng chung cho Trò chuyện và Deskwren Code (test `mdtest.js`) |
| `public/artview.js` | Xem trực tiếp HTML, SVG, Mermaid, React trong khung cách ly |
| `public/memcore.js`, `memory.js` | Trí nhớ về bạn (lõi thuần + `/api/memory/*`, lệnh `user_memory`) |
| `public/groupcore.js` | Nhóm agent 4 chế độ (`execGroup` trong `flow.js`) |
| `public/chat.*` | Giao diện Deskwren |
| `directai.js`, `public/directui.js` | AI bằng khoá của bạn (Claude, OpenAI, Gemini, OpenRouter, địa chỉ tương thích OpenAI): nhập ở nút **Model**, khoá lưu mode 600 (`direct-ai.json`), test `node test/directaitest.js` |
| `public/pluginui.js` | Trang Plugin & kết nối (tách khỏi `chat.js`; hàm thuần `gwHttp` có test `node test/pluginuitest.js`) |
| `public/apps.html` | Trang Ứng dụng |
| `project.js`, `threads.js`, `docextract.js`, `public/projcore.js`, `public/projui.js` | Dự án (hướng dẫn, trí nhớ, tệp, artifacts), luồng, định kỳ, nạp tài liệu |
| `flow.js`, `public/flowcore.js`, `public/flowui.*` | Flow và Agent |
| `ci.js`, `ciplan.js`, `ciyaml.js` | Deskwren CI: vòng chạy, các hàm thuần lên kế hoạch (`ciplan.js`, test `node test/ciplantest.js`) và đọc YAML workflow |
| `seo.js` | Kiểm tra SEO không cần khoá (trang, schema, sitemap), chuyển ý từ claude-seo (MIT) |
| `vps*.js`, `github.js`, `files.js`, `claude.js`, `creator.js`, `remote.js`, `zoom.js` | Từng công cụ |

Thêm tính năng cho trợ lý: thêm lệnh vào mảng `TOOLS` trong `assistant.js`. Lệnh tự có trong chat, bộ hiểu lệnh và cổng MCP. Xem [CONTRIBUTING.md](CONTRIBUTING.md).

## Giấy phép

[GNU AGPL-3.0](LICENSE).

Deskwren là bản sửa đổi, phát hành theo AGPL-3.0. Based on Socin by samuelmastercheef. Bản quyền phần mã gốc thuộc tác giả gốc. Kết nối máy chủ đám mây là tuỳ chọn: đặt `DESKWREN_CLOUD_URL` để chọn địa chỉ máy chủ, hoặc `DESKWREN_NO_CLOUD=1` để Deskwren không tự gọi ra ngoài.

---

*English summary: Deskwren is a local-first desk assistant. The cloud integration is optional. It runs on your machine (Node 18+, no dependencies), lets you operate Deskwren tools by chatting, works offline with Ollama (Qwen3.5 4B by default) or with your organisation's AI through a Deskwren account, and speaks MCP in both directions. Run `npm start` and open http://127.0.0.1:4777. Licensed under AGPL-3.0.*
