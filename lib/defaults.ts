import type { Inputs } from "./types";

/**
 * 公的統計をもとにした初期値（すべて円）。
 * UI 上で出典も表示する。
 */
export const SOURCES = {
  living:
    "総務省統計局『家計調査（2023）』単身〜二人以上世帯の消費支出平均",
  wedding:
    "ゼクシィ結婚トレンド調査2023（挙式・披露宴・ウエディングパーティー総額 約327万円）",
  childbirth:
    "厚生労働省『出産費用の実態調査（2022）』正常分娩平均 約48万円",
  education:
    "文部科学省『子供の学習費調査』・日本政策金融公庫『教育費負担の実態調査』",
  housingBuy:
    "住宅金融支援機構『フラット35利用者調査（2023）』建売 約3,700万円／マンション 約4,800万円",
  housingRent:
    "総務省『住宅・土地統計調査』全国平均家賃 約7〜9万円／月",
  retirement:
    "総務省『家計調査（高齢無職世帯）』月額支出 約27.8万円、年金受給額は厚労省『年金制度基礎調査』",
  car:
    "日本自動車工業会『自動車保有・使用実態』新車平均 約350万円、平均保有年数 約8.7年",
  pet:
    "アニコム『ペットにかける年間支出調査』犬 約35万円／年、猫 約16万円／年",
  studyAbroad: "JASSO『海外留学支援制度』、日本学生支援機構レポート",
  gradSchool:
    "文部科学省『私立大学等の授業料等の調査』修士2年総額 国立 約135万円／私立 約230万円",
  careerChange:
    "日本政策金融公庫『新規開業実態調査（2023）』平均開業費 約1,027万円",
} as const;

export const DEFAULT_INPUTS: Inputs = {
  gender: "other",
  currentAge: 22,
  lifeExpectancy: 87,
  retirementAge: 65,
  lifestyle: "standard",

  willMarry: true,
  marriageAge: 30,
  weddingStyle: "standard",
  dualIncome: true,
  partnerAnnualIncome: 4_000_000,
  numChildren: 1,
  childFirstAge: 32,
  educationPath: "mixed",

  housing: "buy",
  housingBuyAge: 35,
  housingBudget: 40_000_000,
  rentMonthly: 80_000,

  monthlyLivingRetirement: 278_000,
  pensionMonthly: 145_000,

  carOwn: false,
  carPriceEach: 3_500_000,
  carReplaceYears: 9,
  travelAnnual: 200_000,
  hobbyAnnual: 120_000,

  studyAbroad: false,
  studyAbroadCost: 3_000_000,
  gradSchool: false,
  gradSchoolCost: 2_000_000,
  careerChange: false,
  careerChangeCost: 3_000_000,
  pet: "none",
};

export const LIFESTYLE_MULTIPLIER: Record<Inputs["lifestyle"], number> = {
  frugal: 0.75,
  standard: 1,
  rich: 1.4,
};

export const LIVING_BASE_MONTHLY = {
  single: 170_000, // 単身世帯 消費支出平均
  couple: 260_000, // 二人以上世帯
  withChild: 320_000, // 子育て期
} as const;

export const WEDDING_COSTS: Record<Inputs["weddingStyle"], number> = {
  small: 1_000_000,
  standard: 3_270_000,
  grand: 5_000_000,
};

export const CHILDBIRTH_COST_PER_CHILD = 480_000;

export const EDUCATION_COST_PER_CHILD: Record<
  Inputs["educationPath"],
  number
> = {
  public: 8_200_000,   // オール公立（大学まで）
  mixed: 15_000_000,   // 公立＋私立混合
  private: 25_000_000, // オール私立
};

export const PET_LIFETIME: Record<"cat" | "dog", number> = {
  cat: 2_200_000,
  dog: 2_500_000,
};

/**
 * 世代別・性別の平均年収（万円・正社員）。
 * 出典：国税庁『民間給与実態統計調査 2023』、dodaなど転職サービスの年代別平均年収。
 * パートナー年収の目安表示に利用。
 */
export const AVG_INCOME_BY_GENDER_AGE: Record<
  "male" | "female",
  { age: string; income: number }[]
> = {
  male: [
    { age: "20代", income: 3_700_000 },
    { age: "30代", income: 4_900_000 },
    { age: "40代", income: 6_000_000 },
    { age: "50代", income: 6_700_000 },
  ],
  female: [
    { age: "20代", income: 3_200_000 },
    { age: "30代", income: 3_800_000 },
    { age: "40代", income: 4_300_000 },
    { age: "50代", income: 4_500_000 },
  ],
};

export const AVG_INCOME_OVERALL = [
  { age: "20代", income: 3_500_000 },
  { age: "30代", income: 4_400_000 },
  { age: "40代", income: 5_100_000 },
  { age: "50代", income: 5_500_000 },
];
