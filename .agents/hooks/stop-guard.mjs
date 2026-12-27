import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/**
 * Lightweight Stop guard (< 100ms).
 * Only checks normal turn completions (`NO_TOOL_CALL`) for leftover `[DEBUG-xxxx]` tags in modified `src/` files.
 */
function main() {
  try {
    const raw = fs.readFileSync(0, "utf-8").trim();
    if (!raw) {
      process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
      return;
    }

    const payload = JSON.parse(raw);
    if (payload?.terminationReason !== "NO_TOOL_CALL") {
      process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
      return;
    }

    const repoRoot =
      payload?.workspacePaths?.[0] ?? path.resolve(import.meta.dirname, "..", "..");

    const statusOut = execFileSync("git", ["status", "--porcelain", "--", "src/"], {
      cwd: repoRoot,
      encoding: "utf-8",
      timeout: 2000,
    }).trim();

    if (!statusOut) {
      process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
      return;
    }

    const dirtyFiles = statusOut
      .split("\n")
      .map((line) => line.slice(3).trim())
      .filter((relPath) => relPath && !relPath.includes(" -> "));

    const offendingFiles = [];
    for (const relPath of dirtyFiles) {
      const fullPath = path.join(repoRoot, relPath);
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
        const content = fs.readFileSync(fullPath, "utf-8");
        if (/\[DEBUG-[A-Za-z0-9_-]+\]/.test(content)) {
          offendingFiles.push(relPath);
        }
      }
    }

    if (offendingFiles.length > 0) {
      process.stdout.write(
        JSON.stringify({
          decision: "continue",
          reason: `Trendify Stop Guard: Phát hiện còn sót tag debug '[DEBUG-...]' trong: ${offendingFiles.join(", ")}. Hãy xóa sạch trước khi bàn giao.`,
        }) + "\n",
      );
      return;
    }

    process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
  } catch {
    process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
  }
}

main();
