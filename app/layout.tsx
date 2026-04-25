import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "人生のお金計算機 | Life Cost Calculator",
  description:
    "結婚・子育て・住まい・老後 — ライフプランから生涯コストと必要な年収を見積もるシンプルな計算機。",
  openGraph: {
    title: "人生のお金計算機",
    description:
      "ライフプランから生涯コストと必要な年収を見積もるシンプルな計算機。",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fafaf9",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
