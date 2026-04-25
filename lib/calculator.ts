import type {
  BreakdownItem,
  CategoryKey,
  Inputs,
  Result,
  YearPoint,
} from "./types";
import {
  CHILDBIRTH_COST_PER_CHILD,
  EDUCATION_COST_PER_CHILD,
  LIFESTYLE_MULTIPLIER,
  LIVING_BASE_MONTHLY,
  PET_LIFETIME,
  SOURCES,
  WEDDING_COSTS,
} from "./defaults";

const yen = (n: number) => Math.round(n);

function livingMonthlyAtAge(input: Inputs, age: number): number {
  const m = LIFESTYLE_MULTIPLIER[input.lifestyle];
  const married =
    input.willMarry && age >= input.marriageAge && age < input.retirementAge;
  const hasChildAtHome =
    input.numChildren > 0 &&
    age >= input.childFirstAge &&
    age < input.childFirstAge + 22;

  let base: number = LIVING_BASE_MONTHLY.single;
  if (married) base = LIVING_BASE_MONTHLY.couple;
  if (hasChildAtHome) base = LIVING_BASE_MONTHLY.withChild;

  return base * m;
}

function rentMonthlyAtAge(input: Inputs, age: number): number {
  if (input.housing === "rent") return input.rentMonthly;
  if (input.housing === "buy" && age < input.housingBuyAge)
    return input.rentMonthly;
  return 0;
}

function educationAnnualAtAge(input: Inputs, age: number): number {
  if (input.numChildren <= 0) return 0;
  const total = EDUCATION_COST_PER_CHILD[input.educationPath];
  // 子ども1人あたり 22 年間で均等配分（近似）× 子どもの人数
  const per = total / 22;
  // 各子どもを 2 歳ずつずらして出産すると仮定
  let annual = 0;
  for (let i = 0; i < input.numChildren; i++) {
    const start = input.childFirstAge + i * 2;
    if (age >= start && age < start + 22) annual += per;
  }
  return annual;
}

