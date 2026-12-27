import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const SKILLS_DIR = path.join(ROOT, ".agents/skills");

const DISCOVERY_PLANNING_SKILLS = [
  "phase-recon",
  "phase-wayfinder",
  "phase-grill",
  "phase-spec",
  "phase-tickets",
  "phase-plan",
] as const;

const EXPECTED_TEMPLATES = [
  {
    relPath: "phase-recon/templates/recon.template.md",
    requiredTokens: ["Blast-Radius", "Reusable", "Seller Center"],
  },
  {
    relPath: "phase-wayfinder/templates/map.template.md",
    requiredTokens: ["mermaid", "Fog of War", "Decision"],
  },
  {
    relPath: "phase-wayfinder/templates/decision.template.md",
    requiredTokens: ["Options", "Recommendation", "Consequences"],
  },
  {
    relPath: "phase-spec/templates/spec.template.md",
    requiredTokens: [
      "Problem Statement",
      "Solution",
      "User Stories",
      "Implementation Decisions",
      "Testing Decisions",
      "guest_id",
      "httpClient",
    ],
  },
  {
    relPath: "phase-tickets/templates/ticket.template.md",
    requiredTokens: [
      "Execution Wave",
      "Blocked by",
      "Vertical Slice Scope",
      "Definition of Done",
    ],
  },
  {
    relPath: "phase-plan/templates/micro-plan.template.md",
    requiredTokens: ["Wave", "Failure Modes", "TDD"],
  },
] as const;

