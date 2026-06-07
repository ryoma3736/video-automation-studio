/**
 * LLM Service
 * Handles interactions with LLM providers (OpenAI, Anthropic)
 */

import { spawn, spawnSync } from "node:child_process";
import { logger } from "../utils/logger.js";

export type LLMProvider = "openai" | "anthropic" | "claude-local";

export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

/**
 * Default LLM configurations
 */
const DEFAULT_CONFIGS: Record<"openai" | "anthropic", { model: string; temperature: number; maxTokens: number }> = {
  openai: {
    model: "gpt-4-turbo-preview",
    temperature: 0.7,
    maxTokens: 4000,
  },
  anthropic: {
    model: "claude-3-sonnet-20240229",
    temperature: 0.7,
    maxTokens: 4096,
  },
};

/**
 * Detect whether the `claude` CLI is available on PATH (Anthropic subscription path).
 */
function isClaudeCliAvailable(): boolean {
  try {
    const result = spawnSync("claude", ["--version"], { stdio: "ignore" });
    return result.status === 0;
  } catch {
    return false;
  }
}

/**
 * Build the claude-local config (subscription-backed, no API key required).
 */
function getClaudeLocalConfig(): LLMConfig {
  const model = process.env.LLM_MODEL || process.env.ANTHROPIC_MODEL;
  return {
    provider: "claude-local",
    apiKey: "",
    ...(model ? { model } : {}),
  };
}

/**
 * Get LLM configuration from environment variables.
 *
 * Selection priority:
 *   1. Explicit LLM_PROVIDER env (openai | anthropic | claude-local)
 *   2. `claude` CLI on PATH -> claude-local (Anthropic subscription, key-free)
 *   3. OPENAI_API_KEY -> openai
 *   4. ANTHROPIC_API_KEY -> anthropic
 *   5. null (caller throws)
 */
export function getLLMConfigFromEnv(): LLMConfig | null {
  const explicit = process.env.LLM_PROVIDER as LLMProvider | undefined;

  if (explicit === "claude-local") {
    return getClaudeLocalConfig();
  }

  if (explicit === "openai") {
    return {
      provider: "openai",
      apiKey: process.env.OPENAI_API_KEY || "",
      model: process.env.OPENAI_MODEL || DEFAULT_CONFIGS.openai.model,
      temperature: parseFloat(process.env.OPENAI_TEMPERATURE || "0.7"),
      maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || "4000", 10),
    };
  }

  if (explicit === "anthropic") {
    return {
      provider: "anthropic",
      apiKey: process.env.ANTHROPIC_API_KEY || "",
      model: process.env.ANTHROPIC_MODEL || DEFAULT_CONFIGS.anthropic.model,
      temperature: parseFloat(process.env.ANTHROPIC_TEMPERATURE || "0.7"),
      maxTokens: parseInt(process.env.ANTHROPIC_MAX_TOKENS || "4096", 10),
    };
  }

  // No explicit provider: prefer the key-free subscription path if the CLI exists.
  if (isClaudeCliAvailable()) {
    return getClaudeLocalConfig();
  }

  // Check for OpenAI
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || DEFAULT_CONFIGS.openai.model,
      temperature: parseFloat(process.env.OPENAI_TEMPERATURE || "0.7"),
      maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || "4000", 10),
    };
  }

  // Check for Anthropic
  if (process.env.ANTHROPIC_API_KEY) {
    return {
      provider: "anthropic",
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.ANTHROPIC_MODEL || DEFAULT_CONFIGS.anthropic.model,
      temperature: parseFloat(process.env.ANTHROPIC_TEMPERATURE || "0.7"),
      maxTokens: parseInt(process.env.ANTHROPIC_MAX_TOKENS || "4096", 10),
    };
  }

  return null;
}

/**
 * LLM Client interface
 */
export interface LLMClient {
  complete(prompt: string): Promise<string>;
}

/**
 * OpenAI Client implementation
 */
class OpenAIClient implements LLMClient {
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
  }

  async complete(prompt: string): Promise<string> {
    const model = this.config.model || DEFAULT_CONFIGS.openai.model;
    const temperature = this.config.temperature || DEFAULT_CONFIGS.openai.temperature;
    const maxTokens = this.config.maxTokens || DEFAULT_CONFIGS.openai.maxTokens;

    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature,
          max_tokens: maxTokens,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: { message: response.statusText } }));
        const error = errorData as { error?: { message?: string } };
        throw new Error(`OpenAI API error: ${error.error?.message || response.statusText}`);
      }

      const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
      return data.choices?.[0]?.message?.content || "";
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error("OpenAI API request failed", { error: message });
      throw error;
    }
  }
}

