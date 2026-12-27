import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";

const ROOT = process.cwd();
const SUBAGENTS_DIR = path.join(ROOT, ".agents/agents");

const EXPECTED_SUBAGENTS = [
  "codebase-scout",
  "spec-critic",
  "slice-implementer",
  "qa-adversary",
  "code-auditor",
  "browser-verifier",
] as const;

const READ_ONLY_SUBAGENTS = [
  "codebase-scout",
  "spec-critic",
  "code-auditor",
  "browser-verifier",
] as const;

const REQUIRED_SECTIONS = [
  "## 1. Vai Trò & Ranh Giới Quyền Hạn (Permission Boundary)",
  "## 2. Bộ Kỹ Năng & Quy Chuẩn Bắt Buộc Kích Hoạt",
  "## 3. Quy Trình Tác Chiến Từng Bước (Execution Protocol)",
  "## 4. Điều Cấm Kỵ Tuyệt Đối (Hard Anti-Patterns)",
  "## 5. Định Dạng Báo Cáo Trả Về (Output Contract)",
] as const;

const FrontmatterSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(20),
  subagent: z.literal(true),
  mainAgent: z.literal(false),
  model: z.literal("inherit"),
});

type TSubagentName = (typeof EXPECTED_SUBAGENTS)[number];

interface IParsedSubagentDoc {
  raw: string;
  body: string;
  frontmatter: Record<string, unknown>;
}

function parseScalarValue(rawVal: string): unknown {
  const trimmed = rawVal.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseSubagentMarkdown(filePath: string): IParsedSubagentDoc {
  const raw = fs.readFileSync(filePath, "utf-8");
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    throw new Error(`Missing or malformed YAML frontmatter in ${filePath}`);
  }

  const [, yamlBlock, body] = match;
  const frontmatter: Record<string, unknown> = {};

  for (const line of yamlBlock.split(/\r?\n/)) {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.startsWith("#")) continue;
    const colonIdx = trimmedLine.indexOf(":");
    if (colonIdx === -1) {
      throw new Error(`Invalid frontmatter line "${line}" in ${filePath}`);
    }
    const key = trimmedLine.slice(0, colonIdx).trim();
    const val = trimmedLine.slice(colonIdx + 1);
    frontmatter[key] = parseScalarValue(val);
  }

  return { raw, body, frontmatter };
}

function readSubagent(name: TSubagentName): IParsedSubagentDoc {
  return parseSubagentMarkdown(path.join(SUBAGENTS_DIR, `${name}.md`));
}

