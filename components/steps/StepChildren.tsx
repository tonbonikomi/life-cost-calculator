"use client";

import type { Inputs, Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { Field, NumberRow, Segmented } from "./fields";

interface Props {
  lang: Lang;
  inputs: Inputs;
  update: (p: Partial<Inputs>) => void;
}

export default function StepChildren({ lang, inputs, update }: Props) {
  return (
    <div>
      <Field label={t(lang, "numChildren")}>
        <NumberRow
          value={inputs.numChildren}
          onChange={(v) => update({ numChildren: v })}
          min={0}
          max={5}
          suffix={t(lang, "people")}
        />
      </Field>
      {inputs.numChildren > 0 && (
        <>
          <Field label={t(lang, "childFirstAge")}>
            <NumberRow
              value={inputs.childFirstAge}
              onChange={(v) => update({ childFirstAge: v })}
              min={Math.max(18, inputs.currentAge)}
              max={50}
              suffix={t(lang, "yearsOld")}
            />
          </Field>
          <Field label={t(lang, "educationPath")}>
            <Segmented
              value={inputs.educationPath}
              onChange={(v) => update({ educationPath: v })}
              options={[
                { value: "public", label: t(lang, "public") },
                { value: "mixed", label: t(lang, "mixed") },
                { value: "private", label: t(lang, "private") },
              ]}
            />
          </Field>
        </>
      )}
    </div>
  );
}
