import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("State Management Governance (ESLint Rules & Agent Docs)", () => {
  const eslintConfigPath = path.resolve(process.cwd(), "eslint.config.mjs");
  const stateRuleDocPath = path.resolve(process.cwd(), ".agents/rules/state-management.md");

  it("should enforce all 3 Zustand governance guardrails in eslint.config.mjs", () => {
    const eslintConfig = fs.readFileSync(eslintConfigPath, "utf-8");

    // Rule 1: Ban direct zustand imports outside src/store/**
    expect(eslintConfig).toContain('"zustand", "zustand/*"');
    expect(eslintConfig).toContain('"src/store/**"');

    // Rule 2: Ban 0-argument use*Store() calls to enforce atomic selectors / useShallow
    expect(eslintConfig).toContain("CallExpression[callee.name=/^use[A-Z].*Store$/][arguments.length=0]");

    // Rule 3: Ban cross-module deep imports into @<module>/stores/*
    expect(eslintConfig).toContain("@${mod}/stores/*");
    expect(eslintConfig).toContain("@/modules/${mod}/stores/*");
  });

  it("should document the state management architecture rules in .agents/rules/state-management.md", () => {
    expect(fs.existsSync(stateRuleDocPath)).toBe(true);
    const doc = fs.readFileSync(stateRuleDocPath, "utf-8");
    expect(doc).toContain("createAppStore");
    expect(doc).toContain("createPersistedStore");
    expect(doc).toContain("useStoreHydrated");
    expect(doc).toContain("useShallow");
  });
});
