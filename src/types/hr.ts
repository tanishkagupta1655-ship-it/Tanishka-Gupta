export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number | null;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: 'Yes' | 'No';
  Job_Satisfaction: number;
  Work_Life_Balance: number;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface DataDictionaryEntry {
  column: string;
  group: string;
  description: string;
}

export interface DatasetMetadata {
  sourceName: string;
  isBuiltIn: boolean;
  sheetUsed: string;
  recordCount: number;
  observationPeriod: string;
  loadedAt: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
}

export interface GroupMetric {
  label: string;
  headcount: number;
  exits: number;
  active: number;
  attritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  avgTenureLeavers: number | null;
}

export interface MonthlyExitPoint {
  monthKey: string; // YYYY-MM
  label: string;    // Apr 2025
  totalExits: number;
  voluntaryExits: number;
  involuntaryExits: number;
}

export interface FactorBucket {
  label: string;
  headcount: number;
  exits: number;
  attritionRate: number;
}

export interface FactorAnalysisItem {
  id:
    | 'overtime'
    | 'job_satisfaction'
    | 'work_life_balance'
    | 'manager_rating'
    | 'annual_ctc'
    | 'tenure'
    | 'years_since_promotion';
  title: string;
  subtitle: string;
  buckets: FactorBucket[];
  highestRateBucket: FactorBucket | null;
  lowestRateBucket: FactorBucket | null;
  spreadPctPts: number;
  leaverAvg: number | null;
  stayerAvg: number | null;
  unit: string;
  takeaway: string;
}

export interface ExitReasonItem {
  reason: string;
  count: number;
  sharePct: number;
}

export interface HighPerformerSummary {
  totalHighPerformers: number;
  shareOfWorkforcePct: number;
  highPerformerExits: number;
  highPerformerAttritionRate: number;
  otherPerformersHeadcount: number;
  otherPerformersExits: number;
  otherPerformersAttritionRate: number;
  rating4Headcount: number;
  rating4Exits: number;
  rating4Rate: number;
  rating5Headcount: number;
  rating5Exits: number;
  rating5Rate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  exitReasons: ExitReasonItem[];
  topHotspotDept: GroupMetric | null;
}

export interface RecommendationItem {
  priority: string;
  title: string;
  targetGroup: string;
  rationale: string;
  actionSteps: string;
  measurableKpi: string;
}

export interface MeasureItem {
  metric: string;
  linkedAction: string;
  currentBaseline: string;
  targetDirection: string;
  cadence: string;
}

export interface BusinessStory {
  headline: string;
  contextHeadline: string;
  context: string;
  contextHighlights: string[];
  insightHeadline: string;
  insight: string;
  insightHighlights: string[];
  associationNote: string;
  recommendations: RecommendationItem[];
  measures: MeasureItem[];
}

export interface DashboardAnalytics {
  totalHeadcount: number;
  totalExits: number;
  activeEmployees: number;
  overallAttritionRate: number;
  avgTenureLeavers: number | null;
  avgTenureStayers: number | null;
  voluntaryExits: number;
  involuntaryExits: number;
  unspecifiedExits: number;
  voluntarySharePct: number;
  involuntarySharePct: number;
  departmentMetrics: GroupMetric[];
  jobLevelMetrics: GroupMetric[];
  locationMetrics: GroupMetric[];
  monthlyTrends: MonthlyExitPoint[];
  peakExitMonth: MonthlyExitPoint | null;
  overallExitReasons: ExitReasonItem[];
  factors: FactorAnalysisItem[];
  highPerformers: HighPerformerSummary;
  story: BusinessStory;
}
