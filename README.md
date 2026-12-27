# Trendify — Social Media & Marketplace Buyer Platform

Nền tảng Mạng xã hội kết hợp Thương mại điện tử dành cho Người mua (**Social Media + Marketplace Buyer**), thiết kế theo kiến trúc **Modular Monolith (`src/modules/`)** trên Next.js 16 & React 19, hướng tới quy mô chịu tải **~500,000 MAU**.

> 📌 **Dành cho AI Coding Agents & Developers:** Đọc [AGENTS.md](./AGENTS.md) và [docs/CONTEXT.md](./docs/CONTEXT.md) trước khi thiết kế hoặc viết bất kỳ dòng code nào.

---

## 1. Tech Stack Cốt Lõi

- **Framework & Rendering:** Next.js `16.3+` (App Router, RSC mặc định, `src/proxy.ts` Edge/Server Guard) + React `19.2+` + TypeScript `5` Strict.
- **Server & Client State:** TanStack React Query `v5` (`<HydrateQueryProvider>`) + Zustand `v5` (Phễu lọc 4 cổng tại `src/store/`).
- **Styling & Typography:** Tailwind CSS `v4` + Hệ thống màu **2-Tier OKLCH** (`primitives.css` → `semantic.css`) + Unified `<Text />` (`Be Vietnam Pro`, `Plus Jakarta Sans`, `JetBrains Mono`).
- **i18n & Validation:** `next-intl` (`vi` mặc định & `en`) + Zod `v4` kiểm chứng biên dữ liệu.
- **Quality & Governance:** Vitest `5` + ESLint `9` Custom AST Governance + Antigravity Composable Skills, 6 Specialist Subagents & Lifecycle Hooks.

---

## 2. Cấu Trúc Thư Mục Dự Án (`Project Structure`)

Chi tiết quy tắc ranh giới từng tầng xem tại [.agents/rules/modular-architecture.md](./.agents/rules/modular-architecture.md):

```text
trendify/
├── AGENTS.md                 # Bộ định tuyến tự động 6 Orchestrator Flows, 6 Subagents & 11 Rules
├── eslint.config.mjs         # Hàng rào AST kiểm soát kiến trúc, Design System & bảo mật
├── .agents/                  # Hệ sinh thái Agentic (agents/, skills/, rules/, hooks/, hooks.json)
├── .scratch/                 # Hồ sơ quy trình theo từng đợt (<slug>/: recon, map, spec, tasks, plans)
├── docs/                     # Tài liệu sống: CONTEXT.md, adr/ (0001..0009), learn/ (01..08 deep-dives)
├── src/
│   ├── proxy.ts              # Cấp guest_id HttpOnly 0ms & bảo vệ phân tầng route (public/guest/private)
│   ├── app/                  # Thin Routing Shell ([locale]/(auth), [locale]/(main), api/)
│   ├── modules/              # 6 Feature Modules: auth, feed, insights, marketplace, profile, settings
│   ├── networking/           # httpClient, serverAdapter, browserAdapter, refresh token & AppApiError
│   ├── store/                # createAppStore, createPersistedStore, useSystemStore
│   ├── components/           # common/ (<Text />, <AppLink />, <ViewportGate />, appToast) & ui/
│   ├── config/               # Cấu hình tập trung: app.ts, env.ts, i18n.ts, query.ts, routes.ts
│   ├── styles/               # 2-Tier OKLCH tokens & bảng điều khiển chữ tập trung typography.css
│   └── constants/ hooks/ layouts/ locales/ providers/ types/ utils/ assets/
└── tests/                    # Bộ kiểm thử Vitest mirror cấu trúc src/ + governance/ + integration/
```

---

## 3. Lệnh Phát Triển & Cổng Kiểm Định Chất Lượng

```bash
# Chạy môi trường phát triển (Next.js 16)
yarn dev

# Kiểm tra kiểu dữ liệu TypeScript nghiêm ngặt
npx tsc --noEmit

# Kiểm tra hàng rào kiến trúc & quy chuẩn ESLint
npm run lint

# Chạy toàn bộ bộ kiểm thử tự động (Vitest)
npx vitest run
```

---

## 4. Kho Tài Liệu Kiến Trúc Quan Trọng

- **Ngôn ngữ chung & Ranh giới hệ thống:** [docs/CONTEXT.md](./docs/CONTEXT.md) *(Lưu ý: Nghiệp vụ quản trị cửa hàng của nhà bán thuộc hệ thống **Seller Center** tách rời).*
- **Hồ sơ Quyết định Kiến trúc (ADRs):** [docs/adr/](./docs/adr/) (`0001` i18n → `0009` Agentic Ecosystem).
- **Giải phẫu Chuyên sâu (Deep-Dives):** [docs/learn/](./docs/learn/) (`01` → `08`).
