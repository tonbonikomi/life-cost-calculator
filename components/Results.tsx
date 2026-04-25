"use client";

import { useMemo, useRef, useState } from "react";
import type { Inputs, Lang, Result } from "@/lib/types";
import { calculate, categoryColor, formatYen } from "@/lib/calculator";
import { t } from "@/lib/i18n";
import LifeChart from "./LifeChart";
import ShareBar from "./ShareBar";

interface Props {
  lang: Lang;
  inputs: Inputs;
  result: Result;
  onRestart: () => void;
  onEdit: () => void;
}

type CaseKey = "current" | "single" | "married1" | "married2";

export default function Results({
  lang,
  inputs,
  result,
  onRestart,
  onEdit,
}: Props) {
  const [caseKey, setCaseKey] = useState<CaseKey>("current");

  const cases = useMemo(() => {
    const single: Inputs = { ...inputs, willMarry: false, numChildren: 0 };
    const married1: Inputs = { ...inputs, willMarry: true, numChildren: 1 };
    const married2: Inputs = { ...inputs, willMarry: true, numChildren: 2 };
    return {
      current: result,
      single: calculate(single),
      married1: calculate(married1),
      married2: calculate(married2),
    };
  }, [inputs, result]);

  const shown = cases[caseKey];
  const total = shown.total;
  const summary = `${formatYen(total, lang)} / ${t(lang, "monthly")}${formatYen(
    shown.requiredMonthlyIncome,
    lang,
  )}`;

  const captureRef = useRef<HTMLDivElement>(null);

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <button onClick={onEdit} className="btn btn-ghost text-xs">
          ← {t(lang, "back")}
        </button>
        <button onClick={onRestart} className="btn btn-ghost text-xs">
          ↻ {t(lang, "restart")}
        </button>
      </div>

      <div ref={captureRef} className="space-y-5">
        {/* Hero total */}
        <div className="card p-7 md:p-10 text-center">
          <div className="text-xs text-subtle tracking-widest uppercase">
            {t(lang, "resultTitle")}
          </div>
          <div className="text-4xl md:text-6xl font-bold mt-3 text-ink num leading-tight">
            {formatYen(total, lang)}
          </div>
          <div className="mt-3 text-sm text-subtle">
            {inputs.currentAge}
            {t(lang, "yearsOld")} → {inputs.lifeExpectancy}
            {t(lang, "yearsOld")}（
            {shown.workingYears}
            {t(lang, "years")}
            {t(lang, "workingYears")}）
          </div>
        </div>

        {/* Required income */}
        <div className="card p-6 md:p-7">
          <div className="text-sm font-medium text-ink">
            {t(lang, "requiredIncome")}
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line p-4">
              <div className="text-xs text-subtle">
                {t(lang, "yourRequired")}
              </div>
              <div className="text-2xl font-semibold text-ink num mt-1">
                {formatYen(shown.requiredAnnualIncome, lang)}
              </div>
              <div className="text-[11px] text-subtle num mt-0.5">
                {t(lang, "monthly")} {formatYen(shown.requiredMonthlyIncome, lang)}
              </div>
            </div>
            {inputs.willMarry && inputs.dualIncome && (
              <div className="rounded-xl border border-ink bg-gray-50 p-4">
                <div className="text-xs text-subtle">
                  {t(lang, "householdRequired")}
                </div>
                <div className="text-2xl font-semibold text-ink num mt-1">
                  {formatYen(shown.householdAnnualIncome, lang)}
                </div>
                <div className="text-[11px] text-subtle num mt-0.5">
                  {t(lang, "monthly")} {formatYen(shown.householdMonthlyIncome, lang)}
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 text-xs text-subtle">
            {t(lang, "pensionNote")}
            {inputs.willMarry && inputs.dualIncome && (
              <>
                <br />
                {t(lang, "householdNote")}
              </>
            )}
          </div>
        </div>

        {/* Case compare */}
        <div className="card p-6 md:p-7">
          <div className="text-sm font-medium text-ink mb-3">
            {t(lang, "caseCompare")}
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "current", label: lang === "ja" ? "あなた" : "You" },
                { key: "single", label: t(lang, "caseSingle") },
                { key: "married1", label: t(lang, "caseMarried") },
                { key: "married2", label: t(lang, "caseFamily") },
              ] as { key: CaseKey; label: string }[]
            ).map((c) => (
              <button
                key={c.key}
                onClick={() => setCaseKey(c.key)}
                className={`px-4 py-2 rounded-full text-sm border transition ${
                  caseKey === c.key
                    ? "bg-ink text-white border-ink"
                    : "bg-white text-ink border-line hover:border-ink"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
            {(
              [
                { key: "current", label: lang === "ja" ? "あなた" : "You" },
                { key: "single", label: t(lang, "caseSingle") },
                { key: "married1", label: t(lang, "caseMarried") },
                { key: "married2", label: t(lang, "caseFamily") },
              ] as { key: CaseKey; label: string }[]
            ).map((c) => {
              const v = cases[c.key].total;
              return (
                <div
                  key={c.key}
                  className={`rounded-xl p-3 border ${
                    caseKey === c.key
                      ? "border-ink bg-gray-50"
                      : "border-line bg-white"
                  }`}
                >
                  <div className="text-[11px] text-subtle">{c.label}</div>
                  <div className="text-sm font-semibold num mt-1 text-ink">
                    {formatYen(v, lang)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Breakdown */}
        <div className="card p-6 md:p-7">
          <div className="text-sm font-medium text-ink mb-4">
            {t(lang, "breakdown")}
          </div>
          <BreakdownList result={shown} lang={lang} />
        </div>

        {/* Age chart */}
        <div className="card p-6 md:p-7">
          <div className="text-sm font-medium text-ink mb-3">
            {t(lang, "ageChart")}
          </div>
          <LifeChart series={shown.series} lang={lang} />
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between flex-wrap gap-3">
        <ShareBar lang={lang} summary={summary} targetRef={captureRef} />
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-subtle">{label}</div>
      <div className="text-2xl font-semibold text-ink num mt-1">{value}</div>
    </div>
  );
}

function BreakdownList({ result, lang }: { result: Result; lang: Lang }) {
  const max = Math.max(...result.breakdown.map((b) => b.amount), 1);
  return (
    <ul className="space-y-3">
      {result.breakdown.map((item) => {
        const pct = (item.amount / result.total) * 100;
        const width = (item.amount / max) * 100;
        return (
          <li key={item.key}>
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ background: categoryColor[item.key] }}
                />
                <span className="text-sm text-ink font-medium truncate">
                  {t(lang, `cat_${item.key}`)}
                </span>
              </div>
              <div className="text-sm text-ink num font-semibold flex-shrink-0">
                {formatYen(item.amount, lang)}
                <span className="text-subtle text-xs font-normal ml-2">
                  {pct.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-line overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${width}%`,
                  background: categoryColor[item.key],
                }}
              />
            </div>
            {(item.note || item.source) && (
              <div className="mt-1.5 text-[11px] text-subtle leading-snug">
                {item.note}
                {item.source && (
                  <span className="block mt-0.5 opacity-75">
                    {t(lang, "sourceLabel")}: {item.source}
                  </span>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
