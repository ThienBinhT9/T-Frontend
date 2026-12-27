import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function collectMarkdownFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      results.push(full);
    }
  }
  return results;
}

function stripCodeBlocksAndInlineCode(markdown: string): string {
  return markdown
    .replace(/````[\s\S]*?````/g, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`\n]+`/g, "");
}

describe("Ticket 05 — End-to-End Agentic Ecosystem Integrity", () => {
  const orchestratorFlows = [
    "flow-epic",
    "flow-feature-large",
    "flow-feature-medium",
    "flow-feature-small",
    "flow-bug",
    "flow-triage",
  ];

  const atomicSkills = [
    "phase-recon",
    "phase-wayfinder",
    "phase-grill",
    "phase-spec",
    "phase-tickets",
    "phase-plan",
    "phase-implement",
    "phase-review",
    "phase-handoff",
    "diagnosing-bugs",
    "phase-triage",
    "vercel-react-best-practices",
  ];

  const subagents = [
    "codebase-scout",
    "spec-critic",
    "slice-implementer",
    "qa-adversary",
    "code-auditor",
    "browser-verifier",
  ];

  it("should have all 18 workspace skills (6 flow-* + 12 atomic/reference) with valid frontmatter", () => {
    for (const skillName of [...orchestratorFlows, ...atomicSkills]) {
      const skillPath = path.join(ROOT, ".agents/skills", skillName, "SKILL.md");
      expect(fs.existsSync(skillPath), `Missing SKILL.md for ${skillName}`).toBe(true);
      const raw = fs.readFileSync(skillPath, "utf-8");
      expect(raw.startsWith("---\n"), `Missing YAML frontmatter in ${skillName}`).toBe(true);
      expect(raw).toContain(`name: ${skillName}`);
    }
  });

  it("should keep AGENTS.md compact (< 8KB), preserve Next.js block, and index flows, subagents, and rules", () => {
    const agentsMdPath = path.join(ROOT, "AGENTS.md");
    const stat = fs.statSync(agentsMdPath);
    expect(stat.size).toBeLessThan(8_000);

    const content = fs.readFileSync(agentsMdPath, "utf-8");
    expect(content).toContain("<!-- BEGIN:nextjs-agent-rules -->");
    expect(content).toContain("<!-- END:nextjs-agent-rules -->");
    expect(content).not.toContain(".agents/workflows/");

    for (const flow of orchestratorFlows) {
      expect(content, `AGENTS.md missing flow ${flow}`).toContain(flow);
    }
    for (const agent of subagents) {
      expect(content, `AGENTS.md missing subagent ${agent}`).toContain(agent);
    }
    expect(content).toContain("modular-architecture.md");
    expect(content).toContain("coding-conventions.md");
    expect(content).toContain("nextjs-and-performance.md");
    expect(content).toContain("ui-and-design-system.md");
    expect(content).toContain("networking-and-query.md");
    expect(content).toContain("routing-and-i18n.md");
    expect(content).toContain("security-and-auth.md");
    expect(content).toContain("git-and-tooling.md");
  });

  it("should have cleaned up legacy .agents/workflows/ and marked ADR 0009 as Accepted", () => {
    const legacyDir = path.join(ROOT, ".agents/workflows");
    const remainingMd = collectMarkdownFiles(legacyDir);
    expect(remainingMd).toEqual([]);

    const adr0009 = fs.readFileSync(
      path.join(ROOT, "docs/adr/0009-agentic-workflow-and-subagent-architecture.md"),
      "utf-8",
    );
    expect(adr0009).toContain("- **Trạng thái:** Accepted");
  });

  it("should have ZERO broken relative markdown links across AGENTS.md and .agents/**", () => {
    const allMdFiles = [
      path.join(ROOT, "AGENTS.md"),
      path.join(ROOT, "README.md"),
      ...collectMarkdownFiles(path.join(ROOT, ".agents")).filter(
        (filePath) => !filePath.includes("vercel-react-best-practices/references/"),
      ),
    ];

    const brokenLinks: string[] = [];
    const linkRegex = /\[[^\]]+\]\(([^)\s]+)\)/g;

    for (const mdFile of allMdFiles) {
      const raw = fs.readFileSync(mdFile, "utf-8");
      const cleaned = stripCodeBlocksAndInlineCode(raw);

      for (const match of cleaned.matchAll(linkRegex)) {
        const href = match[1].split("#")[0];
        if (
          !href ||
          href.startsWith("http://") ||
          href.startsWith("https://") ||
          href.startsWith("file://") ||
          href.startsWith("conversation://") ||
          href.startsWith("customization://") ||
          href.startsWith("mailto:")
        ) {
          continue;
        }

        expect(
          href.includes("workflows/"),
          `Stale legacy workflow reference "${href}" in ${path.relative(ROOT, mdFile)}`,
        ).toBe(false);

        const resolved = path.resolve(path.dirname(mdFile), href);
        if (!fs.existsSync(resolved)) {
          brokenLinks.push(`${path.relative(ROOT, mdFile)} -> ${href}`);
        }
      }
    }

    expect(brokenLinks).toEqual([]);
  });

  it("should document Gate Rejection Protocol and Full Repository Structure Map in modular-architecture.md & README.md", () => {
    const wayfinderSkill = fs.readFileSync(
      path.join(ROOT, ".agents/skills/phase-wayfinder/SKILL.md"),
      "utf-8",
    );
    const ticketsSkill = fs.readFileSync(
      path.join(ROOT, ".agents/skills/phase-tickets/SKILL.md"),
      "utf-8",
    );
    const epicFlow = fs.readFileSync(
      path.join(ROOT, ".agents/skills/flow-epic/SKILL.md"),
      "utf-8",
    );

    expect(wayfinderSkill).toContain("Gate Rejection");
    expect(wayfinderSkill).toContain("Cascade");
    expect(ticketsSkill).toContain("Gate Rejection");
    expect(epicFlow).toContain("Gate Rejection");

    const modularRule = fs.readFileSync(
      path.join(ROOT, ".agents/rules/modular-architecture.md"),
      "utf-8",
    );
    for (const dirToken of [
      "src/networking/",
      "src/store/",
      "src/config/",
      "src/components/common/",
      "src/proxy.ts",
      "tests/",
      "docs/",
      ".agents/",
    ]) {
      expect(modularRule, `modular-architecture.md missing ${dirToken}`).toContain(dirToken);
    }

    const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf-8");
    expect(readme).not.toContain("app/page.tsx");
    expect(readme).not.toContain("Geist");
    expect(readme).toContain("Trendify");
    expect(readme).toContain("src/modules/");
    expect(readme).toContain("AGENTS.md");
  });

  it("should wire Trendify subagents and flows directly to official upstream best-of-breed-workflows skills", () => {
    const agentsMd = fs.readFileSync(path.join(ROOT, "AGENTS.md"), "utf-8");
    expect(agentsMd).toContain("best-of-breed-workflows");
    expect(agentsMd).toContain("test-driven-development");
    expect(agentsMd).toContain("systematic-debugging");

    const sliceImpl = fs.readFileSync(path.join(ROOT, ".agents/agents/slice-implementer.md"), "utf-8");
    expect(sliceImpl).toContain("test-driven-development");
    expect(sliceImpl).toContain("verification-before-completion");

    const qaAdv = fs.readFileSync(path.join(ROOT, ".agents/agents/qa-adversary.md"), "utf-8");
    expect(qaAdv).toContain("systematic-debugging");

    const auditor = fs.readFileSync(path.join(ROOT, ".agents/agents/code-auditor.md"), "utf-8");
    expect(auditor).toContain("requesting-code-review");
    expect(auditor).toContain("receiving-code-review");
  });
});
