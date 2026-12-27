# Giải Phẫu Toàn Tập Hệ Điều Hành AI Agentic Của Trendify: Từ Câu Prompt Đầu Tiên Đến Kiểm Thử Trình Duyệt Sống

> **Tài liệu thuộc chuyên mục:** `docs/learn/`  
> **Mã chủ đề:** `08-agentic-engineering-architecture-deep-dive`  
> **Phạm vi:** Sổ tay tra cứu gốc (Master Reference) giải thích trọn vẹn kiến trúc, ý nghĩa từng Rule / Skill / Subagent / Hook / MCP và hành trình chi tiết từng bước khi bạn gõ 1 câu prompt **Sửa lỗi (`flow-bug`)** hoặc **Làm tính năng mới (`flow-feature-*` / `flow-epic`)** trong dự án Trendify (~500,000 MAU).  
> **Liên quan:** [AGENTS.md](../../AGENTS.md), [ADR 0009](../adr/0009-agentic-workflow-and-subagent-architecture.md), [CONTEXT.md](../CONTEXT.md) và [eslint.config.mjs](../../eslint.config.mjs).

---

## Mục Lục Nhanh

1. [Bức Tranh Toàn Cảnh & Bản Đồ Cây Thư Mục Hệ Thống Agent](#1-bức-tranh-toàn-cảnh--bản-đồ-cây-thư-mục-hệ-thống-agent)
2. [Từ Điển Giải Nghĩa Từng Mảnh Ghép (Router, 11 Rules, 17+22 Skills, 6 Subagents, Hooks & MCP)](#2-từ-điển-giải-nghĩa-từng-mảnh-ghép-ai-làm-gì-phát-biểu-luật-gì)
3. [Hành Trình Chi Tiết #1: Khi Bạn Prompt SỬA MỘT LỖI (`flow-bug`)](#3-hành-trình-chi-tiết-1-khi-bạn-prompt-sửa-một-lỗi-flow-bug)
4. [Hành Trình Chi Tiết #2: Khi Bạn Prompt LÀM MỘT TÍNH NĂNG MỚI (`flow-feature-*` & `flow-epic`)](#4-hành-trình-chi-tiết-2-khi-bạn-prompt-làm-một-tính-năng-mới-flow-feature---flow-epic)
5. [ Luồng Tồn Đọng (`flow-triage`) & Sổ Tay Cầm Lái Dành Cho Bạn](#5-luồng-tồn-đọng-flow-triage--sổ-tay-cầm-lái-dành-cho-bạn)

---

## 1. Bức Tranh Toàn Cảnh & Bản Đồ Cây Thư Mục Hệ Thống Agent

### 1.1. Tại sao dự án cần cả một "Hệ điều hành Agentic" thay vì chỉ chat tự do với AI?

Ở một dự án lớn như **Trendify** (Next.js 16.3 App Router + React 19.2 + TanStack Query v5 + Zustand v5 + OKLCH Design System + Song ngữ `vi`/`en` hướng tới ~500,000 MAU), việc gõ prompt bảo một AI đơn lẻ *"Làm cho tôi tính năng X"* sẽ vấp phải **4 căn bệnh cố hữu của LLM**:

1. **Ô nhiễm ngữ cảnh (`Context Pollution`):** Nhồi hàng chục trang quy tắc vào cùng 1 cửa sổ chat làm AI bị "loãng não", đọc trước quên sau khi cuộc hội thoại kéo dài.
2. **Đoán mò & Tự chấm điểm (`Shotgun Debugging & Self-Grading Bias`):** Cùng một AI vừa tự đoán lỗi sửa đại, vừa tự viết code, tự viết bài test nương tay rồi tự khen code mình sạch.
3. **Trôi lệch kế hoạch (`Plan Drift`):** Viết sẵn kế hoạch chi tiết cho 10 phần việc ngay từ phút đầu tiên; tới khi làm xong phần 2 thì cấu trúc code thật đã đổi, làm 8 phần sau lệch hoàn toàn chữ ký hàm.
4. **Quên quy tắc mềm (`Soft-Rule Decay`):** Dặn bằng lời là *"đừng gọi `fetch()` trần, đừng quên xóa log debug"*, nhưng làm tới tiếng thứ 2 AI mệt sẽ lén vi phạm nếu không có rào chắn tự động.

Hệ thống Agentic của Trendify giải quyết triệt để cả 4 căn bệnh trên bằng kiến trúc **5 Tầng Phòng Thủ Khép Kín**:

```mermaid
flowchart TB
    USER["👤 BẠN (Chỉ cần gõ tiếng Việt tự nhiên & Duyệt tại các Cổng chính)"] --> T1

    subgraph T1["TẦNG 1: CỔNG HẢI QUAN LUÔN BẬT (Always-On Dispatcher)"]
        AGENTS["AGENTS.md (< 8KB, tự động tiêm vào não Agent mỗi lượt)"]
    end

    T1 -->|"Phân loại vào đúng 1 trong 6 rổ & In bảng ROUTER"| T2

    subgraph T2["TẦNG 2: BỘ NHẠC TRƯỞNG & KỸ NĂNG NẠP LƯỜI (Composable 2-Tier Skills)"]
        FLOWS["6 Thin Orchestrator Flows (flow-bug, flow-feature-small/medium/large, flow-epic, flow-triage)"]
        PHASES["11 Atomic Phase Skills của Trendify (phase-* & diagnosing-bugs) + templates/ & checklists/"]
        UPSTREAM["22 Upstream Skills Quốc Tế (Plugin best-of-breed-workflows: mattpocock + superpowers)"]
        FLOWS --> PHASES
        PHASES -.->|"Kế thừa Luật Thép (Iron Laws)"| UPSTREAM
    end

    T2 -->|"Đọc đúng Luật của tầng đang chạm"| T3
    T2 -->|"Phái cử lính chạy ngầm ở phòng nhớ sạch"| T4

    subgraph T3["TẦNG 3: BỘ LUẬT ĐƠN TRÁCH NHIỆM (.agents/rules/*.md)"]
        RULES["9 Technical Domain Rules + 2 Process & Tooling Rules"]
    end

    subgraph T4["TẦNG 4: ĐỘI ĐẶC NHIỆM 6 SUBAGENTS & TRÌNH DUYỆT SỐNG"]
        SCOUT["🔭 codebase-scout (Read-Only)"]
        CRITIC["🛡️ spec-critic (Read-Only)"]
        IMPL["⚡ slice-implementer (TDD Branch)"]
        QA["🧪 qa-adversary (Write tests/ only)"]
        AUDIT["🔍 code-auditor (Read-Only)"]
        BROWSER["🌐 browser-verifier + 46 Chrome DevTools MCP Tools"]
    end

    T4 --> T5

    subgraph T5["TẦNG 5: RÀO CHẮN CỨNG TỰ ĐỘNG (Zero-Trust Automated Guards)"]
        ESLINT["eslint.config.mjs (8 Luật AST chặn màu hex, fetch trần, localStorage, deep import...)"]
        HOOKS[".agents/hooks.json (pre-tool-guard.mjs chặn --no-verify/rm -rf & stop-guard.mjs chặn sót DEBUG)"]
        VITEST["Bộ 53 file Vitest (bao gồm 6 file Governance Tests tự kiểm tra chính hệ thống Agent)"]
    end
```

---

### 1.2. Bản đồ vị trí vật lý của mọi file cấu thành hệ thống

```text
trendify/
├── AGENTS.md                                       # [Luôn nạp] Trạm điều phối gốc + Bảng chỉ mục toàn dự án (< 8KB)
├── eslint.config.mjs                               # [Chốt chặn AST] Bắt lỗi kiến trúc ngay lúc gõ code / lint
├── .agents/                                        # Trái tim Hệ điều hành AI của dự án Trendify
│   ├── hooks.json                                  # Bảng công tắc đăng ký sự kiện PreToolUse & Stop với Antigravity
│   ├── hooks/
│   │   ├── pre-tool-guard.mjs                      # Chặn --no-verify, git push --force, rm -rf vào thư mục gốc (< 50ms)
│   │   └── stop-guard.mjs                          # Quét các file src/ vừa sửa, chặn dừng lượt nếu quên xóa [DEBUG-xxxx]
│   ├── agents/                                     # 6 Nhân sự Subagents chuyên trách (Chạy trong Fresh Context riêng)
│   │   ├── codebase-scout.md                       # Trinh sát viên chỉ đọc -> xuất recon.md (<= 2KB)
│   │   ├── spec-critic.md                          # Phản biện gia Red-Team soi spec.md trên 5 tử huyệt 500k MAU
│   │   ├── slice-implementer.md                    # Kỹ sư code TDD từng Ticket dọc trên nhánh riêng
│   │   ├── qa-adversary.md                         # Kỹ sư gài bẫy kiểm thử (chỉ được ghi vào tests/)
│   │   ├── code-auditor.md                         # Kiểm toán viên soi tĩnh git diff 4 trục (BLOCKER / WARNING / NIT)
│   │   └── browser-verifier.md                     # Chuyên gia mở Chrome thật tự click qua 46 công cụ MCP
│   ├── rules/                                      # 11 Bộ Luật Đơn Trách Nhiệm (9 Kỹ thuật + 2 Quy trình)
│   │   ├── modular-architecture.md                 # Ranh giới Social+Buyer, cây thư mục, cấu trúc module, index.ts
│   │   ├── coding-conventions.md                   # Giới hạn dòng, đặt tên I*/T*/E*, thứ tự import, env.ts
│   │   ├── nextjs-and-performance.md               # Async APIs, RSC vs "use client" lá, Hydration, next/image, LCP/CLS
│   │   ├── ui-and-design-system.md                 # Màu OKLCH 2 tầng, <Text />, appToast, Responsive & A11y
│   │   ├── networking-and-query.md                 # httpClient, bộ 4 files services/, "use server" Actions, React Query
│   │   ├── state-management.md                     # Phễu lọc 4 cổng & Zustand v5 (createAppStore / createPersistedStore)
│   │   ├── routing-and-i18n.md                     # APP_ROUTES, 3 tầng proxy.ts, <AppLink>, song ngữ vi/en, ngày giờ
│   │   ├── security-and-auth.md                    # Cookie guest_id + HttpOnly JWT, luồng 401, resolveSafeCallbackUrl, XSS
│   │   ├── testing.md                              # Cây thư mục tests/, 5 bậc Seam Preference & nguyên tắc Mock biên
│   │   ├── git-and-tooling.md                      # Khóa cứng yarn, đặt tên nhánh/worktree, commit scopes & pre-commit
│   │   └── workflow-enforcement.md                 # Kỷ luật phỏng vấn 1 câu 4 phần, khóa cứng Cổng duyệt & .scratch/
│   └── skills/                                     # 17 Workspace Skills (6 Nhạc trưởng flow-* + 11 Kỹ năng nguyên tử)
│       ├── flow-bug/ · flow-feature-small/ · flow-feature-medium/ · flow-feature-large/ · flow-epic/ · flow-triage/
│       ├── phase-recon/ · phase-wayfinder/ · phase-grill/ · phase-spec/ · phase-tickets/ · phase-plan/
│       ├── phase-implement/ · phase-review/ · phase-handoff/ · diagnosing-bugs/ · phase-triage/
│       └── vercel-react-best-practices/            # Bộ quy tắc tối ưu hiệu năng React 19 / Next.js từ Vercel Engineering
├── .scratch/<effort-slug>/                         # Bàn nháp lưu hồ sơ của từng đợt làm tính năng (recon, map, spec, tasks, plans)
└── ~/.gemini/config/                               # Cấu hình Toàn cục trên máy Mac của bạn
    ├── mcp_config.json                             # Kết nối Node 23 tới chrome-devtools-mcp (mở khóa 46 công cụ trình duyệt)
    └── plugins/best-of-breed-workflows/            # 22 Skills gốc nguyên bản từ mattpocock/skills & obra/superpowers
```

---

## 2. Từ Điển Giải Nghĩa Từng Mảnh Ghép ("Ai làm gì, phát biểu luật gì?")

Để bạn hiểu tận gốc **tại sao mỗi file tồn tại và nó ra lệnh gì cho AI**, dưới đây là giải nghĩa đầy đủ của từng nhóm:

### 2.1. Cổng Hải Quan [AGENTS.md](../../AGENTS.md) — Cơ chế `Always-On` vs `Lazy-Loading`

- **Cách hoạt động ngầm:** Khác với các file trong `.agents/skills/` (mặc định AI chỉ nhìn thấy **tên + 1 dòng mô tả ngắn**, khi nào cần mới dùng lệnh `read_file` mở ra đọc để tiết kiệm bộ nhớ), file [AGENTS.md](../../AGENTS.md) được Antigravity **tự động chép nguyên văn vào đầu bộ não của Agent ở mọi lượt chat**.
- **Nó phát biểu luật gì?**
  1. Bắt buộc chấm kích cỡ mọi yêu cầu của bạn vào đúng 1 trong **6 luồng `flow-*`**.
  2. Bắt buộc mở đầu câu trả lời bằng khối **`🎯 [ROUTER]`** (ghi rõ đang ở Flow nào, Phase nào, có Cổng duyệt hay không) — giúp bạn nhìn lướt 2 giây là kiểm soát được AI có đi đúng đường ray không.
  3. Cấm tuyệt đối nhảy cóc viết code khi đang ở pha hỏi đáp hoặc khi chưa qua Cổng duyệt (`Approval Gate`).

---

### 2.2. Giải nghĩa trọn bộ 11 Rules trong `.agents/rules/` (1 File = 1 Trách nhiệm duy nhất)

Khi AI chuẩn bị thiết kế hoặc viết code chạm tới mảng nào, nó bắt buộc mở đúng file Rule của mảng đó ra đọc:

| # | File Rule | Ý nghĩa & Các phát biểu cốt lõi bên trong | Chặn thảm họa gì cho Trendify? |
|---|---|---|---|
| **1** | [modular-architecture.md](../../.agents/rules/modular-architecture.md) | Khóa biên giới repo chỉ làm **Social Media + Marketplace Buyer** (cấm nhét việc của **Seller Center** vào đây). Quy định `src/app/[locale]/*` chỉ là vỏ mỏng gọi Page từ `src/modules/<mod>/pages/*`. Module A muốn gọi Module B bắt buộc đi qua cửa chính `index.ts` (và cấm `index.ts` re-export bừa bãi `"use client"` component lớn). | Chống biến dự án thành "nồi lẩu thập cẩm" các module thọc sâu vào ruột nhau không thể tách rời. |
| **2** | [coding-conventions.md](../../.agents/rules/coding-conventions.md) | Giới hạn độ dài file (`.tsx ≤ 200` dòng, helper/store `.ts ≤ 150` dòng, service `≤ 250` dòng). Quy định đặt tên `IUser` (Interface), `TLocale` (Type), `ETheme` (Enum), `kebab-case.tsx` cho `components/ui/` và `PascalCase.tsx` cho `common/` & `modules/`. Thứ tự import 4 nhóm. Bắt buộc đọc biến môi trường qua `src/config/env.ts` (cấm `process.env.*` rải rác). | Giữ toàn bộ code do 6 Subagents khác nhau viết ra đều đồng nhất như một người viết, không có file dài 1.000 dòng. |
| **3** | [nextjs-and-performance.md](../../.agents/rules/nextjs-and-performance.md) | Nhắc `params`, `searchParams`, `cookies()`, `headers()` trong Next.js 16 là Async Promise phải `await`. Mặc định 100% là Server Component (`0KB` JS), đẩy `"use client"` xuống tận lá nhỏ nhất. Dùng `Promise.all` + `<Suspense>` chống tải tuần tự. Chống lỗi Hydration ở 3 vùng nhạy cảm (Theme, Breakpoint `<ViewportGate />`, Storage `useStoreHydrated`). Bắt buộc dùng `next/image` (cấm `<img>` trần) và chặn dung lượng file theo `UPLOAD_LIMITS` (`src/constants/upload.ts`), giữ `LCP < 2.5s`, `CLS < 0.1`. | Chống phình kích thước JS tải xuống máy người dùng, chống lỗi đỏ Hydration Mismatch và giật khung hình trên điện thoại. |
| **4** | [ui-and-design-system.md](../../.agents/rules/ui-and-design-system.md) | Khóa hệ màu 2 tầng **OKLCH** (cấm dùng biến `--primitive-*` trực tiếp, cấm gõ mã hex `bg-[#...]`, chỉ dùng semantic tokens như `bg-background`, `bg-card`, `bg-primary`). Bắt buộc dùng duy nhất `<Text />` cho mọi chữ viết (cấm `<h1>`–`<h6>`, `<p>` trần; giá tiền/con số phải gắn `font="mono" tabular`), dùng `appToast` thay vì gọi `sonner` trực tiếp. Bắt buộc chuẩn **A11y**: nút icon phải có `aria-label`, bẫy focus trong Modal, vùng bấm mobile `≥ 44px × 44px`. | Giao diện Sáng/Tối chuyển mượt không bao giờ bị chữ đen chìm vào nền đen, giá tiền thẳng hàng dọc, người dùng bàn phím thao tác trơn tru. |
| **5** | [networking-and-query.md](../../.agents/rules/networking-and-query.md) | Nguồn sự thật duy nhất cho giao tiếp dữ liệu: cấm gọi `fetch()` trần, bắt buộc qua `httpClient` (`@/networking`). Quy hoạch cứng 4 files trong `services/`: `schema.ts` (Zod v4), `api.ts` (HTTP + truyền `signal` hủy request), `actions.ts` (`"use server"` bọc `runServerAction` + validate Zod độc lập), `query.ts` (`queryOptions` / `mutationOptions` + `unwrapServerAction`). Prefetch có điều kiện trên RSC qua `<HydrateQueryProvider>`. Chuẩn hóa bắt lỗi bằng `isAppApiError(error)`. | Không bao giờ rò rỉ lỗi chưa chuẩn hóa ra màn hình hoặc gọi API thừa cho khách chưa đăng nhập. |
| **6** | [state-management.md](../../.agents/rules/state-management.md) | Đặt ra **Phễu lọc 4 cổng**: (1) Đóng mở nội bộ dùng `useState` → (2) Dữ liệu từ API dùng `React Query` (cấm chép sang Zustand) → (3) Bộ lọc/tìm kiếm dùng `URL Search Params` → (4) Qua cả 3 cổng trên mới được tạo Zustand Store qua `createAppStore` hoặc `createPersistedStore` (`@/store`). Bắt buộc truyền Atomic Selector `useStore(s => s.x)` hoặc `useShallow`, và dọn sạch khi đăng xuất qua `resetAllSessionStores()`. | Triệt tiêu căn bệnh lạm dụng global store gây re-render toàn trang và rò rỉ dữ liệu người dùng cũ sau khi đăng xuất. |
| **7** | [routing-and-i18n.md](../../.agents/rules/routing-and-i18n.md) | Mọi trang mới phải khai báo vào `<MODULE>_ROUTES` và gom về `APP_ROUTES` (`src/config/routes.ts`) với đúng 1 trong 3 quyền: `"public"`, `"guest"`, `"private"`. Cấm `next/link`, bắt buộc dùng `<AppLink>`, `<ExternalLink>` và `useAppRouter`. Cấm gõ cứng chữ tiếng Việt/Anh trong JSX; thêm key ở `.vi.json` phải thêm y hệt ở `.en.json`. Định dạng ngày giờ/tiền tệ qua `useFormatter` / `getFormatter` với múi giờ `Asia/Ho_Chi_Minh`. | Chống lỗi gãy link thiếu `/vi` hoặc `/en`, chống lộ chuỗi key thô trên giao diện tiếng Anh và chống lệch ngày giờ UTC/VN. |
| **8** | [security-and-auth.md](../../.agents/rules/security-and-auth.md) | Định danh kép: khách vãng lai tự có cookie `guest_id` (`0ms` tại `src/proxy.ts`); thành viên dùng `access_token` + `refresh_token` lưu trong **HttpOnly, Secure, SameSite=Lax cookies** (tuyệt đối 0 lộ JWT ra JS/localStorage). Khi gặp lỗi hết hạn `401`: ở trang `"public"` bật **Auth Dialog tại chỗ** (giữ nguyên nháp đang gõ), ở trang `"private"` xóa phiên và chuyển về `/login`. Kiểm tra `callbackUrl` qua `resolveSafeCallbackUrl` (`src/modules/auth/utils/index.ts`). Cấm `dangerouslySetInnerHTML` cho nội dung người dùng, tôn trọng `HTTP 429` và cấm in token/password/PII ra log. | Chống đánh cắp tài khoản qua XSS, chống tấn công Open Redirect sang web lừa đảo và chống lộ mật khẩu trong log hệ thống. |
| **9** | [testing.md](../../.agents/rules/testing.md) | Toàn bộ file kiểm thử đặt tại thư mục gốc `tests/` (cấm tạo `__tests__/` trong `src/`). Đặt thứ tự ưu tiên 5 bậc Seam: (1) Zod Schema → (2) Pure Utility / Networking → (3) Store & Hook → (4) Interactive Component → (5) Contract/Integration Test. Ưu tiên chạy code thật, chỉ mock ở ranh giới mạng/trình duyệt. | Giữ bộ test chạy siêu nhanh (232 bài chạy mất ~3.5 giây) và bắt được lỗi thật thay vì test giả tạo toàn mock. |
| **10** | [git-and-tooling.md](../../.agents/rules/git-and-tooling.md) | Khóa cứng trình quản lý gói **`yarn`** (cấm `npm install` đẻ ra `package-lock.json` rác). Quy định đặt tên nhánh (`feat/<scope>/<slug>`, `fix/...`, `spike/...`), dùng git worktree khi chạy song song, chuẩn commit `<type>(<scope>): ...` và bắt buộc xanh cả 3 lệnh `tsc` + `eslint` + `vitest` trước khi đóng việc. | Bảo vệ tuyệt đối cây thư viện `yarn.lock` và lịch sử Git sạch sẽ, rõ ràng theo từng module. |
| **11** | [workflow-enforcement.md](../../.agents/rules/workflow-enforcement.md) | Khóa kỷ luật hành vi của chính AI: bắt buộc đọc Flow & Phase Skill trước khi làm; khi phỏng vấn chỉ được hỏi **đúng 1 câu 4 phần mỗi lượt** rồi dừng chờ; khi chạm Cổng duyệt (`Approval Gate`) phải **dừng cứng** (kể cả vòng suy nghĩ lại tối đa 3 lần của `flow-bug`); mọi hồ sơ nháp phải cất đúng vào `.scratch/<slug>/`. | Ngăn chặn 100% tật xấu "AI nôn nóng tự biên tự diễn viết code luôn khi chưa hỏi ý bạn". |

---

### 2.3. Giải nghĩa Hệ thống Kỹ năng 2 Tầng (`.agents/skills/` + `best-of-breed-workflows`)

Hãy hình dung **Rules** là *"Luật giao thông & Tiêu chuẩn xây dựng"*, còn **Skills** là *"Quy trình từng bước để hoàn thành công việc"*:

1. **Tầng Nhạc Trưởng — 6 Thin Orchestrator Flows (`flow-*`):**
   Mỗi file chỉ dài ~30–60 dòng, không dạy chi tiết kỹ thuật mà chỉ cầm **bản phân công các bước & vị trí dừng xin phép bạn**:
   - [flow-bug/SKILL.md](../../.agents/skills/flow-bug/SKILL.md): Chẩn đoán thực nghiệm → **🛑 Dừng trình Phiếu Chẩn Đoán (tối đa 3 vòng)** → Sửa & khóa Regression Test → Kiểm định.
   - [flow-feature-small/SKILL.md](../../.agents/skills/flow-feature-small/SKILL.md): Chỉnh nhỏ ≤ 3 files trong 1 module → Hỏi xác nhận nhanh 1–2 câu → Code TDD & tự kiểm định gọn lẹ.
   - [flow-feature-medium/SKILL.md](../../.agents/skills/flow-feature-medium/SKILL.md): Làm 1 màn hình / luồng CRUD trong 1 module (2–5 tickets) → Hỏi sâu Socratic → Viết Spec & Tickets → **🛑 Dừng duyệt** → Code TDD → Kiểm định kép.
   - [flow-feature-large/SKILL.md](../../.agents/skills/flow-feature-large/SKILL.md): Tính năng liên hoàn chạm ≥ 2 modules (6–15 tickets) → Trinh sát → Hỏi sâu → Spec (có `spec-critic` phản biện) & Chia đợt sóng Waves → **🛑 Dừng duyệt** → Đánh cuốn chiếu từng Wave → Kiểm định kép.
   - [flow-epic/SKILL.md](../../.agents/skills/flow-epic/SKILL.md): Bài toán lớn nhiều sương mù / kiến trúc mới tinh → Có đủ 8 chặng và **2 Cổng duyệt cứng** (`Gate 1` duyệt Bản đồ `00-map.md`, `Gate 2` duyệt `spec.md` + Waves).
   - [flow-triage/SKILL.md](../../.agents/skills/flow-triage/SKILL.md): Sàng lọc một danh sách dài nhiều lỗi/yêu cầu lộn xộn thành bảng ưu tiên `P0`–`P3` → **🛑 Dừng duyệt** → Nhặt từng món đưa vào 5 luồng trên.

2. **Tầng Nguyên Tử — 11 Atomic Phase Skills (`phase-*` & `diagnosing-bugs`) + 22 Kỹ năng Quốc tế (`best-of-breed-workflows`):**
   - Mỗi kỹ năng `phase-*` chứa hướng dẫn chuyên sâu của đúng 1 công đoạn (đi kèm biểu mẫu `templates/*.template.md` và bảng chấm điểm `checklists/*.md`).
   - Đồng thời chúng được cấy trực tiếp các **Luật Thép (`Iron Laws`)** từ 2 bộ skill nổi tiếng thế giới là `mattpocock/skills` và `obra/superpowers` (cài trong `~/.gemini/config/plugins/best-of-breed-workflows/`):
     - **`Codebase-First Iron Law` (`mattpocock`):** Cái gì tự đọc code trả lời được thì cấm hỏi làm phiền User.
     - **`The TDD Iron Law` & `One-Test-At-A-Time` (`superpowers` + `mattpocock`):** Viết code `src/` trước khi thấy bài test chạy ĐỎ = xóa làm lại; mỗi nhịp chỉ viết đúng 1 bài test hành vi.
     - **`Zero Shotgun Debugging` & `3-Strike Stop Rule` (`superpowers`):** Cấm đoán mò khi chưa có lệnh tái hiện ĐỎ; sửa quá 3 lần không dứt điểm = dừng cứng báo cáo kiến trúc.
     - **`Subagent Distrust` & `Anti-Sycophancy` (`superpowers`):** Không tin mù quáng lời báo cáo của Subagent khác; không khen xã giao xuôi chiều khi review.
     - **`Verification Iron Law` (`superpowers`):** Cấm nói chữ "xong rồi / pass rồi" nếu chưa có kết quả chạy lệnh xanh tươi ngay trong lượt đó.

---

### 2.4. Giải nghĩa Đội hình 6 Specialist Subagents (`.agents/agents/`) & Cơ chế Chạy Ngầm

Khi Main Agent gọi công cụ `invoke_subagent`, Antigravity tạo ra **một phiên làm việc con hoàn toàn mới (Fresh Context)** ở hậu trường. Subagent tự đọc hàng chục file, chạy lệnh hoặc bấm trình duyệt, rồi **chỉ gửi 1 bản tóm tắt kết quả ngắn gọn về cho Main Agent** (toàn bộ log nháp dày đặc của Subagent tự động khép lại ở phòng riêng, giữ cho khung chat chính của bạn luôn nhẹ và tỉnh táo!):

| Subagent | Quyền hạn vật lý | Chức trách duy nhất | Xuất hiện ở đâu? |
|---|---|---|---|
| **🔭 [codebase-scout](../../.agents/agents/codebase-scout.md)** | `STRICT READ-ONLY` | Quét AST exports, cấu trúc module, ADRs, ESLint để nén thành báo cáo phạm vi ảnh hưởng `recon.md` (`≤ 2KB`). | Đầu `flow-epic`, `flow-feature-large`, `flow-triage`. |
| **🛡️ [spec-critic](../../.agents/agents/spec-critic.md)** | `STRICT READ-ONLY` | Đóng vai Kiến trúc sư đối lập (Red-Team), soi bản nháp `spec.md` trên 5 tử huyệt 500k MAU trước khi mang ra trình bạn duyệt. | `phase-spec` (trong Feature vừa phức tạp / Lớn / Epic). |
| **⚡ [slice-implementer](../../.agents/agents/slice-implementer.md)** | Đọc/Ghi `src/` + `tests/` trong đúng scope Ticket + Terminal | Nhận đúng 1 Ticket + 1 Micro-Plan trong bộ nhớ sạch mới tinh (trên `branch` riêng nếu chạy song song), lập trình TDD (`Red → Green → Refactor`) từ Schema tới UI. | `phase-implement` (và bước sửa code của `flow-bug`). |
| **🧪 [qa-adversary](../../.agents/agents/qa-adversary.md)** | Chỉ được ghi vào `tests/` & `.scratch/` (**Cấm chạm `src/`**) | (1) Dựng lệnh Vitest 1 dòng tái hiện lỗi ĐỎ cho `flow-bug`; (2) Viết bộ test biên khắc nghiệt độc lập để thử làm sập code của `slice-implementer`. | `diagnosing-bugs` (Bước 2 `flow-bug`) & cuối `phase-implement`. |
| **🔍 [code-auditor](../../.agents/agents/code-auditor.md)** | `STRICT READ-ONLY` + chạy `tsc`/`lint`/`vitest`/`git diff` | Thanh tra độc lập toàn bộ `git diff` theo 4 trục kỹ thuật, gắn nhãn `BLOCKER` / `WARNING` / `NIT` kèm đúng dòng `file:line`. | Nhánh A của `phase-review`. |
| **🌐 [browser-verifier](../../.agents/agents/browser-verifier.md)** | `STRICT READ-ONLY` code + **46 công cụ Chrome DevTools MCP** | Mở trình duyệt Google Chrome thật vào `localhost:3000`, tự click, điền form, kiểm tra Cookie `guest_id`/JWT, luồng `401`, giao diện Sáng/Tối OKLCH, màn hình Mobile `375px`, song ngữ `VI/EN`, A11y & tốc độ `LCP`. | Bước tái hiện UI của `flow-bug` & Nhánh B của `phase-review`. |

---

## 3. Hành Trình Chi Tiết #1: Khi Bạn Prompt SỬA MỘT LỖI (`flow-bug`)

Giả sử bạn gõ vào khung chat câu sau:
> *"Ở màn hình tiếng Việt, sau khi tôi đăng nhập thành công từ đường dẫn `/vi/login?callbackUrl=/vi/settings`, trình duyệt lại nhảy sang `/vi/vi/settings` và bị báo lỗi 404."*

Dưới đây là **sơ đồ và nhật ký giải phẫu chính xác từng bước một** những gì diễn ra bên trong máy:

```mermaid
sequenceDiagram
    actor U as Bạn (User)
    participant M as Main Agent (Chỉ huy)
    participant QA as qa-adversary / browser-verifier
    participant IMPL as Main / slice-implementer
    participant REV as code-auditor + Hooks

    U->>M: Gửi prompt mô tả lỗi redirect /vi/vi/settings
    Note over M: Đọc sẵn AGENTS.md -> Phân loại Sizing = Bug, In bảng ROUTER
    Note over M: Mở flow-bug -> diagnosing-bugs -> routing-and-i18n & security-and-auth

    M->>QA: Bước 2 - Phái Subagent tái hiện lỗi ĐỎ (dưới 5 giây)
    Note over QA: Viết test vào tests/modules/auth/utils/index.test.ts -> Chạy FAIL ĐỎ
    QA-->>M: Trả lệnh Feedback Loop 1 dòng + Bằng chứng FAIL ĐỎ

    Note over M: Đặt giả thuyết H1..H3 -> Xác nhận Root Cause tại resolveSafeCallbackUrl (src/ sạch tinh)

    M->>U: Bước 3 (DỪNG CỨNG) - Trình Phiếu Chẩn Đoán 3 Phần (Vòng 1/3), hỏi Bạn duyệt không?

    opt Nếu bạn KHÔNG chấp nhận / Phản biện (Tối đa 3 vòng 1/3 -> 2/3 -> 3/3)
        U->>M: Bác bỏ phương án 1 + Nêu góc nhìn phản biện
        Note over M: Suy nghĩ lại sâu trên Context hiện tại + Đọc kiểm chứng lại code thật
        M->>U: Trình Phiếu Chẩn Đoán mới (Vòng 2/3 hoặc 3/3) chờ bạn duyệt
    end

    U->>M: Gõ "Tôi duyệt"
    Note over M: Mở phase-implement/SKILL.md
    M->>IMPL: Bước 4 - Khóa Regression Test vĩnh viễn tại tests/ -> Sửa đúng file đã duyệt
    Note over IMPL: Chạy lại Feedback Loop 1 dòng -> Chuyển sang XANH (Quá 3 lần trượt -> 3-Strike Stop)
    IMPL-->>M: Bàn giao code sạch + test xanh

    M->>REV: Bước 5 - Chạy tsc + eslint + vitest + stop-guard.mjs + Review độc lập
    REV-->>M: 0 lỗi TS, 0 lỗi ESLint, 100% Vitest PASS, 0 sót [DEBUG-]
    M->>U: Báo cáo hoàn tất 4 ý ngắn gọn
```

### Nhật ký chi tiết từng bước của `flow-bug` (Đọc file gì, gọi ai, dừng lúc nào?)

#### 🔹 Chặng Tự Động 1 (Chạy liền mạch từ Bước 1 đến Bước 3 rồi mới dừng):

1. **Bước 0 & Bước 1 — Hải quan & Mở Nhạc trưởng:**
   - Nhờ [AGENTS.md](../../AGENTS.md) nằm sẵn trong não, Main Agent thấy đây là hành vi sai lệch runtime (`404`, lặp `/vi/vi`) → xếp vào **`Bug`** → in ngay khối `🎯 [ROUTER]` ở dòng đầu tiên.
   - Main Agent gọi `read_file` mở [flow-bug/SKILL.md](../../.agents/skills/flow-bug/SKILL.md) (nạp bảng 5 bước) rồi gọi tiếp `read_file` mở [diagnosing-bugs/SKILL.md](../../.agents/skills/diagnosing-bugs/SKILL.md) (kích hoạt luật **Zero Shotgun Debugging** từ `systematic-debugging`).
   - Thấy lỗi liên quan tới URL locale và `callbackUrl`, Main Agent đọc đúng 2 file luật liên quan là [routing-and-i18n.md](../../.agents/rules/routing-and-i18n.md) và [security-and-auth.md](../../.agents/rules/security-and-auth.md).

2. **Bước 2 — Tái hiện lỗi ĐỎ & Khoanh vùng gốc rễ (Tuyệt đối chưa sửa `src/`):**
   - **Nếu là lỗi hàm/logic (như ví dụ này):** Phái [qa-adversary.md](../../.agents/agents/qa-adversary.md) (hoặc chạy trực tiếp nếu 1 hàm nhỏ) dựng câu lệnh test 1 dòng `npx vitest run tests/modules/auth/utils/index.test.ts` truyền `"/vi/settings"` vào và chứng kiến kết quả chạy **FAIL ĐỎ**.
   - **Nếu là lỗi chỉ nổ trên trình duyệt (vỡ Dark Mode, mất cookie, kẹt Auth Dialog):** Main Agent kiểm tra cổng `http://localhost:3000` (nếu tắt thì tự bật `npm run dev` ngầm với `IsDaemon: true`), sau đó phái [browser-verifier.md](../../.agents/agents/browser-verifier.md) dùng 46 công cụ Chrome MCP mở trình duyệt bấm tái hiện lỗi thật.
   - Tiếp theo, Agent lập tối đa **3 giả thuyết khả bác bỏ (`H1, H2, H3`)**, đọc đúng file [src/modules/auth/utils/index.ts](../../src/modules/auth/utils/index.ts) (nếu cần đo runtime thì gắn tạm log `[DEBUG-xxxx]` cấm lộ PII/token, đo xong **gỡ sạch ngay khỏi `src/`** để kho code nguyên vẹn).

3. **Bước 3 — 🚦 CỔNG DUYỆT CHẨN ĐOÁN & PHƯƠNG ÁN SỬA (Điểm dừng duy nhất của `flow-bug`):**
   - Agent **dừng cứng mọi công cụ sửa file**, xuất ra màn hình cho bạn đọc **Phiếu Chẩn Đoán 3 Phần** gọn trong 1 trang:
     1. **🔍 Tại sao bị lỗi (`Root Cause & Evidence`):** Chỉ rõ `src/modules/auth/utils/index.ts:18` đang giữ nguyên tiền tố `/vi` trong `resolveSafeCallbackUrl`, nên khi đưa sang `useAppRouter` của `next-intl` nó tự cộng thêm `/vi` lần thứ hai thành `/vi/vi/settings`, kèm bằng chứng lệnh test vừa chạy ĐỎ.
     2. **💡 Phân tích cách giải quyết (`Fix Strategy — Đề xuất Vòng 1/3`):** Dùng hàm có sẵn `extractLocaleAndPath` từ `@/utils/routes` bóc tiền tố locale ngay bên trong `resolveSafeCallbackUrl` trước khi kiểm tra `GUEST_PATHS` và trả về đường dẫn chuẩn. Giải thích vì sao sửa tại đây tốt hơn sửa chắp vá ở từng nút Login.
     3. **📂 Những chỗ cần sửa (`Target Files`):** Liệt kê chính xác 2 file sẽ chạm: `src/modules/auth/utils/index.ts` (sửa hàm `resolveSafeCallbackUrl`) và `tests/modules/auth/utils/index.test.ts` (thêm ca kiểm thử chống hồi quy `/vi/...`, `/en/...`, `/vi/login`).
   - Kết thúc bằng câu hỏi: **`"Bạn duyệt phương án sửa này không?"`**.
   - **Cơ chế khi bạn KHÔNG duyệt (`Bounded Re-Analysis Loop — Tối đa 3 vòng`):** Nếu bạn phản biện *"Không, tôi muốn giữ nguyên hàm đó, xử lý ở tầng gọi router cơ"* → Agent không cãi bướng cũng không đoán mò, mà dùng toàn bộ ngữ cảnh hiện tại đọc kiểm chứng lại các chỗ gọi `resolveSafeCallbackUrl` trên toàn dự án để trình **Phương án mới (`Vòng 2/3`, tối đa đến `Vòng 3/3`)**. Nếu hết 3 vòng vẫn chưa đồng thuận, Agent dừng hẳn mời bạn chốt trực tiếp thiết kế.

#### 🔹 Chặng Tự Động 2 (Chạy một mạch tới đích ngay sau khi bạn gõ `"Duyệt"`):

4. **Bước 4 — Phẫu thuật TDD & Phanh khẩn cấp `3-Strike`:**
   - Main Agent mở [phase-implement/SKILL.md](../../.agents/skills/phase-implement/SKILL.md): khóa vĩnh viễn bài Regression Test vào `tests/modules/auth/utils/index.test.ts` (đang ĐỎ) → sửa đúng file `src/modules/auth/utils/index.ts` như đã cam kết ở Bước 3 → chạy lại lệnh test thấy chuyển sang **XANH (`PASS`)**.
   - *(Nếu gặp ca khó mà sửa tới lần thứ 3 liên tiếp vẫn trượt hoặc làm gãy test khác → Luật **`3-Strike Stop`** kích hoạt: hoàn tác code nháp và báo cáo lại bạn ngay).*

5. **Bước 5 — Cổng Tam Giác Xanh, Hook Canh Cửa & Kiểm Định Cuối:**
   - Chạy `npx tsc --noEmit` + `npm run lint` ([eslint.config.mjs](../../eslint.config.mjs)) + `npx vitest run` (`100% PASS`).
   - Mở [phase-review/SKILL.md](../../.agents/skills/phase-review/SKILL.md) & [phase-handoff/SKILL.md](../../.agents/skills/phase-handoff/SKILL.md): gọi [code-auditor.md](../../.agents/agents/code-auditor.md) soi lại `git diff` (và [browser-verifier.md](../../.agents/agents/browser-verifier.md) bấm lại trên Chrome nếu là lỗi giao diện).
   - Ngay khoảnh khắc Agent kết thúc lượt trả lời, hook [stop-guard.mjs](../../.agents/hooks/stop-guard.mjs) tự động quét lần cuối đảm bảo `0` còn sót chữ `[DEBUG-` nào trong `src/`, rồi trả báo cáo gọn 4 ý cho bạn!

---

## 4. Hành Trình Chi Tiết #2: Khi Bạn Prompt LÀM MỘT TÍNH NĂNG MỚI (`flow-feature-*` & `flow-epic`)

### 4.1. Bảng so sánh nhanh 4 cấp độ Tính Năng Mới (Agent chọn luồng nào?)

Khi bạn yêu cầu làm tính năng mới, [AGENTS.md](../../AGENTS.md) nhìn vào **độ rộng phạm vi** và **độ mù mờ kiến trúc** để rẽ vào đúng 1 trong 4 luồng (từ nhẹ nhất đến đại công trình):

| Cỡ tính năng | Khi nào được chọn? | Các bước rút gọn / mở rộng | Số lần dừng xin bạn duyệt |
|---|---|---|---|
| **Feature Nhỏ** ([flow-feature-small](../../.agents/skills/flow-feature-small/SKILL.md)) | Sửa ≤ 3 files trong 1 module (thêm 1 trường nhỏ, đổi câu chữ i18n, chỉnh nút UI lá). | Không tạo hồ sơ `.scratch/` rườm rà. Hỏi xác nhận nhanh 1–2 câu → Code TDD → Tự review + chạy test xanh. *(Nếu đang làm thấy phình quá 3 files sẽ tự nâng cấp lên Vừa!)* | **1 nhịp xác nhận ngắn** trước khi code. |
| **Feature Vừa** ([flow-feature-medium](../../.agents/skills/flow-feature-medium/SKILL.md)) | Thêm 1 màn hình mới hoặc luồng CRUD trọn vẹn trong **1 module duy nhất** (2–5 tickets). | `phase-grill` (hỏi từng câu 4 phần) → `phase-spec` (`spec.md`) → `phase-tickets` → **🛑 Dừng duyệt** → `phase-plan` → `phase-implement` → `phase-review` (Code + Chrome) → `phase-handoff`. | **Hỏi từng câu nghiệp vụ** + **1 Cổng duyệt cứng** (sau Spec & Tickets). |
| **Feature Lớn** ([flow-feature-large](../../.agents/skills/flow-feature-large/SKILL.md)) | Đích đến đã rõ nhưng chạm từ **≥ 2 modules** (6–15 tickets, cần hợp đồng dùng chung). | Thêm `phase-recon` (`codebase-scout`) ở đầu + bắt buộc gọi `spec-critic` phản biện `spec.md` + chia các Tickets thành Đợt sóng chạy song song (`Execution Waves`). | **Hỏi từng câu nghiệp vụ** + **1 Cổng duyệt cứng** (sau Spec & Waves). |
| **Epic / Mới tinh** ([flow-epic](../../.agents/skills/flow-epic/SKILL.md)) | Hệ thống mới từ con số 0 hoặc chạm ≥ 3 modules còn **nhiều ẩn số kiến trúc chưa chốt**. | Thay `phase-grill` bằng `phase-wayfinder` (lập Bản đồ `00-map.md` + vẽ sơ đồ Mermaid + nhánh thử `/spike`) và tách thành **2 Cổng duyệt cứng** riêng biệt. | **Hỏi từng câu kiến trúc** + **🛑 Gate 1 (Bản đồ)** + **🛑 Gate 2 (Spec & Waves)**. |

---

### 4.2. Giải phẫu trọn vẹn 8 Trạm của một Tính năng Lớn / Epic (Ví dụ thực tế từ A → Z)

Để bạn thấy rõ nhất bức tranh toàn diện (vì Feature Vừa và Lớn chính là tập con tinh gọn của luồng 8 Trạm này), hãy theo dõi hành trình khi bạn gõ câu prompt:
> *"Hãy xây dựng cho tôi tính năng Lưu bài viết & Sản phẩm yêu thích (Saved Collections) xuyên suốt giữa Feed, Marketplace và trang Profile cá nhân."*

```mermaid
flowchart TD
    PROMPT["👤 Bạn gõ prompt xây tính năng Saved Collections"] --> R["AGENTS.md: Chấm cỡ Epic / Feature Lớn -> In 🎯 [ROUTER]"]

    subgraph GIAI_DOAN_1["GIAI ĐOẠN 1: THẤU HIỂU CODE & KHÓA KIẾN TRÚC (Chưa viết code ứng dụng)"]
        R --> S1["Trạm 1 (phase-recon): Gọi 🔭 codebase-scout đọc modules/feed, marketplace, profile, ADRs -> Ghi .scratch/saved-collections/recon.md"]
        S1 --> S2["Trạm 2 (phase-wayfinder / phase-grill): Hỏi bạn TỪNG LƯỢT 1 CÂU 4 PHẦN (Dựa trên recon.md, không hỏi mù)"]
        S2 --> LOOP_Q{"Còn câu hỏi nghiệp vụ / kiến trúc?"}
        LOOP_Q -->|"Còn -> Chờ bạn trả lời rồi hỏi câu kế"| S2
        LOOP_Q -->|"Đã rõ 100%"| MAP_OUT["Xuất Bản đồ tasks/00-map.md + Nháp ADR (nếu là Epic)"]
    end

    MAP_OUT --> G1{"🛑 CỔNG DUYỆT 1 (Với Epic): Bạn duyệt Bản đồ 00-map.md không?"}
    G1 -->|"Sửa hướng đi"| S2

    subgraph GIAI_DOAN_2["GIAI ĐOẠN 2: ĐẶC TẢ KỸ THUẬT, RED-TEAM & CHIA ĐỢT SÓNG (Chạy tự động liền mạch)"]
        G1 -->|"Duyệt (Hoặc từ phase-grill sang thẳng với Feature Vừa/Lớn)"| S3["Trạm 3 (phase-spec): Đọc các Rules liên quan -> Viết nháp .scratch/saved-collections/spec.md"]
        S3 --> CRITIC["Phái 🛡️ spec-critic (Read-Only) đâm thử spec.md trên 5 tử huyệt 500k MAU -> Main Agent tự vá kín lỗ hổng"]
        CRITIC --> S4["Trạm 4 (phase-tickets): Băm thành Vertical-Slice Tickets (Khóa Ticket 01 cho Shared Contracts) + Xếp Wave 1 -> Wave 2 [Parallel] -> Wave 3"]
    end

    S4 --> G2{"🛑 CỔNG DUYỆT 2: Bạn duyệt spec.md & Đồ thị Đợt sóng Tickets không?"}
    G2 -->|"Cần chỉnh Spec hoặc cách chia Tickets"| S3

    subgraph GIAI_DOAN_3["GIAI ĐOẠN 3: ĐÁNH CUỐN CHIẾU TỪNG WAVE, KIỂM ĐỊNH KÉP & BÀN GIAO (Tự động 100%)"]
        G2 -->|"Bạn gõ DUYỆT"| S5["Trạm 5 (phase-plan JIT đầu Wave W): Đọc code thật hiện tại -> Sinh plans/ticket-*.plan.md (TDD 5 bước + 5 Failure Modes)"]
        S5 --> S6["Trạm 6 (phase-implement): Đẻ song song các ⚡ slice-implementer trên branch cô lập + 🧪 qa-adversary viết test gài bẫy"]
        S6 --> W_GATE{"Khóa cổng Wave W: tsc + eslint + vitest = 0 lỗi & Còn Wave tiếp?"}
        W_GATE -->|"Còn Wave W+1"| S5
        W_GATE -->|"Hoàn tất mọi Waves"| S7A["Trạm 7A (phase-review tĩnh): 🔍 code-auditor soi toàn bộ git diff 4 trục"]
        W_GATE -->|"Chạy song song"| S7B["Trạm 7B (phase-review sống): Main bật localhost:3000 -> 🌐 browser-verifier mở Chrome bấm thật (Auth 3 tầng)"]
        S7A --> FIX_LOOP{"Có lỗi BLOCKER nào không?"}
        S7B --> FIX_LOOP
        FIX_LOOP -->|"Có BLOCKER (Tối đa 3 vòng)"| S6
        FIX_LOOP -->|"0 BLOCKER (Cả Tĩnh & Trình duyệt đều PASS)"| S8["Trạm 8 (phase-handoff): Xuất verification-checklist.md + Kết tinh vào docs/CONTEXT.md, docs/adr/, docs/learn/"]
    end

    S8 --> FINISH["✅ Bàn giao tính năng hoàn chỉnh chuẩn Production"]
```

---

### Chi tiết chuyện gì xảy ra ở từng Trạm (Ai đọc file gì, sinh ra file gì?)

#### 🔹 Trạm 1: Trinh sát im lặng — Mở [phase-recon/SKILL.md](../../.agents/skills/phase-recon/SKILL.md)
- **Ai chạy:** Main Agent mở `phase-recon/SKILL.md` cùng mẫu [recon.template.md](../../.agents/skills/phase-recon/templates/recon.template.md), rồi gọi `invoke_subagent` phái **[codebase-scout.md](../../.agents/agents/codebase-scout.md)** đi khảo sát trước.
- **Nó đọc gì?** Đọc [CONTEXT.md](../CONTEXT.md), `docs/adr/0001..0009`, `src/modules/{feed,marketplace,profile}/index.ts`, `src/config/routes.ts` và `eslint.config.mjs`.
- **Nó sinh ra gì?** Ghi file `.scratch/saved-collections/recon.md` (`≤ 2KB`) chỉ rõ: những component/hook nào tái sử dụng được ngay (`<Text />`, `useAppMutation`, `useRequireAuth`), những cổng `index.ts` nào sẽ chạm vào, và cảnh báo không được vi phạm ranh giới Seller Center.
- **Ý nghĩa:** Nhờ tờ bản đồ trinh sát này, ở bước tiếp theo AI sẽ hỏi bạn những câu cực kỳ thông minh sát sườn dự án thay vì hỏi ngô nghê.

#### 🔹 Trạm 2: Phỏng vấn Socratic từng câu — Mở [phase-wayfinder/SKILL.md](../../.agents/skills/phase-wayfinder/SKILL.md) (hoặc [phase-grill/SKILL.md](../../.agents/skills/phase-grill/SKILL.md))
- **Ai chạy:** Đích thân **Main Agent** đối thoại trực tiếp 1-1 với bạn (kích hoạt kèm tư duy từ skill quốc tế `grilling` và `domain-modeling`).
- **Luật cứng từ [workflow-enforcement.md](../../.agents/rules/workflow-enforcement.md):**
  - Cấm xả 1 lúc 5–7 câu hỏi làm bạn ngộp. **Mỗi lượt chat chỉ hỏi ĐÚNG 1 CÂU HỎI duy nhất**, trình bày đủ **4 phần**:
    1. *Bối cảnh & Tại sao cần chốt:* (Ví dụ: *"Khách chưa đăng nhập `guest_id` bấm nút Lưu bài viết thì cho lưu tạm theo `guest_id` hay bật Auth Dialog bắt đăng nhập ngay?"*).
    2. *Các phương án A, B, C* kèm ưu/nhược điểm rõ ràng.
    3. *Khuyến nghị của Tech Lead gắn nhãn `(Recommended)`*.
    4. *Phân tích sâu tại sao* (dựa trên hiệu năng Next.js 16, đồng bộ cache ở 500k MAU và rủi ro nếu chọn sai).
  - Hỏi xong 1 câu → **DỪNG NGAY LẬP TỨC** chờ bạn trả lời!
- **Nó sinh ra gì?** Với `flow-epic`, mỗi câu bạn chốt xong sẽ lưu thành `.scratch/<slug>/tasks/01-decision-*.md`, cuối cùng gom thành Bản đồ `.scratch/<slug>/tasks/00-map.md` (có sơ đồ Mermaid) và dừng ở **🛑 Gate 1** hỏi `"Bạn duyệt không?"`. (Với Feature Vừa/Lớn đã rõ hướng đi thì hỏi chốt xong chuyển thẳng sang Trạm 3).

#### 🔹 Trạm 3: Viết Đặc tả & Đấu khẩu Red-Team — Mở [phase-spec/SKILL.md](../../.agents/skills/phase-spec/SKILL.md)
- **Ai chạy:** Main Agent mở `phase-spec/SKILL.md`, mẫu [spec.template.md](../../.agents/skills/phase-spec/templates/spec.template.md), và đọc kỹ các Rules kỹ thuật sẽ dùng ([modular-architecture.md](../../.agents/rules/modular-architecture.md), [networking-and-query.md](../../.agents/rules/networking-and-query.md), [state-management.md](../../.agents/rules/state-management.md), [nextjs-and-performance.md](../../.agents/rules/nextjs-and-performance.md), [ui-and-design-system.md](../../.agents/rules/ui-and-design-system.md), [routing-and-i18n.md](../../.agents/rules/routing-and-i18n.md), [security-and-auth.md](../../.agents/rules/security-and-auth.md)).
- **Cơ chế tự bắt lỗi độc quyền:**
  1. Main Agent viết bản nháp `.scratch/saved-collections/spec.md`.
  2. Trước khi đưa bạn xem, Main Agent gọi `invoke_subagent` triệu tập **[spec-critic.md](../../.agents/agents/spec-critic.md)** (một kiến trúc sư độc lập chỉ có quyền đọc).
  3. `spec-critic` giả định *"Tính năng này vừa chạy thật cho 500,000 người dùng và bị sập — nó sập ở đâu?"* rồi tra khảo `spec.md` trên **5 trục tử huyệt**:
     - *Trục 1:* Đặt `"use client"` quá cao hay có chỗ nào nổ Hydration Mismatch không?
     - *Trục 2:* Khách `guest_id` / hết hạn `401` / Optimistic Rollback khi rớt mạng lúc bấm nút Lưu xử lý thế nào?
     - *Trục 3:* Các module `feed`, `marketplace`, `profile` giao tiếp qua cổng nào mà không phạm luật deep import của ESLint? Có đẻ thừa Zustand store trái Phễu 4 cổng không?
     - *Trục 4:* Có bị RSC Waterfall hay quên `next/image` làm tụt LCP không?
     - *Trục 5:* Màn hình lúc danh sách rỗng (Empty State), lúc đang tải (Skeleton), lúc lỗi `429` và đồng bộ key `.vi/.en.json` đã khai báo đủ chưa?
  4. `spec-critic` trả danh sách điểm hở về → Main Agent **tự sửa vá kín hoàn toàn vào `spec.md`**.

#### 🔹 Trạm 4: Băm Lát Cắt Dọc & Xếp Đợt Sóng — Mở [phase-tickets/SKILL.md](../../.agents/skills/phase-tickets/SKILL.md)
- **Ai chạy:** Main Agent mở `phase-tickets/SKILL.md` và mẫu [ticket.template.md](../../.agents/skills/phase-tickets/templates/ticket.template.md).
- **Cách băm Tickets thông minh (Chống giẫm chân nhau):**
  - Không bao giờ chia ngang kiểu *"Ticket 1 viết hết API, Ticket 2 viết hết giao diện"* (vì làm xong Ticket 1 không chạy thử được gì cả).
  - Chia theo **Lát cắt dọc (`Vertical Tracer-Bullet Slices`)**, nhưng **khóa cứng `Ticket 01` ở `Wave 1`** chuyên thiết lập Hợp đồng nền dùng chung (`Shared Types`, Zod schemas gốc, `APP_ROUTES`, cổng `index.ts`).
  - Từ **`Wave 2`** trở đi, các lát cắt nằm ở các thư mục tách biệt (ví dụ `Ticket 02` làm nút Lưu bên `src/modules/feed/`, `Ticket 03` làm nút Lưu bên `src/modules/marketplace/`) được đánh dấu **`[Parallel]` (Chạy song song 0 đụng file)**!
- **🛑 CỔNG DUYỆT CỨNG (`Approval Gate`):** Xuất các file `.scratch/<slug>/tasks/NN-ticket-*.md`, trình bày `spec.md` + sơ đồ các Đợt sóng và **DỪNG HẲN LẠI** hỏi bạn: **`"Bạn duyệt không?"`**.

#### 🔹 Trạm 5: Lên Kế Hoạch Vi Mô Sát Giờ Chạy (`JIT Per-Wave`) — Mở [phase-plan/SKILL.md](../../.agents/skills/phase-plan/SKILL.md)
- Ngay khi bạn gõ `"Duyệt"`, hệ thống bước vào vòng lặp tự động từng đợt sóng `Wave 1 → Wave 2 → Wave 3`.
- Đầu mỗi `Wave W`, Main Agent mở `phase-plan/SKILL.md` + [micro-plan.template.md](../../.agents/skills/phase-plan/templates/micro-plan.template.md) (kế thừa `writing-plans` của `superpowers`), **đọc trực tiếp code thật vừa chạy xanh ở `Wave W-1`** để viết kế hoạch `.scratch/<slug>/plans/ticket-<ID>.plan.md` cho đúng các tickets của đợt sóng hiện tại — chia nhỏ thành từng bước 2–5 phút, ghi rõ chữ ký hàm, chu trình TDD 5 bước và 5 điểm dễ vấp ngã (*Failure Modes*).

#### 🔹 Trạm 6: Đẻ Quân Song Song Lập Trình TDD & Gài Bẫy QA — Mở [phase-implement/SKILL.md](../../.agents/skills/phase-implement/SKILL.md)
- **Thực thi lát cắt dọc:** Với mỗi Ticket trong Wave hiện tại, Main Agent phái **[slice-implementer.md](../../.agents/agents/slice-implementer.md)** vào một cửa sổ ngữ cảnh sạch tinh (trên nhánh worktree cô lập `Workspace: "branch"` nếu chạy song song nhiều thợ):
  1. Nạp [vercel-react-best-practices/SKILL.md](../../.agents/skills/vercel-react-best-practices/SKILL.md), `modern-web-guidance`, `test-driven-development` và các file Rules liên quan.
  2. **Pha Đỏ (`Red`):** Viết 1 bài test hành vi trong `tests/` trước → chạy Vitest xác nhận **FAIL ĐỎ**.
  3. **Pha Xanh (`Green`):** Viết code vừa đủ xuyên từ `services/{schema,api,actions,query}.ts` → `hooks/` → `components/` (`<Text />`, OKLCH, `<AppLink>`, `.vi.json` + `.en.json`) → chạy Vitest xác nhận **PASS XANH**.
  4. **Pha Tinh chỉnh (`Refactor`) & Tam Giác Xanh:** Gọt sạch code đúng chuẩn [coding-conventions.md](../../.agents/rules/coding-conventions.md), chạy `npx tsc --noEmit` + `npm run lint` + `npx vitest run` xanh 100%.
- **Kiểm thử đối kháng độc lập:** Main Agent gọi tiếp **[qa-adversary.md](../../.agents/agents/qa-adversary.md)** (chỉ được ghi vào `tests/`, cấm sửa `src/`) đọc `spec.md` để viết thêm bộ test biên "ác ý" (dữ liệu tiếng Việt đặc biệt, bắn nhiều lỗi `401` cùng lúc, hủy mạng giữa chừng, rớt mutation phải hoàn nguyên nút Lưu...). Nếu test của `qa-adversary` làm code sập ĐỎ, `slice-implementer` phải vá đến khi XANH mới được khép Wave!

#### 🔹 Trạm 7: Kiểm Định Kép Độc Lập (Tĩnh + Trình Duyệt Chrome Sống) — Mở [phase-review/SKILL.md](../../.agents/skills/phase-review/SKILL.md)
Khi tất cả các Waves đã hoàn thành, Main Agent mở `phase-review/SKILL.md` (cùng 2 bảng chấm điểm [audit-4-axis.md](../../.agents/skills/phase-review/checklists/audit-4-axis.md) và [browser-qa-mcp.md](../../.agents/skills/phase-review/checklists/browser-qa-mcp.md)) để tung **2 mũi thanh tra độc lập**:

1. **Nhánh A — Thanh tra Tĩnh (`code-auditor`):**
   - [code-auditor.md](../../.agents/agents/code-auditor.md) đọc toàn bộ `git diff` và nội dung trọn vẹn các file bị sửa, tự chạy lại lệnh kiểm tra, soi từng dòng theo 4 trục (*Spec/ADR, Modular/Zustand/Conventions, Security/Cookie/Networking, Perf/OKLCH/i18n/Tests*). Hễ có dù chỉ 1 lỗi `BLOCKER` là trả về bắt sửa ngay kèm số dòng `file:line`.
2. **Nhánh B — Thanh tra Động trên Google Chrome thật (`browser-verifier` + 46 MCP Tools):**
   - **Bước Pre-Flight của Main Agent:** Kiểm tra `http://localhost:3000` đã chạy chưa; nếu chưa bật thì Main Agent tự chạy ngầm `npm run dev` (`IsDaemon: true`) chờ server sẵn sàng.
   - **Bước Khởi tạo phiên 3 tầng (`Auth Bootstrap` khi test trang cần đăng nhập):**
     - *Tầng 1:* Kiểm tra hồ sơ Chrome lưu cố định tại `~/.cache/chrome-devtools-mcp/chrome-profile` — nếu còn sẵn cookie từ lần trước thì đi thẳng vào trang `"private"` test luôn!
     - *Tầng 2:* Nếu chưa có phiên nhưng có tài khoản test trong `.env.local` (`E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD`) → tự mở `/login` điền vào lấy `HttpOnly` cookie thật.
     - *Tầng 3 (`Ask Dev Test Account`):* Nếu cả 2 tầng trên đều trống → **Dừng lại hỏi bạn tài khoản Test Dev ngay trên chat** để tự điền (kèm hỏi có muốn lưu vào `.env.local` cho lần sau không; hoặc mở sẵn Chrome cho bạn tự bấm nếu dùng Google OAuth / OTP).
   - **7 Bài test sống tự động trên Chrome:** [browser-verifier.md](../../.agents/agents/browser-verifier.md) dùng 5 bộ kỹ năng (`chrome-devtools`, `cookie-debugging`, `a11y-debugging`, `debug-optimize-lcp`, `memory-leak-debugging`) tự động click nút Lưu, kiểm tra `0` lỗi Hydration Console, soi Cookie Jar đảm bảo JWT có cờ `HttpOnly` và `localStorage` sạch bóng token, gạt chế độ Light ↔ Dark OKLCH, co màn hình về Mobile `375px` ↔ Tablet `768px` ↔ Desktop `1440px`, đổi ngôn ngữ `/vi` ↔ `/en`, nhấn phím `Tab`/`Escape` kiểm tra A11y và đo chỉ số `LCP` / rò rỉ bộ nhớ!

#### 🔹 Trạm 8: Khóa Sổ Bàn Giao & Kết Tinh Tri Thức — Mở [phase-handoff/SKILL.md](../../.agents/skills/phase-handoff/SKILL.md)
- Chỉ khi cả `code-auditor` lẫn `browser-verifier` đều đóng dấu `PASS`, Main Agent mở `phase-handoff/SKILL.md` + [verification-checklist.template.md](../../.agents/skills/phase-handoff/templates/verification-checklist.template.md):
  1. Xuất biên bản nghiệm thu `.scratch/<slug>/verification-checklist.md` (tách bạch minh bạch phần gì đã test tự động 100%, phần gì nếu có cần bạn ngó mắt qua).
  2. **Kết tinh tri thức dài hạn (`Knowledge Crystallization`):** Nếu tính năng vừa làm đẻ ra thuật ngữ nghiệp vụ mới → cập nhật vào [CONTEXT.md](../CONTEXT.md); nếu có quyết định kiến trúc mới → đóng dấu `Accepted` vào `docs/adr/`; nếu là cơ chế kỹ thuật phức tạp đáng nhớ → viết tài liệu đúc kết vào `docs/learn/`!
  3. Hook [stop-guard.mjs](../../.agents/hooks/stop-guard.mjs) gác cổng giây cuối cùng trước khi gửi thông báo hoàn tất sạch tinh cho bạn.

---

## 5. Luồng Tồn Đọng (`flow-triage`) & Sổ Tay Cầm Lái Dành Cho Bạn

### 5.1. Khi nào dùng `flow-triage`?
Khi bạn gom một lúc **5–15 gạch đầu dòng hỗn độn** (vừa bug nhỏ, vừa bug lớn, vừa ý tưởng tính năng) ném vào chat, [AGENTS.md](../../AGENTS.md) sẽ kích hoạt [flow-triage/SKILL.md](../../.agents/skills/flow-triage/SKILL.md) → mở [phase-triage/SKILL.md](../../.agents/skills/phase-triage/SKILL.md) phân loại từng mục vào 4 nhãn (`ready-for-agent`, `needs-info`, `ready-for-human`, `wontfix`), chấm độ khẩn cấp `P0` → `P3`, lưu bảng vào `.scratch/<slug>/triage-report.md` và **dừng chờ bạn duyệt thứ tự** rồi mới nhặt từng mục ra giải quyết lần lượt.

### 5.2. Sổ tay 5 Mẹo Cầm Lái Nhàn Nhã Nhất Cho Bạn

1. **Cứ gõ tiếng Việt tự nhiên 100%:** Bạn không cần nhớ tên bất kỳ file Rule hay tên Subagent nào. Chỉ cần mô tả triệu chứng lỗi hoặc mong muốn tính năng, [AGENTS.md](../../AGENTS.md) sẽ tự động chọn đúng luồng và kéo đúng quân ra làm.
2. **Nhìn khối `🎯 [ROUTER]` ở dòng đầu tiên:** Nếu một hôm bạn chỉ muốn chỉnh nhỏ mà thấy AI chấm nhầm sang `Feature vừa`, bạn chỉ cần gõ 1 câu *"Làm theo Feature nhỏ thôi nhé"* là nó chuyển làn ngay lập tức.
3. **Tận dụng quyền lực tại Cổng Duyệt (`Approval Gate`):**
   - Trong `flow-bug`: Đọc kỹ **Phiếu Chẩn Đoán 3 Phần**; nếu thấy hướng sửa chưa ưng ý, cứ thẳng thắn bác bỏ — Agent có cơ chế suy nghĩ lại cùng bạn tối đa **3 vòng** trước khi chạm vào `src/`.
   - Trong `Feature Vừa / Lớn / Epic`: Chỉnh sửa trên giấy ở `00-map.md` và `spec.md` rẻ gấp 20 lần chỉnh sửa sau khi đã viết hàng nghìn dòng code.
4. **Giữ đầu óc Agent luôn sắc bén khi làm phiên dài:** Hệ thống đã tự cô lập bộ nhớ qua các Subagents, nhưng nếu một cuộc trò chuyện chính kéo dài rất lâu (chạm ngưỡng ~150k tokens giữa các đợt sóng lớn), bạn có thể gõ lệnh `/compact` trên khung chat để nén gọn lịch sử trước khi chạy đợt sóng tiếp theo.
5. **Nguyên tắc Vàng khi muốn dạy thêm kiến thức mới cho dự án về sau:**
   - Thêm quy chuẩn kỹ thuật / nghiệp vụ mới → Cập nhật vào đúng 1 trong **11 files `.agents/rules/*.md`** (hoặc [CONTEXT.md](../CONTEXT.md)) để toàn bộ các Agents cùng giỏi lên đồng loạt.
   - Không cần đẻ thêm Subagent theo chức danh hành chính (`BA`, `PM`, `UI Lead`...) để giữ hệ thống luôn nhanh, gọn và không chồng chéo.
