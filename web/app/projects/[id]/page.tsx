import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { ProjectView } from "@/components/project-view";
import { prisma } from "@/lib/prisma";
import { projectDTO } from "@/lib/serialize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      output: true,
      jobs: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!project) notFound();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        <ProjectView project={projectDTO(project)} />
      </main>
    </div>
  );
}