export function calculate(input: Inputs): Result {
  const series: YearPoint[] = [];
  let totalLiving = 0;
  let totalHousingRent = 0;
  let totalEducation = 0;
  let totalRetirement = 0;
  let totalTravel = 0;
  let totalHobby = 0;
  let totalCar = 0;

  const endAge = Math.max(input.lifeExpectancy, input.currentAge + 1);

  for (let age = input.currentAge; age < endAge; age++) {
    const livingMonthly = livingMonthlyAtAge(input, age);
    const rent = rentMonthlyAtAge(input, age);
    const education = educationAnnualAtAge(input, age);

    // 退職後は生活費を retirement 目安へ置換（年金を差し引く前の「支出」）
    let livingAnnual = livingMonthly * 12;
    let retirementAnnual = 0;
    if (age >= input.retirementAge) {
      const rm = input.monthlyLivingRetirement;
      livingAnnual = 0;
      retirementAnnual = rm * 12;
    }

    const rentAnnual = rent * 12;
    const travelAnnual = input.travelAnnual;
    const hobbyAnnual = input.hobbyAnnual;

    let carAnnual = 0;
    if (input.carOwn) {
      carAnnual = input.carPriceEach / Math.max(1, input.carReplaceYears);
      // 維持費（ガソリン・保険・税・車検）年 約 40 万円
      carAnnual += 400_000;
    }

    const annual =
      livingAnnual +
      retirementAnnual +
      rentAnnual +
      education +
      travelAnnual +
      hobbyAnnual +
      carAnnual;

    series.push({ age, annual });

    totalLiving += livingAnnual;
    totalRetirement += retirementAnnual;
    totalHousingRent += rentAnnual;
    totalEducation += education;
    totalTravel += travelAnnual;
    totalHobby += hobbyAnnual;
    totalCar += carAnnual;
  }

  // --- one-off costs ---
  const items: BreakdownItem[] = [];

  items.push({
    key: "living",
    amount: yen(totalLiving),
    note: "現役期間の生活費合計（家賃除く）",
    source: SOURCES.living,
  });

  if (input.willMarry) {
    items.push({
      key: "wedding",
      amount: yen(WEDDING_COSTS[input.weddingStyle]),
      note: `結婚式（${input.weddingStyle}）`,
      source: SOURCES.wedding,
    });
  }

  if (input.numChildren > 0) {
    items.push({
      key: "childbirth",
      amount: yen(CHILDBIRTH_COST_PER_CHILD * input.numChildren),
      note: `${input.numChildren}人 × 出産費用`,
      source: SOURCES.childbirth,
    });
    items.push({
      key: "education",
      amount: yen(totalEducation),
      note: `${input.numChildren}人 × 教育費（${input.educationPath}）`,
      source: SOURCES.education,
    });
  }

  // housing
  let housingAmount = 0;
  let housingNote = "";
  let housingSource: string | undefined;
  if (input.housing === "buy") {
    housingAmount = input.housingBudget + yen(totalHousingRent);
    housingNote = "購入費 + 購入前家賃";
    housingSource = SOURCES.housingBuy;
  } else if (input.housing === "rent") {
    housingAmount = yen(totalHousingRent);
    housingNote = `月${Math.round(input.rentMonthly / 10_000)}万円 × 生涯`;
    housingSource = SOURCES.housingRent;
  } else {
    housingAmount = 0;
    housingNote = "実家・社宅想定";
  }
  items.push({
    key: "housing",
    amount: housingAmount,
    note: housingNote,
    source: housingSource,
  });

  items.push({
    key: "retirement",
    amount: yen(totalRetirement),
    note: `退職後(${input.retirementAge}歳〜) 月${Math.round(
      input.monthlyLivingRetirement / 10_000,
    )}万円`,
    source: SOURCES.retirement,
  });

  if (input.carOwn) {
    items.push({
      key: "car",
      amount: yen(totalCar),
      note: `${Math.round(input.carPriceEach / 10_000)}万円 × ${input.carReplaceYears}年ごと + 維持費`,
      source: SOURCES.car,
    });
  }

  items.push({
    key: "travel",
    amount: yen(totalTravel),
    note: `年${Math.round(input.travelAnnual / 10_000)}万円 × 生涯`,
  });

  items.push({
    key: "hobby",
    amount: yen(totalHobby),
    note: `年${Math.round(input.hobbyAnnual / 10_000)}万円 × 生涯`,
  });

  if (input.studyAbroad) {
    items.push({
      key: "studyAbroad",
      amount: input.studyAbroadCost,
      note: "留学費用（渡航・学費・生活費）",
      source: SOURCES.studyAbroad,
    });
  }
  if (input.gradSchool) {
    items.push({
      key: "gradSchool",
      amount: input.gradSchoolCost,
      note: "大学院進学（学費＋生活費）",
      source: SOURCES.gradSchool,
    });
  }
  if (input.careerChange) {
    items.push({
      key: "careerChange",
      amount: input.careerChangeCost,
      note: "転職・起業資金",
      source: SOURCES.careerChange,
    });
  }
  if (input.pet !== "none") {
    items.push({
      key: "pet",
      amount: PET_LIFETIME[input.pet],
      note: input.pet === "dog" ? "犬 生涯コスト" : "猫 生涯コスト",
      source: SOURCES.pet,
    });
  }

  // One-off items が年齢グラフに反映されるよう加算
  const addOneOff = (atAge: number, amount: number) => {
    const idx = series.findIndex((p) => p.age === atAge);
    if (idx >= 0) series[idx].annual += amount;
  };
  if (input.willMarry) addOneOff(input.marriageAge, WEDDING_COSTS[input.weddingStyle]);
  if (input.numChildren > 0) {
    for (let i = 0; i < input.numChildren; i++) {
      addOneOff(input.childFirstAge + i * 2, CHILDBIRTH_COST_PER_CHILD);
    }
  }
  if (input.housing === "buy") addOneOff(input.housingBuyAge, input.housingBudget);
  if (input.studyAbroad) addOneOff(Math.max(input.currentAge, 22), input.studyAbroadCost);
  if (input.gradSchool) addOneOff(Math.max(input.currentAge, 22), input.gradSchoolCost);
  if (input.careerChange) addOneOff(Math.max(input.currentAge + 5, 30), input.careerChangeCost);
  if (input.pet !== "none") {
    // 生涯コストを 15 年に均等按分
    const per = PET_LIFETIME[input.pet] / 15;
    const start = Math.max(input.currentAge, 25);
    for (let i = 0; i < 15; i++) addOneOff(start + i, per);
  }

  const total = items.reduce((s, it) => s + it.amount, 0);
  const workingYears = Math.max(1, input.retirementAge - input.currentAge);

  // 退職後の年金受給で補填される分を控除
  const pensionCover =
    input.pensionMonthly * 12 *
    Math.max(0, input.lifeExpectancy - input.retirementAge);

  // 共働きの場合、結婚期間中のパートナーの生涯収入合計を控除
  let partnerContribution = 0;
  if (input.willMarry && input.dualIncome) {
    const marriageWorkingYears = Math.max(
      0,
      input.retirementAge - Math.max(input.currentAge, input.marriageAge),
    );
    partnerContribution = input.partnerAnnualIncome * marriageWorkingYears;
  }

  const netNeed = Math.max(0, total - pensionCover - partnerContribution);
  const requiredAnnualIncome = netNeed / workingYears;
  const requiredMonthlyIncome = requiredAnnualIncome / 12;

  // 世帯合計必要年収（共働きなら＋パートナー年収）
  const partnerAnnual =
    input.willMarry && input.dualIncome ? input.partnerAnnualIncome : 0;
  const householdAnnualIncome = requiredAnnualIncome + partnerAnnual;
  const householdMonthlyIncome = householdAnnualIncome / 12;

  // 並び替え: 大きい順
  items.sort((a, b) => b.amount - a.amount);

  return {
    total,
    breakdown: items,
    series,
    workingYears,
    requiredAnnualIncome,
    requiredMonthlyIncome,
    householdAnnualIncome,
    householdMonthlyIncome,
    partnerContribution,
    lifeExpectancy: input.lifeExpectancy,
    currentAge: input.currentAge,
  };
}

export const categoryColor: Record<CategoryKey, string> = {
  living: "#0f172a",
  wedding: "#ef4444",
  childbirth: "#f59e0b",
  education: "#10b981",
  housing: "#3b82f6",
  retirement: "#6366f1",
  car: "#64748b",
  travel: "#14b8a6",
  hobby: "#a855f7",
  studyAbroad: "#06b6d4",
  gradSchool: "#8b5cf6",
  careerChange: "#f43f5e",
  pet: "#f97316",
};

export function formatYen(n: number, lang: "ja" | "en" = "ja"): string {
  if (lang === "en") {
    return "¥" + Math.round(n).toLocaleString("en-US");
  }
  // 1億円以上は「○億△,△△△万円」
  if (n >= 100_000_000) {
    const oku = Math.floor(n / 100_000_000);
    const rest = Math.round((n % 100_000_000) / 10_000);
    return rest > 0
      ? `${oku}億${rest.toLocaleString("ja-JP")}万円`
      : `${oku}億円`;
  }
  if (n >= 10_000) {
    return `${Math.round(n / 10_000).toLocaleString("ja-JP")}万円`;
  }
  return `${Math.round(n).toLocaleString("ja-JP")}円`;
}
