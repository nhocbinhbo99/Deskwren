<p align="center"><img src="public/brand/deskwren-icon.svg" width="96" alt="Deskwren"></p>

<h1 align="center">Deskwren</h1>

<p align="center">A local AI desk assistant. Chat to open tools, test repos, deploy to a VPS, drive your desktop and browser, and connect other AI apps over MCP.</p>

<p align="center"><a href="LICENSE">AGPL-3.0</a> · Node 18+ · macOS, Windows, Linux</p>

<p align="center">Based on Socin by samuelmastercheef</p>

<p align="center"><b>English</b> · <a href="README.vi.md">Tiếng Việt</a></p>

---

## What is Deskwren

Deskwren runs on your own computer at `http://127.0.0.1:4777`. The main screen is a **chat with the Deskwren AI assistant**: type "open S VPS", "deploy the new build", "test this repo"… and the assistant calls the right tool and shows you every command it runs. The **Apps** page lists every tool if you prefer to click.

- **Works offline.** No account and no network needed: use a local model (Ollama) or the built-in command parser.
- **No secrets in `.env`.** Keys are stored in the workspace with owner-only permissions (mode 600) and are never sent back to the browser.
- **No runtime dependencies.** Only Node's standard library.
- **Optional cloud.** A cloud server can add hosted AI and extra commands, but nothing depends on it (see [Configuration](#configuration)).

## Features

### Chat
- Streaming answers from both the cloud AI and local models; stop with the square button or Esc.
- Edit a sent message or regenerate; older answers are kept as versions (‹ 1/2 ›). Branch a conversation from any answer.
- Long conversations are compacted by a local "secretary" model; the screen keeps the full history. Code: `public/convcore.js`.
- Per-command permissions: Allow / Allow in this chat / Always allow / Deny / Block. Blocks are enforced on the server, including the MCP gateway, Flows and Agents. Paid commands always ask.
- Live preview of HTML, SVG, Mermaid and React blocks in a sandboxed iframe; save them as artifacts.
- Long-term memory about you (about you / preferences / current work / things to remember), editable and never storing passwords, keys, OTPs or card numbers.
- Agent groups with four modes: sequential, parallel, do–review, debate.

### Projects, threads and schedules
- **Projects** with instructions, memory, files (PDF, Word, PowerPoint, web pages; local embeddings with Ollama, hybrid keyword + semantic search, citations) and versioned artifacts.
- **Threads** run large jobs in parallel on the server and report back to the main chat.
- **Schedules**: daily, weekly, hourly, every N minutes or cron, for a prompt, a Flow or an Agent.
- **Import from other AIs**: read exports from Claude, ChatGPT or Gemini (Takeout) into a Deskwren project. Code: `src/importcore.js`, `src/import.js`.
- Design notes: [docs/deskwren-studio/ngu-canh-du-an.md](docs/deskwren-studio/ngu-canh-du-an.md) (Vietnamese).

### Deskwren Code
A coding agent at `/code.html`: pick a project folder (or clone a GitHub repo) and give it a task. It lists, reads, searches and edits files, runs commands, uses git and keeps a plan.

- Three modes: **Plan** (read only), **Ask first** (default: every edit and command shows a diff or command to approve), **Auto-edit** (edits apply, commands still ask). The server re-checks permissions.
- Every edit has a diff and **Undo**. The agent cannot leave the project folder (symlinks included), write into `.git`, or send `.env` files and keys to the model.
- Project memory from `DESKWREN.md`, `AGENTS.md` or `CLAUDE.md`; slash commands `/explain`, `/review`, `/test`, `/commit`, `/diff`; `@file` to attach, `!cmd` to run a command directly.
- **Three-tier orchestration**: the orchestrator splits work into non-overlapping packages and hands them to workers (jcode, Codex) that run in their own git worktrees with an allowed `scope`. Changes outside the scope are rejected, and merging a worker's diff always asks you.
- **Read-only database access**: `db_query` runs one read-only statement on SQLite or Postgres, max 200 rows, always with approval.
- **Model roles**: an orchestrator (cloud AI, falling back to Gemini, then local), a local secretary that summarises history and keeps a project journal, and helper engines. When the network drops every role switches to local models, and failing engines are rested with back-off before being retried.

### Flows and Agents
- **Flows**: a drag-and-drop workflow editor with steps for triggers (manual or daily), AI prompts, agents, commands/apps/MCP tools, conditions, approvals and results. `{{input}}` and `{{Step name}}` variables; "AI design" from a description.
- **Agents**: name, role, instructions, model, permission level, allowed commands, project context and flows. Risky commands inside a Flow or Agent always stop for approval.

### Web search and learning
- The assistant calls `web_search` and `web_read` on its own when a question needs fresh information, and cites sources. Search goes through the cloud server when configured, otherwise runs locally (DuckDuckGo HTML by default, or your own Brave, Tavily or SearXNG).
- Import an agent or skill from a link (a `SKILL.md` on GitHub, a gist, a prompt page). Only real Deskwren commands are kept and suspicious content forces read-only permissions.

### SEO checks without API keys
`seo_page_check`, `seo_schema` and `seo_sitemap` audit a page, build JSON-LD and inspect robots.txt and sitemaps. The code measures; the model only explains, so a small local model is enough. Checklist adapted from [claude-seo](https://github.com/AgriciDaniel/claude-seo) (MIT).

### Browser extension (Chrome / Edge)
`extension/deskwren-browser` (Manifest V3) lets the assistant read pages, click, type, fill forms and extract tables to CSV. Load it unpacked from `chrome://extensions` and pair it with a 6-character code. Every site needs permission; submitting, posting, buying, paying or deleting always asks first; social networks are read and draft only; passwords, OTPs and card numbers are never read or filled.

### Built-in terminal
`/terminal.html`: multiple sessions that remember their folder, quick-command menu, Ctrl+C to stop. The AI's `terminal_run` asks before **every** command, never runs `sudo`, and is not exposed over MCP.

### Desktop control (optional, off by default)
Uses [agent-desktop](https://github.com/vercel-labs/agent-desktop) (Apache-2.0) to read and operate apps through the OS accessibility tree (macOS AX, Windows UI Automation, Linux AT-SPI). Every action asks each time; password managers, browsers and messaging apps are off limits.

### Workstation mode
Make this computer a workstation and chat with it from a laptop, phone or another browser through the cloud server. The connection is outbound only (SSE), no port is opened, files stay on this machine, and every risky step sends an approval card to the device you are chatting from.

### Bundled tools

| Tool | What it does |
|---|---|
| **Deskwren CI** | Self-hosted CI: runs tests for your repos on every commit/PR and reports status to GitHub ([guide](docs/deskwren-studio/deskwren-ci.md), Vietnamese) |
| **S Test Hub** | Lint, build, test, security scan and UI check for GitHub repos, with history |
| **S Build Hub** | Finds and launches the S Build Hub app if installed |
| **S VPS** | Add servers by SSH key, deploy (PM2, Docker Compose, systemd), auto-update, backup/restore, cleanup |
| **S GitHub** | List, create, change visibility, archive and delete repos |
| **File store** | Downloaded files by category, notes, search |
| **S Claude** | Claude Code workflows (`claude -p`), cache cleanup, plugins, MCP |
| **S Creator** | Concept → script → images → video → posting schedule ([details](docs/creator-deskwren.md), Vietnamese) |
| **S Remote** | Control Windows machines via RustDesk and Tailscale |
| **S Zoom worker** | Run a Zoom worker on this machine (needs `SHUB_ZOOM_REPO`) |

## Getting started

Requires **Node 18+** and **git**.

```bash
git clone https://github.com/nhocbinhbo99/Deskwren.git
cd Deskwren
cp config.example.json config.json   # optional, see Configuration
npm start
```

Open **http://127.0.0.1:4777**. On macOS you can double-click `start.command`, on Windows `start-windows.cmd`. If port 4777 is taken, Deskwren tries the next one. To update: `git pull` and start again.

### Choosing a model

The **Model** button under the chat has three modes:

| Mode | Uses |
|---|---|
| Auto | Cloud AI when online and signed in, otherwise the local model |
| Cloud only | The provider configured on your cloud server (Claude, Gemini or OpenAI) |
| Local only | Ollama, default **Qwen3.5 4B** (about 3.4 GB download, about 6 GB RAM) |

First time with a local model: click **Install Ollama**, then **Download** the model. With no model at all, the built-in command parser still works ("open S VPS", `/vps_servers`…).

## MCP

**Deskwren calls other AI tools.** The **Plugins & connections** page lists bundled plugins (Blender, Figma, GitHub, Playwright, Context7, filesystem, memory, fetch…) and lets you add any MCP server over HTTP or stdio.

**Other AI apps call Deskwren.** The MCP gateway (off by default) exposes Deskwren tools to Claude Desktop, Cursor, Claude Code, Windsurf and VS Code:

- HTTP: `http://127.0.0.1:<port>/mcp` with `Authorization: Bearer <token>` (create the token on the Plugins & connections page).
- stdio: `node src/mcp-stdio.js`, or click **Add to Claude Desktop**.
- Three permission levels: read only, read and act, full.

## Configuration

`config.json` (copied from `config.example.json`, never committed):

| Key | Default | Meaning |
|---|---|---|
| `port` | `4777` | Port to listen on |
| `workspace` | `~/TestHubWorkspace` | Working folder: repos, reports, chat data (`deskwren-studio/`), local keys |
| `githubToken` | empty | GitHub token for S Test Hub and S GitHub; `gh auth login` or `GITHUB_TOKEN` also work |
| `owner` | empty | Default GitHub user or organisation |
| `apps` | built-in list | Add your own tools: `internal`, `web` (embed a URL) or `launch` (run a command) |
| `fileSources` | `~/DeskwrenBuilds/_out` | Extra read-only folders shown in the file store |

Environment variables:

| Variable | Meaning |
|---|---|
| `DESKWREN_CLOUD_URL` | Address of an optional cloud server. Unset by default, so Deskwren runs fully locally |
| `DESKWREN_NO_CLOUD=1` | Never contact the cloud server automatically |
| `SHUB_CONFIG` | Path to an alternative `config.json` |

## Security

- Deskwren listens only on `127.0.0.1` and rejects requests from other origins. It has access to your servers and keys, so **never expose the port to the Internet**; use an SSH tunnel or Tailscale for remote access.
- The MCP gateway is off by default and needs a Bearer token. Managing the gateway and MCP servers requires the UI key in `<workspace>/deskwren-studio/ui-key` (mode 600), delivered as an HttpOnly, SameSite=Strict cookie.
- Risky commands always ask first. User input is never concatenated into shell commands (`src/syscmd.js`).
- Every MCP tool declares `readOnlyHint`, `destructiveHint`, `idempotentHint` and `openWorldHint` according to what it really does.
- Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## Development

```bash
npm test                 # full test suite, no network needed (cloud, MCP, Ollama, GitHub, VPS are all faked)
npm run smoke            # quick check: start the server and load the main pages
npm ci                   # install dev tools (ESLint, Prettier)
npm run lint             # ESLint
npm run format:check     # Prettier (npm run format to fix)
```

Project layout:

| Path | Role |
|---|---|
| `src/server.js` | HTTP server, app list, S Test Hub, S Build Hub |
| `src/assistant.js` | Assistant: command registry (`TOOLS`), models, chats and projects, MCP gateway |
| `src/code.js`, `src/roles.js`, `src/worktree.js` | Deskwren Code, model roles, worker worktrees |
| `src/flow.js`, `src/project.js`, `src/threads.js` | Flows and Agents, projects, threads and schedules |
| `src/mcpclient.js`, `src/mcp-stdio.js` | MCP client (HTTP, SSE, stdio) and stdio bridge |
| `src/vps*.js`, `src/github.js`, `src/creator.js`, … | Individual tools |
| `public/*core.js` | Pure logic shared by the browser and Node (tested directly) |
| `public/*.html`, `public/*.js` | User interface |
| `extension/deskwren-browser/` | Browser extension |
| `plugins/` | Bundled plugins (`deskwren-plugin.json`) |
| `test/` | Tests, run with `node:test` |

To add an assistant command, add it to the `TOOLS` array in `src/assistant.js` (or call `ai.register` from another module). It is automatically available in chat, the command parser and the MCP gateway. See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

## License

[GNU AGPL-3.0](LICENSE). Deskwren is a modified version, Based on Socin by samuelmastercheef; copyright in the original code remains with its author.
