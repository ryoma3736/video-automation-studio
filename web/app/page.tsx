// Placeholder home — replaced by the Compose/History screens in Phase E.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col items-center justify-center px-6 text-center">
      <p className="mb-5 text-sm font-medium tracking-wide text-faint">
        VIDEO AUTOMATION STUDIO
      </p>
      <h1 className="font-display text-[length:var(--text-display)] font-semibold leading-[1.05] tracking-tight text-ink">
        Compose your video.
      </h1>
      <p className="mt-6 max-w-md text-lg text-dim">
        台本から、ナレーション付きの縦型ショート動画へ。ローカルで、静かに。
      </p>
      <div className="mt-10 inline-flex h-13 items-center justify-center rounded-[var(--radius-md)] bg-accent px-7 text-base font-medium text-white shadow-[var(--shadow-cta)]">
        Generate
      </div>
    </main>
  );
}
