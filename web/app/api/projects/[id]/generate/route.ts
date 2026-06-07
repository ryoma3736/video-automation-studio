import { writeFile } from "node:fs/promises";
import { stat } from "node:fs/promises";
import { prisma } from "@/lib/prisma";
import { startProcessing } from "@/lib/engine";
import { ensureProjectDirs, scriptPath } from "@/lib/storage";
import { ok, fail, onError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: Request, ctx: Ctx): Promise<Response> {
  try {
    const { id } = await ctx.params;
    const project = await prisma.project.findUnique({ where: { id } });
    if (!project) return fail("プロジェクトが見つかりません", 404);
    if (project.status === "processing") return fail("すでに処理中です", 409);
    if (!project.scriptMarkdown.trim()) return fail("台本が空です", 400);

    // Ensure script.md exists on disk (re-write if the file is missing).
    await ensureProjectDirs(id);
    const sPath = scriptPath(id);
    try {
      await stat(sPath);
    } catch {
      await writeFile(sPath, project.scriptMarkdown, "utf8");
    }

    const { jobId } = await startProcessing(id);
    return ok({ jobId }, { status: 202 });
  } catch (e) {
    return onError(e);
  }
}
