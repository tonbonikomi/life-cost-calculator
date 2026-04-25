"use client";

import type { Lang } from "@/lib/types";

export default function LanguageToggle({
  lang,
  onChange,
}: {
  lang: Lang;
  onChange: (l: Lang) => void;
}) {
  return (
    <div className="inline-flex rounded-full border border-line bg-white p-0.5 text-xs">
      {(["ja", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => onChange(l)}
          className={`px-3 py-1.5 rounded-full transition ${
            lang === l ? "bg-ink text-white" : "text-subtle hover:text-ink"
          }`}
          aria-pressed={lang === l}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
