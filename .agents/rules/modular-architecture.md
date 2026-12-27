# Modular Architecture, Repository Map & Bounded Context

Quy chuẩn kiến trúc mô-đun (Modular Monolith), bản đồ cấu trúc vật lý toàn dự án và ranh giới nghiệp vụ cho Trendify (~500,000 MAU).
Tham chiếu: `docs/CONTEXT.md` và `eslint.config.mjs`.

---

## 1. Khóa Cứng Bounded Context (System Boundary)

- **Codebase này (`Trendify Client App`)** phục vụ **DUY NHẤT**:
  1. **Mạng xã hội (Social Media)**: Feed, Post, Repost, Follow, Block, Messenger, Activity, Insights cá nhân, Profile, Settings.
  2. **Trải nghiệm Người mua (Marketplace Buyer)**: Khám phá Listing, xem Storefront công khai, giỏ hàng (`guest_id` / `Standard User`), đặt Order, theo dõi vận đơn, quản lý Shipping Address & Payment Method cá nhân, chat với người bán.
- **CẤM TUYỆT ĐỐI** đưa nghiệp vụ của **Seller Center** vào repo này (RBAC nhân sự Shop, quản lý tồn kho hàng loạt, cấu hình Payout của nhà bán, báo cáo doanh thu Merchant). Seller Center là một Bounded Context tách rời độc lập.

---

## 2. Bản Đồ Cấu Trúc Vật Lý Toàn Dự Án (`Full Repository Structure Map`)

Các điểm neo đường dẫn cốt lõi: `src/proxy.ts` (Edge/Server Guard), `src/app/` (Thin Routing Shell), `src/modules/` (Feature Modules), `src/networking/`, `src/store/`, `src/config/`, `src/components/common/`, `tests/` (mirror `src/`), `docs/` và `.agents/`.

```text
trendify/
├── AGENTS.md                   # Bộ định tuyến tự động & Bảng chỉ mục Subagents / Rules / Skills
├── eslint.config.mjs           # Hàng rào AST tự động (Design Tokens, Typography, Store, Module Boundary)
├── .agents/                    # Hệ điều hành Agentic của dự án
│   ├── agents/                 # 6 Specialist Subagents (codebase-scout, spec-critic, slice-implementer...)
│   ├── hooks/                  # Node scripts (< 50ms) cho PreToolUse & Stop guards
│   ├── hooks.json              # Cấu hình Lifecycle Hooks của Antigravity
│   ├── rules/                  # 11 Domain & Process Rules
│   └── skills/                 # 6 Thin Orchestrator Flows (flow-*) + 11 Atomic Phase Skills + references
├── .scratch/                   # Không gian làm việc theo từng đợt (<effort-slug>/: recon, map, spec, tasks, plans)
├── docs/                       # Tài liệu kiến trúc sống (Living Documentation)
│   ├── CONTEXT.md              # Bounded Context & Từ điển thuật ngữ (Ubiquitous Language)
│   ├── adr/                    # Architecture Decision Records (0001..0009+)
│   └── learn/                  # Tài liệu giải phẫu kiến trúc chuyên sâu (01..08+ deep-dives)
├── src/                        # Mã nguồn ứng dụng (Next.js 16 App Router + React 19)
│   ├── proxy.ts                # Edge/Server Proxy: cấp guest_id 0ms, kiểm soát public/guest/private routes
│   ├── app/                    # Thin Routing Shell & BFF
│   │   ├── [locale]/           # Nhóm route đa ngôn ngữ: (auth)/, (main)/, layout.tsx, error.tsx, not-found.tsx
│   │   ├── api/                # Route Handlers / BFF proxy endpoints
│   │   ├── globals.css         # CSS entry & Tailwind v4 @theme inline mapping
│   │   └── global-error.tsx    # Fallback lỗi cấp cao nhất
│   ├── modules/                # 6 Feature Modules độc lập: auth, feed, insights, marketplace, profile, settings
│   ├── networking/             # HTTP Client lõi (http.ts, refresh.ts, response.ts, adapters/{server,browser}.ts)
│   ├── store/                  # Hạ tầng Zustand v5 (createStore.ts, system.ts, useStoreHydrated)
│   ├── components/             # Hệ thống UI dùng chung
│   │   ├── common/             # App-level primitives (<Text />, <AppLink />, <ViewportGate />, appToast, ThemeScript)
│   │   └── ui/                 # Base UI atoms (button, card, badge, theme-toggle, utils.ts cn())
│   ├── layouts/                # Khung bố cục trang (AppLayout.tsx, AuthLayout.tsx)
│   ├── providers/              # Context providers (QueryProvider.tsx, HydrateQueryProvider.tsx)
│   ├── config/                 # Cấu hình tập trung (app.ts, env.ts, i18n.ts, query.ts, routes.ts)
│   ├── constants/              # Hằng số toàn cục (breakpoints, cookies, pagination, query-client, upload)
│   ├── hooks/                  # Shared hooks (useAppQuery, useAppMutation, useAppInfinite, useBreakpoints, useTheme...)
│   ├── locales/                # Từ điển dùng chung toàn app (trendify.vi.json, trendify.en.json)
│   ├── styles/                 # Hệ thống Token 2 tầng OKLCH (primitives.css, semantic.css, typography.css, fonts.ts)
│   ├── types/                  # Shared TypeScript contracts (routes.ts, cookies.ts, styles.ts, global.d.ts)
│   ├── utils/                  # Shared pure utilities (routes.ts, navigation.ts, cookies.ts, breakpoints.ts, theme.ts)
│   └── assets/                 # Tài nguyên tĩnh nội bộ (fonts/, icons/, images/)
└── tests/                      # Toàn bộ kiểm thử Vitest (mirror chính xác cấu trúc src/ + governance/ + integration/)
```

