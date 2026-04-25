"use client";

import { useState } from "react";
import type { Inputs, Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import StepBasic from "./steps/StepBasic";
import StepMarriage from "./steps/StepMarriage";
import StepChildren from "./steps/StepChildren";
import StepHousing from "./steps/StepHousing";
import StepCareer from "./steps/StepCareer";
import StepRetirement from "./steps/StepRetirement";
import StepOther from "./steps/StepOther";

interface Props {
  lang: Lang;
  inputs: Inputs;
  setInputs: (fn: (prev: Inputs) => Inputs) => void;
  onDone: () => void;
  onBack: () => void;
}

export default function Wizard({ lang, inputs, setInputs, onDone, onBack }: Props) {
  const steps = [
    { key: "basic", label: t(lang, "stepBasic"), Comp: StepBasic },
    { key: "marriage", label: t(lang, "stepMarriage"), Comp: StepMarriage },
    { key: "children", label: t(lang, "stepChildren"), Comp: StepChildren },
    { key: "housing", label: t(lang, "stepHousing"), Comp: StepHousing },
    { key: "career", label: t(lang, "stepCareer"), Comp: StepCareer },
    { key: "retirement", label: t(lang, "stepRetirement"), Comp: StepRetirement },
    { key: "other", label: t(lang, "stepOther"), Comp: StepOther },
  ];

  const [i, setI] = useState(0);
  const Step = steps[i].Comp;
  const isLast = i === steps.length - 1;

  const update = (patch: Partial<Inputs>) =>
    setInputs((prev) => ({ ...prev, ...patch }));

  return (
    <section>
      <Progress current={i + 1} total={steps.length} label={steps[i].label} lang={lang} />

      <div className="card p-6 md:p-8 mt-4">
        <h2 className="text-xl font-semibold text-ink mb-6">{steps[i].label}</h2>
        <Step lang={lang} inputs={inputs} update={update} />
      </div>

      <div className="flex items-center justify-between mt-5">
        <button
          onClick={() => (i === 0 ? onBack() : setI(i - 1))}
          className="btn btn-ghost"
        >
          ← {t(lang, "back")}
        </button>
        {isLast ? (
          <button onClick={onDone} className="btn btn-primary">
            {t(lang, "seeResults")} →
          </button>
        ) : (
          <button onClick={() => setI(i + 1)} className="btn btn-primary">
            {t(lang, "next")} →
          </button>
        )}
      </div>
    </section>
  );
}

function Progress({
  current,
  total,
  label,
  lang,
}: {
  current: number;
  total: number;
  label: string;
  lang: Lang;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs text-subtle mb-2">
        <span>
          {t(lang, "step")} {current} {t(lang, "of")} {total} · {label}
        </span>
        <span className="num">{Math.round((current / total) * 100)}%</span>
      </div>
      <div className="h-1 rounded-full bg-line overflow-hidden">
        <div
          className="h-full bg-ink transition-all"
          style={{ width: `${(current / total) * 100}%` }}
        />
      </div>
    </div>
  );
}
