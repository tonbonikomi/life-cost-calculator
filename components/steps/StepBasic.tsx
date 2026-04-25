"use client";

import type { Inputs, Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { Field, NumberRow, Segmented } from "./fields";

interface Props {
  lang: Lang;
  inputs: Inputs;
  update: (p: Partial<Inputs>) => void;
}

export default function StepBasic({ lang, inputs, update }: Props) {
  return (
    <div>
      <Field label={t(lang, "gender")}>
        <Segmented
          value={inputs.gender}
          onChange={(v) => update({ gender: v })}
          options={[
            { value: "male", label: t(lang, "genderMale") },
            { value: "female", label: t(lang, "genderFemale") },
            { value: "other", label: t(lang, "genderOther") },
          ]}
        />
      </Field>
      <Field label={t(lang, "currentAge")}>
        <NumberRow
          value={inputs.currentAge}
          onChange={(v) => update({ currentAge: v })}
          min={15}
          max={70}
          suffix={t(lang, "yearsOld")}
        />
      </Field>
      <Field label={t(lang, "retirementAge")}>
        <NumberRow
          value={inputs.retirementAge}
          onChange={(v) => update({ retirementAge: v })}
          min={40}
          max={80}
          suffix={t(lang, "yearsOld")}
        />
      </Field>
      <Field label={t(lang, "lifeExpectancy")}>
        <NumberRow
          value={inputs.lifeExpectancy}
          onChange={(v) => update({ lifeExpectancy: v })}
          min={70}
          max={110}
          suffix={t(lang, "yearsOld")}
        />
      </Field>
      <Field label={t(lang, "lifestyle")}>
        <Segmented
          value={inputs.lifestyle}
          onChange={(v) => update({ lifestyle: v })}
          options={[
            { value: "frugal", label: t(lang, "frugal") },
            { value: "standard", label: t(lang, "standard") },
            { value: "rich", label: t(lang, "rich") },
          ]}
        />
      </Field>
    </div>
  );
}
