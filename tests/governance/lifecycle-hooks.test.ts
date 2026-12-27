import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const AGENTS_DIR = path.join(ROOT, ".agents");
const HOOKS_JSON = path.join(AGENTS_DIR, "hooks.json");
const PRE_TOOL_SCRIPT = path.join(AGENTS_DIR, "hooks/pre-tool-guard.mjs");
const STOP_SCRIPT = path.join(AGENTS_DIR, "hooks/stop-guard.mjs");

function runHook(scriptPath: string, payload: unknown): { out: Record<string, unknown>; ms: number } {
  const start = performance.now();
  const stdout = execFileSync("node", [scriptPath], {
    cwd: AGENTS_DIR,
    input: JSON.stringify(payload),
    encoding: "utf-8",
  });
  const ms = performance.now() - start;
  return { out: JSON.parse(stdout.trim()), ms };
}

describe("Ticket 01 — Lifecycle Hooks (.agents/hooks.json)", () => {
  it("should declare valid PreToolUse and Stop configurations in .agents/hooks.json", () => {
    expect(fs.existsSync(HOOKS_JSON)).toBe(true);
    const config = JSON.parse(fs.readFileSync(HOOKS_JSON, "utf-8"));

    expect(config["command-safety-guard"]?.PreToolUse?.[0]?.matcher).toBe("run_command");
    expect(config["debug-cleanup-guard"]?.Stop?.length).toBeGreaterThan(0);
  });

  it("should allow safe commands and block --no-verify, force push, and dangerous rm -rf in < 200ms", () => {
    const safe = runHook(PRE_TOOL_SCRIPT, {
      toolCall: { name: "run_command", args: { CommandLine: "npx vitest run tests/governance/" } },
      workspacePaths: [ROOT],
    });
    expect(safe.out.decision).toBe("allow");
    expect(safe.ms).toBeLessThan(200);

    const safeScratchClean = runHook(PRE_TOOL_SCRIPT, {
      toolCall: { name: "run_command", args: { CommandLine: "rm -rf .scratch/tmp-spike" } },
      workspacePaths: [ROOT],
    });
    expect(safeScratchClean.out.decision).toBe("allow");

    const noVerify = runHook(PRE_TOOL_SCRIPT, {
      toolCall: { name: "run_command", args: { CommandLine: 'git commit -m "feat: x" --no-verify' } },
      workspacePaths: [ROOT],
    });
    expect(noVerify.out.decision).toBe("deny");
    expect(String(noVerify.out.reason)).toContain("--no-verify");

    const forcePush = runHook(PRE_TOOL_SCRIPT, {
      toolCall: { name: "run_command", args: { CommandLine: "git push origin main --force" } },
      workspacePaths: [ROOT],
    });
    expect(forcePush.out.decision).toBe("deny");

    const dangerousRm = runHook(PRE_TOOL_SCRIPT, {
      toolCall: { name: "run_command", args: { CommandLine: "rm -rf src/modules/auth" } },
      workspacePaths: [ROOT],
    });
    expect(dangerousRm.out.decision).toBe("deny");
  });

  it("should allow clean Stop and never block non-NO_TOOL_CALL terminations", () => {
    const cleanStop = runHook(STOP_SCRIPT, {
      terminationReason: "NO_TOOL_CALL",
      workspacePaths: [ROOT],
    });
    expect(cleanStop.out.decision).toBe("allow");
    expect(cleanStop.ms).toBeLessThan(200);

    const canceledStop = runHook(STOP_SCRIPT, {
      terminationReason: "USER_CANCELED",
      workspacePaths: [ROOT],
    });
    expect(canceledStop.out.decision).toBe("allow");
  });
});
