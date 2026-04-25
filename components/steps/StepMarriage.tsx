"use client";

import type { Inputs, Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import {
  AVG_INCOME_BY_GENDER_AGE,
  AVG_INCOME_OVERALL,
} from "@/lib/defaults";
import { Field, MoneyInput, NumberRow, Segmented, Tip, Toggle } from "./fields";

interface Props {
  lang: Lang;
  inputs: Inputs;
  update: (p: Partial<Inputs>) => void;
}

export default function StepMarriage({ lang, inputs, update }: Props) {
  // パートナーの性別は本人と逆を想定（指定なしの場合は全体平均を表示）
  const partnerGender: "male" | "female" | "overall" =
    inputs.gender === "male"
      ? "female"
      : inputs.gender === "female"
        ? "male"
        : "overall";

  const partnerLabel =
    inputs.gender === "male"
      ? t(lang, "partnerLabelWife")
      : inputs.gender === "female"
        ? t(lang, "partnerLabelHusband")
        : t(lang, "partnerLabel");

  const incomeTable =
    partnerGender === "overall"
      ? AVG_INCOME_OVERALL
      : AVG_INCOME_BY_GENDER_AGE[partnerGender];

  const formatMan = (yen: number) =>
    `約 ${Math.round(yen / 10_000).toLocaleString("ja-JP")} 万円`;

  return (
    <div>
      <Field label={t(lang, "willMarry")}>
        <div className="flex gap-2">
          <Toggle
            value={inputs.willMarry}
            onChange={() => update({ willMarry: true })}
            label={t(lang, "yes")}
          />
          <Toggle
            value={!inputs.willMarry}
            onChange={() => update({ willMarry: false })}
            label={t(lang, "no")}
          />
        </div>
      </Field>
      {inputs.willMarry && (
        <>
          <Field label={t(lang, "marriageAge")}>
            <NumberRow
              value={inputs.marriageAge}
              onChange={(v) => update({ marriageAge: v })}
              min={Math.max(18, inputs.currentAge)}
              max={60}
              suffix={t(lang, "yearsOld")}
            />
          </Field>
          <Field label={t(lang, "weddingStyle")}>
            <Segmented
              value={inputs.weddingStyle}
              onChange={(v) => update({ weddingStyle: v })}
              options={[
                { value: "small", label: t(lang, "small") },
                { value: "standard", label: t(lang, "standard") },
                { value: "grand", label: t(lang, "grand") },
              ]}
            />
          </Field>

          <div className="pt-2 mt-4 border-t border-line">
            <Field label={t(lang, "dualIncome")}>
              <div className="flex gap-2 flex-wrap">
                <Toggle
                  value={inputs.dualIncome}
                  onChange={() => update({ dualIncome: true })}
                  label={t(lang, "dualIncomeYes")}
                />
                <Toggle
                  value={!inputs.dualIncome}
                  onChange={() => update({ dualIncome: false })}
                  label={t(lang, "dualIncomeNo")}
                />
              </div>
            </Field>

            {inputs.dualIncome && (
              <>
                <Tip
                  title={`${partnerLabel}の平均年収（正社員）`}
                  examples={incomeTable.map((row) => ({
                    label: row.age,
                    value: formatMan(row.income),
                  }))}
                  note={`出典：国税庁『民間給与実態統計調査 2023』${
                    partnerGender === "overall"
                      ? "（全体平均）"
                      : partnerGender === "male"
                        ? "（男性平均）"
                        : "（女性平均）"
                  }。正社員で働き続けた場合の目安です。転職・昇進で上振れ、離職・パートで下振れします。`}
                />
                <Field label={`${partnerLabel}の${t(lang, "partnerAnnualIncome")}`}>
                  <MoneyInput
                    value={inputs.partnerAnnualIncome}
                    onChange={(v) => update({ partnerAnnualIncome: v })}
                    min={0}
                    max={20_000_000}
                    step={100_000}
                  />
                </Field>
              </>
            )}

            {!inputs.dualIncome && (
              <Tip
                title="片働きの場合"
                note={`${partnerLabel}の収入は0円として計算します。あなた一人の稼ぎで、生涯すべての費用をまかなう前提になります。`}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
