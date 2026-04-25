"use client";

import type { ReactNode } from "react";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-5">
      <div className="flex items-baseline justify-between">
        <label className="label">{label}</label>
        {hint && <span className="hint num">{hint}</span>}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  );
}

/**
 * 各ステップで表示する解説カード。「考えたことがない人」向けに、
 * 一般的な目安や 3 つほどの具体例を提示する。
 */
export function Tip({
  title,
  examples,
  note,
}: {
  title: string;
  examples?: { label: string; value: string }[];
  note?: string;
}) {
  return (
    <div className="mb-4 rounded-xl bg-gray-50 border border-line p-4">
      <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
        <span aria-hidden>💡</span>
        <span>{title}</span>
      </div>
      {examples && examples.length > 0 && (
        <ul className="mt-2 space-y-1">
          {examples.map((e) => (
            <li
              key={e.label}
              className="flex items-baseline justify-between gap-3 text-xs"
            >
              <span className="text-subtle truncate">{e.label}</span>
              <span className="num text-ink font-medium whitespace-nowrap">
                {e.value}
              </span>
            </li>
          ))}
        </ul>
      )}
      {note && (
        <p className="mt-2 text-[11px] text-subtle leading-relaxed">{note}</p>
      )}
    </div>
  );
}

export function NumberRow({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  suffix,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1"
      />
      <div className="min-w-[80px] text-right num text-ink font-medium">
        {value.toLocaleString()} {suffix}
      </div>
    </div>
  );
}

export function MoneyInput({
  value,
  onChange,
  suffix = "円",
  step = 100000,
  min = 0,
  max = 100_000_000,
}: {
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  step?: number;
  min?: number;
  max?: number;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1"
      />
      <div className="min-w-[110px] text-right num text-ink font-medium">
        {(value / 10000).toLocaleString()} 万{suffix === "円" ? "円" : suffix}
      </div>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="inline-flex rounded-full border border-line bg-white p-0.5 text-sm">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`px-4 py-1.5 rounded-full transition ${
            value === o.value
              ? "bg-ink text-white"
              : "text-subtle hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm transition ${
        value
          ? "bg-ink text-white border-ink"
          : "bg-white text-ink border-line hover:border-ink"
      }`}
    >
      <span
        className={`inline-block w-2 h-2 rounded-full ${value ? "bg-white" : "bg-line"}`}
      />
      {label}
    </button>
  );
}