function parseFrontmatter(markdown: string): { name: string; description: string } | null {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) {
    return null;
  }

  const yamlBlock = match[1];
  const nameMatch = yamlBlock.match(/^name:\s*(.+)$/m);
  if (!nameMatch) {
    return null;
  }

  const inlineDescMatch = yamlBlock.match(/^description:[ \t]*(?![>| \t\r\n])(.+)$/m);
  const multilineDescMatch = yamlBlock.match(
    /^description:[ \t]*[>|]-?\r?\n((?:[ \t]+.+\r?\n?)+)/m,
  );

  const name = nameMatch[1].trim().replace(/^["']|["']$/g, "");
  const rawDescription = inlineDescMatch
    ? inlineDescMatch[1].trim()
    : multilineDescMatch
      ? multilineDescMatch[1]
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
          .join(" ")
      : "";

  return {
    name,
    description: rawDescription.replace(/^["']|["']$/g, ""),
  };
}

function stripCodeBlocksAndInlineCode(markdown: string): string {
  // Remove 4-backtick and 3-backtick fenced blocks first, then inline backtick spans
  return markdown
    .replace(/````[\s\S]*?````/g, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`\n]+`/g, "");
}

function extractRelativeMarkdownLinks(markdown: string): string[] {
  const stripped = stripCodeBlocksAndInlineCode(markdown);
  const linkRegex = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  const links: string[] = [];

  for (const match of stripped.matchAll(linkRegex)) {
    const rawTarget = match[1].trim();
    if (
      !rawTarget ||
      rawTarget.startsWith("#") ||
      rawTarget.startsWith("http://") ||
      rawTarget.startsWith("https://") ||
      rawTarget.startsWith("mailto:")
    ) {
      continue;
    }
    const cleanPath = rawTarget.split("#")[0];
    if (cleanPath) {
      links.push(cleanPath);
    }
  }

  return links;
}

describe("Ticket 03 — Discovery & Planning Atomic Phase Skills Governance", () => {
  it("should have all 6 discovery/planning SKILL.md files within 2.5KB–12KB with valid YAML frontmatter", () => {
    for (const skillName of DISCOVERY_PLANNING_SKILLS) {
      const skillFile = path.join(SKILLS_DIR, skillName, "SKILL.md");
      expect(fs.existsSync(skillFile), `Missing SKILL.md for ${skillName}`).toBe(true);

      const stat = fs.statSync(skillFile);
      expect(
        stat.size,
        `${skillName}/SKILL.md is too sparse (${stat.size}B < 2500B)`,
      ).toBeGreaterThanOrEqual(2_500);
      expect(
        stat.size,
        `${skillName}/SKILL.md exceeds 12KB cap (${stat.size}B >= 12000B)`,
      ).toBeLessThan(12_000);

      const content = fs.readFileSync(skillFile, "utf-8");
      const fm = parseFrontmatter(content);
      expect(fm, `Invalid YAML frontmatter in ${skillName}/SKILL.md`).not.toBeNull();
      expect(fm?.name).toBe(skillName);
      expect(fm?.description.length).toBeGreaterThan(20);
    }
  });

  it("should include all mandatory companion templates (> 400B) with Trendify sections", () => {
    for (const tpl of EXPECTED_TEMPLATES) {
      const fullPath = path.join(SKILLS_DIR, tpl.relPath);
      expect(fs.existsSync(fullPath), `Missing template: ${tpl.relPath}`).toBe(true);

      const stat = fs.statSync(fullPath);
      expect(
        stat.size,
        `Template ${tpl.relPath} is too small (${stat.size}B <= 400B)`,
      ).toBeGreaterThan(400);

      const content = fs.readFileSync(fullPath, "utf-8");
      for (const token of tpl.requiredTokens) {
        expect(
          content,
          `Template ${tpl.relPath} missing required section/token: ${token}`,
        ).toContain(token);
      }
    }
  });

  it("should document core workflow & Trendify architectural mechanics across the 6 skills", () => {
    const recon = fs.readFileSync(path.join(SKILLS_DIR, "phase-recon/SKILL.md"), "utf-8");
    expect(recon).toContain("codebase-scout");
    expect(recon).toContain("CONTEXT.md");
    expect(recon).toContain("eslint.config.mjs");
    expect(recon).toContain("recon.md");

    const wayfinder = fs.readFileSync(
      path.join(SKILLS_DIR, "phase-wayfinder/SKILL.md"),
      "utf-8",
    );
    expect(wayfinder).toContain("Mermaid");
    expect(wayfinder).toContain("/spike");
    expect(wayfinder).toContain("Fog of War");
    expect(wayfinder).toContain("Gate 1");
    expect(wayfinder).toContain("Hard Stop");

    const grill = fs.readFileSync(path.join(SKILLS_DIR, "phase-grill/SKILL.md"), "utf-8");
    expect(grill).toContain("Fast");
    expect(grill).toContain("Deep");
    expect(grill).toContain("CONTEXT.md");
    expect(grill).toContain("docs/adr/");

    const spec = fs.readFileSync(path.join(SKILLS_DIR, "phase-spec/SKILL.md"), "utf-8");
    expect(spec).toContain("spec-critic");
    expect(spec).toContain("Red-Team");
    expect(spec).toContain("Pre-Mortem");
    expect(spec).toContain("guest_id");
    expect(spec).toContain("httpClient");
    expect(spec).toContain("OKLCH");

    const tickets = fs.readFileSync(
      path.join(SKILLS_DIR, "phase-tickets/SKILL.md"),
      "utf-8",
    );
    expect(tickets).toContain("Ticket 01");
    expect(tickets).toContain("Execution Waves");
    expect(tickets).toContain("DAG");
    expect(tickets).toContain("Gate 2");
    expect(tickets).toContain("Hard Stop");

    const plan = fs.readFileSync(path.join(SKILLS_DIR, "phase-plan/SKILL.md"), "utf-8");
    expect(plan).toContain("Just-In-Time");
    expect(plan).toContain("Per-Wave");
    expect(plan).toContain("Failure Modes");
    expect(plan).toContain("TDD");
    expect(plan).toContain("Zero-Context");
    expect(plan).toContain("Common Rationalizations");

    expect(grill).toContain("CODEBASE-FIRST IRON LAW");
    expect(grill).toContain("Design-Tree");
    expect(grill).toContain("Common Rationalizations");

    expect(wayfinder).toContain("CODEBASE-FIRST IRON LAW");
    expect(wayfinder).toContain("Common Rationalizations");
  });

  it("should have zero broken relative markdown links across all 6 SKILL.md files and templates", () => {
    const filesToScan = [
      ...DISCOVERY_PLANNING_SKILLS.map((s) => path.join(SKILLS_DIR, s, "SKILL.md")),
      ...EXPECTED_TEMPLATES.map((t) => path.join(SKILLS_DIR, t.relPath)),
    ];

    for (const filePath of filesToScan) {
      expect(fs.existsSync(filePath), `File missing before link scan: ${filePath}`).toBe(
        true,
      );
      const content = fs.readFileSync(filePath, "utf-8");
      const relativeLinks = extractRelativeMarkdownLinks(content);

      for (const relLink of relativeLinks) {
        const resolvedTarget = path.resolve(path.dirname(filePath), relLink);
        expect(
          fs.existsSync(resolvedTarget),
          `Broken relative link "${relLink}" in ${path.relative(ROOT, filePath)} -> ${resolvedTarget}`,
        ).toBe(true);
      }
    }
  });
});