describe("Ticket 02 — Specialist Subagents Roster (.agents/agents/*.md)", () => {
  it("should have all 6 specialist subagent files within the 2KB–12KB size budget", () => {
    for (const name of EXPECTED_SUBAGENTS) {
      const fullPath = path.join(SUBAGENTS_DIR, `${name}.md`);
      expect(fs.existsSync(fullPath), `Missing subagent file: ${name}.md`).toBe(true);

      const stat = fs.statSync(fullPath);
      expect(stat.size, `${name}.md is too small (< 2,000 bytes)`).toBeGreaterThanOrEqual(2_000);
      expect(stat.size, `${name}.md exceeds 12,000 bytes budget`).toBeLessThanOrEqual(12_000);
    }
  });

  it("should declare valid YAML frontmatter (subagent: true, mainAgent: false, model: inherit) and 5 required sections", () => {
    for (const name of EXPECTED_SUBAGENTS) {
      const { frontmatter, body } = readSubagent(name);
      const parsed = FrontmatterSchema.safeParse(frontmatter);

      expect(parsed.success, `Invalid frontmatter in ${name}.md: ${JSON.stringify(frontmatter)}`).toBe(true);
      if (parsed.success) {
        expect(parsed.data.name).toBe(name);
      }

      for (const heading of REQUIRED_SECTIONS) {
        expect(body, `${name}.md missing section: ${heading}`).toContain(heading);
      }
    }
  });

  it("should enforce Least-Privilege permission boundaries across Read-Only, QA, and Implementer agents", () => {
    for (const name of READ_ONLY_SUBAGENTS) {
      const { body } = readSubagent(name);
      expect(body, `${name}.md must declare STRICT READ-ONLY`).toContain("STRICT READ-ONLY");
    }

    const qaDoc = readSubagent("qa-adversary").body;
    expect(qaDoc).toContain("tests/");
    expect(qaDoc).toContain(".scratch/");
    expect(qaDoc).toMatch(/CẤM[\s\S]{0,120}src\//);

    const implDoc = readSubagent("slice-implementer").body;
    expect(implDoc).toContain("Vertical-Slice");
    expect(implDoc).toContain("branch");
    expect(implDoc).toContain("Red");
    expect(implDoc).toContain("Green");
    expect(implDoc).toContain("Refactor");
    expect(implDoc).toContain("src/");
    expect(implDoc).toContain("tests/");
  });

  it("should wire required skills, domain rules, Trendify failure axes, and output contracts", () => {
    // 1. browser-verifier: all 5 Chrome DevTools MCP skills + Trendify live checks
    const browserDoc = readSubagent("browser-verifier").body;
    const chromeMcpSkills = [
      "chrome-devtools",
      "cookie-debugging",
      "a11y-debugging",
      "debug-optimize-lcp",
      "memory-leak-debugging",
    ];
    for (const skill of chromeMcpSkills) {
      expect(browserDoc, `browser-verifier.md must reference ${skill}`).toContain(skill);
    }
    expect(browserDoc).toContain("guest_id");
    expect(browserDoc).toContain("401");
    expect(browserDoc).toContain("OKLCH");
    expect(browserDoc).toContain("375px");
    expect(browserDoc).toContain("768px");
    expect(browserDoc).toContain("1440px");
    expect(browserDoc).toContain("localhost:3000");
    expect(browserDoc).toContain("chrome-profile");
    expect(browserDoc).toContain(".env.local");
    expect(browserDoc).toContain("BLOCKED_AUTH_SESSION");

    const phaseReviewDoc = fs.readFileSync(
      path.join(ROOT, ".agents/skills/phase-review/SKILL.md"),
      "utf-8",
    );
    const browserQaChecklist = fs.readFileSync(
      path.join(ROOT, ".agents/skills/phase-review/checklists/browser-qa-mcp.md"),
      "utf-8",
    );
    expect(phaseReviewDoc).toContain("IsDaemon");
    expect(phaseReviewDoc).toContain("localhost:3000");
    expect(browserQaChecklist).toContain("Ask Dev Test Account");
    expect(browserQaChecklist).toContain(".env.local");
    expect(browserQaChecklist).toContain("BLOCKED_AUTH_SESSION");

    // 2. slice-implementer: vercel-react-best-practices + modern-web-guidance + Trendify stack
    const implDoc = readSubagent("slice-implementer").body;
    expect(implDoc).toContain("vercel-react-best-practices");
    expect(implDoc).toContain("modern-web-guidance");
    expect(implDoc).toContain("../skills/vercel-react-best-practices/SKILL.md");
    expect(implDoc).toContain("httpClient");
    expect(implDoc).toContain("<Text />");
    expect(implDoc).toContain("npx tsc --noEmit");
    expect(implDoc).toContain("npm run lint");
    expect(implDoc).toContain("npx vitest run");

    // 3. spec-critic: all 5 Trendify architectural failure axes
    const criticDoc = readSubagent("spec-critic").body;
    expect(criticDoc).toContain('"use client"');
    expect(criticDoc).toMatch(/ViewportGate|useStoreHydrated/);
    expect(criticDoc).toContain("guest_id");
    expect(criticDoc).toContain("401");
    expect(criticDoc).toContain("Seller Center");
    expect(criticDoc).toMatch(/4\s*cổng|4-gate|createAppStore/i);
    expect(criticDoc).toMatch(/500,?000\s*MAU|500k\s*MAU/i);
    expect(criticDoc).toMatch(/Waterfall|Promise\.all/i);
    expect(criticDoc).toContain("429");

    // 4. codebase-scout, qa-adversary, code-auditor contracts
    const scoutDoc = readSubagent("codebase-scout").body;
    expect(scoutDoc).toContain("Blast-Radius Snapshot");
    expect(scoutDoc).toContain("2KB");
    expect(scoutDoc).toContain("docs/CONTEXT.md");
    expect(scoutDoc).toContain("docs/adr/");
    expect(scoutDoc).toContain("eslint.config.mjs");

    const qaDoc = readSubagent("qa-adversary").body;
    expect(qaDoc).toContain("diagnosing-bugs");
    expect(qaDoc).toContain("Feedback Loop");
    expect(qaDoc).toContain("3-Strike");

    const auditorDoc = readSubagent("code-auditor").body;
    expect(auditorDoc).toContain("BLOCKER");
    expect(auditorDoc).toContain("WARNING");
    expect(auditorDoc).toContain("NIT");
    expect(auditorDoc).toContain("git diff");
    expect(auditorDoc).toContain("Anti-Sycophancy");

    expect(implDoc).toContain("THE TDD IRON LAW");
    expect(implDoc).toContain("One-Test-At-A-Time");
  });

  it("should resolve every relative markdown link (./ or ../) in .agents/agents/*.md to an existing file on disk", () => {
    const relativeLinkRegex = /\[[^\]]+\]\((\.\.?\/[^)\s#]+)(?:#[^)\s]*)?\)/g;

    for (const name of EXPECTED_SUBAGENTS) {
      const agentFilePath = path.join(SUBAGENTS_DIR, `${name}.md`);
      const { raw } = readSubagent(name);
      const matches = [...raw.matchAll(relativeLinkRegex)];

      expect(
        matches.length,
        `${name}.md must link to project rules/skills via relative paths (../rules/... or ../skills/...)`,
      ).toBeGreaterThanOrEqual(2);

      for (const match of matches) {
        const relTarget = match[1];
        const resolvedPath = path.resolve(path.dirname(agentFilePath), relTarget);
        expect(
          fs.existsSync(resolvedPath),
          `Broken relative link in ${name}.md: "${relTarget}" -> ${resolvedPath}`,
        ).toBe(true);
      }
    }
  });
});
