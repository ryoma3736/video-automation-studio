/**
 * Verify lib/engine end-to-end: drive the real `make` CLI on a tiny script and
 * assert that an Output row + out/video.mp4 are produced.
 *
 * NOTE: this spawns the actual engine (LLM via subscription + local render/TTS),
 * so it is meant to be run by a human/maintainer with `claude` logged in.
 * It uses mode='short' at a small size/fps to keep the render fast.
 */
import { statSync } from "node:fs";
import { prisma } from "@/lib/prisma";
import { startProcessing, subscribe } from "@/lib/engine";
import { outFile } from "@/lib/storage";

const SCRIPT = `# テストの要点

これはエンジン動作確認用の短い台本です。要点を一つだけ伝えます。

## まとめ

最後に短くまとめます。以上です。
`;

async function main(): Promise<void> {
  const project = await prisma.project.create({
    data: {
      title: "smoke",
      scriptMarkdown: SCRIPT,
      mode: "short",
      maxSec: 30,
      width: 540,
      height: 960,
      fps: 15,
      status: "draft",
    },
  });
  console.log(`project=${project.id} (short, 540x960 @15fps)`);

  subscribe(project.id, (e) => {
    if (e.type === "progress") console.log(`  [${String(e.progress).padStart(3)}%] ${e.stage}`);
    else if (e.type === "error") console.log(`  ERROR: ${e.message}`);
    else if (e.type === "done")
      console.log(`  DONE: ${e.durationSec}s, ${e.sections} sections, ${e.slides} slides`);
  });

  await startProcessing(project.id);

  const deadline = Date.now() + 300_000;
  for (;;) {
    await new Promise((r) => setTimeout(r, 1500));
    const job = await prisma.job.findFirst({
      where: { projectId: project.id },
      orderBy: { createdAt: "desc" },
    });
    if (!job) continue;
    if (job.status === "done") break;
    if (job.status === "error") throw new Error(`job failed: ${job.error}`);
    if (Date.now() > deadline) throw new Error("timeout");
  }

  const output = await prisma.output.findUnique({ where: { projectId: project.id } });
  const oFile = outFile(project.id);
  const size = statSync(oFile).size; // throws if missing → fail loud

  console.log("\n=== RESULT ===");
  console.log(`output: ${output ? `${output.durationSec}s, ${output.sections} sections, ${output.slides} slides` : "MISSING"}`);
  console.log(`mp4: ${oFile} (${size} bytes)`);

  const ok = !!output && size > 0;

  // cleanup DB rows (keep dev.db tidy); leave out/ artifacts on disk.
  await prisma.project.delete({ where: { id: project.id } });

  if (!ok) throw new Error("assertions failed");
  console.log("\nSMOKE PASS");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("SMOKE FAIL:", e instanceof Error ? e.message : e);
    process.exit(1);
  });
