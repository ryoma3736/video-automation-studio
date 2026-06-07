import path from "node:path";
import { mkdir } from "node:fs/promises";

/** Per-project local storage under web/.data/projects/<id>/. */
export const DATA_ROOT = path.join(process.cwd(), ".data");

/** The engine (CLI) repo root — web/ is nested one level inside it. */
export const REPO_ROOT = path.resolve(process.cwd(), "..");

export function projectDir(id: string): string {
  return path.join(DATA_ROOT, "projects", id);
}
/** Input markdown written here before driving `make`. */
export function scriptPath(id: string): string {
  return path.join(projectDir(id), "script.md");
}
export function outDir(id: string): string {
  return path.join(projectDir(id), "out");
}
/** Final rendered video path passed to `make -o`. */
export function outFile(id: string): string {
  return path.join(outDir(id), "video.mp4");
}
/** Engine scratch/storage dir (STORAGE_BASE_DIR) — isolates per-project intermediates. */
export function storageScratchDir(id: string): string {
  return path.join(projectDir(id), "engine-data");
}

export async function ensureProjectDirs(id: string): Promise<void> {
  await mkdir(outDir(id), { recursive: true });
  await mkdir(storageScratchDir(id), { recursive: true });
}
