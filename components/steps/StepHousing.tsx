"use client";

import type { Inputs, Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { Field, MoneyInput, NumberRow, Segmented, Tip } from "./fields";

interface Props {
  lang: Lang;
  inputs: Inputs;
  update: (p: Partial<Inputs>) => void;
}

export default function StepHousing({ lang, inputs, update }: Props) {
  return (
    <div>
      <Tip
        title="住まいは人生で一番お金がかかる項目です"
        note="家賃や物件価格は『地域 × 部屋の広さ』でおおよそ決まります。下の例を参考に、自分のなりたい暮らし方をイメージしてみてください。"
      />

      <Field label={t(lang, "housing")}>
        <Segmented
          value={inputs.housing}
          onChange={(v) => update({ housing: v })}
          options={[
            { value: "buy", label: t(lang, "buy") },
            { value: "rent", label: t(lang, "rent") },
            { value: "none", label: t(lang, "none") },
          ]}
        />
      </Field>

      {inputs.housing === "buy" && (
        <>
          <Tip
            title="マイホーム購入の目安（物件価格）"
            examples={[
              { label: "地方の戸建て（4LDK・80㎡）", value: "2,500〜3,500万円" },
              { label: "郊外マンション（3LDK・70㎡）", value: "3,500〜5,000万円" },
              { label: "都心マンション（2〜3LDK・60㎡）", value: "6,000万〜1億円" },
            ]}
            note="出典：住宅金融支援機構『フラット35利用者調査 2023』。住宅ローンを組むなら、年収の5〜7倍が一般的な目安。"
          />
          <Field label={t(lang, "housingBuyAge")}>
            <NumberRow
              value={inputs.housingBuyAge}
              onChange={(v) => update({ housingBuyAge: v })}
              min={Math.max(20, inputs.currentAge)}
              max={65}
              suffix={t(lang, "yearsOld")}
            />
          </Field>
          <Field label={t(lang, "housingBudget")}>
            <MoneyInput
              value={inputs.housingBudget}
              onChange={(v) => update({ housingBudget: v })}
              min={10_000_000}
              max={150_000_000}
              step={500_000}
            />
          </Field>

          <Tip
            title="購入するまでの賃貸（家賃）の目安"
            examples={[
              { label: "地方の1K（学生・新社会人）", value: "月 4〜6万円" },
              { label: "郊外の1LDK（社会人ひとり）", value: "月 7〜10万円" },
              { label: "都心の1K〜1LDK", value: "月 10〜14万円" },
            ]}
          />
          <Field label={t(lang, "rentMonthly") + "（購入前）"}>
            <MoneyInput
              value={inputs.rentMonthly}
              onChange={(v) => update({ rentMonthly: v })}
              min={30_000}
              max={300_000}
              step={5_000}
            />
          </Field>
        </>
      )}

      {inputs.housing === "rent" && (
        <>
          <Tip
            title="ずっと賃貸の家賃目安"
            examples={[
              { label: "1人暮らし 1K・地方/郊外", value: "月 5〜8万円" },
              { label: "夫婦 1〜2LDK・都市近郊", value: "月 10〜15万円" },
              { label: "ファミリー 3LDK・都心近く", value: "月 18〜25万円" },
            ]}
            note="家賃は『手取りの3割以内』が無理のない目安と言われます。生涯ずっと賃貸の場合、家賃 × 12ヶ月 × 残りの寿命 が住居費になります。"
          />
          <Field label={t(lang, "rentMonthly")}>
            <MoneyInput
              value={inputs.rentMonthly}
              onChange={(v) => update({ rentMonthly: v })}
              min={30_000}
              max={500_000}
              step={5_000}
            />
          </Field>
        </>
      )}

      {inputs.housing === "none" && (
        <Tip
          title="実家・社宅の場合"
          note="住居費はほぼゼロで計算しますが、実家を出る予定があるなら『ずっと賃貸』を選ぶのがおすすめです。"
        />
      )}
    </div>
  );
}
