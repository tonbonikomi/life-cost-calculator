export type Lang = "ja" | "en";

export type HousingChoice = "rent" | "buy" | "none";
export type Lifestyle = "frugal" | "standard" | "rich";
export type EducationPath = "public" | "mixed" | "private";
export type PetChoice = "none" | "cat" | "dog";
export type Gender = "male" | "female" | "other";

export interface Inputs {
  // basic
  gender: Gender;
  currentAge: number;
  lifeExpectancy: number;
  retirementAge: number;
  lifestyle: Lifestyle;

  // marriage & children
  willMarry: boolean;
  marriageAge: number;
  weddingStyle: "small" | "standard" | "grand";
  dualIncome: boolean;
  partnerAnnualIncome: number;
  numChildren: number;
  childFirstAge: number;
  educationPath: EducationPath;

  // housing
  housing: HousingChoice;
  housingBuyAge: number;
  housingBudget: number;
  rentMonthly: number;

  // retirement
  monthlyLivingRetirement: number;
  pensionMonthly: number;

  // other
  carOwn: boolean;
  carPriceEach: number;
  carReplaceYears: number;
  travelAnnual: number;
  hobbyAnnual: number;

  // extras
  studyAbroad: boolean;
  studyAbroadCost: number;
  gradSchool: boolean;
  gradSchoolCost: number;
  careerChange: boolean;
  careerChangeCost: number;
  pet: PetChoice;
}

export type CategoryKey =
  | "living"
  | "wedding"
  | "childbirth"
  | "education"
  | "housing"
  | "retirement"
  | "car"
  | "travel"
  | "hobby"
  | "studyAbroad"
  | "gradSchool"
  | "careerChange"
  | "pet";

export interface BreakdownItem {
  key: CategoryKey;
  amount: number; // yen
  note?: string;
  source?: string;
}

export interface YearPoint {
  age: number;
  annual: number; // yen / year at this age
}

export interface Result {
  total: number;
  breakdown: BreakdownItem[];
  series: YearPoint[];
  workingYears: number;
  requiredAnnualIncome: number;
  requiredMonthlyIncome: number;
  householdAnnualIncome: number;
  householdMonthlyIncome: number;
  partnerContribution: number;
  lifeExpectancy: number;
  currentAge: number;
}
