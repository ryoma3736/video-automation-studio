import { writeFile, rm } from "node:fs/promises";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ensureProjectDirs, scriptPath, projectDir } from "@/lib/storage";
import { MODES } from "@/lib/constants";
import { ok, fail, onError } from "@/lib/api";
import { projectDTO } from "@/lib/serialize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  scriptMarkdown: z.string().trim().min(1).max(50000).optional(),
  mode: z.enum(MODES).optional(),
  maxSec: z.coerce.number().int().min(15).max(180).optional(),
  width: z.coerce.number().int().min(360).max(2160).optional(),
  height: z.coerce.number().int().min(360).max(3840).optional(),
  fps: z.coerce.number().int().min(15).max(60).optional(),
  voice: z.string().max(40).optional(),
});

function load(id: string) {
  return prisma.project.findUnique({
    where: { id },
    include: {
      output: true,
      jobs: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
}

export async function GET(_req: Request, ctx: Ctx): Promise<Response> {
  try {
    const { id } = await ctx.params;
    const project = await load(id);
    if (!project) return fail("プロジェクトが見つかりません", 404);
    return ok({ project: projectDTO(project) });
  } catch (e) {
    return onError(e);
  }
}

export async function PATCH(req: Request, ctx: Ctx): Promise<Response> {
  try {
    const { id } = await ctx.params;
    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return fail("プロジェクトが見つかりません", 404);
    if (existing.status === "processing") return fail("処理中は変更できません", 409);

    const patch = patchSchema.parse(await req.json());
    await prisma.project.update({ where: { id }, data: patch });

    // Re-write script.md when the source markdown changed (keeps the `make`
    // positional input in sync with the DB source of truth).
    if (patch.scriptMarkdown !== undefined) {
      await ensureProjectDirs(id);
      await writeFile(scriptPath(id), patch.scriptMarkdown, "utf8");
    }

    const project = await load(id);
    return ok({ project: projectDTO(project!) });
  } catch (e) {
    return onError(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx): Promise<Response> {
  try {
    const { id } = await ctx.params;
    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return fail("プロジェクトが見つかりません", 404);
    await prisma.project.delete({ where: { id } });
    await rm(projectDir(id), { recursive: true, force: true });
    return ok({ ok: true });
  } catch (e) {
    return onError(e);
  }
}
