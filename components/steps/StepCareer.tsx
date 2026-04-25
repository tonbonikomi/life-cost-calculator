"use client";

import type { Inputs, Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { Field, MoneyInput, Tip, Toggle } from "./fields";

interface Props {
  lang: Lang;
  inputs: Inputs;
  update: (p: Partial<Inputs>) => void;
}

export default function StepCareer({ lang, inputs, update }: Props) {
  return (
    <div>
      <Tip
        title="進学・キャリアにかかるお金"
        note="留学・大学院・転職や起業は、若いうちに考えるほど選択肢が広がります。やる予定がなくても、どのくらいかかるのか目安を知っておくと判断しやすくなります。"
      />

      <Field label={t(lang, "studyAbroad")}>
        <Toggle
          value={inputs.studyAbroad}
          onChange={(v) => update({ studyAbroad: v })}
          label={inputs.studyAbroad ? t(lang, "yes") : t(lang, "no")}
        />
      </Field>
      {inputs.studyAbroad && (
        <>
          <Tip
            title="留学費用の目安（学費＋生活費＋渡航）"
            examples={[
              { label: "短期語学留学（1〜3ヶ月）", value: "30〜80万円" },
              { label: "1年語学留学・交換留学", value: "200〜400万円" },
              { label: "MBA・大学院 海外2年", value: "1,000〜2,000万円" },
            ]}
            note="出典：JASSO『海外留学支援制度』、各種留学エージェント調査。国・期間・大学のランクで大きく変動します。"
          />
          <Field label={t(lang, "studyAbroadCost")}>
            <MoneyInput
              value={inputs.studyAbroadCost}
              onChange={(v) => update({ studyAbroadCost: v })}
              min={500_000}
              max={20_000_000}
              step={100_000}
            />
          </Field>
        </>
      )}

      <Field label={t(lang, "gradSchool")}>
        <Toggle
          value={inputs.gradSchool}
          onChange={(v) => update({ gradSchool: v })}
          label={inputs.gradSchool ? t(lang, "yes") : t(lang, "no")}
        />
      </Field>
      {inputs.gradSchool && (
        <>
          <Tip
            title="大学院進学の目安（修士2年・学費のみ）"
            examples={[
              { label: "国立大学院（修士2年）", value: "約 135万円" },
              { label: "私立文系（修士2年）", value: "約 180〜230万円" },
              { label: "私立理系・MBA国内（2年）", value: "約 250〜400万円" },
            ]}
            note="生活費を含めると＋年100〜150万円程度。出典：文部科学省『私立大学等の授業料等の調査』。"
          />
          <Field label={t(lang, "gradSchoolCost")}>
            <MoneyInput
              value={inputs.gradSchoolCost}
              onChange={(v) => update({ gradSchoolCost: v })}
              min={500_000}
              max={10_000_000}
              step={100_000}
            />
          </Field>
        </>
      )}

      <Field label={t(lang, "careerChange")}>
        <Toggle
          value={inputs.careerChange}
          onChange={(v) => update({ careerChange: v })}
          label={inputs.careerChange ? t(lang, "yes") : t(lang, "no")}
        />
      </Field>
      {inputs.careerChange && (
        <>
          <Tip
            title="転職・起業の資金目安"
            examples={[
              { label: "転職時の生活防衛資金（半年分）", value: "150〜300万円" },
              { label: "個人事業・フリーランス開業", value: "50〜200万円" },
              { label: "法人設立 + 事業立ち上げ（平均）", value: "約 1,000万円" },
            ]}
            note="出典：日本政策金融公庫『新規開業実態調査 2023』。リスクを取るほど、最初の準備資金が必要になります。"
          />
          <Field label={t(lang, "careerChangeCost")}>
            <MoneyInput
              value={inputs.careerChangeCost}
              onChange={(v) => update({ careerChangeCost: v })}
              min={500_000}
              max={30_000_000}
              step={100_000}
            />
          </Field>
        </>
      )}
    </div>
  );
}
