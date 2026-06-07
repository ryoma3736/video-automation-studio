/**
 * Smoke tests
 *
 * Verifies the built CLI runs without API keys (foundation bug regression
 * guards): ESM module resolution works (no ERR_MODULE_NOT_FOUND), and the
 * LLM client is constructed lazily so non-LLM commands do not require keys.
 *
 * These tests must NOT make any network or billing API calls.
 */

import { execFile } from "child_process";
import { fileURLToPath } from "url";
import * as path from "path";
import { describe, it, expect } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(__dirname, "../../dist/cli/index.js");

interface CliResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

/**
 * Run the built CLI with API keys stripped from the environment so we prove
 * it works key-free. NODE_ENV stays inherited; only LLM keys are cleared.
 */
function runCli(args: string[]): Promise<CliResult> {
  return new Promise((resolve) => {
    const env = {
      ...process.env,
      OPENAI_API_KEY: "",
      ANTHROPIC_API_KEY: "",
    };

    execFile(
      process.execPath,
      [CLI_PATH, ...args],
      { env, timeout: 30_000 },
      (error, stdout, stderr) => {
        const code =
          error && typeof (error as { code?: unknown }).code === "number"
            ? (error as { code: number }).code
            : error
              ? 1
              : 0;
        resolve({ code, stdout, stderr });
      }
    );
  });
}

describe("CLI smoke tests (key-free)", () => {
  it("`--help` exits 0 and prints usage", async () => {
    const { code, stdout } = await runCli(["--help"]);
    expect(code).toBe(0);
    expect(stdout).toContain("Usage");
  });

  it("`--help` does not crash with ERR_MODULE_NOT_FOUND", async () => {
    const { stderr } = await runCli(["--help"]);
    expect(stderr).not.toContain("ERR_MODULE_NOT_FOUND");
  });

  it("`info` (non-LLM command) exits 0 without API keys", async () => {
    const { code, stdout } = await runCli(["info"]);
    expect(code).toBe(0);
    expect(stdout).toContain("Video Automation Studio");
  });
});
