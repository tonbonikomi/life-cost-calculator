"use client";

import type { Inputs, Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { Field, MoneyInput, NumberRow, Segmented, Tip, Toggle } from "./fields";

interface Props {
  lang: Lang;
  inputs: Inputs;
  update: (p: Partial<Inputs>) => void;
}

export default function StepOther({ lang, inputs, update }: Props) {
  return (
    <div>
      <Field label={t(lang, "carOwn")}>
        <Toggle
          value={inputs.carOwn}
          onChange={(v) => update({ carOwn: v })}
          label={inputs.carOwn ? t(lang, "yes") : t(lang, "no")}
        />
      </Field>
      {inputs.carOwn && (
        <>
          <Tip
            title="車1台あたりの価格目安（新車）"
            examples={[
              { label: "軽自動車（N-BOX, タントなど）", value: "150〜200万円" },
              { label: "コンパクトカー（フィット, ヤリスなど）", value: "200〜300万円" },
              { label: "ミニバン・SUV（セレナ, RAV4など）", value: "350〜500万円" },
            ]}
            note="維持費（ガソリン・保険・税金・車検・駐車場）として、別途 年間 約30〜50万円かかります。"
          />
          <Field label={t(lang, "carPriceEach")}>
            <MoneyInput
              value={inputs.carPriceEach}
              onChange={(v) => update({ carPriceEach: v })}
              min={500_000}
              max={20_000_000}
              step={100_000}
            />
          </Field>

          <Tip
            title="車の買い替えサイクル目安"
            examples={[
              { label: "短め（最新モデルが好き）", value: "5〜7年ごと" },
              { label: "標準（日本の平均保有年数）", value: "約 9年ごと" },
              { label: "長め（壊れるまで乗る派）", value: "13〜15年ごと" },
            ]}
            note="出典：日本自動車工業会『自動車保有・使用実態』。長く乗るほど生涯コストは抑えられます。"
          />
          <Field label={t(lang, "carReplaceYears")}>
            <NumberRow
              value={inputs.carReplaceYears}
              onChange={(v) => update({ carReplaceYears: v })}
              min={3}
              max={20}
              suffix={t(lang, "years")}
            />
          </Field>
        </>
      )}

      <Tip
        title="年間の旅行費の目安"
        examples={[
          { label: "国内旅行 年1〜2回（控えめ）", value: "年 5〜15万円" },
          { label: "国内月1 + 海外年1（標準）", value: "年 30〜60万円" },
          { label: "海外旅行 年2回以上（贅沢）", value: "年 80〜150万円" },
        ]}
        note="海外旅行は1回あたり 1人20〜40万円が目安（中距離・1週間）。新婚旅行や記念日の特別な旅行は別途見込んでおくと安心。"
      />
      <Field label={t(lang, "travelAnnual")}>
        <MoneyInput
          value={inputs.travelAnnual}
          onChange={(v) => update({ travelAnnual: v })}
          min={0}
          max={3_000_000}
          step={10_000}
        />
      </Field>

      <Tip
        title="年間の趣味費の目安"
        examples={[
          { label: "ライト（読書・ゲーム・配信視聴）", value: "年 5〜15万円" },
          { label: "標準（ジム・カメラ・推し活など）", value: "年 20〜40万円" },
          { label: "ハイエンド（ゴルフ・車・コレクション）", value: "年 50〜100万円〜" },
        ]}
        note="趣味は『生きがい』にもつながる支出。我慢しすぎず、無理ない範囲で予算を確保するのがコツ。"
      />
      <Field label={t(lang, "hobbyAnnual")}>
        <MoneyInput
          value={inputs.hobbyAnnual}
          onChange={(v) => update({ hobbyAnnual: v })}
          min={0}
          max={3_000_000}
          step={10_000}
        />
      </Field>

      <Tip
        title="ペットの生涯コスト目安"
        examples={[
          { label: "猫（寿命 約15年）", value: "約 220万円（年16万 × 15年）" },
          { label: "小型犬（寿命 約14年）", value: "約 370万円（年25万 × 14年＋初期）" },
          { label: "中〜大型犬（寿命 約12年）", value: "約 500万円（年35万 × 12年＋初期）" },
        ]}
        note="出典：アニコム『ペットにかける年間支出調査』。フード・医療・ペット保険・トリミングなど、想像以上にお金がかかります。"
      />
      <Field label={t(lang, "pet")}>
        <Segmented
          value={inputs.pet}
          onChange={(v) => update({ pet: v })}
          options={[
            { value: "none", label: t(lang, "petNone") },
            { value: "cat", label: t(lang, "petCat") },
            { value: "dog", label: t(lang, "petDog") },
          ]}
        />
      </Field>
    </div>
  );
}
