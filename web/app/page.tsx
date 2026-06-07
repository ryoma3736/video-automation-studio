import { SiteHeader } from "@/components/site-header";
import { ComposeForm } from "@/components/compose-form";
import { ProjectCard } from "@/components/project-card";
import { prisma } from "@/lib/prisma";
import { projectDTO } from "@/lib/serialize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function Home() {
  const rows = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      output: true,
      jobs: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  const projects = rows.map(projectDTO);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader showNew={projects.length > 0} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-6">
        {/* Compose — always the first thing you see */}
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-2xl">
            <ComposeForm />
          </div>
        </section>

        {/* History — only when there's work to remember */}
        {projects.length > 0 && (
          <section className="border-t border-border py-14">
            <div className="flex items-end justify-between">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                これまでの作品
              </h2>
              <p className="text-sm text-faint">{projects.length} 件</p>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {projects.map((p) => (
                <ProjectCard key={p.id} p={p} />
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-sm text-faint">
          <span>Video Automation Studio</span>
          <span>ローカルで動く・台本から動画へ</span>
        </div>
      </footer>
    </div>
  );
}
