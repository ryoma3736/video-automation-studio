import { spawn } from "node:child_process";
import readline from "node:readline";
import path from "node:path";
import { stat } from "node:fs/promises";
import { EventEmitter } from "node:events";
import { prisma } from "@/lib/prisma";
import {
  REPO_ROOT,
  scriptPath,
  outFile,
  storageScratchDir,
  ensureProjectDirs,
} from "@/lib/storage";

export type EngineEvent =
  | { type: "snapshot"; status: string; progress: number; stage: string | null; error: string | null }
  | { type: "progress"; progress: number; stage: string }
  | { type: "log"; line: string }
  | { type: "done"; durationSec: number; sections: number; slides: number }
  | { type: "error"; message: string };

// HMR-safe singletons (dev reloads modules; survive on globalThis).
const g = globalThis as unknown as {
  __vas_bus?: Map<string, EventEmitter>;
  __vas_chain?: Promise<unknown>;
};
const buses = (g.__vas_bus ??= new Map());
function bus(projectId: string): EventEmitter {
  let e = buses.get(projectId);
  if (!e) {
    e = new EventEmitter();
    e.setMaxListeners(50);
    buses.set(projectId, e);
  }
  return e;
}

/** Subscribe to a project's live engine events. Returns an unsubscribe fn. */
export function subscribe(projectId: string, fn: (e: EngineEvent) => void): () => void {
  const e = bus(projectId);
  e.on("event", fn);
  return () => e.off("event", fn);
}
function emit(projectId: string, ev: EngineEvent): void {
  bus(projectId).emit("event", ev);
}

/** Path to the built engine CLI entrypoint (parent repo root, one level above web/). */
const ENGINE_ENTRY = path.join(REPO_ROOT, "dist", "cli", "index.js");

// ── stdout line parsers (calibrated to src/cli/index.ts + utils/logger.ts) ──
// Phase markers: "🤖 [1/4] normalize …", "🤖 [1.5/4] condense …", "🤖 [2/4] segment …",
//                "🤖 [3/4] slide plan …", "🎬 [4/4] TTS + render + mux …".
const PHASE_RE = /^(?:🤖|🎬)\s*\[(\d+(?:\.\d+)?)\/4\]\s*(.+)$/;
// Render progress (logger.info `render NN%`): "[<ts>] [INFO] render 40%".
const RENDER_RE = /\[INFO\]\s+render\s+(\d{1,3})%/;
// Final summary: "✅ Done: /abs/out.mp4 (35.3s, 4 sections, 6 slides)".
const DONE_RE =
  /^✅ Done:\s*(.+?)\s*\((\d+(?:\.\d+)?)s,\s*(\d+)\s*sections?,\s*(\d+)\s*slides?\)/;
// Error line: "❌ Error: <message>".
const ERROR_RE = /^❌ Error:\s*(.+)$/;

interface PhaseMap {
  progress: number;
  stage: string;
}
/** Map a phase number (1, 1.5, 2, 3, 4) to a baseline progress + stage key. */
function phaseToStage(phase: string): PhaseMap | null {
  switch (phase) {
    case "1":
      return { progress: 5, stage: "normalize" };
    case "1.5":
      return { progress: 12, stage: "condense" };
    case "2":
      return { progress: 20, stage: "segment" };
    case "3":
      return { progress: 30, stage: "plan" };
    case "4":
      return { progress: 40, stage: "render" };
    default:
      return null;
  }
}

interface DoneInfo {
  outPath: string;
  durationSec: number;
  sections: number;
  slides: number;
}

/** Create a Job and run the engine for a project (serialized, one job at a time). */
export async function startProcessing(projectId: string): Promise<{ jobId: string }> {
  const active = await prisma.job.findFirst({
    where: { projectId, status: { in: ["queued", "running"] } },
  });
  if (active) return { jobId: active.id };

  const job = await prisma.job.create({
    data: { projectId, status: "queued", progress: 0 },
  });
  // Serialize all engine runs (render + TTS + ffmpeg are heavy — one at a time).
  g.__vas_chain = (g.__vas_chain ?? Promise.resolve()).then(
    () => runJob(projectId, job.id),
    () => runJob(projectId, job.id),
  );
  return { jobId: job.id };
}

