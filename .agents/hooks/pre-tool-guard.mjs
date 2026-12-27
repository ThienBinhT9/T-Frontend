import fs from "node:fs";

/**
 * Lightweight PreToolUse safety guard (< 50ms) for `run_command`.
 * Blocks bypassing pre-commit checks, force-pushing, and destructive `rm -rf` outside `.scratch`/`/tmp`.
 */
function main() {
  try {
    const raw = fs.readFileSync(0, "utf-8").trim();
    if (!raw) {
      process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
      return;
    }

    const payload = JSON.parse(raw);
    const cmd = String(payload?.toolCall?.args?.CommandLine ?? "");

    if (/(?:^|\s)--no-verify(?:\s|$)/.test(cmd)) {
      process.stdout.write(
        JSON.stringify({
          decision: "deny",
          reason:
            "Trendify Hook Guard: Cấm sử dụng cờ '--no-verify' để bỏ qua kiểm tra pre-commit (tsc, eslint, vitest).",
        }) + "\n",
      );
      return;
    }

    if (/\bgit\s+push\b.*(\s--force\b|\s-f\b)/.test(cmd)) {
      process.stdout.write(
        JSON.stringify({
          decision: "deny",
          reason:
            "Trendify Hook Guard: Cấm 'git push --force' / '-f' để bảo vệ lịch sử nhánh dùng chung.",
        }) + "\n",
      );
      return;
    }

    // Check `rm -rf` targets: allow `.scratch/...` and `/tmp/...`, block critical project directories
    const rmMatch = cmd.match(/\brm\s+-(?:rf|fr)\s+([^\n;&|]+)/);
    if (rmMatch) {
      const tokens = rmMatch[1]
        .trim()
        .split(/\s+/)
        .map((t) => t.replace(/^['"]|['"]$/g, ""));

      const isDangerousToken = (token) => {
        if (!token || token.startsWith("-")) return false;
        const normalized = token.replace(/^\.\//, "");
        if (token === "/" || token === "." || token === ".." || token.startsWith("../")) {
          return true;
        }
        return /^(src|tests|docs|\.git|\.agents|node_modules)(\/|$)/.test(normalized);
      };

      if (tokens.some(isDangerousToken)) {
        process.stdout.write(
          JSON.stringify({
            decision: "deny",
            reason:
              "Trendify Hook Guard: Cấm lệnh 'rm -rf' vào thư mục trọng yếu của dự án (src, tests, docs, .git, .agents).",
          }) + "\n",
        );
        return;
      }
    }

    process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
  } catch {
    // Fail-open on malformed hook input so we never deadlock the agent loop
    process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
  }
}

main();
