"use client";

import { useMemo, useState } from "react";
import type { Inputs, Lang } from "@/lib/types";
import { DEFAULT_INPUTS } from "@/lib/defaults";
import { calculate } from "@/lib/calculator";
import { t } from "@/lib/i18n";
import Wizard from "./Wizard";
import Results from "./Results";
import LanguageToggle from "./LanguageToggle";

type Screen = "intro" | "wizard" | "results";

export default function Calculator() {
  const [lang, setLang] = useState<Lang>("ja");
  const [screen, setScreen] = useState<Screen>("intro");
  const [inputs, setInputs] = useState<Inputs>(DEFAULT_INPUTS);

  const result = useMemo(() => calculate(inputs), [inputs]);

  return (
    <main className="mx-auto max-w-3xl px-5 py-8 md:py-14">
      <header className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-ink text-white grid place-items-center font-semibold">¥</div>
          <div>
            <div className="font-semibold text-ink leading-none">{t(lang, "appTitle")}</div>
            <div className="text-xs text-subtle mt-1">{t(lang, "appSubtitle")}</div>
          </div>
        </div>
        <LanguageToggle lang={lang} onChange={setLang} />
      </header>

      {screen === "intro" && (
        <Intro lang={lang} onStart={() => setScreen("wizard")} />
      )}

      {screen === "wizard" && (
        <Wizard
          lang={lang}
          inputs={inputs}
          setInputs={setInputs}
          onDone={() => setScreen("results")}
          onBack={() => setScreen("intro")}
        />
      )}

      {screen === "results" && (
        <Results
          lang={lang}
          inputs={inputs}
          result={result}
          onRestart={() => {
            setInputs(DEFAULT_INPUTS);
            setScreen("intro");
          }}
          onEdit={() => setScreen("wizard")}
        />
      )}

      <footer className="mt-16 pt-6 border-t border-line text-center text-xs text-subtle">
        <div>{t(lang, "basedOn")} · {t(lang, "privacy")}</div>
      </footer>
    </main>
  );
}

function Intro({ lang, onStart }: { lang: Lang; onStart: () => void }) {
  return (
    <section className="text-center py-8 md:py-16">
      <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-ink leading-tight">
        {t(lang, "introHero")}
      </h1>
      <p className="mt-5 text-subtle max-w-xl mx-auto leading-relaxed">
        {t(lang, "introLead")}
      </p>
      <div className="mt-10 flex items-center justify-center gap-3">
        <button onClick={onStart} className="btn btn-primary px-8 py-3 text-base">
          {t(lang, "start")} →
        </button>
      </div>
      <div className="mt-12 grid grid-cols-3 gap-3 max-w-md mx-auto text-xs text-subtle">
        <div className="card p-3">
          <div className="text-lg">💍</div>
          <div className="mt-1">{t(lang, "cat_wedding")}</div>
        </div>
        <div className="card p-3">
          <div className="text-lg">🏠</div>
          <div className="mt-1">{t(lang, "cat_housing")}</div>
        </div>
        <div className="card p-3">
          <div className="text-lg">👴</div>
          <div className="mt-1">{t(lang, "cat_retirement")}</div>
        </div>
      </div>
    </section>
  );
}
