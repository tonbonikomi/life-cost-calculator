"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export default function ShareBar({
  lang,
  summary,
  targetRef,
}: {
  lang: Lang;
  summary: string;
  targetRef: React.RefObject<HTMLDivElement>;
}) {
  const [copied, setCopied] = useState(false);

  const url =
    typeof window !== "undefined" ? window.location.href : "https://example.com";
  const text = `${t(lang, "shareText")}\n${summary}`;

  const onX = () => {
    const u = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      text,
    )}&url=${encodeURIComponent(url)}`;
    window.open(u, "_blank", "noopener");
  };
  const onLine = () => {
    const u = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(
      url,
    )}&text=${encodeURIComponent(text)}`;
    window.open(u, "_blank", "noopener");
  };
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  const onSaveImage = async () => {
    if (!targetRef.current) return;
    try {
      const dataUrl = await toPng(targetRef.current, {
        backgroundColor: "#ffffff",
        pixelRatio: 2,
      });
      const link = document.createElement("a");
      link.download = `life-cost-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button onClick={onX} className="btn btn-ghost text-xs">
        𝕏 {t(lang, "shareX")}
      </button>
      <button onClick={onLine} className="btn btn-ghost text-xs">
        {t(lang, "shareLine")}
      </button>
      <button onClick={onCopy} className="btn btn-ghost text-xs">
        {copied ? "✓" : "🔗"} {t(lang, "copyLink")}
      </button>
      <button onClick={onSaveImage} className="btn btn-ghost text-xs">
        📸 {t(lang, "saveImage")}
      </button>
    </div>
  );
}
