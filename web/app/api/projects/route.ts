import { writeFile } from "node:fs/promises";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ensureProjectDirs, scriptPath } from "@/lib/storage";
import { MODES } from "@/lib/constants";
import { ok, onError } from "@/lib/api";
import { projectDTO } from "@/lib/serialize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  title: z.string().trim().min(1, "タイトルを入力してください").max(120),
  scriptMarkdown: z
    .string()
    .trim()
    .min(1, "台本を入力してください")
    .max(50000, "台本が長すぎます（最大 50000 文字）"),
  mode: z.enum(MODES).default("full"),
  maxSec: z.coerce.number().int().min(15).max(180).default(60),
  width: z.coerce.number().int().min(360).max(2160).default(1080),
  height: z.coerce.number().int().min(360).max(3840).default(1920),
  fps: z.coerce.number().int().min(15).max(60).default(30),
  voice: z.string().max(40).optional(),
});

export async function GET(): Promise<Response> {
  try {
    const rows = await prisma.project.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        output: true,
        jobs: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });
    return ok({ projects: rows.map(projectDTO) });
  } catch (e) {
    return onError(e);
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const data = createSchema.parse(await req.json());

    const project = await prisma.project.create({
      data: {
        title: data.title,
        scriptMarkdown: data.scriptMarkdown,
        mode: data.mode,
        maxSec: data.maxSec,
        width: data.width,
        height: data.height,
        fps: data.fps,
        voice: data.voice ?? null,
        status: "draft",
      },
    });

    await ensureProjectDirs(project.id);
    await writeFile(scriptPath(project.id), data.scriptMarkdown, "utf8");

    const full = await prisma.project.findUnique({
      where: { id: project.id },
      include: { output: true, jobs: { orderBy: { createdAt: "desc" }, take: 1 } },
    });
    return ok({ project: projectDTO(full!) }, { status: 201 });
  } catch (e) {
    return onError(e);
  }
}