---

## 3. Cấu Trúc Chuẩn Bên Trong Mỗi Feature Module (`src/modules/<module>/`)

Danh sách 6 modules nghiệp vụ hiện hữu: `auth`, `feed`, `insights`, `marketplace`, `profile`, `settings`.

```text
src/modules/<module>/
├── pages/          # Page-level Server Components (được gọi từ src/app/[locale]/**)
├── components/     # UI Components nội bộ của module (RSC mặc định, "use client" ở lá)
├── hooks/          # Client hooks nghiệp vụ (useAuthSession, useAuthDialog...)
├── services/       # Tầng giao tiếp dữ liệu & biên hợp đồng:
│   ├── schema.ts   # Zod v4 schemas & inferred DTOs
│   ├── api.ts      # Endpoints + hàm gọi httpClient
│   ├── actions.ts  # "use server" Actions (validate Zod + runServerAction)
│   └── query.ts    # QUERY_KEYS, MUTATION_KEYS, queryOptions, mutationOptions
├── stores/         # Zustand store riêng của module (chỉ tạo khi qua Phễu 4 Cổng)
├── locales/        # Từ điển đa ngôn ngữ: <module>.vi.json & <module>.en.json
├── constants/      # Hằng số nội bộ của module
├── types/          # Interfaces (I*) / Types (T*) / Enums (E*) của module
├── utils/          # Pure helper functions của module
├── routes.ts       # Khai báo Route Descriptors (<MODULE>_ROUTES)
└── index.ts        # Cổng xuất công khai (Public Surface API) cho module khác dùng
```

- Áp dụng **YAGNI**: Không tạo sẵn file rỗng nếu tính năng chưa cần đến.
- **Quy chuẩn Barrel Exports (`index.ts`):**
  - Cổng gốc `src/modules/<module>/index.ts` **chỉ export các public contracts** thật sự cần chia sẻ sang module khác (`types`, `constants`, `<MODULE>_ROUTES`, pure helpers). **CẤM** re-export tràn lan các `"use client"` components/hooks lớn qua `index.ts` gây kéo bundle Client sang Server Components hoặc tạo vòng lặp phụ thuộc (circular dependency).
  - Trong nội bộ cùng module, các thư mục `types/` hoặc `constants/` có thể dùng `index.ts` gom nhóm gọn nhẹ.

---

## 4. Nguyên Tắc Thin Routing Shell & Giao Tiếp Liên Module (ESLint Enforced)

1. **Thin Routing Shell tại `src/app/[locale]/**`:**
   - Chỉ khai báo `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `generateMetadata`, thực hiện Conditional Server Prefetch với `getQueryClient()` + `<HydrateQueryProvider>`, rồi render Page từ `@<module>/pages/*`. **CẤM** nhồi business logic vào `src/app/**`.
2. **Cross-Module Boundary (`src/modules/<moduleA>/**` → `<moduleB>`):**
   - **BẮT BUỘC** import qua cổng công khai: `import { ... } from "@/modules/<moduleB>"` (hoặc `@<moduleB>`).
   - **CẤM TUYỆT ĐỐI** import thọc sâu vào nội bộ module khác (`@<moduleB>/services/*`, `@<moduleB>/stores/*`, `@<moduleB>/components/*`, `@<moduleB>/hooks/*`).
3. **Zero Upward Dependency ở tầng hạ tầng:**
   - Các thư mục `src/networking/`, `src/store/`, `src/hooks/`, `src/components/`, `src/utils/` tuyệt đối không được import ngược từ `src/modules/*` (ngoại trừ các file registry cấu hình tại `src/config/{routes,i18n}.ts`).
