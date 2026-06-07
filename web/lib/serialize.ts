import type { Project, Job, Output } from "@/lib/generated/prisma/client";

export interface OutputDTO {
  durationSec: number;
  sections: number;
  slides: number;
  width: number;
  height: number;
}

export interface JobDTO {
  id: string;
  status: string;
  progress: number;
  stage: string | null;
  error: string | null;
}

export interface ProjectDTO {
  id: string;
  title: string;
  status: string;
  mode: string;
  maxSec: number;
  width: number;
  height: number;
  fps: number;
  voice: string | null;
  scriptMarkdown: string;
  createdAt: string;
  output: OutputDTO | null;
  job: JobDTO | null;
}

export function outputDTO(o: Output | null | undefined): OutputDTO | null {
  if (!o) return null;
  return {
    durationSec: o.durationSec,
    sections: o.sections,
    slides: o.slides,
    width: o.width,
    height: o.height,
  };
}

export function jobDTO(j: Job | null | undefined): JobDTO | null {
  if (!j) return null;
  return { id: j.id, status: j.status, progress: j.progress, stage: j.stage, error: j.error };
}

export function projectDTO(
  p: Project & { output?: Output | null; jobs?: Job[] },
): ProjectDTO {
  return {
    id: p.id,
    title: p.title,
    status: p.status,
    mode: p.mode,
    maxSec: p.maxSec,
    width: p.width,
    height: p.height,
    fps: p.fps,
    voice: p.voice,
    scriptMarkdown: p.scriptMarkdown,
    createdAt: p.createdAt.toISOString(),
    output: outputDTO(p.output),
    job: jobDTO(p.jobs?.[0]),
  };
}
