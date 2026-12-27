import fs from "node:fs";
import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

describe("Ticket 01 — Domain Rules & ESLint AST Governance", () => {
  const expectedRules = [
    "coding-conventions.md",
    "git-and-tooling.md",
    "modular-architecture.md",
    "networking-and-query.md",
    "nextjs-and-performance.md",
    "routing-and-i18n.md",
    "security-and-auth.md",
    "state-management.md",
    "testing.md",
    "ui-and-design-system.md",
    "workflow-enforcement.md",
  ];

  const deprecatedRuleFiles = [
    "clean-code.md",
    "design-system.md",
    "git-workflow.md",
    "nextjs-rsc-and-hydration.md",
    "security.md",
  ];

  it("should have exact 11 single-responsibility rule files in .agents/rules/ (no deprecated leftovers) with uniform numbered sections", () => {
    for (const oldFile of deprecatedRuleFiles) {
      expect(
        fs.existsSync(path.join(ROOT, ".agents/rules", oldFile)),
        `Deprecated rule file must be removed: ${oldFile}`,
      ).toBe(false);
    }

    const actualFiles = fs
      .readdirSync(path.join(ROOT, ".agents/rules"))
      .filter((f) => f.endsWith(".md"))
      .sort();
    expect(actualFiles).toEqual([...expectedRules].sort());

    for (const file of expectedRules) {
      const fullPath = path.join(ROOT, ".agents/rules", file);
      const stat = fs.statSync(fullPath);
      expect(stat.size).toBeGreaterThan(1_500);
      expect(stat.size).toBeLessThan(24_000);

      const content = fs.readFileSync(fullPath, "utf-8");
      expect(content.startsWith("# "), `${file} must start with H1 title`).toBe(true);
      expect(content, `${file} must use numbered H2 sections (## 1.)`).toContain("## 1.");
      expect(content, `${file} must not reference non-existent Heading component`).not.toContain(
        "Heading,",
      );
      expect(content, `${file} must not reference stale resolveValidCallbackUrl`).not.toContain(
        "resolveValidCallbackUrl",
      );
      expect(content, `${file} must not reference non-existent http-client.test.ts`).not.toContain(
        "http-client.test.ts",
      );
    }
  });

  it("should document real Trendify architectural primitives and newly filled pillars across the 11 rules without cross-file duplication", () => {
    const modularDoc = fs.readFileSync(
      path.join(ROOT, ".agents/rules/modular-architecture.md"),
      "utf-8",
    );
    expect(modularDoc).toContain("Seller Center");
    expect(modularDoc).toContain("src/app/[locale]");
    expect(modularDoc).toContain("index.ts");

    const codingDoc = fs.readFileSync(
      path.join(ROOT, ".agents/rules/coding-conventions.md"),
      "utf-8",
    );
    expect(codingDoc).toContain("API_ERROR_CODE");
    expect(codingDoc).toContain("src/config/env.ts");
    expect(codingDoc).toContain("kebab-case");

    const nextPerfDoc = fs.readFileSync(
      path.join(ROOT, ".agents/rules/nextjs-and-performance.md"),
      "utf-8",
    );
    expect(nextPerfDoc).toContain('"use client"');
    expect(nextPerfDoc).toContain("ViewportGate");
    expect(nextPerfDoc).toContain("useStoreHydrated");
    expect(nextPerfDoc).toContain("next/image");
    expect(nextPerfDoc).toContain("UPLOAD_LIMITS");
    expect(nextPerfDoc).toContain("LCP");

    const uiDoc = fs.readFileSync(
      path.join(ROOT, ".agents/rules/ui-and-design-system.md"),
      "utf-8",
    );
    expect(uiDoc).toContain("OKLCH");
    expect(uiDoc).toContain("<Text");
    expect(uiDoc).toContain("aria-label");
    expect(uiDoc).toContain("44px");

    const netDoc = fs.readFileSync(
      path.join(ROOT, ".agents/rules/networking-and-query.md"),
      "utf-8",
    );
    expect(netDoc).toContain("httpClient");
    expect(netDoc).toContain("runServerAction");
    expect(netDoc).toContain("unwrapServerAction");
    expect(netDoc).toContain("HydrateQueryProvider");
    expect(netDoc).toContain("isAppApiError");

    const routeDoc = fs.readFileSync(
      path.join(ROOT, ".agents/rules/routing-and-i18n.md"),
      "utf-8",
    );
    expect(routeDoc).toContain("APP_ROUTES");
    expect(routeDoc).toContain("src/proxy.ts");
    expect(routeDoc).toContain("AppLink");
    expect(routeDoc).toContain("Asia/Ho_Chi_Minh");
    expect(routeDoc).toContain("useFormatter");

    const secAuthDoc = fs.readFileSync(
      path.join(ROOT, ".agents/rules/security-and-auth.md"),
      "utf-8",
    );
    expect(secAuthDoc).toContain("guest_id");
    expect(secAuthDoc).toContain("resolveSafeCallbackUrl");
    expect(secAuthDoc).toContain("Step-Up");

    const testingDoc = fs.readFileSync(path.join(ROOT, ".agents/rules/testing.md"), "utf-8");
    expect(testingDoc).toContain("http.test.ts");
    expect(testingDoc).toContain("use-app-query.test.tsx");
    expect(testingDoc).toContain("governance/");

    const gitToolDoc = fs.readFileSync(
      path.join(ROOT, ".agents/rules/git-and-tooling.md"),
      "utf-8",
    );
    expect(gitToolDoc).toContain("yarn");
    expect(gitToolDoc).toContain("package-lock.json");
  });

  it("should reject raw fetch(), direct localStorage/sessionStorage, and cross-module deep imports via ESLint", async () => {
    const eslint = new ESLint({ cwd: ROOT });

    // 1. Raw fetch() inside a feature module must error
    const [fetchRes] = await eslint.lintText(
      `export async function loadData() { return fetch("/api/posts"); }\n`,
      { filePath: path.join(ROOT, "src/modules/feed/services/bad-fetch.ts") },
    );
    expect(fetchRes.errorCount).toBeGreaterThan(0);
    expect(fetchRes.messages.some((m) => m.message.includes("httpClient") || m.message.includes("networking"))).toBe(true);

    // 2. Direct localStorage inside a feature module must error
    const [storageRes] = await eslint.lintText(
      `export function readDraft() { return window.localStorage.getItem("draft"); }\n`,
      { filePath: path.join(ROOT, "src/modules/feed/utils/bad-storage.ts") },
    );
    expect(storageRes.errorCount).toBeGreaterThan(0);
    expect(storageRes.messages.some((m) => m.message.includes("createPersistedStore"))).toBe(true);

    // 3. Cross-module deep import (@auth/services/api from feed module) must error
    const [deepImportRes] = await eslint.lintText(
      `import { authApi } from "@auth/services/api";\nexport const x = authApi;\n`,
      { filePath: path.join(ROOT, "src/modules/feed/services/bad-import.ts") },
    );
    expect(deepImportRes.errorCount).toBeGreaterThan(0);

    // 4. Cross-module public barrel import (@/modules/profile from auth module) must PASS
    const [publicImportRes] = await eslint.lintText(
      `import { PROFILE_LIMITS } from "@/modules/profile";\nexport const limit = PROFILE_LIMITS;\n`,
      { filePath: path.join(ROOT, "src/modules/auth/services/good-import.ts") },
    );
    expect(publicImportRes.errorCount).toBe(0);
  });
});
