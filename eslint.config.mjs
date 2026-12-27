import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const FEATURE_MODULES = ["auth", "feed", "insights", "marketplace", "profile", "settings"];

const baseRestrictedSyntaxRules = [
  {
    selector:
      "JSXAttribute[name.name='className'] > Literal[value=/#([0-9a-fA-F]{3,8})|([a-z]+-\\[#[0-9a-fA-F]{3,8}\\])/]",
    message:
      "Trendify Design System Governance: Cấm sử dụng mã màu hex tùy tiện (ví dụ: bg-[#...], text-[#...]) trong className. Hãy sử dụng Semantic Tokens (bg-primary, bg-brand, text-foreground, etc.).",
  },
  {
    selector:
      "JSXAttribute[name.name='className'] TemplateElement[value.raw=/#([0-9a-fA-F]{3,8})|([a-z]+-\\[#[0-9a-fA-F]{3,8}\\])/]",
    message:
      "Trendify Design System Governance: Cấm sử dụng mã màu hex tùy tiện (ví dụ: bg-[#...], text-[#...]) trong className. Hãy sử dụng Semantic Tokens (bg-primary, bg-brand, text-foreground, etc.).",
  },
  {
    selector:
      "CallExpression[callee.name='cn'] Literal[value=/#([0-9a-fA-F]{3,8})|([a-z]+-\\[#[0-9a-fA-F]{3,8}\\])/]",
    message:
      "Trendify Design System Governance: Cấm sử dụng mã màu hex tùy tiện (ví dụ: bg-[#...], text-[#...]) trong helper cn(). Hãy sử dụng Semantic Tokens (bg-primary, bg-brand, text-foreground, etc.).",
  },
  {
    selector:
      "CallExpression[callee.name='cn'] TemplateElement[value.raw=/#([0-9a-fA-F]{3,8})|([a-z]+-\\[#[0-9a-fA-F]{3,8}\\])/]",
    message:
      "Trendify Design System Governance: Cấm sử dụng mã màu hex tùy tiện (ví dụ: bg-[#...], text-[#...]) trong helper cn(). Hãy sử dụng Semantic Tokens (bg-primary, bg-brand, text-foreground, etc.).",
  },
  {
    selector:
      "CallExpression[callee.object.name='window'][callee.property.name='addEventListener'][arguments.0.value='resize']",
    message:
      "Trendify Breakpoint Governance: Cấm lắng nghe trực tiếp 'window.addEventListener(\"resize\")' gây giật lag re-render. Hãy sử dụng 'useBreakpoint', 'useResponsiveValue' hoặc '<ViewportGate />'.",
  },
  {
    selector: "CallExpression[callee.name=/^use[A-Z].*Store$/][arguments.length=0]",
    message:
      "Trendify State Management Governance: Cấm gọi 'use*Store()' không truyền selector gây re-render toàn bộ Component. Hãy truyền Atomic Selector (ví dụ: useSystemStore((s) => s.isAuthDialogOpen)) hoặc dùng 'useShallow' từ '@/store'.",
  },
];

const baseRestrictedProperties = [
  {
    object: "window",
    property: "innerWidth",
    message:
      "Trendify Breakpoint Governance: Cấm đọc trực tiếp 'window.innerWidth'. Hãy sử dụng 'useBreakpoint', 'useResponsiveValue' hoặc '<ViewportGate />'.",
  },
  {
    object: "window",
    property: "outerWidth",
    message:
      "Trendify Breakpoint Governance: Cấm đọc trực tiếp 'window.outerWidth'. Hãy sử dụng 'useBreakpoint', 'useResponsiveValue' hoặc '<ViewportGate />'.",
  },
  {
    object: "window",
    property: "matchMedia",
    message:
      "Trendify Breakpoint Governance: Cấm gọi trực tiếp 'window.matchMedia' ở tầng tính năng. Hãy dùng Singleton Store qua 'useBreakpoint' hoặc 'useTheme'.",
  },
];

const featureLayerRestrictedProperties = [
  ...baseRestrictedProperties,
  {
    object: "window",
    property: "localStorage",
    message:
      "Trendify State & Security Governance: Cấm đọc/ghi trực tiếp 'window.localStorage' ở tầng tính năng. Hãy sử dụng 'createPersistedStore' + 'useStoreHydrated' từ '@/store' (và tuyệt đối không lưu JWT token).",
  },
  {
    object: "window",
    property: "sessionStorage",
    message:
      "Trendify State & Security Governance: Cấm đọc/ghi trực tiếp 'window.sessionStorage' ở tầng tính năng. Hãy sử dụng 'createPersistedStore' + 'useStoreHydrated' từ '@/store'.",
  },
  {
    object: "globalThis",
    property: "localStorage",
    message:
      "Trendify State & Security Governance: Cấm đọc/ghi trực tiếp 'globalThis.localStorage' ở tầng tính năng. Hãy sử dụng 'createPersistedStore' từ '@/store'.",
  },
  {
    object: "globalThis",
    property: "sessionStorage",
    message:
      "Trendify State & Security Governance: Cấm đọc/ghi trực tiếp 'globalThis.sessionStorage' ở tầng tính năng. Hãy sử dụng 'createPersistedStore' từ '@/store'.",
  },
];

