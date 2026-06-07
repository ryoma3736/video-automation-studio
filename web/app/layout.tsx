import type { Metadata, Viewport } from "next";
import { Fraunces, Noto_Sans_JP } from "next/font/google";
import "./globals.css";

// Editorial display serif (optical sizing) — not Inter/Roboto/Arial.
const display = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
});

// Body — multilingual JP sans.
const body = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Video Automation Studio",
  description:
    "台本Markdownから、ナレーション付きの縦型ショート動画をローカルで生成。",
};

export const viewport: Viewport = {
  themeColor: "#fafaf7",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ja"
      className={`${display.variable} ${body.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
