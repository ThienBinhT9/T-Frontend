import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const SKILLS_DIR = path.join(ROOT, ".agents/skills");

const TARGET_SKILLS = [
  "phase-implement",
  "phase-review",
  "phase-handoff",
  "diagnosing-bugs",
  "phase-triage",
] as const;

const CHROME_MCP_SKILLS = [
  "chrome-devtools",
  "cookie-debugging",
  "a11y-debugging",
  "debug-optimize-lcp",
  "memory-leak-debugging",
] as const;

function parseFrontmatter(markdown: string): Record<string, string> | null {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) return null;
  const result: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx > 0) {
      const key = line.slice(0, idx).trim();
      const rawVal = line.slice(idx + 1).trim();
      result[key] = rawVal.replace(/^["']|["']$/g, "");
    }
  }
  return result;
}

function extractRelativeMarkdownLinks(markdown: string): string[] {
  const withoutFencedBlocks = markdown.replace(/```[\s\S]*?```/g, "");
  const withoutInlineCode = withoutFencedBlocks.replace(/`[^`\n]+`/g, "");
  const links: string[] = [];
  const regex = /\[[^\]]+\]\(([^)]+)\)/g;
  let match: RegExpExecArray | null = regex.exec(withoutInlineCode);
  while (match !== null) {
    const target = match[1].trim().split("#")[0];
    if (target && !/^(https?:|mailto:|file:|conversation:)/i.test(target)) {
      links.push(target);
    }
    match = regex.exec(withoutInlineCode);
  }
  return links;
}

describe("Ticket 04 — Execution, Verification & Special Atomic Phase Skills", () => {
  it("should have all 5 SKILL.md files with valid YAML frontmatter and size between 2.5KB and 12KB", () => {
    for (const skill of TARGET_SKILLS) {
      const skillPath = path.join(SKILLS_DIR, skill, "SKILL.md");
      expect(fs.existsSync(skillPath), `Missing SKILL.md for ${skill}`).toBe(true);

      const stat = fs.statSync(skillPath);
      expect(stat.size, `${skill}/SKILL.md must be >= 2500 bytes`).toBeGreaterThanOrEqual(2_500);
      expect(stat.size, `${skill}/SKILL.md must be < 12000 bytes`).toBeLessThan(12_000);

      const content = fs.readFileSync(skillPath, "utf-8");
      const fm = parseFrontmatter(content);
      expect(fm, `Invalid YAML frontmatter in ${skill}/SKILL.md`).not.toBeNull();
      expect(fm?.name).toBe(skill);
      expect((fm?.description ?? "").length).toBeGreaterThan(20);
    }
  });

  it("should provide both review checklists and both handoff/triage templates (> 500 bytes each)", () => {
    const requiredAssets = [
      "phase-review/checklists/audit-4-axis.md",
      "phase-review/checklists/browser-qa-mcp.md",
      "phase-handoff/templates/verification-checklist.template.md",
      "phase-triage/templates/triage-report.template.md",
    ];

    for (const relPath of requiredAssets) {
      const fullPath = path.join(SKILLS_DIR, relPath);
      expect(fs.existsSync(fullPath), `Missing asset: ${relPath}`).toBe(true);
      const stat = fs.statSync(fullPath);
      expect(stat.size, `${relPath} must be > 500 bytes`).toBeGreaterThan(500);
    }
  });

  it("should document core mechanics across phase-implement, phase-review, phase-handoff, diagnosing-bugs, and phase-triage", () => {
    const implementDoc = fs.readFileSync(path.join(SKILLS_DIR, "phase-implement/SKILL.md"), "utf-8");
    expect(implementDoc).toContain("Wave");
    expect(implementDoc).toContain("run-workflow");
    expect(implementDoc).toContain("branch");
    expect(implementDoc).toContain("Red");
    expect(implementDoc).toContain("Green");
    expect(implementDoc).toContain("Refactor");
    expect(implementDoc).toContain("slice-implementer");
    expect(implementDoc).toContain("qa-adversary");
    expect(implementDoc).toContain("[DEBUG-");

    const reviewDoc = fs.readFileSync(path.join(SKILLS_DIR, "phase-review/SKILL.md"), "utf-8");
    const browserChecklist = fs.readFileSync(
      path.join(SKILLS_DIR, "phase-review/checklists/browser-qa-mcp.md"),
      "utf-8",
    );
    expect(reviewDoc).toContain("code-auditor");
    expect(reviewDoc).toContain("browser-verifier");
    for (const mcpSkill of CHROME_MCP_SKILLS) {
      expect(reviewDoc, `phase-review/SKILL.md missing ${mcpSkill}`).toContain(mcpSkill);
      expect(browserChecklist, `browser-qa-mcp.md missing ${mcpSkill}`).toContain(mcpSkill);
    }

    const handoffDoc = fs.readFileSync(path.join(SKILLS_DIR, "phase-handoff/SKILL.md"), "utf-8");
    expect(handoffDoc).toContain("docs/CONTEXT.md");
    expect(handoffDoc).toContain("docs/adr/");
    expect(handoffDoc).toContain("docs/learn/");
    expect(handoffDoc).toContain("verification-checklist.md");

    const bugDoc = fs.readFileSync(path.join(SKILLS_DIR, "diagnosing-bugs/SKILL.md"), "utf-8");
    expect(bugDoc).toContain("Feedback Loop");
    expect(bugDoc).toContain("[DEBUG-");
    expect(bugDoc).toContain("cookie-debugging");
    expect(bugDoc).toContain("memory-leak-debugging");

    const triageDoc = fs.readFileSync(path.join(SKILLS_DIR, "phase-triage/SKILL.md"), "utf-8");
    for (const label of ["needs-triage", "ready-for-agent", "ready-for-human", "needs-info", "wontfix"]) {
      expect(triageDoc).toContain(label);
    }
    expect(triageDoc).toContain("Bạn duyệt không?");

    // Best-of-Breed Iron Laws & Anti-Rationalization Tables (Pocock + Superpowers)
    const implSkillDoc = fs.readFileSync(path.join(SKILLS_DIR, "phase-implement/SKILL.md"), "utf-8");
    expect(implSkillDoc).toContain("THE TDD IRON LAW");
    expect(implSkillDoc).toContain("One-Test-At-A-Time");
    expect(implSkillDoc).toContain("Common Rationalizations");

    expect(bugDoc).toContain("3-Strike");
    expect(bugDoc).toContain("Common Rationalizations");

    expect(reviewDoc).toContain("Subagent Distrust");
    expect(reviewDoc).toContain("Anti-Sycophancy");

    expect(handoffDoc).toContain("THE VERIFICATION IRON LAW");
    expect(handoffDoc).toContain("Common Rationalizations");
  });

  it("should enforce Diagnosis & Fix Plan Approval Gate with Max 3 Re-Analysis Rounds in AGENTS.md, workflow-enforcement.md, flow-bug, and diagnosing-bugs", () => {
    const agentsMd = fs.readFileSync(path.join(ROOT, "AGENTS.md"), "utf-8");
    expect(agentsMd).toContain("Dừng sau Chẩn đoán & Phương án sửa");

    const enforcementDoc = fs.readFileSync(
      path.join(ROOT, ".agents/rules/workflow-enforcement.md"),
      "utf-8",
    );
    expect(enforcementDoc).toContain("Dừng sau Chẩn đoán & Phương án sửa");

    const flowBugDoc = fs.readFileSync(path.join(SKILLS_DIR, "flow-bug/SKILL.md"), "utf-8");
    expect(flowBugDoc).toContain("Dừng sau Chẩn đoán & Phương án sửa");
    expect(flowBugDoc).toContain("Bạn duyệt phương án sửa này không?");
    expect(flowBugDoc).toContain("3 vòng");

    const bugDoc = fs.readFileSync(path.join(SKILLS_DIR, "diagnosing-bugs/SKILL.md"), "utf-8");
    expect(bugDoc).toContain("Root Cause & Evidence");
    expect(bugDoc).toContain("Fix Strategy");
    expect(bugDoc).toContain("Target Files");
    expect(bugDoc).toContain("Bạn duyệt phương án sửa này không?");
    expect(bugDoc).toContain("1/3");
    expect(bugDoc).toContain("3/3");
  });

  it("should resolve every relative markdown link outside fenced code blocks in the 5 SKILL.md files", () => {
    for (const skill of TARGET_SKILLS) {
      const skillDir = path.join(SKILLS_DIR, skill);
      const skillPath = path.join(skillDir, "SKILL.md");
      const content = fs.readFileSync(skillPath, "utf-8");
      const links = extractRelativeMarkdownLinks(content);
      expect(links.length, `${skill}/SKILL.md should link to relevant rules/checklists/templates`).toBeGreaterThan(0);

      for (const relLink of links) {
        const resolved = path.resolve(skillDir, relLink);
        expect(fs.existsSync(resolved), `Broken relative link "${relLink}" in ${skill}/SKILL.md`).toBe(true);
      }
    }
  });
});
