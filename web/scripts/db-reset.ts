/** Delete all projects (cascade removes jobs/outputs). */
import { prisma } from "@/lib/prisma";

async function main(): Promise<void> {
  const n = await prisma.project.deleteMany({});
  console.log(`deleted ${n.count} project(s)`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