async function runJob(projectId: string, jobId: string): Promise<void> {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) {
    await fail(projectId, jobId, "プロジェクトが見つかりません");
    return;
  }

  const sPath = scriptPath(projectId);
  const oFile = outFile(projectId);
  await ensureProjectDirs(projectId);
  // Persist the source markdown to script.md (the `make` positional argument).
  await (await import("node:fs/promises")).writeFile(sPath, project.scriptMarkdown, "utf8");

  const args = [
    ENGINE_ENTRY,
    "make",
    sPath,
    "-o",
    oFile,
    "--width",
    String(project.width),
    "--height",
    String(project.height),
    "--fps",
    String(project.fps),
    "--title",
    project.title,
    ...(project.mode === "short" ? ["--short", "--max-sec", String(project.maxSec)] : []),
    ...(project.voice ? ["--voice", project.voice] : []),
  ];

  await prisma.job.update({
    where: { id: jobId },
    data: { status: "running", startedAt: new Date(), progress: 1, stage: "normalize" },
  });
  await prisma.project.update({ where: { id: projectId }, data: { status: "processing" } });
  emit(projectId, { type: "progress", progress: 1, stage: "normalize" });

  const logLines: string[] = [];
  const pushLog = (line: string): void => {
    logLines.push(line);
    if (logLines.length > 80) logLines.shift();
    emit(projectId, { type: "log", line });
  };
  const tail = (): string => logLines.slice(-80).join("\n");

  let progress = 1;
  let stage = "normalize";
  let done: DoneInfo | null = null;
  let errLine: string | null = null;

  const tick = (next: number, nextStage: string): void => {
    // monotonic progress (never regress)
    progress = Math.max(progress, next);
    stage = nextStage;
    emit(projectId, { type: "progress", progress, stage });
    void prisma.job
      .update({ where: { id: jobId }, data: { progress, stage, log: tail() } })
      .catch(() => undefined);
  };

  const code = await new Promise<number>((resolve) => {
    const child = spawn("node", args, {
      cwd: REPO_ROOT,
      env: {
        ...process.env,
        STORAGE_BASE_DIR: storageScratchDir(projectId),
        // Force subscription/local-only path: strip metered API keys.
        ANTHROPIC_API_KEY: undefined,
        OPENAI_API_KEY: undefined,
        ANTHROPIC_AUTH_TOKEN: undefined,
        // Drop any stale model id from the engine .env; pin a valid Claude alias
        // for the local subscription CLI (`claude -p --model sonnet`).
        ANTHROPIC_MODEL: undefined,
        LLM_MODEL: process.env.LLM_MODEL || "sonnet",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });

    child.on("error", () => {
      pushLog("エンジンが見つかりません（親リポジトリで npm run build を実行してください）");
      resolve(-1);
    });

    const onLine = (raw: string): void => {
      const line = raw.replace(/\s+$/, "");
      if (!line.trim()) return;

      const phaseM = PHASE_RE.exec(line);
      if (phaseM) {
        const mapped = phaseToStage(phaseM[1]!);
        if (mapped) tick(mapped.progress, mapped.stage);
        pushLog(line);
        return;
      }

      const renderM = RENDER_RE.exec(line);
      if (renderM) {
        const pct = Math.min(100, Math.max(0, Number(renderM[1])));
        // render spans the 40..90 band.
        tick(40 + Math.round(pct * 0.5), "render");
        pushLog(line);
        return;
      }

      if (/Render complete/.test(line)) {
        tick(90, "mux");
        pushLog(line);
        return;
      }
      if (/Muxed narration/.test(line)) {
        tick(96, "mux");
        pushLog(line);
        return;
      }

      const doneM = DONE_RE.exec(line);
      if (doneM) {
        done = {
          outPath: doneM[1]!.trim(),
          durationSec: Number(doneM[2]),
          sections: Number(doneM[3]),
          slides: Number(doneM[4]),
        };
        pushLog(line);
        return;
      }

      const errM = ERROR_RE.exec(line);
      if (errM) {
        errLine = errM[1]!.trim();
        pushLog(line);
        return;
      }

      pushLog(line);
    };

    readline.createInterface({ input: child.stdout }).on("line", onLine);
    readline.createInterface({ input: child.stderr }).on("line", onLine);
    child.on("close", (c) => resolve(c ?? 0));
  });

  if (code !== 0) {
    await fail(projectId, jobId, friendly(errLine ?? tail(), logLines), tail());
    return;
  }

  // ── finalize: parse Done line + assert the output file actually exists ──
  try {
    if (!done) {
      await fail(projectId, jobId, "完了情報を取得できませんでした（✅ Done 行なし）", tail());
      return;
    }
    const d: DoneInfo = done;

    let outStat;
    try {
      outStat = await stat(oFile);
    } catch {
      outStat = null;
    }
    if (!outStat || outStat.size === 0) {
      await fail(projectId, jobId, `出力動画が生成されませんでした (${oFile})`, tail());
      return;
    }

    await prisma.output.upsert({
      where: { projectId },
      create: {
        projectId,
        path: oFile,
        durationSec: d.durationSec,
        sections: d.sections,
        slides: d.slides,
        width: project.width,
        height: project.height,
      },
      update: {
        path: oFile,
        durationSec: d.durationSec,
        sections: d.sections,
        slides: d.slides,
        width: project.width,
        height: project.height,
      },
    });

    await prisma.job.update({
      where: { id: jobId },
      data: { status: "done", progress: 100, stage: "done", finishedAt: new Date(), log: tail() },
    });
    await prisma.project.update({ where: { id: projectId }, data: { status: "done" } });
    emit(projectId, { type: "progress", progress: 100, stage: "done" });
    emit(projectId, {
      type: "done",
      durationSec: d.durationSec,
      sections: d.sections,
      slides: d.slides,
    });
  } catch (e) {
    await fail(projectId, jobId, e instanceof Error ? e.message : String(e), tail());
  }
}

/** Add actionable hints to known failure classes. */
function friendly(message: string, logLines: string[]): string {
  const haystack = `${message}\n${logLines.join("\n")}`;
  if (/claude-local/.test(haystack)) {
    return `${message}\n（Claude CLI にログインしていない可能性があります。\`claude login\` を実行してください）`;
  }
  if (/timed out/i.test(haystack)) {
    return `${message}\n（処理がタイムアウトしました。入力を短くするか --short を試してください）`;
  }
  return message || "エンジンが異常終了しました";
}

async function fail(
  projectId: string,
  jobId: string,
  message: string,
  log = "",
): Promise<void> {
  await prisma.job
    .update({
      where: { id: jobId },
      data: { status: "error", error: message, finishedAt: new Date(), ...(log ? { log } : {}) },
    })
    .catch(() => undefined);
  await prisma.project
    .update({ where: { id: projectId }, data: { status: "error" } })
    .catch(() => undefined);
  emit(projectId, { type: "error", message });
}

/** Mark interrupted jobs (queued|running) as errored — call on server boot. */
export async function resetStaleJobs(): Promise<void> {
  await prisma.job
    .updateMany({
      where: { status: { in: ["queued", "running"] } },
      data: { status: "error", error: "サーバー再起動により中断されました", finishedAt: new Date() },
    })
    .catch(() => undefined);
}
