"use client";

import type { Inputs, Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { Field, MoneyInput, Tip } from "./fields";

interface Props {
  lang: Lang;
  inputs: Inputs;
  update: (p: Partial<Inputs>) => void;
}

export default function StepRetirement({ lang, inputs, update }: Props) {
  return (
    <div>
      <Tip
        title="老後にいくら必要？（夫婦の場合）"
        examples={[
          { label: "質素な暮らし（最低限）", value: "月 18〜22万円" },
          { label: "標準的な暮らし（平均）", value: "月 約 27.8万円" },
          { label: "ゆとりある暮らし（旅行・趣味込み）", value: "月 約 37.9万円" },
        ]}
        note="出典：総務省『家計調査（高齢無職世帯）』、生命保険文化センター『生活保障に関する調査』。65歳〜90歳まで25年間で、標準でも約8,300万円、ゆとりだと約1.1億円が必要になります。"
      />

      <Field label={t(lang, "monthlyLivingRetirement")}>
        <MoneyInput
          value={inputs.monthlyLivingRetirement}
          onChange={(v) => update({ monthlyLivingRetirement: v })}
          min={100_000}
          max={700_000}
          step={5_000}
        />
      </Field>

      <Tip
        title="年金はいくらもらえる？（月額・現役時代の働き方による）"
        examples={[
          { label: "国民年金のみ（自営業・フリーランス）", value: "月 約 6.6万円" },
          { label: "厚生年金 + 国民年金（会社員・平均）", value: "月 約 14.5万円" },
          { label: "夫婦で会社員（共働き）", value: "月 約 22〜28万円" },
        ]}
        note="出典：厚生労働省『年金制度基礎調査』。会社員として長く勤めるほど厚生年金が増えます。年金で足りない分は、自分で貯蓄や投資で準備が必要です。"
      />

      <Field label={t(lang, "pensionMonthly")}>
        <MoneyInput
          value={inputs.pensionMonthly}
          onChange={(v) => update({ pensionMonthly: v })}
          min={0}
          max={400_000}
          step={5_000}
        />
      </Field>
    </div>
  );
}