/**
 * Anthropic Client implementation
 */
class AnthropicClient implements LLMClient {
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
  }

  async complete(prompt: string): Promise<string> {
    const model = this.config.model || DEFAULT_CONFIGS.anthropic.model;
    const temperature = this.config.temperature || DEFAULT_CONFIGS.anthropic.temperature;
    const maxTokens = this.config.maxTokens || DEFAULT_CONFIGS.anthropic.maxTokens;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.config.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          temperature,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: { message: response.statusText } }));
        const error = errorData as { error?: { message?: string } };
        throw new Error(`Anthropic API error: ${error.error?.message || response.statusText}`);
      }

      const data = await response.json() as { content?: Array<{ text?: string }> };
      return data.content?.[0]?.text || "";
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error("Anthropic API request failed", { error: message });
      throw error;
    }
  }
}

/**
 * Claude Local Client implementation.
 *
 * Uses the local `claude -p --output-format json` subprocess, authenticated via
 * the user's Anthropic subscription (no pay-per-use API key). API key env vars
 * are stripped from the child env so the subscription auth is forced.
 */
class ClaudeLocalClient implements LLMClient {
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
  }

  complete(prompt: string): Promise<string> {
    const model = this.config.model;
    const args = ["-p", "--output-format", "json", ...(model ? ["--model", model] : [])];
    const timeoutMs = parseInt(process.env.CLAUDE_LOCAL_TIMEOUT_MS || "120000", 10);

    // Force subscription auth: strip API-key / token env so no pay-per-use billing.
    const env = { ...process.env };
    delete env.ANTHROPIC_API_KEY;
    delete env.OPENAI_API_KEY;
    delete env.ANTHROPIC_AUTH_TOKEN;

    return new Promise<string>((resolve, reject) => {
      const child = spawn("claude", args, { env });

      let stdout = "";
      let stderr = "";
      let settled = false;

      const finish = (fn: () => void): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        fn();
      };

      const timer = setTimeout(() => {
        finish(() => {
          child.kill("SIGKILL");
          const message = `claude-local timed out after ${timeoutMs}ms`;
          logger.error("claude-local request timed out", { timeoutMs });
          reject(new Error(message));
        });
      }, timeoutMs);

      child.stdout.on("data", (chunk: Buffer) => {
        stdout += chunk.toString();
      });
      child.stderr.on("data", (chunk: Buffer) => {
        stderr += chunk.toString();
      });

      child.on("error", (err: Error) => {
        finish(() => {
          logger.error("claude-local subprocess failed to spawn", { error: err.message });
          reject(err);
        });
      });

      child.on("close", (code: number | null) => {
        finish(() => {
          let parsed: { type?: string; result?: string; is_error?: boolean } | null = null;
          try {
            parsed = JSON.parse(stdout) as { type?: string; result?: string; is_error?: boolean };
          } catch {
            parsed = null;
          }

          if (!parsed) {
            const excerpt = stderr.trim().slice(0, 500);
            const message = `claude-local exited with code ${code} and unparseable output${
              excerpt ? `: ${excerpt}` : ""
            }`;
            logger.error("claude-local produced unparseable output", { code, stderr: excerpt });
            reject(new Error(message));
            return;
          }

          if (parsed.is_error === true) {
            const message = parsed.result || "claude-local error";
            logger.error("claude-local returned an error result", { error: message });
            reject(new Error(message));
            return;
          }

          resolve(parsed.result ?? "");
        });
      });

      child.stdin.write(prompt);
      child.stdin.end();
    });
  }
}

/**
 * Create LLM client from configuration
 */
export function createLLMClient(config?: LLMConfig): LLMClient {
  const effectiveConfig = config || getLLMConfigFromEnv();

  if (!effectiveConfig) {
    throw new Error(
      "LLM configuration not found. Please set OPENAI_API_KEY or ANTHROPIC_API_KEY environment variable."
    );
  }

  switch (effectiveConfig.provider) {
    case "openai":
      return new OpenAIClient(effectiveConfig);
    case "anthropic":
      return new AnthropicClient(effectiveConfig);
    case "claude-local":
      return new ClaudeLocalClient(effectiveConfig);
    default:
      throw new Error(`Unsupported LLM provider: ${effectiveConfig.provider}`);
  }
}

/**
 * Default LLM client (singleton pattern)
 */
let defaultClient: LLMClient | null = null;

export function getDefaultLLMClient(): LLMClient {
  if (!defaultClient) {
    defaultClient = createLLMClient();
  }
  return defaultClient;
}

/**
 * Reset default client (useful for testing)
 */
export function resetDefaultLLMClient(): void {
  defaultClient = null;
}