const baseRestrictedImportPaths = [
  {
    name: "next/font/google",
    message:
      "Trendify Font Architecture: Cấm import trực tiếp 'next/font/google'. Hãy sử dụng Unified Typography '<Text />' từ '@/components/common' hoặc Semantic Tokens (font-sans, font-heading, font-mono). Cấu hình tập trung tại @/styles/fonts.ts.",
  },
  {
    name: "next/font/local",
    message:
      "Trendify Font Architecture: Cấm import trực tiếp 'next/font/local'. Hãy cấu hình tập trung tại @/styles/fonts.ts.",
  },
  {
    name: "next/link",
    message:
      "Trendify Navigation Architecture: Cấm import trực tiếp 'next/link'. Hãy sử dụng `<AppLink>` hoặc `<ExternalLink>` từ '@/components/common'.",
  },
  {
    name: "next-intl/navigation",
    message:
      "Trendify Navigation Architecture: Cấm import trực tiếp 'next-intl/navigation'. Hãy sử dụng wrapper tại '@/utils/navigation'.",
  },
  {
    name: "sonner",
    message:
      "Trendify Toast Architecture: Cấm import trực tiếp 'sonner'. Hãy sử dụng 'appToast' hoặc '<Toaster />' từ '@/components/common'.",
  },
];

const baseRestrictedImportPatterns = [
  {
    group: ["zustand", "zustand/*"],
    message:
      "Trendify State Management Governance: Cấm import trực tiếp 'zustand' ngoài 'src/store/**'. Hãy sử dụng 'createAppStore', 'createPersistedStore', 'useStoreHydrated' hoặc 'useShallow' từ '@/store'.",
  },
];

function createStoreBoundaryPatterns(blockedModules) {
  return [
    ...baseRestrictedImportPatterns,
    {
      group: blockedModules.flatMap((mod) => [`@${mod}/stores/*`, `@/modules/${mod}/stores/*`]),
      message:
        "Trendify Modular Boundary Governance: Cấm import thọc sâu vào 'stores/*' của module khác. Hãy đi qua cổng công khai '@<module>' (index.ts) nếu thật sự cần chia sẻ.",
    },
  ];
}

function createCrossModuleBoundaryPatterns(blockedModules) {
  return [
    ...createStoreBoundaryPatterns(blockedModules),
    {
      group: blockedModules.flatMap((mod) => [`@${mod}/*`, `@/modules/${mod}/*`]),
      message:
        "Trendify Modular Boundary Governance: Cấm import thọc sâu vào nội bộ module khác. Bắt buộc import qua cổng công khai '@/modules/<module>' (hoặc '@<module>') tại index.ts.",
    },
  ];
}

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-restricted-syntax": ["error", ...baseRestrictedSyntaxRules],
      "no-restricted-properties": ["error", ...baseRestrictedProperties],
      "no-restricted-imports": [
        "error",
        {
          paths: baseRestrictedImportPaths,
          patterns: baseRestrictedImportPatterns,
        },
      ],
    },
  },
  {
    files: ["src/app/**/*.{ts,tsx}", "src/modules/**/*.{ts,tsx}"],
    ignores: ["src/app/global-error.tsx"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "localStorage",
          message:
            "Trendify State & Security Governance: Cấm dùng trực tiếp 'localStorage' ở tầng tính năng. Hãy sử dụng 'createPersistedStore' + 'useStoreHydrated' từ '@/store'.",
        },
        {
          name: "sessionStorage",
          message:
            "Trendify State & Security Governance: Cấm dùng trực tiếp 'sessionStorage' ở tầng tính năng. Hãy sử dụng 'createPersistedStore' + 'useStoreHydrated' từ '@/store'.",
        },
      ],
      "no-restricted-properties": ["error", ...featureLayerRestrictedProperties],
      "no-restricted-syntax": [
        "error",
        ...baseRestrictedSyntaxRules,
        {
          selector: "JSXOpeningElement[name.name=/^(h[1-6]|p)$/]",
          message:
            "Trendify Typography Governance: Cấm viết thẻ <h1>–<h6> và <p> trần trong src/app/** và src/modules/**. Hãy sử dụng '<Text />' từ '@/components/common' để đồng bộ cỡ chữ với src/styles/typography.css.",
        },
        {
          selector: "CallExpression[callee.name='fetch']",
          message:
            "Trendify Networking Governance: Cấm gọi 'fetch()' trần trong src/app/** và src/modules/**. Hãy sử dụng 'httpClient' từ '@/networking'.",
        },
        {
          selector:
            "CallExpression[callee.object.name=/^(window|globalThis)$/][callee.property.name='fetch']",
          message:
            "Trendify Networking Governance: Cấm gọi 'window.fetch()' / 'globalThis.fetch()' trần ở tầng tính năng. Hãy sử dụng 'httpClient' từ '@/networking'.",
        },
      ],
    },
  },
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: baseRestrictedImportPaths,
          patterns: createStoreBoundaryPatterns(FEATURE_MODULES),
        },
      ],
    },
  },
  ...FEATURE_MODULES.map((currentMod) => ({
    files: [`src/modules/${currentMod}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: baseRestrictedImportPaths,
          patterns: createCrossModuleBoundaryPatterns(
            FEATURE_MODULES.filter((mod) => mod !== currentMod),
          ),
        },
      ],
    },
  })),
  {
    files: [
      "src/styles/fonts.ts",
      "src/utils/navigation.ts",
      "src/components/common/toast/**",
      "src/store/**",
    ],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  {
    files: [
      "src/utils/breakpoints.ts",
      "src/hooks/useBreakpoints.ts",
      "src/utils/theme.ts",
      "src/hooks/useTheme.ts",
      "tests/**",
    ],
    rules: {
      "no-restricted-properties": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
